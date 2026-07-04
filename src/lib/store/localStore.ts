import type {
  Category,
  CategoryKind,
  Coach,
  Message,
  NewMessage,
} from "@/types";
import type { DataStore } from "./types";
import { seedCategories, seedCoaches } from "./seed";

// localStorage keys, namespaced with "mm:" so they never clash with anything
// else on the domain.
const KEYS = {
  coaches: "mm:coaches",
  categories: "mm:categories",
  messages: "mm:messages",
  seeded: "mm:seeded",
} as const;

// v1 of the app called categories "workshops". We migrate that data on load.
const LEGACY_WORKSHOPS_KEY = "mm:workshops";

// --- low-level helpers -----------------------------------------------------

/** Read a JSON array from localStorage, failing safe to [] on any problem. */
function read<T>(key: string): T[] {
  try {
    const raw = localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T[]) : [];
  } catch {
    return [];
  }
}

function write<T>(key: string, value: T[]): void {
  localStorage.setItem(key, JSON.stringify(value));
}

function newId(): string {
  return crypto.randomUUID();
}

function now(): number {
  return Date.now();
}

function requireName(name: string): string {
  const trimmed = name.trim();
  if (!trimmed) throw new Error("Name cannot be empty.");
  return trimmed;
}

// --- migration (v1 "workshops" -> v2 "categories") -------------------------

/**
 * v1 stored categories under "mm:workshops" and each message had a
 * `workshopId`. v2 stores "mm:categories" (with a `kind`) and each message has
 * a `categoryId` + `origin`. This carries old data forward so nothing is lost.
 * It runs at most once — afterwards the legacy key is gone.
 */
function migrateLegacyData(): void {
  const legacy = localStorage.getItem(LEGACY_WORKSHOPS_KEY);
  if (!legacy) return;

  // If categories already exist, the legacy key is just stale — drop it.
  if (localStorage.getItem(KEYS.categories)) {
    localStorage.removeItem(LEGACY_WORKSHOPS_KEY);
    return;
  }

  try {
    const oldWorkshops = JSON.parse(legacy) as {
      id: string;
      coachId: string;
      name: string;
      createdAt: number;
    }[];

    const categories: Category[] = oldWorkshops.map((w) => ({
      id: w.id,
      coachId: w.coachId,
      name: w.name,
      kind: "workshop", // old workshops become workshop-kind categories
      createdAt: w.createdAt,
    }));
    write(KEYS.categories, categories);

    // Rename each message's workshopId -> categoryId and add an origin.
    const oldMessages = read<Record<string, unknown>>(KEYS.messages);
    const migratedMessages = oldMessages.map((m) => {
      const { workshopId, categoryId, origin, ...rest } = m as {
        workshopId?: string;
        categoryId?: string;
        origin?: string;
      };
      return {
        ...rest,
        categoryId: categoryId ?? workshopId,
        origin: origin ?? "composed",
      };
    });
    write(KEYS.messages, migratedMessages as Message[]);

    localStorage.removeItem(LEGACY_WORKSHOPS_KEY);
  } catch {
    // If anything goes wrong, leave the legacy data untouched rather than
    // risk destroying it.
  }
}

// --- one-time seeding ------------------------------------------------------

function ensureSeeded(): void {
  if (localStorage.getItem(KEYS.seeded)) return;

  const coaches: Coach[] = seedCoaches.map((name) => ({
    id: newId(),
    name,
    createdAt: now(),
  }));

  const categories: Category[] = coaches.flatMap((coach) =>
    seedCategories.map((seed) => ({
      id: newId(),
      coachId: coach.id,
      name: seed.name,
      kind: seed.kind,
      createdAt: now(),
    }))
  );

  write(KEYS.coaches, coaches);
  write(KEYS.categories, categories);
  write<Message>(KEYS.messages, []);
  localStorage.setItem(KEYS.seeded, "true");
}

/** Run migration then seeding. Cheap and idempotent — safe to call often. */
function ensureReady(): void {
  migrateLegacyData();
  ensureSeeded();
}

// --- the localStorage-backed implementation of DataStore -------------------

export const localStore: DataStore = {
  // Coaches -----------------------------------------------------------------
  async listCoaches() {
    ensureReady();
    return read<Coach>(KEYS.coaches).sort((a, b) => a.createdAt - b.createdAt);
  },

  async createCoach(name) {
    ensureReady();
    const coach: Coach = { id: newId(), name: requireName(name), createdAt: now() };
    write(KEYS.coaches, [...read<Coach>(KEYS.coaches), coach]);
    return coach;
  },

  async renameCoach(id, name) {
    const next = read<Coach>(KEYS.coaches).map((c) =>
      c.id === id ? { ...c, name: requireName(name) } : c
    );
    write(KEYS.coaches, next);
    const updated = next.find((c) => c.id === id);
    if (!updated) throw new Error("Coach not found.");
    return updated;
  },

  async deleteCoach(id) {
    // Cascade delete: the coach, its categories, and their messages.
    const categories = read<Category>(KEYS.categories);
    const deletedCategoryIds = new Set(
      categories.filter((c) => c.coachId === id).map((c) => c.id)
    );

    write(KEYS.coaches, read<Coach>(KEYS.coaches).filter((c) => c.id !== id));
    write(KEYS.categories, categories.filter((c) => c.coachId !== id));
    write(
      KEYS.messages,
      read<Message>(KEYS.messages).filter(
        (m) => !deletedCategoryIds.has(m.categoryId)
      )
    );
  },

  // Categories --------------------------------------------------------------
  async listCategories(coachId) {
    ensureReady();
    return read<Category>(KEYS.categories)
      .filter((c) => c.coachId === coachId)
      .sort((a, b) => a.createdAt - b.createdAt);
  },

  async createCategory(coachId, name, kind) {
    ensureReady();
    const category: Category = {
      id: newId(),
      coachId,
      name: requireName(name),
      kind,
      createdAt: now(),
    };
    write(KEYS.categories, [...read<Category>(KEYS.categories), category]);
    return category;
  },

  async updateCategory(id, patch) {
    const next = read<Category>(KEYS.categories).map((c) =>
      c.id === id
        ? {
            ...c,
            ...(patch.name !== undefined ? { name: requireName(patch.name) } : {}),
            ...(patch.kind !== undefined ? { kind: patch.kind } : {}),
          }
        : c
    );
    write(KEYS.categories, next);
    const updated = next.find((c) => c.id === id);
    if (!updated) throw new Error("Category not found.");
    return updated;
  },

  async deleteCategory(id) {
    write(KEYS.categories, read<Category>(KEYS.categories).filter((c) => c.id !== id));
    write(KEYS.messages, read<Message>(KEYS.messages).filter((m) => m.categoryId !== id));
  },

  // Messages ----------------------------------------------------------------
  async listMessages(categoryId) {
    ensureReady();
    return read<Message>(KEYS.messages)
      .filter((m) => m.categoryId === categoryId)
      .sort((a, b) => b.createdAt - a.createdAt); // newest first
  },

  async createMessage(input) {
    const message: Message = { ...input, id: newId(), createdAt: now() };
    write(KEYS.messages, [...read<Message>(KEYS.messages), message]);
    return message;
  },

  async deleteMessage(id) {
    write(KEYS.messages, read<Message>(KEYS.messages).filter((m) => m.id !== id));
  },
};
