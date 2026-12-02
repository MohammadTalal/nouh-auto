import "server-only";
import { timingSafeEqual } from "node:crypto";

// The scheduled jobs' guard: "Authorization: Bearer {CRON_SECRET}". Compared in
// constant time; with no secret set, nothing gets in.
export function requireCronSecret(request: Request): Response | null {
  const secret = process.env.CRON_SECRET ?? "";
  const sent = (request.headers.get("authorization") ?? "").replace(
    /^Bearer /,
    "",
  );
  const ok =
    secret.length >= 32 &&
    sent.length === secret.length &&
    timingSafeEqual(Buffer.from(sent), Buffer.from(secret));
  return ok ? null : new Response("Not allowed", { status: 401 });
}
