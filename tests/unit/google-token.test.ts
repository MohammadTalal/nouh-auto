import { randomBytes } from "node:crypto";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));

describe("the stored Google token", () => {
  const before = process.env.GOOGLE_TOKEN_KEY;
  beforeEach(() => {
    process.env.GOOGLE_TOKEN_KEY = randomBytes(32).toString("base64");
  });
  afterEach(() => {
    process.env.GOOGLE_TOKEN_KEY = before;
  });

  it("is encrypted, different each time, and read back only with the key", async () => {
    const { decryptToken, encryptToken } = await import("@/lib/google/token");
    const token = "1//made-up-refresh-token";
    const first = encryptToken(token);
    expect(first).not.toContain(token);
    expect(first).not.toBe(encryptToken(token));
    expect(decryptToken(first)).toBe(token);

    // a changed letter is caught
    const [v, iv, tag, data] = first.split(".");
    const flipped = data[0] === "A" ? `B${data.slice(1)}` : `A${data.slice(1)}`;
    expect(() => decryptToken([v, iv, tag, flipped].join("."))).toThrow();
    // another key cannot read it
    process.env.GOOGLE_TOKEN_KEY = randomBytes(32).toString("base64");
    expect(() => decryptToken(first)).toThrow();
    expect(() => decryptToken("not a token")).toThrow();
  });

  it("refuses to work with no key", async () => {
    const { encryptToken } = await import("@/lib/google/token");
    process.env.GOOGLE_TOKEN_KEY = "";
    expect(() => encryptToken("x")).toThrow("GOOGLE_TOKEN_KEY is not set");
  });
});
