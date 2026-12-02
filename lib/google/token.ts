import "server-only";
import { createCipheriv, createDecipheriv, randomBytes } from "node:crypto";

// The Google refresh token is stored encrypted (SPEC 26.5): AES-256-GCM with
// GOOGLE_TOKEN_KEY, 32 random bytes written as base64. Never logged.

function key(): Buffer {
  const raw = Buffer.from(process.env.GOOGLE_TOKEN_KEY ?? "", "base64");
  if (raw.length !== 32) throw new Error("GOOGLE_TOKEN_KEY is not set");
  return raw;
}

// "v1.{iv}.{tag}.{ciphertext}", each part base64url
export function encryptToken(token: string): string {
  const iv = randomBytes(12);
  const cipher = createCipheriv("aes-256-gcm", key(), iv);
  const data = Buffer.concat([cipher.update(token, "utf8"), cipher.final()]);
  return [
    "v1",
    iv.toString("base64url"),
    cipher.getAuthTag().toString("base64url"),
    data.toString("base64url"),
  ].join(".");
}

// throws when the text was not made with this key or was changed
export function decryptToken(stored: string): string {
  const [version, iv, tag, data] = stored.split(".");
  if (version !== "v1" || !iv || !tag || !data) {
    throw new Error("not an encrypted token");
  }
  const decipher = createDecipheriv(
    "aes-256-gcm",
    key(),
    Buffer.from(iv, "base64url"),
  );
  decipher.setAuthTag(Buffer.from(tag, "base64url"));
  return Buffer.concat([
    decipher.update(Buffer.from(data, "base64url")),
    decipher.final(),
  ]).toString("utf8");
}
