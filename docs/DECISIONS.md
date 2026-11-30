# Decisions

Newest first. Each entry: date, what, why.

## 2026-11-30: Branches

- Work happens on a branch per phase (`phase-0`, `phase-1`, ...). Netlify builds a free branch deploy for each push.
- `main` is the production branch. Merge into it only when Talal asks for a production deploy, because a production build may cost credits even while auto publishing is locked.

## 2026-11-30: Local Supabase set-up

- The Supabase CLI now writes `supabase/config.jsonc`, not `config.toml`. The docs follow.
- Local Supabase uses ports 55320 to 55329, because another project on Talal's computer uses the defaults. The local API is `http://127.0.0.1:55321`.
- Realtime, edge functions, analytics and S3 are turned off locally. The app does not use them.

## 2026-11-30: Sending domain

- Emails are sent from the dealer's domain, `mail.nouhauto.ca` (DNS at GoDaddy). Talal's choice.
- Resend Free allows one domain, so a second dealer will need a paid plan or a shared domain. Review in Phase 8.

## 2026-11-30: Doc review before Phase 0

- `CLAUDE.md` moved to the repo root. Claude Code only loads it from there.
- Rule 5: the view counter may call its RPC from the browser. A server action per page view would cost Netlify credits.
- Rule 6: the secret key is also allowed in test set-up. RLS tests need it to create fixtures.
- A fourth Supabase client, `browserClient()`, for direct photo uploads only.
- Grants are explicit: defaults revoked from `anon` and `authenticated`, full access granted to `service_role`.
- Dealer asset file names carry a version, so a replaced logo shows despite the one-year cache.
- Hostname lookups use only the 60-second memory cache. The `domains` cache tag is removed.
- New subtasks 0.8 (host check) and 0.9 (CI).
- Supabase Auth email goes through Resend SMTP. The built-in email only reaches project team members.
