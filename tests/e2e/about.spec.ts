// Needs local Supabase with seed data: pnpm db:reset
import { expect, test, type Page } from "@playwright/test";
import sharp from "sharp";

async function login(page: Page) {
  await page.goto("/admin/login");
  await page.getByLabel("Email").fill("owner@dealer1.test");
  await page.getByLabel("Password").fill(process.env.SEED_PASSWORD ?? "");
  await page.getByRole("button", { name: "Sign in" }).click();
  await expect(page).toHaveURL(/\/admin\/inventory$/);
}

async function save(page: Page) {
  await page.getByRole("button", { name: /^Save/ }).first().click();
  await expect(page.getByText("Saved.").first()).toBeVisible();
}

test("the About section takes its title, button and picture from Settings", async ({
  page,
}) => {
  test.setTimeout(150_000);
  await login(page);
  await page.goto("/admin/settings?tab=home");

  // a plain white picture: white text on it needs a dark overlay
  const white = await sharp({
    create: { width: 1200, height: 800, channels: 3, background: "#ffffff" },
  })
    .jpeg()
    .toBuffer();
  await page.getByLabel("Choose about section picture").setInputFiles({
    name: "about.jpg",
    mimeType: "image/jpeg",
    buffer: white,
  });
  // the first upload of a run can wait on this machine's slow first connection
  await expect(page.getByAltText("Current about section picture")).toBeVisible({
    timeout: 30_000,
  });

  // title with a marked word, picture on the left, a narrow square picture
  await page.getByLabel("Title", { exact: true }).fill("About North **Star**");
  await page.getByLabel("Title alignment").selectOption("center");
  await page.getByLabel("Picture", { exact: true }).selectOption("left");
  await page.getByLabel("Picture width").selectOption("30");
  await page.getByLabel("Corners").selectOption("square");
  await page.getByLabel("Describe the picture").fill("Our lot");
  await page.getByLabel("Button label").fill("Our story");
  await page.getByLabel("Button link").fill("javascript:alert(1)");
  await expect(page.getByText("Use a page like /about")).toBeVisible();
  await page.getByLabel("Button link").fill("/team");

  // the preview follows before saving
  const preview = page.getByRole("group", {
    name: "Preview of the About section",
  });
  await expect(preview.locator("[data-heading-mark]")).toHaveText("Star");
  await expect(preview.locator('[data-about-layout="left"]')).toBeVisible();
  await save(page);

  await page.goto("/");
  const about = page.locator("[data-about]");
  await expect(about).toHaveAttribute("data-about-layout", "left");
  await expect(about.locator("[data-heading-mark]")).toHaveText("Star");
  await expect(about.getByRole("link", { name: "Our story" })).toHaveAttribute(
    "href",
    "/team",
  );
  const picture = about.getByAltText("Our lot");
  await expect(picture).toHaveAttribute("loading", "lazy");
  // on a phone the picture sits above the text
  const heading = about.getByRole("heading", { level: 2 });
  expect((await picture.boundingBox())!.y).toBeLessThan(
    (await heading.boundingBox())!.y,
  );
  await expect(heading).toHaveCSS("text-align", "center");

  // behind the text: a white picture with no darkening is flagged
  await page.goto("/admin/settings?tab=home");
  await page.getByLabel("Picture", { exact: true }).selectOption("background");
  await page.getByLabel(/^Darken the picture/).fill("0");
  await expect(page.getByText(/White text is hard to read/)).toBeVisible();
  await page.getByLabel(/^Darken the picture/).fill("80");
  await expect(page.getByText(/White text is hard to read/)).toHaveCount(0);
  await page.getByLabel("Section height").selectOption("tall");
  await page.getByLabel("Show a button").uncheck();
  await page.getByLabel("Short accent line above the title").uncheck();
  await save(page);

  await page.goto("/");
  await expect(about).toHaveAttribute("data-about-layout", "background");
  await expect(about.locator("[data-about-overlay]")).toHaveCSS(
    "opacity",
    "0.8",
  );
  await expect(about.getByRole("link")).toHaveCount(0);
  await expect(about.locator("[data-about-bar]")).toHaveCount(0);

  // back to the plain section for the other tests
  await page.goto("/admin/settings?tab=home");
  await page.getByLabel("Title", { exact: true }).fill("");
  await page.getByLabel("Title alignment").selectOption("left");
  await page.getByLabel("Picture", { exact: true }).selectOption("none");
  await page.getByLabel("Show a button").check();
  await page.getByLabel("Short accent line above the title").check();
  await save(page);
  await page
    .getByRole("button", { name: "Remove about section picture" })
    .click();
  await expect(page.getByAltText("Current about section picture")).toHaveCount(
    0,
  );
  await page.goto("/");
  await expect(about).toHaveAttribute("data-about-layout", "none");
  await expect(
    about.getByRole("heading", { name: "About North Star Auto" }),
  ).toBeVisible();
});
