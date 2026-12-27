import { NextResponse } from "next/server";
import { requireUser } from "@/lib/supabase/server";

interface GeminiInteractionResponse {
  steps?: Array<{
    type?: string;
    content?: Array<{ type?: string; text?: string }>;
  }>;
}

function extractText(payload: GeminiInteractionResponse): string {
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
        { error: "GEMINI_API_KEY is not configured on the server." },
        { status: 500 }
      );
    }

    const body = (await request.json()) as {
      questionTitle?: string;
      questionDescription?: string;
      questionCode?: string | null;
      codeLanguage?: string | null;
      followUpDoubt?: string;
    };

    const lang = body.codeLanguage || "javascript";
    const doubt = String(body.followUpDoubt ?? "").trim();

    const prompt = [
      "You are an encouraging, crystal-clear Senior Engineer & AI Tutor teaching a software engineer preparing for product-based company interviews.",
      "Explain thoroughly in well-structured Markdown (easy to scan and remember).",
      doubt
        ? `Answer the learner's specific doubt directly and clearly: "${doubt}"`
        : [
            "Use these exact Markdown sections:",
            "## 1. Core Intuition (Simple Words)",
            "## 2. Step-by-Step How It Works",
            "## 3. Clean Code Example",
            `(Use a fenced code block with language tag \`\`\`${lang})`,
            "## 4. Dry-Run / Output Walkthrough",
            "## 5. Common Interview Traps & Mistakes",
            "## 6. 30-Second Interview Answer (What to Say)",
          ].join("\n"),
      "",
      `QUESTION: ${body.questionTitle ?? ""}`,
      `DESCRIPTION: ${body.questionDescription ?? ""}`,
      body.questionCode ? `EXISTING CODE:\n\`\`\`${lang}\n${body.questionCode}\n\`\`\`` : "",
    ]
      .filter(Boolean)
      .join("\n");

    const res = await fetch("https://generativelanguage.googleapis.com/v1beta/interactions", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "x-goog-api-key": apiKey,
      },
      body: JSON.stringify({ model, input: prompt }),
    });

    const raw = await res.text();
    if (!res.ok) {
      return NextResponse.json({ error: `Gemini error (${res.status})` }, { status: 502 });
    }

    const parsed = JSON.parse(raw) as GeminiInteractionResponse;
    const explanation = extractText(parsed);
    if (!explanation) {
      return NextResponse.json({ error: "AI Tutor returned an empty response." }, { status: 502 });
    }

    return NextResponse.json({ model, explanation });
  } catch (err) {
    console.error("AI tutor error:", err);
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Failed to reach AI Tutor" },
      { status: 500 }
    );
  }
}
