import { describe, expect, it } from "vitest";
import {
  MAX_SLIDES,
  resolveSlide,
  resolveSlides,
  slidePhotoPath,
  slidePhotoRef,
} from "@/lib/storage/slides";
import { videoRef } from "@/lib/storage/video-rules";
import {
  HOME_SECTION_KEYS,
  themeSchema,
} from "@/lib/validation/dealer-settings";
import { FORM_PARSERS } from "@/lib/validation/forms";

const dealer = "c04e3e20-09b9-46e3-9900-f58902fd9524";
const ownPhoto = slidePhotoRef(`${dealer}/slide-1764550000000.webp`);
const ownVideo = videoRef(`${dealer}/hero-1764550000000.mp4`);
const libraryPhoto = "/library/photos/open-highway.webp";
const libraryVideo = "/library/videos/dark-car.mp4";

const homeForm = (slides: string, seconds = "") => {
  const data = new FormData();
  data.set("heroSlides", slides);
  data.set("heroSlideSeconds", seconds);
  data.set(
    "homeSections",
    JSON.stringify(HOME_SECTION_KEYS.map((key) => ({ key, enabled: true }))),
  );
  return FORM_PARSERS.home(data);
};

describe("home page slideshow", () => {
  it("turns saved entries into photos and videos to show", () => {
    expect(resolveSlide(libraryPhoto)).toEqual({
      kind: "photo",
      src: libraryPhoto,
      poster: null,
    });
    expect(resolveSlide(libraryVideo)).toMatchObject({
      kind: "video",
      src: libraryVideo,
      poster: "/library/videos/dark-car.webp",
    });
    expect(resolveSlide(ownPhoto)).toMatchObject({ kind: "photo" });
    expect(resolveSlide(ownPhoto)?.src).toMatch(
      /\/storage\/v1\/object\/public\/dealer-assets\/.*slide-1764550000000\.webp$/,
    );
    expect(resolveSlide(ownVideo)).toMatchObject({ kind: "video" });
  });

  it("refuses links and anything that is not a known file", () => {
    for (const bad of [
      "https://example.test/a.jpg",
      "https://example.test/a.mp4",
      "/library/photos/unknown.webp",
      "/dealer-assets/../secret.webp",
      `/dealer-assets/${dealer}/logo-1764550000000.png`,
      "javascript:alert(1)",
      "",
    ]) {
      expect(resolveSlide(bad), bad).toBeNull();
    }
    expect(slidePhotoPath(`/dealer-assets/${dealer}/hero-1.webp`)).toBeNull();
    expect(resolveSlides([libraryPhoto, "nope", libraryVideo])).toHaveLength(2);
    expect(resolveSlides(undefined)).toEqual([]);
  });

  it("saves the chosen order and seconds through the home form", () => {
    const parsed = homeForm(
      JSON.stringify([libraryVideo, ownPhoto, libraryPhoto]),
      "8",
    );
    expect(parsed).toMatchObject({
      ok: true,
      data: {
        heroSlides: [libraryVideo, ownPhoto, libraryPhoto],
        heroSlideSeconds: 8,
      },
    });
  });

  it("means no slideshow when it is off or empty, and rejects a bad list", () => {
    const off = homeForm("");
    expect(off.ok && off.data.heroSlides).toBeUndefined();
    const empty = homeForm("[]", "7");
    expect(empty.ok && empty.data.heroSlides).toBeUndefined();
    // an unknown number of seconds falls back to the default
    expect(empty.ok && empty.data.heroSlideSeconds).toBe(6);

    expect(homeForm(JSON.stringify(["https://example.test/a.jpg"])).ok).toBe(
      false,
    );
    expect(
      homeForm(JSON.stringify(Array(MAX_SLIDES + 1).fill(libraryPhoto))).ok,
    ).toBe(false);
    expect(homeForm("not json").ok).toBe(false);
  });

  it("drops a broken stored slideshow without losing the rest of the theme", () => {
    const theme = themeSchema.parse({
      brand: "#D9480F",
      heroSlides: "oops",
      heroSlideSeconds: 999,
    });
    expect(theme.brand).toBe("#D9480F");
    expect(theme.heroSlides).toBeUndefined();
    expect(theme.heroSlideSeconds).toBeUndefined();
  });
});
