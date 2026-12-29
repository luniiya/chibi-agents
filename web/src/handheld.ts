import type { Sprite } from "../../scripts/schema";

/**
 * Props characters hold or wear in their animations. Pastel chibis and the
 * capybara get fine art, 16 pixel classics a version at their own resolution.
 */
type Art = { rows: string[]; ink: Record<string, string> };
type Prop = { fine: Art; plain: Art };

const breads = {
  "#": "#7a4422",
  l: "#ffe2ab",
  b: "#eeb268",
  g: "#4fae4a",
  G: "#8ddb62",
  r: "#f0505f",
  y: "#ffd94f",
};
export const sandwich: Prop = {
  fine: {
    rows: [
      "..########..",
      ".#llllllbb#.",
      "#lbbbbbbbbb#",
      "#gGgGgGgGgG#",
      "#rrrrrrrrrr#",
      "#yyyyyyyyyy#",
      "#lbbbbbbbbb#",
      ".##########.",
    ],
    ink: breads,
  },
  plain: { rows: [".lbbb.", "gGgGgG", "rryyrr", "bbbbbb"], ink: breads },
};
const china = {
  "#": "#5a3020",
  c: "#b5713c",
  f: "#fff4dc",
  w: "#fffaf0",
  g: "#5f9480",
};
export const latte: Prop = {
  fine: {
    rows: [
      ".#########...",
      "#cccfcfccc#..",
      "#ccfffffcc###",
      "#wwwfffwww#.#",
      "#wwwwfwwww#.#",
      "#gggggggggg##",
      ".#wwwwwww#...",
      "..#######....",
    ],
    ink: china,
  },
  plain: { rows: ["cfcfc.", "wwwww#", "ggggg#", ".www.."], ink: china },
};
const steel = { "#": "#34405c", s: "#aeb9cf", b: "#2f86d0" };
/** Two ends of one turn. */
export const wrench: Prop[] = [
  {
    fine: {
      rows: [
        ".....##.##",
        "....#ss.#s#",
        "....#ssss#",
        "....#sss#.",
        "...#bb##..",
        "..#bb#....",
        ".#bb#.....",
        ".##.......",
      ],
      ink: steel,
    },
    plain: { rows: ["...s.s", "...sss", "..bs..", ".b...."], ink: steel },
  },
  {
    fine: {
      rows: [
        "...........",
        ".........##",
        "........#ss",
        "#########s.",
        "#bbbbbbsss.",
        "#########s.",
        "........#ss",
        ".........##",
      ],
      ink: steel,
    },
    plain: { rows: ["......", "....ss", "bbbss.", "....ss"], ink: steel },
  },
];
export const phones = { line: "#2a1b40", base: "#ff7fa8", lit: "#ffc2d6" };

/** Rows of the mouth and ears on each of the three sprite canvases. */
const faceRows: Record<number, { mouth: number; ear: number }> = {
  16: { mouth: 9, ear: 7 },
  34: { mouth: 20, ear: 15 },
  40: { mouth: 18, ear: 14 },
};
/** Where props go on a sprite, in its own pixels. */
export function headOf({ frames, size }: Sprite) {
  const { mouth, ear } = faceRows[size.height];
  const row = frames.idle[ear];
  return {
    mouth,
    ear,
    top: frames.idle.findIndex((r) => /[^.]/.test(r)),
    left: row.search(/[^.]/),
    /** The first column past the head. */
    right: row.replace(/\.+$/, "").length,
  };
}

/** 0 at rest, 1 at the mouth, with one frame in between. */
export const lift = (frame: number, from: number, to: number) =>
  Math.max(0, Math.min(1, (frame - from + 1) / 2, (to - frame + 1) / 2));
