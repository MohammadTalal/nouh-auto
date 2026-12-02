import "server-only";
import { parseLocations, parseReviewPage, type GoogleLocation } from "./parse";
import type { ReviewPage } from "./parse";

// Google's sign-in and Business Profile APIs (SPEC 26.1, 26.5). Nothing here
// logs a token, a review or a reviewer's name.

const HOSTS = {
  auth: "https://accounts.google.com/o/oauth2/v2/auth",
  token: "https://oauth2.googleapis.com/token",
  revoke: "https://oauth2.googleapis.com/revoke",
  accounts: "https://mybusinessaccountmanagement.googleapis.com/v1/accounts",
  locations: "https://mybusinessbusinessinformation.googleapis.com/v1",
  reviews: "https://mybusiness.googleapis.com/v4",
} as const;

export const SCOPE = "https://www.googleapis.com/auth/business.manage";

// The browser tests send every call to a local stand-in for Google. Only a
// local address is accepted, so a token can never go anywhere else.
const LOCAL = process.env.GOOGLE_API_BASE_URL ?? "";
const useLocal = /^http:\/\/(localhost|127\.0\.0\.1):\d+$/.test(LOCAL);
const url = (kind: keyof typeof HOSTS) =>
  useLocal ? `${LOCAL}/${kind}` : HOSTS[kind];

export function googleConfigured(): boolean {
  return Boolean(
    process.env.GOOGLE_OAUTH_CLIENT_ID &&
    process.env.GOOGLE_OAUTH_CLIENT_SECRET &&
    Buffer.from(process.env.GOOGLE_TOKEN_KEY ?? "", "base64").length === 32,
  );
}

// Google's consent screen: offline access, so a refresh token comes back
export function consentUrl(redirectUri: string, state: string): string {
  const query = new URLSearchParams({
    client_id: process.env.GOOGLE_OAUTH_CLIENT_ID ?? "",
    redirect_uri: redirectUri,
    response_type: "code",
    scope: SCOPE,
    access_type: "offline",
    prompt: "consent",
    include_granted_scopes: "true",
    state,
  });
  return `${url("auth")}?${query}`;
}

async function call(input: string, init: RequestInit = {}) {
  const response = await fetch(input, {
    ...init,
    signal: AbortSignal.timeout(15_000),
    cache: "no-store",
  });
  if (!response.ok) {
    // the status only: an error body could hold account details
    throw new Error(`Google answered ${response.status}`);
  }
  return response.json() as Promise<unknown>;
}

const tokenRequest = (fields: Record<string, string>) =>
  call(url("token"), {
    method: "POST",
    headers: { "content-type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({
      client_id: process.env.GOOGLE_OAUTH_CLIENT_ID ?? "",
      client_secret: process.env.GOOGLE_OAUTH_CLIENT_SECRET ?? "",
      ...fields,
    }),
  });

const tokenOf = (body: unknown, field: string): string | null => {
  const value =
    body && typeof body === "object"
      ? (body as Record<string, unknown>)[field]
      : null;
  return typeof value === "string" && value ? value : null;
};

// swaps the code from the consent screen for a refresh and an access token
export async function exchangeCode(code: string, redirectUri: string) {
  const body = await tokenRequest({
    code,
    redirect_uri: redirectUri,
    grant_type: "authorization_code",
  });
  const refreshToken = tokenOf(body, "refresh_token");
  const accessToken = tokenOf(body, "access_token");
  if (!refreshToken || !accessToken) throw new Error("no refresh token");
  return { refreshToken, accessToken };
}

export async function accessTokenFor(refreshToken: string): Promise<string> {
  const body = await tokenRequest({
    refresh_token: refreshToken,
    grant_type: "refresh_token",
  });
  const accessToken = tokenOf(body, "access_token");
  if (!accessToken) throw new Error("no access token");
  return accessToken;
}

// best effort: a token that is already gone is fine
export async function revokeToken(token: string): Promise<void> {
  try {
    await fetch(url("revoke"), {
      method: "POST",
      headers: { "content-type": "application/x-www-form-urlencoded" },
      body: new URLSearchParams({ token }),
      signal: AbortSignal.timeout(10_000),
    });
  } catch {
    // nothing to do: the token is deleted on our side either way
  }
}

const bearer = (accessToken: string) => ({
  headers: { authorization: `Bearer ${accessToken}` },
});

// every location the Google account manages, across its accounts
export async function listLocations(
  accessToken: string,
): Promise<GoogleLocation[]> {
  const accounts: string[] = [];
  let page = "";
  for (let at = 0; at < 10; at++) {
    const body = await call(
      `${url("accounts")}?pageSize=20${page ? `&pageToken=${encodeURIComponent(page)}` : ""}`,
      bearer(accessToken),
    );
    const found = (body as { accounts?: Array<{ name?: unknown }> }).accounts;
    for (const account of found ?? []) {
      if (typeof account.name === "string") accounts.push(account.name);
    }
    page = tokenOf(body, "nextPageToken") ?? "";
    if (!page) break;
  }
  const locations: GoogleLocation[] = [];
  for (const account of accounts) {
    let next = "";
    for (let at = 0; at < 10; at++) {
      const query = new URLSearchParams({
        readMask: "name,title,metadata",
        pageSize: "100",
      });
      if (next) query.set("pageToken", next);
      const body = await call(
        `${url("locations")}/${account}/locations?${query}`,
        bearer(accessToken),
      );
      locations.push(...parseLocations(body, account));
      next = tokenOf(body, "nextPageToken") ?? "";
      if (!next) break;
    }
  }
  return locations;
}

// one page of a location's reviews, newest change first
export async function reviewPage(
  accessToken: string,
  account: string,
  location: string,
  pageToken: string,
): Promise<ReviewPage> {
  const query = new URLSearchParams({
    pageSize: "50",
    orderBy: "updateTime desc",
  });
  if (pageToken) query.set("pageToken", pageToken);
  // the v4 path: accounts/{a}/locations/{l}/reviews
  const id = location.replace(/^locations\//, "");
  const body = await call(
    `${url("reviews")}/${account}/locations/${id}/reviews?${query}`,
    bearer(accessToken),
  );
  return parseReviewPage(body);
}
