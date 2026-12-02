import { cacheLife, cacheTag } from "next/cache";
import { publicFileUrl } from "@/lib/storage/urls";
import { publicClient } from "@/lib/supabase/public";

export type Review = {
  id: string;
  source: "manual" | "google";
  author: string;
  photoUrl: string | null;
  rating: number | null;
  body: string;
  // where a review added by hand was posted, for example "Facebook"
  label: string | null;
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

const REVIEW_COLUMNS =
  "id, source, author, author_photo_url, rating, body, source_label, review_date";

type ReviewRow = {
  id: string;
  source: string;
  author: string;
  author_photo_url: string | null;
  rating: number | null;
  body: string;
  source_label: string | null;
  review_date: string | null;
};

const toReview = (row: ReviewRow): Review => ({
  id: row.id,
  source: row.source === "google" ? "google" : "manual",
  author: row.author,
  photoUrl: row.author_photo_url,
  rating: row.rating,
  body: row.body,
  label: row.source_label,
  reviewDate: row.review_date,
});

// published reviews, newest first (SPEC 26.7); text exactly as written
export async function listReviews(dealerId: string): Promise<Review[]> {
  "use cache";
  cacheLife("hours");
  cacheTag(contentTag(dealerId));

  const { data } = await publicClient()
    .from("reviews")
    .select(REVIEW_COLUMNS)
    .eq("dealer_id", dealerId)
    .eq("is_published", true)
    .is("removed_at", null)
    .order("review_date", { ascending: false, nullsFirst: false })
    .order("created_at", { ascending: false })
    .limit(500);
  return (data ?? []).map(toReview);
}

// the home page: the featured reviews in their order, else the 3 newest
export async function listHomeReviews(dealerId: string): Promise<Review[]> {
  "use cache";
  cacheLife("hours");
  cacheTag(contentTag(dealerId));

  const { data: featured } = await publicClient()
    .from("reviews")
    .select(REVIEW_COLUMNS)
    .eq("dealer_id", dealerId)
    .eq("is_published", true)
    .is("removed_at", null)
    .not("featured_order", "is", null)
    .order("featured_order");
  if (featured && featured.length > 0) return featured.map(toReview);
  const { data } = await publicClient()
    .from("reviews")
    .select(REVIEW_COLUMNS)
    .eq("dealer_id", dealerId)
    .eq("is_published", true)
    .is("removed_at", null)
    .order("review_date", { ascending: false, nullsFirst: false })
    .order("created_at", { ascending: false })
    .limit(3);
  return (data ?? []).map(toReview);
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
