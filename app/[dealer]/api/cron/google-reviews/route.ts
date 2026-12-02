import { requireCronSecret } from "@/lib/auth/cron";
import { syncAllDealers } from "@/lib/google/sync";

// The weekly Google review import (SPEC 26.4), called by GitHub Actions on any
// of the platform's addresses. It works on every connected dealer.
export async function POST(request: Request) {
  const refused = requireCronSecret(request);
  if (refused) return refused;
  const result = await syncAllDealers();
  // counts only: no dealer names, no reviews
  return Response.json(result, {
    headers: { "cache-control": "no-store" },
  });
}
