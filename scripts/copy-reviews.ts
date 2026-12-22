// Copies a dealer's public reviews from an old Supabase project into the
// current one. Run by Talal by hand (CLAUDE.md rule 6). Example:
//
//   pnpm tsx --env-file=.env.cloud --env-file=.env.old scripts/copy-reviews.ts \
//     --slug nouh-auto --dry-run
//
// .env.cloud: NEXT_PUBLIC_SUPABASE_URL and SUPABASE_SECRET_KEY of the NEW project.
// .env.old:   OLD_SUPABASE_URL and OLD_SUPABASE_PUBLISHABLE_KEY of the OLD project.
// The old project is only read, with its public key, so only reviews the
// public could see are copied. A review already in the new project is skipped,
// so running it twice adds nothing. Review text is never printed.
import { createClient } from "@supabase/supabase-js";
import { parseArgs } from "node:util";
import type { Database } from "../lib/db/types";

const { values } = parseArgs({
  options: {
    slug: { type: "string" },
    // the dealer's slug in the old project, when it was different
    "old-slug": { type: "string" },
    "dry-run": { type: "boolean", default: false },
  },
});

function fail(message: string): never {
  console.error(`Error: ${message}`);
  process.exit(1);
}

const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const secret = process.env.SUPABASE_SECRET_KEY;
const oldUrl = process.env.OLD_SUPABASE_URL;
const oldKey = process.env.OLD_SUPABASE_PUBLISHABLE_KEY;
if (!url || !secret) {
  fail("NEXT_PUBLIC_SUPABASE_URL and SUPABASE_SECRET_KEY must be set.");
}
if (!oldUrl || !oldKey) {
  fail("OLD_SUPABASE_URL and OLD_SUPABASE_PUBLISHABLE_KEY must be set.");
}
if (oldKey.startsWith("sb_secret_")) {
  fail("Use the old project's publishable key, not its secret key.");
}
if (oldUrl === url) fail("The old and new projects are the same.");

const slug = values.slug ?? "";
const oldSlug = values["old-slug"] ?? slug;
if (!/^[a-z0-9]+(-[a-z0-9]+)*$/.test(slug)) {
  fail("--slug must be lower-case letters, numbers and single hyphens.");
}

const options = { auth: { persistSession: false, autoRefreshToken: false } };
const from = createClient<Database>(oldUrl, oldKey, options);
const to = createClient<Database>(url, secret, options);

async function dealerId(
  db: typeof from,
  dealerSlug: string,
  where: string,
): Promise<string> {
  const { data, error } = await db
    .from("dealers")
    .select("id")
    .eq("slug", dealerSlug)
    .maybeSingle();
  if (error) fail(`Could not read the ${where} project: ${error.message}`);
  if (!data) fail(`No dealer "${dealerSlug}" in the ${where} project.`);
  return data.id;
}

async function main() {
  const oldDealer = await dealerId(from, oldSlug, "old");
  const newDealer = await dealerId(to, slug, "new");

  const COLUMNS =
    "author, rating, body, source_label, review_date, sort_order, is_published, source, external_id, author_photo_url, reply_text, featured_order, last_synced_at";

  const { data: reviews, error: readError } = await from
    .from("reviews")
    .select(COLUMNS)
    .eq("dealer_id", oldDealer)
    .order("sort_order");
  if (readError) fail(`Could not read the old reviews: ${readError.message}`);

  const { data: present, error: presentError } = await to
    .from("reviews")
    .select("author, body, external_id")
    .eq("dealer_id", newDealer);
  if (presentError)
    fail(`Could not read the new reviews: ${presentError.message}`);

  // a Google review is the same by its Google id; another by author and text
  const key = (review: {
    author: string;
    body: string;
    external_id: string | null;
  }) => review.external_id ?? `${review.author}\n${review.body}`;
  const known = new Set(present.map(key));
  const fresh = reviews.filter((review) => !known.has(key(review)));

  const google = fresh.filter((review) => review.source === "google").length;
  console.log(`Old project: ${oldUrl}`);
  console.log(`New project: ${url}`);
  console.log(
    `Reviews found: ${reviews.length}. New to copy: ${fresh.length} (${google} from Google, ${fresh.length - google} added by hand).`,
  );
  if (values["dry-run"]) {
    console.log("Dry run: nothing was changed.");
    process.exit(0);
  }
  if (fresh.length === 0) {
    console.log("Nothing to copy.");
    process.exit(0);
  }

  const { error: writeError } = await to
    .from("reviews")
    .insert(fresh.map((review) => ({ ...review, dealer_id: newDealer })));
  if (writeError) fail(`Could not save the reviews: ${writeError.message}`);
  console.log(`Copied ${fresh.length} reviews.`);
}

main().catch(() => fail("The copy stopped unexpectedly."));
