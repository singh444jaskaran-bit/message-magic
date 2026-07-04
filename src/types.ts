// ---------------------------------------------------------------------------
// Domain model — the core "nouns" of Message Magic.
// Keeping these in one place means every part of the app agrees on the shape
// of the data, and TypeScript catches mismatches for us at compile time.
// ---------------------------------------------------------------------------

export interface Coach {
  id: string;
  name: string;
  createdAt: number; // epoch milliseconds (Date.now())
}

/** A workshop belongs to exactly one coach (e.g. Jaskaran → "Art of Chatting"). */
export interface Workshop {
  id: string;
  coachId: string;
  name: string;
  createdAt: number;
}

/** The tones the AI can write in. A union type = the compiler rejects typos. */
export type Tone =
  | "nurturing"
  | "warm"
  | "encouraging"
  | "urgent"
  | "celebratory"
  | "professional";

/** A generated/saved message. Belongs to one workshop. */
export interface Message {
  id: string;
  workshopId: string;
  text: string;
  tone: Tone;
  zoomLink?: string;
  paymentLink?: string;
  /**
   * The attached image. A base64 `data:` URL while we're on localStorage;
   * later a Supabase Storage URL. Same field, different backing — the seam
   * hides the difference from the UI.
   */
  imageUrl?: string;
  createdAt: number;
}

/**
 * The input shape when creating a message. `Omit<...>` is a built-in TypeScript
 * utility that copies Message but removes `id` and `createdAt` — because the
 * store assigns those, not the caller. Learn this pattern; you'll use it often.
 */
export type NewMessage = Omit<Message, "id" | "createdAt">;
