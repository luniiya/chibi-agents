import type { Room, SpotId } from "./play";

type G = CanvasRenderingContext2D;
const themes = {
  light: {
    wall: "#ececf2",
    trim: "#dadae3",
    floor: "#f8f8fa",
    tile: "#efeff4",
    rug: "#e6e1f7",
    rugLine: "#d5cdf0",
    shadow: "#19191e14",
    wood: "#e2c9a6",
    woodSide: "#cfb08a",
    woodDark: "#b6956f",
    metal: "#4a4a57",
    metalLight: "#6b6b7b",
    couch: "#b6abe6",
    couchLight: "#cdc5f2",
    couchDark: "#9488cc",
    pillow: "#ffc4da",
    sky: "#cfe5fb",
    cloud: "#ffffff",
    frame: "#ffffff",
    leaf: "#6fbf8f",
    leafDark: "#4c9d70",
    pot: "#eab69a",
    bubble: "#ffffff",
    ink: "#19191e",
  },
  dark: {
    wall: "#1f2129",
    trim: "#2e313b",
    floor: "#16181d",
    tile: "#1c1e25",
    rug: "#25212f",
    rugLine: "#352f45",
    shadow: "#00000055",
    wood: "#8d7358",
    woodSide: "#715b46",
    woodDark: "#574636",
    metal: "#3a3a45",
    metalLight: "#5b5b6a",
    couch: "#685d99",
    couchLight: "#7f73b4",
    couchDark: "#4d4478",
    pillow: "#c17d99",
    sky: "#262c4d",
    cloud: "#e9e4b8",
    frame: "#3a3a44",
    leaf: "#4c8c67",
    leafDark: "#356a4c",
    pot: "#96694f",
    bubble: "#f6f6f8",
    ink: "#111114",
  },
};
export type Theme = (typeof themes)["light"];
export const themeFor = (dark: boolean): Theme =>
  themes[dark ? "dark" : "light"];

function box(g: G, color: string, x: number, y: number, w: number, h: number) {
  g.fillStyle = color;
  g.fillRect(Math.round(x), Math.round(y), w, h);
}
/** A box with its four corner pixels left out. */
function soft(g: G, color: string, x: number, y: number, w: number, h: number) {
  box(g, color, x + 1, y, w - 2, h);
  box(g, color, x, y + 1, w, h - 2);
}

export function drawRoom(g: G, room: Room, c: Theme) {
  const { w, h, wall, floor } = room;
  box(g, c.floor, 0, 0, w, h);
  for (let y = wall + 16; y < h; y += 16) box(g, c.tile, 0, y, w, 1);
  for (let x = Math.floor(w / 2) % 16; x < w; x += 16)
    box(g, c.tile, x, wall, 1, h - wall);
  box(g, c.wall, 0, 0, w, wall);
  box(g, c.trim, 0, wall - 2, w, 2);

  const mid = Math.round(w / 2);
  const top = Math.max(4, wall - 42);
  soft(g, c.frame, mid - 14, top, 28, 24);
  box(g, c.sky, mid - 12, top + 2, 24, 20);
  box(g, c.cloud, mid - 8, top + 8, 8, 2);
  box(g, c.cloud, mid - 6, top + 6, 4, 2);
  box(g, c.frame, mid - 1, top + 2, 2, 20);

  const rugY = Math.round(wall + (floor - wall) * 0.62);
  soft(g, c.rugLine, mid - 34, rugY, 68, 22);
  soft(g, c.rug, mid - 32, rugY + 2, 64, 18);

  soft(g, c.shadow, w - 16, wall + 8, 14, 3);
  soft(g, c.pot, w - 14, wall, 10, 10);
  box(g, c.leafDark, w - 10, wall - 10, 2, 10);
  soft(g, c.leaf, w - 16, wall - 12, 7, 5);
  soft(g, c.leaf, w - 9, wall - 16, 6, 6);
  soft(g, c.leafDark, w - 8, wall - 8, 6, 4);
}

/** Everything a seated character is drawn over. */
export function drawBehind(g: G, room: Room, c: Theme) {
  const { seat, w } = room.spots.couch;
  const x = seat.x - w / 2;
  soft(g, c.shadow, x, seat.y + 11, w, 4);
  soft(g, c.couchDark, x + 3, seat.y - 21, w - 6, 24);
  soft(g, c.couch, x + 4, seat.y - 20, w - 8, 20);
  box(g, c.couchDark, seat.x, seat.y - 17, 1, 14);
  box(g, c.couchLight, x + 5, seat.y - 4, w - 10, 8);
  soft(g, c.pillow, x + 8, seat.y - 12, 11, 9);
  const chair = room.spots.desk.seat;
  soft(g, c.couchDark, chair.x - 11, chair.y - 23, 22, 18);
  soft(g, c.couch, chair.x - 10, chair.y - 22, 20, 15);
  box(g, c.couchLight, chair.x - 7, chair.y - 20, 14, 1);
}

/** Everything in front of a seated character. */
export function drawFront(g: G, room: Room, c: Theme, typing: boolean) {
  const couch = room.spots.couch;
  const x = couch.seat.x - couch.w / 2,
    y = couch.seat.y;
  soft(g, c.couchDark, x, y + 1, couch.w, 12);
  box(g, c.couch, x + 1, y + 2, couch.w - 2, 7);
  soft(g, c.couchLight, x, y - 9, 8, 20);
  soft(g, c.couchLight, x + couch.w - 8, y - 9, 8, 20);

  const desk = room.spots.desk;
  const left = desk.seat.x - desk.w / 2,
    top = desk.seat.y - 4;
  soft(g, c.shadow, left, top + 17, desk.w, 4);
  box(g, c.woodSide, left + 2, top + 4, desk.w - 4, 13);
  box(g, c.woodDark, left + 2, top + 5, desk.w - 4, 1);
  box(g, c.woodDark, left + desk.w - 16, top + 10, 8, 1);
  soft(g, c.wood, left, top - 1, desk.w, 6);
  soft(g, c.metal, desk.seat.x - 8, top - 6, 16, 8);
  box(g, c.metalLight, desk.seat.x - 7, top - 5, 14, 6);
  box(g, typing ? "#7fe3c4" : c.metal, desk.seat.x - 1, top - 3, 2, 2);
  box(g, c.bubble, left + 6, top - 3, 4, 4);
  box(g, c.woodDark, left + 10, top - 2, 1, 2);
}

export function drawShadow(g: G, c: Theme, x: number, y: number) {
  soft(g, c.shadow, x - 10, y - 2, 20, 4);
}

const glyphs = {
  z: ["####", "..#.", ".#..", "####"],
  plus: [".#.", "###", ".#."],
  dot: ["#"],
  lt: ["..#", ".#.", "#..", ".#.", "..#"],
  gt: ["#..", ".#.", "..#", ".#.", "#.."],
  slash: ["..#", "..#", ".#.", "#..", "#.."],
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

/** A small speech bubble whose tail ends at x, y. */
export function drawBubble(
  g: G,
  c: Theme,
  glyph: Glyph,
  color: string,
  x: number,
  y: number,
) {
  const [w, h] = [glyphs[glyph][0].length + 6, glyphs[glyph].length + 6];
  const left = Math.round(x - w / 2),
    top = y - h - 2;
  soft(g, c.ink, left - 1, top - 1, w + 2, h + 2);
  soft(g, c.bubble, left, top, w, h);
  box(g, c.ink, x - 1, top + h + 1, 3, 1);
  box(g, c.bubble, x, top + h, 1, 1);
  drawGlyph(g, glyph, color, left + 3, top + 3);
}

export function spotLabel(room: Room, id: SpotId) {
  const { seat } = room.spots[id];
  return { x: seat.x, y: seat.y - (id === "desk" ? 26 : 24) };
}
