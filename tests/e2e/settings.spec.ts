// Needs local Supabase with seed data: pnpm db:reset
import { expect, test, type Page } from "@playwright/test";
import sharp from "sharp";

const DEALER_2 = "http://dealer2.localhost:3100";

async function login(page: Page) {
  await page.goto("/admin/login");
  await page.getByLabel("Email").fill("owner@dealer1.test");
  await page.getByLabel("Password").fill(process.env.SEED_PASSWORD ?? "");
  await page.getByRole("button", { name: "Sign in" }).click();
  await expect(page).toHaveURL(/\/admin\/inventory$/);
}

const brandOf = (page: Page) =>
  page.evaluate(() =>
    getComputedStyle(
      document.querySelector("header")!.parentElement!.parentElement!,
    ).getPropertyValue("--brand"),
  );

// waits until React has taken over the video file input; before that a chosen file is ignored
const uploadReady = (page: Page) =>
  page.waitForFunction(() => {
    const input = document.querySelector(
      'input[aria-label="Choose a video to upload"]',
    );
    return (
      input !== null &&
      Object.keys(input).some((key) => key.startsWith("__reactProps"))
    );
  });

async function save(page: Page) {
  await page.getByRole("button", { name: /^Save/ }).first().click();
  await expect(page.getByText("Saved.").first()).toBeVisible();
}

test("the home page and the info pages show the dealer's content", async ({
  page,
}) => {
  await page.goto("/");
  await expect(
    page.getByRole("heading", { level: 1, name: "Welcome to North Star Auto" }),
  ).toBeVisible();
  for (const name of [
    "Search by body style",
    "Featured cars",
    "About North Star Auto",
    "What our customers say",
    "Visit us",
    "Have a question?",
  ]) {
    await expect(page.getByRole("heading", { name })).toBeVisible();
  }
  await expect(page.getByRole("rowheader", { name: "Monday" })).toBeVisible();
  // the map does not load with the page, only when the visitor scrolls to it
  await expect(page.getByTitle("Map showing North Star Auto")).toHaveCount(0);
  await page.locator("[data-visit-map]").scrollIntoViewIfNeeded();
  await expect(page.getByTitle("Map showing North Star Auto")).toBeVisible();

  await page.goto("/team");
  await expect(page.getByText("Sample Person 1")).toBeVisible();
  await page.goto("/reviews");
  await expect(
    page.getByRole("listitem").filter({ hasText: "stars" }),
  ).toHaveCount(0);
  await expect(page.getByText("Great service and a fair price.")).toBeVisible();
  await page.goto("/contact");
  await expect(page.getByRole("link", { name: /^Call / })).toBeVisible();
  await page.goto("/privacy");
  await expect(page.getByText(/TEMPLATE/)).toBeVisible();
  await page.goto("/about");
  await expect(
    page.getByRole("heading", { level: 1, name: "About North Star Auto" }),
  ).toBeVisible();

  // the second dealer switched its team page off and uses the dark style
  await page.goto(`${DEALER_2}/team`);
  await expect(page.getByText("We could not find that page")).toBeVisible();
  await page.goto(`${DEALER_2}/`);
  await expect(page.locator(".style-dark").first()).toBeVisible();
  await expect(page.getByRole("link", { name: "Our team" })).toHaveCount(0);
});

test("colour, logo and a feature switch change the site with no deploy", async ({
  page,
}) => {
  await login(page);

  await page.goto("/admin/settings?tab=branding");
  await page.getByLabel("Primary colour", { exact: true }).fill("#0f766e");
  await save(page);
  await page.goto("/");
  expect(await brandOf(page)).toBe("#0f766e");

  await page.goto("/admin/settings?tab=branding");
  const logo = await sharp({
    create: { width: 320, height: 80, channels: 4, background: "#0f766e" },
  })
    .png()
    .toBuffer();
  await page
    .getByLabel("Choose logo")
    .setInputFiles({ name: "logo.png", mimeType: "image/png", buffer: logo });
  await expect(page.getByAltText("Current logo")).toBeVisible();
  await page.goto("/");
  await expect(
    page.getByRole("banner").getByAltText("North Star Auto"),
  ).toBeVisible();

  await page.goto("/admin/settings?tab=features");
  await page.getByLabel("Reviews page").uncheck();
  await page.getByLabel("About page").uncheck();
  await save(page);
  await page.goto("/about");
  await expect(page.getByText("We could not find that page")).toBeVisible();
  await page.goto("/reviews");
  await expect(page.getByText("We could not find that page")).toBeVisible();
  await page.goto("/");
  await expect(
    page.getByRole("link", { name: "Reviews", exact: true }),
  ).toHaveCount(0);
  await expect(
    page.getByRole("heading", { name: "What our customers say" }),
  ).toHaveCount(0);

  // put everything back
  await page.goto("/admin/settings?tab=features");
  await page.getByLabel("Reviews page").check();
  await page.getByLabel("About page").check();
  await save(page);
  await page.goto("/admin/settings?tab=branding");
  await page.getByLabel("Primary colour", { exact: true }).fill("#D9480F");
  await save(page);
  await page.getByRole("button", { name: "Remove" }).first().click();
  await expect(page.getByAltText("Current logo")).toHaveCount(0);
  await page.goto("/");
  expect(await brandOf(page)).toBe("#D9480F");
});

test("the branding tab warns about a hard-to-read colour", async ({ page }) => {
  await login(page);
  await page.goto("/admin/settings?tab=branding");
  await page.getByLabel("Choose it for me").uncheck();
  await page.getByLabel("Primary colour", { exact: true }).fill("#ffff00");
  await page.getByLabel("Text colour on the primary colour").fill("#ffffff");
  await expect(page.getByText(/hard to read/)).toBeVisible();
});

test("a suggested palette is previewed, saved and shown on the site", async ({
  page,
}) => {
  await login(page);
  await page.goto("/admin/settings?tab=branding");
  const preview = page.getByRole("group", { name: "Preview of your site" });
  await expect(preview).not.toHaveClass(/style-dark/);

  // the preview follows the choice before anything is saved
  await page.getByRole("button", { name: /^Dark showroom/ }).click();
  await expect(preview).toHaveClass(/style-dark/);
  await page.goto("/");
  await expect(page.locator(".style-dark")).toHaveCount(0);

  await page.goto("/admin/settings?tab=branding");
  await page.getByRole("button", { name: /^Dark showroom/ }).click();
  await page.getByLabel("Accent colour", { exact: true }).fill("#22d3ee");
  await page.getByLabel("Car cards").selectOption("shadow");
  await save(page);
  await page.goto("/");
  await expect(page.locator(".style-dark").first()).toBeVisible();
  expect(
    await page.evaluate(() =>
      getComputedStyle(document.querySelector(".style-dark")!).getPropertyValue(
        "--site-accent",
      ),
    ),
  ).toBe("#22d3ee");

  // put the light look and the seed colour back
  await page.goto("/admin/settings?tab=branding");
  await page.getByRole("button", { name: /^Modern/ }).click();
  await page.getByLabel("Primary colour", { exact: true }).fill("#D9480F");
  await save(page);
  await page.goto("/");
  await expect(page.locator(".style-dark")).toHaveCount(0);
});

test("a ready-made theme changes the layout of the site", async ({ page }) => {
  await login(page);
  await page.goto("/admin/settings?tab=branding");
  await page.getByRole("button", { name: /^Marketplace/ }).click();
  await expect(page.getByLabel("Cars per row (wide screens)")).toHaveValue("4");
  await expect(page.getByLabel("Car card layout")).toHaveValue("compact");
  await save(page);

  await page.goto("/");
  await expect(page.locator(".spacing-compact")).toHaveCount(1);
  const card = page.getByRole("article").first();
  await expect(card.getByRole("link", { name: "View details" })).toBeVisible();
  await expect(
    card.getByRole("link", { name: "Book a test drive" }),
  ).toHaveCount(0);

  // every choice can still be changed one by one
  await page.goto("/admin/settings?tab=branding");
  await page.getByLabel("Button shape").selectOption("pill");
  await page.getByLabel("Menu", { exact: true }).selectOption("centered");
  await save(page);
  await page.goto("/inventory");
  await expect(page.locator(".buttons-pill")).toHaveCount(1);

  // put the seed look back
  await page.goto("/admin/settings?tab=branding");
  await page.getByRole("button", { name: /^Modern/ }).click();
  await page.getByLabel("Primary colour", { exact: true }).fill("#D9480F");
  await save(page);
  await page.goto("/");
  await expect(page.locator(".spacing-compact, .buttons-pill")).toHaveCount(0);
  await expect(
    page
      .getByRole("article")
      .first()
      .getByRole("link", { name: "Book a test drive" }),
  ).toBeVisible();
});

test("the see-through menu stays on the home page only, and the colour strength saves", async ({
  page,
}) => {
  await login(page);
  await page.goto("/admin/settings?tab=home");
  await page
    .getByRole("button", { name: "Use the photo: Open highway" })
    .click();
  await expect(page.getByAltText("Current hero image")).toBeVisible();
  await page.goto("/admin/settings?tab=branding");
  await page.getByRole("button", { name: /^Neon/ }).click();
  await page.getByLabel("Automatic strength").uncheck();
  await page.getByLabel(/^Strength of that colour/).fill("40");
  await page.getByLabel("Fully solid search box").uncheck();
  await page.getByLabel(/^Search box over the top photo/).fill("30");
  await page
    .getByLabel("Part of the top photo to keep in view")
    .selectOption("bottom-right");
  await save(page);

  const menuOverlap = () =>
    page.evaluate(
      () => getComputedStyle(document.querySelector("header")!).marginBottom,
    );
  await page.goto("/");
  expect(await menuOverlap()).not.toBe("0px");
  expect(
    await page
      .locator("[data-hero-media] > div[aria-hidden]")
      .first()
      .evaluate((node) => getComputedStyle(node).opacity),
  ).toBe("0.4");
  // the photo keeps its bottom right in view and the search box is see-through
  expect(
    await page
      .locator("[data-hero-media] > img")
      .evaluate((node) => getComputedStyle(node).objectPosition),
  ).toBe("100% 100%");
  const search = page.getByRole("search", { name: "Find a car" });
  expect(
    await search.evaluate((node) => getComputedStyle(node).backgroundColor),
  ).toMatch(/0\.3\)$/);
  expect(
    await search
      .getByRole("combobox")
      .first()
      .evaluate((node) => getComputedStyle(node).backgroundColor),
  ).not.toMatch(/0\.3\)$/);

  // a click to another page must put the normal menu back
  await page.locator(`summary[aria-label="Menu"]`).click();
  await page
    .getByRole("navigation", { name: "Main, phone" })
    .getByRole("link", { name: "Inventory" })
    .click();
  await expect(
    page.getByRole("heading", { level: 1, name: /cars for sale/i }),
  ).toBeVisible();
  expect(await menuOverlap()).toBe("0px");

  // put the seed look back
  await page.goto("/admin/settings?tab=branding");
  await page.getByRole("button", { name: /^Modern/ }).click();
  await page.getByLabel("Primary colour", { exact: true }).fill("#D9480F");
  await save(page);
  await page.goto("/admin/settings?tab=home");
  await page.getByRole("button", { name: "Remove" }).click();
  await expect(page.getByAltText("Current hero image")).toHaveCount(0);
});

test("staff write their own highlights and fade the headline text", async ({
  page,
}) => {
  await login(page);
  await page.goto("/admin/settings?tab=home");
  await page.getByLabel("Write my own highlights").check();
  await page.getByLabel("Title 1").fill("Certified cars");
  await page.getByLabel("Short text 1").fill("Every car is inspected.");
  await page.getByLabel("Icon 1").selectOption("shield");
  await page.getByLabel("Opens 1").selectOption("none");
  await page.getByRole("button", { name: "Remove highlight 4" }).click();
  await page.getByRole("button", { name: "Remove highlight 3" }).click();
  await save(page);

  // the Branding tab must not wipe them
  await page.goto("/admin/settings?tab=branding");
  await page.getByLabel("Fully solid text").uncheck();
  await page.getByLabel(/^Headline text over the top photo/).fill("60");
  await save(page);

  await page.goto("/");
  const row = page.locator("section[data-band]").first();
  await expect(row.getByRole("listitem")).toHaveCount(2);
  await expect(row.getByText("Certified cars")).toBeVisible();
  await expect(row.getByText("Every car is inspected.")).toBeVisible();
  await expect(row.getByRole("link", { name: /Certified cars/ })).toHaveCount(
    0,
  );
  await expect(
    row.getByRole("link", { name: /Financing available/ }),
  ).toBeVisible();
  expect(
    await page
      .getByRole("heading", { level: 1 })
      .evaluate((node) => getComputedStyle(node).opacity),
  ).toBe("0.6");

  // put the automatic list and the solid text back
  await page.goto("/admin/settings?tab=branding");
  await page.getByLabel("Fully solid text").check();
  await save(page);
  await page.goto("/admin/settings?tab=home");
  await expect(page.getByLabel("Title 1")).toHaveValue("Certified cars");
  await page.getByLabel("Write my own highlights").uncheck();
  await save(page);
  await page.goto("/");
  await expect(row.getByRole("listitem")).toHaveCount(4);
  await expect(row.getByText("Certified cars")).toHaveCount(0);
});

test("the top bar shows what the dealer chooses, where they choose", async ({
  page,
}) => {
  await login(page);
  await page.goto("/");
  await expect(page.getByText("100 Example Street, Toronto")).toBeVisible();

  await page.goto("/admin/settings?tab=branding");
  await page.getByLabel("What the top bar shows").selectOption("none");
  await page.getByLabel("Where the top bar text sits").selectOption("center");
  await page.getByLabel("Your own top bar message").fill("Open 7 days a week");
  await save(page);
  await page.goto("/");
  await expect(page.getByText("Open 7 days a week")).toBeVisible();
  await expect(page.getByText("100 Example Street, Toronto")).toHaveCount(0);
  expect(
    await page
      .getByText("Open 7 days a week")
      .evaluate((node) => getComputedStyle(node.parentElement!).justifyContent),
  ).toBe("center");

  // nothing to show: the bar goes away
  await page.goto("/admin/settings?tab=branding");
  await page.getByLabel("Your own top bar message").fill("");
  await save(page);
  await page.goto("/");
  await expect(page.getByText("Open 7 days a week")).toHaveCount(0);

  // put the seed bar back
  await page.goto("/admin/settings?tab=branding");
  await page.getByLabel("What the top bar shows").selectOption("both");
  await page.getByLabel("Where the top bar text sits").selectOption("spread");
  await save(page);
  await page.goto("/");
  await expect(page.getByText("100 Example Street, Toronto")).toBeVisible();
});

test("a ready-made video and photo can be chosen for the top of the home page", async ({
  page,
}) => {
  await login(page);
  await page.goto("/admin/settings?tab=home");
  await page.getByRole("button", { name: "Sports cars in a hall" }).click();
  await save(page);
  await page.goto("/");
  const video = page.locator("section video");
  await expect(video).toHaveAttribute(
    "src",
    "/library/videos/sports-cars-hall.mp4",
  );
  await expect(video).toHaveAttribute(
    "poster",
    "/library/videos/sports-cars-hall.webp",
  );
  // the file itself is served, not a dealer page
  const file = await page.evaluate(async () => {
    const response = await fetch("/library/videos/sports-cars-hall.mp4", {
      method: "HEAD",
    });
    return [response.status, response.headers.get("content-type")];
  });
  expect(file).toEqual([200, "video/mp4"]);

  await page.goto("/admin/settings?tab=home");
  await page.getByRole("button", { name: "None" }).click();
  await save(page);
  await page
    .getByRole("button", { name: "Use the photo: Open highway" })
    .click();
  await expect(page.getByAltText("Current hero image")).toBeVisible();
  await page.goto("/");
  await expect(page.locator("section video")).toHaveCount(0);
  await expect(
    page.locator('section img[fetchpriority="high"]').first(),
  ).toHaveAttribute("src", /dealer-assets\/.*\/hero-\d+\.webp$/);

  // put the plain top section back
  await page.goto("/admin/settings?tab=home");
  await page.getByRole("button", { name: "Remove" }).click();
  await expect(page.getByAltText("Current hero image")).toHaveCount(0);
});

test("staff upload their own background video, use it and delete it", async ({
  page,
}) => {
  await login(page);
  await page.goto("/admin/settings?tab=home");
  await uploadReady(page);
  await expect(page.getByText("0 of 7 uploaded.")).toBeVisible();
  // the link option stays next to the upload
  await expect(
    page.getByRole("button", { name: "My own video link" }),
  ).toBeVisible();

  await page
    .getByLabel("Choose a video to upload")
    .setInputFiles("public/library/videos/red-car-garage.mp4");
  await expect(page.getByText("Uploaded and selected.")).toBeVisible();
  await expect(page.getByText("1 of 7 uploaded.")).toBeVisible();
  await expect(
    page.getByRole("button", { name: "My video 1", exact: true }),
  ).toHaveAttribute("aria-pressed", "true");
  await save(page);

  await page.goto("/");
  await expect(page.locator("section video")).toHaveAttribute(
    "src",
    /dealer-videos\/.*\/hero-\d+\.mp4$/,
  );

  // a file that is not a video is refused with a clear message
  await page.goto("/admin/settings?tab=home");
  // retried: the file input only works once the page's scripts have loaded
  await expect(async () => {
    await page.getByLabel("Choose a video to upload").setInputFiles({
      name: "notes.txt",
      mimeType: "text/plain",
      buffer: Buffer.from("not a video"),
    });
    await expect(page.getByText("Use an MP4 or WebM video file.")).toBeVisible({
      timeout: 2000,
    });
  }).toPass();

  // deleting it takes it off the home page too
  await page.getByRole("button", { name: "Delete my video 1" }).click();
  await expect(page.getByText("0 of 7 uploaded.")).toBeVisible();
  await page.goto("/");
  await expect(page.locator("section video")).toHaveCount(0);
});

test("staff build a slideshow from ready-made and own photos, and it plays", async ({
  page,
}) => {
  await login(page);
  await page.goto("/admin/settings?tab=home");
  // retried: a checkbox only works once the page's scripts have loaded
  await expect(async () => {
    await page.getByLabel("Show a slideshow").check();
    await expect(page.getByText("0 of 6 chosen.")).toBeVisible({
      timeout: 2000,
    });
  }).toPass();

  await page
    .getByRole("button", { name: "Add to the slideshow: Open highway" })
    .click();
  await page
    .getByRole("button", { name: "Add to the slideshow: Row of SUVs" })
    .click();
  const own = await sharp({
    create: { width: 1600, height: 900, channels: 3, background: "#0f766e" },
  })
    .jpeg()
    .toBuffer();
  await page
    .getByLabel("Choose a slideshow photo to upload")
    .setInputFiles({ name: "lot.jpg", mimeType: "image/jpeg", buffer: own });
  await expect(page.getByText("Photo added.")).toBeVisible();
  await expect(page.getByText("3 of 6 chosen.")).toBeVisible();
  await expect(
    page.getByRole("button", {
      name: "Remove from the slideshow: My photo 1",
    }),
  ).toBeVisible();
  await page.getByLabel("Seconds each photo stays").selectOption("4");
  await save(page);

  // the first photo shows at once; a few seconds later the second has taken over
  await page.goto("/");
  const shown = () =>
    page.evaluate(() =>
      [...document.querySelectorAll("[data-hero] img")]
        .filter((image) => getComputedStyle(image).opacity === "1")
        .map((image) => image.getAttribute("src")),
    );
  await expect.poll(shown).toEqual(["/library/photos/open-highway.webp"]);
  await expect
    .poll(shown, { timeout: 12_000 })
    .toEqual(["/library/photos/suv-row.webp"]);

  // deleting the own photo takes it out of the saved slideshow too
  await page.goto("/admin/settings?tab=home");
  await page.getByRole("button", { name: "Delete my photo 1" }).click();
  await expect(page.getByText("Photo deleted.")).toBeVisible();
  await expect(page.getByText("2 of 6 chosen.")).toBeVisible();
  await page.reload();
  await expect(page.getByText("2 of 6 chosen.")).toBeVisible();

  // switch the slideshow off again
  await expect(async () => {
    await page.getByLabel("Show a slideshow").uncheck();
    await expect(page.getByText("of 6 chosen.")).toHaveCount(0, {
      timeout: 2000,
    });
  }).toPass();
  await save(page);
  await page.goto("/");
  await expect(page.locator("[data-hero] img")).toHaveCount(0);
});

test("the headline and the search box go where the dealer puts them", async ({
  page,
}) => {
  await login(page);
  await page.goto("/admin/settings?tab=home");
  await page
    .getByRole("button", { name: "Use the photo: Open highway" })
    .click();
  await expect(page.getByAltText("Current hero image")).toBeVisible();

  // headline on the picture, search under it
  await page.goto("/admin/settings?tab=branding");
  await page.getByLabel("Where the headline sits").selectOption("center");
  await page.getByLabel("Where the search box sits").selectOption("below");
  await save(page);
  await page.setViewportSize({ width: 1280, height: 800 });
  await page.goto("/");
  const boxes = async () => {
    const picture = await page.locator("[data-hero] img").boundingBox();
    const headline = await page
      .getByRole("heading", { level: 1 })
      .boundingBox();
    const search = await page
      .getByRole("search", { name: "Find a car" })
      .boundingBox();
    return { picture: picture!, headline: headline!, search: search! };
  };
  let at = await boxes();
  const bottom = (box: { y: number; height: number }) => box.y + box.height;
  expect(at.headline.y).toBeGreaterThan(at.picture.y);
  expect(bottom(at.headline)).toBeLessThan(bottom(at.picture));
  expect(at.search.y).toBeGreaterThanOrEqual(bottom(at.picture));

  // and the other way round: search on the picture at the top right, headline under it
  await page.goto("/admin/settings?tab=branding");
  await page.getByLabel("Where the headline sits").selectOption("below");
  await page.getByLabel("Where the search box sits").selectOption("top-right");
  await save(page);
  await page.goto("/");
  at = await boxes();
  expect(at.headline.y).toBeGreaterThanOrEqual(bottom(at.picture));
  expect(bottom(at.search)).toBeLessThan(bottom(at.picture));
  expect(at.search.x).toBeGreaterThan(at.picture.width / 3);
  // the search still works from there
  await page.getByRole("button", { name: /^Search [0-9]+ cars?$/ }).click();
  await expect(page).toHaveURL(new RegExp("/inventory"));

  // back to automatic and no hero image
  await page.goto("/admin/settings?tab=branding");
  await page.getByLabel("Where the headline sits").selectOption("auto");
  await page.getByLabel("Where the search box sits").selectOption("auto");
  await save(page);
  await page.goto("/admin/settings?tab=home");
  await page.getByRole("button", { name: "Remove" }).click();
  await expect(page.getByAltText("Current hero image")).toHaveCount(0);
});

test("the preview points out what changed, and the car filters take a new look", async ({
  page,
}) => {
  await login(page);
  await page.goto("/admin/settings?tab=branding");
  const part = (name: string) => page.locator(`[data-part="${name}"]`);

  // changing a setting outlines the part of the preview it affects
  await page.getByLabel("Footer", { exact: true }).selectOption("centered");
  await expect(part("footer")).toHaveClass(/preview-lit/);
  await page.getByLabel("Where the top bar text sits").selectOption("center");
  await expect(part("bar")).toHaveClass(/preview-lit/);
  await expect(part("footer")).not.toHaveClass(/preview-lit/);

  await page.getByLabel("Car filters: look").selectOption("chips");
  await expect(part("filters")).toHaveClass(/preview-lit/);
  await page.getByLabel("Car filters: place").selectOption("top");
  await save(page);

  // the chips still filter the cars
  await page.goto("/inventory");
  await page.getByRole("button", { name: /^Filters/ }).click();
  await page.getByText("SUV", { exact: true }).click();
  await expect(page).toHaveURL(/body=suv/);
  await expect(page.getByLabel(/^SUV/)).toBeChecked();

  // put the seed look back
  await page.goto("/admin/settings?tab=branding");
  await page.getByLabel("Car filters: look").selectOption("list");
  await page.getByLabel("Car filters: place").selectOption("left");
  await page.getByLabel("Footer", { exact: true }).selectOption("columns");
  await page.getByLabel("Where the top bar text sits").selectOption("spread");
  await save(page);
});

test("the dealer's history badge replaces the report button on a car page", async ({
  page,
}) => {
  await login(page);
  // give one car a history report link
  await page.getByRole("link", { name: /2019 Honda Civic/ }).click();
  await expect(page).toHaveURL(new RegExp("/admin/inventory/[0-9a-f-]{36}$"));
  await page
    .getByLabel("History report link")
    .fill("https://reports.example.test/abc");
  await page.getByRole("button", { name: "Save changes" }).click();
  await expect(page.getByText("Saved.")).toBeVisible();

  // with no badge the page shows the plain button
  const report = page.getByRole("link", {
    name: "View the vehicle history report",
  });
  await page.goto("/inventory");
  await page.getByRole("link", { name: "2019 Honda Civic LX" }).click();
  await expect(report).toBeVisible();
  await expect(report.locator("img")).toHaveCount(0);
  const carPage = page.url();

  // upload a badge: it takes the button's place and keeps the link
  await page.goto("/admin/settings?tab=branding");
  const badge = await sharp({
    create: { width: 300, height: 90, channels: 4, background: "#1d4ed8" },
  })
    .png()
    .toBuffer();
  await page
    .getByLabel("Choose vehicle history badge")
    .setInputFiles({ name: "badge.png", mimeType: "image/png", buffer: badge });
  await expect(
    page.getByAltText("Current vehicle history badge"),
  ).toBeVisible();
  await page.goto(carPage);
  await expect(report.locator("img")).toBeVisible();
  await expect(report).toHaveAttribute(
    "href",
    "https://reports.example.test/abc",
  );

  // saving the Branding tab must not lose the badge
  await page.goto("/admin/settings?tab=branding");
  await save(page);
  await page.goto(carPage);
  await expect(report.locator("img")).toBeVisible();

  // remove it: the button is back
  await page.goto("/admin/settings?tab=branding");
  await page
    .getByAltText("Current vehicle history badge")
    .locator("xpath=following-sibling::button[2]")
    .click();
  await expect(page.getByAltText("Current vehicle history badge")).toHaveCount(
    0,
  );
  await page.goto(carPage);
  await expect(report).toBeVisible();
  await expect(report.locator("img")).toHaveCount(0);
});

test("the footer takes the layout, colour, hours and badges the dealer chooses", async ({
  page,
}) => {
  await login(page);
  await page.goto("/admin/settings?tab=branding");
  // retried: the name field only works once the page's scripts have loaded
  await expect(async () => {
    await page.getByLabel("Name of the badge").fill("Regulator");
    await expect(
      page.getByRole("button", { name: "Upload a badge" }),
    ).toBeEnabled({ timeout: 2000 });
  }).toPass();
  const image = await sharp({
    create: { width: 240, height: 120, channels: 4, background: "#f59e0b" },
  })
    .png()
    .toBuffer();
  await page
    .getByLabel("Choose a footer badge to upload")
    .setInputFiles({ name: "b.png", mimeType: "image/png", buffer: image });
  await expect(page.getByText("1 of 6 badges.")).toBeVisible();

  await page.getByLabel("Footer", { exact: true }).selectOption("four");
  await page.getByLabel("Footer colour").selectOption("primary");
  await page.getByLabel("Opening hours in the footer").selectOption("show");
  await page.getByLabel(/^Address strip/).selectOption("show");
  await save(page);

  await page.goto("/privacy");
  const footer = page.getByRole("contentinfo");
  for (const name of ["Explore", "More", "Hours", "Contact"]) {
    await expect(footer.getByRole("heading", { name })).toBeVisible();
  }
  await expect(footer.getByRole("rowheader", { name: "Monday" })).toBeVisible();
  // saving the Branding tab kept the badge
  await expect(footer.getByAltText("Regulator")).toBeVisible();
  await expect(
    page
      .getByText("We are located at 100 Example Street, Toronto, ON, A1A 1A1")
      .filter({ visible: true }),
  ).toHaveCount(1);
  // the footer wears the primary colour
  expect(
    await footer.evaluate((node) => {
      const probe = document.createElement("div");
      probe.style.backgroundColor = "var(--brand)";
      node.append(probe);
      const same =
        getComputedStyle(probe).backgroundColor ===
        getComputedStyle(node).backgroundColor;
      probe.remove();
      return same;
    }),
  ).toBe(true);

  // put the seed footer back
  await page.goto("/admin/settings?tab=branding");
  await page.getByRole("button", { name: "Remove Regulator" }).click();
  await expect(page.getByText("0 of 6 badges.")).toBeVisible();
  await page.getByLabel("Footer", { exact: true }).selectOption("columns");
  await page.getByLabel("Footer colour").selectOption("secondary");
  await page.getByLabel("Opening hours in the footer").selectOption("hide");
  await page.getByLabel(/^Address strip/).selectOption("hide");
  await save(page);
  await page.goto("/privacy");
  await expect(footer.getByAltText("Regulator")).toHaveCount(0);
  await expect(footer.getByRole("heading", { name: "Explore" })).toHaveCount(0);
});

test("the Visit us section shows what the dealer chooses, where they choose", async ({
  page,
}) => {
  await login(page);
  await page.setViewportSize({ width: 1280, height: 800 });
  const content = page.getByLabel("Visit us section: what it shows");
  const place = page.getByLabel("Visit us section: where the map sits");
  const size = page.getByLabel("Visit us section: map width on its own row");
  const visit = page
    .locator("section")
    .filter({ has: page.getByRole("heading", { name: "Visit us" }) });
  const map = page.getByTitle("Map showing North Star Auto");
  const show = async () => {
    await page.goto("/");
    await page
      .getByRole("heading", { name: "Visit us" })
      .scrollIntoViewIfNeeded();
    await expect(map).toBeVisible();
  };

  // the map alone, from edge to edge
  await page.goto("/admin/settings?tab=branding");
  await content.selectOption("map");
  await size.selectOption("full");
  await save(page);
  await show();
  await expect(visit.getByRole("rowheader", { name: "Monday" })).toHaveCount(0);
  await expect(visit.getByText("100 Example Street")).toHaveCount(0);
  expect((await map.boundingBox())!.width).toBe(1280);

  // everything, with the map on the left
  await page.goto("/admin/settings?tab=branding");
  await content.selectOption("all");
  await place.selectOption("left");
  await size.selectOption("normal");
  await save(page);
  await show();
  const hours = visit.getByRole("rowheader", { name: "Monday" });
  await expect(hours).toBeVisible();
  expect((await map.boundingBox())!.x).toBeLessThan(
    (await hours.boundingBox())!.x,
  );

  // the address without the hours, map underneath
  await page.goto("/admin/settings?tab=branding");
  await content.selectOption("mapAddress");
  await place.selectOption("bottom");
  await save(page);
  await show();
  await expect(visit.getByText("100 Example Street")).toBeVisible();
  await expect(hours).toHaveCount(0);
  expect((await map.boundingBox())!.y).toBeGreaterThan(
    (await visit.getByText("100 Example Street").boundingBox())!.y,
  );

  // put the seed section back
  await page.goto("/admin/settings?tab=branding");
  await content.selectOption("all");
  await place.selectOption("right");
  await save(page);
});

test("the settings say when there are unsaved changes", async ({ page }) => {
  await login(page);
  const unsaved = page.getByText("Unsaved changes");

  // a typed field
  await page.goto("/admin/settings?tab=profile");
  await expect(unsaved).toHaveCount(0);
  await expect(async () => {
    await page.getByLabel("City").fill("Hamilton");
    await expect(unsaved).toBeVisible({ timeout: 2000 });
  }).toPass();
  // putting the old value back clears it
  await page.getByLabel("City").fill("Toronto");
  await expect(unsaved).toHaveCount(0);

  // a clicked choice: a ready-made theme changes many values at once
  await page.goto("/admin/settings?tab=branding");
  await expect(unsaved).toHaveCount(0);
  await expect(async () => {
    await page.getByRole("button", { name: /^Cinema/ }).click();
    await expect(unsaved).toBeVisible({ timeout: 2000 });
  }).toPass();
  await save(page);
  await expect(unsaved).toHaveCount(0);

  // changing again hides "Saved." and shows the warning
  await page.getByLabel("Footer", { exact: true }).selectOption("centered");
  await expect(unsaved).toBeVisible();
  await expect(page.getByText("Saved.")).toHaveCount(0);

  // put the seed look back
  await page.getByRole("button", { name: /^Modern/ }).click();
  await page.getByLabel("Primary colour", { exact: true }).fill("#D9480F");
  await save(page);
  await expect(unsaved).toHaveCount(0);
});

test("home sections can be switched off and reordered", async ({ page }) => {
  await login(page);
  await page.goto("/admin/settings?tab=home");
  await page.getByRole("checkbox", { name: "Featured cars" }).uncheck();
  await save(page);
  await page.goto("/");
  await expect(
    page.getByRole("heading", { name: "Featured cars" }),
  ).toHaveCount(0);

  await page.goto("/admin/settings?tab=home");
  await page.getByRole("checkbox", { name: "Featured cars" }).check();
  await save(page);
  await page.goto("/");
  await expect(
    page.getByRole("heading", { name: "Featured cars" }),
  ).toBeVisible();
});

test("staff add, hide and delete a review and edit a page safely", async ({
  page,
}) => {
  await login(page);
  const author = `Tester ${Date.now().toString().slice(-6)}`;

  await page.goto("/admin/content/reviews");
  const add = page.locator("section").filter({ hasText: "Add a review" });
  await add.getByLabel("Reviewer's name").fill(author);
  await add.getByLabel("Stars (1 to 5)").fill("5");
  await add.getByLabel("Review text").fill("Smooth and honest.");
  await add.getByRole("button", { name: "Add review" }).click();
  await expect(
    page.getByRole("button", { name: `Hide ${author}` }),
  ).toBeVisible();

  await page.goto("/reviews");
  await expect(page.getByText(author)).toBeVisible();

  await page.goto("/admin/content/reviews");
  await page.getByRole("button", { name: `Hide ${author}` }).click();
  await expect(
    page.getByRole("button", { name: `Show ${author}` }),
  ).toBeVisible();
  await page.goto("/reviews");
  await expect(page.getByText(author)).toHaveCount(0);

  await page.goto("/admin/content/reviews");
  await page.getByRole("button", { name: `Delete ${author}` }).click();
  await expect(
    page.getByRole("button", { name: `Show ${author}` }),
  ).toHaveCount(0);

  // Markdown renders; raw HTML does not
  await page.goto("/admin/content/pages");
  const about = page.locator("section").filter({ hasText: "About page" });
  const original = await about.getByLabel("Text").inputValue();
  await about
    .getByLabel("Text")
    .fill(
      "## Our promise\n\nFair prices.\n\n<script>window.hacked = 1</script>",
    );
  await about.getByRole("button", { name: "Save About page" }).click();
  await expect(about.getByText("Saved.")).toBeVisible();

  await page.goto("/about");
  await expect(
    page.getByRole("heading", { name: "Our promise" }),
  ).toBeVisible();
  expect(await page.evaluate(() => "hacked" in window)).toBe(false);
  expect(await page.locator("main script").count()).toBe(0);

  await page.goto("/admin/content/pages");
  await about.getByLabel("Text").fill(original);
  await about.getByRole("button", { name: "Save About page" }).click();
  await expect(about.getByText("Saved.")).toBeVisible();
});

test("profile, hours, lead emails and section order save and show", async ({
  page,
}) => {
  await login(page);

  await page.goto("/admin/settings?tab=profile");
  await page.getByLabel("Phone").fill("416-555-0142");
  await save(page);
  await page.goto("/contact");
  await expect(
    page.getByRole("link", { name: "Call 416-555-0142" }),
  ).toBeVisible();

  await page.goto("/admin/settings?tab=hours");
  const saturday = page.getByRole("group", { name: "Saturday" });
  await saturday.getByLabel("Closes").fill("14:30");
  await save(page);
  await page.goto("/contact");
  await expect(page.getByRole("row", { name: /Saturday/ })).toContainText(
    "2:30 p.m.",
  );
  await expect(page.getByRole("row", { name: /Sunday/ })).toContainText(
    "Closed",
  );

  await page.goto("/admin/settings?tab=leadEmails");
  await page
    .getByLabel("Emails that receive new leads")
    .fill("sales@example.test\nmanager@example.test");
  await save(page);
  await page.reload();
  await expect(page.getByLabel("Emails that receive new leads")).toHaveValue(
    "sales@example.test\nmanager@example.test",
  );
  await page.getByLabel("Emails that receive new leads").fill("not-an-email");
  await page.getByRole("button", { name: /^Save/ }).first().click();
  await expect(page.getByText("One of the emails is not valid.")).toBeVisible();

  await page.goto("/admin/settings?tab=home");
  await page.getByRole("button", { name: "Move Contact strip up" }).click();
  await save(page);
  await page.goto("/");
  // wait for the page to finish arriving before reading its headings
  await expect(
    page.getByRole("heading", { name: "Have a question?" }),
  ).toBeVisible();
  const headings = await page
    .getByRole("heading", { level: 2 })
    .allTextContents();
  expect(headings.indexOf("Have a question?")).toBeLessThan(
    headings.indexOf("Visit us"),
  );
  expect(headings.indexOf("Have a question?")).toBeGreaterThan(-1);

  // put the phone and the order back
  await page.goto("/admin/settings?tab=home");
  await page.getByRole("button", { name: "Move Contact strip down" }).click();
  await save(page);
  await page.goto("/admin/settings?tab=profile");
  await page.getByLabel("Phone").fill("416-555-0101");
  await save(page);
});

test("staff can change their password and sign in with the new one", async ({
  page,
}) => {
  const original = process.env.SEED_PASSWORD ?? "";
  const next = `${original}-changed`;
  const signIn = async (password: string) => {
    await page.goto("/admin/login");
    await page.getByLabel("Email").fill("owner@dealer1.test");
    await page.getByLabel("Password").fill(password);
    await page.getByRole("button", { name: "Sign in" }).click();
  };
  const change = async (password: string, confirm = password) => {
    await page.goto("/admin/account");
    await page.getByLabel("New password").fill(password);
    await page.getByLabel("Type it again").fill(confirm);
    await page.getByRole("button", { name: "Change password" }).click();
  };

  await login(page);
  await change(next, "something-else");
  await expect(page.getByText("The two passwords do not match.")).toBeVisible();
  await change(next);
  await expect(page.getByText("Your password was changed.")).toBeVisible();

  await page.getByRole("button", { name: "Log out" }).click();
  await expect(page).toHaveURL(/\/admin\/login$/);
  await signIn(original);
  await expect(page.getByText("Wrong email or password")).toBeVisible();
  await signIn(next);
  await expect(page).toHaveURL(/\/admin\/inventory$/);

  // put the seed password back for the other tests
  await change(original);
  await expect(page.getByText("Your password was changed.")).toBeVisible();
});

test("the address strip sits right above the map, and only once", async ({
  page,
}) => {
  await login(page);
  const strip = async (value: "show" | "hide") => {
    await page.goto("/admin/settings?tab=branding");
    await page.getByLabel(/^Address strip/).selectOption(value);
    await save(page);
  };
  await strip("show");

  await page.goto("/");
  await expect(
    page.getByText(/^We are located at /).filter({ visible: true }),
  ).toHaveCount(1);
  const bar = page.locator('[data-address-bar="map"]');
  await expect(bar).toBeVisible();
  // the strip is the top edge of the map card, inside the Visit us section
  const mapCard = page.locator("[data-visit-map]");
  await expect(mapCard.locator("> :first-child")).toHaveAttribute(
    "data-address-bar",
    "map",
  );
  await expect(
    page
      .locator("section")
      .filter({ has: page.getByRole("heading", { name: "Visit us" }) })
      .locator('[data-address-bar="map"]'),
  ).toHaveCount(1);
  // nothing between the strip and the map
  const gap = await mapCard.evaluate((card) => {
    const [strip, map] = [...card.children];
    return (
      map.getBoundingClientRect().top - strip.getBoundingClientRect().bottom
    );
  });
  expect(Math.abs(gap)).toBeLessThan(1);
  await expect(page.locator('[data-address-bar="footer"]')).toBeHidden();

  // a page without a map keeps the strip on top of the footer
  await page.goto("/inventory");
  await expect(page.locator('[data-address-bar="footer"]')).toBeVisible();

  await strip("hide");
  await page.goto("/");
  await expect(page.getByText(/^We are located at /)).toHaveCount(0);
});

// the background colour of each shown home section below the top one
const sectionColours = (page: Page) =>
  page.evaluate(() =>
    [...document.querySelectorAll("main > [data-section-bg]")].map(
      (node) => getComputedStyle(node).backgroundColor,
    ),
  );

test("home sections take one colour, two in turns, or their own", async ({
  page,
}) => {
  await login(page);
  await page.goto("/admin/settings?tab=branding");
  await page.getByLabel("Section backgrounds").selectOption("alternate");
  await page
    .getByRole("textbox", { name: "First section colour", exact: true })
    .fill("#000000");
  await page
    .getByRole("textbox", { name: "Second section colour", exact: true })
    .fill("#808080");
  await save(page);

  await page.goto("/");
  const colours = await sectionColours(page);
  expect(colours.length).toBeGreaterThan(3);
  expect(colours.slice(0, 4)).toEqual([
    "rgb(0, 0, 0)",
    "rgb(128, 128, 128)",
    "rgb(0, 0, 0)",
    "rgb(128, 128, 128)",
  ]);
  // the text on the black section is light, so it can be read
  const textOnBlack = await page.evaluate(
    () =>
      getComputedStyle(document.querySelector("main > [data-section-bg]")!)
        .color,
  );
  expect(textOnBlack).toBe("rgb(255, 255, 255)");

  // one section with its own colour
  await page.goto("/admin/settings?tab=home");
  await expect(async () => {
    await page
      .getByRole("group", { name: "Home page sections" })
      .locator("div")
      .filter({ hasText: /^Featured cars/ })
      .getByLabel("Own background colour")
      .check({ timeout: 3000 });
    await expect(
      page.getByLabel(/^Background colour of Featured cars/),
    ).toBeVisible({ timeout: 3000 });
  }).toPass();
  await page.getByLabel(/^Background colour of Featured cars/).fill("#123456");
  await save(page);
  await page.goto("/");
  const featured = page
    .locator("main > [data-section-bg]")
    .filter({ has: page.getByRole("heading", { name: "Featured cars" }) });
  await expect(featured).toHaveCSS("background-color", "rgb(18, 52, 86)");

  // back to the theme's own look
  await page.goto("/admin/settings?tab=home");
  await expect(async () => {
    await page
      .getByLabel(/^Background colour of Featured cars/)
      .locator("..")
      .getByLabel("Own background colour")
      .uncheck({ timeout: 3000 });
    await expect(
      page.getByLabel(/^Background colour of Featured cars/),
    ).toHaveCount(0, { timeout: 3000 });
  }).toPass();
  await save(page);
  await page.goto("/admin/settings?tab=branding");
  await page.getByLabel("Section backgrounds").selectOption("theme");
  await save(page);
  await page.goto("/");
  expect(await sectionColours(page)).toEqual([]);
});

test("motion: subtle and lively move the site, never the admin, never with reduced motion", async ({
  page,
  browser,
}) => {
  await login(page);
  await page.goto("/admin/settings?tab=branding");
  await page.getByLabel("Motion").selectOption("lively");
  await save(page);
  // the preview in the admin does not move
  await expect(page.locator(".motion-lively")).toHaveCount(0);

  await page.goto("/");
  const site = page.locator(".motion-lively");
  await expect(site).toHaveCount(1);
  await expect(site).toHaveClass(/reveal-ready/);
  // a section further down waits, then fades in when it is scrolled to
  const about = page
    .locator("main > section")
    .filter({ has: page.getByRole("heading", { name: /^About/ }) });
  await expect(about).toHaveAttribute("data-reveal", "");
  await expect(about).not.toHaveAttribute("data-shown");
  await expect(about).toHaveCSS("opacity", "0");
  await about.scrollIntoViewIfNeeded();
  await expect(about).toHaveAttribute("data-shown", "");
  await expect(about).toHaveCSS("opacity", "1");
  // the slow zoom on the top photo, and the moving featured strip
  // the seed dealer may have no top photo; then there is nothing to zoom
  const heroMedia = page.locator("[data-hero-media] :is(img, video)").first();
  if ((await heroMedia.count()) > 0) {
    await expect(heroMedia).toHaveCSS("animation-name", "hero-zoom");
  }
  const track = page.locator("[data-marquee-track]");
  await expect(track).toHaveCSS("animation-name", "marquee");
  await page.locator("[data-marquee]").hover();
  await expect(track).toHaveCSS("animation-play-state", "paused");
  // the second copy is for the loop only: hidden from screen readers and the keyboard
  const copies = page.locator("[data-marquee-copy]");
  expect(await copies.count()).toBeGreaterThan(0);
  await expect(copies.first()).toHaveAttribute("aria-hidden", "true");

  // a visitor who asked for reduced motion sees a still site
  const still = await browser.newContext({ reducedMotion: "reduce" });
  const visitor = await still.newPage();
  await visitor.goto("/");
  const stillMedia = visitor
    .locator("[data-hero-media] :is(img, video)")
    .first();
  if ((await stillMedia.count()) > 0) {
    await expect(stillMedia).toHaveCSS("animation-name", "none");
  }
  await expect(visitor.locator("[data-marquee-track]")).toHaveCSS(
    "animation-name",
    "none",
  );
  await expect(visitor.locator("[data-marquee-copy]").first()).toBeHidden();
  const hidden = await visitor.evaluate(() =>
    [...document.querySelectorAll("main > *")].filter(
      (node) => getComputedStyle(node).opacity !== "1",
    ),
  );
  expect(hidden).toHaveLength(0);
  await still.close();

  // the admin pages never move
  await page.goto("/admin/inventory");
  await expect(page.locator(".reveal-ready, [data-reveal]")).toHaveCount(0);

  // subtle: no zoom, no moving strip
  await page.goto("/admin/settings?tab=branding");
  await page.getByLabel("Motion").selectOption("subtle");
  await save(page);
  await page.goto("/");
  await expect(page.locator(".motion-subtle")).toHaveCount(1);
  await expect(page.locator("[data-marquee]")).toHaveCount(0);
  if ((await heroMedia.count()) > 0) {
    await expect(heroMedia).toHaveCSS("animation-name", "none");
  }

  await page.goto("/admin/settings?tab=branding");
  await page.getByLabel("Motion").selectOption("off");
  await save(page);
  await page.goto("/");
  await expect(page.locator("[data-reveal]")).toHaveCount(0);
});

test("social links show as icons with their names for screen readers", async ({
  page,
}) => {
  await login(page);
  const setInstagram = async (value: string) => {
    await page.goto("/admin/settings?tab=profile");
    await page.getByLabel("Instagram", { exact: true }).fill(value);
    await save(page);
  };
  await setInstagram("https://www.instagram.com/example");
  await page.goto("/");
  const footer = page.getByRole("contentinfo");
  const links = footer.locator('a[target="_blank"][aria-label]');
  const count = await links.count();
  expect(count).toBeGreaterThan(0);
  for (let at = 0; at < count; at++) {
    const link = links.nth(at);
    await expect(link.locator("svg")).toHaveCount(1);
    expect((await link.innerText()).trim()).toBe("");
    expect(await link.getAttribute("aria-label")).toMatch(
      /^(Instagram|Facebook|TikTok|YouTube|X|Google)$/,
    );
  }
  await setInstagram("");
});

test("Google reviews show with their authors once a Place ID is saved", async ({
  page,
}) => {
  await login(page);
  const setPlace = async (value: string) => {
    await page.goto("/admin/settings?tab=profile");
    await page.getByLabel(/^Google Place ID/).fill(value);
    await save(page);
  };
  await setPlace("ChIJtestplace1234");

  const block = page.locator("[data-google-reviews]");
  // a failed call to Google is not kept, so the next visit tries again
  await expect(async () => {
    await page.goto("/");
    await expect(block).toBeVisible({ timeout: 2000 });
  }).toPass({ timeout: 45_000 });
  await expect(block).toContainText("4.8");
  await expect(block).toContainText("42 reviews on Google Maps");
  await expect(
    block.getByText("Google Maps", { exact: true }).first(),
  ).toHaveAttribute("translate", "no");
  await expect(
    block.getByRole("link", { name: "Test Reviewer A" }),
  ).toHaveAttribute("href", "https://www.google.com/maps/contrib/test-a");
  await expect(
    block.getByText("Friendly team and a fair price."),
  ).toBeVisible();
  await expect(
    block.getByRole("link", { name: "View on Google Maps" }),
  ).toHaveCount(3);
  await expect(
    block.getByRole("img", { name: "4 out of 5 stars" }),
  ).toHaveCount(1);

  // the reviews page shows Google's, then the dealer's own
  await page.goto("/reviews");
  await expect(page.locator("[data-google-reviews]")).toBeVisible();
  await expect(page.getByText("Sample Reviewer 1")).toBeVisible();

  // with no Place ID, the dealer's own reviews again
  await setPlace("");
  await page.goto("/");
  await expect(page.locator("[data-google-reviews]")).toHaveCount(0);
  await expect(
    page.getByRole("heading", { name: "What our customers say" }),
  ).toBeVisible();
});
