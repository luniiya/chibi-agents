import type { Look } from "./faces";
import {
  bookOpen,
  box,
  can,
  gamepad,
  glove,
  handset,
  magnifier,
  paddle,
  shades,
  stamper,
  steam,
  tea,
  thumb,
  type Prop,
} from "./handheld";

/**
 * Moods, gestures and little scenes from the office of tungsten-w/clawd-office,
 * redrawn as clips for every sprite. Distances are in cells of the scene
 * canvas, 36 by 32 with the feet on row 28, unless a comment says pixels.
 */
export type Scene = {
  /** The frame being drawn, from 0. */
  i: number;
  /** How far the loop is, from 0 to 1. */
  at: number;
  /** The first row of the body, hat included. */
  top: number;
  /** Pixels in one cell. */
  unit: number;
  head: {
    mouth: number;
    ear: number;
    top: number;
    left: number;
    right: number;
    nub?: number;
  };
  /** The middle column of the sprite, in its own pixels. */
  middle: number;
  heldBox?: Prop;
  /** Rows of palette letters split by "/". */
  stamp: (x: number, y: number, art: string) => void;
  /** A prop at its own resolution, placed in the sprite's own pixels. */
  prop: (art: Prop, x: number, y: number) => void;
  /** The sprite itself at half size, standing on a row. */
  mini: (x: number, feet: number) => void;
};
type Office = {
  label?: string;
  frames: number;
  /** False for events, which play once and then hand back to the state before. */
  loop?: false;
  /** An expression, or eyes closed. Neutral when left out. */
  face?: Look | "closed";
  /** Offsets in cells and a flash of red. Every loop starts at rest. */
  move?: (i: number) => { rise?: number; dx?: number; red?: boolean };
  /** Effects around the body, which stays in front of them. */
  behind?: (s: Scene) => void;
  /** Things held, worn or stood behind. */
  front?: (s: Scene) => void;
};

/** Ink of the letters used by stamps, beside the shared scene colors. */
export const officeColors: Record<string, string> = {
  o: "#f08a35",
  O: "#ffd08a",
  n: "#8a5a34",
  N: "#5d3a20",
  t: "#8fd3ff",
  T: "#5aa9e6",
  d: "#7d8499",
  D: "#a5abc0",
  G: "#3f8a4c",
};

const font: Record<string, string> = {
  A: ".#./#.#/###/#.#/#.#",
  B: "##./#.#/##./#.#/##.",
  H: "#.#/#.#/###/#.#/#.#",
  I: "###/.#./.#./.#./###",
  M: "#.#/###/###/#.#/#.#",
  O: "###/#.#/#.#/#.#/###",
  P: "##./#.#/##./#../#..",
  W: "#.#/#.#/###/###/#.#",
  "!": "#/#/#/./#",
  "?": "##./..#/.#./.../.#.",
};
/** Pixel lettering, centered on a column. */
function say(
  { stamp }: Scene,
  word: string,
  x: number,
  y: number,
  key: string,
) {
  const widths = [...word].map((c) => font[c].indexOf("/"));
  let left = x - (widths.reduce((a, b) => a + b + 1, -1) >> 1);
  [...word].forEach((c, j) => {
    stamp(left, y, font[c].replaceAll("#", key));
    left += widths[j] + 1;
  });
}
const wave = (at: number, turns = 1) => Math.sin(at * turns * Math.PI * 2);
/** Bits rising on alternating sides of the head. They fade by thinning out. */
function rise({ at, top, stamp }: Scene, bits: string[], loops = 1) {
  bits.forEach((bit, j) => {
    const t = (at * loops + j / bits.length) % 1;
    if (t > 0.9) return;
    stamp(
      (j % 2 ? 28 : 5) + Math.sin(t * 7 + j) * 0.8,
      Math.max(0, top + 9 - 12 * t),
      bit,
    );
  });
}
/** Steam or smoke shooting out sideways at ear height. */
function puffs({ at, top, stamp }: Scene, key: string, loops = 2) {
  for (let j = 0; j < 4; j++) {
    const t = (at * loops + j / 4) % 1;
    if (t > 0.85) continue;
    const art = t < 0.5 ? `${key}${key}/${key}${key}` : `${key}`;
    const reach = 1 + t * 6;
    stamp(j % 2 ? 26 + reach : 8 - reach, top + 5 - t * 4, art);
  }
}
/** Drops thrown off to both sides, falling in an arc. */
function drops({ at, stamp }: Scene, y: number, count: number, loops: number) {
  for (let j = 0; j < count; j++) {
    const t = (at * loops + j / count) % 1;
    const x = 2 + t * 6;
    stamp(j % 2 ? 26 + x : 9 - x, y - Math.sin(t * Math.PI) * 4 + t * 8, "t/T");
  }
}
const star = ".y./ywy/.y.";
const beside = ({ head, unit }: Scene) => head.right - unit;

export const office: Record<string, Office> = {
  // Moods
  calm: {
    label: "Tea Break",
    frames: 16,
    face: "closed",
    front: (s) => {
      const cup = s.head.mouth + 2 * s.unit;
      s.prop(tea, s.middle - 3 * s.unit, cup);
      for (const side of [-1, 1]) {
        const t = (s.at + (side === 1 ? 0.5 : 0)) % 1;
        const x = s.middle + side * s.unit - 1;
        s.prop(steam, x, cup - 2 * s.unit - Math.floor(t * 3 * s.unit));
      }
    },
  },
  humming: {
    frames: 16,
    face: "happy",
    move: (i) => ({ dx: [0, 0, 1, 1, 0, 0, -1, -1][i % 8] }),
    behind: (s) => rise(s, [".gg/.g./gg.", ".bbb/.b.b/bb.b", ".vv/.v./vv."]),
  },
  curious: {
    frames: 24,
    face: "surprised",
    // Moves the glass from one side to the other, over the cheeks.
    front: (s) =>
      s.prop(
        magnifier,
        s.middle + Math.round(wave(s.at) * 5 - 2) * s.unit,
        s.head.mouth,
      ),
  },
  worried: {
    frames: 16,
    face: "sad",
    move: (i) => ({ dx: i % 8 === 5 ? 1 : i % 8 === 7 ? -1 : 0 }),
    behind: (s) => {
      drops(s, s.top + 5, 4, 2);
      for (let j = 0; j < 4; j++)
        s.stamp(12 + j * 3, s.top - 3 + ((s.i + j) % 2), "DD");
    },
  },
  irritated: {
    frames: 16,
    face: "annoyed",
    move: (i) => ({ dx: i % 8 === 4 ? 1 : i % 8 === 6 ? -1 : 0 }),
    behind: (s) => {
      puffs(s, "w");
      // The vein pops in time with the shake.
      s.stamp(
        27,
        s.top - 3,
        s.i % 8 < 4 ? "r.r/.../r.r" : "r..r/rr.rr/...../rr.rr/r..r",
      );
    },
  },
  proud: {
    frames: 16,
    face: "smug",
    behind: (s) => {
      const size = Math.abs(((s.i >> 1) % 4) - 2);
      s.stamp(28, s.top - 1, [".y./ywy/.y.", ".../.y./...", "."][size]);
      s.stamp(5, s.top + 5, [".", ".../.y./...", star][size]);
    },
    front: (s) => {
      // On the eyes, between the ears and the mouth.
      const y = Math.round((s.head.ear + s.head.mouth) / 2) - s.unit * 2;
      s.prop(shades[s.i % 8 < 6 ? 0 : 1], s.middle - 5 * s.unit, y);
    },
  },
  puzzled: {
    frames: 24,
    face: "confused",
    behind: (s) => {
      for (let j = 0; j < 3; j++) {
        const a = (s.at + j / 3) * Math.PI * 2;
        s.stamp(
          16.5 + Math.cos(a) * 13,
          Math.max(0, s.top - 1 + Math.sin(a) * 3),
          font["?"].replaceAll("#", "vyb"[j]),
        );
      }
    },
  },
  excited: {
    frames: 16,
    face: "happy",
    move: (i) => ({ rise: [0, 2, 3, 2][i % 4] }),
    behind: (s) => {
      for (let j = 0; j < 6; j++) {
        const a = (j / 6) * Math.PI * 2 + (s.i >> 2) * 0.5;
        const r = 11 + ((s.i + j) % 4);
        s.stamp(
          17 + Math.cos(a) * r,
          16 + Math.sin(a) * (r - 1),
          ".#./###/.#.".replaceAll("#", "ycpg"[j % 4]),
        );
      }
    },
  },
  gloomy: {
    label: "Rain Cloud",
    frames: 16,
    face: "sad",
    behind: (s) => {
      // The puddle grows under the feet, and rain falls on both sides.
      s.stamp(8, 28, "..TTTTTTTTTTTTTTTT../TTTTttTTTTTTTTttTTTT");
      for (let j = 0; j < 8; j++)
        s.stamp(
          j < 4 ? 6 + j : 23 + j,
          6 + ((s.i * 1.5 + j * 5) % 24) * 0.9,
          "t/T",
        );
      s.stamp(
        6 + Math.round(wave(s.at)),
        0,
        "......DDDDD....DDD....../...DDDDDDDDDDDDDDDDDD.../.DDDDDDDDDDDDDDDDDDDDDD./DDDDDDDDDDDDDDDDDDDDDDDD/dddddddddddddddddddddddd/.dddddddddddddddddddddd.",
      );
    },
  },
  furious: {
    frames: 16,
    face: "annoyed",
    move: (i) => ({
      dx: [0, 1, 0, -1][i % 4],
      red: i % 8 > 3,
    }),
    behind: (s) => {
      puffs(s, "w", 4);
      // Flames stand on the head, each with its own flicker.
      for (let j = 0; j < 6; j++) {
        const tall = 4 + ((s.i * 3 + j * 5) % 4) - Math.abs(j - 2.5) / 2;
        for (let y = 0; y < tall; y++)
          s.stamp(12 + j * 2, s.top + 2 - y, y < tall - 3 ? "yy" : "oo");
      }
    },
  },

  // Gestures
  hello: {
    frames: 16,
    loop: false,
    face: "happy",
    behind: (s) => {
      if (s.i % 16 > 2) say(s, "HI!", 6, Math.max(0, s.top - 2), "b");
      s.prop(
        glove[(s.i >> 1) % 2],
        beside(s) + s.unit,
        s.head.ear - 4 * s.unit,
      );
    },
  },
  panicking: {
    label: "Panic",
    frames: 16,
    loop: false,
    face: "surprised",
    move: (i) => ({
      dx: [0, 2, 4, 5, 5, 4, 2, 0, 0, -2, -4, -5, -5, -4, -2, 0][i],
      rise: i % 2,
    }),
    behind: (s) => {
      drops(s, s.top + 4, 6, 4);
      if (s.i % 8 < 5) say(s, "!!", 18, Math.max(0, s.top - 7), "r");
    },
  },
  delegating: {
    frames: 16,
    loop: false,
    behind: (s) => {
      // Two small selves hop out of step, with a line of work to each.
      for (const [x, late] of [
        [1, 0],
        [27, 4],
      ])
        s.mini(x, 28 - [0, 1, 2, 1, 0, 0, 0, 0][(s.i + late) % 8]);
      for (let j = 0; j < 3; j++) {
        const lit = (s.i >> 1) % 4 === j ? "c" : "l";
        s.stamp(8 - j * 2, s.top + 5 + j, lit);
        s.stamp(27 + j * 2, s.top + 5 + j, lit);
      }
    },
  },
  crashing: {
    label: "Error",
    frames: 16,
    loop: false,
    face: "surprised",
    move: (i) => ({ dx: i % 4 === 3 ? 1 : 0, red: i % 8 > 3 }),
    behind: (s) => {
      for (let j = 0; j < 4; j++) {
        const t = (s.at * 2 + j / 4) % 1;
        s.stamp(6 + j - t * 2, s.top + 6 - t * 12, t < 0.6 ? "dd/dd" : "D");
      }
      s.stamp(
        26,
        Math.max(0, s.top - 4),
        s.i % 8 < 4
          ? "...rr.../..rrrr../..rwwr../.rrwwrr./.rrrrrr./rrrwwrrr"
          : "...yy.../..yyyy../..ykky../.yykkyy./.yyyyyy./yyykkyyy",
      );
    },
  },
  petted: {
    label: "Head Pat",
    frames: 16,
    loop: false,
    face: "happy",
    move: (i) => ({ rise: [0, 1, 2, 1, 0, 1, 2, 1][i] ?? 0 }),
    behind: (s) => rise(s, ["r.r/rrr/.r.", "p.p/ppp/.p.", "r.r/rrr/.r."]),
  },
  reading: {
    frames: 24,
    face: "focus",
    front: (s) =>
      s.prop(
        bookOpen[s.i > 19 ? 1 : 0],
        s.middle - 6 * s.unit,
        s.head.mouth + 2 * s.unit,
      ),
  },
  gaming: {
    frames: 16,
    face: "focus",
    behind: (s) => {
      const t = (s.i % 8) / 8;
      s.stamp(28, s.top + 6 - t * 8, "ggg/g.g/ggg");
      s.stamp(5, s.top + 2 - ((s.i + 4) % 8), "r.r/.r./r.r");
    },
    front: (s) =>
      s.prop(
        gamepad[(s.i >> 1) % 2],
        s.middle - 5 * s.unit,
        s.head.mouth + 2 * s.unit,
      ),
  },
  watering: {
    frames: 16,
    face: "happy",
    behind: (s) => {
      // The sprout sways as it drinks.
      s.stamp(29, 25, "nnnnn/.nnn./.nnn.");
      s.stamp(
        29,
        20,
        s.i % 8 < 4
          ? "GG.GG/.GGG./..G../..G../..G.."
          : ".GG.G/..GGG/..G../..G../..G..",
      );
      for (let j = 0; j < 3; j++) {
        const t = (s.at * 4 + j / 3) % 1;
        s.stamp(30 + j, 15 + t * 5, "T");
      }
    },
    front: (s) => s.prop(can, beside(s), s.head.mouth - 2 * s.unit),
  },
  phoning: {
    label: "On the Phone",
    frames: 16,
    face: "wink",
    behind: (s) => {
      const loud = (s.i >> 1) % 4;
      ["b../.b./.b./b..", "b.../.b../..b./..b./.b../b..."]
        .slice(0, loud)
        .forEach((arc, j) => s.stamp(29 + j * 2, s.top + 3 - j, arc));
    },
    front: (s) =>
      s.prop(handset, s.head.right - 2 * s.unit, s.head.ear - s.unit),
  },
  stamping: {
    frames: 16,
    loop: false,
    face: "annoyed",
    front: (s) => {
      // Up, up, then down on the form.
      const y = [0, -2, -4, -4, -4, 0, 0, 0][s.i % 8];
      const low = 24;
      s.stamp(26, low + 2, "wwwwwwww/wwwwwwww");
      if (s.i % 8 > 4) s.stamp(25, low, "r........r/.........");
      s.prop(stamper, beside(s) + 2 * s.unit, s.head.mouth + (4 + y) * s.unit);
    },
  },
  slamming: {
    label: "Table Slam",
    frames: 16,
    loop: false,
    face: "annoyed",
    move: (i) => ({ rise: [0, 0, 2, 4, 4, 0, 0, 0][i % 8] }),
    behind: (s) => {
      if (s.i % 8 < 5) return;
      say(s, "BAM!", 18, Math.max(0, s.top - 7), "y");
    },
    front: (s) => {
      s.stamp(
        3,
        25,
        "O".repeat(30) + "/" + "n".repeat(30) + "/" + "N".repeat(30),
      );
      const hit = (s.i % 8) - 5;
      if (hit < 0) return;
      for (const [x, dy] of [
        [3, 1],
        [6, 3],
        [28, 3],
        [31, 1],
      ])
        s.stamp(x + (x < 18 ? -hit : hit), 24 - dy - hit, hit < 2 ? "OO" : "O");
    },
  },
  fighting: {
    label: "Boxing",
    frames: 16,
    loop: false,
    face: "annoyed",
    move: (i) => ({ dx: [0, 0, 1, 1, 0, 0, -1, -1][i % 8] }),
    behind: (s) => {
      const beat = s.i % 8;
      if (beat === 2 || beat === 3) s.stamp(31, s.top + 5, "y.y/.w./y.y");
      if (beat === 6 || beat === 7) s.stamp(2, s.top + 5, "y.y/.w./y.y");
      if (beat % 4 > 1)
        say(s, s.i < 8 ? "POW!" : "BAM!", 18, Math.max(0, s.top - 7), "o");
    },
    front: (s) => {
      // One glove out, the other one up.
      const beat = s.i % 8;
      const jab = beat === 2 || beat === 3 ? 1 : beat > 5 ? -1 : 0;
      const w = 5 * s.unit;
      // Gloves go on the ends of little side arms, and stay on them for a jab.
      const { nub } = s.head;
      const y = nub ?? s.head.mouth + s.unit;
      const reach = nub === undefined ? 9 : 6;
      s.prop(glove[2], s.middle + (jab > 0 ? reach : 3) * s.unit, y);
      s.prop(glove[3], s.middle - (jab < 0 ? reach : 3) * s.unit - w, y);
    },
  },
  fired: {
    label: "Fired",
    frames: 16,
    loop: false,
    face: "sad",
    move: (i) => ({ rise: i % 8 === 4 ? 1 : 0 }),
    behind: (s) => {
      drops(s, s.top + 6, 6, 3);
      s.stamp(10, 28, "..TTTTTTTTTTTT../TTTttTTTTTTttTTT");
    },
    front: (s) => {
      if (s.heldBox) s.prop(s.heldBox, s.middle - 6, s.head.mouth);
      else s.prop(box, s.middle - 5 * s.unit, s.head.mouth + 2 * s.unit);
    },
  },
  table_tennis: {
    label: "Ping-Pong",
    frames: 16,
    face: "focus",
    behind: (s) => {
      // The ball leaves on the right and comes back to the paddle.
      const t = s.at * 2;
      const away = t < 1 ? t : 2 - t;
      s.stamp(28 + away * 6, 17 - Math.sin(away * Math.PI) * 9, "ww/ww");
    },
    front: (s) =>
      s.prop(
        paddle,
        beside(s) + (s.i < 2 || s.i > 14 ? s.unit : 0),
        s.head.mouth - s.unit,
      ),
  },

  // Scenes of the capybara
  bathing: {
    label: "Hot Bath",
    frames: 16,
    face: "closed",
    behind: (s) => rise(s, ["w./.w/.w/w.", ".w/w./w./.w", "w./.w/w.", "."]),
    front: (s) => {
      const crest = s.i % 8 < 4 ? "tttTTTTtttTTTT" : "TTTTtttTTTTttt";
      s.stamp(5, 21, (crest + crest).slice(1, 27) + "/" + "T".repeat(26));
      s.stamp(
        4,
        23,
        ["O", "n", "n", "N", "n"].map((k) => k.repeat(28)).join("/"),
      );
      s.stamp(8, 19 + (s.i % 8 < 4 ? 0 : 1), ".G./ooo/ooo");
    },
  },
  deploying: {
    label: "Deploy",
    frames: 16,
    loop: false,
    face: "happy",
    behind: (s) => {
      // Sits on its pad, then leaves through the top of the canvas.
      const gone = Math.max(0, s.i - 4);
      const y = 17 - gone * gone * 0.35;
      s.stamp(28, y, "..r../.rrr./.www./.wbw./.www./rwwwr/r.w.r");
      s.stamp(29, y + 7, s.i % 2 ? "oyo/.o." : "yoy/oyo/.o.");
      for (let j = 0; j < 4 && s.i > 3; j++)
        s.stamp(25 + j * 3 - (s.i % 2), 27 - ((s.i + j) % 3), "DD/DD");
    },
  },
  debugging: {
    label: "A Bug!",
    frames: 16,
    loop: false,
    face: "surprised",
    move: (i) => ({ rise: i === 8 || i === 9 ? 2 : i === 10 ? 1 : 0 }),
    behind: (s) => {
      const legs = s.i % 2 ? "k.k.k" : ".k.k.";
      // It walks up to the character, then thinks better of it.
      const x = s.i < 8 ? 31 - s.i * 0.6 : 26 + (s.i - 8) * 1.3;
      s.stamp(x, 24, ".k.k./ggggg/gkgkg/ggggg/" + legs);
      if (s.i > 7 && s.i < 14) say(s, "!", 28, Math.max(0, s.top - 1), "r");
    },
  },
  rubber_duck: {
    label: "Rubber Duck",
    frames: 16,
    loop: false,
    behind: (s) => {
      const nod = s.i % 8 < 4 ? 0 : 1;
      s.stamp(27, 22 + nod, "..yyy./..yky./ooyyy.");
      s.stamp(27, 25, "..yyyy.y/..yyyyyy/...yyyy.");
      if (nod) s.stamp(28, 16, "k.k./.k../k.k.".replaceAll("k", "l"));
      const dots = (s.i >> 2) % 4;
      for (let j = 0; j < dots; j++) s.stamp(4 + j * 3, s.top + 1, "vv/vv");
    },
  },
  approved: {
    label: "LGTM",
    frames: 16,
    loop: false,
    face: "wink",
    behind: (s) => {
      const pop = Math.min(3, s.i);
      s.stamp(
        2,
        s.top + 6 - pop,
        "......gg/.....gg./gg..gg../.gggg.../..gg....",
      );
      if (s.i % 8 > 4) s.stamp(31, s.top, star);
      s.prop(
        thumb,
        beside(s) + s.unit,
        s.head.mouth - (s.i % 8 < 4 ? 2 : 3) * s.unit,
      );
    },
  },
};

export const officeIds = Object.keys(office);
/** Clips that draw something in front of the body. */
export const officeHeld = officeIds.filter((id) => office[id].front);
