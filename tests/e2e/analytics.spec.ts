// Needs local Supabase with seed data: pnpm db:reset
import { readFileSync } from "node:fs";
import { createClient } from "@supabase/supabase-js";
import { expect, test, type Page } from "@playwright/test";

const seedPassword = process.env.SEED_PASSWORD ?? "";
const service = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL ?? "",
  process.env.SUPABASE_SECRET_KEY ?? "",
  { auth: { persistSession: false } },
);

async function login(page: Page, email = "owner@dealer1.test") {
  await page.goto("/admin/login");
  await page.getByLabel("Email").fill(email);
  await page.getByLabel("Password").fill(seedPassword);
  await page.getByRole("button", { name: "Sign in" }).click();
  await expect(page).toHaveURL(/\/admin\/inventory$/);
}

const dealerId = async (slug: string) =>
  (await service.from("dealers").select("id").eq("slug", slug).single()).data!
    .id as string;

// the number on one card of the top row
const card = (page: Page, label: string) =>
  page
    .getByRole("region", { name: "Numbers for this period" })
    .locator("div.rounded-xl")
    .filter({ has: page.getByText(label, { exact: true }) });

test("the numbers match the database, the range changes them, and the CSV downloads", async ({
  page,
}) => {
  const dealer = await dealerId("north-star-auto");
  const [{ count: leads30 }, { count: forSale }] = await Promise.all([
    service
      .from("leads")
      .select("id", { count: "exact", head: true })
      .eq("dealer_id", dealer)
      .gte("created_at", new Date(Date.now() - 29 * 86400000).toISOString()),
    service
      .from("vehicles")
      .select("id", { count: "exact", head: true })
      .eq("dealer_id", dealer)
      .in("status", ["available", "coming_soon"]),
  ]);

  await login(page);
  await page.getByRole("link", { name: "Analytics" }).click();
  await expect(page).toHaveURL(/\/admin\/analytics$/);
  await expect(
    page.getByRole("link", { name: "Last 30 days" }),
  ).toHaveAttribute("aria-current", "page");
  // every car for sale was listed before today, so the stock is today's count
  await expect(card(page, "Cars in stock")).toContainText(String(forSale));
  // leads made in the last day or two may fall either side of midnight in Toronto
  const shown = Number(
    (await card(page, "New leads").locator("p").nth(1).textContent()) ?? "",
  );
  expect(Math.abs(shown - (leads30 ?? 0))).toBeLessThanOrEqual(1);

  // the charts use the admin colours, not black
  const fills = await page.evaluate(() =>
    [...document.querySelectorAll(".recharts-rectangle")].map(
      (bar) => getComputedStyle(bar).fill,
    ),
  );
  expect(fills.length).toBeGreaterThan(0);
  expect(fills.filter((fill) => fill === "rgb(0, 0, 0)")).toEqual([]);

  // a chart's numbers are in a table too
  const status = page
    .locator("section")
    .filter({
      has: page.getByRole("heading", { name: "Inventory by status" }),
    });
  await status.getByText("Show the numbers").click();
  await expect(status.getByRole("table")).toContainText("Available");

  // the CSV of that table
  const [download] = await Promise.all([
    page.waitForEvent("download"),
    page
      .getByRole("button", { name: "Download CSV: Inventory by status" })
      .click(),
  ]);
  expect(download.suggestedFilename()).toMatch(
    /^inventory-by-status-\d{4}-\d{2}-\d{2}-to-\d{4}-\d{2}-\d{2}\.csv$/,
  );
  const csv = readFileSync((await download.path())!, "utf8");
  expect(csv.replace(/^﻿/, "").split("\r\n")[0]).toBe("Status,Cars");
  expect(csv).toContain(`Available,`);

  // another range
  await page.getByRole("link", { name: "Last 7 days" }).click();
  await expect(page).toHaveURL(/range=7d/);
  await expect(page.getByText(/^Last 7 days: /)).toBeVisible();
  await page.getByLabel("From", { exact: true }).fill("2026-01-01");
  await page.getByLabel("To", { exact: true }).fill("2026-01-31");
  await page.getByRole("button", { name: "Custom range" }).click();
  await expect(page).toHaveURL(/range=custom&from=2026-01-01&to=2026-01-31/);
  await expect(page.getByText("Custom: Jan 1 to Jan 31")).toBeVisible();
  // a range with nothing in it
  await expect(page.getByText("No data yet").first()).toBeVisible();
});

test("another dealer sees only its own numbers", async ({ page }) => {
  const other = await dealerId("lakeside-motors");
  const { count } = await service
    .from("vehicles")
    .select("id", { count: "exact", head: true })
    .eq("dealer_id", other)
    .in("status", ["available", "coming_soon"]);
  await page.goto("http://dealer2.localhost:3100/admin/login");
  await page.getByLabel("Email").fill("owner@dealer2.test");
  await page.getByLabel("Password").fill(seedPassword);
  await page.getByRole("button", { name: "Sign in" }).click();
  await expect(page).toHaveURL(/\/admin\/inventory$/);
  await page.goto("http://dealer2.localhost:3100/admin/analytics");
  await expect(card(page, "Cars in stock")).toContainText(String(count));
});

test("the admin switches to dark and back, and the public site stays as it is", async ({
  page,
}) => {
  await login(page);
  const shell = page.locator("[data-admin-shell]");
  await expect(shell).not.toHaveClass(/\bdark\b/);
  const background = () =>
    shell.evaluate((node) => getComputedStyle(node).backgroundColor);
  const light = await background();

  await page.getByRole("button", { name: "Dark mode" }).click();
  await expect(shell).toHaveClass(/\bdark\b/);
  expect(await background()).not.toBe(light);
  // kept on this device
  await page.reload();
  await expect(shell).toHaveClass(/\bdark\b/);
  await expect(page.getByRole("button", { name: "Dark mode" })).toHaveAttribute(
    "aria-pressed",
    "true",
  );

  // every admin page has its title icon and section colour
  for (const [path, title] of [
    ["/admin/inventory", "Inventory"],
    ["/admin/leads", "Leads"],
    ["/admin/customers", "Customers"],
    ["/admin/analytics", "Analytics"],
    ["/admin/settings", "Settings"],
    ["/admin/team", "Team"],
  ]) {
    await page.goto(path);
    const heading = page.getByRole("heading", { level: 1, name: title });
    await expect(heading.locator("svg")).toHaveCount(1);
  }

  // the Branding preview keeps the site's own light colours
  await page.goto("/admin/settings?tab=branding");
  await expect(
    page.getByRole("group", { name: "Preview of your site" }),
  ).toHaveClass(/\blight\b/);
  // the public site is not dark
  await page.goto("/");
  await expect(page.locator("[data-admin-shell]")).toHaveCount(0);
  await expect(page.locator("header").first()).toBeVisible();

  await page.goto("/admin/inventory");
  await page.getByRole("button", { name: "Dark mode" }).click();
  await expect(shell).not.toHaveClass(/\bdark\b/);
});

test("statuses show their label and icon in the table and the filter", async ({
  page,
}) => {
  await login(page);
  const filter = page.getByRole("navigation", { name: "Filter by status" });
  for (const label of [
    "All statuses",
    "Draft",
    "Coming soon",
    "Available",
    "Sold",
  ]) {
    await expect(filter.getByText(label, { exact: true })).toBeVisible();
  }
  await filter.getByText("Sold", { exact: true }).click();
  await expect(page).toHaveURL(/status=sold/);
  const badges = page.getByRole("table").getByText("Sold", { exact: true });
  expect(await badges.count()).toBeGreaterThan(0);
  await expect(badges.first().locator("svg")).toHaveCount(1);
});
