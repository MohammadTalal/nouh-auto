# Decisions

Newest first. Each entry: date, what, why.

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
