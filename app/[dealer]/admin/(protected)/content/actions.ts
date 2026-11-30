"use server";

import { updateTag } from "next/cache";
import { z } from "zod";
import type { ActionResult } from "@/lib/action-result";
import { requireDealerMember } from "@/lib/auth/guards";
import {
  adminDeleteReview,
  adminDeleteTeamMember,
  adminMove,
  adminSavePage,
  adminSaveReview,
  adminSaveTeamMember,
  adminSetPublished,
  adminSetTeamPhoto,
} from "@/lib/db/admin-content";
import { isDealerAssetPath } from "@/lib/storage/paths";
import { removeFiles } from "@/lib/storage/server";
import { sessionClient } from "@/lib/supabase/session";
import { currentDealerSlug } from "@/lib/tenant/current";
import { FORM_PARSERS } from "@/lib/validation/forms";

const TRY_AGAIN = "Could not save. Please try again.";
const id = z.uuid();
const table = z.enum(["reviews", "team_members"]);
const pageKey = z.enum(["about", "privacy", "terms"]);

const failed: ActionResult = { ok: false, error: TRY_AGAIN };
const done = (dealerId: string): ActionResult => {
  updateTag(`dealer:${dealerId}:content`);
  return { ok: true };
};

export async function saveReviewAction(
  reviewId: string | null,
  formData: FormData,
): Promise<ActionResult> {
  const { dealer } = await requireDealerMember(await currentDealerSlug());
  const parsed = FORM_PARSERS.review(formData);
  if (!parsed.ok) return parsed;
  if (reviewId !== null && !id.safeParse(reviewId).success) return failed;

  const saved = await adminSaveReview(
    await sessionClient(),
    dealer.id,
    reviewId,
    parsed.data,
  );
  return saved ? done(dealer.id) : failed;
}

export async function saveTeamMemberAction(
  memberId: string | null,
  formData: FormData,
): Promise<ActionResult> {
  const { dealer } = await requireDealerMember(await currentDealerSlug());
  const parsed = FORM_PARSERS.team(formData);
  if (!parsed.ok) return parsed;
  if (memberId !== null && !id.safeParse(memberId).success) return failed;

  const saved = await adminSaveTeamMember(
    await sessionClient(),
    dealer.id,
    memberId,
    parsed.data,
  );
  return saved ? done(dealer.id) : failed;
}

// the row buttons post plain forms, so these return nothing
export async function moveRowAction(
  tableName: string,
  rowId: string,
  direction: number,
): Promise<void> {
  const { dealer } = await requireDealerMember(await currentDealerSlug());
  const parsedTable = table.safeParse(tableName);
  if (!parsedTable.success || !id.safeParse(rowId).success) return;

  await adminMove(
    await sessionClient(),
    parsedTable.data,
    dealer.id,
    rowId,
    direction < 0 ? -1 : 1,
  );
  done(dealer.id);
}

export async function setPublishedAction(
  tableName: string,
  rowId: string,
  isPublished: boolean,
): Promise<void> {
  const { dealer } = await requireDealerMember(await currentDealerSlug());
  const parsedTable = table.safeParse(tableName);
  if (!parsedTable.success || !id.safeParse(rowId).success) return;

  await adminSetPublished(
    await sessionClient(),
    parsedTable.data,
    dealer.id,
    rowId,
    isPublished === true,
  );
  done(dealer.id);
}

export async function deleteRowAction(
  tableName: string,
  rowId: string,
): Promise<void> {
  const { dealer } = await requireDealerMember(await currentDealerSlug());
  const parsedTable = table.safeParse(tableName);
  if (!parsedTable.success || !id.safeParse(rowId).success) return;

  const supabase = await sessionClient();
  if (parsedTable.data === "reviews") {
    await adminDeleteReview(supabase, dealer.id, rowId);
  } else {
    const photo = await adminDeleteTeamMember(supabase, dealer.id, rowId);
    if (photo) await removeFiles(supabase, "dealer-assets", [photo]);
  }
  done(dealer.id);
}

// records a team photo the browser just uploaded, or clears it
export async function saveTeamPhotoAction(
  memberId: string,
  path: string | null,
): Promise<ActionResult> {
  const { dealer } = await requireDealerMember(await currentDealerSlug());
  if (!id.safeParse(memberId).success) return failed;
  if (path !== null && !isDealerAssetPath(path, dealer.id, "team", memberId)) {
    return failed;
  }

  const supabase = await sessionClient();
  const result = await adminSetTeamPhoto(supabase, dealer.id, memberId, path);
  if (!result.ok) return failed;
  if (result.previous && result.previous !== path) {
    await removeFiles(supabase, "dealer-assets", [result.previous]);
  }
  return done(dealer.id);
}

export async function savePageAction(
  key: string,
  formData: FormData,
): Promise<ActionResult> {
  const { dealer } = await requireDealerMember(await currentDealerSlug());
  const parsedKey = pageKey.safeParse(key);
  const parsed = FORM_PARSERS.page(formData);
  if (!parsed.ok) return parsed;
  if (!parsedKey.success) return failed;

  const saved = await adminSavePage(
    await sessionClient(),
    dealer.id,
    parsedKey.data,
    parsed.data,
  );
  return saved ? done(dealer.id) : failed;
}
