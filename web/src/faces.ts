import type { Sprite } from "../../scripts/schema";
import { inkFor } from "./accessories";

/** Expressions beside Neutral, which is the native idle. */
export const emotions = [
  "happy",
  "shy",
  "wink",
  "sleepy",
  "surprised",
  "annoyed",
  "sad",
  "smug",
  "confused",
] as const;
type Emotion = (typeof emotions)[number];
/** Eyes lowered to the left, then to the right, for sprites that work with their eyes. */
export type Look = Emotion | "focus" | "focus2";

/** Rows of palette keys split by "/", drawn from a column and row. "." keeps what is there. */
type Patch = readonly [x: number, y: number, rows: string];
type Face = {
  /** The idle rows with eyes and mouth wiped off. */
  bare: (sprite: Sprite, keys: Record<string, string>) => string[];
  /** Where to read a palette key, for sprites that share art but not keys. */
  keys?: Record<string, readonly [x: number, y: number]>;
  /** Colors the sprite has no palette key for, by the digit used in patches. */
  inks?: Record<string, string>;
  looks: Record<Emotion, Patch[]> & Partial<Record<Look, Patch[]>>;
  /** What moves on the second frame, on top of the first. Mostly a blink. */
  then: Record<Emotion, Patch[]>;
};

function paint(rows: string[], patches: readonly Patch[]) {
  const grid = rows.map((row) => [...row]);
  for (const [x, y, art] of patches)
    art.split("/").forEach((row, dy) =>
      [...row].forEach((key, dx) => {
        if (key !== "." && grid[y + dy]?.[x + dx] !== undefined)
          grid[y + dy][x + dx] = key;
      }),
    );
  return grid.map((row) => row.join(""));
}
/** Repaints some keys inside a box, such as eye ink back to skin. */
function wipe(
  rows: string[],
  [left, top, right, bottom]: readonly number[],
  swap: Record<string, string>,
) {
  return rows.map((row, y) =>
    y < top || y > bottom
      ? row
      : [...row]
          .map((k, x) => (x < left || x > right ? k : (swap[k] ?? k)))
          .join(""),
  );
}
const mirrored = (art: string) =>
  art
    .split("/")
    .map((row) => [...row].reverse().join(""))
    .join("/");

/*
 * Pastel chibis share one face: two eyes, 5 wide and 5 tall, mirrored around
 * the nose, with blush below and a small mouth.
 */
const lids = {
  open: ".DDDD/DEEeE/.EGGe/.eGea/.atGt",
  shut: "...../...../...../SDDDS/.....",
  arch: "...../...../.DDD./D...D/.....",
  sleepy: "...../...../...DD/DDDea/.atGt",
  wide: ".DDDD/DGGGG/.GEeG/.GeaG/.vGGv",
  annoyed: "DDD../..DDD/.EeED/.eGea/.....",
  sad: "...DD/.DD../DEEEe/.EGGa/.tGGt",
  smug: "...../...../DDDDD/.GEGe/.Gaat",
  smugRight: "...../...../DDDDD/GEGe./Gaat.",
  aside: "...../DDDDD/.GEGe/.GEea/.Gaat",
  asideRight: "...../DDDDD/GEGe./GEea./Gaat.",
  raised: "DDDD./...../DEEeE/.EGGe/.atGt",
  squint: "...../...../DDDDD/.eGea/.DDD.",
};
function pastel(left: number): Face {
  const eyes = (l: string, r = mirrored(l)): Patch[] => [
    [left, 14, l],
    [left + 10, 14, r],
  ];
  const mouth = (art: string): Patch => [left + 5, 19, art];
  const blush = (l: string): Patch[] => [
    [left, 18, l],
    [left + 12, 18, mirrored(l)],
  ];
  const plain = mouth("..../.rr.");
  const shut = "SSSSS/SSSSS/.SSSS/SDDDS/.SSSS";
  const closed = eyes(shut);
  // Brows stay up while the eyes blink.
  const under = (top: string) => eyes(top + "/.SSSS/SDDDS/.SSSS");
  return {
    inks: { "1": "#8fd8ff" },
    bare: ({ frames }) =>
      wipe(
        wipe(frames.idle2, [left, 17, left + 14, 17], { L: "S", D: "S" }),
        [left + 4, 20, left + 10, 21],
        { r: "S", p: "S" },
      ),
    looks: {
      happy: [...eyes(lids.arch), ...blush(".../PPP"), mouth("rRRr/.rr.")],
      shy: [
        ...eyes(lids.aside, lids.asideRight),
        ...blush("PP./PPPP"),
        mouth("..../.r.."),
      ],
      wink: [...eyes(lids.open, lids.arch), mouth("r..r/.rr.")],
      sleepy: [...eyes(lids.sleepy), mouth("..../.RR.")],
      surprised: [...eyes(lids.wide), mouth(".RR./.RR.")],
      annoyed: [...eyes(lids.annoyed), mouth("..../rrrr")],
      sad: [
        ...eyes(lids.sad),
        [left + 1, 19, "G/1"],
        [left + 13, 19, "G/1"],
        mouth(".rr./r..r"),
      ],
      smug: [...eyes(lids.smug, lids.smugRight), mouth("...r/rrr.")],
      confused: [
        ...eyes(lids.raised, mirrored(lids.squint)),
        mouth("..rr/rr.."),
      ],
      focus: [...eyes(lids.aside, lids.asideRight), plain],
      focus2: [...eyes(mirrored(lids.asideRight), mirrored(lids.aside)), plain],
    },
    then: {
      happy: blush("PP./"),
      shy: closed,
      wink: eyes(lids.open, "DDDD./EeEED/eGGE./aeGe./tGta."),
      sleepy: closed,
      surprised: closed,
      annoyed: under("DDD../SSDDD"),
      sad: under("...DD/.DD.."),
      smug: closed,
      confused: under("DDDD./SSSSS"),
    },
  };
}

/* Classic faces are a handful of pixels, so each is drawn whole. */
const pip: Face = {
  bare: ({ frames }) => wipe(frames.idle, [3, 5, 12, 9], { B: "A" }),
  inks: { "1": "#f29a90", "2": "#8fdcff", "3": "#fff4ea" },
  looks: {
    happy: [[3, 6, "..B....B../.B.B..B.B./11......11"]],
    shy: [[3, 6, "...B....B./...B....B./111....111"]],
    wink: [[3, 6, "..B......./..B...BBB./.........."]],
    // Heavy lids over half-open eyes, with tired lines under them.
    sleepy: [[3, 7, ".BBB..BBB./..B....B../.CC....CC."]],
    surprised: [
      [3, 5, ".BB....BB./.3B....3B./.BB....BB./........../....BB...."],
    ],
    annoyed: [[3, 6, ".BB....BB./..BB..BB.."]],
    sad: [[3, 6, "..BB..BB../.BB....BB./.2......2."]],
    smug: [[3, 6, ".BBB..BBB./...B....B."]],
    confused: [[3, 5, ".BB......./........../..B...BBB./..B......."]],
  },
  then: {
    happy: [[3, 8, "111....111"]],
    shy: [[3, 6, "...A....A./..BB...BB."]],
    wink: [[3, 6, "..B....B../..B...ABA."]],
    sleepy: [[3, 7, ".AAA..AAA./.BBB..BBB."]],
    surprised: [[3, 5, ".AA....AA./.AA....AA."]],
    annoyed: [[3, 6, ".AA....AA./.BBB..BBB."]],
    sad: [[3, 6, "..AA..AA../.BBB..BBB."]],
    smug: [[3, 6, ".AAA..AAA./.BBB..BBB."]],
    confused: [[3, 7, "..A......./.BBB......"]],
  },
};
const codex: Face = {
  bare: ({ frames }) => wipe(frames.idle, [3, 4, 12, 8], { E: "D" }),
  inks: { "1": "#ff7fa8", "2": "#a8c4ff" },
  looks: {
    happy: [[3, 5, "..E....E../.E.E..E.E./1........1/...EEEE..."]],
    shy: [[3, 5, "...E....E./...E....E./11......11/....EE...."]],
    wink: [[3, 5, "..E.....E./..E....E../..E.....E./....EE...."]],
    sleepy: [[3, 6, ".EEE..EEE./..E....E.."]],
    surprised: [
      [3, 4, ".EEE..EEE./.E.E..E.E./.E.E..E.E./.EEE..EEE./....EE...."],
    ],
    annoyed: [[3, 5, ".E......E./..EE..EE../........../...EEEE..."]],
    sad: [[3, 5, "...E..E.../.EE....EE./.2..EE..2./.2.E..E.2."]],
    smug: [[3, 5, ".EEE..EEE./...E....E./........../....EEE..."]],
    confused: [
      [3, 4, ".EEE....../.E.E....../.E.E..EEE./.EEE....../....EE...."],
    ],
  },
  then: {
    happy: [[3, 7, "11......11"]],
    shy: [[3, 5, "...D....D./..EE...EE."]],
    wink: [[3, 5, "..E....ED./..E....E../..E....ED."]],
    sleepy: [[3, 6, ".DDD..DDD./.EEE..EEE."]],
    surprised: [[3, 4, ".DDD..DDD./.DDD..DDD./.EEE..EEE./.DDD..DDD."]],
    annoyed: [[3, 5, ".D......D./.EEE..EEE."]],
    sad: [[3, 5, "...D..D.../.EEE..EEE."]],
    smug: [[3, 5, ".DDD..DDD./.EEE..EEE."]],
    confused: [[3, 4, ".DDD....../.DDD....../.EEE....../.DDD......"]],
  },
};
const opencode: Face = {
  bare: ({ frames }) => wipe(frames.idle, [4, 3, 11, 7], { F: "E", G: "E" }),
  inks: { "1": "#ff8fb0", "2": "#6cb8ff" },
  looks: {
    happy: [[4, 4, ".G....G./G.G..G.G/1......1/...GG..."]],
    shy: [[4, 4, "..F....F/.GG...GG/11....11/........"]],
    wink: [[4, 4, ".FF....G/.GG...G./.GG....G"]],
    sleepy: [[4, 5, "JJJ..JJJ/.GG..GG."]],
    surprised: [[4, 3, "FFF..FFF/F.F..F.F/G.G..G.G/GGG..GGG/...GG..."]],
    annoyed: [[4, 4, "GG....GG/.GG..GG./......../..GGGG.."]],
    sad: [[4, 4, "..G..G../GG....GG/2..GG..2/2.G..G.2"]],
    smug: [[4, 4, "GGG..GGG/.FG...FG/......../...GGG.."]],
    confused: [[4, 3, ".FF...../.GG...../.GG..GGG/......../...GG..."]],
  },
  then: {
    happy: [[4, 6, "11....11"]],
    shy: [[4, 4, "..E....E"]],
    wink: [[4, 4, ".FF..FFE/.GG..GGE/.GG..GGE"]],
    sleepy: [[4, 5, "EEE..EEE/JJJ..JJJ"]],
    surprised: [[4, 3, "EEE..EEE/EEE..EEE/GGG..GGG/EEE..EEE"]],
    annoyed: [[4, 4, "EE....EE/GGG..GGG"]],
    sad: [[4, 4, "..E..E../GGG..GGG"]],
    smug: [[4, 4, "EEE..EEE/GGG..GGG"]],
    confused: [[4, 3, ".EE...../.EE...../GGG....."]],
  },
};
const grok: Face = {
  bare: ({ frames }) => wipe(frames.idle, [3, 4, 12, 9], { C: "B" }),
  inks: { "1": "#d9628a", "2": "#7cc8ff" },
  looks: {
    happy: [[3, 6, "..C....C../.CCC..CCC./.C.C..C.C./11......11"]],
    shy: [[3, 6, "...CC...CC/...CC...CC/...CC...CC/111...111."]],
    wink: [[3, 5, "..CC....../..CC....../..CC..CCC./..CC......"]],
    sleepy: [[3, 7, ".CCCC.CCCC/..CC...CC."]],
    surprised: [
      [
        3,
        4,
        ".CCC..CCC./.CCC..CCC./.CBC..CBC./.CCC..CCC./.CCC..CCC./........../....CC....",
      ],
    ],
    annoyed: [[3, 5, ".C......C./.CCC..CCC./..CC..CC.."]],
    sad: [
      [
        3,
        5,
        "...C..C.../.CCC..CCC./.CC....CC./.CC....CC./.2......2./.2......2.",
      ],
    ],
    smug: [[3, 6, ".CCC..CCC./..CC...CC./........../.....CC.../...CC....."]],
    confused: [[3, 4, ".CC......./.CC......./.CC......./.CC...CCC."]],
  },
  then: {
    happy: [[3, 9, "111....111"]],
    shy: [[3, 6, "...BB...BB/...CC...CC/...BB...BB"]],
    wink: [[3, 5, "......CC../......CC../......CCB./......CC.."]],
    sleepy: [[3, 7, ".BBBB.BBBB/.CCCC.CCCC"]],
    surprised: [
      [3, 4, ".BBB..BBB./.BBB..BBB./.CCC..CCC./.BBB..BBB./.BBB..BBB."],
    ],
    annoyed: [[3, 5, ".B......B./.BBB..BBB./.CCC..CCC."]],
    sad: [[3, 5, "...B..B.../.BBB..BBB./.CCC..CCC./.BB....BB."]],
    smug: [[3, 6, ".BBB..BBB./.CCC..CCC."]],
    confused: [[3, 4, ".BB......./.BB......./.CC......./.BB......."]],
  },
};
/** One big eye. */
const gemini: Face = {
  bare: ({ frames }) => wipe(frames.idle, [5, 5, 10, 9], { B: "W", b: "W" }),
  inks: { "1": "#ff5c8a", P: "#ff83a2" },
  looks: {
    happy: [
      [5, 7, ".bbbb./b....b"],
      [4, 9, "11....11/11....11"],
    ],
    shy: [
      [5, 7, "..BBBB/..BWBB/..bbb."],
      [4, 9, "11....11/11....11"],
    ],
    wink: [[5, 6, "...bb./.bb.../...bb."]],
    sleepy: [[5, 7, "bbbbbb/.BWBB./..bb.."]],
    surprised: [[5, 7, "..BB../..bb.."]],
    annoyed: [[5, 5, ".A..A./AAAAAA/.BWBB./..bb.."]],
    sad: [
      [5, 5, "..AA../AA..AA/.BWBB./.BBWB./.WBBW."],
      [4, 9, "B......B/W......W"],
    ],
    smug: [[5, 6, "AAAAAA/...BWB/...BBB"]],
    confused: [[5, 5, ".AA.../...AAA/.BWB../.BBB../..bb.."]],
  },
  then: {
    happy: [[4, 9, "PP....PP"]],
    shy: [[5, 7, "..WWWW/.bbbbb/..WWW."]],
    wink: [[5, 6, ".BBBB./.BWBB./.BBBB./..bb.."]],
    sleepy: [[5, 7, "WWWWWW/bbbbbb/..WW.."]],
    surprised: [[5, 7, "..WW../.bbbb."]],
    annoyed: [[5, 7, ".WWWW./.bbbb./..WW.."]],
    sad: [[5, 7, ".WWWW./.bbbb./.WWWW."]],
    smug: [[5, 7, "...WWW/.bbbbb"]],
    confused: [[5, 7, ".WWW../.bbbb./..WW.."]],
  },
};
/** The capybara, in every outfit. */
const capybara: Face = (() => {
  // E is the eye ink: the outline on most outfits, red on Unsensored.
  const eyes = (l: string, r = mirrored(l)): Patch[] => [
    [6, 11, l.replaceAll("A", "E")],
    [20, 11, r.replaceAll("A", "E")],
  ];
  const cheeks = (l: string): Patch[] => [
    [5, 16, l],
    [23, 16, mirrored(l)],
  ];
  const mouth = (art: string): Patch => [13, 16, art];
  const line = "....../.BBBB./.BBBB./.AAAA.";
  const shut = eyes(line);
  const frown = mouth("..AA../..AA../.A..A.");
  const smile = mouth("..AA../A.AA.A/.A..A.");
  return {
    // Outfits have their own palettes, so the fur is known by its place.
    keys: { A: [11, 17], B: [10, 17], C: [12, 17], E: [7, 12] },
    inks: { "1": "#ffffff", "2": "#8fd8ff", "3": "#d19c80" },
    bare: ({ frames }, { A, B, C, E }) =>
      [
        [7, 12, 10, 14],
        [21, 12, 24, 14],
      ]
        .reduce((rows, box) => wipe(rows, box, { [A]: B, [E]: B }), frames.idle)
        .map((row, y) =>
          y < 16 || y > 18
            ? row
            : row.slice(0, 13) + C.repeat(6) + row.slice(19),
        ),
    looks: {
      happy: [
        ...eyes("....../..AA../.A..A./A....A"),
        ...cheeks(".333/3333"),
        smile,
      ],
      shy: [
        ...eyes("....../.AAAA./.11AA./..AA..", "....../.AAAA./.11AA./..AA.."),
        ...cheeks("3333/3333/.33."),
        mouth("....../..AA.."),
      ],
      wink: [
        ...eyes("....../.AAAA./.A1AA./..AA..", "....../..AA../.A..A."),
        smile,
      ],
      sleepy: [...eyes("....../....../.AAAA./..1A../..AA.."), frown],
      surprised: [
        ...eyes("....../..AA../.A1AA./.AAAA./..AA.."),
        mouth("....../..AA../..AA.."),
      ],
      annoyed: [
        ...eyes("AA..../.AAA../...AAA/.1AA../....."),
        mouth("....../....../.AAAA."),
      ],
      sad: [
        ...eyes("...AA./.AA.../....../.A1AA./..AA.."),
        [7, 17, "2/2"],
        [24, 17, "2/2"],
        frown,
      ],
      smug: [
        ...eyes("....../....../.AAAA./..1AA.", "....../....../.AAAA./..1AA."),
        mouth("..AA../..AA.A/.AAAA."),
      ],
      confused: [
        ...eyes(
          ".AAAA./....../.AAAA./.1AA1./..AA..",
          "....../....../....../.AAAA./..AA..",
        ),
        mouth("....../.A.A../A.A.A."),
      ],
    },
    then: {
      happy: [...cheeks(".333/3333/.33."), mouth("..AA../A.AA.A/.AAAA.")],
      shy: shut,
      wink: eyes("....../.AAAA./.A1AA./..AA..", "....../.AAAA./.AA1A./.BAAB."),
      sleepy: eyes("....../....../.BBBB./.AAAA./.BBBB."),
      surprised: eyes(line + "/.BBBB."),
      annoyed: eyes("AA..../.AAA../...AAA/.AAA.."),
      sad: eyes("...AA./.AA.../....../.AAAA./.BBBB."),
      smug: eyes("....../....../.BBBB./.AAAA."),
      confused: eyes(".AAAA./....../.BBBB./.AAAA./.BBBB.", "......"),
    },
  };
})();

// Both gradient mascots have a clean rear view with the same silhouette.
function gradientFace(left: number, right: number): Face {
  const eyes = (a: string, b = mirrored(a)): Patch[] => [
    [left, 5, a],
    [right, 5, b],
  ];
  const smile: Patch = [6, 9, "k..k/.kk."];
  const shut = eyes(".../.../kkk");
  return {
    bare: ({ frames }) => frames.idle_up,
    inks: { "1": "#ff8b99" },
    looks: {
      happy: [...eyes(".../.k./k.k"), smile],
      shy: [...eyes(".../k../k.."), [4, 8, "11....11"], [7, 9, "kk"]],
      wink: [...eyes(".../kk./kk.", ".../.../kkk"), smile],
      sleepy: [...shut, [7, 9, "kk"]],
      surprised: [...eyes("kk./kk./kk."), [7, 9, "kk/kk"]],
      annoyed: [...eyes("k../.kk/.k."), [6, 9, "kkkk"]],
      sad: [...eyes("..k/.k./.k."), [6, 9, ".kk./k..k"]],
      smug: [...eyes(".../kkk/.k."), [7, 9, "..k/kk."]],
      confused: [...eyes("kkk/.../.k.", ".../.kk/.kk"), [7, 9, ".k/k."]],
    },
    then: {
      happy: shut,
      shy: shut,
      wink: [[7, 8, "kk"]],
      sleepy: [[7, 10, "kk"]],
      surprised: [[6, 10, "kkkk"]],
      annoyed: [[7, 10, "kk"]],
      sad: [[left, 8, ".1./.1."]],
      smug: [[6, 10, "k"]],
      confused: [[6, 10, "k"]],
    },
  };
}

const classics: Record<string, Face> = {
  "claude-classic": pip,
  "codex-classic": codex,
  "gemini-classic": gemini,
  "opencode-classic": opencode,
  "grok-classic": grok,
  "qwen-classic": capybara,
};
const chibi = pastel(8);
const chibiLeft = pastel(5);

/** Contributed sprites with an unknown face have none, and keep to Neutral. */
export function faceOf({ id, frames }: Sprite): Face | undefined {
  const family = Object.keys(classics).find(
    (base) => id === base || id.startsWith(base + "-"),
  );
  if (family) return classics[family];
  if (!frames.idle2) return;
  // Pastel chibis are told by their left eye, wherever it was drawn.
  if (frames.idle[16]?.startsWith("EGGe", 9)) return chibi;
  if (frames.idle[16]?.startsWith("EGGe", 6)) return chibiLeft;
}

/** The two frames of an expression, or of a pair of looks, on the idle body. */
export function expressions(sprite: Sprite, ids: readonly Look[]) {
  const face = faceOf(sprite);
  const palette = { ...sprite.palette };
  const frames: Sprite["frames"] = {};
  if (!face) return { palette, frames };
  const ink = inkFor(palette);
  const keys: Record<string, string> = {};
  for (const [key, color] of Object.entries(face.inks ?? {}))
    keys[key] = ink(color);
  for (const [key, [x, y]] of Object.entries(face.keys ?? {}))
    keys[key] = sprite.frames.idle[y][x];
  const dyed = (patches: Patch[] = []) =>
    patches.map(([x, y, art]): Patch => [
      x,
      y,
      art.replace(/\w/g, (k) => keys[k] ?? k),
    ]);
  const bare = face.bare(sprite, keys);
  for (const id of ids) {
    if (id.startsWith("focus")) {
      if (face.looks[id]) frames[id] = paint(bare, dyed(face.looks[id]));
      continue;
    }
    const first = paint(bare, dyed(face.looks[id]));
    frames[id + "1"] = first;
    frames[id + "2"] = paint(first, dyed(face.then[id as Emotion]));
  }
  return { palette, frames };
}
