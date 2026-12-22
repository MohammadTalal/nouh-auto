// Needs local Supabase with seed data: pnpm db:reset
import { expect, test } from "@playwright/test";
import { createClient } from "@supabase/supabase-js";
import { readFileSync } from "node:fs";
import sharp from "sharp";
import { prepareZXingModule, writeBarcode } from "zxing-wasm/full";
import { fakeCamera } from "./fake-camera";

const anon = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL ?? "",
  process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ?? "",
  { auth: { persistSession: false, autoRefreshToken: false } },
);

// what an anonymous shopper can see of this car
async function publicStatus(stockNumber: string): Promise<string | null> {
  const { data } = await anon
    .from("vehicles")
    .select("status")
    .eq("stock_number", stockNumber)
    .maybeSingle();
  return data?.status ?? null;
}

test("staff add a car with a photo, publish it, sell it and delete it", async ({
  page,
}) => {
  const stamp = Date.now().toString().slice(-7);
  const stockNumber = `E2E${stamp}`;
  const model = `Testcar${stamp}`;
  const title = `2021 Honda ${model}`;

  await page.goto("/admin");
  await expect(page).toHaveURL(/\/admin\/login$/);
  await page.getByLabel("Email").fill("owner@dealer1.test");
  await page.getByLabel("Password").fill(process.env.SEED_PASSWORD ?? "");
  await page.getByRole("button", { name: "Sign in" }).click();
  await expect(page).toHaveURL(/\/admin\/inventory$/);

  await page.getByRole("link", { name: "Add car" }).click();
  await page.getByLabel("Stock number").fill(stockNumber);
  await page.getByLabel("Year", { exact: true }).fill("2021");
  await page.getByLabel("Make", { exact: true }).fill("Honda");
  await page.getByLabel("Model", { exact: true }).fill(model);
  await page.getByLabel("Price ($)", { exact: true }).fill("19995");
  // a colour swatch, with the maker's name for it
  const exterior = page.getByRole("group", { name: "Exterior colour" });
  await exterior.getByText("Red", { exact: true }).click();
  await expect(exterior.getByRole("radio", { name: "Red" })).toBeChecked();
  await page.locator("#exteriorColorName").fill("Soul Red Crystal");
  // a tag picked from the ideas, and one typed
  await page.getByRole("button", { name: "+ Certified" }).click();
  await page.getByLabel("New tag").fill("Winter tires");
  await page.getByLabel("New tag").press("Enter");
  await expect(
    page.getByRole("list", { name: "Tags on this car" }).getByRole("listitem"),
  ).toHaveText(["Certified", "Winter tires"]);
  // one disclosure answered yes, the rest stay N/A
  await page.getByRole("tab", { name: "Disclosures" }).click();
  await page
    .getByRole("group", { name: "Off lease?" })
    .getByText("Yes", { exact: true })
    .click();
  await page.getByRole("button", { name: "Use template" }).click();
  await expect(page.getByLabel(/Complete disclosure/)).toHaveValue(
    "Off lease: yes.",
  );
  await page.getByRole("tab", { name: "Attachments" }).click();
  await page.getByLabel("Video link").fill("http://example.test/video");
  // a bad link on another tab: saving shows that tab and the problem
  await page.getByRole("tab", { name: "General" }).click();
  await page.getByRole("button", { name: "Save as draft" }).click();
  await expect(
    page.getByText("The link must start with https://"),
  ).toBeVisible();
  await page.getByLabel("Video link").fill("https://example.test/video");
  await page.getByRole("button", { name: "Save as draft" }).click();
  await expect(page).toHaveURL(/\/admin\/inventory\/[0-9a-f-]{36}$/);
  expect(await publicStatus(stockNumber)).toBeNull(); // a draft is not public
  // what was saved comes back
  await expect(
    page.getByRole("list", { name: "Tags on this car" }).getByRole("listitem"),
  ).toHaveCount(2);
  await page.getByRole("tab", { name: "Disclosures" }).click();
  await expect(
    page
      .getByRole("group", { name: "Off lease?" })
      .getByRole("radio", { name: "Yes" }),
  ).toBeChecked();
  await expect(
    page
      .getByRole("group", { name: "Taxi or limo?" })
      .getByRole("radio", { name: "N/A" }),
  ).toBeChecked();
  await page.getByRole("tab", { name: "General" }).click();

  const photo = await sharp({
    create: { width: 2000, height: 1500, channels: 3, background: "#3366aa" },
  })
    .jpeg()
    .toBuffer();
  await page.getByLabel("Choose photos").setInputFiles({
    name: "car.jpg",
    mimeType: "image/jpeg",
    buffer: photo,
  });
  await expect(page.getByText("1 of 30 photos")).toBeVisible();
  await expect(page.getByText("Cover", { exact: true })).toBeVisible();

  await page.getByRole("button", { name: "Publish" }).click();
  await expect(page.getByText("Status updated.")).toBeVisible();
  expect(await publicStatus(stockNumber)).toBe("available");

  // the public site shows it on the next load, with no deploy
  await page.goto("/inventory");
  await expect(page.getByRole("link", { name: title })).toBeVisible();
  const card = page.getByRole("article").filter({ hasText: model });
  await expect(
    card.getByRole("list", { name: "Tags" }).getByRole("listitem"),
  ).toHaveText(["Certified", "Winter tires"]);
  // the car page shows the tags, the yes answer and the video
  await page.getByRole("link", { name: title }).first().click();
  await expect(
    page.getByRole("heading", { name: "Disclosures" }),
  ).toBeVisible();
  await expect(page.getByText("Off lease?")).toBeVisible();
  await expect(page.getByText("Soul Red Crystal").first()).toBeAttached();
  await expect(page.getByText("Taxi or limo?")).toHaveCount(0);
  await expect(
    page.getByRole("link", { name: "Watch the video" }),
  ).toHaveAttribute("href", "https://example.test/video");
  await expect(page.getByRole("list", { name: "Tags" }).first()).toContainText(
    "Certified",
  );

  await page.goto("/admin/inventory");
  const row = page.getByRole("row").filter({ hasText: model });
  await row.getByRole("button", { name: "Mark as sold" }).click(); // one tap
  await expect(row.getByRole("button", { name: "Undo sold" })).toBeVisible();
  await expect(row.getByText("Sold", { exact: true })).toBeVisible();
  expect(await publicStatus(stockNumber)).toBe("sold");

  await page.goto("/inventory");
  await expect(page.getByText("6 cars")).toHaveCount(1);
  await expect(page.getByRole("link", { name: title })).toHaveCount(0);
  await page.goto("/sold");
  await expect(page.getByRole("link", { name: title })).toBeVisible();

  await page.goto("/admin/inventory");
  await row.getByRole("link", { name: new RegExp(model) }).click();
  await page.getByRole("button", { name: "Delete car" }).click();
  await page.getByRole("button", { name: "Delete for good" }).click();
  await expect(page).toHaveURL(/\/admin\/inventory$/);
  // the page just left stays in the DOM, hidden, so only count what is visible
  await expect(page.getByText(model).filter({ visible: true })).toHaveCount(0);
  expect(await publicStatus(stockNumber)).toBeNull();
});

test("staff edit a car, change the cover photo and duplicate it", async ({
  page,
}) => {
  await page.goto("/admin/login");
  await page.getByLabel("Email").fill("owner@dealer1.test");
  await page.getByLabel("Password").fill(process.env.SEED_PASSWORD ?? "");
  await page.getByRole("button", { name: "Sign in" }).click();
  await expect(page).toHaveURL(/\/admin\/inventory$/);

  await page.getByRole("link", { name: /2017 Mazda CX-5/ }).click(); // a seed car
  await expect(page).toHaveURL(/\/admin\/inventory\/[0-9a-f-]{36}$/);

  const note = `Edited ${Date.now()}`;
  await page.getByLabel("Engine").fill(note);
  await expect(page.getByText("Unsaved changes")).toBeVisible();
  await page.getByRole("button", { name: "Save changes" }).click();
  await expect(page.getByText("Saved.")).toBeVisible();
  await page.reload();
  await expect(page.getByLabel("Engine")).toHaveValue(note);

  const tiles = page.getByRole("listitem").filter({ has: page.locator("img") });
  const second = await tiles.nth(1).locator("img").getAttribute("alt");
  // wait for the save to finish; a reload in the same instant would cancel it
  await Promise.all([
    page.waitForResponse(
      (response) => response.request().method() === "POST" && response.ok(),
    ),
    tiles.nth(1).getByRole("button", { name: "Make cover" }).click(),
  ]);
  await expect(tiles.nth(0).locator("img")).toHaveAttribute("alt", second!);
  await page.reload();
  await expect(tiles.nth(0).locator("img")).toHaveAttribute("alt", second!);
  await expect(tiles.nth(0).getByText("Cover", { exact: true })).toBeVisible();

  const original = page.url();
  await page.getByRole("button", { name: "Duplicate" }).click();
  await expect(page).not.toHaveURL(original);
  await expect(page).toHaveURL(/\/admin\/inventory\/[0-9a-f-]{36}$/);
  await expect(page.getByLabel("Stock number")).toHaveValue(/-COPY/);
  await expect(page.getByText("Draft", { exact: true })).toBeVisible();
  await expect(page.getByText("0 of 30 photos")).toBeVisible();

  await page.getByRole("button", { name: "Delete car" }).click();
  await page.getByRole("button", { name: "Delete for good" }).click();
  await expect(page).toHaveURL(/\/admin\/inventory$/);
});

test("a stock number that is already used gets a clear message", async ({
  page,
}) => {
  await page.goto("/admin/login");
  await page.getByLabel("Email").fill("owner@dealer1.test");
  await page.getByLabel("Password").fill(process.env.SEED_PASSWORD ?? "");
  await page.getByRole("button", { name: "Sign in" }).click();
  await expect(page).toHaveURL(/\/admin\/inventory$/);

  await page.goto("/admin/inventory/new");
  await page.getByLabel("Stock number").fill("N1001"); // a seed car
  await page.getByLabel("Year", { exact: true }).fill("2020");
  await page.getByLabel("Make", { exact: true }).fill("Honda");
  await page.getByLabel("Model", { exact: true }).fill("Civic");
  await page.getByRole("button", { name: "Save as draft" }).click();
  await expect(
    page.getByText("Another car already uses this stock number."),
  ).toBeVisible();

  await page.getByLabel("Make", { exact: true }).fill("");
  await page.getByRole("button", { name: "Save as draft" }).click();
  await expect(page.getByText("Enter the make.")).toBeVisible();
});

test("staff scan the VIN with the camera and it is filled in", async ({
  page,
}) => {
  // a door-frame style VIN barcode: Code 39 with the import "I" in front
  prepareZXingModule({
    overrides: {
      wasmBinary: readFileSync(
        "node_modules/zxing-wasm/dist/full/zxing_full.wasm",
      ).buffer as ArrayBuffer,
    },
  });
  const { image } = await writeBarcode("I1HGCM82633A004352", {
    format: "Code39",
    scale: 3,
  });
  await fakeCamera(page, Buffer.from(await (image as Blob).arrayBuffer()));

  await page.goto("/admin/login");
  await page.getByLabel("Email").fill("owner@dealer1.test");
  await page.getByLabel("Password").fill(process.env.SEED_PASSWORD ?? "");
  await page.getByRole("button", { name: "Sign in" }).click();
  await expect(page).toHaveURL(/\/admin\/inventory$/);
  await page.getByRole("link", { name: "Add car" }).click();

  const scanner = page.getByRole("dialog", { name: "Scan the VIN" });
  // retried: the button only works once the page's scripts have loaded
  await expect(async () => {
    await page.getByRole("button", { name: "Scan VIN" }).click();
    await expect(scanner).toBeVisible({ timeout: 2000 });
  }).toPass();
  // it reads by itself, closes, and fills in the VIN without the "I"
  await expect(scanner).toBeHidden({ timeout: 15000 });
  await expect(page.getByLabel("VIN (17 characters)")).toHaveValue(
    "1HGCM82633A004352",
  );
  // then it decodes straight away
  await expect(page.getByText(/^VIN scanned\./)).toBeVisible({
    timeout: 20000,
  });
});
