import { timingSafeEqual } from "node:crypto";
import { revalidateTag } from "next/cache";
import { redirect } from "next/navigation";
import type { NextRequest } from "next/server";
import { requireDealerMember } from "@/lib/auth/guards";
import { adminSaveGoogleConnection } from "@/lib/db/google";
import {
  exchangeCode,
  googleConfigured,
  listLocations,
} from "@/lib/google/api";
import {
  callbackUrl,
  rememberPick,
  secureOrigin,
  takeState,
} from "@/lib/google/connect";
import { encryptToken } from "@/lib/google/token";
import { sessionClient } from "@/lib/supabase/session";
import { requestOrigin } from "@/lib/tenant/origin";

const back = (result: string) =>
  `/admin/settings?tab=integrations&google=${result}`;

const same = (a: string, b: string) =>
  a.length === b.length && timingSafeEqual(Buffer.from(a), Buffer.from(b));

// Google sends the member back here with a code (SPEC 26.5)
export async function GET(
  request: NextRequest,
  { params }: RouteContext<"/[dealer]/admin/integrations/google/callback">,
) {
  const { dealer } = await requireDealerMember((await params).dealer);
  const query = request.nextUrl.searchParams;
  const expected = await takeState();
  const state = query.get("state") ?? "";
  if (!expected || !same(expected, state)) redirect(back("expired"));
  const code = query.get("code");
  if (!code || query.get("error")) redirect(back("denied"));
  const origin = await requestOrigin(dealer);
  if (!origin || !googleConfigured()) redirect(back("not-set-up"));

  let result = "failed";
  try {
    const tokens = await exchangeCode(code, callbackUrl(origin));
    const locations = await listLocations(tokens.accessToken);
    if (locations.length === 0) {
      result = "no-location";
    } else if (locations.length > 1) {
      await rememberPick(
        { refreshToken: tokens.refreshToken, locations },
        secureOrigin(origin),
      );
      result = "pick";
    } else {
      const [only] = locations;
      const saved = await adminSaveGoogleConnection(
        await sessionClient(),
        dealer.id,
        {
          tokenCipher: encryptToken(tokens.refreshToken),
          account: only.account,
          location: only.location,
          title: only.title,
          mapsUrl: only.mapsUrl,
        },
      );
      result = saved ? "connected" : "failed";
      // the site links to the dealer's Google page at once
      if (saved) revalidateTag(`dealer:${dealer.id}`, { expire: 0 });
    }
  } catch (cause) {
    // the dealer id and the reason only, never a token
    const reason = cause instanceof Error ? cause.message : "unknown";
    console.error(`Google connect for dealer ${dealer.id}: ${reason}`);
  }
  redirect(back(result));
}
