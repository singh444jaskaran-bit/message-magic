import type { Coach, Workshop, Message, NewMessage } from "@/types";
import type { DataStore } from "./types";
import { seedCoaches, seedWorkshopNames } from "./seed";

// localStorage keys, namespaced with "mm:" so they never clash with anything
// else on the domain.
const KEYS = {
  coaches: "mm:coaches",
  workshops: "mm:workshops",
  messages: "mm:messages",
  seeded: "mm:seeded",
} as const;

// --- low-level helpers -----------------------------------------------------

/** Read a JSON array from localStorage, failing safe to [] on any problem. */
function read<T>(key: string): T[] {
  try {
    const raw = localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T[]) : [];
  } catch {
    // Corrupt JSON, or localStorage unavailable (private mode / SSR).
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

/** Validate a name at the boundary: trim it and reject empties loudly. */
function requireName(name: string): string {
  const trimmed = name.trim();
  if (!trimmed) throw new Error("Name cannot be empty.");
  return trimmed;
}

// --- one-time seeding ------------------------------------------------------

/**
 * Populate the default coaches and workshops the first time the app runs.
 * Guarded by the "mm:seeded" flag so we never overwrite the user's later
 * edits (e.g. if they delete a coach, it stays deleted across reloads).
 */
function ensureSeeded(): void {
  if (localStorage.getItem(KEYS.seeded)) return;

  const coaches: Coach[] = seedCoaches.map((name) => ({
    id: newId(),
    name,
    createdAt: now(),
  }));

  const workshops: Workshop[] = coaches.flatMap((coach) =>
    seedWorkshopNames.map((name) => ({
      id: newId(),
      coachId: coach.id,
      name,
      createdAt: now(),
    }))
  );

  write(KEYS.coaches, coaches);
  write(KEYS.workshops, workshops);
  write<Message>(KEYS.messages, []);
  localStorage.setItem(KEYS.seeded, "true");
}

// --- the localStorage-backed implementation of DataStore -------------------

export const localStore: DataStore = {
  // Coaches -----------------------------------------------------------------
  async listCoaches() {
    ensureSeeded();
    return read<Coach>(KEYS.coaches).sort((a, b) => a.createdAt - b.createdAt);
  },

  async createCoach(name) {
    ensureSeeded();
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
    // Cascade delete: remove the coach, its workshops, and their messages, so
    // we never leave orphaned rows pointing at a coach that no longer exists.
    const workshops = read<Workshop>(KEYS.workshops);
    const deletedWorkshopIds = new Set(
      workshops.filter((w) => w.coachId === id).map((w) => w.id)
    );

    write(KEYS.coaches, read<Coach>(KEYS.coaches).filter((c) => c.id !== id));
    write(KEYS.workshops, workshops.filter((w) => w.coachId !== id));
    write(
      KEYS.messages,
      read<Message>(KEYS.messages).filter((m) => !deletedWorkshopIds.has(m.workshopId))
    );
  },

  // Workshops ---------------------------------------------------------------
  async listWorkshops(coachId) {
    ensureSeeded();
    return read<Workshop>(KEYS.workshops)
      .filter((w) => w.coachId === coachId)
      .sort((a, b) => a.createdAt - b.createdAt);
  },

  async createWorkshop(coachId, name) {
    const workshop: Workshop = {
      id: newId(),
      coachId,
      name: requireName(name),
      createdAt: now(),
    };
    write(KEYS.workshops, [...read<Workshop>(KEYS.workshops), workshop]);
    return workshop;
  },

  async renameWorkshop(id, name) {
    const next = read<Workshop>(KEYS.workshops).map((w) =>
      w.id === id ? { ...w, name: requireName(name) } : w
    );
    write(KEYS.workshops, next);
    const updated = next.find((w) => w.id === id);
    if (!updated) throw new Error("Workshop not found.");
    return updated;
  },

  async deleteWorkshop(id) {
    // Cascade delete this workshop's messages too.
    write(KEYS.workshops, read<Workshop>(KEYS.workshops).filter((w) => w.id !== id));
    write(KEYS.messages, read<Message>(KEYS.messages).filter((m) => m.workshopId !== id));
  },

  // Messages ----------------------------------------------------------------
  async listMessages(workshopId) {
    return read<Message>(KEYS.messages)
      .filter((m) => m.workshopId === workshopId)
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
