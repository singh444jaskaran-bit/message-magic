import type { CategoryKind } from "@/types";

// Default data created on first run only. Users can add, rename, retype, or
// delete coaches and categories freely afterwards — their changes are
// remembered and we never re-seed (see the "mm:seeded" flag in localStore.ts).

export const seedCoaches = ["Jaskaran", "Shruti"];

export const seedCategories: { name: string; kind: CategoryKind }[] = [
  { name: "Art of Chatting", kind: "workshop" },
  { name: "Inner Circle Call", kind: "workshop" },
];
