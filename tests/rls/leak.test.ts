// Leak tests (SPEC 5.3). Needs local Supabase with seed data: pnpm db:reset
import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { beforeAll, describe, expect, it } from "vitest";
import type { Database } from "@/lib/db/types";

const url = process.env.NEXT_PUBLIC_SUPABASE_URL ?? "";
const publishableKey = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ?? "";
const secretKey = process.env.SUPABASE_SECRET_KEY ?? "";
const password = process.env.SEED_PASSWORD ?? "";
const options = { auth: { persistSession: false, autoRefreshToken: false } };

type Client = SupabaseClient<Database>;
type Result = { data: unknown; error: unknown };

const ZERO_ID = "00000000-0000-0000-0000-000000000000";
const TABLE_KEYS = {
  dealers: "id",
  dealer_private: "dealer_id",
  dealer_domains: "id",
  dealer_users: "dealer_id",
  platform_admins: "user_id",
  vehicles: "id",
  vehicle_photos: "id",
  leads: "id",
  reviews: "id",
  team_members: "id",
  pages: "id",
  dealer_invites: "id",
  customers: "id",
  sales: "id",
} as const;

let service: Client;
let anon: Client;
let userA: Client;
let dealerA: string;
let dealerB: string;
let draftA: string;
let draftB: string;
let vehicleB: string;
let photoPathB: string;

// passes when the call returned an error or no rows
function expectBlocked(result: Result) {
  const rows = Array.isArray(result.data) ? result.data.length : 0;
  expect(result.error !== null || rows === 0).toBe(true);
}

async function dealerId(slug: string) {
  const { data } = await service
    .from("dealers")
    .select("id")
    .eq("slug", slug)
    .single();
  return data!.id;
}

async function firstVehicle(dealer: string, draft: boolean) {
  const query = service.from("vehicles").select("id").eq("dealer_id", dealer);
  const { data } = await (
    draft ? query.eq("status", "draft") : query.eq("status", "available")
  )
    .limit(1)
    .single();
  return data!.id;
}

beforeAll(async () => {
  if (!url || !publishableKey || !secretKey || !password) {
    throw new Error("Fill .env.local and run pnpm db:reset before the tests");
  }
  service = createClient<Database>(url, secretKey, options);
  anon = createClient<Database>(url, publishableKey, options);
  userA = createClient<Database>(url, publishableKey, options);
  const { error } = await userA.auth.signInWithPassword({
    email: "owner@dealer1.test",
    password,
  });
  if (error) throw new Error(`Seed user cannot sign in: ${error.message}`);

  dealerA = await dealerId("north-star-auto");
  dealerB = await dealerId("lakeside-motors");
  draftA = await firstVehicle(dealerA, true);
  draftB = await firstVehicle(dealerB, true);
  vehicleB = await firstVehicle(dealerB, false);
  const { data: photo } = await service
    .from("vehicle_photos")
    .select("path_full")
    .eq("vehicle_id", vehicleB)
    .limit(1)
    .single();
  photoPathB = photo!.path_full;
});

describe("Dealer A user", () => {
  it("can read their own draft and leads (the tests are not vacuous)", async () => {
    const drafts = await userA.from("vehicles").select("id").eq("id", draftA);
    const leads = await userA.from("leads").select("id");
    expect(drafts.data).toHaveLength(1);
    expect(leads.data).toHaveLength(2);
  });

  it("cannot read Dealer B's drafts", async () => {
    expectBlocked(await userA.from("vehicles").select("id").eq("id", draftB));
    const all = await userA.from("vehicles").select("dealer_id, status");
    const leaked = (all.data ?? []).filter(
      (row) => row.dealer_id === dealerB && row.status === "draft",
    );
    expect(leaked).toHaveLength(0);
  });

  it("cannot read Dealer B's leads", async () => {
    expectBlocked(
      await userA.from("leads").select("id").eq("dealer_id", dealerB),
    );
  });

  it("cannot read Dealer B's private settings", async () => {
    expectBlocked(
      await userA
        .from("dealer_private")
        .select("dealer_id")
        .eq("dealer_id", dealerB),
    );
  });

  it("cannot update a Dealer B vehicle", async () => {
    expectBlocked(
      await userA
        .from("vehicles")
        .update({ description: "leak" })
        .eq("id", vehicleB)
        .select("id"),
    );
    const { data } = await service
      .from("vehicles")
      .select("description")
      .eq("id", vehicleB)
      .single();
    expect(data!.description).not.toBe("leak");
  });

  it("cannot delete a Dealer B vehicle", async () => {
    expectBlocked(
      await userA.from("vehicles").delete().eq("id", vehicleB).select("id"),
    );
    const { data } = await service
      .from("vehicles")
      .select("id")
      .eq("id", vehicleB);
    expect(data).toHaveLength(1);
  });

  it("cannot insert a vehicle for Dealer B", async () => {
    const result = await userA
      .from("vehicles")
      .insert({
        dealer_id: dealerB,
        slug: "leak-test",
        stock_number: "LEAK-1",
        year: 2020,
        make: "Leak",
        model: "Test",
      })
      .select("id");
    expect(result.error).not.toBeNull();
  });

  it("cannot insert a photo row for a Dealer B vehicle", async () => {
    for (const owner of [dealerA, dealerB]) {
      const result = await userA
        .from("vehicle_photos")
        .insert({
          vehicle_id: vehicleB,
          dealer_id: owner,
          path_full: "leak-full.webp",
          path_thumb: "leak-thumb.webp",
          width: 1,
          height: 1,
        })
        .select("id");
      expect(result.error).not.toBeNull();
    }
  });

  it("cannot upload into Dealer B's storage folder", async () => {
    const result = await userA.storage
      .from("vehicle-photos")
      .upload(`${dealerB}/leak-test.webp`, Buffer.from("leak"), {
        contentType: "image/webp",
      });
    expect(result.error).not.toBeNull();
  });

  it("can upload a video into its own folder but not into Dealer B's", async () => {
    const video = { contentType: "video/mp4" };
    const own = `${dealerA}/hero-${Date.now()}.mp4`;
    const mine = await userA.storage
      .from("dealer-videos")
      .upload(own, Buffer.from("video"), video);
    expect(mine.error).toBeNull();
    await userA.storage.from("dealer-videos").remove([own]);

    const theirs = await userA.storage
      .from("dealer-videos")
      .upload(`${dealerB}/hero-${Date.now()}.mp4`, Buffer.from("video"), video);
    expect(theirs.error).not.toBeNull();
    // and the bucket takes videos only
    const image = await userA.storage
      .from("dealer-videos")
      .upload(`${dealerA}/hero-${Date.now()}.webp`, Buffer.from("x"), {
        contentType: "image/webp",
      });
    expect(image.error).not.toBeNull();
  });

  it("cannot delete a file in Dealer B's storage folder", async () => {
    await userA.storage.from("vehicle-photos").remove([photoPathB]);
    const { data } = await service.storage
      .from("vehicle-photos")
      .download(photoPathB);
    expect(data).not.toBeNull();
  });
});

describe("Anonymous user", () => {
  it("cannot read any draft", async () => {
    expectBlocked(
      await anon.from("vehicles").select("id").eq("status", "draft"),
    );
    expectBlocked(await anon.from("vehicles").select("id").eq("id", draftA));
  });

  it("cannot read any lead", async () => {
    expectBlocked(await anon.from("leads").select("id"));
  });

  it("cannot read any private settings", async () => {
    expectBlocked(await anon.from("dealer_private").select("dealer_id"));
  });

  it("cannot insert a lead", async () => {
    const result = await anon
      .from("leads")
      .insert({
        dealer_id: dealerA,
        type: "contact",
        name: "Leak",
        email: "leak@example.test",
      })
      .select("id");
    expect(result.error).not.toBeNull();
  });

  it("cannot change or delete rows in any table", async () => {
    const loose = createClient(url, publishableKey, options);
    for (const [table, key] of Object.entries(TABLE_KEYS)) {
      const before = await service
        .from(table as keyof typeof TABLE_KEYS)
        .select("*", { count: "exact", head: true });

      expectBlocked(
        await loose.from(table).delete().neq(key, ZERO_ID).select(key),
      );

      const after = await service
        .from(table as keyof typeof TABLE_KEYS)
        .select("*", { count: "exact", head: true });
      expect(after.count, table).toBe(before.count);
    }

    expectBlocked(
      await anon
        .from("dealers")
        .update({ name: "Leak" })
        .eq("id", dealerA)
        .select("id"),
    );
    expectBlocked(
      await anon
        .from("vehicles")
        .update({ description: "leak" })
        .eq("dealer_id", dealerA)
        .select("id"),
    );
  });
});
