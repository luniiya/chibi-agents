import type { Sprite } from "../../scripts/schema";

/**
 * Props characters hold or wear in their animations. Pastel chibis and the
 * capybara get fine art, 16 pixel classics a version at their own resolution.
 */
type Art = { rows: string[]; ink: Record<string, string> };
export type Prop = { fine: Art; plain: Art };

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

const ceramic = { "#": "#4a4f63", w: "#f7f4ec", g: "#7a9e5f", s: "#d5d2c6" };
export const steam: Prop = {
  fine: { rows: ["s.", ".w", ".w", "w."], ink: ceramic },
  plain: { rows: [".w", "w."], ink: ceramic },
};
export const tea: Prop = {
  fine: {
    rows: [
      ".##########..",
      "#gggggggggg#.",
      "#wggggggggw##",
      "#wwwwwwwwww.#",
      "#wwwwwwwwws##",
      ".#wwwwwwss#..",
      "..########...",
    ],
    ink: ceramic,
  },
  plain: { rows: ["ggggg.", "wwwww#", "wwwws#", ".www.."], ink: ceramic },
};
const glassy = { "#": "#7d5433", y: "#c9a227", c: "#bfe8f7", w: "#ffffff" };
export const magnifier: Prop = {
  fine: {
    rows: [
      "...yyyyy.....",
      "..ycccccy....",
      ".ycwwccccy...",
      ".ycwcccccy...",
      ".ycccccccy...",
      ".ycccccccy...",
      "..ycccccy....",
      "...yyyyyy#...",
      "........###..",
      ".........###.",
      "..........##.",
    ],
    ink: glassy,
  },
  plain: {
    rows: [".yyy..", "ywccy.", "ycccy.", ".yyy..", "....##", ".....#"],
    ink: glassy,
  },
};
const lens = { "#": "#14151d", w: "#ffffff", g: "#4a4f63" };
/** Dark glasses, then the same with a glint. */
export const shades: Prop[] = [
  {
    fine: {
      rows: [
        "####################",
        ".########..########.",
        ".#gg#####..#gg#####.",
        ".########..########.",
        "..######....######..",
      ],
      ink: lens,
    },
    plain: { rows: ["##########", ".###..###.", ".###..###."], ink: lens },
  },
  {
    fine: {
      rows: [
        "####################",
        ".####ww##..####ww##.",
        ".###ww###..###ww###.",
        ".##ww####..##ww####.",
        "..######....######..",
      ],
      ink: lens,
    },
    plain: { rows: ["##########", ".##w..##w.", ".#w#..#w#."], ink: lens },
  },
];
const mitten = {
  "#": "#393053",
  w: "#fff9ed",
  s: "#d9d3e6",
  r: "#e0413a",
  R: "#ff8078",
  d: "#a8262a",
};
/** A hand waving left and right, then a right and a left boxing glove. */
export const glove: Prop[] = [
  {
    fine: {
      rows: [
        "..#.#.#...",
        ".#w#w#w#..",
        ".#w#w#w##.",
        ".#wwwwww#.",
        "##wwwwww#.",
        "#wwwwwww#.",
        ".#wwwwws#.",
        "..#wwss#..",
        "...####...",
      ],
      ink: mitten,
    },
    plain: { rows: ["#w#w#", "#www#", "wwww#", ".#w#."], ink: mitten },
  },
  {
    fine: {
      rows: [
        "...#.#.#..",
        "..#w#w#w#.",
        ".##w#w#w#.",
        ".#wwwwww#.",
        ".#wwwwww##",
        ".#wwwwwww#",
        ".#swwwww#.",
        "..#sswww#.",
        "...#####..",
      ],
      ink: mitten,
    },
    plain: { rows: [".#w#w#", ".#www#", ".#wwww", "..#w#."], ink: mitten },
  },
  {
    fine: {
      rows: [
        "..#######.",
        ".#rRRrrrr#",
        "#wrRrrrrr#",
        "#wrrrrrrr#",
        "#wrrrrrrd#",
        "#wrrrrrdd#",
        ".#rdddd##.",
        "..#####...",
      ],
      ink: mitten,
    },
    plain: { rows: [".rRr.", "wrrrr", "wrrrd", ".ddd."], ink: mitten },
  },
  {
    fine: {
      rows: [
        ".#######..",
        "#rrRRrrr#.",
        "#rRrrrrrw#",
        "#rrrrrrrw#",
        "#drrrrrrw#",
        "#ddrrrrrw#",
        ".##ddddr#.",
        "...#####..",
      ],
      ink: mitten,
    },
    plain: { rows: [".rRr.", "rrrrw", "drrrw", ".ddd."], ink: mitten },
  },
];
export const thumb: Prop = {
  fine: {
    rows: [
      "....##....",
      "...#ww#...",
      "...#ww#...",
      "..#www####",
      "###wwwwww#",
      "#w#wwww###",
      "#w#wwwwww#",
      "#w#wwww###",
      "#w#wwwws#.",
      "#########.",
    ],
    ink: mitten,
  },
  plain: {
    rows: ["..#w..", ".#ww##", "#wwwww", "#wwww#", "#wwss."],
    ink: mitten,
  },
};
const paper = {
  "#": "#6e2430",
  r: "#c0504d",
  w: "#fff9ed",
  g: "#a9a4bd",
  s: "#ddd6c4",
};
/** An open book, then the page being turned. */
export const bookOpen: Prop[] = [
  {
    fine: {
      rows: [
        ".wwwwwwwwww##wwwwwwwwww.",
        "rwggggggwwwsswggggggwwwr",
        "rwwwwwwwwwwsswwwwwwwwwwr",
        "rwgggggggwwsswgggggwwwwr",
        "rwwwwwwwwwwsswwwwwwwwwwr",
        "rwggggwwwwwsswgggggggwwr",
        "rwwwwwwwwwwsswwwwwwwwwwr",
        "rrrrrrrrrrr##rrrrrrrrrrr",
      ],
      ink: paper,
    },
    plain: {
      rows: ["wwwwwsswwwww", "rwggwsswggwr", "rwwwwsswwwwr", "rrrrr##rrrrr"],
      ink: paper,
    },
  },
  {
    fine: {
      rows: [
        ".wwwwwwwwww#wwww#wwwwww.",
        "rwggggggwwwswwwww#ggwwwr",
        "rwwwwwwwwwwswwwwww#wwwwr",
        "rwgggggggwwswwwwww#wwwwr",
        "rwwwwwwwwwwswwwwww#wwwwr",
        "rwggggwwwwwswwwww#gggwwr",
        "rwwwwwwwwwwsswww#wwwwwwr",
        "rrrrrrrrrrr##rrrrrrrrrrr",
      ],
      ink: paper,
    },
    plain: {
      rows: ["wwwwwsww#www", "rwggwsww#gwr", "rwwwwsww#wwr", "rrrrr##rrrrr"],
      ink: paper,
    },
  },
];
const plastic = {
  "#": "#1d2030",
  d: "#4a5070",
  g: "#7ee08a",
  c: "#88c0d0",
  r: "#f34b62",
  w: "#e8e6f0",
};
/** A handheld console, one button and then the other pressed. */
export const gamepad: Prop[] = ["g", "c"].map((lit) => ({
  fine: {
    rows: [
      ".##################.",
      "#dddd##########dddd#",
      `#dwdd#${lit.repeat(8)}#ddrd#`,
      `#wwwd#${lit.repeat(8)}#drdr#`,
      `#dwdd#${lit.repeat(8)}#ddrd#`,
      `#dddd#${lit.repeat(8)}#dddd#`,
      "#dddd##########dddd#",
      ".##################.",
    ],
    ink: plastic,
  },
  plain: {
    rows: [
      ".########.",
      `#wd${lit.repeat(4)}dr#`,
      `#dd${lit.repeat(4)}rd#`,
      ".########.",
    ],
    ink: plastic,
  },
}));
const tin = { "#": "#34587a", b: "#88c0d0", l: "#c5e6f0" };
export const can: Prop = {
  fine: {
    rows: [
      "...####.......##",
      "..#....#.....#b#",
      ".#########..#b#.",
      ".#lbbbbbb#.#b#..",
      ".#lbbbbbb##b#...",
      ".#lbbbbbbbb#....",
      ".#bbbbbbb##.....",
      ".#########......",
    ],
    ink: tin,
  },
  plain: { rows: [".##....#", "#lbb#.b.", "#lbbbb..", "#bbb#..."], ink: tin },
};
const bakelite = { "#": "#1d2030", d: "#3b4058", l: "#6a7196" };
export const handset: Prop = {
  fine: {
    rows: [
      ".####.",
      "#dldd#",
      "#dldd#",
      ".##dd#",
      "..#dd#",
      "..#dd#",
      "..#dd#",
      ".##dd#",
      "#dldd#",
      "#dldd#",
      ".####.",
    ],
    ink: bakelite,
  },
  plain: { rows: ["ddd", ".ld", "..d", ".ld", "ddd"], ink: bakelite },
};
const rubber = { "#": "#3d2a1c", n: "#8d6238", N: "#b98a55", r: "#d1303d" };
export const stamper: Prop = {
  fine: {
    rows: [
      "...####...",
      "..#Nnnn#..",
      "..#Nnnn#..",
      "...#nn#...",
      "...#nn#...",
      ".########.",
      "#NNnnnnnn#",
      "##########",
      ".rrrrrrrr.",
    ],
    ink: rubber,
  },
  plain: { rows: [".Nn.", ".nn.", "nnnn", "rrrr"], ink: rubber },
};
const cardboard = {
  "#": "#6e4a2a",
  n: "#b98a55",
  N: "#d8ab74",
  t: "#a27542",
  g: "#3f8a4c",
  G: "#5fb06c",
  w: "#f4f1ea",
};
/** Everything from a desk, plant included. */
export const box: Prop = {
  fine: {
    rows: [
      "..GG...GG...........",
      "..GGg.gGG....####...",
      "...Ggggg.....#ww#...",
      ".....g.......#ww##..",
      "####################",
      "#NNNNNNNNttNNNNNNNN#",
      "#nnnnnnnnttnnnnnnnn#",
      "#nnnnnnnnttnnnnnnnn#",
      "#nnnnnnnnttnnnnnnnn#",
      "#nnnnnnnnnnnnnnnnnn#",
      "#nnnnnnnnnnnnnnnnnn#",
      "####################",
    ],
    ink: cardboard,
  },
  plain: {
    rows: [
      ".G.G......",
      "..g...ww..",
      "NNNNttNNNN",
      "nnnnttnnnn",
      "nnnnnnnnnn",
      "##########",
    ],
    ink: cardboard,
  },
};
/** Pip curls both nubs around the sides of the box. */
export function pipBox(palette: Sprite["palette"]): Prop {
  return {
    fine: box.fine,
    plain: {
      rows: [
        "..G.G.......",
        "A..g...ww..A",
        "AAANNttNNAAA",
        "CCnnnttnnnCC",
        ".nnnnnnnnnn.",
        ".##########.",
      ],
      ink: { ...cardboard, A: palette.A, C: palette.C },
    },
  };
}
const wood = { "#": "#5a1f24", r: "#d1404a", R: "#f0737a", n: "#b98a55" };
export const paddle: Prop = {
  fine: {
    rows: [
      "...#####..",
      "..#RRrrr#.",
      ".#RRrrrrr#",
      ".#Rrrrrrr#",
      ".#rrrrrrr#",
      "..#rrrrr#.",
      "..#####...",
      ".#nn#.....",
      "#nn#......",
      "###.......",
    ],
    ink: wood,
  },
  plain: { rows: [".rRr", "rRrr", "rrrr", ".rr.", "n..."], ink: wood },
};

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
  const left = row.search(/[^.]/);
  // Little arms poke out past the head on a 16 pixel body, like Pip's nubs.
  const nub =
    size.width === 16
      ? frames.idle.findIndex(
          (r, y) =>
            y > ear &&
            y <= mouth + 1 &&
            /[^.]/.test(r) &&
            r.search(/[^.]/) < left,
        )
      : -1;
  return {
    mouth,
    ear,
    top: frames.idle.findIndex((r) => /[^.]/.test(r)),
    left,
    /** The first column past the head. */
    right: row.replace(/\.+$/, "").length,
    /** The first row of the arms, when they stick out at the sides. */
    nub: nub < 0 ? undefined : nub,
  };
}

/** 0 at rest, 1 at the mouth, with one frame in between. */
export const lift = (frame: number, from: number, to: number) =>
  Math.max(0, Math.min(1, (frame - from + 1) / 2, (to - frame + 1) / 2));
