// Reads the main colours of a logo in the browser, with a small canvas.
import { dominantColours } from "./palette";

const SIZE = 120;

export async function readLogoColours(url: string): Promise<string[]> {
  const image = new Image();
  image.crossOrigin = "anonymous";
  image.src = url;
  await image.decode();

  const width = image.naturalWidth || SIZE;
  const height = image.naturalHeight || SIZE;
  const scale = Math.min(1, SIZE / Math.max(width, height));
  const canvas = document.createElement("canvas");
  canvas.width = Math.max(1, Math.round(width * scale));
  canvas.height = Math.max(1, Math.round(height * scale));
  const context = canvas.getContext("2d");
  if (!context) return [];

  context.drawImage(image, 0, 0, canvas.width, canvas.height);
  return dominantColours(
    context.getImageData(0, 0, canvas.width, canvas.height).data,
  );
}
