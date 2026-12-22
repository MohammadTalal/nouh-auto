import { describe, expect, it } from "vitest";
import { colourText, SWATCH } from "@/lib/inventory/colours";
import { COLOURS } from "@/lib/validation/constants";

describe("car colours", () => {
  it("has a swatch for every colour on the list", () => {
    for (const colour of COLOURS) expect(SWATCH[colour]).toBeTruthy();
  });

  it("shows the maker's name, with the plain colour when it does not say it", () => {
    expect(colourText("Red", "Soul Red Crystal")).toBe("Soul Red Crystal");
    expect(colourText("Blue", "Deep Crystal")).toBe("Deep Crystal (Blue)");
    expect(colourText("Other", "Rainbow")).toBe("Rainbow");
    expect(colourText(null, "Matte Sand")).toBe("Matte Sand");
    expect(colourText("Grey", " ")).toBe("Grey");
    expect(colourText(null, null)).toBeNull();
  });
});
