// Needs local Supabase with seed data: pnpm db:reset. Every review is made up.
import { randomBytes } from "node:crypto";
import { createClient } from "@supabase/supabase-js";
import { expect, test, type Page } from "@playwright/test";

const service = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL ?? "",
  process.env.SUPABASE_SECRET_KEY ?? "",
  { auth: { persistSession: false } },
);
const marker = randomBytes(3).toString("hex");
const name = (letter: string) => `Google Tester ${letter} ${marker}`;

async function login(page: Page) {
  await page.goto("/admin/login");
  await page.getByLabel("Email").fill("owner@dealer1.test");
  await page.getByLabel("Password").fill(process.env.SEED_PASSWORD ?? "");
  await page.getByRole("button", { name: "Sign in" }).click();
  await expect(page).toHaveURL(/\/admin\/inventory$/);
}

let dealerId = "";

test.beforeAll(async () => {
  const { data } = await service
    .from("dealers")
    .select("id")
    .eq("slug", "north-star-auto")
    .single();
  dealerId = data!.id;
  // three Google reviews as the weekly import would bring them: unpublished
  const rows = ["A", "B", "C"].map((letter, at) => ({
    dealer_id: dealerId,
    source: "google",
    external_id: `${marker}-${letter}`,
    author: name(letter),
    rating: 5 - at,
    body: `Made-up Google review ${letter} ${marker}.`,
    review_date: `2026-11-1${at}`,
    is_published: false,
    last_synced_at: new Date().toISOString(),
    reply_text: letter === "A" ? `Thanks ${marker}!` : null,
    removed_at: letter === "C" ? new Date().toISOString() : null,
  }));
  const { error } = await service.from("reviews").insert(rows);
  if (error) throw new Error(error.message);
  await service
    .from("dealers")
    .update({ google_maps_url: "https://maps.google.com/?cid=42" })
    .eq("id", dealerId);
});

test.afterAll(async () => {
  await service.from("reviews").delete().like("external_id", `${marker}-%`);
  await service
    .from("dealers")
    .update({ google_maps_url: null })
    .eq("id", dealerId);
});

const row = (page: Page, letter: string) =>
  page.locator("[data-review-row]").filter({ hasText: name(letter) });

test("Google reviews arrive hidden; staff publish, feature and order them", async ({
  page,
}) => {
  await login(page);
  // the Google link was set straight in the database; saving the profile
  // refreshes the site's copy of the dealer, as connecting Google does
  await page.goto("/admin/settings?tab=profile");
  await page.getByRole("button", { name: /^Save/ }).first().click();
  await expect(page.getByText("Saved.").first()).toBeVisible();
  await page.getByRole("link", { name: "Reviews" }).click();
  await expect(page).toHaveURL(/\/admin\/reviews$/);
  await expect(
    page.getByRole("heading", { level: 1, name: "Customer reviews" }),
  ).toBeVisible();

  // each row: stars, name, date, text, its label and a publish switch
  await expect(row(page, "A")).toContainText("Google");
  await expect(
    row(page, "A").getByRole("img", { name: "5 out of 5 stars" }),
  ).toBeVisible();
  await expect(row(page, "A")).toContainText(
    `Made-up Google review A ${marker}.`,
  );
  const switchA = row(page, "A").getByRole("switch");
  await expect(switchA).toHaveAttribute("aria-checked", "false");
  await expect(row(page, "C")).toContainText("Removed on Google");
  await expect(row(page, "C").getByRole("switch")).toBeDisabled();

  // not on the site until published
  await page.goto("/reviews");
  await expect(page.getByText(name("A"))).toHaveCount(0);

  // bulk publish A and B
  await page.goto("/admin/reviews?source=google");
  await expect(async () => {
    await row(page, "A").getByRole("checkbox").check({ timeout: 2000 });
    await row(page, "B").getByRole("checkbox").check({ timeout: 2000 });
    await expect(page.getByRole("button", { name: "Publish (2)" })).toBeEnabled(
      {
        timeout: 2000,
      },
    );
  }).toPass();
  await page.getByRole("button", { name: "Publish (2)" }).click();
  await expect(switchA).toHaveAttribute("aria-checked", "true");
  await expect(row(page, "B").getByRole("switch")).toHaveAttribute(
    "aria-checked",
    "true",
  );

  // filters
  await page.goto("/admin/reviews?stars=4");
  await expect(row(page, "B")).toBeVisible();
  await expect(row(page, "A")).toHaveCount(0);
  await page.goto("/admin/reviews?status=removed");
  await expect(row(page, "C")).toBeVisible();
  await expect(row(page, "A")).toHaveCount(0);

  // feature A then B, then put B first
  await page.goto("/admin/reviews?source=google");
  for (const letter of ["A", "B"]) {
    await row(page, letter)
      .getByRole("button", { name: "Feature on the home page" })
      .click();
    await expect(row(page, letter)).toContainText("On the home page");
  }
  const order = page.getByRole("list", { name: "Order on the home page" });
  await expect(order.getByRole("listitem").first()).toContainText(name("A"));
  await page
    .getByRole("button", { name: `Move the review by ${name("B")} up` })
    .click();
  await expect(order.getByRole("listitem").first()).toContainText(name("B"));
  // the order is saved once the buttons work again
  await expect(
    page.getByRole("button", { name: `Move the review by ${name("A")} up` }),
  ).toBeEnabled();
  await page.reload();
  await expect(order.getByRole("listitem").first()).toContainText(name("B"));

  // the home page: the featured ones in that order, with Google's label and link
  await page.goto("/");
  const cards = page.locator('[data-review="google"]');
  await expect(cards.first()).toContainText(name("B"));
  await expect(cards.nth(1)).toContainText(name("A"));
  await expect(
    cards.first().getByText("Google", { exact: true }),
  ).toBeVisible();
  await expect(
    cards.first().getByRole("link", { name: "See our reviews on Google" }),
  ).toHaveAttribute("href", "https://maps.google.com/?cid=42");
  // the dealer's reply stays in the admin
  await expect(page.getByText(`Thanks ${marker}!`)).toHaveCount(0);
  await expect(page.getByText(name("C"))).toHaveCount(0);

  // unpublishing takes a review off the home page too
  await page.goto("/admin/reviews?source=google");
  await row(page, "B").getByRole("switch").click();
  await expect(row(page, "B").getByRole("switch")).toHaveAttribute(
    "aria-checked",
    "false",
  );
  await page.goto("/");
  await expect(page.getByText(name("B"))).toHaveCount(0);
  await expect(page.getByText(name("A"))).toBeVisible();
});

test("a Google review cannot be edited or deleted in the tab", async ({
  page,
}) => {
  await login(page);
  await page.goto("/admin/reviews?source=google");
  await expect(row(page, "A")).toBeVisible();
  await expect(
    row(page, "A").getByRole("button", { name: /^Delete/ }),
  ).toHaveCount(0);
  await expect(row(page, "A").getByText("Edit this review")).toHaveCount(0);
});
