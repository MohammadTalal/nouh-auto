"use server";

import { refresh, updateTag } from "next/cache";
import type { ActionResult } from "@/lib/action-result";
import { requireDealerMember } from "@/lib/auth/guards";
import {
  adminClearGoogleConnection,
  adminSaveGoogleConnection,
} from "@/lib/db/google";
import { revokeToken } from "@/lib/google/api";
import { forgetPick, readPick } from "@/lib/google/connect";
import { decryptToken, encryptToken } from "@/lib/google/token";
import { sessionClient } from "@/lib/supabase/session";
import { currentDealerSlug } from "@/lib/tenant/current";

// the location staff picked, when the Google account has several (SPEC 26.5)
export async function pickGoogleLocationAction(
  location: string,
): Promise<ActionResult> {
  const { dealer } = await requireDealerMember(await currentDealerSlug());
  const pending = await readPick();
  const picked = pending?.locations.find((one) => one.location === location);
  if (!pending || !picked) {
    return {
      ok: false,
      error: "That took too long. Please press Connect Google again.",
    };
  }
  const saved = await adminSaveGoogleConnection(
    await sessionClient(),
    dealer.id,
    {
      tokenCipher: encryptToken(pending.refreshToken),
      account: picked.account,
      location: picked.location,
      title: picked.title,
      mapsUrl: picked.mapsUrl,
    },
  );
  await forgetPick();
  if (!saved) return { ok: false, error: "Could not save. Please try again." };
  updateTag(`dealer:${dealer.id}`);
  refresh();
  return { ok: true };
}

// forgets the Google connection and asks Google to end the token
export async function disconnectGoogleAction(): Promise<ActionResult> {
  const { dealer } = await requireDealerMember(await currentDealerSlug());
  const { ok, tokenCipher } = await adminClearGoogleConnection(
    await sessionClient(),
    dealer.id,
  );
  if (!ok)
    return { ok: false, error: "Could not disconnect. Please try again." };
  if (tokenCipher) {
    try {
      await revokeToken(decryptToken(tokenCipher));
    } catch {
      // a token that cannot be read is gone on our side anyway
    }
  }
  refresh();
  return { ok: true };
}
