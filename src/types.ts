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

/** What a category represents. Lets messages be about anything, not just workshops. */
export type CategoryKind = "workshop" | "course" | "offer" | "other";

/**
 * A category groups related messages under a coach — a workshop, a course, a
 * special offer, or anything else (e.g. Jaskaran → "Diwali Special Offer").
 */
export interface Category {
  id: string;
  coachId: string;
  name: string;
  kind: CategoryKind;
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

/** Where a message came from. */
export type MessageOrigin =
  | "composed" // created in the app (typed or AI-generated)
  | "reference"; // a past message pasted in so the AI can learn from it

/** A generated/saved message. Belongs to one category. */
export interface Message {
  id: string;
  categoryId: string;
  text: string;
  tone: Tone;
  origin: MessageOrigin;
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
 * The input shape when creating a message. `Omit<...>` copies Message but
 * removes the fields the store assigns itself (`id`, `createdAt`).
 */
export type NewMessage = Omit<Message, "id" | "createdAt">;
