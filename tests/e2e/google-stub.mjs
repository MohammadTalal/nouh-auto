// A stand-in for Google's sign-in and Business Profile APIs, for the browser
// tests only. Every person, business and review here is made up.
import { createServer } from "node:http";

const PORT = Number(process.env.GOOGLE_STUB_PORT ?? 3199);
const ACCESS = "test-access-token";

const review = (id, stars, text, extra = {}) => ({
  name: `accounts/1/locations/9/reviews/${id}`,
  reviewId: id,
  reviewer: {
    displayName: `Stub Reviewer ${id.toUpperCase()}`,
    profilePhotoUrl: `https://lh3.googleusercontent.com/stub-${id}`,
  },
  starRating: stars,
  comment: text,
  createTime: "2026-11-20T15:00:00Z",
  updateTime: "2026-11-20T15:00:00Z",
  ...extra,
});

// "first": three reviews; "second": "b" was deleted on Google
const SETS = {
  first: [
    review("a", "FIVE", "Stub review A, great team."),
    review("b", "FOUR", "Stub review B, quick and easy.", {
      reviewReply: { comment: "Thanks from the stub dealer!" },
    }),
    review("c", "FIVE", "Stub review C, honest prices.", {
      reviewer: { isAnonymous: true },
    }),
  ],
};
SETS.second = SETS.first.filter((one) => one.reviewId !== "b");
let current = "first";

const json = (response, status, body) => {
  response.writeHead(status, { "content-type": "application/json" });
  response.end(JSON.stringify(body));
};

const readBody = (request) =>
  new Promise((done) => {
    let data = "";
    request.on("data", (chunk) => (data += chunk));
    request.on("end", () => done(new URLSearchParams(data)));
  });

createServer(async (request, response) => {
  const url = new URL(request.url ?? "/", `http://127.0.0.1:${PORT}`);
  const authorized = request.headers.authorization === `Bearer ${ACCESS}`;

  if (url.pathname === "/health") return response.writeHead(200).end("ok");

  // the tests switch which reviews "Google" has
  if (url.pathname === "/control" && request.method === "POST") {
    current = url.searchParams.get("set") === "second" ? "second" : "first";
    return json(response, 200, { set: current });
  }

  // the consent screen: says yes at once and sends the browser back
  if (url.pathname === "/auth") {
    const back = new URL(url.searchParams.get("redirect_uri") ?? "");
    back.searchParams.set("code", "test-code");
    back.searchParams.set("state", url.searchParams.get("state") ?? "");
    response.writeHead(302, { location: back.toString() });
    return response.end();
  }

  if (url.pathname === "/token" && request.method === "POST") {
    const form = await readBody(request);
    if (
      form.get("client_id") !== "test-client" ||
      form.get("client_secret") !== "test-secret"
    ) {
      return json(response, 401, { error: "invalid_client" });
    }
    if (form.get("grant_type") === "authorization_code") {
      return form.get("code") === "test-code"
        ? json(response, 200, {
            access_token: ACCESS,
            refresh_token: "test-refresh-token",
          })
        : json(response, 400, { error: "invalid_grant" });
    }
    return form.get("refresh_token") === "test-refresh-token"
      ? json(response, 200, { access_token: ACCESS })
      : json(response, 400, { error: "invalid_grant" });
  }

  if (url.pathname === "/revoke") return json(response, 200, {});

  if (!authorized) return json(response, 401, { error: "unauthenticated" });

  if (url.pathname === "/accounts") {
    return json(response, 200, { accounts: [{ name: "accounts/1" }] });
  }
  if (url.pathname === "/locations/accounts/1/locations") {
    return json(response, 200, {
      locations: [
        {
          name: "locations/9",
          title: "Stub Motors",
          metadata: { mapsUri: "https://maps.google.com/?cid=9" },
        },
      ],
    });
  }
  if (url.pathname === "/reviews/accounts/1/locations/9/reviews") {
    const reviews = SETS[current];
    return json(response, 200, {
      reviews,
      averageRating: 4.7,
      totalReviewCount: reviews.length,
    });
  }
  return json(response, 404, { error: "not found" });
}).listen(PORT, "127.0.0.1");
