import "server-only";
import type { GoogleReview } from "@/lib/google/parse";
import type { StoredGoogleReview, SyncPlan } from "@/lib/google/plan";
import { serviceClient } from "@/lib/supabase/service";

// The Google review import (SPEC 26.4). Secret key: allowed only for the cron
// route after it matched CRON_SECRET, and for Sync now after requireDealerMember
// (CLAUDE.md rule 6). Every query names the one dealer it works on.

export type Connection = {
  dealerId: string;
  tokenCipher: string;
  account: string;
  location: string;
};

export async function connectionFor(
  dealerId: string,
): Promise<Connection | null> {
  const { data } = await serviceClient()
    .from("dealer_private")
    .select("dealer_id, google_refresh_token, google_account, google_location")
    .eq("dealer_id", dealerId)
    .maybeSingle();
  if (
    !data?.google_refresh_token ||
    !data.google_account ||
    !data.google_location
  ) {
    return null;
  }
  return {
    dealerId: data.dealer_id,
    tokenCipher: data.google_refresh_token,
    account: data.google_account,
    location: data.google_location,
  };
}

// every dealer that has Google connected
export async function connectedDealerIds(): Promise<string[]> {
  const { data } = await serviceClient()
    .from("dealer_private")
    .select("dealer_id")
    .not("google_refresh_token", "is", null)
    .not("google_location", "is", null);
  return (data ?? []).map((row) => row.dealer_id);
}

export async function storedGoogleReviews(
  dealerId: string,
): Promise<StoredGoogleReview[]> {
  const rows: StoredGoogleReview[] = [];
  for (let at = 0; at < 50; at++) {
    const { data } = await serviceClient()
      .from("reviews")
      .select(
        "id, external_id, author, author_photo_url, rating, body, review_date, reply_text, removed_at",
      )
      .eq("dealer_id", dealerId)
      .eq("source", "google")
      .order("id")
      .range(at * 1000, at * 1000 + 999);
    for (const row of data ?? []) {
      rows.push({
        id: row.id,
        externalId: row.external_id ?? "",
        author: row.author,
        photoUrl: row.author_photo_url,
        rating: row.rating,
        body: row.body,
        date: row.review_date,
        reply: row.reply_text,
        removed: row.removed_at !== null,
      });
    }
    if (!data || data.length < 1000) break;
  }
  return rows;
}

const columns = (review: GoogleReview, now: string) => ({
  author: review.author,
  author_photo_url: review.photoUrl,
  rating: review.rating,
  body: review.body,
  review_date: review.date,
  reply_text: review.reply,
  last_synced_at: now,
});

export async function applySync(
  dealerId: string,
  plan: SyncPlan,
  now: string,
): Promise<void> {
  const db = serviceClient();
  for (let at = 0; at < plan.insert.length; at += 200) {
    const { error } = await db.from("reviews").insert(
      plan.insert.slice(at, at + 200).map((review) => ({
        ...columns(review, now),
        dealer_id: dealerId,
        source: "google",
        external_id: review.externalId,
        is_published: false,
      })),
    );
    if (error) throw new Error("could not save new reviews");
  }
  for (const { id, review, cameBack } of plan.update) {
    const { error } = await db
      .from("reviews")
      .update({
        ...columns(review, now),
        // back on Google: shown in the admin again, still unpublished
        ...(cameBack ? { removed_at: null } : {}),
      })
      .eq("dealer_id", dealerId)
      .eq("id", id);
    if (error) throw new Error("could not update a review");
  }
  if (plan.remove.length > 0) {
    const { error } = await db
      .from("reviews")
      .update({ removed_at: now, is_published: false, featured_order: null })
      .eq("dealer_id", dealerId)
      .in("id", plan.remove);
    if (error) throw new Error("could not mark removed reviews");
  }
}

export async function saveSyncResult(
  dealerId: string,
  result: { rating: number | null; count: number | null; error: string | null },
  now: string,
): Promise<void> {
  await serviceClient()
    .from("dealer_private")
    .update(
      result.error
        ? { google_sync_error: result.error }
        : {
            google_rating: result.rating,
            google_review_count: result.count,
            google_synced_at: now,
            google_sync_error: null,
          },
    )
    .eq("dealer_id", dealerId);
}

// Google's 30-day storage limit (SPEC 26.2): every Google review that was not
// brought in again in time is deleted, for every dealer, connected or not
export async function deleteStaleGoogleReviews(
  before: string,
): Promise<number> {
  const { data } = await serviceClient()
    .from("reviews")
    .delete()
    .eq("source", "google")
    .or(`last_synced_at.is.null,last_synced_at.lt.${before}`)
    .select("id");
  return data?.length ?? 0;
}

export async function lastSyncedAt(dealerId: string): Promise<string | null> {
  const { data } = await serviceClient()
    .from("dealer_private")
    .select("google_synced_at")
    .eq("dealer_id", dealerId)
    .maybeSingle();
  return data?.google_synced_at ?? null;
}
