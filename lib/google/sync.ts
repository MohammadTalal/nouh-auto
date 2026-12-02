import "server-only";
import { revalidateTag } from "next/cache";
import {
  applySync,
  connectedDealerIds,
  connectionFor,
  deleteStaleGoogleReviews,
  saveSyncResult,
  storedGoogleReviews,
} from "@/lib/db/google-sync";
import { accessTokenFor, reviewPage } from "./api";
import type { GoogleReview } from "./parse";
import { planSync, staleBefore } from "./plan";
import { decryptToken } from "./token";

// at most 50 pages of 50: 2,500 reviews for one business
const MAX_PAGES = 50;

export type SyncOutcome =
  | { ok: true; added: number; changed: number; removed: number }
  | { ok: false; error: string };

// brings in one dealer's Google reviews (SPEC 26.4)
export async function syncDealer(dealerId: string): Promise<SyncOutcome> {
  const now = new Date().toISOString();
  const connection = await connectionFor(dealerId);
  if (!connection) return { ok: false, error: "Google is not connected." };
  try {
    const accessToken = await accessTokenFor(
      decryptToken(connection.tokenCipher),
    );
    const fetched: GoogleReview[] = [];
    let rating: number | null = null;
    let count: number | null = null;
    let pageToken = "";
    for (let at = 0; at < MAX_PAGES; at++) {
      const page = await reviewPage(
        accessToken,
        connection.account,
        connection.location,
        pageToken,
      );
      fetched.push(...page.reviews);
      rating ??= page.averageRating;
      count ??= page.total;
      pageToken = page.nextPageToken;
      if (!pageToken) break;
    }
    // a list cut short would wrongly mark the rest as removed
    if (pageToken) throw new Error("too many reviews to read at once");

    const plan = planSync(await storedGoogleReviews(dealerId), fetched);
    await applySync(dealerId, plan, now);
    await saveSyncResult(dealerId, { rating, count, error: null }, now);
    // works from the weekly route as well as from Sync now
    revalidateTag(`dealer:${dealerId}:content`, { expire: 0 });
    return {
      ok: true,
      added: plan.insert.length,
      changed: plan.update.length,
      removed: plan.remove.length,
    };
  } catch (cause) {
    // a short reason for the admin; never a token, a review or a name
    const reason =
      cause instanceof Error && cause.message.length < 120
        ? cause.message
        : "unknown error";
    await saveSyncResult(
      dealerId,
      { rating: null, count: null, error: reason },
      now,
    );
    console.error(`Google sync for dealer ${dealerId}: ${reason}`);
    return { ok: false, error: reason };
  }
}

// the weekly run: every connected dealer, then the 30-day clean-up for all
export async function syncAllDealers(): Promise<{
  dealers: number;
  failed: number;
  deleted: number;
}> {
  let failed = 0;
  const ids = await connectedDealerIds();
  for (const id of ids) {
    const outcome = await syncDealer(id);
    if (!outcome.ok) failed++;
  }
  const deleted = await deleteStaleGoogleReviews(staleBefore(new Date()));
  return { dealers: ids.length, failed, deleted };
}
