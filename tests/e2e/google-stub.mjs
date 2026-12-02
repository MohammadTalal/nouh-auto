// A stand-in for Google's Place Details, for the browser tests only. Every
// person and review here is made up.
import { createServer } from "node:http";

const PORT = Number(process.env.GOOGLE_STUB_PORT ?? 3199);

const review = (name, rating, text) => ({
  name: `places/test/reviews/${name}`,
  rating,
  text: { text, languageCode: "en" },
  relativePublishTimeDescription: "3 weeks ago",
  googleMapsUri: `https://www.google.com/maps/reviews/test-${name}`,
  authorAttribution: {
    displayName: `Test Reviewer ${name.toUpperCase()}`,
    uri: `https://www.google.com/maps/contrib/test-${name}`,
  },
});

const PLACE = {
  rating: 4.8,
  userRatingCount: 42,
  googleMapsUri: "https://maps.google.com/?cid=123",
  reviews: [
    review("a", 5, "Friendly team and a fair price."),
    review("b", 5, "Quick paperwork, great car."),
    review("c", 4, "Good choice of cars."),
  ],
};

createServer((request, response) => {
  const ok =
    request.method === "GET" &&
    request.url?.startsWith("/v1/places/") &&
    request.headers["x-goog-api-key"] === "test-key" &&
    request.headers["x-goog-fieldmask"] ===
      "rating,userRatingCount,googleMapsUri,reviews";
  if (request.url === "/health") {
    response.writeHead(200).end("ok");
    return;
  }
  response.writeHead(ok ? 200 : 403, { "content-type": "application/json" });
  response.end(JSON.stringify(ok ? PLACE : { error: "denied" }));
}).listen(PORT, "127.0.0.1");
