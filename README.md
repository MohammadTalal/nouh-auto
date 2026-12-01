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

## Create a dealer

`scripts/create-dealer.ts` creates a dealer, its domain, its template pages and
its first user. It uses the secret key, so only Talal runs it, by hand.

1. Make a file `.env.production.local` with `NEXT_PUBLIC_SUPABASE_URL` and
   `SUPABASE_SECRET_KEY` of the database to change. Git ignores it.
2. Check what it will do, then run it without `--dry-run`:

```bash
pnpm tsx --env-file=.env.production.local scripts/create-dealer.ts --slug nouh-auto --name "Nouh Auto" --hostname nouhauto.netlify.app --email owner@example.com --password "a-temporary-password" --dry-run
```

The owner logs in and changes the password under **Account**.

## Scheduled jobs

Two GitHub Actions workflows run on a schedule. Each needs repository secrets
(GitHub repo, Settings, Secrets and variables, Actions).

| Workflow         | When   | Secrets                                                                                                                                               |
| ---------------- | ------ | ----------------------------------------------------------------------------------------------------------------------------------------------------- |
| `keep-alive.yml` | Daily  | `SUPABASE_KEEPALIVE_URL`: `https://PROJECT.supabase.co/rest/v1/dealers?select=id&limit=1&apikey=PUBLISHABLE_KEY`. `SITE_URL`: the dealer's home page. |
| `backup.yml`     | Weekly | `SUPABASE_DB_URL`: the Session pooler connection string from the Supabase dashboard.                                                                  |

A backup is three files (`roles.sql`, `schema.sql`, `data.sql`) kept for 30 days
as a workflow artifact. It holds leads and login users, so keep the repo private.
Use a database password with letters and numbers only: the backup tool rejects
symbols such as `@`, even when they are percent-encoded.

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
