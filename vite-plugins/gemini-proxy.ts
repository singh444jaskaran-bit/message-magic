import type { Plugin } from "vite";
import type { IncomingMessage, ServerResponse } from "http";

/**
 * DEV-ONLY server endpoints that keep the Gemini API key on the server:
 *   POST /api/generate    -> write a WhatsApp message
 *   POST /api/transcribe  -> transcribe recorded audio to text
 *
 * The key is read from GEMINI_API_KEY (no "VITE_" prefix, so Vite never bundles
 * it into the client). This mirrors the Lovable Cloud / Supabase edge functions
 * we'll write later. With no key, both endpoints return a formatted mock.
 */

interface GenerateRequestBody {
  brief?: string;
  tone?: string;
  coachName?: string;
  categoryName?: string;
  categoryKind?: string;
  examples?: string[];
}

const KIND_LABEL: Record<string, string> = {
  workshop: "workshop",
  course: "course",
  offer: "special offer / promotion",
  other: "topic",
};

interface TranscribeRequestBody {
  audioBase64?: string;
  mimeType?: string;
}

interface GeminiResponse {
  candidates?: {
    content?: { parts?: { text?: string }[] };
    finishReason?: string;
  }[];
  promptFeedback?: { blockReason?: string };
}

const GEMINI_BASE = "https://generativelanguage.googleapis.com/v1beta/models";

const TONE_GUIDANCE: Record<string, string> = {
  nurturing: "caring, gentle, warm and supportive",
  warm: "friendly, warm and personal",
  encouraging: "motivating and uplifting",
  urgent: "time-sensitive and action-oriented, but still kind",
  celebratory: "excited and congratulatory",
  professional: "polished, clear and respectful",
};

function buildSystemPrompt(): string {
  return [
    "You are an expert copywriter who writes short, heartfelt one-to-one WhatsApp messages for a coaching business.",
    "Rules for EVERY message you write:",
    "1. Output a single ready-to-send WhatsApp message. No preamble, no sign-off labels, no quotation marks, no explanations.",
    "2. It is a personal message to ONE recipient — never a group broadcast.",
    "3. Use WhatsApp bold by wrapping the 2-4 most important words or short phrases in single *asterisks* (e.g. *tomorrow*, *free spot*). Never bold whole sentences.",
    "4. Keep it concise and mobile-friendly: a few short lines, with natural line breaks.",
    "5. You may use tasteful emojis sparingly, only if they fit the tone.",
    "6. Match the requested tone exactly.",
    "7. If example messages are provided, mirror their voice, warmth, rhythm and style closely.",
  ].join("\n");
}

function buildUserPrompt(body: GenerateRequestBody): string {
  const { brief, tone, coachName, categoryName, categoryKind, examples } = body;
  const kindLabel = KIND_LABEL[categoryKind || "other"] || "topic";
  const lines: string[] = [];

  lines.push(`Coach sending this message: ${coachName || "a coach"}`);
  lines.push(
    `This message is for a ${kindLabel} called "${categoryName || "a program"}".`
  );
  lines.push(
    `Desired tone: ${tone || "warm"} (${TONE_GUIDANCE[tone || ""] || "natural and friendly"}).`
  );
  lines.push("");
  lines.push("What this message is about:");
  lines.push(brief?.trim() || "A warm check-in message.");

  if (examples && examples.length > 0) {
    lines.push("");
    lines.push(
      "Previous messages from THIS exact category — match their voice and style:"
    );
    examples.slice(0, 5).forEach((example, index) => {
      lines.push(`--- Example ${index + 1} ---`);
      lines.push(example);
    });
  }

  lines.push("");
  lines.push("Now write the new WhatsApp message.");
  return lines.join("\n");
}

function mockMessage(body: GenerateRequestBody): string {
  const topic = body.brief?.trim() || "checking in with you";
  const place = body.categoryName || "this one";
  return `Hi *there*! 🌸\n\nJust a quick note about ${topic}. We'd *love* to have you join *${place}* — it's going to be really special.\n\nLet me know if you have any questions! 💛`;
}

/** Pull the text out of a Gemini generateContent response. */
function extractText(data: GeminiResponse): string {
  return (
    data.candidates?.[0]?.content?.parts
      ?.map((part) => part.text ?? "")
      .join("")
      .trim() ?? ""
  );
}

async function callGemini(
  apiKey: string,
  model: string,
  systemPrompt: string,
  userPrompt: string
): Promise<string> {
  const response = await fetch(`${GEMINI_BASE}/${model}:generateContent?key=${apiKey}`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      systemInstruction: { parts: [{ text: systemPrompt }] },
      contents: [{ role: "user", parts: [{ text: userPrompt }] }],
      generationConfig: {
        temperature: 0.9,
        maxOutputTokens: 1024,
        // Gemini 2.5 models "think" by default, and that reasoning eats into
        // the output-token budget — which can truncate short replies. We don't
        // need reasoning for a WhatsApp message, so switch it off.
        thinkingConfig: { thinkingBudget: 0 },
      },
    }),
  });

  if (!response.ok) {
    const detail = await response.text();
    throw new Error(`Gemini API error ${response.status}: ${detail.slice(0, 400)}`);
  }

  const data = (await response.json()) as GeminiResponse;
  const text = extractText(data);
  if (!text) {
    const reason =
      data.candidates?.[0]?.finishReason ??
      data.promptFeedback?.blockReason ??
      "unknown";
    throw new Error(`Gemini returned no text (reason: ${reason}).`);
  }
  return text;
}

async function transcribeWithGemini(
  apiKey: string,
  model: string,
  audioBase64: string,
  mimeType: string
): Promise<string> {
  const response = await fetch(`${GEMINI_BASE}/${model}:generateContent?key=${apiKey}`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      contents: [
        {
          role: "user",
          parts: [
            {
              text: "Transcribe this audio recording to plain text. Return ONLY the exact transcript, with no extra commentary, labels, or quotation marks.",
            },
            { inlineData: { mimeType: mimeType || "audio/webm", data: audioBase64 } },
          ],
        },
      ],
      generationConfig: {
        temperature: 0,
        maxOutputTokens: 2048,
        thinkingConfig: { thinkingBudget: 0 },
      },
    }),
  });

  if (!response.ok) {
    const detail = await response.text();
    throw new Error(`Gemini API error ${response.status}: ${detail.slice(0, 400)}`);
  }

  return extractText((await response.json()) as GeminiResponse);
}

function readJsonBody<T>(req: IncomingMessage): Promise<T> {
  return new Promise((resolve, reject) => {
    let raw = "";
    req.on("data", (chunk) => {
      raw += chunk;
      // Generous cap so audio uploads fit, but still bounded.
      if (raw.length > 25_000_000) {
        reject(new Error("Request body too large."));
        req.destroy();
      }
    });
    req.on("end", () => {
      try {
        resolve((raw ? JSON.parse(raw) : {}) as T);
      } catch {
        reject(new Error("Invalid JSON body."));
      }
    });
    req.on("error", reject);
  });
}

function sendJson(res: ServerResponse, status: number, data: unknown): void {
  res.statusCode = status;
  res.setHeader("Content-Type", "application/json");
  res.end(JSON.stringify(data));
}

export function geminiProxy(env: Record<string, string>): Plugin {
  const apiKey = env.GEMINI_API_KEY?.trim();
  const model = env.GEMINI_MODEL?.trim() || "gemini-2.5-flash";

  return {
    name: "gemini-proxy",
    configureServer(server) {
      server.middlewares.use("/api/generate", async (req, res) => {
        if (req.method !== "POST") {
          sendJson(res, 405, { error: "Method not allowed." });
          return;
        }
        try {
          const body = await readJsonBody<GenerateRequestBody>(req);
          if (!apiKey) {
            sendJson(res, 200, { text: mockMessage(body), source: "mock" });
            return;
          }
          const text = await callGemini(
            apiKey,
            model,
            buildSystemPrompt(),
            buildUserPrompt(body)
          );
          sendJson(res, 200, { text, source: "gemini" });
        } catch (err) {
          sendJson(res, 500, {
            error: err instanceof Error ? err.message : "Generation failed.",
          });
        }
      });

      server.middlewares.use("/api/transcribe", async (req, res) => {
        if (req.method !== "POST") {
          sendJson(res, 405, { error: "Method not allowed." });
          return;
        }
        try {
          const body = await readJsonBody<TranscribeRequestBody>(req);
          if (!apiKey) {
            sendJson(res, 200, {
              text: "This is a sample transcript. Add your Gemini API key to transcribe real voice recordings.",
              source: "mock",
            });
            return;
          }
          if (!body.audioBase64) {
            sendJson(res, 400, { error: "No audio was received." });
            return;
          }
          const text = await transcribeWithGemini(
            apiKey,
            model,
            body.audioBase64,
            body.mimeType || "audio/webm"
          );
          sendJson(res, 200, { text, source: "gemini" });
        } catch (err) {
          sendJson(res, 500, {
            error: err instanceof Error ? err.message : "Transcription failed.",
          });
        }
      });
    },
  };
}
