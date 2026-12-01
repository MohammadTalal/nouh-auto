import "server-only";
import { createHash, randomBytes } from "node:crypto";

export const INVITE_DAYS = 7;
export const MAX_OPEN_INVITES = 20;

// the database keeps only this; the secret itself lives in the emailed link
export function hashInviteToken(token: string): string {
  return createHash("sha256").update(token).digest("hex");
}

// a fresh secret for one invitation link, with the hash to store
export function createInviteToken(): { token: string; hash: string } {
  const token = randomBytes(32).toString("base64url");
  return { token, hash: hashInviteToken(token) };
}

// true for the shape createInviteToken makes; anything else is not worth a lookup
export const isInviteToken = (value: string) =>
  /^[A-Za-z0-9_-]{43}$/.test(value);
