import { describe, expect, it } from "vitest";
import { normalizeHost } from "@/lib/tenant/host";

describe("normalizeHost", () => {
  it("lowercases and strips the port", () => {
    expect(normalizeHost("Dealer1.Localhost:3000")).toBe("dealer1.localhost");
  });

  it("keeps a host with no port", () => {
    expect(normalizeHost("example.ca")).toBe("example.ca");
  });

  it("returns an empty string when the header is missing", () => {
    expect(normalizeHost(null)).toBe("");
  });
});
