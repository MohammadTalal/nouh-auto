// Browser only: turns a chosen photo into a full and a thumbnail file (SPEC 6).
export type ResizedPhoto = {
  full: Blob;
  thumb: Blob;
  width: number;
  height: number;
  ext: "webp" | "jpg";
};

const FULL_LONGEST_SIDE = 1600;
const THUMB_WIDTH = 480;

function draw(image: ImageBitmap, width: number, height: number) {
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  canvas.getContext("2d")?.drawImage(image, 0, 0, width, height);
  return canvas;
}

function toBlob(canvas: HTMLCanvasElement, type: string, quality: number) {
  return new Promise<Blob>((resolve, reject) =>
    canvas.toBlob(
      (blob) => (blob ? resolve(blob) : reject(new Error("encode failed"))),
      type,
      quality,
    ),
  );
}

// one resized copy, for a hero image or a team photo
export async function resizeTo(
  file: File,
  longestSide: number,
): Promise<{ blob: Blob; ext: "webp" | "jpg" }> {
  let image: ImageBitmap;
  try {
    image = await createImageBitmap(file, { imageOrientation: "from-image" });
  } catch {
    throw new Error("unsupported");
  }
  const scale = Math.min(1, longestSide / Math.max(image.width, image.height));
  const canvas = draw(
    image,
    Math.round(image.width * scale),
    Math.round(image.height * scale),
  );
  image.close();

  const webp = await toBlob(canvas, "image/webp", 0.8);
  if (webp.type === "image/webp") return { blob: webp, ext: "webp" };
  return { blob: await toBlob(canvas, "image/jpeg", 0.82), ext: "jpg" };
}

// throws "unsupported" when the browser cannot read the file (for example HEIC)
export async function resizePhoto(file: File): Promise<ResizedPhoto> {
  let image: ImageBitmap;
  try {
    image = await createImageBitmap(file, { imageOrientation: "from-image" });
  } catch {
    throw new Error("unsupported");
  }

  const scale = Math.min(
    1,
    FULL_LONGEST_SIDE / Math.max(image.width, image.height),
  );
  const width = Math.round(image.width * scale);
  const height = Math.round(image.height * scale);
  const thumbWidth = Math.min(THUMB_WIDTH, width);
  const thumbHeight = Math.round((height / width) * thumbWidth);

  const fullCanvas = draw(image, width, height);
  const thumbCanvas = draw(image, thumbWidth, thumbHeight);
  image.close();

  // some browsers cannot make WebP from a canvas and return another type
  let full = await toBlob(fullCanvas, "image/webp", 0.8);
  if (full.type === "image/webp") {
    const thumb = await toBlob(thumbCanvas, "image/webp", 0.8);
    return { full, thumb, width, height, ext: "webp" };
  }
  full = await toBlob(fullCanvas, "image/jpeg", 0.82);
  const thumb = await toBlob(thumbCanvas, "image/jpeg", 0.82);
  return { full, thumb, width, height, ext: "jpg" };
}
