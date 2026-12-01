// Needs local Supabase with seed data: pnpm db:reset
import { readFileSync } from "node:fs";
import { expect, test, type Page } from "@playwright/test";
import { prepareZXingModule, writeBarcode } from "zxing-wasm/full";

const seedPassword = process.env.SEED_PASSWORD ?? "";
const PHOTO_INPUT = "Photo of the back of the driver's licence";

async function login(page: Page) {
  await page.goto("/admin/login");
  await page.getByLabel("Email").fill("owner@dealer1.test");
  await page.getByLabel("Password").fill(seedPassword);
  await page.getByRole("button", { name: "Sign in" }).click();
  await expect(page).toHaveURL(/\/admin\/inventory$/);
}

// a picture of a barcode, as a phone photo would hold it
async function barcodePicture(text: string, format: "PDF417" | "QRCode") {
  prepareZXingModule({
    overrides: {
      wasmBinary: readFileSync(
        "node_modules/zxing-wasm/dist/full/zxing_full.wasm",
      ).buffer as ArrayBuffer,
    },
  });
  const { image } = await writeBarcode(text, { format, scale: 4 });
  return {
    name: "licence.png",
    mimeType: "image/png",
    buffer: Buffer.from(await (image as Blob).arrayBuffer()),
  };
}

// retried: the photo field only works once the page's scripts have loaded
async function choosePhoto(
  page: Page,
  file: Awaited<ReturnType<typeof barcodePicture>>,
  expected: string,
) {
  await expect(async () => {
    await page.getByLabel(PHOTO_INPUT, { exact: true }).setInputFiles(file);
    await expect(page.getByText(expected)).toBeVisible({ timeout: 8000 });
  }).toPass();
}

test("a customer is added from a licence photo, found, changed and deleted", async ({
  page,
}) => {
  // every value is made up
  const lastName = `Sample${Date.now()}`;
  const licence =
    "@\n\x1e\rANSI 636012080002DL00410200DL" +
    [
      `DCS${lastName.toUpperCase()}`,
      "DACJORDAN",
      "DADALEX",
      "DBB19900101",
      "DBA20290131",
      "DAG123 EXAMPLE STREET",
      "DAITORONTO",
      "DAJON",
      "DAKA1A1A1",
      "DAQS1234-56789-01234",
    ].join("\n") +
    "\n\r";

  await login(page);
  await page.goto("/admin/customers");
  await page.getByRole("link", { name: "Add a customer" }).click();
  await expect(page).toHaveURL(/\/admin\/customers\/new$/);

  // a picture without a licence barcode gives the fixed message
  await choosePhoto(
    page,
    await barcodePicture("not a licence", "QRCode"),
    "We could not read this licence. Please upload a clearer photo of the back of the card.",
  );

  await choosePhoto(
    page,
    await barcodePicture(licence, "PDF417"),
    "Licence read. Please check the details below.",
  );
  // a saved photo can be chosen too, not only taken with the camera
  await expect(
    page.getByRole("button", { name: "Choose a photo" }),
  ).toBeVisible();
  await expect(
    page.getByLabel("Saved photo of the back of the driver's licence"),
  ).not.toHaveAttribute("capture");
  await expect(page.getByLabel("First name")).toHaveValue("Jordan");
  await expect(page.getByLabel("Middle name")).toHaveValue("Alex");
  await expect(page.getByLabel("Last name")).toHaveValue(
    lastName[0] + lastName.slice(1).toLowerCase(),
  );
  await expect(page.getByLabel("Address")).toHaveValue("123 Example Street");
  await expect(page.getByLabel("City")).toHaveValue("Toronto");
  await expect(page.getByLabel("Province")).toHaveValue("Ontario");
  await expect(page.getByLabel("Postal code")).toHaveValue("A1A 1A1");
  await expect(page.getByLabel("Licence number")).toHaveValue(
    "S1234-56789-01234",
  );
  await expect(page.getByLabel("Licence expiry")).toHaveValue("2029-01-31");

  await page.getByLabel("Phone").fill("555-0100");
  await page.getByLabel("Email").fill("jordan@example.test");
  await page.getByRole("button", { name: "Save customer" }).click();
  await expect(page).toHaveURL(/\/admin\/customers\/[0-9a-f-]{36}$/);
  await expect(
    page.getByRole("heading", { name: `Jordan ${lastName}` }),
  ).toBeVisible();

  // the photo is private: it shows through a short-lived signed link
  const photo = page.getByAltText("Back of the customer's driver's licence");
  await expect(photo).toBeVisible();
  expect(await photo.getAttribute("src")).toContain("/object/sign/");
  await expect
    .poll(() => photo.evaluate((img: HTMLImageElement) => img.naturalWidth))
    .toBeGreaterThan(0);

  // an expired licence warns, and still saves
  await page.getByLabel("Licence expiry").fill("2020-01-31");
  await expect(page.getByText("This licence has expired.")).toBeVisible();
  await page.getByRole("button", { name: "Save changes" }).click();
  await expect(page.getByText("Saved.", { exact: true })).toBeVisible();

  // found by licence number, and by name
  await page.goto("/admin/customers?q=S1234-56789-01234");
  await expect(
    page.getByRole("link", { name: new RegExp(`Jordan ${lastName}`) }),
  ).toBeVisible();
  await page.goto(`/admin/customers?q=jordan+${lastName}`);
  const row = page.getByRole("link", { name: new RegExp(lastName) });
  await expect(row).toHaveCount(1);
  await expect(row).toContainText("555-0100");
  await page.goto("/admin/customers?q=nobody-by-this-name");
  await expect(
    page.getByText("No customer matches that search."),
  ).toBeVisible();

  // deleted: gone from the list
  await page.goto(`/admin/customers?q=${lastName}`);
  await row.click();
  await expect(async () => {
    await page.getByRole("button", { name: "Delete customer" }).click();
    await page
      .getByRole("button", { name: "Yes, delete" })
      .click({ timeout: 4000 });
  }).toPass();
  await expect(page).toHaveURL(/\/admin\/customers$/);
  await page.goto(`/admin/customers?q=${lastName}`);
  await expect(
    page.getByText("No customer matches that search."),
  ).toBeVisible();
});

test("a customer page needs a signed-in member of the dealer", async ({
  page,
}) => {
  await page.goto("/admin/customers");
  await expect(page).toHaveURL(/\/admin\/login/);
});
