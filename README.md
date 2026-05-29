# Edge AI Q&A — Follow-Along Starter ⚡

A tiny app that answers your questions using an AI model running on Cloudflare's
global network. The frontend and backend are **already written**. Your job is to
turn the AI on by adding two small bits of config. The app tells you *what's wrong*
at each step — this guide tells you how to fix it.

```
your browser  →  Cloudflare Worker  →  Workers AI (Llama 3.1)
   ask a Q         routes + guards      the actual model
```

## Prerequisites

- A free Cloudflare account: https://dash.cloudflare.com/sign-up
- Node.js v18+ (`node --version`)

## Setup (2 commands)

```bash
npm install
npm run dev
```

Open **http://localhost:8787** — you'll see the page. Type a question, hit **Ask**.

It won't work yet. That's the point — follow the errors. 👇

---

## The walkthrough: follow the errors

You won't touch the code. You'll add config to `wrangler.toml`, restart, and watch
each error clear.

### ❌ Error 1 — "AI features are switched off for this Worker"

The backend checks a **feature flag** before doing anything. Add it to the bottom of
`wrangler.toml`:

```toml
[vars]
AI_ENABLED = "true"
```

Stop the dev server (`Ctrl+C`) and run `npm run dev` again. Ask another question.

> **`[vars]`** are plain config values your Worker reads as `env.AI_ENABLED`. Great
> for feature flags and non-secret settings.

### ❌ Error 2 — "isn't connected to the AI service yet"

The feature is on, but the Worker has no connection to the AI service. Add the
**binding** to `wrangler.toml`:

```toml
[ai]
binding = "AI"
```

Restart (`Ctrl+C`, then `npm run dev`) and ask again.

> **Bindings** are how a Worker reaches Cloudflare services — no API keys, no
> connection strings. This one shows up in code as `env.AI`.

### ❌ Error 3 — "Couldn't reach Workers AI" (if it appears)

Workers AI runs on real Cloudflare hardware even in local dev, so you need to be
logged in:

```bash
npx wrangler login
```

Approve it in the browser, restart the dev server, and ask again.

### ✅ Success

You get a real answer, generated at the edge. 🎉

---

## Deploy it to the world 🌍

```bash
npm run deploy
```

Wrangler prints a live `*.workers.dev` URL. Same app, now running in 300+ locations
worldwide — no servers, no regions, no scaling config.

---

## Step 4 (optional) — lock it behind a password 🔒

Right now the app is open — there's no password box on the page. Give it a password
(a **secret**) and a password box appears. Unlike `[vars]`, **secrets never go in
`wrangler.toml` and never get committed.**

**Local dev:** create a file named `.dev.vars` in the project root:

```
ACCESS_PASSWORD = "let-me-in"
```

Restart the dev server and reload the page — a **password box now appears**. Asking
without it returns *"This app is password-protected."*; type `let-me-in` and it
works. (`.dev.vars` is in `.gitignore`, so your password is never committed.)

**In production:** set it as a real encrypted secret instead —

```bash
npx wrangler secret put ACCESS_PASSWORD
```

Wrangler prompts for the value and stores it encrypted on Cloudflare. It never
appears in your code, your config, or your git history.

> **Vars vs secrets:** `[vars]` are plain config in `wrangler.toml` (fine to commit).
> Secrets are set out-of-band and stay encrypted — use them for passwords, API keys,
> and tokens.

---

## Stuck? Jump to the finished version

```bash
git stash          # park your changes (optional)
git checkout solution
npm run dev
```

`git checkout main` takes you back to the starter.

---

## How it works (the 30-second version)

- **`[assets]`** serves `index.html` + `styles.css` straight from the edge — those
  requests never run your code.
- `/message` and `/ai` don't match a file, so they hit the Worker.
- The Worker **guards** the AI call: feature flag (`env.AI_ENABLED`) → binding
  (`env.AI`) → the call itself. Each guard returns a helpful `{ error }` the page
  shows you.
- **`env.AI.run(...)`** calls a real LLM in one line.
- **`/where`** reads `request.cf` and the page shows which Cloudflare data centre
  served you — proof the code ran close to you. (Shows up once deployed; local dev
  may not have a location.)
- An **optional password gate** checks a secret (`env.ACCESS_PASSWORD`) before
  answering — dormant until you set the secret (Step 4).

## Want to go further? (demo ideas)

- **Swap the model** — change `MODEL` in `src/index.ts` (see the
  [model catalog](https://developers.cloudflare.com/workers-ai/models/)).
- **Make it a chat** — keep an array of messages in the browser and send the whole
  history each time.
- **Move the system prompt into `[vars]`** — show how config changes behaviour with
  no code change.
- **Protect the whole page** — gate the static assets too (not just `/ai`) with a
  login cookie, instead of a per-request password.
- **Watch it live** — `npx wrangler tail` streams logs from the deployed Worker.
