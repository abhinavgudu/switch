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

function stripJsonFences(raw: string): string {
  const trimmed = raw.trim();
  const match = trimmed.match(/```(?:json)?\s*([\s\S]*?)```/i);
  return match?.[1] ? match[1].trim() : trimmed;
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
      userAnswer?: string;
      userCode?: string;
    };

    const userAnswer = String(body.userAnswer ?? "").trim();
    const userCode = String(body.userCode ?? "").trim();
    if (!userAnswer && !userCode) {
      return NextResponse.json(
        { error: "Write your answer (or code snippet) before reviewing with AI." },
        { status: 400 }
      );
    }

    const prompt = [
      "You are a Senior Staff Engineer conducting a real technical interview for a 3.5+ years Software Engineer II / Full-Stack role.",
      "Evaluate the candidate's answer honestly, constructively, and accurately.",
      "Return ONLY a valid JSON object matching this exact structure:",
      `{
  "score": 7,
  "verdict": "Strong Hire" | "Hire" | "Borderline" | "Needs Work",
  "summary": "2-sentence crisp overall evaluation",
  "strengths": ["specific thing candidate got right"],
  "missing_points": ["important concept or nuance omitted"],
  "edge_cases": ["tricky edge case or interview trap to mention"],
  "better_framing": "How a senior/SE-II candidate would concisely phrase the ideal answer in 4-6 lines"
}`,
      "",
      `QUESTION: ${body.questionTitle ?? ""}`,
      `DETAILS: ${body.questionDescription ?? ""}`,
      body.questionCode ? `QUESTION CODE:\n${body.questionCode}` : "",
      `CANDIDATE ANSWER:\n${userAnswer || "(none)"}`,
      userCode ? `CANDIDATE CODE:\n${userCode}` : "",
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
    const text = extractText(parsed);
    const cleaned = stripJsonFences(text);
    const evaluation = JSON.parse(cleaned);

    return NextResponse.json({ evaluation });
  } catch (err) {
    console.error("AI answer evaluate error:", err);
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Failed to evaluate answer" },
      { status: 500 }
    );
  }
}
