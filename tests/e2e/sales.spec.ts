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

// a car with a VIN, published, so it can go on a contract
async function addCar(
  page: Page,
  stamp: string,
): Promise<{ stockNumber: string; carUrl: string }> {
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
  return { stockNumber, carUrl: page.url() };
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

test("a sale is made, finalized and printed as a two-page contract", async ({
  page,
}) => {
  const stamp = String(Date.now()).slice(-7);
  const lastName = `Buyer${stamp}`;
  await login(page);
  const { stockNumber, carUrl } = await addCar(page, stamp);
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

  // a draft previews with a DRAFT mark
  await row.click();
  await page
    .getByRole("link", { name: "Preview the saved draft as a contract" })
    .click();
  await expect(
    page.getByLabel("Contract, page 1").getByText("DRAFT", { exact: true }),
  ).toBeAttached();
  await page.getByRole("link", { name: "Back to the sale" }).click();

  // the rest of the form, then Finalize
  await expect(async () => {
    await page.getByLabel("Insurance company").fill("Example Insurance");
    await expect(page.getByText("Unsaved changes")).toBeVisible({
      timeout: 4000,
    });
  }).toPass();
  await page.getByLabel("Policy no.").fill("P-000111");
  await page.getByLabel("Delivery date", { exact: true }).fill("2026-12-05");
  await page.getByLabel("Sales person name").fill("Sam Seller");
  await page.getByLabel("Sales person reg no.").fill("1234567");
  await page.getByLabel("Manager's name").fill("Morgan Manager");
  await page.getByLabel("Lending institution").fill("Example Bank");
  await page.getByLabel("Interest rate (%)").fill("7.99");
  // the two financing lines are empty until staff types them
  await expect(page.getByLabel("Net amount to be financed")).toHaveValue("");
  await expect(page.getByLabel("Cost of borrowing (%)")).toHaveValue("");
  await page.getByLabel("Net amount to be financed").fill("7,410.00");
  await page.getByRole("button", { name: "Finalize…" }).click();
  await expect(page.getByLabel("Mark this car as sold")).toBeChecked();
  await page.getByRole("button", { name: "Yes, finalize" }).click();
  await expect(
    page.getByText("This contract is final and can no longer be changed."),
  ).toBeVisible();
  await expect(page.getByRole("button", { name: "Save draft" })).toHaveCount(0);
  const saleUrl = page.url();

  // the contract: every value, the fixed text, and nothing where a pen signs
  await page.getByRole("link", { name: "Open the contract" }).click();
  const first = page.getByLabel("Contract, page 1");
  const second = page.getByLabel("Contract, page 2");
  await expect(first).toContainText("USED VEHICLE SALES CONTRACT");
  await expect(first).toContainText(`Jordan ${lastName}`);
  await expect(first).toContainText("S1234-56789-01234");
  await expect(first).toContainText("01/31/2029");
  await expect(first).toContainText("1HGCM82633A004352");
  await expect(first).toContainText("Example Insurance");
  await expect(first).toContainText("12/05/2026");
  await expect(first).toContainText("Winter tires");
  await expect(first).toContainText("7,000.00"); // sub-total
  await expect(first).toContainText("910.00"); // tax at 13%
  await expect(first).toContainText("7,410.00"); // total balance due
  await expect(first).toContainText("Sam Seller");
  await expect(first).toContainText("Morgan Manager");
  await expect(first).toContainText("THE PURCHASER HEREBY CONSENTS TO");
  await expect(first).toContainText("Purchaser's Signature");
  await expect(first).toContainText("Co-Signer's Name");
  await expect(second).toContainText(
    "IMPORTANT INFORMATION RESPECTING MOTOR VEHICLE SALES",
  );
  await expect(second).toContainText("4. ACCEPTANCE BY PURCHASER:");
  await expect(second).toContainText("www.camvap.ca");
  await expect(first.getByText("DRAFT", { exact: true })).toHaveCount(0);

  // it prints on exactly two Letter pages
  const pdf = (await page.pdf({ preferCSSPageSize: true })).toString("latin1");
  expect(pdf.match(/\/Type\s*\/Page(?![a-zA-Z])/g)).toHaveLength(2);
  if (process.env.CONTRACT_SHOTS) {
    await page.emulateMedia({ media: "print" });
    await page.setViewportSize({ width: 900, height: 1200 });
    await first.screenshot({ path: `${process.env.CONTRACT_SHOTS}/page1.png` });
    await second.screenshot({
      path: `${process.env.CONTRACT_SHOTS}/page2.png`,
    });
    await page.emulateMedia({ media: null });
  }

  // the car is now sold on the public site
  await page.goto("/sold");
  await expect(page.getByText(`2019 Honda Sale${stamp}`).first()).toBeVisible();

  // later changes do not reach a final contract
  await page.goto("/admin/customers?q=" + lastName);
  await page.getByRole("link", { name: new RegExp(lastName) }).click();
  await expect(async () => {
    await page.getByLabel("City").fill("Ottawa");
    await page.getByRole("button", { name: "Save changes" }).click();
    await expect(page.getByText("Saved.", { exact: true })).toBeVisible({
      timeout: 4000,
    });
  }).toPass();
  await page.goto(`${saleUrl}/contract`);
  await expect(page.getByLabel("Contract, page 1")).toContainText("Toronto");
  await expect(page.getByLabel("Contract, page 1")).not.toContainText("Ottawa");

  // deleting the customer keeps the final contract
  await page.goto("/admin/customers?q=" + lastName);
  await page.getByRole("link", { name: new RegExp(lastName) }).click();
  await expect(async () => {
    await page.getByRole("button", { name: "Delete customer" }).click();
    await page
      .getByRole("button", { name: "Yes, delete", exact: true })
      .click({ timeout: 4000 });
  }).toPass();
  await expect(
    page.getByText(/This customer has 1 final contract./),
  ).toBeVisible();
  await page.getByRole("button", { name: "Yes, delete the customer" }).click();
  await expect(page).toHaveURL(/\/admin\/customers$/);
  await page.goto("/admin/sales");
  const kept = page.getByRole("link", { name: new RegExp(lastName) });
  await expect(kept).toContainText("Final");
  await kept.click();
  await expect(
    page.getByRole("link", { name: "Open the contract" }),
  ).toBeVisible();

  // the test's car is removed; the final contract still opens without it
  await page.goto(carUrl);
  await expect(async () => {
    await page.getByRole("button", { name: "Delete car" }).click();
    await page
      .getByRole("button", { name: "Delete for good" })
      .click({ timeout: 4000 });
    await expect(page).toHaveURL(/\/admin\/inventory$/, { timeout: 8000 });
  }).toPass();
  await page.goto(`${saleUrl}/contract`);
  await expect(page.getByLabel("Contract, page 1")).toContainText(
    "1HGCM82633A004352",
  );
});
