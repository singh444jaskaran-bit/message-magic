import type { Coach, Workshop, Message, NewMessage } from "@/types";

/**
 * The single seam between the app and its data.
 *
 * The entire UI depends only on this interface — never on localStorage or
 * Supabase directly. To migrate backends, we write a new object that
 * implements DataStore and swap it in `index.ts`. Zero UI changes.
 *
 * Every method is async on purpose: the real backend (Supabase) is a network
 * call, so the UI already `await`s today. Migration then changes nothing about
 * how components use the store.
 */
export interface DataStore {
  // Coaches
  listCoaches(): Promise<Coach[]>;
  createCoach(name: string): Promise<Coach>;
  renameCoach(id: string, name: string): Promise<Coach>;
  deleteCoach(id: string): Promise<void>;

  // Workshops (each belongs to a coach)
  listWorkshops(coachId: string): Promise<Workshop[]>;
  createWorkshop(coachId: string, name: string): Promise<Workshop>;
  renameWorkshop(id: string, name: string): Promise<Workshop>;
  deleteWorkshop(id: string): Promise<void>;

  // Messages (each belongs to a workshop; returned newest-first)
  listMessages(workshopId: string): Promise<Message[]>;
  createMessage(input: NewMessage): Promise<Message>;
  deleteMessage(id: string): Promise<void>;
}
