// What one sync changes (SPEC 26.4). Pure: it compares the Google reviews the
// dealer has stored with the full list Google just gave.
import type { GoogleReview } from "./parse";

export const KEEP_DAYS = 30;

export type StoredGoogleReview = {
  id: string;
  externalId: string;
  author: string;
  photoUrl: string | null;
  rating: number | null;
  body: string;
  date: string | null;
  reply: string | null;
  removed: boolean;
};

export type SyncPlan = {
  // new on Google: stored unpublished
  insert: GoogleReview[];
  // still on Google: the changed fields, and every one gets a fresh last_synced_at
  update: Array<{ id: string; review: GoogleReview; cameBack: boolean }>;
  // no longer returned by Google: hidden, marked "Removed on Google"
  remove: string[];
};

export function planSync(
  stored: StoredGoogleReview[],
  fetched: GoogleReview[],
): SyncPlan {
  const byId = new Map(stored.map((row) => [row.externalId, row]));
  const seen = new Set<string>();
  const plan: SyncPlan = { insert: [], update: [], remove: [] };
  for (const review of fetched) {
    if (seen.has(review.externalId)) continue;
    seen.add(review.externalId);
    const row = byId.get(review.externalId);
    if (!row) plan.insert.push(review);
    else plan.update.push({ id: row.id, review, cameBack: row.removed });
  }
  for (const row of stored) {
    if (!seen.has(row.externalId) && !row.removed) plan.remove.push(row.id);
  }
  return plan;
}

// the moment before which an unrefreshed Google review must be deleted
export const staleBefore = (now: Date) =>
  new Date(now.getTime() - KEEP_DAYS * 24 * 60 * 60 * 1000).toISOString();
