import { describe, expect, it } from "vitest";
import { parseLocations, parseReviewPage } from "@/lib/google/parse";
import {
  planSync,
  staleBefore,
  type StoredGoogleReview,
} from "@/lib/google/plan";

// made-up answers in the shape of Google's Business Profile API
const review = (id: string, extra: Record<string, unknown> = {}) => ({
  name: `accounts/1/locations/2/reviews/${id}`,
  reviewId: id,
  reviewer: {
    displayName: `Person ${id}`,
    profilePhotoUrl: `https://lh3.googleusercontent.com/${id}`,
  },
  starRating: "FOUR",
  comment: `Made-up text ${id}`,
  createTime: "2026-11-20T15:30:00Z",
  updateTime: "2026-11-21T15:30:00Z",
  ...extra,
});

describe("reading Google's answers", () => {
  it("reads a page of reviews, the average and the count", () => {
    const page = parseReviewPage({
      reviews: [
        review("a"),
        review("b", {
          reviewer: { isAnonymous: true, displayName: "Hidden" },
          starRating: "FIVE",
          comment: undefined,
          reviewReply: {
            comment: "Thank you!",
            updateTime: "2026-11-22T00:00:00Z",
          },
        }),
        { reviewId: "broken" },
      ],
      averageRating: 4.6,
      totalReviewCount: 87,
      nextPageToken: "next",
    });
    expect(page).toEqual({
      reviews: [
        {
          externalId: "a",
          author: "Person a",
          photoUrl: "https://lh3.googleusercontent.com/a",
          rating: 4,
          body: "Made-up text a",
          date: "2026-11-20",
          reply: null,
        },
        {
          externalId: "b",
          author: "A Google user",
          photoUrl: null,
          rating: 5,
          body: "",
          date: "2026-11-20",
          reply: "Thank you!",
        },
      ],
      averageRating: 4.6,
      total: 87,
      nextPageToken: "next",
    });
  });

  it("refuses a photo link that is not https, and an odd answer", () => {
    const page = parseReviewPage({
      reviews: [
        review("c", {
          reviewer: { displayName: "C", profilePhotoUrl: "javascript:x" },
        }),
      ],
    });
    expect(page.reviews).toEqual([]);
    expect(() => parseReviewPage("error")).toThrow();
  });

  it("reads the locations with their Google page", () => {
    expect(
      parseLocations(
        {
          locations: [
            {
              name: "locations/77",
              title: "Test Motors",
              metadata: { mapsUri: "https://maps.google.com/?cid=77" },
            },
            { name: "not-a-location" },
          ],
        },
        "accounts/1",
      ),
    ).toEqual([
      {
        account: "accounts/1",
        location: "locations/77",
        title: "Test Motors",
        mapsUrl: "https://maps.google.com/?cid=77",
      },
    ]);
    expect(parseLocations({}, "accounts/1")).toEqual([]);
  });
});

const stored = (externalId: string, removed = false): StoredGoogleReview => ({
  id: `row-${externalId}`,
  externalId,
  author: "x",
  photoUrl: null,
  rating: 4,
  body: "x",
  date: "2026-11-01",
  reply: null,
  removed,
});

describe("what a sync changes", () => {
  const fetched = (...ids: string[]) =>
    parseReviewPage({ reviews: ids.map((id) => review(id)) }).reviews;

  it("adds new reviews, refreshes known ones and marks missing ones removed", () => {
    const plan = planSync(
      [stored("a"), stored("b"), stored("gone"), stored("old", true)],
      fetched("a", "b", "new", "new"),
    );
    expect(plan.insert.map((one) => one.externalId)).toEqual(["new"]);
    expect(plan.update.map((one) => one.id)).toEqual(["row-a", "row-b"]);
    // already marked removed: not marked again
    expect(plan.remove).toEqual(["row-gone"]);
  });

  it("brings back a review that returns to Google", () => {
    const plan = planSync([stored("back", true)], fetched("back"));
    expect(plan.update).toEqual([
      expect.objectContaining({ id: "row-back", cameBack: true }),
    ]);
    expect(plan.remove).toEqual([]);
  });

  it("deletes Google reviews not refreshed for 30 days", () => {
    expect(staleBefore(new Date("2026-12-31T00:00:00Z"))).toBe(
      "2026-12-01T00:00:00.000Z",
    );
  });
});
