import { existsSync } from "node:fs";
import { describe, expect, it } from "vitest";
import {
  HERO_PHOTOS,
  HERO_VIDEOS,
  heroPhotoUrl,
  heroVideo,
  heroVideoUrl,
  libraryThumbUrl,
  looksLikeVideoFile,
} from "@/lib/storage/library";
import { HOME_SECTION_KEYS } from "@/lib/validation/dealer-settings";
import { FORM_PARSERS } from "@/lib/validation/forms";

describe("hero library", () => {
  it("has a file for every photo, video, poster and small picture", () => {
    const urls = [
      ...HERO_PHOTOS.flatMap(({ id }) => [
        heroPhotoUrl(id),
        libraryThumbUrl("photos", id),
      ]),
      ...HERO_VIDEOS.flatMap(({ id }) => [
        heroVideoUrl(id),
        libraryThumbUrl("videos", id),
        heroVideo(heroVideoUrl(id))?.poster ?? "missing",
      ]),
    ];
    for (const url of urls) expect(existsSync(`public${url}`), url).toBe(true);
  });

  it("plays a library video or an https link and nothing else", () => {
    expect(heroVideo("/library/videos/night-traffic.mp4")).toEqual({
      src: "/library/videos/night-traffic.mp4",
      poster: "/library/videos/night-traffic.webp",
    });
    expect(heroVideo("https://example.test/a.mp4")).toEqual({
      src: "https://example.test/a.mp4",
      poster: null,
    });
    expect(heroVideo("/library/videos/unknown.mp4")).toBeNull();
    expect(heroVideo("javascript:alert(1)")).toBeNull();
    expect(heroVideo(null)).toBeNull();
  });

  it("tells a video file from a web page about a video", () => {
    expect(looksLikeVideoFile("https://cdn.example.test/a/clip.mp4")).toBe(
      true,
    );
    expect(looksLikeVideoFile("https://cdn.example.test/clip.WEBM?x=1")).toBe(
      true,
    );
    expect(
      looksLikeVideoFile("https://www.pexels.com/video/sports-cars-in-hall-1/"),
    ).toBe(false);
    expect(looksLikeVideoFile("not a link")).toBe(false);
  });

  it("lets the home form save a library video but not another path", () => {
    const form = (heroVideoUrl: string) => {
      const data = new FormData();
      data.set("heroVideoUrl", heroVideoUrl);
      data.set(
        "homeSections",
        JSON.stringify(
          HOME_SECTION_KEYS.map((key) => ({ key, enabled: true })),
        ),
      );
      return FORM_PARSERS.home(data);
    };
    expect(form("/library/videos/dark-car.mp4").ok).toBe(true);
    expect(form("https://example.test/a.mp4").ok).toBe(true);
    expect(form("").ok).toBe(true);
    expect(form("/admin/settings").ok).toBe(false);
    expect(form("http://example.test/a.mp4").ok).toBe(false);
  });
});
