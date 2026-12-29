import type { Room, SpotId, Thing } from "./play";
import { Pen } from "./pen";
import { paintBucket } from "./furniture";
import { scenes, type WorldId } from "./worlds";

type G = CanvasRenderingContext2D;
type Layer = "sky" | "back" | "behind" | "front";

const layers = new Map<string, HTMLCanvasElement>();
/** Furniture never changes between frames, so every layer is only drawn once. */
function drawLayer(
  g: G,
  room: Room,
  world: WorldId,
  dark: boolean,
  name: Layer,
) {
  const scene = scenes[world];
  const paint = scene[name];
  if (!paint) return;
  const { w, h, floor } = room;
  const key = [world, dark, name, w, h, floor].join();
  let canvas = layers.get(key);
  if (!canvas) {
    // Resizing a window leaves many sizes behind.
    if (layers.size > 60) layers.clear();
    canvas = document.createElement("canvas");
    canvas.width = w;
    canvas.height = h;
    const ink = canvas.getContext("2d")!;
    paint(new Pen(ink), room);
    if (dark && scene.dusk) {
      ink.globalCompositeOperation = "source-atop";
      ink.fillStyle = scene.dusk;
      ink.fillRect(0, 0, w, h);
    }
    layers.set(key, canvas);
  }
  g.drawImage(canvas, 0, 0);
}

/** The room itself, up to whatever a seated character is drawn over. */
export function drawBehind(
  g: G,
  room: Room,
  world: WorldId,
  dark: boolean,
  t: number,
) {
  const scene = scenes[world];
  const pen = new Pen(g);
  drawLayer(g, room, world, dark, "sky");
  scene.drift?.(pen, room, t);
  drawLayer(g, room, world, dark, "back");
  scene.glow?.(pen, room, t);
  drawLayer(g, room, world, dark, "behind");
}

/** Everything in front of a seated character. */
export function drawFront(
  g: G,
  room: Room,
  world: WorldId,
  dark: boolean,
  t: number,
  typing: boolean,
) {
  drawLayer(g, room, world, dark, "front");
  scenes[world].live(new Pen(g), room, t, typing);
}

export function drawBucket(g: G, { bucket }: Room) {
  paintBucket(new Pen(g).at(bucket.x, bucket.y));
}

export function drawShadow(g: G, world: WorldId, x: number, y: number) {
  new Pen(g).at(x, y).soft(scenes[world].shadow, -10, -2, 20, 4);
}

export const paints = [
  "#ff6f9c",
  "#ffcf3f",
  "#5fd38a",
  "#48b9f0",
  "#a583f0",
  "#ff9457",
];

/**
 * Covers the new world with the old one outside a growing circle, edged with
 * wet paint. `t` runs from 0 to 1.
 */
export function drawSplash(
  g: G,
  room: Room,
  old: HTMLCanvasElement,
  t: number,
) {
  const { w, h, bucket } = room;
  const cell = 4;
  const reach = t * (Math.hypot(w, h) + 30);
  const cy = bucket.y - 12;
  for (let y = 0; y < h; y += cell) {
    const row = y / cell;
    const wobble = 6 * Math.sin(row * 0.55) + 4 * Math.sin(row * 1.3);
    const half = (radius: number) =>
      radius <= Math.abs(y - cy)
        ? 0
        : Math.round(Math.sqrt(radius ** 2 - (y - cy) ** 2) / cell) * cell;
    const wet = half(reach + wobble);
    const dry = half(reach - 26 + wobble);
    const left = bucket.x - wet,
      right = bucket.x + wet;
    if (left > 0) g.drawImage(old, 0, y, left, cell, 0, y, left, cell);
    if (right < w)
      g.drawImage(old, right, y, w - right, cell, right, y, w - right, cell);
    g.fillStyle = paints[Math.floor(row / 3) % paints.length];
    g.fillRect(left, y, wet - dry, cell);
    g.fillStyle = paints[Math.floor(row / 3 + 2) % paints.length];
    g.fillRect(bucket.x + dry, y, wet - dry, cell);
  }
}

const glyphs = {
  z: ["####", "..#.", ".#..", "####"],
  plus: [".#.", "###", ".#."],
  dot: ["#"],
  lt: ["..#", ".#.", "#..", ".#.", "..#"],
  gt: ["#..", ".#.", "..#", ".#.", "#.."],
  slash: ["..#", "..#", ".#.", "#..", "#.."],
  blob: [".##.", "####", "####", ".##."],
  splat: ["#.##.", ".####", "#####", "####.", ".#..#"],
  heart: [".#.#.", "#####", "#####", ".###.", "..#.."],
  hi: ["#.#.#", "#.#..", "###.#", "#.#.#", "#.#.#"],
  e: ["###", "#..", "##.", "#..", "###"],
};
export type Glyph = keyof typeof glyphs;

export function drawGlyph(
  g: G,
  id: Glyph,
  color: string,
  x: number,
  y: number,
) {
  g.fillStyle = color;
  glyphs[id].forEach((row, dy) =>
    [...row].forEach((k, dx) => {
      if (k === "#") g.fillRect(Math.round(x) + dx, Math.round(y) + dy, 1, 1);
    }),
  );
}

/** Where the E bubble points. */
export function labelAt(room: Room, id: Thing) {
  if (id === "bucket") return { x: room.bucket.x, y: room.bucket.y - 28 };
  const { seat } = room.spots[id as SpotId];
  return { x: seat.x, y: seat.y - 27 };
}
