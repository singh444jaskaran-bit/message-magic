/** A signed-in user, as the rest of the app sees them (never includes a password). */
export interface AuthUser {
  id: string;
  email: string;
  displayName: string;
}

export interface SignUpInput {
  email: string;
  password: string;
  displayName: string;
}

export interface SignInInput {
  email: string;
  password: string;
}

/**
 * The auth seam. The whole app depends only on this interface — never on
 * localStorage or Supabase directly. Swapping to Lovable Auth (Supabase) later
 * means writing a new implementation and changing one line in index.ts.
 */
export interface AuthService {
  getCurrentUser(): Promise<AuthUser | null>;
  signUp(input: SignUpInput): Promise<AuthUser>;
  signIn(input: SignInInput): Promise<AuthUser>;
  signOut(): Promise<void>;
}
