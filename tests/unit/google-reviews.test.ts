import { describe, expect, it } from "vitest";
import { parseGoogleReviews } from "@/lib/google/parse";

// a made-up answer in the shape Google's Place Details gives
const review = (name: string, rating: number) => ({
  name: `places/x/reviews/${name}`,
  rating,
  text: { text: ` Great service from ${name}. `, languageCode: "en" },
  relativePublishTimeDescription: "2 weeks ago",
  googleMapsUri: `https://www.google.com/maps/reviews/${name}`,
  authorAttribution: {
    displayName: `Person ${name}`,
    uri: `https://www.google.com/maps/contrib/${name}`,
    photoUri: `https://lh3.googleusercontent.com/${name}`,
  },
  publishTime: "2026-11-15T12:00:00Z",
});

describe("Google reviews", () => {
  it("reads the rating, the count and each review", () => {
    const result = parseGoogleReviews({
      rating: 4.9,
      userRatingCount: 86,
      googleMapsUri: "https://maps.google.com/?cid=1",
      reviews: [review("a", 5), review("b", 4)],
    });
    expect(result).toMatchObject({
      rating: 4.9,
      count: 86,
      placeUrl: "https://maps.google.com/?cid=1",
    });
    expect(result?.reviews[0]).toEqual({
      author: "Person a",
      authorUrl: "https://www.google.com/maps/contrib/a",
      photoUrl: "https://lh3.googleusercontent.com/a",
      rating: 5,
      text: "Great service from a.",
      when: "2 weeks ago",
      url: "https://www.google.com/maps/reviews/a",
    });
  });

  it("keeps at most 5, skips a broken review and refuses odd links", () => {
    const result = parseGoogleReviews({
      reviews: [
        ...["a", "b", "c", "d", "e", "f"].map((name) => review(name, 5)),
        { rating: 9 },
        {
          ...review("g", 5),
          googleMapsUri: "javascript:alert(1)",
        },
      ],
    });
    expect(result?.reviews.map((one) => one.author)).toEqual([
      "Person a",
      "Person b",
      "Person c",
      "Person d",
      "Person e",
    ]);
    expect(result).toMatchObject({ rating: null, count: 0, placeUrl: null });
    const odd = parseGoogleReviews({
      reviews: [{ ...review("g", 5), googleMapsUri: "javascript:alert(1)" }],
    });
    expect(odd?.reviews).toEqual([]);
  });

  it("gives nothing for an answer that is not a place", () => {
    expect(parseGoogleReviews(null)).toBeNull();
    expect(parseGoogleReviews("error")).toBeNull();
    expect(parseGoogleReviews({ rating: "high" })).toBeNull();
  });
});
