"use server";

import { createHash } from "node:crypto";
import { headers } from "next/headers";
import type { ActionResult } from "@/lib/action-result";
import { getDealerBySlug } from "@/lib/db/dealers";
import {
  countRecentLeads,
  createLead,
  getLeadEmails,
  getPublicVehicle,
  saveLeadEmailError,
} from "@/lib/db/leads";
import type { DealerPublic } from "@/lib/db/models";
import { sendEmail } from "@/lib/email/send";
import {
  dealerLeadEmail,
  shopperConfirmationEmail,
} from "@/lib/email/templates";
import { currentDealerSlug } from "@/lib/tenant/current";
import {
  dateInZone,
  isTestDriveDate,
  leadDetails,
  leadSchema,
  type LeadMode,
  type LeadValues,
} from "@/lib/validation/lead";

const TRY_AGAIN = "Something went wrong. Please call us instead.";
const RATE_LIMIT = 5;
const RATE_WINDOW_MS = 10 * 60 * 1000;

const TYPE_LABELS: Record<LeadMode, string> = {
  contact: "contact",
  vehicle_inquiry: "car question",
  test_drive: "test drive",
  trade_in: "trade-in",
};

const DETAIL_LABELS: Record<string, string> = {
  preferredDate: "Preferred date",
  preferredTime: "Preferred time",
  year: "Trade-in year",
  make: "Trade-in make",
  model: "Trade-in model",
  trim: "Trade-in trim",
  odometerKm: "Trade-in odometer (km)",
  condition: "Trade-in condition",
  vin: "Trade-in VIN",
  notes: "Trade-in notes",
};

// emails the dealer and confirms to the shopper (SPEC 14 steps 6 and 7)
async function sendLeadEmails(
  dealer: DealerPublic,
  lead: LeadValues,
  leadId: string,
  details: Record<string, string | number>,
  carTitle: string | null,
  sourceUrl: string | null,
) {
  const local = dealer.primaryHostname.endsWith("localhost");
  const adminUrl = `${local ? "http" : "https"}://${dealer.primaryHostname}/admin/leads/${leadId}`;
  const fields: Array<[string, string]> = [
    ["Name", lead.name],
    ["Email", lead.email ?? ""],
    ["Phone", lead.phone ?? ""],
    ["Car", carTitle ?? ""],
    ["Message", lead.message ?? ""],
    ...Object.entries(details).map(([key, value]): [string, string] => [
      DETAIL_LABELS[key] ?? key,
      String(value),
    ]),
    ["Sent from", sourceUrl ?? ""],
  ];

  const privateEmails = await getLeadEmails(dealer.id);
  await sendEmail({
    ...dealerLeadEmail({
      dealerName: dealer.name,
      typeLabel: TYPE_LABELS[lead.mode],
      name: lead.name,
      fields: fields.filter(([, value]) => value !== ""),
      adminUrl,
    }),
    fromName: `${dealer.name} website`,
    to:
      privateEmails.length > 0
        ? privateEmails
        : dealer.email
          ? [dealer.email]
          : [],
    replyTo: lead.email,
  });

  if (lead.email) {
    await sendEmail({
      ...shopperConfirmationEmail(dealer.name, lead.name, dealer.phone),
      fromName: dealer.name,
      to: [lead.email],
      replyTo: dealer.email ?? undefined,
    });
  }
}

// The one public form action. It runs with no login: shoppers are anonymous.
export async function submitLeadAction(input: unknown): Promise<ActionResult> {
  const dealer = await getDealerBySlug(await currentDealerSlug());
  if (!dealer) return { ok: false, error: TRY_AGAIN };

  const parsed = leadSchema.safeParse(input);
  if (!parsed.success) {
    return { ok: false, error: parsed.error.issues[0].message };
  }
  const lead = parsed.data;

  // a filled honeypot means a bot: answer "success" and save nothing
  if (lead.company) return { ok: true };

  if (
    (lead.mode === "test_drive" && !dealer.features.testDrive) ||
    (lead.mode === "trade_in" && !dealer.features.tradeIn)
  ) {
    return { ok: false, error: TRY_AGAIN };
  }
  if (
    lead.mode === "test_drive" &&
    !isTestDriveDate(
      lead.preferredDate,
      dateInZone(new Date(), dealer.timezone),
    )
  ) {
    return {
      ok: false,
      error: "Choose a date from today to 60 days from now.",
    };
  }

  const salt = process.env.IP_HASH_SALT;
  if (!salt) {
    console.error("IP_HASH_SALT is missing; leads cannot be saved");
    return { ok: false, error: TRY_AGAIN };
  }
  const requestHeaders = await headers();
  const ip =
    requestHeaders.get("x-forwarded-for")?.split(",")[0]?.trim() || "unknown";
  const ipHash = createHash("sha256")
    .update(ip + salt)
    .digest("hex");
  const since = new Date(Date.now() - RATE_WINDOW_MS).toISOString();
  if ((await countRecentLeads(dealer.id, ipHash, since)) >= RATE_LIMIT) {
    return { ok: false, error: "Please try again later." };
  }

  const vehicleId = "vehicleId" in lead ? (lead.vehicleId ?? null) : null;
  const vehicle = vehicleId
    ? await getPublicVehicle(dealer.id, vehicleId)
    : null;
  if (vehicleId && !vehicle) {
    return { ok: false, error: "That car is no longer available." };
  }

  const details = leadDetails(lead);
  const sourceUrl = requestHeaders.get("referer")?.slice(0, 500) ?? null;
  const leadId = await createLead({
    dealerId: dealer.id,
    type: lead.mode,
    vehicleId,
    name: lead.name,
    email: lead.email ?? null,
    phone: lead.phone ?? null,
    message: lead.message ?? null,
    details,
    sourceUrl,
    ipHash,
  });
  if (!leadId) return { ok: false, error: TRY_AGAIN };

  // a failed email never loses the lead: the reason is stored on it
  try {
    await sendLeadEmails(
      dealer,
      lead,
      leadId,
      details,
      vehicle?.title ?? null,
      sourceUrl,
    );
  } catch (cause) {
    const reason = cause instanceof Error ? cause.message : "unknown error";
    console.error(`Lead ${leadId}: email failed: ${reason}`);
    await saveLeadEmailError(leadId, details, reason);
  }

  return { ok: true };
}
