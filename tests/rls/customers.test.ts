// Customers, sales and licence photos (SPEC 24). Needs local Supabase with seed data: pnpm db:reset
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
let userA: Client;
let userAId: string;
let dealerA: string;
let dealerB: string;
let customerA: string;
let customerB: string;
let saleB: string;
let vehicleA: string;
let vehicleB: string;
let photoB: string;

const unique = () => randomBytes(5).toString("hex");
// made-up people only; the family name marks the rows for clean-up
const person = (dealer: string) => ({
  dealer_id: dealer,
  first_name: "Test",
  last_name: `Leaktest-${unique()}`,
  licence_number: `T${unique()}`,
});
const today = new Date().toISOString().slice(0, 10);
const image = Buffer.from("not really a picture");

function expectBlocked(result: Result) {
  const rows = Array.isArray(result.data) ? result.data.length : 0;
  expect(result.error !== null || rows === 0).toBe(true);
}

async function one(
  table: "dealers" | "vehicles",
  column: string,
  value: string,
) {
  const { data } = await service
    .from(table)
    .select("id")
    .eq(column, value)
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
  const signedIn = await userA.auth.signInWithPassword({
    email: "owner@dealer1.test",
    password,
  });
  if (signedIn.error) throw new Error("Seed user cannot sign in");
  userAId = signedIn.data.user!.id;

  dealerA = await one("dealers", "slug", "north-star-auto");
  dealerB = await one("dealers", "slug", "lakeside-motors");
  vehicleA = await one("vehicles", "dealer_id", dealerA);
  vehicleB = await one("vehicles", "dealer_id", dealerB);

  const a = await service
    .from("customers")
    .insert(person(dealerA))
    .select("id")
    .single();
  const b = await service
    .from("customers")
    .insert(person(dealerB))
    .select("id")
    .single();
  customerA = a.data!.id;
  customerB = b.data!.id;
  const sale = await service
    .from("sales")
    .insert({ dealer_id: dealerB, customer_id: customerB, sale_date: today })
    .select("id")
    .single();
  saleB = sale.data!.id;

  photoB = `${dealerB}/${customerB}/licence-1.jpg`;
  const stored = await service.storage
    .from("customer-documents")
    .upload(photoB, image, { contentType: "image/jpeg" });
  if (stored.error) throw new Error(`bucket missing: ${stored.error.message}`);
});

afterAll(async () => {
  const { data: mine } = await service
    .from("customers")
    .select("id, dealer_id")
    .like("last_name", "Leaktest-%");
  const ids = (mine ?? []).map((row) => row.id);
  if (ids.length > 0) {
    // final sales are locked against change, not against the clean-up of a test
    await service.from("sales").delete().in("customer_id", ids);
    await service.from("sales").delete().in("co_customer_id", ids);
    await service.from("customers").delete().in("id", ids);
  }
  const { data: files } = await service.storage
    .from("customer-documents")
    .list(`${dealerB}/${customerB}`);
  await service.storage
    .from("customer-documents")
    .remove(
      (files ?? []).map((file) => `${dealerB}/${customerB}/${file.name}`),
    );
});

describe("customers", () => {
  it("lets a member add, read and change their own dealer's customers", async () => {
    const made = await userA
      .from("customers")
      .insert(person(dealerA))
      .select("id");
    expect(made.error).toBeNull();
    const read = await userA.from("customers").select("id").eq("id", customerA);
    expect(read.data).toHaveLength(1);
    const changed = await userA
      .from("customers")
      .update({ phone: "416-555-0100" })
      .eq("id", customerA)
      .select("id");
    expect(changed.data).toHaveLength(1);
  });

  it("keeps another dealer's customers out of reach", async () => {
    expectBlocked(
      await userA.from("customers").select("id").eq("id", customerB),
    );
    expectBlocked(
      await userA
        .from("customers")
        .update({ phone: "leak" })
        .eq("id", customerB)
        .select("id"),
    );
    expectBlocked(
      await userA.from("customers").insert(person(dealerB)).select("id"),
    );
    // a row cannot be moved to another dealer either
    expectBlocked(
      await userA
        .from("customers")
        .update({ dealer_id: dealerB })
        .eq("id", customerA)
        .select("id"),
    );
  });

  it("can never be deleted outright, only marked", async () => {
    expectBlocked(
      await userA.from("customers").delete().eq("id", customerA).select("id"),
    );
    const still = await service
      .from("customers")
      .select("id")
      .eq("id", customerA);
    expect(still.data).toHaveLength(1);
    const marked = await userA
      .from("customers")
      .update({ deleted_at: new Date().toISOString() })
      .eq("id", customerA)
      .select("id");
    expect(marked.data).toHaveLength(1);
    await service
      .from("customers")
      .update({ deleted_at: null })
      .eq("id", customerA);
  });

  it("shows nothing to someone who is not signed in", async () => {
    expectBlocked(await anon.from("customers").select("id"));
    expectBlocked(
      await anon.from("customers").insert(person(dealerA)).select("id"),
    );
    expectBlocked(await anon.from("sales").select("id"));
  });
});

describe("sales", () => {
  const draft = (extra: Record<string, unknown> = {}) => ({
    dealer_id: dealerA,
    customer_id: customerA,
    vehicle_id: vehicleA,
    sale_date: today,
    created_by: userAId,
    ...extra,
  });

  it("keeps another dealer's sales out of reach", async () => {
    expectBlocked(await userA.from("sales").select("id").eq("id", saleB));
    expectBlocked(
      await userA
        .from("sales")
        .update({ details: {} })
        .eq("id", saleB)
        .select("id"),
    );
    await userA.from("sales").delete().eq("id", saleB);
    const still = await service.from("sales").select("id").eq("id", saleB);
    expect(still.data).toHaveLength(1);
  });

  it("refuses a sale that mixes dealers", async () => {
    // another dealer's customer or car under this dealer's name
    expectBlocked(
      await userA
        .from("sales")
        .insert(draft({ customer_id: customerB }))
        .select("id"),
    );
    expectBlocked(
      await userA
        .from("sales")
        .insert(draft({ vehicle_id: vehicleB }))
        .select("id"),
    );
    expectBlocked(
      await userA
        .from("sales")
        .insert(draft({ dealer_id: dealerB }))
        .select("id"),
    );
  });

  it("refuses a second buyer from another dealer, or the same buyer twice", async () => {
    expectBlocked(
      await userA
        .from("sales")
        .insert(draft({ co_customer_id: customerB }))
        .select("id"),
    );
    expectBlocked(
      await userA
        .from("sales")
        .insert(draft({ co_customer_id: customerA }))
        .select("id"),
    );
    expectBlocked(
      await userA
        .from("sales")
        .insert(draft({ deal_type: "barter" }))
        .select("id"),
    );
  });

  it("can be cancelled and opened again, but a final one cannot be cancelled", async () => {
    const co = await service
      .from("customers")
      .insert(person(dealerA))
      .select("id")
      .single();
    const made = await userA
      .from("sales")
      .insert(draft({ co_customer_id: co.data!.id, deal_type: "lease" }))
      .select("id")
      .single();
    expect(made.error).toBeNull();
    const id = made.data!.id;
    const cancelled = await userA
      .from("sales")
      .update({ status: "cancelled" })
      .eq("id", id)
      .select("status")
      .single();
    expect(cancelled.data?.status).toBe("cancelled");
    const reopened = await userA
      .from("sales")
      .update({ status: "draft" })
      .eq("id", id)
      .select("status")
      .single();
    expect(reopened.data?.status).toBe("draft");

    const final = await service
      .from("sales")
      .update({
        status: "final",
        snapshot: { ok: true },
        finalized_at: new Date().toISOString(),
      })
      .eq("id", id)
      .select("id");
    expect(final.error).toBeNull();
    expectBlocked(
      await userA
        .from("sales")
        .update({ status: "cancelled" })
        .eq("id", id)
        .select("id"),
    );
    // notes still change on a final deal; nothing else does
    const noted = await userA
      .from("sales")
      .update({ notes: "Called about the second key." })
      .eq("id", id)
      .select("notes")
      .single();
    expect(noted.data?.notes).toBe("Called about the second key.");
    expectBlocked(
      await userA
        .from("sales")
        .update({ notes: "x", deal_type: "cash" })
        .eq("id", id)
        .select("id"),
    );
  });

  it("cannot be created as final, and a final one is locked for good", async () => {
    const final = {
      status: "final" as const,
      snapshot: { ok: true },
      finalized_at: new Date().toISOString(),
    };
    expectBlocked(await userA.from("sales").insert(draft(final)).select("id"));

    const made = await userA
      .from("sales")
      .insert(draft())
      .select("id")
      .single();
    expect(made.error).toBeNull();
    const id = made.data!.id;
    const done = await userA
      .from("sales")
      .update(final)
      .eq("id", id)
      .select("id");
    expect(done.data).toHaveLength(1);

    // no edit, no way back to a draft, no delete: not even with the secret key
    expectBlocked(
      await userA
        .from("sales")
        .update({ details: { changed: 1 } })
        .eq("id", id)
        .select("id"),
    );
    expectBlocked(
      await userA
        .from("sales")
        .update({ status: "draft" })
        .eq("id", id)
        .select("id"),
    );
    expectBlocked(
      await service
        .from("sales")
        .update({ snapshot: { ok: false } })
        .eq("id", id)
        .select("id"),
    );
    await userA.from("sales").delete().eq("id", id);
    const kept = await service
      .from("sales")
      .select("snapshot")
      .eq("id", id)
      .single();
    expect(kept.data?.snapshot).toEqual({ ok: true });
  });

  it("keeps a final sale when its car is deleted, and only the link goes", async () => {
    const stock = `LEAK-${Date.now()}`;
    const car = await service
      .from("vehicles")
      .insert({
        dealer_id: dealerA,
        year: 2019,
        make: "Test",
        model: "Leaktest",
        slug: stock.toLowerCase(),
        stock_number: stock,
        vin: "1HGCM82633A004352",
      })
      .select("id")
      .single();
    expect(car.error).toBeNull();
    const made = await userA
      .from("sales")
      .insert(draft({ vehicle_id: car.data!.id }))
      .select("id")
      .single();
    expect(made.error).toBeNull();
    const id = made.data!.id;
    await userA
      .from("sales")
      .update({
        status: "final",
        snapshot: { ok: true },
        finalized_at: new Date().toISOString(),
      })
      .eq("id", id);

    // a final sale cannot be moved to another car
    expectBlocked(
      await userA
        .from("sales")
        .update({ vehicle_id: vehicleA })
        .eq("id", id)
        .select("id"),
    );

    const removed = await service
      .from("vehicles")
      .delete()
      .eq("id", car.data!.id)
      .select("id");
    expect(removed.error).toBeNull();
    expect(removed.data).toHaveLength(1);
    const kept = await service
      .from("sales")
      .select("status, vehicle_id, snapshot")
      .eq("id", id)
      .single();
    expect(kept.data).toEqual({
      status: "final",
      vehicle_id: null,
      snapshot: { ok: true },
    });
  });

  it("gives Analytics the selling price of its own final sales only", async () => {
    const made = await userA
      .from("sales")
      .insert(draft())
      .select("id")
      .single();
    expect(made.error).toBeNull();
    await userA
      .from("sales")
      .update({
        status: "final",
        snapshot: { details: { sellingPrice: "6,000.00" } },
        finalized_at: new Date().toISOString(),
      })
      .eq("id", made.data!.id);
    const read = (client: typeof userA) =>
      client
        .from("sales")
        .select("id, selling_price:snapshot->details->>sellingPrice")
        .eq("id", made.data!.id);
    expect((await read(userA)).data).toEqual([
      { id: made.data!.id, selling_price: "6,000.00" },
    ]);
    expect((await read(anon)).data ?? []).toEqual([]);
    // and never another dealer's
    const other = await userA
      .from("sales")
      .select("id, selling_price:snapshot->details->>sellingPrice")
      .eq("id", saleB);
    expect(other.data ?? []).toEqual([]);
  });

  it("lets a member delete a draft, and needs a snapshot to finalize", async () => {
    const made = await userA
      .from("sales")
      .insert(draft())
      .select("id")
      .single();
    const id = made.data!.id;
    expectBlocked(
      await userA
        .from("sales")
        .update({ status: "final" })
        .eq("id", id)
        .select("id"),
    );
    const gone = await userA.from("sales").delete().eq("id", id).select("id");
    expect(gone.data).toHaveLength(1);
  });

  it("keeps a sale when its car is deleted", async () => {
    const car = await service
      .from("vehicles")
      .insert({
        dealer_id: dealerA,
        slug: `leaktest-${unique()}`,
        stock_number: `LT${unique()}`,
        year: 2020,
        make: "Test",
        model: "Car",
      })
      .select("id")
      .single();
    if (car.error)
      throw new Error(`could not add a test car: ${car.error.message}`);
    const made = await userA
      .from("sales")
      .insert(draft({ vehicle_id: car.data.id }))
      .select("id")
      .single();
    await service.from("vehicles").delete().eq("id", car.data.id);
    const after = await service
      .from("sales")
      .select("vehicle_id, dealer_id")
      .eq("id", made.data!.id)
      .single();
    expect(after.data).toEqual({ vehicle_id: null, dealer_id: dealerA });
  });
});

describe("licence photos", () => {
  it("lets a member store and open their own dealer's photo", async () => {
    const path = `${dealerA}/${customerA}/licence-${unique()}.jpg`;
    const stored = await userA.storage
      .from("customer-documents")
      .upload(path, image, { contentType: "image/jpeg" });
    expect(stored.error).toBeNull();
    const signed = await userA.storage
      .from("customer-documents")
      .createSignedUrl(path, 60);
    expect(signed.data?.signedUrl).toContain("token=");
    // without the signature the file does not open: the bucket is private
    const open = await fetch(
      `${url}/storage/v1/object/public/customer-documents/${path}`,
    );
    expect(open.ok).toBe(false);
    await userA.storage.from("customer-documents").remove([path]);
  });

  it("keeps another dealer's photo out of reach", async () => {
    const read = await userA.storage
      .from("customer-documents")
      .download(photoB);
    expect(read.data).toBeNull();
    const signed = await userA.storage
      .from("customer-documents")
      .createSignedUrl(photoB, 60);
    expect(signed.data?.signedUrl ?? null).toBeNull();
    const forged = await userA.storage
      .from("customer-documents")
      .upload(`${dealerB}/${customerB}/licence-forged.jpg`, image, {
        contentType: "image/jpeg",
      });
    expect(forged.error).not.toBeNull();
    await userA.storage.from("customer-documents").remove([photoB]);
    const still = await service.storage
      .from("customer-documents")
      .download(photoB);
    expect(still.data).not.toBeNull();
  });

  it("gives nothing to someone who is not signed in, and takes images only", async () => {
    expect(
      (await anon.storage.from("customer-documents").download(photoB)).data,
    ).toBeNull();
    const listed = await anon.storage
      .from("customer-documents")
      .list(`${dealerB}/${customerB}`);
    expect(listed.data ?? []).toHaveLength(0);
    const wrongType = await userA.storage
      .from("customer-documents")
      .upload(`${dealerA}/${customerA}/notes-${unique()}.pdf`, image, {
        contentType: "application/pdf",
      });
    expect(wrongType.error).not.toBeNull();
  });
});

describe("a staff member's printed name", () => {
  it("can be set by that person, and nothing else on the row can", async () => {
    const mine = userA.from("dealer_users");
    const named = await mine
      .update({ full_name: "Test Owner", registration_number: "T-100" })
      .eq("user_id", userAId)
      .eq("dealer_id", dealerA)
      .select("full_name");
    expect(named.data).toEqual([{ full_name: "Test Owner" }]);

    expectBlocked(
      await userA
        .from("dealer_users")
        .update({ role: "staff" })
        .eq("user_id", userAId)
        .select("user_id"),
    );
    expectBlocked(
      await userA
        .from("dealer_users")
        .update({ dealer_id: dealerB })
        .eq("user_id", userAId)
        .select("user_id"),
    );
    // not another person's name
    const others = await service
      .from("dealer_users")
      .select("user_id")
      .eq("dealer_id", dealerB)
      .limit(1)
      .single();
    expectBlocked(
      await userA
        .from("dealer_users")
        .update({ full_name: "Leak" })
        .eq("user_id", others.data!.user_id)
        .select("user_id"),
    );
    await service
      .from("dealer_users")
      .update({ full_name: null, registration_number: null })
      .eq("user_id", userAId);
  });
});
