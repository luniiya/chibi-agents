import { makeZip } from "./archive";
import type { Sprite } from "../../scripts/schema";
import license from "../../LICENSE?raw";
import { pixels } from "./pixels";
export type Choice = { sprite: Sprite; pose: string; zoom: number };
export function promptFor(items: Choice[]) {
  return `Implement these pixel sprites in the existing codebase. Inspect the stack and styling first. Use a reusable React component if available, otherwise plain HTML/CSS and Canvas. Add a visible example and verify it renders.

Each entry contains a sprite.json object, initial pose and integer zoom. Preserve every row and palette value exactly. Use size.width and size.height as native canvas dimensions. For each frame row y and column x, leave "." transparent and paint each other character as one pixel using its palette hex color. Clear between frames. Set ctx.imageSmoothingEnabled = false and CSS image-rendering: pixelated. Scale both dimensions by zoom without fractional positioning. Provide an accessible name. Support frame selection and optional looping of numbered variants of the same pose. Respect reduced motion. Keep the data local and retain the MIT license below.

${JSON.stringify(items)}

${license}`;
}
export function canvasFor({ sprite, pose }: Choice, scale: number) {
  const { width, height, data } = pixels(sprite, pose, scale);
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext("2d")!;
  ctx.imageSmoothingEnabled = false;
  ctx.putImageData(new ImageData(data, width, height), 0, 0);
  return canvas;
}
async function encode(item: Choice, scale: number) {
  const blob = await new Promise<Blob>((resolve, reject) =>
    canvasFor(item, scale).toBlob((b) =>
      b ? resolve(b) : reject(Error("PNG encoding failed")),
    ),
  );
  return new Uint8Array(await blob.arrayBuffer());
}
export async function download(items: Choice[]) {
  const url = URL.createObjectURL(
    new Blob([new Uint8Array(await makeZip(items, license, encode))], {
      type: "application/zip",
    }),
  );
  const a = document.createElement("a");
  a.href = url;
  a.download =
    (items.length === 1 ? items[0].sprite.id : "chibi-agents") + ".zip";
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 30000);
}
