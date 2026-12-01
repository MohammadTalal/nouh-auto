// Needs local Supabase with seed data: pnpm db:reset
import { expect, test, type Page } from "@playwright/test";

async function login(page: Page) {
  await page.goto("/admin/login");
  await page.getByLabel("Email").fill("owner@dealer1.test");
  await page.getByLabel("Password").fill(process.env.SEED_PASSWORD ?? "");
  await page.getByRole("button", { name: "Sign in" }).click();
  await expect(page).toHaveURL(/\/admin\/inventory$/);
}

// The lowest contrast between each element's colour and its own background,
// worked out by the browser itself (colours are drawn to a canvas to read them).
const lowestContrast = (page: Page, selector: string) =>
  page.evaluate((query) => {
    const canvas = document.createElement("canvas");
    canvas.width = canvas.height = 1;
    const context = canvas.getContext("2d", { willReadFrequently: true })!;
    const rgb = (colour: string) => {
      context.clearRect(0, 0, 1, 1);
      context.fillStyle = "#fff";
      context.fillRect(0, 0, 1, 1);
      context.fillStyle = colour;
      context.fillRect(0, 0, 1, 1);
      return [...context.getImageData(0, 0, 1, 1).data.slice(0, 3)];
    };
    const luminance = (colour: number[]) => {
      const [r, g, b] = colour.map((value) => {
        const c = value / 255;
        return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
      });
      return 0.2126 * r + 0.7152 * g + 0.0722 * b;
    };
    // the first ancestor with a background that is not see-through
    const backgroundOf = (node: Element | null): string => {
      for (let at = node; at; at = at.parentElement) {
        const colour = getComputedStyle(at).backgroundColor;
        if (colour && !/rgba?\(0, 0, 0, 0\)|transparent/.test(colour)) {
          return colour;
        }
      }
      return "rgb(255, 255, 255)";
    };
    const nodes = [...document.querySelectorAll(query)];
    const ratios = nodes.map((node) => {
      const a = luminance(rgb(getComputedStyle(node).color));
      const b = luminance(rgb(backgroundOf(node)));
      return (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05);
    });
    return { count: nodes.length, lowest: Math.min(...ratios) };
  }, selector);

// status badges, title icons, card text, active menu item
const CHECKED = [
  'nav[aria-label="Filter by status"] span.rounded-full',
  "h1 > span[aria-hidden]",
  'nav[aria-label="Admin"] a[aria-current="page"]',
];

test("admin colours keep 4.5:1 contrast in light and dark", async ({
  page,
}) => {
  await login(page);
  for (const mode of ["light", "dark"]) {
    if (mode === "dark") {
      await page.getByRole("button", { name: "Dark mode" }).click();
    }
    for (const path of ["/admin/inventory", "/admin/analytics"]) {
      await page.goto(path);
      const selectors =
        path === "/admin/analytics"
          ? [
              ...CHECKED.slice(1),
              'section[aria-label="Numbers for this period"] p',
            ]
          : CHECKED;
      for (const selector of selectors) {
        const { count, lowest } = await lowestContrast(page, selector);
        expect(count, `${mode} ${path} ${selector}`).toBeGreaterThan(0);
        expect(lowest, `${mode} ${path} ${selector}`).toBeGreaterThanOrEqual(
          4.5,
        );
      }
    }
  }
  await page.getByRole("button", { name: "Dark mode" }).click();
});
