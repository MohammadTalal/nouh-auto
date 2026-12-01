// Team invitations and staff removal. Needs local Supabase with seed data: pnpm db:reset
import { createHash, randomBytes } from "node:crypto";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import type { Database } from "@/lib/db/types";

const url = process.env.NEXT_PUBLIC_SUPABASE_URL ?? "";
const publishableKey = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ?? "";
const secretKey = process.env.SUPABASE_SECRET_KEY ?? "";
const password = process.env.SEED_PASSWORD ?? "";
const options = { auth: { persistSession: false, autoRefreshToken: false } };

type Client = SupabaseClient<Database>;

let service: Client;
let anon: Client;
let ownerA: Client;
let staffA: Client;
let ownerAId: string;
let staffAId: string;
let staffBId: string;
let dealerA: string;
let dealerB: string;
let inviteB: string;
const madeUsers: string[] = [];

const hash = (secret: string) =>
  createHash("sha256").update(secret).digest("hex");
const week = () => new Date(Date.now() + 7 * 86_400_000).toISOString();
const unique = () => randomBytes(6).toString("hex");

async function dealerId(slug: string) {
  const { data } = await service
    .from("dealers")
    .select("id")
    .eq("slug", slug)
    .single();
  return data!.id;
}

async function makeStaff(dealer: string) {
  const email = `staff-${unique()}@invites.test`;
  const { data } = await service.auth.admin.createUser({
    email,
    password,
    email_confirm: true,
  });
  const id = data.user!.id;
  madeUsers.push(id);
  await service
    .from("dealer_users")
    .insert({ dealer_id: dealer, user_id: id, role: "staff" });
  return { id, email };
}

async function signedIn(email: string) {
  const client = createClient<Database>(url, publishableKey, options);
  const { data, error } = await client.auth.signInWithPassword({
    email,
    password,
  });
  if (error) throw new Error(`${email} cannot sign in: ${error.message}`);
  return { client, id: data.user!.id };
}

beforeAll(async () => {
  if (!url || !publishableKey || !secretKey || !password) {
    throw new Error("Fill .env.local and run pnpm db:reset before the tests");
  }
  service = createClient<Database>(url, secretKey, options);
  anon = createClient<Database>(url, publishableKey, options);
  dealerA = await dealerId("north-star-auto");
  dealerB = await dealerId("lakeside-motors");

  const owner = await signedIn("owner@dealer1.test");
  ownerA = owner.client;
  ownerAId = owner.id;
  const staff = await makeStaff(dealerA);
  staffAId = staff.id;
  staffA = (await signedIn(staff.email)).client;
  staffBId = (await makeStaff(dealerB)).id;

  const { data } = await service
    .from("dealer_invites")
    .insert({
      dealer_id: dealerB,
      email: `b-${unique()}@invites.test`,
      token_hash: hash(`secret-b-${unique()}`),
      expires_at: week(),
    })
    .select("id")
    .single();
  inviteB = data!.id;
});

afterAll(async () => {
  await service.from("dealer_invites").delete().like("email", "%@invites.test");
  for (const id of madeUsers) await service.auth.admin.deleteUser(id);
});

describe("invitations", () => {
  it("lets a member invite for their own dealer, see it and withdraw it", async () => {
    const email = `mine-${unique()}@invites.test`;
    const made = await ownerA
      .from("dealer_invites")
      .insert({
        dealer_id: dealerA,
        email,
        token_hash: hash(unique()),
        invited_by: ownerAId,
        expires_at: week(),
      })
      .select("id");
    expect(made.error).toBeNull();
    expect(made.data).toHaveLength(1);

    const seen = await staffA
      .from("dealer_invites")
      .select("email")
      .eq("id", made.data![0].id);
    expect(seen.data).toEqual([{ email }]);

    const gone = await staffA
      .from("dealer_invites")
      .delete()
      .eq("id", made.data![0].id)
      .select("id");
    expect(gone.data).toHaveLength(1);
  });

  it("keeps another dealer's invitations out of reach", async () => {
    const read = await ownerA.from("dealer_invites").select("id");
    expect(read.data?.some((row) => row.id === inviteB)).toBe(false);

    const forged = await ownerA.from("dealer_invites").insert({
      dealer_id: dealerB,
      email: `forged-${unique()}@invites.test`,
      token_hash: hash(unique()),
      invited_by: ownerAId,
      expires_at: week(),
    });
    expect(forged.error).not.toBeNull();

    await ownerA.from("dealer_invites").delete().eq("id", inviteB);
    const still = await service
      .from("dealer_invites")
      .select("id")
      .eq("id", inviteB);
    expect(still.data).toHaveLength(1);
  });

  it("refuses an invitation in someone else's name or one that is already used", async () => {
    const base = {
      dealer_id: dealerA,
      token_hash: hash(unique()),
      expires_at: week(),
    };
    const otherName = await ownerA.from("dealer_invites").insert({
      ...base,
      email: `x-${unique()}@invites.test`,
      invited_by: staffAId,
    });
    expect(otherName.error).not.toBeNull();
    const used = await ownerA.from("dealer_invites").insert({
      ...base,
      email: `y-${unique()}@invites.test`,
      invited_by: ownerAId,
      accepted_at: new Date().toISOString(),
    });
    expect(used.error).not.toBeNull();
  });

  it("shows nothing to someone who is not signed in, and lets nobody edit one", async () => {
    const read = await anon.from("dealer_invites").select("id");
    expect(read.data ?? []).toHaveLength(0);
    // a member cannot mark an invitation as used or move it to another email
    const edit = await ownerA
      .from("dealer_invites")
      .update({ email: "moved@invites.test" })
      .eq("dealer_id", dealerA)
      .select("id");
    expect(edit.error !== null || (edit.data ?? []).length === 0).toBe(true);
  });

  it("looks an open invitation up by its secret only", async () => {
    const secret = `lookup-${unique()}`;
    const email = `lookup-${unique()}@invites.test`;
    const { data: row } = await service
      .from("dealer_invites")
      .insert({
        dealer_id: dealerA,
        email,
        token_hash: hash(secret),
        expires_at: week(),
      })
      .select("id")
      .single();

    const found = await anon.rpc("invite_lookup", {
      secret_hash: hash(secret),
    });
    expect(found.data).toEqual([{ dealer_id: dealerA, email }]);
    const wrong = await anon.rpc("invite_lookup", {
      secret_hash: hash("something else"),
    });
    expect(wrong.data).toEqual([]);

    // used or out of date: it is no longer found
    await service
      .from("dealer_invites")
      .update({ accepted_at: new Date().toISOString() })
      .eq("id", row!.id);
    expect(
      (await anon.rpc("invite_lookup", { secret_hash: hash(secret) })).data,
    ).toEqual([]);
    await service
      .from("dealer_invites")
      .update({
        accepted_at: null,
        expires_at: new Date(Date.now() - 1000).toISOString(),
      })
      .eq("id", row!.id);
    expect(
      (await anon.rpc("invite_lookup", { secret_hash: hash(secret) })).data,
    ).toEqual([]);
  });
});

describe("the team", () => {
  it("lists its members with emails for members only", async () => {
    const mine = await ownerA.rpc("dealer_team", { target_dealer: dealerA });
    expect(mine.data?.map((row) => row.email)).toContain("owner@dealer1.test");
    expect(mine.data?.some((row) => row.user_id === staffAId)).toBe(true);

    const theirs = await ownerA.rpc("dealer_team", { target_dealer: dealerB });
    expect(theirs.data ?? []).toHaveLength(0);
    const nobody = await anon.rpc("dealer_team", { target_dealer: dealerA });
    expect(nobody.data ?? []).toHaveLength(0);
  });

  it("lets nobody remove an owner, themselves, or another dealer's staff", async () => {
    const members = async (dealer: string) =>
      (
        await service
          .from("dealer_users")
          .select("user_id")
          .eq("dealer_id", dealer)
      ).data!.map((row) => row.user_id);

    await staffA.from("dealer_users").delete().eq("user_id", ownerAId);
    await staffA.from("dealer_users").delete().eq("user_id", staffAId);
    await ownerA.from("dealer_users").delete().eq("user_id", ownerAId);
    await ownerA.from("dealer_users").delete().eq("user_id", staffBId);
    expect(await members(dealerA)).toEqual(
      expect.arrayContaining([ownerAId, staffAId]),
    );
    expect(await members(dealerB)).toContain(staffBId);
  });

  it("lets a member remove their own dealer's staff, who then has no access", async () => {
    const removed = await ownerA
      .from("dealer_users")
      .delete()
      .eq("dealer_id", dealerA)
      .eq("user_id", staffAId)
      .select("user_id");
    expect(removed.data).toHaveLength(1);
    const after = await staffA.from("leads").select("id");
    expect(after.data ?? []).toHaveLength(0);
  });
});
