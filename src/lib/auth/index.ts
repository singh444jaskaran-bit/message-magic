import type { AuthService } from "./types";
import { localAuth } from "./localAuth";

/**
 * The active auth service for the whole app.
 *
 * MIGRATION POINT: to move to Lovable Auth (Supabase), implement a
 * `supabaseAuth` that satisfies AuthService and change just this line:
 *
 *   export const authService: AuthService = supabaseAuth;
 */
export const authService: AuthService = localAuth;

export type { AuthUser, AuthService } from "./types";
