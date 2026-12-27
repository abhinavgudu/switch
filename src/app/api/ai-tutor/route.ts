import { NextResponse } from "next/server";
import { requireUser } from "@/lib/supabase/server";

interface GeminiInteractionResponse {
  steps?: Array<{
    type?: string;
    content?: Array<{ type?: string; text?: string }>;
  }>;
}

interface ChatMessage {
  role: "user" | "assistant";
  content: string;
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
      message?: string;
      history?: ChatMessage[];
      currentPath?: string;
      targetRole?: string;
    };

    const message = String(body.message ?? "").trim();
    if (!message) {
      return NextResponse.json({ error: "Message is required." }, { status: 400 });
    }

    const recentHistory = Array.isArray(body.history) ? body.history.slice(-8) : [];
    const transcript = recentHistory
      .map((m) => `${m.role === "user" ? "LEARNER" : "TUTOR"}: ${m.content}`)
      .join("\n\n");

    const prompt = [
      "You are an encouraging, crystal-clear Senior Engineer & AI Tutor teaching a software engineer preparing for product-based company interviews.",
      `Target role: ${body.targetRole || "Software Engineer II / Full Stack Software Engineer"} (3.5+ years experience).`,
      body.currentPath ? `Current app screen: ${body.currentPath}.` : "",
      "Explain thoroughly in well-structured Markdown (easy to scan, remember, and read).",
      "When the learner asks to explain a concept or question, structure the response with these clear Markdown sections:",
      "## 1. Core Intuition (Simple Words)",
      "## 2. Step-by-Step How It Works",
      "## 3. Clean Code Example",
      "(Always use a fenced code block with the exact language tag, e.g. ```javascript, ```java, ```sql, ```typescript)",
      "## 4. Dry-Run / Output Walkthrough",
      "## 5. Common Interview Traps & Mistakes",
      "## 6. 30-Second Interview Answer (What to Say)",
      "",
      "For quick follow-ups, study planning, or quiz requests, still keep the response super clear, well-organized with headings/bullets, and use fenced code blocks whenever showing code.",
      "Do NOT be vague or overly brief. Give concrete examples and accurate technical explanations.",
      transcript ? `\nRECENT CONVERSATION:\n${transcript}` : "",
      `\nLEARNER: ${message}`,
      "\nTUTOR:",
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
    const reply = extractText(parsed);
    if (!reply) {
      return NextResponse.json({ error: "AI Tutor returned an empty reply." }, { status: 502 });
    }

    return NextResponse.json({ model, reply });
  } catch (err) {
    console.error("Global AI tutor error:", err);
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Failed to reach AI Tutor" },
      { status: 500 }
    );
  }
}
