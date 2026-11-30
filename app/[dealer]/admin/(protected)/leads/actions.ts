"use server";

import { z } from "zod";
import type { ActionResult } from "@/lib/action-result";
import { requireDealerMember } from "@/lib/auth/guards";
import { deleteLead, setLeadStatus } from "@/lib/db/leads";
import { sessionClient } from "@/lib/supabase/session";
import { currentDealerSlug } from "@/lib/tenant/current";

const id = z.uuid();
const status = z.enum(["new", "contacted", "closed"]);
const GONE: ActionResult = { ok: false, error: "This lead no longer exists." };

export async function setLeadStatusAction(
  leadId: string,
  nextStatus: string,
): Promise<ActionResult> {
  const { dealer } = await requireDealerMember(await currentDealerSlug());
  const parsed = status.safeParse(nextStatus);
  if (!id.safeParse(leadId).success || !parsed.success) return GONE;

  const saved = await setLeadStatus(
    await sessionClient(),
    dealer.id,
    leadId,
    parsed.data,
  );
  return saved ? { ok: true } : GONE;
}

export async function deleteLeadAction(leadId: string): Promise<ActionResult> {
  const { dealer } = await requireDealerMember(await currentDealerSlug());
  if (!id.safeParse(leadId).success) return GONE;

  const removed = await deleteLead(await sessionClient(), dealer.id, leadId);
  return removed ? { ok: true } : GONE;
}
