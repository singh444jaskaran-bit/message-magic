import type { Tone } from "@/types";

/**
 * The client-side AI seam. Components call generateMessage() and never touch
 * fetch or the API directly. Today it POSTs to our dev proxy (/api/generate);
 * on Lovable it will call the edge function — same shape, one-line change here.
 */

export interface GenerateInput {
  brief: string;
  tone: Tone;
  coachName: string;
  categoryName: string;
  /** e.g. "workshop" | "course" | "offer" | "other" — gives the AI context. */
  categoryKind: string;
  /** Previous messages from this category, used as style examples. */
  examples: string[];
}

export interface GenerateResult {
  text: string;
  /** "gemini" = real AI; "mock" = fallback sample (no API key configured). */
  source: "gemini" | "mock";
}

export async function generateMessage(
  input: GenerateInput
): Promise<GenerateResult> {
  const response = await fetch("/api/generate", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(input),
  });

  // The server always replies JSON: { text, source } on success, { error } on failure.
  const data = (await response.json().catch(() => ({}))) as Partial<
    GenerateResult & { error: string }
  >;

  if (!response.ok) {
    throw new Error(data.error || `Generation failed (${response.status}).`);
  }
  if (!data.text) {
    throw new Error("The AI returned an empty message. Try again.");
  }

  return { text: data.text, source: data.source ?? "gemini" };
}

export interface TranscribeResult {
  text: string;
  source: "gemini" | "mock";
}

/** Send recorded audio to the transcription endpoint and get back text. */
export async function transcribeAudio(blob: Blob): Promise<TranscribeResult> {
  const audioBase64 = await blobToBase64(blob);
  // Strip any codec suffix, e.g. "audio/webm;codecs=opus" -> "audio/webm".
  const mimeType = (blob.type || "audio/webm").split(";")[0];

  const response = await fetch("/api/transcribe", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ audioBase64, mimeType }),
  });

  const data = (await response.json().catch(() => ({}))) as Partial<
    TranscribeResult & { error: string }
  >;

  if (!response.ok) {
    throw new Error(data.error || `Transcription failed (${response.status}).`);
  }
  if (!data.text) {
    throw new Error("No speech was detected. Please try again.");
  }

  return { text: data.text, source: data.source ?? "gemini" };
}

/** Read a Blob as a base64 string (without the "data:...;base64," prefix). */
function blobToBase64(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onloadend = () => {
      const result = typeof reader.result === "string" ? reader.result : "";
      resolve(result.split(",")[1] ?? "");
    };
    reader.onerror = () => reject(new Error("Couldn't read the audio recording."));
    reader.readAsDataURL(blob);
  });
}
