import { cacheLife, cacheTag } from "next/cache";
import { publicFileUrl } from "@/lib/storage/urls";
import { publicClient } from "@/lib/supabase/public";

export type Review = {
  id: string;
  author: string;
  rating: number | null;
  body: string;
  source: string | null;
  reviewDate: string | null;
};

export type TeamMember = {
  id: string;
  name: string;
  title: string | null;
  photoUrl: string | null;
  email: string | null;
  phone: string | null;
};

export type PageKey = "about" | "privacy" | "terms";
export type PageContent = { title: string; contentMd: string };

const contentTag = (dealerId: string) => `dealer:${dealerId}:content`;

// published reviews in the dealer's chosen order
export async function listReviews(dealerId: string): Promise<Review[]> {
  "use cache";
  cacheLife("hours");
  cacheTag(contentTag(dealerId));

  const { data } = await publicClient()
    .from("reviews")
    .select("id, author, rating, body, source_label, review_date")
    .eq("dealer_id", dealerId)
    .eq("is_published", true)
    .order("sort_order")
    .order("created_at");
  return (data ?? []).map((row) => ({
    id: row.id,
    author: row.author,
    rating: row.rating,
    body: row.body,
    source: row.source_label,
    reviewDate: row.review_date,
  }));
}

// published team members in the dealer's chosen order
export async function listTeam(dealerId: string): Promise<TeamMember[]> {
  "use cache";
  cacheLife("hours");
  cacheTag(contentTag(dealerId));

  const { data } = await publicClient()
    .from("team_members")
    .select("id, name, title, photo_path, email, phone")
    .eq("dealer_id", dealerId)
    .eq("is_published", true)
    .order("sort_order")
    .order("created_at");
  return (data ?? []).map((row) => ({
    id: row.id,
    name: row.name,
    title: row.title,
    photoUrl: publicFileUrl("dealer-assets", row.photo_path),
    email: row.email,
    phone: row.phone,
  }));
}

// one of the three editable pages, or null when the dealer has not written it
export async function getPage(
  dealerId: string,
  key: PageKey,
): Promise<PageContent | null> {
  "use cache";
  cacheLife("hours");
  cacheTag(contentTag(dealerId));

  const { data } = await publicClient()
    .from("pages")
    .select("title, content_md")
    .eq("dealer_id", dealerId)
    .eq("key", key)
    .maybeSingle();
  return data ? { title: data.title, contentMd: data.content_md } : null;
}
