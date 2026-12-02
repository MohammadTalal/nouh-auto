import "server-only";
import { cookies } from "next/headers";
import { decryptToken, encryptToken } from "./token";
import type { GoogleLocation } from "./parse";

// The two short-lived cookies of the Google sign-in (SPEC 26.5). Both are
// http-only and live 10 minutes; the second holds the refresh token encrypted.

export const STATE_COOKIE = "google-oauth-state";
const PICK_COOKIE = "google-oauth-pick";
const TEN_MINUTES = 600;

const options = (secure: boolean) => ({
  httpOnly: true,
  secure,
  sameSite: "lax" as const,
  path: "/admin",
  maxAge: TEN_MINUTES,
});

export const secureOrigin = (origin: string) => origin.startsWith("https://");

export const callbackUrl = (origin: string) =>
  `${origin}/admin/integrations/google/callback`;

export async function rememberState(state: string, secure: boolean) {
  (await cookies()).set(STATE_COOKIE, state, options(secure));
}

// the state Google sent back must be the one this browser was given
export async function takeState(): Promise<string | null> {
  const store = await cookies();
  const state = store.get(STATE_COOKIE)?.value ?? null;
  store.delete({ name: STATE_COOKIE, path: "/admin" });
  return state;
}

type Pending = { refreshToken: string; locations: GoogleLocation[] };

// a Google account with several locations: staff pick one in Settings
export async function rememberPick(pending: Pending, secure: boolean) {
  (await cookies()).set(
    PICK_COOKIE,
    encryptToken(JSON.stringify(pending)),
    options(secure),
  );
}

export async function readPick(): Promise<Pending | null> {
  const value = (await cookies()).get(PICK_COOKIE)?.value;
  if (!value) return null;
  try {
    const pending = JSON.parse(decryptToken(value)) as Pending;
    return typeof pending.refreshToken === "string" &&
      Array.isArray(pending.locations)
      ? pending
      : null;
  } catch {
    return null;
  }
}

export async function forgetPick() {
  (await cookies()).delete({ name: PICK_COOKIE, path: "/admin" });
}
