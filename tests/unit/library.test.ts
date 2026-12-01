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
import {
  isDealerVideoPath,
  MAX_VIDEO_BYTES,
  videoProblem,
  videoRef,
  videoRefPath,
} from "@/lib/storage/video-rules";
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
    expect(heroVideo("/library/videos/sports-cars-hall.mp4")).toEqual({
      src: "/library/videos/sports-cars-hall.mp4",
      poster: "/library/videos/sports-cars-hall.webp",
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

  it("accepts only this dealer's own video paths and small video files", () => {
    const dealer = "c04e3e20-09b9-46e3-9900-f58902fd9524";
    expect(isDealerVideoPath(`${dealer}/hero-1764550000000.mp4`, dealer)).toBe(
      true,
    );
    expect(isDealerVideoPath(`other/hero-1764550000000.mp4`, dealer)).toBe(
      false,
    );
    expect(isDealerVideoPath(`${dealer}/../x/hero-1.mp4`, dealer)).toBe(false);
    expect(isDealerVideoPath(`${dealer}/hero-1764550000000.exe`, dealer)).toBe(
      false,
    );
    // an uploaded video is saved as a reference and played from storage
    const ref = videoRef(`${dealer}/hero-1764550000000.mp4`);
    expect(videoRefPath(ref)).toBe(`${dealer}/hero-1764550000000.mp4`);
    expect(heroVideo(ref)?.src).toMatch(
      /\/storage\/v1\/object\/public\/dealer-videos\/.*hero-1764550000000\.mp4$/,
    );
    expect(videoRefPath("/dealer-videos/../secret.mp4")).toBeNull();
    expect(videoRefPath("https://example.test/a.mp4")).toBeNull();
    expect(videoProblem({ type: "video/mp4", size: 1000 })).toBeNull();
    expect(videoProblem({ type: "video/quicktime", size: 1000 })).toBe("type");
    expect(videoProblem({ type: "video/mp4", size: MAX_VIDEO_BYTES + 1 })).toBe(
      "size",
    );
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
