// Creates one dealer, its private row, its domain, its template pages and its
// first user. Run by Talal by hand (CLAUDE.md rule 6). Example:
//
//   pnpm tsx --env-file=.env.production.local scripts/create-dealer.ts \
//     --slug nouh-auto --name "Nouh Auto" --hostname nouhauto.netlify.app \
//     --email owner@example.com --password "a-temporary-password"
//
// The env file needs NEXT_PUBLIC_SUPABASE_URL and SUPABASE_SECRET_KEY.
import { createClient } from "@supabase/supabase-js";
import { parseArgs } from "node:util";
import { PAGE_TEMPLATES } from "../lib/db/page-templates";
import type { Database } from "../lib/db/types";

const { values } = parseArgs({
  options: {
    slug: { type: "string" },
    name: { type: "string" },
    hostname: { type: "string" },
    email: { type: "string" },
    password: { type: "string" },
    "dry-run": { type: "boolean", default: false },
  },
});

function fail(message: string): never {
  console.error(`Error: ${message}`);
  process.exit(1);
}

const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const secret = process.env.SUPABASE_SECRET_KEY;
if (!url || !secret) {
  fail("NEXT_PUBLIC_SUPABASE_URL and SUPABASE_SECRET_KEY must be set.");
}

const slug = values.slug ?? "";
const name = values.name?.trim() ?? "";
const hostname = (values.hostname ?? "").toLowerCase().replace(/:\d+$/, "");
const email = values.email?.trim().toLowerCase() ?? "";
const password = values.password ?? "";

if (!/^[a-z0-9]+(-[a-z0-9]+)*$/.test(slug)) {
  fail("--slug must be lower-case letters, numbers and single hyphens.");
}
if (!name) fail("--name is required.");
if (!/^[a-z0-9.-]+\.[a-z]{2,}$|^[a-z0-9-]+\.localhost$/.test(hostname)) {
  fail("--hostname must be a hostname with no port, for example example.ca.");
}
if (!/^\S+@\S+\.\S+$/.test(email)) fail("--email must be an email address.");
if (password.length < 10) fail("--password must be at least 10 characters.");

console.log(`Database: ${url}`);
console.log(`Dealer:   ${name} (${slug}) on ${hostname}`);
console.log(`Owner:    ${email}`);
if (values["dry-run"]) {
  console.log("Dry run: nothing was changed.");
  process.exit(0);
}

const db = createClient<Database>(url, secret, {
  auth: { persistSession: false, autoRefreshToken: false },
});

const stop = (step: string, error: { message: string } | null) => {
  if (error) fail(`${step}: ${error.message}`);
};

async function main() {
  const existing = await db
    .from("dealers")
    .select("id")
    .eq("slug", slug)
    .maybeSingle();
  if (existing.data) fail(`A dealer with the slug "${slug}" already exists.`);
  const taken = await db
    .from("dealer_domains")
    .select("id")
    .eq("hostname", hostname)
    .maybeSingle();
  if (taken.data) fail(`The hostname "${hostname}" is already in use.`);

  // only real details: everything else stays empty for the dealer to fill in
  const created = await db
    .from("dealers")
    .insert({ slug, name })
    .select("id")
    .single();
  stop("create dealer", created.error);
  const dealerId = created.data!.id;

  stop(
    "create private settings",
    (
      await db
        .from("dealer_private")
        .insert({ dealer_id: dealerId, lead_emails: [email] })
    ).error,
  );
  stop(
    "create domain",
    (
      await db
        .from("dealer_domains")
        .insert({ dealer_id: dealerId, hostname, is_primary: true })
    ).error,
  );
  stop(
    "create pages",
    (
      await db
        .from("pages")
        .insert(
          PAGE_TEMPLATES.map((page) => ({ ...page, dealer_id: dealerId })),
        )
    ).error,
  );

  const user = await db.auth.admin.createUser({
    email,
    password,
    email_confirm: true,
  });
  if (user.error || !user.data.user) {
    fail(`create user: ${user.error?.message ?? "no user returned"}`);
  }
  stop(
    "link user to dealer",
    (
      await db.from("dealer_users").insert({
        dealer_id: dealerId,
        user_id: user.data.user.id,
        role: "owner",
      })
    ).error,
  );

  console.log(`Done. Dealer id: ${dealerId}`);
  console.log(
    `Log in at https://${hostname}/admin/login, then change the password under Account.`,
  );
}

main().catch((error) =>
  fail(error instanceof Error ? error.message : String(error)),
);
