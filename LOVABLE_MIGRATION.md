# Migrating Message Magic to Lovable Cloud (Supabase)

This app was built so the move to Lovable Cloud is a set of **small, isolated
swaps**, not a rewrite. Everything backend-facing goes through three seams plus
one dev proxy. This document is the playbook.

> Tip: after importing the repo into Lovable, you can hand Lovable's AI this file
> and ask it to perform the migration step by step.

## The pieces to swap

| Concern | Local implementation (now) | Lovable / Supabase (later) | Swap point |
|---|---|---|---|
| Data | `src/lib/store/localStore.ts` (localStorage) | `supabaseStore` (Postgres) | `src/lib/store/index.ts` |
| Auth | `src/lib/auth/localAuth.ts` (mock) | `supabaseAuth` (Supabase Auth) | `src/lib/auth/index.ts` |
| AI calls | `vite-plugins/gemini-proxy.ts` (dev proxy) | Supabase edge functions | `src/lib/ai.ts` (fetch URLs) |
| Images | base64 in localStorage | Supabase Storage (URL) | `ComposerDialog` upload + `store` |

Each swap keeps the **same interface**, so no UI or page code changes.

---

## 1. Enable Lovable Cloud

In Lovable, enable Cloud (this provisions Supabase: Postgres, Auth, Storage,
edge functions). You'll get a Supabase client available to the app.

## 2. Database (the `store` seam)

Create three tables with a `user_id` column and **Row-Level Security** so each
user only sees their own rows:

```sql
-- coaches
create table coaches (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users on delete cascade,
  name text not null,
  created_at timestamptz not null default now()
);

-- categories (belong to a coach; a workshop, course, offer, etc.)
create table categories (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users on delete cascade,
  coach_id uuid not null references coaches on delete cascade,
  name text not null,
  kind text not null default 'workshop', -- workshop | course | offer | other
  created_at timestamptz not null default now()
);

-- messages (belong to a category)
create table messages (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users on delete cascade,
  category_id uuid not null references categories on delete cascade,
  text text not null,
  tone text not null,
  origin text not null default 'composed', -- composed | reference
  zoom_link text,
  payment_link text,
  image_url text,
  created_at timestamptz not null default now()
);
```

Enable RLS on each table and add policies so `user_id = auth.uid()`. Note the
cascade deletes mirror what `localStore` does by hand today.

Then implement `supabaseStore` satisfying the `DataStore` interface
(`src/lib/store/types.ts`) using Supabase queries, and change one line in
`src/lib/store/index.ts`:

```ts
export const store: DataStore = supabaseStore;
```

## 3. Auth (the `auth` seam)

Implement `supabaseAuth` satisfying `AuthService` (`src/lib/auth/types.ts`)
using `supabase.auth.signUp`, `signInWithPassword`, `signOut`, and `getUser`.
Map Supabase's user to our `AuthUser` shape. Then change one line in
`src/lib/auth/index.ts`:

```ts
export const authService: AuthService = supabaseAuth;
```

Delete `localAuth.ts` — it was a dev-only mock and stored passwords in plain
localStorage, which Supabase replaces with proper server-side hashing.

## 4. AI calls (edge functions)

Move the logic in `vite-plugins/gemini-proxy.ts` into two Supabase edge
functions, `generate` and `transcribe` (the prompt-building and Gemini calls
port over almost verbatim). Store the key as a Supabase secret:

```
GEMINI_API_KEY = <your key>   # set in Lovable/Supabase, NOT in the repo
```

Then update the two fetch URLs in `src/lib/ai.ts` from `/api/generate` and
`/api/transcribe` to the edge function URLs. Nothing else changes — the request
and response shapes are identical.

## 5. Images (Supabase Storage)

Today images are resized to a base64 data URL and stored inline. On Supabase:

1. Create a Storage bucket (e.g. `message-images`).
2. In the composer's image handler, upload the resized `Blob` to Storage and
   keep the returned public URL.
3. Store that URL in `message.image_url`.

The `Message.imageUrl` field is already a plain string, so the display code and
the Web Share logic work unchanged (they just receive a Storage URL instead of a
data URL). This also removes the ~5 MB localStorage limit entirely.

## 6. Remove the dev proxy

Once the edge functions are live, the Vite proxy plugin and the local `.env` are
no longer needed for production. You can keep them for local development if you
like.

---

## Checklist

- [ ] Enable Lovable Cloud
- [ ] Create tables + RLS policies
- [ ] Implement `supabaseStore`, swap `store/index.ts`
- [ ] Implement `supabaseAuth`, swap `auth/index.ts`, delete `localAuth.ts`
- [ ] Port `generate` + `transcribe` edge functions; set `GEMINI_API_KEY` secret
- [ ] Point `src/lib/ai.ts` at the edge function URLs
- [ ] Add Storage bucket; upload images and store their URLs
- [ ] Test: sign up, create a coach/workshop, generate, add links + image, share
