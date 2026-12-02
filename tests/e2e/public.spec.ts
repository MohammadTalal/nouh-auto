// Needs local Supabase with seed data: pnpm db:reset
import { expect, test } from "@playwright/test";

const DEALER_2 = "http://dealer2.localhost:3100";

test("a shopper filters to SUVs under $15,000 and opens the car", async ({
  page,
}) => {
  await page.goto("/inventory");
  // the cached list is swapped for the live one; exactly one must remain
  await expect(page.getByText("6 cars")).toHaveCount(1);
  await expect(page.getByRole("button", { name: /^Filters/ })).toHaveCount(1);

  await page.getByRole("button", { name: /^Filters/ }).click();
  await page.getByLabel(/^SUV/).check();
  await page.getByLabel("Max price ($)").fill("15000");
  await page.getByRole("button", { name: "Apply" }).click();
  await page.getByRole("button", { name: "Show results" }).click();

  await expect(page).toHaveURL(/body=suv&priceMax=15000/);
  await expect(page.getByText("1 car", { exact: true })).toBeVisible();
  await expect(page.getByRole("button", { name: "Filters (2)" })).toBeVisible();

  await page.getByRole("link", { name: "2017 Mazda CX-5 GS" }).click();
  await expect(
    page.getByRole("heading", { level: 1, name: "2017 Mazda CX-5 GS" }),
  ).toBeVisible();
  await expect(page.getByText("$14,995").first()).toBeVisible();
  await expect(page.getByText("Plus HST and licensing.").first()).toBeVisible();

  // every photo is there and the viewer moves
  await expect(page.getByText("1 / 3")).toBeVisible();
  await page.getByRole("button", { name: "Next photo" }).click();
  await expect(page.getByText("2 / 3")).toBeVisible();
  await page.getByRole("button", { name: "View photos full screen" }).click();
  await expect(
    page.getByRole("button", { name: "Close full screen" }),
  ).toBeVisible();
  await page.getByRole("button", { name: "Close full screen" }).click();

  // a contact action is one tap away on a phone
  await expect(page.getByRole("link", { name: "Message" })).toBeVisible();
  await expect(
    page.getByRole("link", { name: "Call", exact: true }),
  ).toHaveAttribute("href", /^tel:\d+$/);
  await expect(
    page.getByRole("heading", { name: "Similar cars" }),
  ).toBeVisible();
});

test("the second dealer has its own cars and colour", async ({ page }) => {
  await page.goto(`${DEALER_2}/inventory`);
  await expect(
    page.getByRole("link", { name: "2020 Subaru Outback Touring" }),
  ).toBeVisible();
  await expect(page.getByText("Honda Civic")).toHaveCount(0);
  await expect(
    page.getByRole("link", { name: "Lakeside Motors" }),
  ).toBeVisible();

  const brand = (url: string) =>
    page
      .goto(url)
      .then(() =>
        page.evaluate(() =>
          getComputedStyle(
            document.querySelector("header")!.parentElement!,
          ).getPropertyValue("--brand"),
        ),
      );
  expect(await brand(`${DEALER_2}/inventory`)).toBe("#1D4ED8");
  expect(await brand("/inventory")).toBe("#D9480F");
});

test("with several makes picked, one list offers all their models", async ({
  page,
}) => {
  await page.goto("/inventory?make=Honda,Mazda");
  await expect(page.getByText("2 cars")).toHaveCount(1);
  await page.getByRole("button", { name: /^Filters/ }).click();
  // one Model list, with the make in front of each model
  const models = page.getByRole("group", { name: "Model" });
  await expect(models.getByLabel(/^Honda Civic/)).toBeVisible();
  await expect(models.getByLabel(/^Mazda CX-5/)).toBeVisible();
  await expect(page.getByRole("group", { name: /models$/ })).toHaveCount(0);

  // picking a Honda model keeps every Mazda in the list
  await models.getByLabel(/^Honda Civic/).check();
  await expect(page).toHaveURL(
    /make=Honda%2CMazda&model=Civic|make=Honda,Mazda&model=Civic/,
  );
  await page.getByRole("button", { name: "Show results" }).click();
  await expect(page.getByText("2 cars")).toHaveCount(1);
  await expect(
    page.getByRole("link", { name: "2017 Mazda CX-5 GS" }),
  ).toBeVisible();
  await expect(
    page.getByRole("link", { name: "2019 Honda Civic LX" }),
  ).toBeVisible();

  // taking Honda away takes its model with it
  await page.getByRole("button", { name: /^Filters/ }).click();
  await page
    .getByRole("group", { name: "Make" })
    .getByLabel(/^Honda/)
    .uncheck();
  await expect(page).not.toHaveURL(/model=/);
});

test("sold cars show a badge, no price and no test-drive button", async ({
  page,
}) => {
  await page.goto("/sold");
  // the cached list is swapped for the live one; exactly one must remain
  await expect(page.getByText("1 car", { exact: true })).toHaveCount(1);
  await page.getByRole("link", { name: "2015 Honda CR-V EX" }).click();

  await expect(page.getByText("SOLD", { exact: true })).toBeVisible();
  await expect(
    page.locator("main").getByText("Sold", { exact: true }),
  ).toBeVisible();
  await expect(page.getByText("$13,500")).toHaveCount(0);
  await expect(page.getByRole("link", { name: "Contact us" })).toBeVisible();
  // the top of the car page (photos, title, buttons), not the similar cars
  const main = page.locator("main > div > div").first();
  await expect(
    main.getByRole("link", { name: "Book a test drive" }),
  ).toHaveCount(0);
  await expect(
    page.getByRole("heading", { name: "Similar cars" }),
  ).toBeVisible();
});

test("price rules: special price, call for price and coming soon", async ({
  page,
}) => {
  await page.goto("/inventory?sort=price_asc");
  const cards = page.getByRole("article");
  await expect(cards.first()).toContainText("2016 Dodge Grand Caravan");
  await expect(cards.last()).toContainText("Call for price"); // no price sorts last

  const special = cards.filter({ hasText: "2018 Toyota RAV4" });
  await expect(special).toContainText("$21,995");
  await expect(special).toContainText("Save $1,500");
  await expect(special).toContainText("bi-weekly");

  await page.goto("/coming-soon");
  await expect(page.getByText("2 cars")).toHaveCount(1);
  await expect(page.getByRole("article").first()).toContainText("Coming soon");
});

test("edge cases: a draft, a missing car and no results", async ({ page }) => {
  await page.goto("/inventory/2023-kia-sportage-lx-n1010"); // a draft
  await expect(page.getByText("We could not find that page")).toBeVisible();

  await page.goto("/inventory/no-such-car");
  await expect(page.getByText("We could not find that page")).toBeVisible();

  await page.goto("/inventory?make=Nope&yearMin=abc");
  await expect(page.getByText("No cars match these filters.")).toBeVisible();
  await page.getByRole("link", { name: "Clear filters" }).first().click();
  await expect(page.getByText("6 cars")).toHaveCount(1);
});

test("pages use the site font, not the browser's default serif", async ({
  page,
}) => {
  const fontOf = (selector: string) =>
    page.evaluate(
      (target) => getComputedStyle(document.querySelector(target)!).fontFamily,
      selector,
    );

  await page.goto("/inventory");
  expect(await fontOf("body")).toContain("Geist");
  expect(await fontOf("h1")).toContain("Geist");

  await page.goto("/admin/login");
  expect(await fontOf("body")).toContain("Geist");

  // the second dealer uses the dark style, whose headings use the display font
  await page.goto("http://dealer2.localhost:3100/inventory");
  expect(await fontOf("h1")).toContain("Barlow Condensed");
  expect(await fontOf("body")).toContain("Geist");
});

test("the home page quick search opens the filtered inventory", async ({
  page,
}) => {
  await page.goto("/");
  const search = page.getByRole("search", { name: "Find a car" });
  await expect(
    search.getByRole("button", { name: "Search 6 cars" }),
  ).toBeVisible();
  await search.getByLabel("Body type").selectOption("suv");
  await search.getByLabel("Max price").selectOption("15000");
  await search.getByRole("button", { name: /^Search/ }).click();

  await expect(page).toHaveURL(/\/inventory\?.*body=suv.*priceMax=15000/);
  await expect(page.getByText("1 car", { exact: true })).toHaveCount(1);
  await expect(
    page.getByRole("link", { name: "2017 Mazda CX-5 GS" }),
  ).toBeVisible();

  // the home page shows featured cars first, then the newest, and reasons to buy
  await page.goto("/");
  await expect(page.getByRole("article")).toHaveCount(6);
  await expect(page.getByText("Clear pricing")).toBeVisible();
  await expect(page.getByText("Trade-ins welcome")).toBeVisible();
});

test("the footer ends with the copyright, the legal links and the platform credit", async ({
  page,
}) => {
  await page.goto("/");
  const footer = page.getByRole("contentinfo");
  await expect(footer).toContainText(
    `© ${new Date().getFullYear()} North Star Auto. All rights reserved.`,
  );
  await expect(
    footer.getByRole("link", { name: "Privacy Policy" }),
  ).toHaveAttribute("href", "/privacy");
  await expect(
    footer.getByRole("link", { name: "Terms & Conditions" }),
  ).toHaveAttribute("href", "/terms");
  await expect(footer.getByRole("link", { name: "Site Map" })).toHaveAttribute(
    "href",
    "/sitemap.xml",
  );
  const credit = footer.getByRole("link", { name: "Powered by Abo Ayman" });
  await expect(credit).toHaveAttribute(
    "href",
    "https://talalshamout-portfolio.netlify.app/",
  );
  await expect(credit).toHaveAttribute("target", "_blank");
});
