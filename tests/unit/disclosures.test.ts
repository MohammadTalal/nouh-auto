import { describe, expect, it } from "vitest";
import {
  disclosureTemplate,
  readDisclosureDetails,
  yesAnswers,
} from "@/lib/validation/disclosures";
import { formAnswers } from "@/lib/validation/vehicle";

const money = (cents: number) => `$${(cents / 100).toFixed(2)}`;

describe("disclosure details", () => {
  it("reads old cars and anything unreadable as nothing to disclose", () => {
    for (const value of [{}, null, "text", { brand: "odd", answers: 5 }]) {
      const details = readDisclosureDetails(value);
      expect(details.brand).toBe("none");
      expect(yesAnswers(details)).toEqual([]);
    }
  });

  it("lists the yes answers in the order of the questions", () => {
    const details = readDisclosureDetails({
      answers: { police: "yes", off_lease: "yes", taxi: "no" },
    });
    expect(yesAnswers(details)).toEqual(["Off lease?", "Police cruiser?"]);
  });

  it("writes the full disclosure from the answers", () => {
    const details = readDisclosureDetails({
      brand: "rebuilt",
      answers: { from_usa: "yes" },
      repairsTotalCents: 350000,
    });
    expect(disclosureTemplate(details, money)).toBe(
      [
        "This vehicle is branded Rebuilt.",
        "Vehicle from the USA: yes.",
        "Total cost of all damage and repairs: $3500.00.",
      ].join("\n"),
    );
    // nothing answered: nothing is written, nothing is claimed
    expect(disclosureTemplate(readDisclosureDetails({}), money)).toBe("");
  });

  it("gives the form every question, N/A as blank", () => {
    const answers = formAnswers({ taxi: "yes" });
    expect(answers.taxi).toBe("yes");
    expect(answers.police).toBe("");
    expect(Object.keys(answers).length).toBeGreaterThan(30);
  });
});
