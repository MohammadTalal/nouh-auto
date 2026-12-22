// Needs local Supabase with seed data: pnpm db:reset
import {
  expect,
  test,
  type APIRequestContext,
  type Page,
} from "@playwright/test";
import { createClient } from "@supabase/supabase-js";

const service = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL ?? "",
  process.env.SUPABASE_SECRET_KEY ?? "",
  { auth: { persistSession: false, autoRefreshToken: false } },
);

const ORIGIN = "http://dealer1.localhost";
const CAR = "2019-honda-civic-lx-n1001";

// Node cannot resolve *.localhost, so API calls go to 127.0.0.1 with a Host header
const fetchAs = (request: APIRequestContext, dealer: string, path: string) =>
  request.get(`http://127.0.0.1:3100${path}`, {
    headers: { host: `${dealer}.localhost:3100` },
  });

const canonical = (page: Page) =>
  page.locator('link[rel="canonical"]').getAttribute("href");
const meta = (page: Page, key: string) =>
  page
    .locator(`meta[property="${key}"], meta[name="${key}"]`)
    .first()
    .getAttribute("content");

async function structuredData(page: Page, type: string) {
  const blocks = await page
    .locator('script[type="application/ld+json"]')
    .allTextContents();
  return blocks
    .map((block) => JSON.parse(block))
    .find((data) => data["@type"] === type);
}

test("titles, descriptions and canonical links come from the dealer's data", async ({
  page,
}) => {
  await page.goto("/");
  await expect(page).toHaveTitle("North Star Auto | Used Cars in Toronto, ON");
  expect(await canonical(page)).toBe(`${ORIGIN}/`);
  expect(await meta(page, "description")).toBe(
    "Quality used cars, fair prices.",
  );

  await page.goto("/inventory");
  await expect(page).toHaveTitle(
    "Used Cars for Sale in Toronto | North Star Auto",
  );
  expect(await canonical(page)).toBe(`${ORIGIN}/inventory`);

  await page.goto("/inventory?make=Honda&body=sedan");
  expect(await canonical(page)).toBe(
    `${ORIGIN}/inventory?make=Honda&body=sedan`,
  );
  await page.goto("/inventory?make=Honda&priceMax=20000&sort=price_asc");
  expect(await canonical(page)).toBe(`${ORIGIN}/inventory`);

  await page.goto(`/inventory/${CAR}`);
  await expect(page).toHaveTitle(
    "2019 Honda Civic LX for sale in Toronto | North Star Auto",
  );
  expect(await canonical(page)).toBe(`${ORIGIN}/inventory/${CAR}`);
  expect(await meta(page, "og:image")).toMatch(
    /vehicle-photos\/.+-full\.webp$/,
  );
  expect(await meta(page, "og:site_name")).toBe("North Star Auto");

  await page.goto("/sold");
  await page.getByRole("link", { name: "2015 Honda CR-V EX" }).click();
  await expect(page).toHaveTitle(
    /^Sold: 2015 Honda CR-V EX for sale in Toronto/,
  );

  await page.goto("/admin/login");
  expect(await meta(page, "robots")).toContain("noindex");
});

test("structured data describes the dealership and each car", async ({
  page,
}) => {
  await page.goto("/");
  const dealer = await structuredData(page, "AutoDealer");
  expect(dealer).toMatchObject({
    name: "North Star Auto",
    telephone: "416-555-0101",
    address: { addressLocality: "Toronto", addressRegion: "ON" },
  });
  expect(dealer.openingHoursSpecification).toHaveLength(6);

  await page.goto("/contact");
  expect(await structuredData(page, "AutoDealer")).toBeTruthy();

  await page.goto(`/inventory/${CAR}`);
  const car = await structuredData(page, "Car");
  expect(car).toMatchObject({
    name: "2019 Honda Civic LX",
    brand: { name: "Honda" },
    offers: {
      price: "18995.00",
      priceCurrency: "CAD",
      availability: "https://schema.org/InStock",
    },
  });
  expect(car.image.length).toBeGreaterThan(0);
});

test("the sitemap lists public pages and cars, and robots points to it", async ({
  request,
}) => {
  const sitemap = await fetchAs(request, "dealer1", "/sitemap.xml");
  expect(sitemap.status()).toBe(200);
  expect(sitemap.headers()["content-type"]).toContain("xml");
  const xml = await sitemap.text();
  expect(xml).toContain(`<loc>${ORIGIN}/inventory</loc>`);
  expect(xml).toContain(`<loc>${ORIGIN}/inventory/${CAR}</loc>`);
  expect(xml).toContain("2015-honda-cr-v-ex-n1009"); // sold cars stay listed
  expect(xml).not.toContain("2023-kia-sportage-lx-n1010"); // a draft
  expect(xml).not.toContain("/admin");

  // the second dealer switched its team page off
  const other = await fetchAs(request, "dealer2", "/sitemap.xml");
  const otherXml = await other.text();
  expect(otherXml).toContain("http://dealer2.localhost/reviews");
  expect(otherXml).not.toContain("/team");
  expect(otherXml).not.toContain("dealer1.localhost");

  const robots = await (
    await fetchAs(request, "dealer1", "/robots.txt")
  ).text();
  expect(robots).toContain("Disallow: /admin");
  expect(robots).toContain(`Sitemap: ${ORIGIN}/sitemap.xml`);
});

test("disclosures show near the price and the registration note in the footer", async ({
  page,
}) => {
  await page.goto(`/inventory/${CAR}`);
  const price = page.getByText("$18,995").first();
  const disclosure = page.getByText(/Sample disclosure: previous daily rental/);
  await expect(disclosure).toBeVisible();
  await expect(page.getByText("Plus HST and licensing.").first()).toBeVisible();

  const [priceBox, disclosureBox] = await Promise.all([
    price.boundingBox(),
    disclosure.boundingBox(),
  ]);
  expect(disclosureBox!.y - priceBox!.y).toBeLessThan(250);

  await expect(
    page
      .getByRole("contentinfo")
      .getByText("Sample dealer for testing. Not a real business."),
  ).toBeVisible();
});

test("a car page view is counted after three seconds and shows in the admin", async ({
  page,
}) => {
  const { data: car } = await service
    .from("vehicles")
    .select("id")
    .eq("slug", CAR)
    .single();
  const total = async () => {
    const { data } = await service
      .from("vehicle_views")
      .select("views")
      .eq("vehicle_id", car!.id);
    return (data ?? []).reduce((sum, row) => sum + row.views, 0);
  };
  const before = await total();

  await page.goto(`/inventory/${CAR}`);
  await expect.poll(total, { timeout: 10_000 }).toBe(before + 1);

  await page.setViewportSize({ width: 1280, height: 900 });
  await page.goto("/admin/login");
  await page.getByLabel("Email").fill("owner@dealer1.test");
  await page.getByLabel("Password").fill(process.env.SEED_PASSWORD ?? "");
  await page.getByRole("button", { name: "Sign in" }).click();
  await expect(
    page.getByRole("columnheader", { name: "Views (30 days)" }),
  ).toBeVisible();
  const row = page.getByRole("row").filter({ hasText: "2019 Honda Civic LX" });
  // the 11th column
  await expect(row.getByRole("cell").nth(11)).toHaveText(String(before + 1));
});
