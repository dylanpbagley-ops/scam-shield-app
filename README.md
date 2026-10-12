# ScamSavvy

The approved ScamSavvy redesign uses separate URLs for the homepage, Check a Message, Practice Studio, Resources, About and Privacy. Start with `npm run dev` and open http://localhost:3000.

See [the implementation record](docs/scamsavvy-implementation.md) and [launch notes](docs/scamsavvy-launch.md) for current behavior and configuration. Run `npm test` for safeguard and scenario tests. The earlier documentation below describes the legacy version; accounts, saved history and second-opinion sharing are retired in the current app.

A senior-friendly web app that helps people spot scams before they act on them. It has three parts:

1. **Check a Message** — paste in a text, email, or photo and get a plain-language read on whether it shows signs of a scam, which manipulation tactics it uses, and what to do next.
2. **Practice Studio** — safely rehearse a conversation with a simulated scammer (a fixed example, a scenario you describe, or a random one), then get a debrief showing exactly which tactics were used.
3. **Get a Second Opinion** — loop in a trusted contact with one tap whenever you want another set of eyes, without ever handing over control or account access.

Built with Next.js (App Router), TypeScript, Tailwind CSS, a libSQL/SQLite database, and Groq's OpenAI-compatible LLM API.

## Getting started

```bash
npm install
cp .env.example .env.local   # then fill in the values described in that file
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

At minimum you need `GROQ_API_KEY` (free from https://console.groq.com) and `JWT_SECRET` (any long random string). Everything else in `.env.example` is optional — the database defaults to a local SQLite file, and the "Get a Second Opinion" emails degrade gracefully to a shareable link if SMTP isn't set up.

## Accounts, guests, and data

- People can use the checker and practice studio **without an account** — an anonymous cookie keeps their history and activity counts on that device.
- Creating an account preserves that guest progress (it's folded into the new account) and syncs it across devices.
- A password-gated usage dashboard lives at `/admin` when `ADMIN_SECRET` is set. It's a simple single-password view meant for the developer to track overall usage, not a full multi-admin system.

## Database

Local development writes to `./data/scamshield.db` with zero setup. For production on a host with an ephemeral or read-only filesystem (including Vercel), create a free database at https://turso.tech and set `DATABASE_URL` and `DATABASE_AUTH_TOKEN` — no code changes are needed. The schema is created and migrated automatically on first boot.

## Notes on scaling

The rate limiter (`lib/rate-limit.ts`) is in-memory and per-instance. That's fine for a single Node server; if you deploy across multiple instances, swap it for a shared store (e.g. Upstash Redis) behind the same `isRateLimited()` signature.
