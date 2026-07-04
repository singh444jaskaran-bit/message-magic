# Message Magic

AI-crafted, WhatsApp-ready messages for coaches. Describe what you want to say
(by typing **or speaking**), pick a tone, and get a polished message — bolded
with `*asterisks*` for WhatsApp, with optional Zoom / payment links and an image
to share it as a caption. Messages are organized by **coach** and **category**
(a workshop, course, special offer, or anything else), and the AI learns from
the messages you save or paste into each one.

Built to be **Lovable-native** (Vite + React + TypeScript + Tailwind +
shadcn/ui), so it imports into [Lovable](https://lovable.dev) with no rewrite.
Auth, database, storage, and the secure Gemini calls move onto Lovable Cloud
(Supabase) — see [LOVABLE_MIGRATION.md](LOVABLE_MIGRATION.md).

## Features

- ✍️ **AI generation** (Google Gemini) with WhatsApp `*bold*` formatting and tone control
- 🧠 **Learns your voice** — feeds each category's saved messages back to the AI as examples
- 🗂️ **Coaches & categories** — organize by workshop, course, special offer, or anything; the kind guides the AI
- 📌 **Add past messages** — paste messages you've sent before so the AI mirrors your real voice
- 🔗 **Zoom / payment links** — pre-filled from last time, appended as a tidy footer
- 🖼️ **Image captions** — attach an image and share the message as its caption
- 🎤 **Voice transcription** — dictate the brief; Gemini transcribes it
- 🔐 **Accounts** — sign up / sign in with route protection

## Tech stack

- **Vite** — dev server + bundler
- **React 18 + TypeScript** — UI
- **Tailwind CSS + shadcn/ui** — styling and components
- **React Router** — client-side routing
- **Google Gemini** — generation + audio transcription (called via a secure proxy)

## Getting started

```bash
npm install          # first time only
cp .env.example .env # then paste your Gemini key into .env (optional)
npm run dev          # http://localhost:5173
```

Without a Gemini key the app still works — generation returns a formatted sample.
To use real AI, get a free key at https://aistudio.google.com/app/apikey and put
it in `.env` as `GEMINI_API_KEY=...`, then restart the dev server.

Other scripts:

```bash
npm run build      # production build into dist/
npm run typecheck  # type-check without emitting files
npm run preview    # preview the production build
```

## How the secure AI call works

The Gemini API key must never reach the browser. In development, a small Vite
plugin ([vite-plugins/gemini-proxy.ts](vite-plugins/gemini-proxy.ts)) adds
server-side `POST /api/generate` and `POST /api/transcribe` endpoints that hold
the key (read from `GEMINI_API_KEY`, which has **no** `VITE_` prefix, so it's
never bundled into the client) and call Gemini. On Lovable this becomes a
Supabase edge function — same request/response shape.

## Project structure

```
src/
  components/
    ui/                shadcn primitives (button, card, dialog, ...)
    ComposerDialog     the AI composer (brief, tone, links, image, voice)
    ReferenceDialog    paste past messages for the AI to learn from
    CategoryFormDialog, EntityCard, ConfirmDialog, ProtectedRoute
  context/AuthContext  current-user context (useAuth)
  hooks/               useAsync (data fetching), useRecorder (mic)
  lib/
    ai.ts              generate + transcribe  (client AI seam)
    store/             data seam  — localStorage now, Supabase later
    auth/              auth seam  — mock now, Supabase later
    image.ts           resize/compress + data-url <-> blob
    share.ts           Web Share API + desktop fallback
    message.ts         compose body + link footer
    tones.ts, utils.ts
  pages/               AuthPage, CoachPickerPage, CategoryPickerPage, CategoryPage
vite-plugins/
  gemini-proxy.ts      dev-only secure Gemini proxy
```

## Architecture note: seams

The app talks to its backend only through three **seams** — `store` (data),
`auth`, and `ai`. Each is a small interface with a local implementation today
and a documented one-line swap to Supabase later. That's what makes the
"build locally, finish on Lovable" plan cost nothing in rework.

## Roadmap

- [x] Scaffold (Vite + React + TS + Tailwind + shadcn/ui)
- [x] Data model & local storage (the `store` seam)
- [x] Navigation & screens (coaches → categories → messages)
- [x] AI generation (secure Gemini proxy, WhatsApp formatting, tone, few-shot)
- [x] Zoom / payment links with smart reuse
- [x] Images as captions (resize + Web Share)
- [x] Voice transcription (Gemini audio)
- [x] Accounts / auth shell
- [ ] Migrate to Lovable Cloud (Supabase) — see [LOVABLE_MIGRATION.md](LOVABLE_MIGRATION.md)
