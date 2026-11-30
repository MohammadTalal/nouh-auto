import "server-only";
import { publicClient } from "@/lib/supabase/public";
import { serviceClient } from "@/lib/supabase/service";
import type { SessionClient } from "@/lib/supabase/session";
import type { Database, Json } from "./types";

export type LeadType = Database["public"]["Enums"]["lead_type"];
export type LeadStatus = Database["public"]["Enums"]["lead_status"];

export type NewLead = {
  dealerId: string;
  type: LeadType;
  vehicleId: string | null;
  name: string;
  email: string | null;
  phone: string | null;
  message: string | null;
  details: Record<string, string | number>;
  sourceUrl: string | null;
  ipHash: string;
};

export type AdminLead = {
  id: string;
  type: LeadType;
  status: LeadStatus;
  name: string;
  email: string | null;
  phone: string | null;
  message: string | null;
  details: Record<string, Json | undefined>;
  consent: boolean;
  sourceUrl: string | null;
  createdAt: string;
  vehicle: { id: string; title: string; slug: string } | null;
};

// --- service functions: used only by the lead-submit action (rule 6) ---

// leads from one sender to one dealer since a point in time, for the rate limit
export async function countRecentLeads(
  dealerId: string,
  ipHash: string,
  sinceIso: string,
): Promise<number> {
  const { count } = await serviceClient()
    .from("leads")
    .select("id", { count: "exact", head: true })
    .eq("dealer_id", dealerId)
    .eq("ip_hash", ipHash)
    .gte("created_at", sinceIso);
  return count ?? 0;
}

export async function createLead(lead: NewLead): Promise<string | null> {
  const { data } = await serviceClient()
    .from("leads")
    .insert({
      dealer_id: lead.dealerId,
      type: lead.type,
      vehicle_id: lead.vehicleId,
      name: lead.name,
      email: lead.email,
      phone: lead.phone,
      message: lead.message,
      details: lead.details,
      consent: true,
      source_url: lead.sourceUrl,
      ip_hash: lead.ipHash,
    })
    .select("id")
    .single();
  return data?.id ?? null;
}

// the private emails that receive leads; empty when the dealer set none
export async function getLeadEmails(dealerId: string): Promise<string[]> {
  const { data } = await serviceClient()
    .from("dealer_private")
    .select("lead_emails")
    .eq("dealer_id", dealerId)
    .maybeSingle();
  return data?.lead_emails ?? [];
}

// records why an email could not be sent; the lead itself is already saved
export async function saveLeadEmailError(
  leadId: string,
  details: Record<string, string | number>,
  error: string,
): Promise<void> {
  await serviceClient()
    .from("leads")
    .update({ details: { ...details, emailError: error.slice(0, 300) } })
    .eq("id", leadId);
}

// a car a shopper may ask about: this dealer's and not a draft
export async function getPublicVehicle(
  dealerId: string,
  vehicleId: string,
): Promise<{ id: string; title: string; slug: string } | null> {
  const { data } = await publicClient()
    .from("vehicles")
    .select("id, slug, year, make, model, trim")
    .eq("dealer_id", dealerId)
    .eq("id", vehicleId)
    .neq("status", "draft")
    .maybeSingle();
  if (!data) return null;
  return {
    id: data.id,
    slug: data.slug,
    title: [data.year, data.make, data.model, data.trim]
      .filter(Boolean)
      .join(" "),
  };
}

// --- admin functions: run as the logged-in user, never cached ---

const LEAD_COLUMNS =
  "id, type, status, name, email, phone, message, details, consent, source_url, created_at, vehicles(id, slug, year, make, model, trim)";

type LeadRow = Pick<
  Database["public"]["Tables"]["leads"]["Row"],
  | "id"
  | "type"
  | "status"
  | "name"
  | "email"
  | "phone"
  | "message"
  | "details"
  | "consent"
  | "source_url"
  | "created_at"
> & {
  vehicles: {
    id: string;
    slug: string;
    year: number;
    make: string;
    model: string;
    trim: string | null;
  } | null;
};

function toLead(row: LeadRow): AdminLead {
  const car = row.vehicles;
  const details =
    row.details &&
    typeof row.details === "object" &&
    !Array.isArray(row.details)
      ? row.details
      : {};
  return {
    id: row.id,
    type: row.type,
    status: row.status,
    name: row.name,
    email: row.email,
    phone: row.phone,
    message: row.message,
    details,
    consent: row.consent,
    sourceUrl: row.source_url,
    createdAt: row.created_at,
    vehicle: car && {
      id: car.id,
      slug: car.slug,
      title: [car.year, car.make, car.model, car.trim]
        .filter(Boolean)
        .join(" "),
    },
  };
}

// leads newest first, with optional type and status filters
export async function adminListLeads(
  supabase: SessionClient,
  dealerId: string,
  filters: { type?: LeadType; status?: LeadStatus },
): Promise<AdminLead[]> {
  let query = supabase
    .from("leads")
    .select(LEAD_COLUMNS)
    .eq("dealer_id", dealerId);
  if (filters.type) query = query.eq("type", filters.type);
  if (filters.status) query = query.eq("status", filters.status);

  const { data, error } = await query
    .order("created_at", { ascending: false })
    .limit(200);
  if (error) throw new Error(`adminListLeads failed: ${error.message}`);
  return data.map(toLead);
}

export async function adminGetLead(
  supabase: SessionClient,
  dealerId: string,
  leadId: string,
): Promise<AdminLead | null> {
  const { data } = await supabase
    .from("leads")
    .select(LEAD_COLUMNS)
    .eq("dealer_id", dealerId)
    .eq("id", leadId)
    .maybeSingle();
  return data ? toLead(data) : null;
}

// the number in the sidebar badge
export async function adminCountNewLeads(
  supabase: SessionClient,
  dealerId: string,
): Promise<number> {
  const { count } = await supabase
    .from("leads")
    .select("id", { count: "exact", head: true })
    .eq("dealer_id", dealerId)
    .eq("status", "new");
  return count ?? 0;
}

export async function setLeadStatus(
  supabase: SessionClient,
  dealerId: string,
  leadId: string,
  status: LeadStatus,
): Promise<boolean> {
  const { data } = await supabase
    .from("leads")
    .update({ status })
    .eq("dealer_id", dealerId)
    .eq("id", leadId)
    .select("id");
  return (data?.length ?? 0) === 1;
}

export async function deleteLead(
  supabase: SessionClient,
  dealerId: string,
  leadId: string,
): Promise<boolean> {
  const { data } = await supabase
    .from("leads")
    .delete()
    .eq("dealer_id", dealerId)
    .eq("id", leadId)
    .select("id");
  return (data?.length ?? 0) === 1;
}
