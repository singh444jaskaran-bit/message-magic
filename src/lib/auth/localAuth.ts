import type {
  AuthService,
  AuthUser,
  SignInInput,
  SignUpInput,
} from "./types";

// ---------------------------------------------------------------------------
// ⚠️  DEV-ONLY MOCK AUTH  ⚠️
// This stores users (including passwords) in plain localStorage. That is NOT
// secure and must NEVER be used in production. Its only job is to make the
// login/sign-up UI and route protection work locally. On Lovable we replace it
// with Supabase Auth, which hashes passwords on the server and never exposes
// them to the browser. See src/lib/auth/index.ts for the swap point.
// ---------------------------------------------------------------------------

const KEYS = {
  users: "mm:auth:users",
  session: "mm:auth:session",
} as const;

interface StoredUser extends AuthUser {
  password: string; // plaintext — dev mock only, see warning above
}

function readUsers(): StoredUser[] {
  try {
    const raw = localStorage.getItem(KEYS.users);
    return raw ? (JSON.parse(raw) as StoredUser[]) : [];
  } catch {
    return [];
  }
}

function writeUsers(users: StoredUser[]): void {
  localStorage.setItem(KEYS.users, JSON.stringify(users));
}

/** Strip the password before handing a user to the rest of the app. */
function toPublic(user: StoredUser): AuthUser {
  return { id: user.id, email: user.email, displayName: user.displayName };
}

export const localAuth: AuthService = {
  async getCurrentUser() {
    const sessionId = localStorage.getItem(KEYS.session);
    if (!sessionId) return null;
    const user = readUsers().find((u) => u.id === sessionId);
    return user ? toPublic(user) : null;
  },

  async signUp({ email, password, displayName }: SignUpInput) {
    const cleanEmail = email.trim().toLowerCase();
    const cleanName = displayName.trim();
    if (!cleanEmail || !password || !cleanName) {
      throw new Error("Please fill in every field.");
    }
    if (password.length < 6) {
      throw new Error("Password must be at least 6 characters.");
    }

    const users = readUsers();
    if (users.some((u) => u.email === cleanEmail)) {
      throw new Error("An account with this email already exists.");
    }

    const user: StoredUser = {
      id: crypto.randomUUID(),
      email: cleanEmail,
      displayName: cleanName,
      password,
    };
    writeUsers([...users, user]);
    localStorage.setItem(KEYS.session, user.id);
    return toPublic(user);
  },

  async signIn({ email, password }: SignInInput) {
    const cleanEmail = email.trim().toLowerCase();
    const user = readUsers().find((u) => u.email === cleanEmail);
    // Same error whether the email or the password is wrong — don't reveal
    // which accounts exist.
    if (!user || user.password !== password) {
      throw new Error("Incorrect email or password.");
    }
    localStorage.setItem(KEYS.session, user.id);
    return toPublic(user);
  },

  async signOut() {
    localStorage.removeItem(KEYS.session);
  },
};
