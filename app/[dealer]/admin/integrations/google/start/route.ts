import { randomBytes } from "node:crypto";
import { redirect } from "next/navigation";
import { requireDealerMember } from "@/lib/auth/guards";
import { consentUrl, googleConfigured } from "@/lib/google/api";
import { callbackUrl, rememberState, secureOrigin } from "@/lib/google/connect";
import { requestOrigin } from "@/lib/tenant/origin";

// "Connect Google": sends the signed-in member to Google's consent screen
export async function GET(
  _request: Request,
  { params }: RouteContext<"/[dealer]/admin/integrations/google/start">,
) {
  const { dealer } = await requireDealerMember((await params).dealer);
  const origin = await requestOrigin(dealer);
  if (!googleConfigured() || !origin) {
    redirect("/admin/settings?tab=integrations&google=not-set-up");
  }
  const state = randomBytes(32).toString("base64url");
  await rememberState(state, secureOrigin(origin));
  redirect(consentUrl(callbackUrl(origin), state));
}
