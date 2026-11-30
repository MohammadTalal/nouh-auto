// RLS test for vehicle_views. Needs local Supabase with seed data: pnpm db:reset
import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { beforeAll, describe, expect, it } from "vitest";
import type { Database } from "@/lib/db/types";

const url = process.env.NEXT_PUBLIC_SUPABASE_URL ?? "";
const publishableKey = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ?? "";
const secretKey = process.env.SUPABASE_SECRET_KEY ?? "";
const options = { auth: { persistSession: false, autoRefreshToken: false } };

let service: SupabaseClient<Database>;
let anon: SupabaseClient<Database>;
let userA: SupabaseClient<Database>;
let carA: string;
let carB: string;
let draftA: string;

async function car(slug: string, status: "available" | "draft") {
  const { data: dealer } = await service
    .from("dealers")
    .select("id")
    .eq("slug", slug)
    .single();
  const { data } = await service
    .from("vehicles")
    .select("id")
    .eq("dealer_id", dealer!.id)
    .eq("status", status)
    .limit(1)
    .single();
  return data!.id;
}

async function views(vehicleId: string): Promise<number> {
  const { data } = await service
    .from("vehicle_views")
    .select("views")
    .eq("vehicle_id", vehicleId);
  return (data ?? []).reduce((sum, row) => sum + row.views, 0);
}

beforeAll(async () => {
  service = createClient<Database>(url, secretKey, options);
  anon = createClient<Database>(url, publishableKey, options);
  userA = createClient<Database>(url, publishableKey, options);
  const { error } = await userA.auth.signInWithPassword({
    email: "owner@dealer1.test",
    password: process.env.SEED_PASSWORD ?? "",
  });
  if (error) throw new Error(`Seed user cannot sign in: ${error.message}`);

  carA = await car("north-star-auto", "available");
  carB = await car("lakeside-motors", "available");
  draftA = await car("north-star-auto", "draft");
});

describe("vehicle_views", () => {
  it("counts a view from an anonymous shopper", async () => {
    const before = await views(carA);
    await anon.rpc("increment_vehicle_view", { p_vehicle_id: carA });
    await anon.rpc("increment_vehicle_view", { p_vehicle_id: carA });
    expect(await views(carA)).toBe(before + 2);
  });

  it("ignores a draft and an unknown car", async () => {
    await anon.rpc("increment_vehicle_view", { p_vehicle_id: draftA });
    await anon.rpc("increment_vehicle_view", {
      p_vehicle_id: "00000000-0000-0000-0000-000000000000",
    });
    expect(await views(draftA)).toBe(0);
  });

  it("lets staff read only their own dealer's counts", async () => {
    await anon.rpc("increment_vehicle_view", { p_vehicle_id: carB });
    const own = await userA.from("vehicle_views").select("vehicle_id");
    const ids = (own.data ?? []).map((row) => row.vehicle_id);
    expect(ids).toContain(carA);
    expect(ids).not.toContain(carB);
  });

  it("hides the counts from anonymous users and blocks direct writes", async () => {
    const read = await anon.from("vehicle_views").select("vehicle_id");
    expect(read.error !== null || (read.data ?? []).length === 0).toBe(true);

    const write = await userA
      .from("vehicle_views")
      .insert({ vehicle_id: carA, dealer_id: carA, views: 999 });
    expect(write.error).not.toBeNull();
    const change = await userA
      .from("vehicle_views")
      .update({ views: 999 })
      .eq("vehicle_id", carA)
      .select("views");
    expect(change.error !== null || (change.data ?? []).length === 0).toBe(
      true,
    );
  });
});
