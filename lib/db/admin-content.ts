import { publicFileUrl } from "@/lib/storage/urls";
import type { SessionClient } from "@/lib/supabase/session";
import type {
  PageValues,
  ReviewValues,
  TeamValues,
} from "@/lib/validation/forms";
import type { PageKey } from "./content";

type ListTable = "reviews" | "team_members";

export type AdminReview = ReviewValues & { id: string; isPublished: boolean };
export type AdminTeamMember = TeamValues & {
  id: string;
  isPublished: boolean;
  photoUrl: string | null;
};
export type AdminPage = PageValues & { key: PageKey };

export async function adminListReviews(
  supabase: SessionClient,
  dealerId: string,
): Promise<AdminReview[]> {
  const { data } = await supabase
    .from("reviews")
    .select("*")
    .eq("dealer_id", dealerId)
    .order("sort_order")
    .order("created_at");
  return (data ?? []).map((row) => ({
    id: row.id,
    author: row.author,
    rating: row.rating ?? undefined,
    body: row.body,
    source: row.source_label ?? undefined,
    reviewDate: row.review_date ?? undefined,
    isPublished: row.is_published,
  }));
}

export async function adminListTeam(
  supabase: SessionClient,
  dealerId: string,
): Promise<AdminTeamMember[]> {
  const { data } = await supabase
    .from("team_members")
    .select("*")
    .eq("dealer_id", dealerId)
    .order("sort_order")
    .order("created_at");
  return (data ?? []).map((row) => ({
    id: row.id,
    name: row.name,
    title: row.title ?? undefined,
    email: row.email ?? undefined,
    phone: row.phone ?? undefined,
    isPublished: row.is_published,
    photoUrl: publicFileUrl("dealer-assets", row.photo_path),
  }));
}

// the next free position at the end of a list
async function nextOrder(
  supabase: SessionClient,
  table: ListTable,
  dealerId: string,
): Promise<number> {
  const { data } = await supabase
    .from(table)
    .select("sort_order")
    .eq("dealer_id", dealerId)
    .order("sort_order", { ascending: false })
    .limit(1)
    .maybeSingle();
  return (data?.sort_order ?? -1) + 1;
}

// adds a review, or saves an existing one when id is given
export async function adminSaveReview(
  supabase: SessionClient,
  dealerId: string,
  id: string | null,
  values: ReviewValues,
): Promise<boolean> {
  const columns = {
    author: values.author,
    rating: values.rating ?? null,
    body: values.body,
    source_label: values.source ?? null,
    review_date: values.reviewDate ?? null,
  };
  if (id) {
    const { data } = await supabase
      .from("reviews")
      .update(columns)
      .eq("dealer_id", dealerId)
      .eq("id", id)
      .select("id");
    return (data?.length ?? 0) === 1;
  }
  const { error } = await supabase.from("reviews").insert({
    ...columns,
    dealer_id: dealerId,
    sort_order: await nextOrder(supabase, "reviews", dealerId),
  });
  return !error;
}

// adds a team member, or saves an existing one when id is given
export async function adminSaveTeamMember(
  supabase: SessionClient,
  dealerId: string,
  id: string | null,
  values: TeamValues,
): Promise<boolean> {
  const columns = {
    name: values.name,
    title: values.title ?? null,
    email: values.email ?? null,
    phone: values.phone ?? null,
  };
  if (id) {
    const { data } = await supabase
      .from("team_members")
      .update(columns)
      .eq("dealer_id", dealerId)
      .eq("id", id)
      .select("id");
    return (data?.length ?? 0) === 1;
  }
  const { error } = await supabase.from("team_members").insert({
    ...columns,
    dealer_id: dealerId,
    sort_order: await nextOrder(supabase, "team_members", dealerId),
  });
  return !error;
}

// shows or hides a review or team member on the public site
export async function adminSetPublished(
  supabase: SessionClient,
  table: ListTable,
  dealerId: string,
  id: string,
  isPublished: boolean,
): Promise<void> {
  await supabase
    .from(table)
    .update({ is_published: isPublished })
    .eq("dealer_id", dealerId)
    .eq("id", id);
}

// moves a row one place up or down by rewriting the whole order
export async function adminMove(
  supabase: SessionClient,
  table: ListTable,
  dealerId: string,
  id: string,
  direction: -1 | 1,
): Promise<void> {
  const { data } = await supabase
    .from(table)
    .select("id")
    .eq("dealer_id", dealerId)
    .order("sort_order")
    .order("created_at");
  const ids = (data ?? []).map((row) => row.id);
  const from = ids.indexOf(id);
  const to = from + direction;
  if (from < 0 || to < 0 || to >= ids.length) return;
  [ids[from], ids[to]] = [ids[to], ids[from]];

  await Promise.all(
    ids.map((rowId, index) =>
      supabase
        .from(table)
        .update({ sort_order: index })
        .eq("dealer_id", dealerId)
        .eq("id", rowId),
    ),
  );
}

export async function adminDeleteReview(
  supabase: SessionClient,
  dealerId: string,
  id: string,
): Promise<void> {
  await supabase
    .from("reviews")
    .delete()
    .eq("dealer_id", dealerId)
    .eq("id", id);
}

// deletes a team member and returns their photo path, if any
export async function adminDeleteTeamMember(
  supabase: SessionClient,
  dealerId: string,
  id: string,
): Promise<string | null> {
  const { data } = await supabase
    .from("team_members")
    .delete()
    .eq("dealer_id", dealerId)
    .eq("id", id)
    .select("photo_path");
  return data?.[0]?.photo_path ?? null;
}

// sets or clears a team photo and returns the path it replaced
export async function adminSetTeamPhoto(
  supabase: SessionClient,
  dealerId: string,
  id: string,
  path: string | null,
): Promise<{ ok: boolean; previous: string | null }> {
  const { data: current } = await supabase
    .from("team_members")
    .select("photo_path")
    .eq("dealer_id", dealerId)
    .eq("id", id)
    .maybeSingle();
  if (!current) return { ok: false, previous: null };

  const { data } = await supabase
    .from("team_members")
    .update({ photo_path: path })
    .eq("dealer_id", dealerId)
    .eq("id", id)
    .select("id");
  return { ok: (data?.length ?? 0) === 1, previous: current.photo_path };
}

export async function adminListPages(
  supabase: SessionClient,
  dealerId: string,
): Promise<AdminPage[]> {
  const { data } = await supabase
    .from("pages")
    .select("key, title, content_md")
    .eq("dealer_id", dealerId);
  return (data ?? []).map((row) => ({
    key: row.key as PageKey,
    title: row.title,
    contentMd: row.content_md,
  }));
}

// saves one of the three pages, creating it when the dealer has none yet
export async function adminSavePage(
  supabase: SessionClient,
  dealerId: string,
  key: PageKey,
  values: PageValues,
): Promise<boolean> {
  const { error } = await supabase.from("pages").upsert(
    {
      dealer_id: dealerId,
      key,
      title: values.title,
      content_md: values.contentMd,
    },
    { onConflict: "dealer_id,key" },
  );
  return !error;
}
