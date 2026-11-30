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

## Local addresses

- `http://dealer1.localhost:3000` is the test dealer North Star Auto.
- `http://dealer2.localhost:3000` is the test dealer Lakeside Motors.
- `http://platform.localhost:3000` is the platform admin (a placeholder until Phase 8).
- Admin login is at `/admin/login` on each dealer address. Users are
  `owner@dealer1.test` and `owner@dealer2.test`, with `SEED_PASSWORD` from `.env.local`.
- Password reset emails land in the local inbox at `http://127.0.0.1:55324`.

If a browser does not open the `*.localhost` names, add this line to the hosts
file (`C:\Windows\System32\drivers\etc\hosts` on Windows, `/etc/hosts` elsewhere):

```
127.0.0.1 dealer1.localhost dealer2.localhost platform.localhost
```
