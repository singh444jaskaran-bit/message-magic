import type { DataStore } from "./types";
import { localStore } from "./localStore";

/**
 * The active data store for the whole app. Import it anywhere:
 *
 *   import { store } from "@/lib/store";
 *   const coaches = await store.listCoaches();
 *
 * MIGRATION POINT: to move to Lovable Cloud / Supabase later, create a
 * `supabaseStore` that implements DataStore and change just this one line:
 *
 *   export const store: DataStore = supabaseStore;
 */
export const store: DataStore = localStore;

export type { DataStore } from "./types";
