// Customer reviews and the Google connection (SPEC 26.3). Needs local Supabase
// with seed data: pnpm db:reset. Every review here is made up.
import { randomBytes } from "node:crypto";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import type { Database } from "@/lib/db/types";

const url = process.env.NEXT_PUBLIC_SUPABASE_URL ?? "";
const publishableKey = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ?? "";
const secretKey = process.env.SUPABASE_SECRET_KEY ?? "";
const password = process.env.SEED_PASSWORD ?? "";
const options = { auth: { persistSession: false, autoRefreshToken: false } };

type Client = SupabaseClient<Database>;
type Result = { data: unknown; error: unknown };

let service: Client;
let anon: Client;
let ownerA: Client;
let dealerA: string;
let dealerB: string;
const marker = `rls-${randomBytes(4).toString("hex")}`;

// refused by the database, or nothing came back
function expectBlocked(result: Result) {
  const rows = Array.isArray(result.data) ? result.data : [];
  expect(result.error !== null || rows.length === 0).toBe(true);
}

const dealerId = async (slug: string) =>
  (await service.from("dealers").select("id").eq("slug", slug).single()).data!
    .id;

// a Google review as the import would write it
async function googleReview(
  dealer: string,
  extra: Record<string, unknown> = {},
) {
  const { data, error } = await service
    .from("reviews")
    .insert({
      dealer_id: dealer,
      source: "google",
      external_id: `${marker}-${randomBytes(4).toString("hex")}`,
      author: "Test Reviewer",
      rating: 5,
      body: `Made-up text ${marker}`,
      is_published: false,
      ...extra,
    })
    .select("id")
    .single();
  if (error) throw new Error(error.message);
  return data.id;
}

beforeAll(async () => {
  if (!url || !publishableKey || !secretKey || !password) {
    throw new Error("Fill .env.local and run pnpm db:reset before the tests");
  }
  service = createClient<Database>(url, secretKey, options);
  anon = createClient<Database>(url, publishableKey, options);
  dealerA = await dealerId("north-star-auto");
  dealerB = await dealerId("lakeside-motors");
  ownerA = createClient<Database>(url, publishableKey, options);
  const { error } = await ownerA.auth.signInWithPassword({
    email: "owner@dealer1.test",
    password,
  });
  if (error) throw new Error(error.message);
});

afterAll(async () => {
  await service.from("reviews").delete().like("body", `%${marker}%`);
  await service
    .from("dealer_private")
    .update({ google_refresh_token: null, google_location: null })
    .in("dealer_id", [dealerA, dealerB]);
});

describe("Google reviews", () => {
  it("can be published and featured by staff, never changed or deleted", async () => {
    const id = await googleReview(dealerA);
    const published = await ownerA
      .from("reviews")
      .update({ is_published: true, featured_order: 1 })
      .eq("id", id)
      .select("id");
    expect(published.error).toBeNull();
    expect(published.data).toHaveLength(1);

    expectBlocked(
      await ownerA
        .from("reviews")
        .update({ body: "Changed text" })
        .eq("id", id)
        .select("id"),
    );
    expectBlocked(
      await ownerA
        .from("reviews")
        .update({ rating: 1 })
        .eq("id", id)
        .select("id"),
    );
    expectBlocked(
      await ownerA
        .from("reviews")
        .update({ source: "manual" })
        .eq("id", id)
        .select("id"),
    );
    await ownerA.from("reviews").delete().eq("id", id);
    const kept = await service.from("reviews").select("body").eq("id", id);
    expect(kept.data).toHaveLength(1);
  });

  it("can only come from the import", async () => {
    expectBlocked(
      await ownerA
        .from("reviews")
        .insert({
          dealer_id: dealerA,
          source: "google",
          external_id: `${marker}-fake`,
          author: "Fake",
          body: `Fake ${marker}`,
        })
        .select("id"),
    );
  });

  it("is hidden from the public once removed on Google, and cannot be published", async () => {
    const id = await googleReview(dealerA, { is_published: true });
    expect(
      (await anon.from("reviews").select("id").eq("id", id)).data,
    ).toHaveLength(1);
    await service
      .from("reviews")
      .update({ removed_at: new Date().toISOString(), is_published: false })
      .eq("id", id);
    expect(
      (await anon.from("reviews").select("id").eq("id", id)).data,
    ).toHaveLength(0);
    expectBlocked(
      await ownerA
        .from("reviews")
        .update({ is_published: true })
        .eq("id", id)
        .select("id"),
    );
  });

  it("are not visible unpublished, and not to another dealer", async () => {
    const id = await googleReview(dealerB);
    expect(
      (await anon.from("reviews").select("id").eq("id", id)).data,
    ).toHaveLength(0);
    expect(
      (await ownerA.from("reviews").select("id").eq("id", id)).data,
    ).toHaveLength(0);
    expectBlocked(
      await ownerA
        .from("reviews")
        .update({ is_published: true })
        .eq("id", id)
        .select("id"),
    );
  });

  it("keeps one row per Google review", async () => {
    const id = await googleReview(dealerA);
    const { data } = await service
      .from("reviews")
      .select("external_id")
      .eq("id", id)
      .single();
    const again = await service.from("reviews").insert({
      dealer_id: dealerA,
      source: "google",
      external_id: data!.external_id,
      author: "Twin",
      body: `Twin ${marker}`,
    });
    expect(again.error).not.toBeNull();
  });
});

describe("manual reviews", () => {
  it("can be added, changed and deleted by staff", async () => {
    const made = await ownerA
      .from("reviews")
      .insert({ dealer_id: dealerA, author: "Hand", body: `Hand ${marker}` })
      .select("id, source")
      .single();
    expect(made.error).toBeNull();
    expect(made.data?.source).toBe("manual");
    const changed = await ownerA
      .from("reviews")
      .update({ body: `Changed ${marker}` })
      .eq("id", made.data!.id)
      .select("id");
    expect(changed.data).toHaveLength(1);
    const gone = await ownerA
      .from("reviews")
      .delete()
      .eq("id", made.data!.id)
      .select("id");
    expect(gone.data).toHaveLength(1);
  });
});

describe("the Google connection", () => {
  it("is saved through the member-only function, and the token is never readable", async () => {
    const saved = await ownerA.rpc("set_google_connection", {
      target_dealer: dealerA,
      token_cipher: "made-up-cipher",
      account: "accounts/1",
      location: "locations/1",
      location_title: "Test location",
      maps_url: "https://maps.google.com/?cid=1",
    });
    expect(saved.error).toBeNull();
    const row = await ownerA
      .from("dealer_private")
      .select("google_location, google_location_title")
      .eq("dealer_id", dealerA)
      .single();
    expect(row.data).toEqual({
      google_location: "locations/1",
      google_location_title: "Test location",
    });
    // the token column is not granted to signed-in users at all
    expectBlocked(
      await ownerA
        .from("dealer_private")
        .select("google_refresh_token")
        .eq("dealer_id", dealerA),
    );
    expectBlocked(
      await ownerA.from("dealer_private").select("*").eq("dealer_id", dealerA),
    );
    expectBlocked(
      await ownerA
        .from("dealer_private")
        .update({ google_refresh_token: "x" })
        .eq("dealer_id", dealerA)
        .select("dealer_id"),
    );
    const stored = await service
      .from("dealer_private")
      .select("google_refresh_token")
      .eq("dealer_id", dealerA)
      .single();
    expect(stored.data?.google_refresh_token).toBe("made-up-cipher");
    const maps = await anon
      .from("dealers")
      .select("google_maps_url")
      .eq("id", dealerA)
      .single();
    expect(maps.data?.google_maps_url).toBe("https://maps.google.com/?cid=1");
  });

  it("cannot be set or cleared for another dealer, or by a visitor", async () => {
    const other = await ownerA.rpc("set_google_connection", {
      target_dealer: dealerB,
      token_cipher: "x",
      account: "a",
      location: "l",
      location_title: "t",
      maps_url: "https://example.com",
    });
    expect(other.error).not.toBeNull();
    expect(
      (await ownerA.rpc("clear_google_connection", { target_dealer: dealerB }))
        .error,
    ).not.toBeNull();
    expect(
      (await anon.rpc("clear_google_connection", { target_dealer: dealerA }))
        .error,
    ).not.toBeNull();
  });

  it("is cleared by a member", async () => {
    expect(
      (await ownerA.rpc("clear_google_connection", { target_dealer: dealerA }))
        .error,
    ).toBeNull();
    const stored = await service
      .from("dealer_private")
      .select("google_refresh_token, google_location")
      .eq("dealer_id", dealerA)
      .single();
    expect(stored.data).toEqual({
      google_refresh_token: null,
      google_location: null,
    });
  });
});
