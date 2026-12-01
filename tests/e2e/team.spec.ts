// Needs local Supabase with seed data: pnpm db:reset
import { expect, test, type Browser, type Page } from "@playwright/test";

const seedPassword = process.env.SEED_PASSWORD ?? "";

async function login(page: Page) {
  await page.goto("/admin/login");
  await page.getByLabel("Email").fill("owner@dealer1.test");
  await page.getByLabel("Password").fill(seedPassword);
  await page.getByRole("button", { name: "Sign in" }).click();
  await expect(page).toHaveURL(/\/admin\/inventory$/);
}

// sends an invitation and returns the link the inviter is shown
async function invite(page: Page, email: string): Promise<string> {
  await page.goto("/admin/team");
  // retried: the form only works once the page's scripts have loaded
  await expect(async () => {
    await page.getByLabel("Their email").fill(email);
    await page.getByRole("button", { name: "Send invitation" }).click();
    await expect(page.getByLabel("Invitation link")).toBeVisible({
      timeout: 4000,
    });
  }).toPass();
  // no email service in the tests: the screen says so and offers the link
  await expect(
    page.getByText(
      `Invitation made for ${email}, but the email could not be sent.`,
    ),
  ).toBeVisible();
  return page.getByLabel("Invitation link").inputValue();
}

// a second person, in a browser that is not signed in
async function visitor(browser: Browser) {
  const context = await browser.newContext();
  return { context, page: await context.newPage() };
}

test("an invited person sets a password, joins the team and can be removed", async ({
  page,
  browser,
}) => {
  await login(page);
  const email = `new-${Date.now()}@example.test`;
  const link = await invite(page, email);
  expect(link).toMatch(
    /^http:\/\/dealer1\.localhost:3100\/admin\/invite\/[A-Za-z0-9_-]{43}$/,
  );
  await page.reload();
  await expect(
    page.getByRole("button", { name: `Withdraw the invitation for ${email}` }),
  ).toBeVisible();

  const guest = await visitor(browser);
  await guest.page.goto(link);
  await expect(
    guest.page.getByText("Join North Star Auto", { exact: true }),
  ).toBeVisible();
  await expect(guest.page.getByLabel("Your email")).toHaveValue(email);

  // the two passwords must match
  await guest.page.getByLabel("Choose a password").fill("a-new-password-1");
  await guest.page.getByLabel("Type it again").fill("something-else");
  await guest.page.getByRole("button", { name: "Create my account" }).click();
  await expect(
    guest.page.getByText("The two passwords do not match."),
  ).toBeVisible();

  await guest.page.getByLabel("Choose a password").fill("a-new-password-1");
  await guest.page.getByLabel("Type it again").fill("a-new-password-1");
  await guest.page.getByRole("button", { name: "Create my account" }).click();
  await expect(guest.page).toHaveURL(/\/admin\/inventory$/);

  // they are in, as staff, and the invitation is used up
  await guest.page.goto("/admin/team");
  const row = guest.page.getByRole("listitem").filter({ hasText: email });
  await expect(row).toContainText("Staff");
  await expect(row).toContainText("you");
  await expect(
    guest.page.getByRole("button", { name: /^Withdraw the invitation/ }),
  ).toHaveCount(0);
  // they cannot remove the owner or themselves
  await expect(
    guest.page.getByRole("button", { name: /^Remove / }),
  ).toHaveCount(0);

  const again = await visitor(browser);
  await again.page.goto(link);
  await expect(
    again.page.getByText("This invitation does not work"),
  ).toBeVisible();
  await again.context.close();

  // the owner removes them: their next page sends them to sign in
  await page.goto("/admin/team");
  await page.getByRole("button", { name: `Remove ${email}` }).click();
  await expect(page.getByText(email)).toHaveCount(0);
  await guest.page.goto("/admin/inventory");
  await expect(guest.page).toHaveURL(/\/admin\/login$/);
  await guest.context.close();
});

test("an invitation never changes the password of an account that exists", async ({
  page,
  browser,
}) => {
  await login(page);
  // this email already has an account, at the other dealer
  const email = "owner@dealer2.test";
  const link = await invite(page, email);

  const guest = await visitor(browser);
  await guest.page.goto(link);
  await guest.page.getByLabel("Choose a password").fill("try-to-take-over-1");
  await guest.page.getByLabel("Type it again").fill("try-to-take-over-1");
  await guest.page.getByRole("button", { name: "Create my account" }).click();
  await expect(
    guest.page.getByText(/This email already has an account/),
  ).toBeVisible();

  // the old password still signs in at their own dealer
  const theirs = await visitor(browser);
  await theirs.page.goto("http://dealer2.localhost:3100/admin/login");
  await theirs.page.getByLabel("Email").fill(email);
  await theirs.page.getByLabel("Password").fill(seedPassword);
  await theirs.page.getByRole("button", { name: "Sign in" }).click();
  await expect(theirs.page).toHaveURL(/\/admin\/inventory$/);
  await theirs.context.close();

  // with their own password they do join
  await guest.page.getByLabel("Choose a password").fill(seedPassword);
  await guest.page.getByLabel("Type it again").fill(seedPassword);
  await guest.page.getByRole("button", { name: "Create my account" }).click();
  await expect(guest.page).toHaveURL(/\/admin\/inventory$/);
  await guest.context.close();

  // tidy up, so the other tests see the seed team
  await page.goto("/admin/team");
  await page.getByRole("button", { name: `Remove ${email}` }).click();
  await expect(page.getByText(email)).toHaveCount(0);
});

test("invitations can be withdrawn, and bad links and strangers get nowhere", async ({
  page,
  browser,
}) => {
  await login(page);
  const email = `gone-${Date.now()}@example.test`;
  const link = await invite(page, email);

  // inviting someone who is already on the team is refused
  await page.getByLabel("Their email").fill("owner@dealer1.test");
  await page.getByRole("button", { name: "Send invitation" }).click();
  await expect(
    page.getByText("That person is already on your team."),
  ).toBeVisible();

  await page.reload();
  await page
    .getByRole("button", { name: `Withdraw the invitation for ${email}` })
    .click();
  await expect(page.getByText(email)).toHaveCount(0);

  const guest = await visitor(browser);
  for (const address of [
    link, // withdrawn
    "/admin/invite/not-a-real-link",
    // another dealer's site does not accept this dealer's links
    link.replace("dealer1.localhost", "dealer2.localhost"),
  ]) {
    await guest.page.goto(address);
    await expect(
      guest.page.getByText("This invitation does not work"),
    ).toBeVisible();
  }
  // the team page itself needs a signed-in member
  await guest.page.goto("/admin/team");
  await expect(guest.page).toHaveURL(/\/admin\/login$/);
  await guest.context.close();
});
