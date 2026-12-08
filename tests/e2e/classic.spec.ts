// Needs local Supabase with seed data: pnpm db:reset
import { expect, test, type Page } from "@playwright/test";

const shots = process.env.CLASSIC_SHOTS;

async function login(page: Page) {
  await page.goto("/admin/login");
  await page.getByLabel("Email").fill("owner@dealer1.test");
  await page.getByLabel("Password").fill(process.env.SEED_PASSWORD ?? "");
  await page.getByRole("button", { name: "Sign in" }).click();
  await expect(page).toHaveURL(/\/admin\/inventory$/);
}

const primary = (page: Page) =>
  page.getByLabel("Primary colour", { exact: true });

// picks a theme and saves; `brand` puts the dealer's own main colour back
async function pickTheme(page: Page, name: string, brand?: string) {
  await page.goto("/admin/settings?tab=branding");
  await expect(async () => {
    await page
      // "Classic lot" also starts with "Classic", so the name must be followed by its note
      .getByRole("button", { name: new RegExp(`^${name} [A-Z]`) })
      .first()
      .click();
    await expect(page.getByText("Unsaved changes")).toBeVisible({
      timeout: 2000,
    });
  }).toPass();
  if (brand) await primary(page).fill(brand);
  await page.getByRole("button", { name: /^Save/ }).first().click();
  await expect(page.getByText("Saved.").first()).toBeVisible();
}

async function snap(page: Page, name: string) {
  if (!shots) return;
  await page.waitForTimeout(800);
  await page.screenshot({ path: `${shots}/${name}.png`, fullPage: true });
}

test("the Classic theme turns on every part, and switching away restores the default", async ({
  page,
}) => {
  test.setTimeout(150_000);
  await login(page);
  await page.goto("/admin/settings?tab=branding");
  const brand = await primary(page).inputValue();
  await pickTheme(page, "Classic");

  // header: the band with contact details, grouped menu, slanted tab, side buttons
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/");
  const band = page.locator("[data-classic-band]");
  await expect(band).toBeVisible();
  for (const label of ["Phone", "Email", "Address"]) {
    await expect(band.getByText(label, { exact: true })).toBeVisible();
  }
  const menu = page.getByRole("navigation", { name: "Main" });
  // the test browser is a phone with no hover, so open the group from the keyboard
  await menu.getByRole("link", { name: "Inventory" }).focus();
  await expect(
    menu
      .getByRole("list", { name: "Inventory" })
      .getByRole("link", { name: "Sold" }),
  ).toBeVisible();
  await expect(menu.getByRole("link", { name: "Contact" })).toBeVisible();
  const dock = page.getByRole("complementary", { name: "Quick contact" });
  await expect(dock).toBeVisible();
  // bottom left, with a gap from both edges
  const spot = (await dock.boundingBox())!;
  expect(spot.x).toBe(16);
  expect(900 - (spot.y + spot.height)).toBe(16);

  // the font and two-tone headings
  const font = await page.evaluate(
    () => getComputedStyle(document.body.querySelector("main")!).fontFamily,
  );
  expect(font.toLowerCase()).toContain("titillium");
  const featured = page.getByRole("heading", { name: /Featured cars/i });
  await expect(featured.locator("[data-heading-last]")).toHaveText("cars");

  // body styles as drawings, featured cars in a carousel
  await expect(
    page.locator('a[href^="/inventory?body="] svg').first(),
  ).toBeVisible();
  // the five body groups show, even with no cars of that type in stock
  await expect(page.locator('a[href^="/inventory?body="]')).toHaveCount(5);
  await expect(
    page.locator('a[href="/inventory?body=minivan,van"]'),
  ).toBeVisible();
  const carousel = page.getByRole("region", { name: "Featured cars" });
  await expect(carousel).toHaveAttribute("aria-roledescription", "carousel");
  await expect(carousel.getByRole("button", { name: "Next" })).toBeEnabled();
  await carousel.getByRole("button", { name: "Next" }).click();
  await expect(
    carousel.getByRole("button", { name: "Previous" }),
  ).toBeEnabled();
  // Visit us: only the map, the full width of the window
  expect(
    (await page.locator("[data-visit-map]").boundingBox())!.width,
  ).toBeGreaterThan(1400);
  await expect(page.getByRole("link", { name: "Get directions" })).toHaveCount(
    0,
  );
  await snap(page, "home-desktop");

  // inventory: list rows, dropdown filters, the grid switch
  await page.goto("/inventory");
  await expect(page.locator("[data-list-row]").first()).toBeVisible();
  await expect(page.locator("[data-list-row]").first()).toContainText("Stock");
  const filters = page.locator("[data-filter-dropdowns]");
  // the cached list is swapped for the live one; wait until one remains
  await expect(filters).toHaveCount(1);
  await expect(filters).toBeVisible();
  await snap(page, "inventory-desktop");
  await filters
    .getByRole("combobox", { name: "Make" })
    .selectOption({ index: 1 });
  await expect(page).toHaveURL(/make=/);
  await page.getByRole("link", { name: "Show as a grid" }).click();
  await expect(page).toHaveURL(/view=grid/);
  await expect(page.locator("[data-list-row]")).toHaveCount(0);
  await expect(page.locator("main article").first()).toBeVisible();

  // car page: full-width photos, detail tiles and the price box
  await page.goto("/inventory");
  await page.locator("[data-list-row] h2 a").first().click();
  await expect(
    page.getByRole("heading", { name: "About this vehicle" }),
  ).toBeVisible();
  const box = page.getByRole("complementary", { name: "Price" });
  await expect(
    box.getByRole("link", { name: /Request information|Contact us/ }),
  ).toBeVisible();
  await expect(box).not.toHaveClass(/\blight\b/);
  // the photo grid spans the whole window
  const grid = page.getByRole("list", { name: /^Photos of/ });
  expect((await grid.boundingBox())!.width).toBeGreaterThan(1400);
  await snap(page, "car-desktop");

  // phone: the band, the row of icon buttons
  await page.setViewportSize({ width: 412, height: 915 });
  await page.goto("/");
  await expect(
    page
      .getByRole("button", { name: "Menu" })
      .or(page.locator("summary[aria-label=Menu]")),
  ).toBeVisible();
  await snap(page, "home-phone");
  await page.goto("/inventory");
  await snap(page, "inventory-phone");
  await page.locator("[data-list-row] h2 a").first().click();
  await expect(
    page.getByRole("heading", { name: "About this vehicle" }),
  ).toBeVisible();
  await snap(page, "car-phone");

  // back to the default theme
  await pickTheme(page, "Modern", brand);
  await page.goto("/");
  await expect(page.locator("[data-classic-band]")).toHaveCount(0);
  await expect(
    page.getByRole("complementary", { name: "Quick contact" }),
  ).toHaveCount(0);
  await expect(page.locator("[data-heading-last]").first()).toBeAttached();
  const plain = await page
    .getByRole("heading", { name: /Featured cars/i })
    .evaluate((node) => getComputedStyle(node).textTransform);
  expect(plain).toBe("none");
  await page.goto("/inventory");
  await expect(page.locator("[data-list-row]")).toHaveCount(0);
});
