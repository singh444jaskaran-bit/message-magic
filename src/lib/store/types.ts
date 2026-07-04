import type {
  Category,
  CategoryKind,
  Coach,
  Message,
  NewMessage,
} from "@/types";

/**
 * The single seam between the app and its data.
 *
 * The entire UI depends only on this interface — never on localStorage or
 * Supabase directly. To migrate backends, we write a new object that
 * implements DataStore and swap it in `index.ts`. Zero UI changes.
 *
 * Every method is async on purpose: the real backend (Supabase) is a network
 * call, so the UI already `await`s today.
 */
export interface DataStore {
  // Coaches
  listCoaches(): Promise<Coach[]>;
  createCoach(name: string): Promise<Coach>;
  renameCoach(id: string, name: string): Promise<Coach>;
  deleteCoach(id: string): Promise<void>;

  // Categories (each belongs to a coach; can be a workshop, course, offer, ...)
  listCategories(coachId: string): Promise<Category[]>;
  createCategory(
    coachId: string,
    name: string,
    kind: CategoryKind
  ): Promise<Category>;
  updateCategory(
    id: string,
    patch: { name?: string; kind?: CategoryKind }
  ): Promise<Category>;
  deleteCategory(id: string): Promise<void>;

  // Messages (each belongs to a category; returned newest-first)
  listMessages(categoryId: string): Promise<Message[]>;
  createMessage(input: NewMessage): Promise<Message>;
  deleteMessage(id: string): Promise<void>;
}
