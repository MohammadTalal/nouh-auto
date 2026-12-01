// Needs local Supabase with seed data: pnpm db:reset
import { expect, test, type Page } from "@playwright/test";

const seedPassword = process.env.SEED_PASSWORD ?? "";

async function login(page: Page) {
  await page.goto("/admin/login");
  await page.getByLabel("Email").fill("owner@dealer1.test");
  await page.getByLabel("Password").fill(seedPassword);
  await page.getByRole("button", { name: "Sign in" }).click();
  await expect(page).toHaveURL(/\/admin\/inventory$/);
}

// a car with a VIN, published, so it can go on a contract; returns its stock number
async function addCar(page: Page, stamp: string): Promise<string> {
  const stockNumber = `S${stamp}`;
  await page.goto("/admin/inventory/new");
  // retried: the form only works once the page's scripts have loaded
  await expect(async () => {
    await page.getByLabel("Stock number").fill(stockNumber);
    await page.getByLabel("VIN (17 characters)").fill("1HGCM82633A004352");
    await page.getByLabel("Year", { exact: true }).fill("2019");
    await page.getByLabel("Make", { exact: true }).fill("Honda");
    await page.getByLabel("Model", { exact: true }).fill(`Sale${stamp}`);
    await page.getByLabel("Price ($)", { exact: true }).fill("6000");
    await page.getByRole("button", { name: "Save as draft" }).click();
    await expect(page).toHaveURL(/\/admin\/inventory\/[0-9a-f-]{36}$/, {
      timeout: 8000,
    });
  }).toPass();
  await page.getByRole("button", { name: "Publish" }).click();
  await expect(page.getByText(/Published|Status updated/)).toBeVisible();
  return stockNumber;
}

// a customer typed by hand; every value is made up
async function addCustomer(page: Page, lastName: string) {
  await page.goto("/admin/customers/new");
  await expect(async () => {
    await page.getByLabel("First name").fill("Jordan");
    await page.getByLabel("Last name").fill(lastName);
    await page.getByLabel("Address").fill("123 Example Street");
    await page.getByLabel("City").fill("Toronto");
    await page.getByLabel("Province").fill("Ontario");
    await page.getByLabel("Postal code").fill("A1A 1A1");
    await page.getByLabel("Phone").fill("555-0100");
    await page.getByLabel("Licence number").fill("S1234-56789-01234");
    await page.getByLabel("Licence expiry").fill("2029-01-31");
    await page.getByRole("button", { name: "Save customer" }).click();
    await expect(page).toHaveURL(/\/admin\/customers\/[0-9a-f-]{36}$/, {
      timeout: 8000,
    });
  }).toPass();
}

const total = (page: Page, label: string | RegExp) =>
  page
    .getByTestId("sale-totals")
    .locator("div")
    .filter({ hasText: label })
    .last();

test("a sale is made for a customer, with live totals, and saved as a draft", async ({
  page,
}) => {
  const stamp = String(Date.now()).slice(-7);
  const lastName = `Buyer${stamp}`;
  await login(page);
  const stockNumber = await addCar(page, stamp);
  await addCustomer(page, lastName);

  await page.getByRole("link", { name: "New sale" }).click();
  await expect(
    page.getByRole("heading", { name: "New sale: pick the car" }),
  ).toBeVisible();
  await page
    .getByRole("button", {
      name: `Sell 2019 Honda Sale${stamp}, stock ${stockNumber}`,
    })
    .click();
  await expect(page).toHaveURL(/\/admin\/sales\/[0-9a-f-]{36}$/);

  // what the app knows is filled in
  await expect(page.getByText(`Jordan ${lastName}`).first()).toBeVisible();
  await expect(page.getByText("1HGCM82633A004352")).toBeVisible();
  await expect(page.getByLabel("Selling price")).toHaveValue("6,000.00");
  await expect(
    page
      .getByRole("group", { name: "Distance travelled in" })
      .getByLabel("Kms"),
  ).toBeChecked();

  // the test case of the money rules: 6,000.00 at 13%
  await expect(total(page, /^Tax on net difference/)).toContainText("780.00");
  await expect(total(page, "Total balance due")).toContainText("6,780.00");

  // the totals follow what is typed
  await expect(async () => {
    await page.getByLabel("Deposit").fill("500");
    await expect(total(page, "Total balance due")).toContainText("6,280.00", {
      timeout: 4000,
    });
  }).toPass();
  await expect(page.getByText("Unsaved changes")).toBeVisible();
  await page.getByLabel("Extra line 1", { exact: true }).fill("Winter tires");
  await page.getByLabel("Extra line 1 amount").fill("1,000.00");
  await expect(total(page, /^Sub-total\s*7/)).toContainText("7,000.00");
  await expect(total(page, "Total balance due")).toContainText("7,410.00");

  await page.getByLabel("Deposit").fill("abc");
  await page.getByRole("button", { name: "Save draft" }).click();
  await expect(page.getByText("Enter an amount like 6,000.00.")).toBeVisible();
  await page.getByLabel("Deposit").fill("500");
  await page.getByRole("button", { name: "Save draft" }).click();
  await expect(page.getByText("Draft saved.")).toBeVisible();

  await page.reload();
  await expect(page.getByLabel("Deposit")).toHaveValue("500");
  await expect(page.getByLabel("Extra line 1", { exact: true })).toHaveValue(
    "Winter tires",
  );

  // listed with its status
  await page.goto("/admin/sales");
  const row = page.getByRole("link", { name: new RegExp(lastName) });
  await expect(row).toContainText("Draft");
});
