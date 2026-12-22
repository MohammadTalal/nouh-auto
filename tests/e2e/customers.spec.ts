// Needs local Supabase with seed data: pnpm db:reset
import { readFileSync } from "node:fs";
import { expect, test, type Page } from "@playwright/test";
import { prepareZXingModule, writeBarcode } from "zxing-wasm/full";

const seedPassword = process.env.SEED_PASSWORD ?? "";
const PHOTO_INPUT = "Saved photo of the back of the driver's licence";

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

// A barcode as a real phone photo holds it: a large JPEG, the card tilted and
// small in the frame, dull, with glare and noise. Made in the browser's canvas.
async function phonePhoto(page: Page, text: string) {
  const barcode = await barcodePicture(text, "PDF417");
  const base64 = await page.evaluate(async (png) => {
    const bytes = Uint8Array.from(atob(png), (c) => c.charCodeAt(0));
    const code = await createImageBitmap(new Blob([bytes]));
    const canvas = document.createElement("canvas");
    canvas.width = 4032;
    canvas.height = 3024;
    const context = canvas.getContext("2d");
    if (!context) throw new Error("no canvas");
    // a beige table, lighter on one side
    const table = context.createLinearGradient(0, 0, 4032, 3024);
    table.addColorStop(0, "rgb(150,135,110)");
    table.addColorStop(1, "rgb(205,195,170)");
    context.fillStyle = table;
    context.fillRect(0, 0, 4032, 3024);
    // the card, tilted, with a dull barcode on its lower half
    context.translate(2016, 1600);
    context.rotate((6 * Math.PI) / 180);
    context.fillStyle = "rgb(225,222,215)";
    context.fillRect(-1300, -820, 2600, 1640);
    context.globalAlpha = 0.6;
    const width = 2200;
    const height = (code.height / code.width) * width;
    context.drawImage(code, -width / 2, -40, width, height);
    context.setTransform(1, 0, 0, 1, 0, 0);
    // glare from a ceiling light
    context.globalAlpha = 1;
    const glare = context.createRadialGradient(1300, 1900, 0, 1300, 1900, 500);
    glare.addColorStop(0, "rgba(255,255,255,0.45)");
    glare.addColorStop(1, "rgba(255,255,255,0)");
    context.fillStyle = glare;
    context.fillRect(0, 0, 4032, 3024);
    // sensor noise
    const pixels = context.getImageData(0, 0, 4032, 3024);
    let seed = 7;
    for (let i = 0; i < pixels.data.length; i += 4) {
      seed = (seed * 1103515245 + 12345) & 0x7fffffff;
      const noise = (seed % 31) - 15;
      pixels.data[i] += noise;
      pixels.data[i + 1] += noise;
      pixels.data[i + 2] += noise;
    }
    context.putImageData(pixels, 0, 0);
    const jpeg: Blob = await new Promise((done, fail) =>
      canvas.toBlob((blob) => (blob ? done(blob) : fail()), "image/jpeg", 0.85),
    );
    const out = new Uint8Array(await jpeg.arrayBuffer());
    let binary = "";
    for (let i = 0; i < out.length; i += 0x8000) {
      binary += String.fromCharCode(...out.subarray(i, i + 0x8000));
    }
    return btoa(binary);
  }, barcode.buffer.toString("base64"));
  return {
    name: "licence.jpg",
    mimeType: "image/jpeg",
    buffer: Buffer.from(base64, "base64"),
  };
}

// A stand-in for the phone's back camera: a live video of the barcode on a
// card held a little crooked, drawn on a canvas.
async function fakeCamera(page: Page, text: string) {
  const barcode = await barcodePicture(text, "PDF417");
  await page.addInitScript((png: string) => {
    const code = new Image();
    code.src = `data:image/png;base64,${png}`;
    const devices = navigator.mediaDevices ?? {};
    if (!navigator.mediaDevices) {
      Object.defineProperty(navigator, "mediaDevices", { value: devices });
    }
    devices.getUserMedia = async () => {
      await code.decode();
      const canvas = document.createElement("canvas");
      canvas.width = 1280;
      canvas.height = 720;
      const context = canvas.getContext("2d");
      const draw = () => {
        if (!context) return;
        context.setTransform(1, 0, 0, 1, 0, 0);
        context.fillStyle = "rgb(120,110,95)";
        context.fillRect(0, 0, 1280, 720);
        context.translate(640, 360);
        context.rotate((5 * Math.PI) / 180);
        context.fillStyle = "rgb(230,228,220)";
        context.fillRect(-560, -320, 1120, 640);
        const width = 1000;
        context.drawImage(
          code,
          -width / 2,
          -40,
          width,
          (code.height / code.width) * width,
        );
      };
      draw();
      window.setInterval(draw, 50);
      return canvas.captureStream(20);
    };
  }, barcode.buffer.toString("base64"));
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

  await fakeCamera(page, licence);
  await login(page);
  await page.goto("/admin/customers");
  await page.getByRole("link", { name: "Add a customer" }).click();
  await expect(page).toHaveURL(/\/admin\/customers\/new$/);

  // a picture without a licence barcode says so, with tips
  await choosePhoto(
    page,
    await barcodePicture("not a licence", "QRCode"),
    "We could not find the barcode on this photo. Lay the card flat, avoid glare, and fill the photo with the back of the card.",
  );
  // a file the browser cannot open says so
  await choosePhoto(
    page,
    {
      name: "licence.heic",
      mimeType: "image/heic",
      buffer: Buffer.from("not a picture"),
    },
    "This photo type cannot be opened here. Please take the photo again, or choose a JPEG or PNG.",
  );
  // a barcode without the city and postal code fills the rest and names them
  await choosePhoto(
    page,
    await barcodePicture(
      licence.replace("DAITORONTO\n", "").replace("DAKA1A1A1\n", ""),
      "PDF417",
    ),
    "Licence read, but without the city and postal code. Please fill them in and check the rest.",
  );
  await expect(page.getByLabel("First name")).toHaveValue("Jordan");
  await expect(page.getByLabel("City")).toHaveValue("");
  // a hard phone photo, tilted, dull and with glare, is still read
  await page.getByLabel("City").fill("Somewhere");
  await choosePhoto(
    page,
    await phonePhoto(page, licence),
    "Licence read. Please check the details below.",
  );
  await expect(page.getByLabel("City")).toHaveValue("Toronto");

  // the live camera reads the card by itself, fills the form and closes
  await page.getByLabel("City").fill("Somewhere");
  await page.getByRole("button", { name: "Scan again" }).click();
  const scanner = page.getByRole("dialog", {
    name: "Scan the driver's licence",
  });
  await expect(scanner).toBeVisible();
  await expect(scanner).toBeHidden({ timeout: 15000 });
  await expect(
    page.getByText("Licence read. Please check the details below."),
  ).toBeVisible();
  // a saved photo can be chosen too; it does not force the camera
  await expect(
    page.getByRole("button", { name: "Choose a photo" }),
  ).toBeVisible();
  await expect(page.getByLabel(PHOTO_INPUT)).not.toHaveAttribute("capture");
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
