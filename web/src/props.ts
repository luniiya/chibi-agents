import type { Pen } from "./pen";
import { birch } from "./furniture";

/** Things standing on the desk of each world. What a character holds is in handheld.ts. */

/** A lunch box with rice, a rolled omelette, an octopus sausage and greens. */
export function bento(p: Pen) {
  p.rect("#ffffff", -14, -3, 28, 5)
    .rect("#f59aa0", -14, -1, 28, 1)
    .rect("#e4495a", -14, 2, 28, 1);
  for (let x = -12; x < 14; x += 6) p.rect("#e4495a", x, -3, 2, 5);
  p.outlined("#e4495a", "#7a2436", -11, -10, 22, 10)
    .rect("#ff8a90", -9, -1, 18, 1)
    .rect("#4a2030", -9, -8, 18, 6)
    .rect("#fffdf4", -9, -8, 7, 6)
    .rect("#2f3a34", -7, -5, 3, 3)
    .px("#e4495a", [-6, -7])
    .rect("#ffd94f", -1, -8, 4, 3)
    .rect("#f0b030", 0, -7, 2, 1)
    .rect("#5fbf56", -1, -5, 4, 3)
    .px("#a6e57a", [0, -4], [2, -5])
    .rect("#ff7a68", 4, -8, 4, 4)
    .px("#4a2030", [5, -6], [7, -6])
    .px("#ff7a68", [4, -4], [6, -4], [8, -4]);
}

/** A latte with a heart in the foam. Its bottom row is at y = 0. */
export function latte(p: Pen) {
  p.map(
    -6,
    -8,
    [
      ".#########...",
      "#cccfcfccc#..",
      "#ccfffffcc###",
      "#wwwfffwws#.#",
      "#wwwwfwwws#.#",
      "#gggggggggo##",
      ".#wwwwwws#...",
      "..#######....",
    ],
    {
      "#": "#5a3020",
      c: "#b5713c",
      f: "#fff4dc",
      w: "#fffaf0",
      s: "#dccbb8",
      g: "#5f9480",
      o: "#5a3020",
    },
  );
}
export function saucer(p: Pen) {
  p.rect("#5a3020", -9, -1, 18, 3)
    .rect("#fff8ec", -8, -1, 16, 2)
    .rect("#d9c5b4", -6, 0, 12, 1)
    .rect("#cfd6e0", 8, -2, 4, 1)
    .rect("#cfd6e0", 11, -3, 2, 2);
}
/** A slice of strawberry cake on a plate. */
export function cake(p: Pen) {
  p.rect("#5a3020", -1, 7, 12, 2)
    .rect("#fff8ec", 0, 7, 10, 1)
    .map(
      0,
      -2,
      [
        "...##.....",
        "..#rr#....",
        ".##rr####.",
        "#wwwwwwww#",
        "#yyyyyyyy#",
        "#pppppppp#",
        "#yyyyyyyy#",
        "#wwwwwwww#",
        "##########",
      ],
      {
        "#": "#7a3a34",
        r: "#ff4f64",
        w: "#fffaf0",
        y: "#ffd98a",
        p: "#ff8fa8",
      },
    );
}

const STAGE_SECONDS = 0.9;
/** A little shelf that comes together part by part. It stands on y = 15. */
export function shelfKit(p: Pen, stage: number) {
  const c = birch;
  const board = (y: number) =>
    p.rect(c.line, 0, y, 18, 3).rect(c.lit, 1, y + 1, 16, 1);
  const side = (x: number) =>
    p.rect(c.line, x, 1, 4, 13).rect(c.top, x + 1, 2, 2, 11);
  if (stage > 3) p.rect("#e9dcc0", 3, 2, 12, 11);
  if (stage > 0) side(0);
  if (stage > 1) side(14);
  if (stage > 2) board(6);
  if (stage > 3) board(0);
  board(12);
  for (const [at, x, y] of [
    [1, 1, 13],
    [2, 15, 13],
    [3, 1, 7],
    [3, 15, 7],
    [4, 1, 1],
    [4, 15, 1],
  ])
    if (stage >= at) p.rect("#5d6b85", x, y, 1, 1);
  if (stage > 4)
    // Ready, and somebody already moved in.
    p.rect("#0058a3", 4, 9, 2, 3)
      .rect("#ffdb00", 6, 8, 2, 4)
      .rect("#e8776c", 8, 9, 2, 3)
      .rect("#ffffff", 7, -3, 5, 3)
      .rect("#c9ced2", 7, -1, 5, 1)
      .rect("#3b8a4c", 6, -6, 3, 3)
      .rect("#56ab50", 9, -7, 3, 4)
      .px("#b4e673", [7, -6], [10, -7]);
}
export const kitStage = (t: number) => Math.floor(t / STAGE_SECONDS) % 7;

/** The wordless manual, with a few screws beside it. */
export function manual(p: Pen) {
  p.outlined("#ffffff", "#7a86a0", -10, -9, 18, 10)
    .rect("#dfe6ea", -1, -8, 1, 8)
    .rect("#1f2a44", -7, -7, 2, 2)
    .rect("#1f2a44", -8, -5, 4, 1)
    .rect("#1f2a44", -7, -4, 2, 2)
    .rect("#0058a3", 1, -7, 5, 1)
    .rect("#0058a3", 1, -7, 1, 5)
    .rect("#0058a3", 5, -7, 1, 5)
    .rect("#0058a3", 1, -5, 5, 1);
  for (const [x, y] of [
    [-13, -4],
    [-14, 0],
    [9, 0],
  ])
    p.rect("#5d6b85", x, y, 2, 1).px("#5d6b85", [x, y + 1]);
}

/** Two records and a mixer. The records turn while someone plays. */
export function turntables(p: Pen, t: number, playing: boolean) {
  p.outlined("#3a2c5c", "#15122f", -13, -12, 26, 13)
    .rect("#6a55a0", -12, -11, 24, 1)
    .rect("#251b40", -12, -2, 24, 2);
  const spin = playing ? Math.floor(t * 8) % 4 : 0;
  for (const x of [-7, 7]) {
    p.disc("#0f0c20", x, -7, 5, 3)
      .rect("#4d4370", x - 3, -9, 6, 1)
      .rect(x < 0 ? "#ff8fb0" : "#8fe3ff", x - 1, -8, 3, 2);
    // A glint going around the groove.
    const [dx, dy] = [
      [4, -1],
      [2, 1],
      [-4, 0],
      [-3, -2],
    ][spin];
    p.rect("#e6dcff", x + dx, -7 + dy, 1, 1);
  }
  p.rect("#15122f", -1, -10, 2, 7).rect(
    "#ffd76a",
    -1,
    -9 + (playing ? Math.floor(t * 2) % 4 : 2),
    2,
    1,
  );
  for (let i = 0; i < 8; i++) {
    const lit = playing && (Math.floor(t * 6) + i * 3) % 8 < 4;
    p.rect(
      lit ? ["#5eeafb", "#ff8fb0", "#ffd76a"][i % 3] : "#4d4370",
      -11 + i * 3,
      -2,
      2,
      1,
    );
  }
}

/** Sound levels on a monitor's screen, 12 by 12 pixels. */
export function equalizer(p: Pen, t: number) {
  p.rect("#1b1436", 1, 1, 12, 12);
  for (let i = 0; i < 4; i++) {
    const wave = Math.sin(Math.floor(t * 8) * 0.9 + i * 1.7);
    const level = 5 + Math.round(wave * 3 + Math.sin(t * 3 + i));
    for (let y = 0; y < level; y++)
      p.rect(
        y > 6 ? "#ff8fb0" : y > 3 ? "#ffd76a" : "#5eeafb",
        2 + i * 3,
        11 - y,
        2,
        1,
      );
  }
}

/** Warm light over the crates, swelling on the beat. */
export function beatGlow(p: Pen, t: number) {
  const wide = Math.floor(t * 3.3) % 2 ? 2 : 0;
  p.rect("#ff8fb01c", -36 - wide, -26 - wide, 72 + wide * 2, 30 + wide).rect(
    "#ffd76a18",
    -24 - wide,
    -32 - wide,
    48 + wide * 2,
    36 + wide,
  );
}
