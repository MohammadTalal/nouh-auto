"use server";

import { refresh, updateTag } from "next/cache";
import { z } from "zod";
import type { ActionResult } from "@/lib/action-result";
import { requireDealerMember } from "@/lib/auth/guards";
import {
  adminDeleteManualReview,
  adminSaveManualReview,
  adminSetFeatured,
  adminSetPublished,
  MAX_FEATURED,
} from "@/lib/db/reviews";
import { lastSyncedAt } from "@/lib/db/google-sync";
import { syncDealer } from "@/lib/google/sync";
import { sessionClient } from "@/lib/supabase/session";
import { currentDealerSlug } from "@/lib/tenant/current";
import { FORM_PARSERS } from "@/lib/validation/forms";

const ids = z.array(z.uuid()).min(1).max(1000);
const TRY_AGAIN = "Could not save. Please try again.";

// the public site shows the change at once
function changed(dealerId: string): void {
  updateTag(`dealer:${dealerId}:content`);
  refresh();
}

// publishes or hides one review or many
export async function setReviewsPublishedAction(
  reviewIds: string[],
  published: boolean,
): Promise<ActionResult<{ count: number }>> {
  const { dealer } = await requireDealerMember(await currentDealerSlug());
  const parsed = ids.safeParse(reviewIds);
  if (!parsed.success || typeof published !== "boolean") {
    return { ok: false, error: TRY_AGAIN };
  }
  const count = await adminSetPublished(
    await sessionClient(),
    dealer.id,
    parsed.data,
    published,
  );
  changed(dealer.id);
  return { ok: true, data: { count } };
}

// the reviews on the home page, in this order
export async function setFeaturedReviewsAction(
  reviewIds: string[],
): Promise<ActionResult> {
  const { dealer } = await requireDealerMember(await currentDealerSlug());
  const parsed = z.array(z.uuid()).max(MAX_FEATURED).safeParse(reviewIds);
  if (!parsed.success || new Set(parsed.data).size !== parsed.data.length) {
    return {
      ok: false,
      error: `Pick up to ${MAX_FEATURED} published reviews.`,
    };
  }
  const saved = await adminSetFeatured(
    await sessionClient(),
    dealer.id,
    parsed.data,
  );
  if (!saved) {
    return {
      ok: false,
      error: `Pick up to ${MAX_FEATURED} published reviews.`,
    };
  }
  changed(dealer.id);
  return { ok: true };
}

// a review added by hand, or a change to one
export async function saveManualReviewAction(
  reviewId: string | null,
  formData: FormData,
): Promise<ActionResult> {
  const { dealer } = await requireDealerMember(await currentDealerSlug());
  const parsed = FORM_PARSERS.review(formData);
  if (!parsed.ok) return parsed;
  if (reviewId !== null && !z.uuid().safeParse(reviewId).success) {
    return { ok: false, error: TRY_AGAIN };
  }
  const saved = await adminSaveManualReview(
    await sessionClient(),
    dealer.id,
    reviewId,
    parsed.data,
  );
  if (!saved) return { ok: false, error: TRY_AGAIN };
  changed(dealer.id);
  return { ok: true };
}

export async function deleteManualReviewAction(
  reviewId: string,
): Promise<ActionResult> {
  const { dealer } = await requireDealerMember(await currentDealerSlug());
  if (!z.uuid().safeParse(reviewId).success) {
    return { ok: false, error: TRY_AGAIN };
  }
  const deleted = await adminDeleteManualReview(
    await sessionClient(),
    dealer.id,
    reviewId,
  );
  if (!deleted) return { ok: false, error: "Could not delete this review." };
  changed(dealer.id);
  return { ok: true };
}

const SYNC_EVERY_MS = 10 * 60 * 1000;

// "Sync now": brings in this dealer's Google reviews at once (SPEC 26.4)
export async function syncGoogleReviewsAction(): Promise<
  ActionResult<{ added: number; removed: number }>
> {
  const { dealer } = await requireDealerMember(await currentDealerSlug());
  const last = await lastSyncedAt(dealer.id);
  if (last && Date.now() - Date.parse(last) < SYNC_EVERY_MS) {
    return {
      ok: false,
      error: "Google was checked a few minutes ago. Try again in 10 minutes.",
    };
  }
  const outcome = await syncDealer(dealer.id);
  if (!outcome.ok) {
    return {
      ok: false,
      error: `Google could not be checked: ${outcome.error}`,
    };
  }
  refresh();
  return {
    ok: true,
    data: { added: outcome.added, removed: outcome.removed },
  };
}
