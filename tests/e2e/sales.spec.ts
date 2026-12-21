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
async function addCustomer(page: Page, lastName: string, firstName = "Jordan") {
  await page.goto("/admin/customers/new");
  await expect(async () => {
    await page.getByLabel("First name").fill(firstName);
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

test("a deal is made, finalized and printed as a two-page contract", async ({
  page,
}) => {
  const stamp = String(Date.now()).slice(-7);
  const lastName = `Buyer${stamp}`;
  const coName = `Cobuyer${stamp}`;
  await login(page);
  const { stockNumber, carUrl } = await addCar(page, stamp);
  await addCustomer(page, coName, "Casey");
  await addCustomer(page, lastName);

  // Deals has its own menu item; customers are picked from the saved ones
  await page
    .getByRole("navigation", { name: "Admin" })
    .getByRole("link", { name: "Deals" })
    .click();
  await page.getByRole("link", { name: "Create new deal" }).click();
  await expect(
    page.getByRole("heading", { name: "Create new deal" }),
  ).toBeVisible();
  const pick = async (label: string, name: string) => {
    const list = page.getByLabel(label);
    await list.selectOption({
      label: await list.locator("option", { hasText: name }).innerText(),
    });
  };
  // retried: the lists only react once the page's scripts have loaded
  await expect(async () => {
    await pick("Primary customer", `Jordan ${lastName}`);
    await pick("Secondary customer (optional)", `Casey ${coName}`);
    // the first buyer cannot also be the second
    await expect(
      page
        .getByLabel("Secondary customer (optional)")
        .locator("option", { hasText: `Jordan ${lastName}` }),
    ).toHaveCount(0, { timeout: 2000 });
  }).toPass();
  await page.getByLabel("Deal type").selectOption("finance");
  const car = page.getByLabel("Car", { exact: true });
  await car.selectOption({
    label: await car
      .locator("option", { hasText: `Stock ${stockNumber}` })
      .innerText(),
  });
  // the car's price fills the worksheet; a finance deal shows the calculator
  await expect(page.getByLabel("Selling price")).toHaveValue("6,000.00");
  await expect(page.getByRole("region", { name: "Financing" })).toBeVisible();
  await expect(total(page, "Total balance due")).toContainText("6,780.00");
  await page.getByLabel("Delivery date").fill("2026-12-05");
  await page.getByLabel("Delivery time").fill("14:30");
  await page.getByRole("button", { name: "Create deal" }).click();
  await expect(page).toHaveURL(/\/admin\/sales\/[0-9a-f-]{36}$/);
  await expect(page.getByLabel("Deal type")).toHaveValue("finance");
  await expect(page.getByLabel("Secondary customer (optional)")).toHaveValue(
    /[0-9a-f-]{36}/,
  );
  await expect(page.getByLabel("Delivery time")).toHaveValue("14:30");

  // what the app knows is filled in
  await expect(page.getByText(`Jordan ${lastName}`).first()).toBeVisible();
  await expect(page.getByText("1HGCM82633A004352")).toBeVisible();
  await expect(
    page
      .getByRole("group", { name: "Distance travelled in" })
      .getByLabel("Kms"),
  ).toBeChecked();

  // the worksheet tab: the test case of the money rules, 6,000.00 at 13%
  const worksheet = () => page.getByRole("tab", { name: "Worksheet" }).click();
  await worksheet();
  await expect(page.getByLabel("Selling price")).toHaveValue("6,000.00");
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
  // fee and accessory lines are added one at a time
  await expect(page.getByLabel("Extra line 1", { exact: true })).toHaveCount(0);
  await page.getByRole("button", { name: "Add a fee or accessory" }).click();
  await page.getByRole("button", { name: "Add a fee or accessory" }).click();
  await page.getByLabel("Extra line 2", { exact: true }).fill("Mats");
  await page.getByRole("button", { name: "Remove extra line 2" }).click();
  await expect(page.getByLabel("Extra line 2", { exact: true })).toHaveCount(0);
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
  await worksheet();
  await expect(page.getByLabel("Deposit")).toHaveValue("500");
  await expect(page.getByLabel("Extra line 1", { exact: true })).toHaveValue(
    "Winter tires",
  );

  // the trade-in tab: its fields show only when the deal has one
  await page.getByRole("tab", { name: "Trade in" }).click();
  const tradeValue = page.getByLabel("Trade-in value (allowance)");
  await expect(tradeValue).toHaveCount(0);
  await page.getByLabel("Deal has trade-in").check();
  await expect(tradeValue).toBeVisible();
  await page.getByLabel("Deal has trade-in").uncheck();
  await expect(tradeValue).toHaveCount(0);
  await page.reload();

  // listed with its status
  await page.goto("/admin/sales");
  const row = page.getByRole("row").filter({ hasText: lastName });
  await expect(row).toContainText("Open");
  await expect(row).toContainText("Finance");
  await expect(row).toContainText(stockNumber);

  // cancelled, then opened again
  await row.getByRole("link").click();
  await expect(async () => {
    await page.getByRole("button", { name: "Cancel deal" }).click();
    await page
      .getByRole("button", { name: "Yes, cancel the deal" })
      .click({ timeout: 4000 });
  }).toPass();
  await expect(page.getByText("This deal was cancelled.")).toBeVisible();
  await page.goto("/admin/sales?q=" + lastName);
  const cancelled = page.getByRole("row").filter({ hasText: lastName });
  await expect(cancelled).toContainText("Cancelled");
  await cancelled.getByRole("link").click();
  await page.getByRole("button", { name: "Reopen deal" }).click();
  await expect(page.getByRole("button", { name: "Cancel deal" })).toBeVisible();

  // a draft previews with a DRAFT mark
  await page
    .getByRole("link", { name: "Preview the saved draft as a contract" })
    .click();
  await expect(
    page.getByLabel("Contract, page 1").getByText("DRAFT", { exact: true }),
  ).toBeAttached();
  await page.getByRole("link", { name: "Back to the sale" }).click();

  // the rest of the deal tab
  await expect(async () => {
    await page.getByLabel("Insurance company").fill("Example Insurance");
    await expect(page.getByText("Unsaved changes")).toBeVisible({
      timeout: 4000,
    });
  }).toPass();
  await page.getByLabel("Policy no.").fill("P-000111");
  await page.getByLabel("Sales person name").fill("Sam Seller");
  await page.getByLabel("Sales person reg no.").fill("1234567");
  await page.getByLabel("Manager's name").fill("Morgan Manager");

  // financing: the payment is worked out once the term is set
  await worksheet();
  await page
    .getByLabel("Lien holder (lending institution)")
    .fill("Example Bank");
  await page.getByLabel("Interest rate (%)").fill("7.99");
  await expect(page.getByLabel("Cost of borrowing (%)")).toHaveValue("");
  await expect(page.getByLabel("Amount financed")).not.toHaveAttribute(
    "readonly",
  );
  await page.getByLabel("Term (months)").fill("60");
  await expect(page.getByLabel("Amount financed")).toHaveValue("7,410.00");
  await expect(page.getByLabel("Amount financed")).toHaveAttribute("readonly");
  await expect(page.getByLabel("Payment (monthly)")).toHaveValue("150.21");
  await expect(total(page, /^Monthly payment/)).toContainText("150.21");

  // notes are saved on their own
  await page.getByRole("tab", { name: "Notes" }).click();
  await page
    .getByRole("textbox", { name: "Notes" })
    .fill("Customer asked for a second key.");
  await page.getByRole("button", { name: "Save notes" }).click();
  await expect(page.getByText("Notes saved.")).toBeVisible();

  await worksheet();
  await page.getByRole("button", { name: "Finalize…" }).click();
  await expect(page.getByLabel("Mark this car as sold")).toBeChecked();
  await page.getByRole("button", { name: "Yes, finalize" }).click();
  await expect(
    page.getByText("This contract is final and can no longer be changed."),
  ).toBeVisible();
  await expect(page.getByRole("button", { name: "Save draft" })).toHaveCount(0);
  const saleUrl = page.url();
  // notes stay with a delivered deal
  await expect(page.getByRole("textbox", { name: "Notes" })).toHaveValue(
    "Customer asked for a second key.",
  );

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
  await expect(first).toContainText("Monthly payments");
  await expect(first).toContainText("150.21");
  await expect(first).toContainText("60 monthly over 60 mo");
  await expect(first).not.toContainText("second key");
  await expect(first).toContainText("THE PURCHASER HEREBY CONSENTS TO");
  await expect(first).toContainText("Purchaser's Signature");
  await expect(first).toContainText(`Co-Signer's Name: Casey ${coName}`);
  await expect(first).toContainText("Co-purchaser’s full name");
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
  await page.goto("/admin/sales?q=" + lastName);
  const kept = page.getByRole("row").filter({ hasText: lastName });
  await expect(kept).toContainText("Delivered");
  await kept.getByRole("link").click();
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
