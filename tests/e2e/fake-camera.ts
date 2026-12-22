import type { Page } from "@playwright/test";

// A stand-in for the phone's back camera in browser tests: a live video of
// a barcode picture on a card held a little crooked, drawn on a canvas.
export async function fakeCamera(page: Page, png: Buffer) {
  await page.addInitScript((png: string) => {
    const code = new Image();
    code.src = `data:image/png;base64,${png}`;
    const devices = navigator.mediaDevices ?? {};
    if (!navigator.mediaDevices) {
      Object.defineProperty(navigator, "mediaDevices", { value: devices });
    }
    devices.getUserMedia = async () => {
      await code.decode();
      const canvas = document.createElement("canvas");
      canvas.width = 1280;
      canvas.height = 720;
      const context = canvas.getContext("2d");
      const draw = () => {
        if (!context) return;
        context.setTransform(1, 0, 0, 1, 0, 0);
        context.fillStyle = "rgb(120,110,95)";
        context.fillRect(0, 0, 1280, 720);
        context.translate(640, 360);
        context.rotate((5 * Math.PI) / 180);
        context.fillStyle = "rgb(230,228,220)";
        context.fillRect(-560, -320, 1120, 640);
        const width = 1000;
        context.drawImage(
          code,
          -width / 2,
          -40,
          width,
          (code.height / code.width) * width,
        );
      };
      draw();
      window.setInterval(draw, 50);
      return canvas.captureStream(20);
    };
  }, png.toString("base64"));
}
