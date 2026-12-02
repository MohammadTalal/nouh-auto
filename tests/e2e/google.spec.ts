// Needs local Supabase with seed data: pnpm db:reset. Google is the local
// stand-in in tests/e2e/google-stub.mjs; every review there is made up.
import { createClient } from "@supabase/supabase-js";
import { expect, test, type Page } from "@playwright/test";

const service = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL ?? "",
  process.env.SUPABASE_SECRET_KEY ?? "",
  { auth: { persistSession: false } },
);
const STUB = "http://127.0.0.1:3199";
// the same made-up value as in playwright.config.ts
const CRON_SECRET = "test-cron-secret-0123456789abcdefghij";

let dealerId = "";

async function login(page: Page) {
  await page.goto("/admin/login");
  await page.getByLabel("Email").fill("owner@dealer1.test");
  await page.getByLabel("Password").fill(process.env.SEED_PASSWORD ?? "");
  await page.getByRole("button", { name: "Sign in" }).click();
  await expect(page).toHaveURL(/\/admin\/inventory$/);
}

// the first connection to a local server can stall on Windows: try again
async function stubSet(set: "first" | "second") {
  for (let attempt = 0; attempt < 5; attempt++) {
    try {
      const response = await fetch(`${STUB}/control?set=${set}`, {
        method: "POST",
        signal: AbortSignal.timeout(5000),
      });
      if (response.ok) return;
    } catch {
      // try again
    }
  }
  throw new Error("the Google stand-in does not answer");
}

// Sync now waits 10 minutes between runs; the tests skip the wait
const allowSyncAgain = () =>
  service
    .from("dealer_private")
    .update({ google_synced_at: null })
    .eq("dealer_id", dealerId);

const callCron = (page: Page, secret: string) =>
  page.evaluate(async (bearer) => {
    const response = await fetch("/api/cron/google-reviews", {
      method: "POST",
      headers: { authorization: `Bearer ${bearer}` },
    });
    return { status: response.status, body: await response.text() };
  }, secret);

const row = (page: Page, letter: string) =>
  page
    .locator("[data-review-row]")
    .filter({ hasText: `Stub review ${letter}` });

test.beforeAll(async () => {
  const { data } = await service
    .from("dealers")
    .select("id")
    .eq("slug", "north-star-auto")
    .single();
  dealerId = data!.id;
  await stubSet("first");
});

test.afterAll(async () => {
  await service
    .from("reviews")
    .delete()
    .eq("dealer_id", dealerId)
    .eq("source", "google");
  await service
    .from("dealer_private")
    .update({
      google_refresh_token: null,
      google_account: null,
      google_location: null,
      google_location_title: null,
      google_synced_at: null,
      google_rating: null,
      google_review_count: null,
    })
    .eq("dealer_id", dealerId);
  await service
    .from("dealers")
    .update({ google_maps_url: null })
    .eq("id", dealerId);
  await stubSet("first");
});

test("connect Google, sync, publish, a review deleted on Google, and the 30-day rule", async ({
  page,
}) => {
  test.setTimeout(150_000);
  await login(page);

  // connect: Google's consent screen (the stand-in) sends the browser back
  await page.goto("/admin/settings?tab=integrations");
  await expect(async () => {
    await page.getByRole("button", { name: "Connect Google" }).click();
    await expect(page.getByText("Google is connected.")).toBeVisible({
      timeout: 25_000,
    });
  }).toPass({ timeout: 90_000 });
  await expect(page.getByText("Connected to Stub Motors.")).toBeVisible();
  // the token is stored encrypted, never as it came
  const stored = await service
    .from("dealer_private")
    .select("google_refresh_token")
    .eq("dealer_id", dealerId)
    .single();
  expect(stored.data?.google_refresh_token).toMatch(/^v1\./);
  expect(stored.data?.google_refresh_token).not.toContain("test-refresh-token");

  // Sync now brings in every review, unpublished
  await page.getByRole("link", { name: "Reviews" }).click();
  await page.getByRole("button", { name: "Sync now" }).click();
  await expect(
    page.getByText("3 new reviews, waiting for you to publish."),
  ).toBeVisible({ timeout: 30_000 });
  await expect(
    page.getByText("4.7 out of 5 on Google · 3 reviews"),
  ).toBeVisible();
  for (const letter of ["A", "B", "C"]) {
    await expect(row(page, letter).getByRole("switch")).toHaveAttribute(
      "aria-checked",
      "false",
    );
  }
  await expect(row(page, "C")).toContainText("A Google user");
  await row(page, "B").getByText("Your reply on Google").click();
  await expect(row(page, "B")).toContainText("Thanks from the stub dealer!");

  // a second Sync now right away is turned down
  await page.getByRole("button", { name: "Sync now" }).click();
  await expect(
    page.getByText("Google was checked a few minutes ago."),
  ).toBeVisible();

  // publish B: it shows on the site with Google's label and link
  await row(page, "B").getByRole("switch").click();
  await expect(row(page, "B").getByRole("switch")).toHaveAttribute(
    "aria-checked",
    "true",
  );
  await page.goto("/reviews");
  const card = page
    .locator('[data-review="google"]')
    .filter({ hasText: "Stub review B" });
  await expect(card).toContainText("Stub Reviewer B");
  await expect(
    card.getByRole("link", { name: "See our reviews on Google" }),
  ).toHaveAttribute("href", "https://maps.google.com/?cid=9");
  await expect(page.getByText("Thanks from the stub dealer!")).toHaveCount(0);

  // B is deleted on Google: the next sync hides it and marks it
  await stubSet("second");
  await allowSyncAgain();
  await page.goto("/admin/reviews");
  await page.getByRole("button", { name: "Sync now" }).click();
  await expect(page.getByText("Checked. No new reviews.")).toBeVisible({
    timeout: 30_000,
  });
  await expect(row(page, "B")).toContainText("Removed on Google");
  await expect(row(page, "B").getByRole("switch")).toBeDisabled();
  await page.goto("/reviews");
  await expect(page.getByText("Stub review B")).toHaveCount(0);

  // the weekly route: only with the secret
  expect((await callCron(page, "wrong-secret")).status).toBe(401);
  const run = await callCron(page, CRON_SECRET);
  expect(run.status).toBe(200);
  expect(JSON.parse(run.body)).toMatchObject({ dealers: 1, failed: 0 });

  // disconnect: the weekly run then deletes Google reviews older than 30 days
  await page.goto("/admin/settings?tab=integrations");
  await page.getByRole("button", { name: "Disconnect" }).click();
  await expect(
    page.getByRole("button", { name: "Connect Google" }),
  ).toBeVisible();
  await service
    .from("reviews")
    .update({
      last_synced_at: new Date(Date.now() - 31 * 86_400_000).toISOString(),
    })
    .eq("dealer_id", dealerId)
    .eq("source", "google");
  const cleanUp = await callCron(page, CRON_SECRET);
  expect(JSON.parse(cleanUp.body)).toMatchObject({ dealers: 0, deleted: 3 });
  const left = await service
    .from("reviews")
    .select("id")
    .eq("dealer_id", dealerId)
    .eq("source", "google");
  expect(left.data).toEqual([]);
});

test("without Google, the tab works with reviews added by hand", async ({
  page,
}) => {
  await login(page);
  await page.goto("/admin/reviews");
  await expect(page.getByText("Google is not connected")).toBeVisible();
  await expect(
    page.getByRole("link", { name: "Connect Google" }),
  ).toHaveAttribute("href", "/admin/settings?tab=integrations");
  await expect(page.getByText("Add a review by hand")).toBeVisible();
});
