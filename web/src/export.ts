import { activities, clipDrop, renderClip, tickMs } from "./activities";
import { messageFor, type BubbleSetting } from "./bubble.ts";
import { bubbleSources, makeZip } from "./archive";
import type { Accessory, Sprite } from "../../scripts/schema";
import license from "../../LICENSE?raw";
import { equip, inkFor } from "./accessories";
import { spinningIdle } from "./library";
import { pixels } from "./pixels";
export type Choice = {
  sprite: Sprite;
  pose: string;
  bubble?: BubbleSetting;
  zoom: number;
  /** Mirror the pose horizontally, for directions without native frames. */
  flip?: boolean;
  accessory?: Accessory;
};
// Scene effects and accessories can allocate different keys for the same ink.
function withIdle(clip: Sprite, item: Choice, id: string): Sprite {
  if (clip.frames.idle) return clip;
  const worn = equip(item.sprite, item.accessory);
  const palette = { ...clip.palette };
  const ink = inkFor(palette);
  const { width, height } = clip.size;
  const side = ".".repeat((width - worn.size.width) / 2);
  const top = height - clipDrop(item.sprite, id) - worn.size.height;
  const idle = Array.from({ length: height }, (_, y) => {
    const row = worn.frames.idle[y - top];
    if (!row) return ".".repeat(width);
    return (
      side +
      [...row]
        .map((k) =>
          k === "." || palette[k] === worn.palette[k]
            ? k
            : ink(worn.palette[k]),
        )
        .join("") +
      side
    );
  });
  return { ...clip, palette, frames: { ...clip.frames, idle } };
}

/** The choice as exported: accessories are drawn into every frame. */
export function composed(item: Choice) {
  const anim = activities.find((a) => a.frames.includes(item.pose));
  if (!anim) return { ...item, sprite: equip(item.sprite, item.accessory) };
  const spin = item.accessory?.id === "propeller_cap" && anim.id === "idle";
  const clip =
    anim.id === "idle" || anim.frames.every((f) => item.sprite.frames[f])
      ? equip(item.sprite, item.accessory)
      : renderClip(item.sprite, anim, item.accessory, true);
  return {
    ...item,
    bubble: messageFor(item.bubble, anim.id),
    sprite: anim.loop ? clip : withIdle(clip, item, anim.id),
    animation: {
      id: anim.id,
      tickMs,
      frames: spin ? spinningIdle.frames : anim.frames,
      sequence: spin ? spinningIdle.sequence : anim.sequence,
      loop: anim.loop,
      ...(!anim.loop && { returnTo: "idle" }),
    },
  };
}
function licenseFor(items: Choice[]) {
  if (!items.some(({ sprite }) => sprite.license !== "MIT")) return license;
  return `Qwen Classic artwork is excluded from MIT. Adapted into palette-indexed frames from tungsten-w/clawd-office (ada8592):
https://github.com/tungsten-w/clawd-office/blob/ada8592/internal/web/static/qwen.js
Unofficial fan work. The Qwen mascot and logo belong to Alibaba Cloud.
CC BY-NC-SA 4.0 (noncommercial, share alike): https://creativecommons.org/licenses/by-nc-sa/4.0/

${license}`;
}
export function promptFor(items: Choice[]) {
  return `Implement these pixel sprites in the existing codebase. Inspect the stack and styling first. Use a reusable React component if available, otherwise plain HTML/CSS and Canvas. Add a visible example and verify it renders.

Each entry contains a sprite.json object, initial pose and integer zoom. If flip is true, mirror that pose horizontally. If accessory is present, it is already drawn into every frame of sprite, so do not draw it again; its source layers are included for reference. Preserve every row and palette value exactly. Use size.width and size.height as native canvas dimensions. For each frame row y and column x, leave "." transparent and paint each other character as one pixel using its palette hex color. Clear between frames. Set ctx.imageSmoothingEnabled = false and CSS image-rendering: pixelated. Scale both dimensions by zoom without fractional positioning. Provide an accessible name. Step through animation.sequence every animation.tickMs milliseconds, using each zero-based index to look up a pose in animation.frames and then its rows in sprite.frames. If animation.loop is true it is a state, so repeat it until another one is picked. If animation.loop is false it is a one-shot event, so play it exactly once and then return to the idle pose or the state that was playing before. Start on the chosen pose. Respect reduced motion. Keep the data local and retain the license notices below.

${JSON.stringify(items.map(composed))}

Position a single live bubble above the character when the entry supplies bubble. Treat text as display data. Use <Bubble kind="speech" text={agent.status} /> or drawBubble(ctx, {kind:"thought", text:agent.status}, x, y). The tip rests at x, y. Copy these reusable sources once:

${Object.entries(bubbleSources)
  .map(([file, code]) => file + "\n" + code)
  .join("\n")}

${licenseFor(items)}`;
}
export function canvasFor({ sprite, pose, flip }: Choice, scale: number) {
  const { width, height, data } = pixels(sprite, pose, scale, flip);
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext("2d")!;
  ctx.imageSmoothingEnabled = false;
  ctx.putImageData(new ImageData(data, width, height), 0, 0);
  return canvas;
}
async function encode(item: Choice, scale: number) {
  // These small pixel sheets can encode immediately. Chromium may defer
  // hundreds of sequential toBlob callbacks on a motionless page.
  const url = canvasFor(item, scale).toDataURL("image/png");
  const png = atob(url.split(",")[1]);
  return Uint8Array.from(png, (c) => c.charCodeAt(0));
}
export async function download(items: Choice[]) {
  const url = URL.createObjectURL(
    new Blob(
      [new Uint8Array(await makeZip(items, licenseFor(items), encode))],
      {
        type: "application/zip",
      },
    ),
  );
  const a = document.createElement("a");
  a.href = url;
  a.download =
    (items.length === 1
      ? items[0].sprite.id
      : items.every((i) => i.sprite.id === items[0].sprite.id)
        ? items[0].sprite.id + "-animations"
        : "chibi-agents-pack") + ".zip";
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 30000);
}
