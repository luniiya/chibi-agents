import type { Room, SpotId } from "./play";

type G = CanvasRenderingContext2D;
const themes = {
  light: {
    wall: "#fff5df",
    trim: "#e2bb90",
    floor: "#edc394",
    seam: "#d8a87a",
    rug: "#fff0cd",
    rugLine: "#c17c61",
    shadow: "#532d202b",
    wood: "#dfb07e",
    woodSide: "#c6925e",
    woodDark: "#8f643c",
    metal: "#36415c",
    metalLight: "#55627c",
    couch: "#7383c2",
    couchLight: "#8a99d2",
    couchDark: "#4f5d96",
    pillow: "#ffd389",
    sky: "#a5dafa",
    cloud: "#fffeff",
    frame: "#fffff9",
    leaf: "#78bd64",
    leafDark: "#388657",
    pot: "#d57a51",
    bubble: "#ffffff",
    ink: "#332538",
  },
  dark: {
    wall: "#eed6b6",
    trim: "#c59b76",
    floor: "#d6a272",
    seam: "#bd875c",
    rug: "#f4d3a2",
    rugLine: "#b7674d",
    shadow: "#4b211734",
    wood: "#d59c64",
    woodSide: "#ae7447",
    woodDark: "#744728",
    metal: "#35384b",
    metalLight: "#535971",
    couch: "#5b6aa8",
    couchLight: "#7383c2",
    couchDark: "#424f81",
    pillow: "#ffc47b",
    sky: "#91c9ef",
    cloud: "#fff4de",
    frame: "#fff5df",
    leaf: "#67af59",
    leafDark: "#32744a",
    pot: "#c76141",
    bubble: "#fffbf3",
    ink: "#30243b",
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
  // Stagger the joints and grain so boards stay put as the room resizes.
  for (let y = wall, row = 0; y < h; y += 10, row++) {
    box(g, c.seam, 0, y, w, 1);
    box(g, "#fff8dd44", 0, y + 1, w, 1);
    for (let x = -((row * 23) % 56); x < w; x += 56) {
      box(g, c.seam, x, y, 1, 10);
      const grain = (x + row * 13 + 56) % 19;
      box(g, "#9f572116", x + 5 + grain, y + 4, 10 + grain, 1);
      box(g, "#fff8dd33", x + 31 - grain, y + 7, 15, 1);
    }
  }
  box(g, c.shadow, 0, wall, w, 2);
  box(g, c.wall, 0, 0, w, wall);
  box(g, c.trim, 0, wall - 2, w, 2);

  const mid = Math.round(w / 2);
  const top = Math.max(4, wall - 42);
  soft(g, c.frame, mid - 14, top, 28, 24);
  box(g, c.sky, mid - 12, top + 2, 24, 20);
  box(g, c.cloud, mid - 8, top + 8, 8, 2);
  box(g, c.cloud, mid - 6, top + 6, 4, 2);
  box(g, c.frame, mid - 1, top + 2, 2, 20);

  box(g, c.frame, mid - 12, top + 12, 24, 1);
  box(g, c.wood, mid - 16, top + 24, 32, 2);
  box(g, c.shadow, mid - 15, top + 26, 30, 1);
  for (let i = 0; i < 16; i++) {
    box(g, "#fff9d943", mid - 12 + i, wall + i, 11, 1);
    box(g, "#fff9d943", mid + 1 + i, wall + i, 11, 1);
  }

  const rugY = Math.round(wall + (floor - wall) * 0.62);
  soft(g, c.rugLine, mid - 34, rugY, 68, 22);
  soft(g, c.rug, mid - 32, rugY + 2, 64, 18);

  soft(g, c.shadow, w - 16, wall + 8, 14, 3);
  soft(g, c.pot, w - 14, wall, 10, 10);
  box(g, c.woodDark, w - 15, wall, 12, 2);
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
