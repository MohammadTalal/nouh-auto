import { describe, expect, it } from "vitest";
import {
  dealerLeadEmail,
  shopperConfirmationEmail,
} from "@/lib/email/templates";
import {
  dateInZone,
  isTestDriveDate,
  leadDetails,
  leadSchema,
} from "@/lib/validation/lead";

const person = {
  name: "Sam Shopper",
  email: "sam@example.test",
  consent: true,
};
const CAR = "3f0f4a52-7c0b-4d4e-9a53-0d1d6c1f2b11";

describe("leadSchema", () => {
  it("accepts a contact message", () => {
    const parsed = leadSchema.safeParse({
      ...person,
      mode: "contact",
      message: "Hello",
    });
    expect(parsed.success).toBe(true);
  });

  it("needs a message for the contact form", () => {
    const parsed = leadSchema.safeParse({ ...person, mode: "contact" });
    expect(parsed.success).toBe(false);
  });

  it("needs an email or a phone number", () => {
    const parsed = leadSchema.safeParse({
      name: "Sam Shopper",
      consent: true,
      mode: "contact",
      message: "Hello",
      email: "",
      phone: "",
    });
    expect(parsed.success).toBe(false);
    expect(parsed.error?.issues[0].message).toBe(
      "Enter an email or a phone number.",
    );
    expect(
      leadSchema.safeParse({
        name: "Sam Shopper",
        consent: true,
        mode: "contact",
        message: "Hello",
        phone: "416-555-0199",
      }).success,
    ).toBe(true);
  });

  it("needs consent", () => {
    const parsed = leadSchema.safeParse({
      ...person,
      consent: false,
      mode: "contact",
      message: "Hello",
    });
    expect(parsed.success).toBe(false);
  });

  it("needs a car for a car question, but not for a test drive", () => {
    expect(
      leadSchema.safeParse({ ...person, mode: "vehicle_inquiry" }).success,
    ).toBe(false);
    expect(
      leadSchema.safeParse({
        ...person,
        mode: "vehicle_inquiry",
        vehicleId: CAR,
      }).success,
    ).toBe(true);
    expect(
      leadSchema.safeParse({
        ...person,
        mode: "test_drive",
        vehicleId: "",
        preferredDate: "2026-12-05",
        preferredTime: "morning",
      }).success,
    ).toBe(true);
  });

  it("rejects an unknown time of day and a bad date", () => {
    const base = { ...person, mode: "test_drive", preferredDate: "2026-12-05" };
    expect(
      leadSchema.safeParse({ ...base, preferredTime: "midnight" }).success,
    ).toBe(false);
    expect(
      leadSchema.safeParse({
        ...base,
        preferredDate: "tomorrow",
        preferredTime: "evening",
      }).success,
    ).toBe(false);
  });

  it("stores every trade-in field in details", () => {
    const parsed = leadSchema.parse({
      ...person,
      mode: "trade_in",
      tradeYear: "2016",
      tradeMake: "Honda",
      tradeModel: "Civic",
      tradeTrim: "",
      tradeOdometerKm: "120000",
      condition: "good",
      tradeVin: "2hgfc2f51mh011785",
      notes: "One owner",
    });
    expect(leadDetails(parsed)).toEqual({
      year: 2016,
      make: "Honda",
      model: "Civic",
      odometerKm: 120000,
      condition: "good",
      vin: "2HGFC2F51MH011785",
      notes: "One owner",
    });
  });

  it("stores nothing extra for a contact message", () => {
    const parsed = leadSchema.parse({
      ...person,
      mode: "contact",
      message: "Hi",
    });
    expect(leadDetails(parsed)).toEqual({});
  });
});

describe("test drive dates", () => {
  it("allows today to 60 days ahead", () => {
    expect(isTestDriveDate("2026-12-01", "2026-12-01")).toBe(true);
    expect(isTestDriveDate("2027-01-30", "2026-12-01")).toBe(true);
    expect(isTestDriveDate("2027-01-31", "2026-12-01")).toBe(false);
    expect(isTestDriveDate("2026-11-30", "2026-12-01")).toBe(false);
  });

  it("uses the dealer's time zone for today", () => {
    const lateEvening = new Date("2026-12-02T03:30:00Z"); // still 1 December in Toronto
    expect(dateInZone(lateEvening, "America/Toronto")).toBe("2026-12-01");
  });
});

describe("lead emails", () => {
  it("escapes HTML and keeps the subject on one line", () => {
    const email = dealerLeadEmail({
      dealerName: "Test Motors",
      typeLabel: "contact",
      name: "Eve\r\nBcc: someone@example.test",
      fields: [["Message", '<img src=x onerror="alert(1)">']],
      adminUrl: "https://example.test/admin/leads/1",
    });
    expect(email.subject).toBe(
      "New contact lead: Eve Bcc: someone@example.test",
    );
    expect(email.html).not.toContain("<img");
    expect(email.html).toContain("&lt;img");
    expect(email.text).toContain("https://example.test/admin/leads/1");
  });

  it("writes a short confirmation for the shopper", () => {
    const email = shopperConfirmationEmail(
      "Test Motors",
      "Sam",
      "416-555-0101",
    );
    expect(email.text).toContain("Hi Sam");
    expect(email.text).toContain("416-555-0101");
  });
});
