import { NextResponse } from "next/server";
import { requireUser } from "@/lib/supabase/server";
import { aiExtractedQuestionSchema } from "@/lib/validations";

const INLINE_THRESHOLD_BYTES = 12 * 1024 * 1024; // Files > 12 MB auto-upload via Gemini Files API
const ALLOWED_IMAGE_TYPES = new Set(["image/png", "image/jpeg", "image/webp", "image/gif"]);

interface GeminiInteractionResponse {
  steps?: Array<{
    type?: string;
    content?: Array<{
      type?: string;
      text?: string;
    }>;
  }>;
  error?: { message?: string };
}

interface UploadedFileEntry {
  name: string;
  mimeType: string;
  buffer: Buffer;
}

function extractTextFromInteraction(payload: GeminiInteractionResponse): string {
  const chunks: string[] = [];
  for (const step of payload.steps ?? []) {
    if (step.type === "model_output" || !step.type) {
      for (const c of step.content ?? []) {
        if (c.type === "text" && typeof c.text === "string") {
          chunks.push(c.text);
        }
      }
    }
  }
  return chunks.join("\n").trim();
}

function stripJsonFences(raw: string): string {
  const trimmed = raw.trim();
  const fenced = trimmed.match(/```(?:json)?\s*([\s\S]*?)```/i);
  if (fenced?.[1]) return fenced[1].trim();
  return trimmed;
}

function inferMimeType(file: { name: string; mimeType: string }): string {
  if (file.mimeType) return file.mimeType;
  const lower = file.name.toLowerCase();
  if (lower.endsWith(".pdf")) return "application/pdf";
  if (lower.endsWith(".png")) return "image/png";
  if (lower.endsWith(".jpg") || lower.endsWith(".jpeg")) return "image/jpeg";
  if (lower.endsWith(".webp")) return "image/webp";
  if (lower.endsWith(".gif")) return "image/gif";
  if (lower.endsWith(".md")) return "text/markdown";
  if (lower.endsWith(".txt")) return "text/plain";
  return "application/octet-stream";
}

/**
 * Uploads large files via Gemini Files API (resumable upload) so large PDFs
 * are NOT blocked by inline request payload size limits.
 */
async function uploadToGeminiFilesApi(
  apiKey: string,
  file: UploadedFileEntry,
  mimeType: string
): Promise<string> {
  const startRes = await fetch(
    "https://generativelanguage.googleapis.com/upload/v1beta/files",
    {
      method: "POST",
      headers: {
        "x-goog-api-key": apiKey,
        "X-Goog-Upload-Protocol": "resumable",
        "X-Goog-Upload-Command": "start",
        "X-Goog-Upload-Header-Content-Length": String(file.buffer.byteLength),
        "X-Goog-Upload-Header-Content-Type": mimeType,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        file: { display_name: file.name },
      }),
    }
  );

  if (!startRes.ok) {
    const errText = await startRes.text();
    throw new Error(`Gemini file upload init failed (${startRes.status}): ${errText.slice(0, 200)}`);
  }

  const uploadUrl = startRes.headers.get("x-goog-upload-url");
  if (!uploadUrl) {
    throw new Error("Gemini file upload did not return an upload URL.");
  }

  const finishRes = await fetch(uploadUrl, {
    method: "POST",
    headers: {
      "Content-Length": String(file.buffer.byteLength),
      "X-Goog-Upload-Offset": "0",
      "X-Goog-Upload-Command": "upload, finalize",
    },
    body: new Uint8Array(file.buffer),
  });

  if (!finishRes.ok) {
    const errText = await finishRes.text();
    throw new Error(`Gemini file upload finalize failed (${finishRes.status}): ${errText.slice(0, 200)}`);
  }

  const uploaded = (await finishRes.json()) as {
    file?: { uri?: string; name?: string; state?: string };
  };
  const uri = uploaded.file?.uri;
  if (!uri) {
    throw new Error("Gemini file upload succeeded but returned no file URI.");
  }

  // Wait briefly if large file is still PROCESSING
  if (uploaded.file?.state === "PROCESSING" && uploaded.file?.name) {
    for (let attempt = 0; attempt < 15; attempt++) {
      await new Promise((r) => setTimeout(r, 1500));
      const pollRes = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/${uploaded.file.name}`,
        { headers: { "x-goog-api-key": apiKey } }
      );
      if (!pollRes.ok) break;
      const status = (await pollRes.json()) as { state?: string };
      if (status.state === "ACTIVE") break;
      if (status.state === "FAILED") {
        throw new Error(`Gemini failed to process "${file.name}".`);
      }
    }
  }

  return uri;
}

function isSafePublicUrl(rawUrl: string): URL | null {
  try {
    const parsed = new URL(rawUrl.trim());
    if (parsed.protocol !== "http:" && parsed.protocol !== "https:") return null;
    const host = parsed.hostname.toLowerCase();
    if (
      host === "localhost" ||
      host === "0.0.0.0" ||
      host === "::1" ||
      host.endsWith(".local") ||
      host.endsWith(".internal") ||
      /^127\./.test(host) ||
      /^10\./.test(host) ||
      /^192\.168\./.test(host) ||
      /^169\.254\./.test(host) ||
      /^172\.(1[6-9]|2\d|3[01])\./.test(host)
    ) {
      return null;
    }
    return parsed;
  } catch {
    return null;
  }
}

function htmlToReadableText(html: string): string {
  return html
    .replace(/<script[\s\S]*?<\/script>/gi, " ")
    .replace(/<style[\s\S]*?<\/style>/gi, " ")
    .replace(/<noscript[\s\S]*?<\/noscript>/gi, " ")
    .replace(/<svg[\s\S]*?<\/svg>/gi, " ")
    .replace(/<(?:nav|footer|aside)[\s\S]*?<\/(?:nav|footer|aside)>/gi, " ")
    .replace(/<(?:br|\/p|\/div|\/li|\/h[1-6]|\/tr|\/pre|\/code)[^>]*>/gi, "\n")
    .replace(/<[^>]+>/g, " ")
    .replace(/&nbsp;/gi, " ")
    .replace(/&amp;/gi, "&")
    .replace(/&lt;/gi, "<")
    .replace(/&gt;/gi, ">")
    .replace(/&quot;/gi, '"')
    .replace(/&#39;/gi, "'")
    .replace(/[ \t]+/g, " ")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}

async function fetchLinkContent(rawUrl: string): Promise<
  | { kind: "text"; url: string; content: string }
  | { kind: "pdf"; url: string; file: UploadedFileEntry }
> {
  const safe = isSafePublicUrl(rawUrl);
  if (!safe) {
    throw new Error(`Invalid or blocked URL: "${rawUrl}". Use a public http(s) link.`);
  }

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 15000);
  try {
    const res = await fetch(safe.toString(), {
      signal: controller.signal,
      redirect: "follow",
      headers: {
        "User-Agent":
          "Mozilla/5.0 (compatible; SwitchReadyBot/1.0; +https://switchready.local)",
        Accept: "text/html,text/plain,text/markdown,application/pdf;q=0.9,*/*;q=0.8",
      },
    });

    if (!res.ok) {
      throw new Error(`Could not fetch "${safe.toString()}" (HTTP ${res.status}).`);
    }

    const cType = (res.headers.get("content-type") ?? "").toLowerCase();
    if (cType.includes("application/pdf") || safe.pathname.toLowerCase().endsWith(".pdf")) {
      const buf = Buffer.from(await res.arrayBuffer());
      const fileName = safe.pathname.split("/").pop() || "linked-document.pdf";
      return {
        kind: "pdf",
        url: safe.toString(),
        file: { name: fileName, mimeType: "application/pdf", buffer: buf },
      };
    }

    const rawText = await res.text();
    const cleaned = cType.includes("html") ? htmlToReadableText(rawText) : rawText.trim();
    if (!cleaned || cleaned.length < 40) {
      throw new Error(
        `Link "${safe.toString()}" returned almost no readable text (it may require login or JavaScript rendering).`
      );
    }

    return {
      kind: "text",
      url: safe.toString(),
      content: cleaned.slice(0, 60000),
    };
  } finally {
    clearTimeout(timeout);
  }
}

export async function POST(request: Request) {
  try {
    const { user } = await requireUser();
    if (!user) {
      return NextResponse.json({ error: "Authentication required" }, { status: 401 });
    }

    const apiKey = process.env.GEMINI_API_KEY?.trim();
    const model = process.env.GEMINI_MODEL?.trim() || "gemini-4-hydrogen";
    if (!apiKey) {
      return NextResponse.json(
        { error: "GEMINI_API_KEY is not configured in server environment (.env.local)." },
        { status: 500 }
      );
    }

    const contentType = request.headers.get("content-type") ?? "";
    let textInput = "";
    let urlsRaw = "";
    let extraInstructions = "";
    let defaultTechName = "";
    let defaultTopicTitle = "";
    let availableTechs = "";
    const uploadedFiles: UploadedFileEntry[] = [];

    if (contentType.includes("application/json")) {
      const body = (await request.json()) as {
        text?: string;
        urls?: string | string[];
        extraInstructions?: string;
        defaultTechnologyName?: string;
        defaultTopicTitle?: string;
        availableTechnologies?: string;
        files?: Array<{ name: string; mimeType: string; base64: string }>;
      };

      textInput = String(body.text ?? "").trim();
      urlsRaw = Array.isArray(body.urls) ? body.urls.join("\n") : String(body.urls ?? "").trim();
      extraInstructions = String(body.extraInstructions ?? "").trim();
      defaultTechName = String(body.defaultTechnologyName ?? "").trim();
      defaultTopicTitle = String(body.defaultTopicTitle ?? "").trim();
      availableTechs = String(body.availableTechnologies ?? "").trim();

      if (Array.isArray(body.files)) {
        for (const f of body.files) {
          if (f && typeof f.base64 === "string" && f.base64.length > 0) {
            uploadedFiles.push({
              name: String(f.name || "upload"),
              mimeType: String(f.mimeType || ""),
              buffer: Buffer.from(f.base64, "base64"),
            });
          }
        }
      }
    } else {
      let formData: FormData;
      try {
        formData = await request.formData();
      } catch {
        return NextResponse.json(
          { error: "Could not parse uploaded files. Please refresh and try again." },
          { status: 400 }
        );
      }

      textInput = String(formData.get("text") ?? "").trim();
      urlsRaw = String(formData.get("urls") ?? "").trim();
      extraInstructions = String(formData.get("extraInstructions") ?? "").trim();
      defaultTechName = String(formData.get("defaultTechnologyName") ?? "").trim();
      defaultTopicTitle = String(formData.get("defaultTopicTitle") ?? "").trim();
      availableTechs = String(formData.get("availableTechnologies") ?? "").trim();

      const files = formData
        .getAll("files")
        .filter((entry): entry is File => entry instanceof File && entry.size > 0);

      for (const file of files) {
        uploadedFiles.push({
          name: file.name,
          mimeType: file.type || "",
          buffer: Buffer.from(await file.arrayBuffer()),
        });
      }
    }

    const urlList = Array.from(
      new Set(
        urlsRaw
          .split(/[\r\n,]+/)
          .map((u) => u.trim())
          .filter((u) => u.length > 0)
      )
    );

    if (uploadedFiles.length === 0 && !textInput && urlList.length === 0) {
      return NextResponse.json(
        { error: "Upload a PDF/image, paste one or more URLs, or paste question text." },
        { status: 400 }
      );
    }

    const fetchedTexts: Array<{ url: string; content: string }> = [];
    for (const rawUrl of urlList) {
      try {
        const fetched = await fetchLinkContent(rawUrl);
        if (fetched.kind === "pdf") {
          uploadedFiles.push(fetched.file);
        } else {
          fetchedTexts.push({ url: fetched.url, content: fetched.content });
        }
      } catch (err) {
        return NextResponse.json(
          { error: err instanceof Error ? err.message : `Failed to read URL: ${rawUrl}` },
          { status: 400 }
        );
      }
    }

    const systemPrompt = [
      "You are a Senior Staff Engineer, technical interviewer, and fact-checker for SwitchReady.",
      "Extract ALL distinct technical interview questions (or synthesize high-quality interview questions from the study content) from the provided files, web links, and/or text.",
      "IMPORTANT QUALITY & VERIFICATION STEPS (do these carefully before outputting JSON):",
      "1. FACT-CHECK EVERY ANSWER: Do NOT blindly copy wrong, vague, or outdated answers from the source page/PDF. Verify technical correctness carefully. If the source answer is wrong or incomplete, fix it and briefly note the clarification in detailed_explanation.",
      "2. DEDUPLICATE: Merge or drop duplicate/near-duplicate questions across all provided links/files.",
      "3. ARRANGE LOGICALLY: Order the output array progressively from foundational (easy) -> intermediate (medium) -> advanced/architecture (hard).",
      "4. CLEAN FORMATTING: Write crisp titles, clear problem descriptions, proper code_example & code_language, common_mistakes, and realistic follow_up_questions.",
      "5. ACCURATE TECH LABELING: Use the exact technology name from the allowed list (never confuse JavaScript with Java, or TypeScript with JavaScript).",
      "Return ONLY a valid JSON object matching this exact schema (no markdown commentary outside JSON):",
      `{
  "questions": [
    {
      "title": "Concise clear question title (max 180 chars)",
      "description": "Full question statement / scenario",
      "technology_hint": "One matching technology name from: ${availableTechs || "Java, Spring Boot, SQL, DSA, Microservices, Kafka, System Design, JavaScript, TypeScript, React, AWS, Docker"}",
      "difficulty": "easy" | "medium" | "hard",
      "question_type": "mcq" | "conceptual" | "coding" | "scenario" | "debugging" | "system_design" | "behavioural",
      "interview_category": "core" | "technical" | "architecture" | "problem_solving" | "production" | "behavioural" | "hr",
      "code_example": "string or null",
      "code_language": "java | sql | javascript | typescript | text | null",
      "expected_answer": "Verified, accurate, concise, interview-ready answer",
      "detailed_explanation": "Clear explanation with why/how (note if source answer had an error or omission)",
      "common_mistakes": ["mistake 1"],
      "follow_up_questions": ["follow-up 1"],
      "options": [
        { "label": "A", "text": "Option text", "is_correct": false }
      ]
    }
  ]
}`,
      "Rules:",
      "- For MCQ questions, populate options with labels A, B, C, D and mark ONLY the verified correct option is_correct: true.",
      "- For non-MCQ questions, set options to [].",
      "- Do NOT invent fake company attribution.",
      defaultTechName ? `- Required target technology: ${defaultTechName}.` : "",
      defaultTopicTitle ? `- Target topic context: ${defaultTopicTitle}.` : "",
      extraInstructions ? `- Extra user instructions: ${extraInstructions}` : "",
    ]
      .filter(Boolean)
      .join("\n");

    type InputPart =
      | { type: "text"; text: string }
      | { type: "image"; data: string; mime_type: string }
      | { type: "image"; uri: string; mime_type: string }
      | { type: "document"; data: string; mime_type: string }
      | { type: "document"; uri: string; mime_type: string };

    const inputParts: InputPart[] = [{ type: "text", text: systemPrompt }];

    for (const item of fetchedTexts) {
      inputParts.push({
        type: "text",
        text: `SOURCE WEB LINK (${item.url}):\n${item.content}`,
      });
    }

    if (textInput) {
      inputParts.push({
        type: "text",
        text: `SOURCE TEXT CONTENT:\n${textInput}`,
      });
    }

    for (const file of uploadedFiles) {
      const mime = inferMimeType(file);

      if (mime === "text/plain" || mime === "text/markdown") {
        inputParts.push({
          type: "text",
          text: `FILE (${file.name}):\n${file.buffer.toString("utf8")}`,
        });
      } else if (ALLOWED_IMAGE_TYPES.has(mime)) {
        if (file.buffer.byteLength > INLINE_THRESHOLD_BYTES) {
          const uri = await uploadToGeminiFilesApi(apiKey, file, mime);
          inputParts.push({ type: "image", uri, mime_type: mime });
        } else {
          inputParts.push({
            type: "image",
            data: file.buffer.toString("base64"),
            mime_type: mime,
          });
        }
      } else if (mime === "application/pdf") {
        if (file.buffer.byteLength > INLINE_THRESHOLD_BYTES) {
          const uri = await uploadToGeminiFilesApi(apiKey, file, mime);
          inputParts.push({ type: "document", uri, mime_type: "application/pdf" });
        } else {
          inputParts.push({
            type: "document",
            data: file.buffer.toString("base64"),
            mime_type: "application/pdf",
          });
        }
      } else {
        return NextResponse.json(
          {
            error: `Unsupported file type for "${file.name}". Upload PDF, PNG, JPG, WebP, GIF, TXT, or MD files.`,
          },
          { status: 400 }
        );
      }
    }

    const geminiRes = await fetch(
      "https://generativelanguage.googleapis.com/v1beta/interactions",
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "x-goog-api-key": apiKey,
        },
        body: JSON.stringify({
          model,
          input: inputParts,
        }),
      }
    );

    const rawBody = await geminiRes.text();
    if (!geminiRes.ok) {
      let msg = `Gemini API error (${geminiRes.status})`;
      try {
        const parsedErr = JSON.parse(rawBody) as { error?: { message?: string } };
        if (parsedErr.error?.message) msg = parsedErr.error.message;
      } catch {
        if (rawBody) msg = rawBody.slice(0, 300);
      }
      return NextResponse.json({ error: msg }, { status: 502 });
    }

    const interaction = JSON.parse(rawBody) as GeminiInteractionResponse;
    const textOutput = extractTextFromInteraction(interaction);
    if (!textOutput) {
      return NextResponse.json(
        { error: "Gemini returned an empty response. Try clearer images or split very large PDFs." },
        { status: 502 }
      );
    }

    const cleanedJson = stripJsonFences(textOutput);
    let parsedJson: unknown;
    try {
      parsedJson = JSON.parse(cleanedJson);
    } catch {
      return NextResponse.json(
        { error: "AI response was not valid JSON. Please try again." },
        { status: 502 }
      );
    }

    const rawArray = Array.isArray(parsedJson)
      ? parsedJson
      : typeof parsedJson === "object" &&
          parsedJson !== null &&
          Array.isArray((parsedJson as { questions?: unknown[] }).questions)
        ? (parsedJson as { questions: unknown[] }).questions
        : [];

    const validatedQuestions = [];
    for (const item of rawArray) {
      const res = aiExtractedQuestionSchema.safeParse(item);
      if (res.success) {
        validatedQuestions.push(res.data);
      }
    }

    if (validatedQuestions.length === 0) {
      return NextResponse.json(
        { error: "No valid interview questions could be extracted from the provided content." },
        { status: 422 }
      );
    }

    return NextResponse.json({
      model,
      count: validatedQuestions.length,
      questions: validatedQuestions,
    });
  } catch (err) {
    console.error("AI question extract error:", err);
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Unexpected server error" },
      { status: 500 }
    );
  }
}
