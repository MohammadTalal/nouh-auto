# Dealer Website Platform

One Next.js app and one Supabase database that serve many car-dealer websites.

- Rules and commands: `CLAUDE.md`
- What to build: `docs/SPEC.md`
- Work list: `docs/PLAN.md`
- Decisions: `docs/DECISIONS.md`

## Run it locally

Needs Node.js 22 or newer, pnpm, and Docker Desktop (for local Supabase).

```bash
pnpm install
pnpm db:start
pnpm db:reset
pnpm dev
```

Copy `.env.example` to `.env.local` and fill it in first.
