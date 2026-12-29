import { noise, type Pen } from "./pen";

/** Pieces shared by several worlds. Every piece is drawn around its own origin. */
export type Fabric = {
  line: string;
  deep: string;
  dark: string;
  base: string;
  lit: string;
  shine: string;
};
export type Timber = {
  line: string;
  dark: string;
  side: string;
  top: string;
  lit: string;
  shine: string;
};
export const oak: Timber = {
  line: "#5a3420",
  dark: "#8a5430",
  side: "#b0713f",
  top: "#d99c5f",
  lit: "#edb97c",
  shine: "#ffdca6",
};
export const birch: Timber = {
  line: "#8d6d4c",
  dark: "#c19c70",
  side: "#dfc094",
  top: "#f3dcb4",
  lit: "#fbebcb",
  shine: "#fffaea",
};
export const walnut: Timber = {
  line: "#2e1a17",
  dark: "#54302a",
  side: "#74452f",
  top: "#9a6140",
  lit: "#b87c52",
  shine: "#dca271",
};
const shade = "#2a183030";

/** A stuffed pad: lit from the top left, darker where it rolls under. */
export function pad(
  p: Pen,
  f: Fabric,
  x: number,
  y: number,
  w: number,
  h: number,
) {
  p.outlined(f.base, f.line, x, y, w, h)
    .rect(f.lit, x + 1, y + 1, w - 2, Math.ceil(h / 3))
    .dither(f.base, x + 1, y + Math.ceil(h / 3), w - 2, 2)
    .rect(f.shine, x + 3, y + 1, w - 7, 1)
    .px(f.shine, [x + 1, y + 3], [x + 2, y + 2])
    .rect(f.dark, x + w - 2, y + 3, 1, h - 4)
    .rect(f.dark, x + 1, y + h - 2, w - 2, 1);
  if (h > 9)
    p.dither(f.dark, x + 1, y + h - 4, w - 2, 2).rect(
      f.deep,
      x + 3,
      y + h - 2,
      w - 5,
      1,
    );
}

/** The back of a sofa and the seat that shows around whoever sits on it. */
export function sofaBack(p: Pen, w: number, f: Fabric, buttons = true) {
  const half = w / 2;
  p.rect(shade, -half - 1, 13, w + 4, 3).rect(shade, -half + 3, 16, w - 4, 1);
  p.outlined(f.dark, f.line, -half + 4, -23, w - 8, 30);
  for (const x of [-half + 6, 0]) {
    const cw = half - 6;
    pad(p, f, x, -24, cw, 22);
    // Stitches run just inside the edge of each cushion.
    for (let i = 4; i < cw - 4; i += 3) p.rect(f.dark, x + i, -21, 2, 1);
    for (let i = 5; i < 17; i += 3)
      p.rect(f.dark, x + 3, -24 + i, 1, 2).rect(
        f.deep,
        x + cw - 4,
        -24 + i,
        1,
        2,
      );
    if (buttons) {
      const mid = x + Math.floor(cw / 2);
      p.rect(f.deep, mid - 1, -14, 2, 2).px(f.shine, [mid - 1, -14]);
    }
  }
  p.rect(f.line, -half + 6, -3, w - 12, 1)
    .rect(f.lit, -half + 6, -2, w - 12, 4)
    .rect(f.dark, -half + 6, -2, w - 12, 1)
    .rect(f.line, 0, -2, 1, 4);
}

export function sofaFront(p: Pen, w: number, f: Fabric, legs: string) {
  const half = w / 2;
  for (const x of [-half + 3, half - 6])
    p.rect("#2c1a1c", x, 12, 3, 4).rect(legs, x, 12, 2, 3);
  p.outlined(f.dark, f.line, -half + 4, 6, w - 8, 8).rect(
    f.deep,
    -half + 5,
    11,
    w - 10,
    2,
  );
  for (const x of [-half + 7, 0]) {
    pad(p, f, x, 1, half - 7, 8);
    for (let i = 3; i < half - 11; i += 3) p.rect(f.dark, x + i, 6, 2, 1);
  }
  // Fat arms: a round lit top, then the panel facing us.
  for (const x of [-half, half - 10]) {
    p.outlined(f.base, f.line, x, -10, 10, 24)
      .rect(f.lit, x + 1, -9, 8, 7)
      .rect(f.shine, x + 2, -9, 5, 1)
      .rect(f.shine, x + 1, -8, 1, 4)
      .dither(f.base, x + 1, -4, 8, 2)
      .rect(f.line, x + 2, -1, 6, 1)
      .rect(f.dark, x + 8, -7, 1, 20)
      .rect(f.dark, x + 2, 0, 6, 1)
      .dither(f.dark, x + 1, 8, 8, 3)
      .rect(f.deep, x + 1, 11, 8, 2);
    for (let i = 2; i < 11; i += 3) p.rect(f.dark, x + 2, i, 1, 2);
  }
}

export function pillow(
  p: Pen,
  x: number,
  y: number,
  [line, dark, base, lit]: string[],
  motif: string,
) {
  p.map(
    x,
    y,
    [
      "##........##",
      "#h########d#",
      ".#hhhhhhbb#.",
      ".#hbb*bbbb#.",
      ".#hb***bbd#.",
      ".#hbb*bbbd#.",
      ".#hbbbb*bd#.",
      ".#bb*b***d#.",
      ".#bbbbb*dd#.",
      "#bdddddddd##",
      "##########.#",
    ],
    { "#": line, h: lit, b: base, d: dark, "*": motif },
  );
}

/** A folded blanket with a fringe, hung over an arm. */
export function throwBlanket(p: Pen, x: number, y: number) {
  p.outlined("#fff0d4", "#7a4a4c", x, y, 12, 18);
  for (let i = 0; i < 16; i++) {
    const row = i % 8;
    const color =
      row === 2 || row === 3
        ? "#e8776c"
        : row === 5
          ? "#f2b45a"
          : i > 8
            ? "#f0d9b8"
            : "#fff3dc";
    p.rect(color, x + 1, y + 1 + i, 10, 1);
  }
  p.dither("#00000012", x + 1, y + 1, 10, 16)
    .rect("#d5b592", x + 10, y + 2, 1, 15)
    .rect("#c79f80", x + 1, y + 7, 10, 1);
  for (let i = 1; i < 11; i += 2) p.rect("#fff0d4", x + i, y + 18, 1, 2);
}

/** A straight chair tucked behind a desk. */
export function chairBack(p: Pen, wood: Timber, f?: Fabric) {
  p.outlined(wood.side, wood.line, -13, -25, 26, 24)
    .rect(wood.lit, -12, -24, 24, 2)
    .rect(wood.shine, -10, -24, 18, 1)
    .rect(wood.dark, 11, -22, 1, 20);
  if (f) pad(p, f, -10, -21, 20, 17);
  else
    for (const x of [-9, -2, 5])
      p.rect(wood.line, x, -20, 4, 16).rect(wood.dark, x, -20, 1, 16);
}

/** Desk top with grain and a beveled edge. Its front edge is at y = 3. */
export function deskTop(p: Pen, w: number, c: Timber, seed = 0) {
  const half = w / 2;
  p.outlined(c.top, c.line, -half, -8, w, 13)
    .rect(c.lit, -half + 1, -7, w - 2, 1)
    .rect(c.lit, -half + 2, 0, w - 4, 1);
  for (let i = 0; i < 11; i++) {
    const x = -half + 3 + Math.floor(noise(i, seed) * (w - 18));
    const y = -6 + (i % 6);
    p.rect(i % 3 ? c.side : c.lit, x, y, 5 + Math.floor(noise(seed, i) * 9), 1);
  }
  p.rect(c.shine, -half + 2, 1, w - 4, 1)
    .rect(c.side, -half + 1, 2, w - 2, 1)
    .rect(c.dark, -half + 1, 3, w - 2, 1);
}

/** Drawers on the left, a closed panel and a drawer on the right. */
export function deskBody(p: Pen, w: number, c: Timber, knob: string) {
  const half = w / 2;
  p.rect(shade, -half + 1, 16, w + 1, 3).rect(shade, -half + 4, 19, w - 5, 1);
  p.outlined(c.dark, c.line, -half + 2, 3, w - 4, 15);
  // The hollow in the middle, where the chair slides in.
  p.rect(c.line, -half + 20, 5, w - 40, 12).rect(
    c.dark,
    -half + 21,
    5,
    w - 42,
    8,
  );
  for (let i = -half + 24; i < half - 22; i += 5) p.rect(c.line, i, 6, 1, 7);
  for (const x of [-half + 3, half - 20]) {
    p.rect(c.side, x, 5, 17, 12).rect(c.line, x, 10, 17, 1);
    for (const y of [5, 11]) {
      p.rect(c.top, x + 1, y, 15, 1)
        .rect(c.top, x + 1, y, 1, 4)
        .rect(c.dark, x + 1, y + 4, 15, 1)
        .rect(c.dark, x + 4, y + 2, 3, 1)
        .rect(c.dark, x + 11, y + 3, 3, 1)
        .rect(knob, x + 7, y + 2, 3, 1)
        .px(c.line, [x + 7, y + 3], [x + 8, y + 3], [x + 9, y + 3]);
    }
  }
}

/** The lid of a laptop turned to whoever works on it. */
export function laptop(p: Pen, lid = "#aeb9cf", lit = "#dce4f2") {
  p.outlined(lid, "#3a4260", -10, -11, 20, 9)
    .rect(lit, -9, -10, 18, 1)
    .rect("#ffffff", -7, -10, 12, 1)
    .dither(lit, -9, -9, 18, 2)
    .rect("#7f8aa8", -9, -4, 18, 1)
    .rect("#3a4260", -12, -2, 24, 2)
    .rect("#8f9ab6", -11, -2, 22, 1);
}
export function laptopGlow(p: Pen, on: boolean) {
  p.rect(on ? "#5fe0ba" : "#6f7b9b", -1, -8, 3, 3).px(
    on ? "#d9fff0" : lidDot,
    [-1, -8],
  );
  if (on) p.rect("#a8ffe22c", -8, -13, 17, 2);
}
const lidDot = "#8b97b5";

/** Indent, length and color of each line of code. */
const code = [
  [0, 5, 0],
  [2, 7, 1],
  [2, 4, 2],
  [4, 8, 3],
  [4, 5, 0],
  [2, 3, 1],
  [0, 2, 2],
  [0, 9, 3],
  [2, 6, 0],
  [2, 9, 2],
] as const;
const codeInk = ["#6ee7ff", "#ffd166", "#ff86b3", "#7df0a6"];

/** A monitor on its stand, seen from the front. */
export function monitor(p: Pen, w = 20) {
  p.rect("#4a5068", w / 2 - 2, 14, 4, 3)
    .rect("#6e7690", w / 2 - 2, 14, 1, 3)
    .rect("#2a2d42", w / 2 - 5, 17, 10, 1)
    .rect("#59617d", w / 2 - 5, 16, 10, 1)
    .outlined("#141c31", "#262b42", 0, 0, w, 14)
    .rect("#66708e", 2, 0, w - 4, 1);
}
export function monitorGlow(p: Pen, t: number, typing: boolean, w = 20) {
  const scroll = typing ? Math.floor(t * 4) : 0;
  p.rect("#17253f", 1, 1, w - 2, 12).rect("#24395c", 1, 1, w - 2, 1);
  for (let i = 0; i < 5; i++) {
    const [indent, length, color] = code[(i + scroll) % code.length];
    p.rect(codeInk[color], 3 + indent, 3 + i * 2, Math.min(length, w - 7), 1);
  }
  if (Math.floor(t * 2) % 2) p.rect("#ffffff", w - 5, 11, 2, 1);
  p.rect("#7fe8ff26", -2, 2, 2, 11).rect("#7fe8ff26", w, 2, 2, 11);
}

export function mug(p: Pen, body = "#fff8ec", band = "#e8776c") {
  p.outlined(body, "#6b4438", 0, 0, 7, 7)
    .rect("#5b3324", 1, 1, 5, 1)
    .rect(band, 1, 4, 5, 1)
    .rect("#d9c5b4", 5, 2, 1, 4)
    .rect("#6b4438", 7, 2, 2, 1)
    .rect("#6b4438", 8, 3, 1, 2)
    .rect("#6b4438", 7, 5, 1, 1);
}
/** Two wisps that curl up and blink out. */
export function steam(p: Pen, t: number) {
  for (const [x, late] of [
    [2, 0],
    [4, 4],
  ]) {
    const rise = (Math.floor(t * 5) + late) % 9;
    for (let i = 0; i < 3; i++)
      p.rect(
        i === 2 ? "#ffffff70" : "#ffffffd0",
        x + [0, 1, 1, 0][(rise + i) % 4],
        -2 - rise + i,
        1,
        1,
      );
  }
}

export function deskLamp(p: Pen, shadeInk = ["#8f3f35", "#e8776c", "#ffab94"]) {
  p.rect("#fff0a83c", -5, 8, 17, 4)
    .rect("#fff0a83c", -3, 12, 13, 1)
    .rect("#4b3a35", 0, 10, 7, 2)
    .rect("#8d7568", 1, 10, 4, 1)
    .rect("#4b3a35", 3, 3, 1, 7)
    .map(
      -2,
      -4,
      [
        "...####....",
        "..#lbbb#...",
        ".#lbbbbb#..",
        "#lbbbbbbb#.",
        "#lbbbbbbd#.",
        "##########.",
        ".yywwwwyy..",
        "..yyyyyy...",
      ],
      {
        "#": shadeInk[0],
        b: shadeInk[1],
        d: shadeInk[0],
        l: shadeInk[2],
        w: "#fffbe0",
        y: "#ffe28a",
      },
    );
}

/** Layered leaves in one round clump. */
export function foliage(
  p: Pen,
  cx: number,
  cy: number,
  rx: number,
  ry: number,
  [line, dark, base, lit, shine]: string[],
) {
  p.disc(line, cx, cy, rx, ry)
    .disc(dark, cx, cy, rx - 1, ry - 1)
    .disc(base, cx - 1, cy - 2, rx - 3, ry - 3)
    .disc(
      lit,
      cx - Math.round(rx / 4),
      cy - Math.round(ry / 3),
      Math.round(rx / 2),
      Math.round(ry / 2),
    );
  for (let y = -ry + 2; y < ry - 1; y += 2)
    for (let x = -rx + 2; x < rx - 1; x += 3) {
      const n = noise(cx + x, cy + y);
      if ((x / rx) ** 2 + (y / ry) ** 2 > 0.72 || n < 0.35) continue;
      const sun = x / rx + (y / ry) * 1.4;
      const color =
        sun < -0.6
          ? shine
          : sun < 0
            ? n > 0.7
              ? base
              : lit
            : n > 0.6
              ? base
              : dark;
      p.rect(color, cx + x, cy + y, 2, 1).px(color, [cx + x + 1, cy + y + 1]);
    }
}

/** A leafy plant in a terracotta pot, standing at y = 0. */
export function pottedPlant(
  p: Pen,
  pot = ["#7a3a28", "#b85d3c", "#d97f55", "#f3a679"],
) {
  p.rect(shade, -9, -1, 20, 3);
  p.map(
    -13,
    -38,
    [
      "............##............",
      "......##...#hl#...........",
      ".....#hl#..#hll#...##.....",
      "....#hll#.#hlml#..#hl#....",
      "....#lmll##lmll#.#hll#....",
      ".....#lml##lmld##hlml#....",
      ".###..#lm#ddmd##hlmd#.....",
      "#hll##.#ld#dmd#lmmd#..##..",
      "#lmlll##dd#dm#ldmd#.##hl#.",
      ".#dmmll#dd#md#dmd###hlll#.",
      "..##dmml#d#m##md##hllmmd#.",
      "....##dml##m#md##hlmmdd#..",
      "..####.#dl#m#d##lmmdd##...",
      ".#hlll##.#dm#d#ldmd##.....",
      "#hlmmmll##dm##ddd##.###...",
      "#lmdddmmll#mm#d###hhlll#..",
      ".##..##dml#dm###hllmmml#..",
      "....#hh##dl#m##lmmddddd#..",
      "...#hllll#d#m#dmd######...",
      "...#lmmmmd##m#d##.........",
      "....######.#d##...........",
      "...........#d#............",
    ],
    { "#": "#1f5440", h: "#b6e783", l: "#7ccb68", m: "#4fa65a", d: "#2f7d52" },
  );
  const [line, dark, base, lit] = pot;
  p.outlined(base, line, -8, -17, 16, 5)
    .rect(lit, -7, -16, 11, 1)
    .rect(dark, 5, -15, 2, 2)
    .rect(line, -6, -12, 12, 11)
    .rect(line, -5, -1, 10, 1)
    .rect(base, -5, -12, 10, 11)
    .rect(lit, -5, -11, 2, 8)
    .rect(dark, 3, -12, 2, 11)
    .rect(dark, -5, -12, 10, 1)
    .dither(dark, 0, -5, 3, 4);
}

/** A silver bucket of dripping paint with a brush in it, standing at y = 0. */
export function paintBucket(p: Pen) {
  p.rect(shade, -10, -1, 22, 3)
    .rect("#ff6f9c", 8, 0, 5, 2)
    .px("#ffc0d4", [9, 0])
    .rect("#48b9f0", -13, 1, 3, 1);
  p.map(
    -11,
    -26,
    [
      "................###...",
      "...............#yyp#..",
      "..............#yypp#..",
      "..............#yppp#..",
      "..............#ppp#...",
      ".............#tTt#....",
      ".............#tT#.....",
      "............#wW#......",
      "............#wW#......",
      "....#######.#wW####...",
      "..##ppppppy#wWggbbb##.",
      ".#PpppppyyyywWgggbbbb#",
      ".#ppppppyyYygggggbbbb#",
      ".##pppppyyyyggggbbbb##",
      ".#pp##ppyyyygg##bb#b#.",
      ".#pp#s#p#yy#gg#dbb#b#.",
      ".#Pp#Ss#s#y#g#mmbB#b#.",
      ".##p#SSsss#s#smmbb#d#.",
      "..#p#SSssssssssm##d#..",
      "..##LLLLLLLLLLLLLLD#..",
      "..#SSsssssssssssmmd#..",
      "..#SSssssssssssmmdd#..",
      "...#SssssssssssmmD#...",
      "...#LLLLLLLLLLLLDD#...",
      "...#SsssssssssmmmD#...",
      "....##############....",
    ],
    {
      "#": "#3b3553",
      S: "#ffffff",
      s: "#d3dcea",
      m: "#aab6cb",
      d: "#8794ae",
      D: "#76829e",
      L: "#8d99b3",
      p: "#ff6f9c",
      P: "#ffc0d4",
      y: "#ffcf3f",
      Y: "#fff0a8",
      g: "#5fd38a",
      b: "#48b9f0",
      B: "#c0ebff",
      w: "#e3a35f",
      W: "#a8672f",
      t: "#c9d3e4",
      T: "#8794ae",
    },
  );
}
