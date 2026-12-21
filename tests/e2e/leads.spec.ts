// Needs local Supabase with seed data: pnpm db:reset
import { expect, test, type Page } from "@playwright/test";
import { createClient } from "@supabase/supabase-js";

// test set-up only: the secret key is allowed here (CLAUDE.md rule 6)
const service = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL ?? "",
  process.env.SUPABASE_SECRET_KEY ?? "",
  { auth: { persistSession: false, autoRefreshToken: false } },
);

const CAR_PATH = "/inventory/2019-honda-civic-lx-n1001";

async function leadsNamed(name: string) {
  const { data } = await service.from("leads").select("*").eq("name", name);
  return data ?? [];
}

// website leads carry an ip_hash; seed leads do not, so they are kept
async function clearWebsiteLeads() {
  await service.from("leads").delete().not("ip_hash", "is", null);
}

async function fillPerson(page: Page, name: string) {
  await page.getByLabel("Your name").fill(name);
  await page.getByLabel("Email", { exact: true }).fill("shopper@example.test");
  await page.getByLabel(/I agree that/).check();
}

const uniqueName = (label: string) =>
  `${label} ${Date.now().toString().slice(-7)}`;

function tomorrowInToronto(): string {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: "America/Toronto",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(new Date(Date.now() + 86_400_000));
}

test.beforeEach(clearWebsiteLeads);
test.afterAll(clearWebsiteLeads);

test("the contact form checks its fields and saves a lead", async ({
  page,
}) => {
  const name = uniqueName("Contact");
  await page.goto("/contact");

  await page.getByRole("button", { name: "Send message" }).click();
  await expect(page.getByText("Enter your name.")).toBeVisible();
  await expect(page.getByText("Enter your message.")).toBeVisible();
  await expect(
    page.getByText("Please tick the box so we can contact you."),
  ).toBeVisible();

  await fillPerson(page, name);
  await page
    .getByLabel("Message", { exact: true })
    .fill("Are you open Sunday?");
  await page.getByRole("button", { name: "Send message" }).click();
  await expect(page.getByText("Thank you. We got your request.")).toBeVisible();

  const [lead] = await leadsNamed(name);
  expect(lead).toMatchObject({
    type: "contact",
    status: "new",
    consent: true,
    email: "shopper@example.test",
    message: "Are you open Sunday?",
    vehicle_id: null,
  });
  expect(lead.ip_hash).toMatch(/^[0-9a-f]{64}$/);
  expect(lead.source_url).toContain("/contact");
  // no email key in tests: the lead is kept and the reason is stored
  expect(lead.details.emailError).toBe("Email is not set up");
});

test("the car page question form saves a lead for that car", async ({
  page,
}) => {
  const name = uniqueName("Question");
  await page.goto(CAR_PATH);
  await page.getByRole("link", { name: "Ask a question" }).click();
  await expect(page.getByText("About: 2019 Honda Civic LX")).toBeVisible();

  await fillPerson(page, name);
  await page.getByRole("button", { name: "Send question" }).click();
  await expect(page.getByText("Thank you. We got your request.")).toBeVisible();

  const [lead] = await leadsNamed(name);
  expect(lead.type).toBe("vehicle_inquiry");
  const { data: car } = await service
    .from("vehicles")
    .select("id")
    .eq("slug", "2019-honda-civic-lx-n1001")
    .single();
  expect(lead.vehicle_id).toBe(car!.id);
});

test("the test drive form saves the date, time and car", async ({ page }) => {
  const name = uniqueName("Drive");
  const date = tomorrowInToronto();

  await page.goto("/book-a-test-drive");
  await expect(page.getByLabel("Which car? (optional)")).toContainText(
    "2019 Honda Civic LX",
  );

  await page.goto("/book-a-test-drive?vehicle=2019-honda-civic-lx-n1001");
  await expect(page.getByText("About: 2019 Honda Civic LX")).toBeVisible();
  await fillPerson(page, name);
  await page.getByLabel("Preferred date").fill("2020-01-01");
  await page.getByLabel("Time of day").selectOption("afternoon");
  await page.getByRole("button", { name: "Request test drive" }).click();
  await expect(
    page.getByText("Choose a date from today to 60 days from now."),
  ).toBeVisible();

  await page.getByLabel("Preferred date").fill(date);
  await page.getByRole("button", { name: "Request test drive" }).click();
  await expect(page.getByText("Thank you. We got your request.")).toBeVisible();

  const [lead] = await leadsNamed(name);
  expect(lead.type).toBe("test_drive");
  expect(lead.vehicle_id).not.toBeNull();
  expect(lead.details).toMatchObject({
    preferredDate: date,
    preferredTime: "afternoon",
  });
});

test("the trade-in form saves the car details", async ({ page }) => {
  const name = uniqueName("Trade");
  await page.goto("/trade-in");
  await fillPerson(page, name);
  await page.getByLabel("Year of your car").fill("2016");
  await page.getByLabel("Make").fill("Honda");
  await page.getByLabel("Model").fill("Civic");
  await page.getByLabel("Odometer (km)").fill("120000");
  await page.getByLabel("Condition").selectOption("good");
  await page.getByLabel("Message (optional)").fill("One owner");
  await page.getByRole("button", { name: "Request trade-in value" }).click();
  await expect(page.getByText("Thank you. We got your request.")).toBeVisible();

  const [lead] = await leadsNamed(name);
  expect(lead.type).toBe("trade_in");
  expect(lead.details).toMatchObject({
    year: 2016,
    make: "Honda",
    model: "Civic",
    odometerKm: 120000,
    condition: "good",
    notes: "One owner",
  });
});

test("a filled honeypot looks like success but saves nothing", async ({
  page,
}) => {
  const name = uniqueName("Bot");
  await page.goto("/contact");
  await fillPerson(page, name);
  await page.getByLabel("Message", { exact: true }).fill("Buy my product");
  await page.locator('input[name="company"]').evaluate((input) => {
    (input as HTMLInputElement).value = "Spam Inc";
  });
  await page.getByRole("button", { name: "Send message" }).click();
  await expect(page.getByText("Thank you. We got your request.")).toBeVisible();
  expect(await leadsNamed(name)).toHaveLength(0);
});

test("the sixth lead in ten minutes is refused", async ({ page }) => {
  const name = uniqueName("Limit");
  for (let attempt = 1; attempt <= 6; attempt++) {
    await page.goto("/contact");
    await fillPerson(page, name);
    await page
      .getByLabel("Message", { exact: true })
      .fill(`Message ${attempt}`);
    await page.getByRole("button", { name: "Send message" }).click();
    await expect(
      page.getByText(
        attempt <= 5
          ? "Thank you. We got your request."
          : "Please try again later.",
      ),
    ).toBeVisible();
  }
  expect(await leadsNamed(name)).toHaveLength(5);
});

test("staff see a new lead, its badge, and can answer and delete it", async ({
  page,
}) => {
  const name = uniqueName("Inbox");
  await page.goto("/contact");
  await fillPerson(page, name);
  await page.getByRole("textbox", { name: "Phone" }).fill("416-555-0177");
  await page.getByLabel("Message", { exact: true }).fill("Please call me.");
  await page.getByRole("button", { name: "Send message" }).click();
  await expect(page.getByText("Thank you. We got your request.")).toBeVisible();

  await page.goto("/admin/login");
  await page.getByLabel("Email").fill("owner@dealer1.test");
  await page.getByLabel("Password").fill(process.env.SEED_PASSWORD ?? "");
  await page.getByRole("button", { name: "Sign in" }).click();
  await expect(page).toHaveURL(/\/admin\/inventory$/);
  // two seed leads plus this one
  await expect(page.getByText("New leads: 3")).toBeAttached();

  await page.goto("/admin/leads?type=contact&status=new");
  await page.getByRole("link", { name: new RegExp(name) }).click();
  await expect(page.getByRole("heading", { name })).toBeVisible();
  await expect(page.getByText("Please call me.")).toBeVisible();
  await expect(
    page.getByRole("link", { name: "Call 416-555-0177" }),
  ).toHaveAttribute("href", "tel:4165550177");
  await expect(
    page.getByRole("link", { name: "Email shopper@example.test" }),
  ).toHaveAttribute("href", "mailto:shopper@example.test");

  await page.getByRole("button", { name: "Mark contacted" }).click();
  await expect(
    page
      .getByRole("main")
      .getByText("Contacted", { exact: true })
      .filter({ visible: true }),
  ).toBeVisible();
  await expect(page.getByText("New leads: 2")).toBeAttached();
  await page.getByRole("button", { name: "Close", exact: true }).click();
  await expect(
    page
      .getByRole("main")
      .getByText("Closed", { exact: true })
      .filter({ visible: true }),
  ).toBeVisible();

  page.once("dialog", (dialog) => dialog.accept());
  await page.getByRole("button", { name: "Delete lead" }).click();
  await expect(page).toHaveURL(/\/admin\/leads$/);
  expect(await leadsNamed(name)).toHaveLength(0);
});

test("the calculator matches the SPEC example and shows the estimate note", async ({
  page,
}) => {
  await page.goto("/payment-calculator?price=20000");
  await page.getByLabel("Down payment ($)").fill("1000");
  await page.getByLabel("Trade-in value ($)").fill("5000");
  await page.getByLabel("Owed on your trade-in ($)").fill("2000");
  await page.getByLabel("Interest rate (%)").fill("7.99");
  await page.getByLabel("Term").selectOption("60");

  await expect(page.getByTestId("pay-financed")).toHaveText("$17,950.00");
  await expect(page.getByTestId("pay-monthly")).toHaveText("$363.88");
  await expect(page.getByTestId("pay-bi-weekly")).toHaveText("$167.70");
  await expect(page.getByTestId("pay-weekly")).toHaveText("$83.80");
  await expect(
    page.getByText(
      "Estimate only. Not an offer of credit. Ask us for exact terms.",
    ),
  ).toBeVisible();

  // a car page starts the calculator from the car's price
  await page.goto(CAR_PATH);
  await expect(page.getByLabel("Car price ($)")).toHaveValue("18995");
});

test("staff open the payment calculator from the admin menu", async ({
  page,
}) => {
  await page.goto("/admin/login");
  await page.getByLabel("Email").fill("owner@dealer1.test");
  await page.getByLabel("Password").fill(process.env.SEED_PASSWORD ?? "");
  await page.getByRole("button", { name: "Sign in" }).click();
  await expect(page).toHaveURL(/\/admin\/inventory$/);

  await page.getByRole("button", { name: "Payment calculator" }).click();
  const popup = page.getByRole("dialog", { name: "Payment calculator" });
  // inside the admin frame, so it follows the admin's light or dark
  await expect(
    page.locator("[data-admin-shell]").getByRole("dialog"),
  ).toBeVisible();
  // starts from the dealer's tax, with no price
  await expect(popup.getByLabel("Tax 1 (%)", { exact: true })).toHaveValue(
    "13",
  );
  await expect(popup.getByTestId("staff-pay-financed")).toHaveText("$0.00");

  // the SPEC example, with $1,000 of it as fees and the 13% split in two
  const fill = (label: string, value: string) =>
    popup.getByLabel(label, { exact: true }).fill(value);
  await fill("Vehicle price ($)", "19000");
  await fill("Additional fees ($)", "1000");
  await fill("Trade-in value ($)", "5000");
  await fill("Lien value ($)", "2000");
  await fill("Down payment ($)", "1000");
  await fill("Duration (months)", "60");
  await fill("Tax 1 (%)", "10");
  await fill("Tax 2 (%)", "3");
  await fill("Interest rate (%)", "7.99");
  await expect(popup.getByTestId("staff-pay-financed")).toHaveText(
    "$17,950.00",
  );
  await expect(popup.getByTestId("staff-pay-monthly")).toHaveText("$363.88");

  // a slider moves its box and the payments
  await popup
    .getByRole("slider", { name: "Adjust down payment" })
    .press("ArrowRight");
  await expect(popup.getByLabel("Down payment ($)")).toHaveValue("1100");
  await expect(popup.getByTestId("staff-pay-financed")).toHaveText(
    "$17,850.00",
  );

  await popup.getByRole("button", { name: "Close" }).last().click();
  await expect(popup).toBeHidden();
});

test("Apply for financing follows the dealer's link", async ({ page }) => {
  await page.goto("/inventory");
  const button = page
    .getByRole("link", { name: "Apply for financing" })
    .first();
  await expect(button).toHaveAttribute("href", "/contact");

  await page.goto("/admin/login");
  await page.getByLabel("Email").fill("owner@dealer1.test");
  await page.getByLabel("Password").fill(process.env.SEED_PASSWORD ?? "");
  await page.getByRole("button", { name: "Sign in" }).click();
  await expect(page).toHaveURL(/\/admin\/inventory$/);

  const setLink = async (value: string) => {
    await page.goto("/admin/settings?tab=features");
    await page.getByLabel("Your financing application link").fill(value);
    await page.getByRole("button", { name: "Save" }).click();
    await expect(page.getByText("Saved.")).toBeVisible();
  };

  await setLink("https://finance.example.test/apply");
  await page.goto("/inventory");
  await expect(button).toHaveAttribute(
    "href",
    "https://finance.example.test/apply",
  );

  await setLink("");
  await page.goto("/inventory");
  await expect(button).toHaveAttribute("href", "/contact");
});
