import type { Tone } from "@/types";

/**
 * The tones the app offers. Kept in one place so the manual composer (Phase 3)
 * and the AI generator (Phase 4) share the exact same list — no drift.
 */
export const TONES: { value: Tone; label: string; hint: string }[] = [
  { value: "nurturing", label: "Nurturing", hint: "Caring, gentle, supportive" },
  { value: "warm", label: "Warm", hint: "Friendly and personal" },
  { value: "encouraging", label: "Encouraging", hint: "Motivating, uplifting" },
  { value: "urgent", label: "Urgent", hint: "Time-sensitive, act now" },
  { value: "celebratory", label: "Celebratory", hint: "Excited, congratulatory" },
  { value: "professional", label: "Professional", hint: "Polished and clear" },
];

export const DEFAULT_TONE: Tone = "nurturing";
