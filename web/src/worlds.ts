import type { Room } from "./play";
import { noise, type Pen } from "./pen";
import {
  birch,
  chairBack,
  deskBody,
  deskLamp,
  deskTop,
  foliage,
  laptop,
  laptopGlow,
  monitor,
  monitorGlow,
  mug,
  oak,
  pad,
  pillow,
  pottedPlant,
  sofaBack,
  sofaFront,
  steam,
  throwBlanket,
  walnut,
  type Fabric,
  type Timber,
} from "./furniture";
import {
  beatGlow,
  bento,
  cake,
  equalizer,
  kitStage,
  latte,
  manual,
  saucer,
  shelfKit,
  turntables,
} from "./props";

export const worlds = [
  { id: "office", name: "Cozy Office" },
  { id: "field", name: "Sunny Field" },
  { id: "ikea", name: "IKEA Showroom" },
  { id: "cafe", name: "Late-Night Café" },
  { id: "rooftop", name: "Lo-Fi Rooftop" },
] as const;
export type WorldId = (typeof worlds)[number]["id"];
export const parseWorld = (saved?: string | null): WorldId =>
  worlds.find((w) => w.id === saved)?.id ?? "office";

/** A world, from the far sky to what stands in front of a seated character. */
export type Scene = {
  shadow: string;
  /** Dims the art in dark mode. Night scenes are dark enough already. */
  dusk?: string;
  /** Still layers, drawn once and kept. */
  sky?: (p: Pen, room: Room) => void;
  back: (p: Pen, room: Room) => void;
  behind: (p: Pen, room: Room) => void;
  front: (p: Pen, room: Room) => void;
  /** Moving parts, `t` in seconds. */
  drift?: (p: Pen, room: Room, t: number) => void;
  glow?: (p: Pen, room: Room, t: number) => void;
  live: (p: Pen, room: Room, t: number, busy: boolean) => void;
};

const deskAt = (p: Pen, room: Room) =>
  p.at(room.spots.desk.seat.x, room.spots.desk.seat.y);
const couchAt = (p: Pen, room: Room) =>
  p.at(room.spots.couch.seat.x, room.spots.couch.seat.y);
const middle = (room: Room) =>
  Math.round((room.spots.desk.seat.x + room.spots.couch.seat.x) / 2);

const cloudArt = [
  "......wwww..........",
  "....wwwwwwww..ww....",
  "..wwwwwwwwwwwwwwww..",
  ".wwwwwwwwwwwwwwwwwww",
  "wwwwwwwwwwwwwwwwwwww",
  ".ssswwwsssswwwssss..",
];
function cloud(p: Pen, x: number, y: number, small = false) {
  p.at(x, y).map(
    0,
    0,
    small ? cloudArt.slice(1, 6).map((r) => r.slice(3, 16)) : cloudArt,
    {
      w: "#ffffff",
      s: "#d5ecfb",
    },
  );
}
/** Drifts across `span` pixels and comes back around. */
const wrap = (x: number, span: number) => ((x % span) + span) % span;

/** Boards with staggered joints, grain and the odd knot. */
function boards(
  p: Pen,
  { w, h, wall }: Room,
  [base, alt, seam, lit, grain]: string[],
) {
  p.rect(base, 0, wall, w, h - wall);
  for (let y = wall, row = 0; y < h; y += 10, row++) {
    for (let x = -((row * 23) % 56), i = 0; x < w; x += 56, i++) {
      if (noise(i, row) > 0.55) p.rect(alt, x, y, 56, 10);
      const g = Math.floor(noise(row, i) * 20);
      p.rect(seam, x, y, 1, 10)
        .rect(grain, x + 5 + g, y + 4, 10 + g, 1)
        .rect(grain, x + 12 + g, y + 5, 6, 1)
        .rect(lit, x + 30 - g, y + 7, 15, 1);
      if (noise(i + 9, row) > 0.8)
        p.rect(grain, x + 40, y + 3, 4, 3).rect(seam, x + 41, y + 4, 2, 1);
    }
    p.rect(seam, 0, y, w, 1).rect(lit, 0, y + 1, w, 1);
  }
}

/** A woven rug with a fringe at both ends. */
function rug(p: Pen, room: Room, [line, edge, base, weave, a, b]: string[]) {
  const w = Math.min(120, 2 * Math.round(room.w * 0.27));
  const h = Math.min(
    64,
    Math.max(26, Math.round((room.floor - room.wall) * 0.3)),
  );
  const x = Math.round(room.w / 2) - w / 2;
  const y = Math.round(room.wall + (room.floor - room.wall) * 0.52);
  const q = p.at(x, y);
  q.rect("#2a183024", 1, h, w, 2);
  for (let i = 1; i < h - 1; i += 2)
    q.rect(base, -4, i, 4, 1)
      .rect(base, w, i, 4, 1)
      .rect(line, -4, i, 1, 1)
      .rect(line, w + 3, i, 1, 1);
  q.rect(line, 0, 0, w, h)
    .rect(edge, 1, 1, w - 2, h - 2)
    .rect(base, 5, 4, w - 10, h - 8);
  for (let i = 3; i < h - 3; i += 2) q.rect(weave, 5, i + 1, w - 10, 1);
  q.dither(base, 5, 4, w - 10, h - 8);
  for (const i of [2, w - 3])
    for (let j = 3; j < h - 3; j += 4) q.rect(base, i, j, 1, 2);
  // Rows of diamonds around the center, small stitches along both long sides.
  const across = Math.floor((w / 2 - 12) / 14);
  const down = Math.floor((h / 2 - 11) / 14);
  for (let row = -down; row <= down; row++)
    for (let col = -across; col <= across; col++)
      for (let d = -4; d <= 4; d++) {
        const cx = w / 2 + col * 14,
          y = Math.floor(h / 2) + row * 14 + d,
          reach = 4 - Math.abs(d);
        q.rect(row % 2 ? b : a, cx - reach, y, reach * 2 + 1, 1);
        if (reach > 1)
          q.rect(row % 2 ? a : b, cx - reach + 2, y, reach * 2 - 3, 1);
      }
  for (let i = 8; i < w - 8; i += 4)
    q.rect(b, i, 6, 2, 1).rect(b, i, h - 7, 2, 1);
}

function pictureFrame(
  p: Pen,
  w: number,
  h: number,
  wood: Timber,
  paint: (q: Pen) => void,
) {
  p.rect("#2a183026", 1, h, w, 2)
    .rect(wood.line, 0, 0, w, h)
    .rect(wood.top, 1, 1, w - 2, h - 2)
    .rect(wood.shine, 1, 1, w - 2, 1)
    .rect("#fffaf0", 2, 2, w - 4, h - 4);
  paint(p.at(3, 3));
}

const spines = [
  "#e8776c",
  "#f2b45a",
  "#6fb58a",
  "#5b7fc4",
  "#fff0d4",
  "#a583c9",
];
function bookShelf(p: Pen, w: number, wood: Timber, seed: number) {
  for (let x = 3, i = 0; x < w - 8; i++) {
    const n = noise(i, seed);
    const wide = n > 0.6 ? 4 : 3;
    const tall = 9 + Math.floor(n * 5);
    if (n < 0.14) {
      x += 3;
      continue;
    }
    const color = spines[Math.floor(noise(seed, i) * spines.length)];
    p.rect(color, x, -tall, wide, tall)
      .rect("#ffffff50", x, -tall, 1, tall)
      .rect("#00000030", x + wide - 1, -tall, 1, tall)
      .rect("#ffffffa0", x, -tall + 3, wide, 1);
    x += wide;
  }
  p.rect(wood.line, 0, 0, w, 4)
    .rect(wood.lit, 1, 0, w - 2, 1)
    .rect(wood.top, 1, 1, w - 2, 2)
    .rect(wood.dark, 4, 4, 2, 3)
    .rect(wood.dark, w - 6, 4, 2, 3)
    .rect("#2a183020", 2, 4, w - 2, 1);
}

/* Cozy Office */

const violet: Fabric = {
  line: "#343c6b",
  deep: "#46528a",
  dark: "#5866a6",
  base: "#7383c2",
  lit: "#8c9bd6",
  shine: "#b9c5f0",
};
const officeWindow = (room: Room) => ({
  x: middle(room) - 22,
  y: Math.max(2, room.wall - 54),
});
const office: Scene = {
  shadow: "#532d2038",
  dusk: "#3a225a34",
  sky(p, room) {
    const { x, y } = officeWindow(room);
    p.rect("#8fd0f8", x, y, 44, 36)
      .rect("#aee0fb", x, y + 13, 44, 23)
      .dither("#aee0fb", x, y + 10, 44, 3)
      .rect("#d3f0fc", x, y + 24, 44, 12)
      .dither("#d3f0fc", x, y + 21, 44, 3)
      .disc("#fff3b8", x + 35, y + 9, 5)
      .disc("#ffdf6e", x + 35, y + 9, 3)
      .disc("#a5d99a", x + 10, y + 37, 15, 7)
      .disc("#83c486", x + 34, y + 38, 16, 8);
  },
  drift(p, room, t) {
    const { x, y } = officeWindow(room);
    cloud(p, x + wrap(t * 2.2, 72) - 24, y + 8);
    cloud(p, x + wrap(t * 1.4 + 38, 72) - 20, y + 19, true);
  },
  back(p, room) {
    const { w, wall } = room;
    boards(p, room, ["#e3ac76", "#dda36c", "#bf8252", "#f4c795", "#cf935f"]);
    p.rect("#fbe9cb", 0, 0, w, wall);
    // Striped wallpaper with a tiny sprig between the stripes.
    for (let x = 0; x < w; x += 12) {
      p.rect("#f6dfbb", x, 0, 5, wall);
      for (let y = (x / 12) % 2 ? 4 : 10; y < wall - 18; y += 12)
        p.px("#e9b99a", [x + 8, y], [x + 7, y + 1], [x + 9, y + 1]).px(
          "#b9c79a",
          [x + 8, y + 2],
        );
    }
    // Wooden wainscot.
    p.rect(oak.line, 0, wall - 17, w, 17)
      .rect(oak.shine, 0, wall - 16, w, 1)
      .rect(oak.lit, 0, wall - 15, w, 2)
      .rect(oak.top, 0, wall - 12, w, 9)
      .rect(oak.side, 0, wall - 3, w, 2);
    for (let x = 0; x < w; x += 16)
      p.rect(oak.side, x, wall - 12, 1, 9)
        .rect(oak.lit, x + 1, wall - 12, 1, 9)
        .rect(oak.side, x + 4, wall - 10, 9, 1)
        .rect(oak.side, x + 4, wall - 10, 1, 5)
        .rect(oak.lit, x + 5, wall - 5, 9, 1);
    p.rect("#6b3f2540", 0, wall, w, 3);

    const { x, y } = officeWindow(room);
    p.rect("#8a543024", x - 3, y + 40, 52, 3)
      .rect(oak.line, x - 4, y - 4, 52, 44)
      .rect("#fffaf0", x - 3, y - 3, 50, 42)
      .rect("#e2cdb4", x + 45, y - 2, 2, 41)
      .clear(x, y, 44, 36)
      .rect("#fffaf0", x + 21, y, 3, 36)
      .rect("#dcc7ae", x + 24, y, 1, 36)
      .rect("#fffaf0", x, y + 17, 44, 2)
      .rect("#dcc7ae", x, y + 19, 44, 1);
    // Curtains, gathered at the sides.
    for (const [cx, turn] of [
      [x - 8, 1],
      [x + 40, -1],
    ])
      for (let i = 0; i < 40; i++) {
        const wide = Math.max(6, 12 - Math.floor(i / 6));
        const left = turn > 0 ? cx : cx + 12 - wide;
        p.rect("#a94f4a", left, y - 4 + i, wide, 1);
        for (let j = 1; j < wide - 1; j++)
          p.px(["#f29a86", "#e8776c", "#d1625a"][j % 3], [left + j, y - 4 + i]);
      }
    p.rect("#a94f4a", x - 8, y + 35, 6, 1).rect(
      "#a94f4a",
      x + 46,
      y + 35,
      6,
      1,
    );
    p.rect(oak.line, x - 11, y - 6, 66, 3).rect(oak.lit, x - 10, y - 5, 64, 1);
    p.rect(oak.line, x - 6, y + 38, 56, 4)
      .rect(oak.shine, x - 5, y + 38, 54, 1)
      .rect(oak.top, x - 5, y + 39, 54, 2);
    // A succulent on the sill.
    p.rect("#2f7d52", x + 5, y + 29, 7, 4)
      .rect("#7ccb68", x + 6, y + 28, 2, 4)
      .rect("#7ccb68", x + 9, y + 29, 2, 3)
      .outlined("#e98f6b", "#8f4630", x + 4, y + 32, 9, 6);

    const desk = room.spots.desk.seat.x,
      couch = room.spots.couch.seat.x;
    // Pinned notes over the desk.
    pictureFrame(p.at(desk - 28, wall - 49), 30, 22, oak, (q) =>
      q
        .rect("#d9a066", -1, -1, 26, 18)
        .dither("#c98d54", -1, -1, 26, 18)
        .rect("#fff4a8", 1, 1, 7, 7)
        .rect("#ff9fb8", 10, 2, 6, 6)
        .rect("#a9dcf5", 18, 0, 5, 8)
        .rect("#ffffff", 4, 10, 9, 5)
        .rect("#b8e3a0", 16, 10, 6, 5)
        .px("#c4413d", [4, 1], [13, 2], [20, 0], [8, 10], [18, 10])
        .rect("#c9a94a", 2, 4, 4, 1)
        .rect("#8b9ac8", 5, 12, 6, 1),
    );
    // Two small paintings over the couch.
    pictureFrame(p.at(couch + 1, wall - 48), 24, 19, walnut, (q) =>
      q
        .rect("#ffd9a0", 0, 0, 18, 13)
        .rect("#ffb38a", 0, 5, 18, 3)
        .disc("#fff3c4", 12, 4, 2)
        .rect("#7a8fc9", 0, 8, 18, 5)
        .rect("#a9bbe8", 3, 10, 5, 1)
        .rect("#a9bbe8", 11, 9, 4, 1),
    );
    pictureFrame(p.at(couch + 28, wall - 43), 15, 17, oak, (q) =>
      q
        .rect("#ffd3dc", 0, 0, 9, 11)
        .map(1, 3, [".#.#.", "#####", "#####", ".###.", "..#.."], {
          "#": "#e8596f",
        }),
    );
    // Tall walls, on phones, have room for books.
    if (wall > 100) {
      bookShelf(p.at(desk - 26, wall - 68), 52, oak, 3);
      bookShelf(p.at(couch - 24, wall - 68), 50, oak, 8);
    }
    rug(p, room, [
      "#8a3f3c",
      "#c9605a",
      "#fff0d2",
      "#f2d3ab",
      "#e8776c",
      "#f2b45a",
    ]);
    // Sun through the four panes, slanting over the floor.
    const reach = Math.min(58, room.floor - wall);
    for (let i = 0; i < reach; i++) {
      const at = x + Math.floor(i * 0.8);
      const ink = i > reach - 14 ? "#fff6c426" : "#fff6c44a";
      if (i % 27 > 24) continue;
      p.rect(ink, at, wall + i, 20, 1).rect(ink, at + 24, wall + i, 20, 1);
    }
    pottedPlant(p.at(w - 14, wall + 11));
  },
  behind(p, room) {
    const couch = couchAt(p, room);
    sofaBack(couch, room.spots.couch.w, violet);
    pillow(
      couch,
      -27,
      -14,
      ["#8f5a2a", "#e39a3f", "#ffc860", "#ffe6a0"],
      "#fff8e0",
    );
    chairBack(deskAt(p, room), walnut);
  },
  front(p, room) {
    const couch = couchAt(p, room);
    sofaFront(couch, room.spots.couch.w, violet, oak.side);
    throwBlanket(couch, 24, -12);
    const desk = deskAt(p, room);
    deskBody(desk, room.spots.desk.w, oak, "#ffd76a");
    deskTop(desk, room.spots.desk.w, oak, 2);
    deskLamp(desk.at(-29, -14));
    mug(desk.at(-19, -8));
    laptop(desk.at(0, 0));
    monitor(desk.at(12, -21));
  },
  live(p, room, t, typing) {
    const desk = deskAt(p, room);
    steam(desk.at(-19, -8), t);
    laptopGlow(desk, typing);
    monitorGlow(desk.at(12, -21), t, typing);
  },
};

/* Sunny Field */

const leaves = ["#2b6b46", "#3b8a4c", "#56ab50", "#7fca5a", "#b4e673"];
const plank: Timber = {
  line: "#5c3a24",
  dark: "#8f5f38",
  side: "#b57e4a",
  top: "#d6a062",
  lit: "#ebbf80",
  shine: "#ffe0a8",
};
const blossoms = ["#ffffff", "#ffd94f", "#ff9ec4", "#b99cf2"];
const field: Scene = {
  // No dusk: this field is sunny in dark mode too.
  shadow: "#1f4a2a42",
  sky(p, { w, wall }) {
    const bands = ["#6cc3f7", "#8ad2fa", "#a9e0fb", "#c9eefc", "#e6f8fb"];
    const step = Math.ceil(wall / bands.length);
    bands.forEach((color, i) => {
      p.rect(color, 0, i * step, w, step);
      if (i) p.dither(color, 0, i * step - 3, w, 3);
    });
    const sx = Math.round(w * 0.42);
    const sy = Math.max(13, wall - 46);
    p.disc("#fff8c855", sx, sy, 12)
      .disc("#fff0a0", sx, sy, 8)
      .disc("#ffdc5e", sx, sy, 6)
      .rect("#fff8cf", sx - 3, sy - 4, 4, 2);
  },
  drift(p, { w, wall }, t) {
    const span = w + 40;
    for (let i = 0; i < 4; i++)
      cloud(
        p,
        Math.round(wrap(t * (1.5 + i * 0.7) + i * span * 0.27, span)) - 24,
        Math.round(wall * [0.14, 0.4, 0.26, 0.56][i]),
        i % 2 === 1,
      );
  },
  back(p, room) {
    const { w, h, wall } = room;
    // Two rows of hills, then the meadow.
    for (let x = 0; x < w; x++) {
      const far = Math.round(13 + Math.sin(x / 23) * 5 + Math.sin(x / 11) * 2);
      const near = Math.round(6 + Math.sin(x / 17 + 2) * 3);
      p.rect("#9fd8a8", x, wall - far, 1, far)
        .rect("#c1eab6", x, wall - far, 1, 1)
        .rect("#79c479", x, wall - near, 1, near)
        .rect("#a3dc84", x, wall - near, 1, 1);
      if (x % 9 === 4 && noise(x, 1) > 0.4)
        p.rect("#5cab72", x - 2, wall - far - 2, 5, 3)
          .rect("#5cab72", x - 1, wall - far - 4, 3, 2)
          .rect("#7cc487", x - 1, wall - far - 3, 1, 2);
    }
    p.rect("#7ecb5c", 0, wall, w, h - wall).rect("#a5e070", 0, wall, w, 1);
    // Soft patches first, then blades and flowers on a loose grid.
    for (let y = wall + 6; y < h; y += 17)
      for (let x = 0; x < w; x += 29) {
        const n = noise(x, y);
        p.disc(
          n > 0.5 ? "#88d364" : "#74c257",
          x + Math.floor(n * 20),
          y,
          10 + Math.floor(n * 8),
          3,
        );
      }
    for (let y = wall + 3; y < h; y += 6)
      for (let x = 2; x < w; x += 8) {
        const n = noise(x, y);
        const gx = x + Math.floor(noise(x + 31, y + 17) * 8),
          gy = y + Math.floor(noise(y, x) * 4);
        if (n < 0.42)
          p.px("#4f9f49", [gx, gy], [gx + 1, gy + 1], [gx + 3, gy]).px(
            "#b0e87a",
            [gx + 2, gy - 1],
            [gx + 2, gy],
          );
        else if (n > 0.93) {
          const color = blossoms[Math.floor(noise(y, x) * blossoms.length)];
          p.rect("#3f8f45", gx + 1, gy + 2, 1, 3)
            .rect(color, gx, gy, 3, 1)
            .rect(color, gx + 1, gy - 1, 1, 3)
            .px(color === "#ffd94f" ? "#e8892f" : "#ffc02e", [gx + 1, gy]);
        }
      }
    // A picket fence along the horizon.
    const mid = middle(room);
    for (let x = 1; x < mid + 12; x += 7)
      p.rect("#5a8f5030", x, wall + 7, 5, 1)
        .rect("#a9b7a0", x + 3, wall - 6, 1, 13)
        .rect("#fffdf2", x, wall - 6, 3, 13)
        .rect("#fffdf2", x + 1, wall - 7, 1, 1);
    p.rect("#fffdf2", 0, wall - 3, mid + 12, 2)
      .rect("#c3cdb4", 0, wall - 1, mid + 12, 1)
      .rect("#fffdf2", 0, wall + 3, mid + 12, 1);
    // The tree and the shade it throws over the blanket.
    const tx = room.spots.couch.seat.x + 23;
    p.disc("#2a6a4044", tx - 14, wall + 20, 42, 12);
    p.rect("#4f321f", tx - 5, wall - 36, 11, 48)
      .rect("#4f321f", tx - 8, wall + 9, 17, 4)
      .rect("#8a5a35", tx - 4, wall - 36, 9, 47)
      .rect("#8a5a35", tx - 7, wall + 10, 15, 2)
      .rect("#b27c4a", tx - 3, wall - 34, 2, 44)
      .rect("#6d4427", tx + 2, wall - 34, 3, 45);
    for (let i = -2; i < 6; i++)
      p.rect("#6d4427", tx - 1 + Math.abs(i % 2) * 2, wall - 16 + i * 5, 1, 3);
  },
  behind(p, room) {
    // Gingham, a little wider at the near edge.
    const q = couchAt(p, room);
    for (let y = -6; y < 15; y++) {
      const half = 31 + Math.floor((y + 6) / 5);
      q.rect("#8f3540", -half - 1, y, half * 2 + 2, 1);
      for (let x = -half; x < half; x += 6) {
        const wide = Math.min(6, half - x);
        const a = Math.floor((x + 60) / 6) % 2,
          b = Math.floor((y + 30) / 4) % 2;
        q.rect(
          a && b ? "#e4495a" : a || b ? "#f59aa0" : "#fff8ee",
          x,
          y,
          wide,
          1,
        );
      }
    }
    q.rect("#8f3540", -32, -7, 64, 1).rect("#8f3540", -35, 15, 70, 1);
    for (let x = -34; x < 34; x += 3) q.rect("#fff8ee", x, 16, 1, 2);
    pillow(
      q,
      -16,
      -13,
      ["#3c5c8f", "#6f9fd8", "#9cc8f2", "#d3ebff"],
      "#ffffff",
    );
    const desk = deskAt(p, room);
    desk
      .outlined(plank.side, plank.line, -30, -11, 60, 6)
      .rect(plank.lit, -29, -10, 58, 1);
  },
  front(p, room) {
    // The crown hangs over whoever naps below, hats and all.
    const tx = room.spots.couch.seat.x + 23;
    const top = room.wall - 48;
    foliage(p, tx - 15, top + 7, 15, 12, leaves);
    foliage(p, tx + 14, top + 6, 15, 12, leaves);
    foliage(p, tx, top - 4, 21, 17, leaves);
    foliage(p, tx - 1, top + 9, 14, 9, leaves);
    for (const [x, y] of [
      [-18, 8],
      [12, 9],
      [-4, -8],
      [6, 2],
    ])
      p.rect("#c43d3d", tx + x, top + y, 3, 3).px("#ff9c8a", [tx + x, top + y]);
    // The picnic basket and a slice of watermelon.
    const q = couchAt(p, room);
    q.rect("#1f4a2a33", 17, 9, 19, 3)
      .rect("#6b4226", 19, -12, 14, 2)
      .rect("#6b4226", 18, -11, 2, 9)
      .rect("#6b4226", 32, -11, 2, 9)
      .outlined("#cf9650", "#6b4226", 16, -4, 20, 14)
      .rect("#f0c27c", 17, -3, 18, 2)
      .rect("#fff8ee", 19, -4, 8, 4)
      .rect("#e4495a", 21, -4, 2, 4);
    for (let y = 1; y < 9; y += 2)
      for (let x = 17 + ((y >> 1) % 2) * 2; x < 34; x += 4)
        q.rect("#8f5f38", x, y, 2, 1).rect("#f0c27c", x, y + 1, 2, 1);
    q.map(
      -29,
      5,
      ["#########", "#rrkrrkr#", ".#rrrrr#.", "..#rkr#..", "...###..."],
      { "#": "#2f8a4c", r: "#ff5f6b", k: "#4a2030" },
    );

    const desk = deskAt(p, room);
    desk
      .rect("#1f4a2a44", -30, 15, 63, 4)
      .outlined(plank.side, plank.line, -26, 4, 6, 14)
      .outlined(plank.side, plank.line, 20, 4, 6, 14)
      .rect(plank.lit, -25, 5, 1, 12)
      .rect(plank.lit, 21, 5, 1, 12)
      .outlined(plank.top, plank.line, -32, 9, 64, 6)
      .rect(plank.shine, -30, 10, 60, 1)
      .rect(plank.dark, -31, 13, 62, 1);
    deskTop(desk, room.spots.desk.w, plank, 7);
    for (const y of [-5, -2]) desk.rect(plank.dark, -31, y, 62, 1);
    bento(desk);
    // Lemonade, a glass and a jar of flowers.
    desk
      .outlined("#ffe56b", "#8a7a4a", 14, -14, 9, 11)
      .rect("#fff9d0", 15, -13, 7, 2)
      .rect("#ffffff", 16, -11, 1, 6)
      .rect("#f5b93d", 18, -9, 3, 3)
      .rect("#8a7a4a", 23, -12, 2, 1)
      .rect("#8a7a4a", 24, -11, 1, 4)
      .rect("#8a7a4a", 23, -7, 1, 1)
      .outlined("#ffef9c", "#8a7a4a", 26, -8, 5, 6);
    desk
      .outlined("#cfeef5", "#5c8a9a", -27, -9, 7, 7)
      .rect("#ffffff", -26, -8, 1, 4);
    for (const [x, y, color] of [
      [-29, -15, "#ff9ec4"],
      [-24, -18, "#ffd94f"],
      [-20, -14, "#b99cf2"],
    ] as const)
      desk
        .rect("#3f8f45", x + 1, y + 2, 1, -9 - y)
        .rect(color, x, y, 3, 3)
        .rect(color, x + 1, y - 1, 1, 5)
        .rect(color, x - 1, y + 1, 5, 1)
        .px("#e8892f", [x + 1, y + 1]);
  },
  live(p, room, t) {
    // Two butterflies on slow loops.
    for (const [i, color] of ["#ffb03a", "#f5f0ff"].entries()) {
      const a = t * 0.5 + i * 2.6;
      const x = Math.round(room.w * (0.42 + i * 0.12) + Math.sin(a) * 26);
      const y = Math.round(room.wall + 24 + i * 16 + Math.sin(a * 2.3) * 9);
      const open = Math.floor(t * 7 + i) % 2;
      p.rect("#4a3040", x, y, 1, 3).rect(
        color,
        x - 1 - open,
        y - 1,
        1 + open,
        2,
      );
      p.rect(color, x + 1, y - 1, 1 + open, 2);
    }
  },
};

/* IKEA Showroom */

const blue = "#0058a3",
  yellow = "#ffdb00";
const linen: Fabric = {
  line: "#5e6470",
  deep: "#8d949f",
  dark: "#aab0b8",
  base: "#cdd1d4",
  lit: "#e2e4e3",
  shine: "#fbfbf6",
};
const lettering: Record<string, string[]> = {
  H: ["##.##", "##.##", "##.##", "#####", "#####", "##.##", "##.##", "##.##"],
  E: ["#####", "#####", "##...", "####.", "####.", "##...", "#####", "#####"],
  J: ["..###", "..###", "...##", "...##", "...##", "##.##", "#####", ".###."],
  "!": ["##", "##", "##", "##", "##", "..", "##", "##"],
};
function letters(p: Pen, text: string, color: string) {
  let x = 0;
  for (const letter of text) {
    p.map(x, 0, lettering[letter], { "#": color });
    x += lettering[letter][0].length + 2;
  }
}
function flatPack(p: Pen, w: number, h: number, tag: string) {
  p.rect("#7a5232", 0, 0, w, h)
    .rect("#c99860", 1, 1, w - 2, h - 2)
    .rect("#e8c08a", 1, 1, w - 2, 2)
    .rect("#dcae76", 1, 3, w - 6, h - 5)
    .rect("#f2dcae", Math.floor(w / 2) - 2, 1, 4, h - 2)
    .rect("#7a5232", 3, h - 5, 4, 2)
    .rect(tag, w - 8, h - 6, 5, 4);
}
const ikea: Scene = {
  shadow: "#2c335038",
  dusk: "#1d1c4e34",
  back(p, room) {
    const { w, h, wall } = room;
    const mid = middle(room);
    // Pale laminate in narrow strips.
    boards(p, room, ["#e9dcc3", "#e3d4b7", "#cdb997", "#f7eeda", "#d9c8a8"]);
    // The showroom path, with its arrows.
    const lane = wall + 37;
    for (let x = 12; x < w; x += 46)
      p.at(x, lane)
        .rect("#ffffffb0", 0, 3, 13, 4)
        .map(
          13,
          0,
          [
            "#....",
            "##...",
            "###..",
            "####.",
            "#####",
            "#####",
            "####.",
            "###..",
            "##...",
            "#....",
          ],
          { "#": "#ffffffb0" },
        );
    // Blue on the left, yellow on the right, a white room set between them.
    p.rect(blue, 0, 0, mid - 19, wall)
      .rect("#0a6cc0", 0, 0, mid - 19, 2)
      .rect(yellow, mid + 19, 0, w - mid - 19, wall)
      .rect("#fff07a", mid + 19, 0, w - mid - 19, 2)
      .rect("#f6f4ec", mid - 19, 0, 38, wall)
      .rect("#003e78", mid - 21, 0, 2, wall)
      .rect("#d9ac00", mid + 19, 0, 2, wall);
    for (let x = mid - 45; x > 0; x -= 26)
      p.rect("#004f94", x, 2, 1, wall - 6).rect(
        "#1a78c8",
        x + 1,
        2,
        1,
        wall - 6,
      );
    for (let x = mid + 46; x < w; x += 26)
      p.rect("#eec200", x, 2, 1, wall - 6).rect(
        "#ffeb60",
        x + 1,
        2,
        1,
        wall - 6,
      );
    p.rect("#fffdf5", 0, wall - 4, w, 4)
      .rect("#bfb7a6", 0, wall - 1, w, 1)
      .rect("#8a7a5a40", 0, wall, w, 3);

    const desk = room.spots.desk.seat.x,
      couch = room.spots.couch.seat.x;
    // HEJ! in yellow on the blue wall.
    p.rect("#003e78", desk - 21, wall - 47, 43, 16).rect(
      yellow,
      desk - 22,
      wall - 48,
      43,
      16,
    );
    letters(p.at(desk - 13, wall - 44), "HEJ!", blue);
    // A cube shelf with bins, books and a plant.
    const shelf = p.at(mid - 15, wall - 47);
    shelf.rect("#2a183020", 2, 2, 30, 30).rect("#b9b4a6", 0, 0, 30, 30);
    for (const [x, y] of [
      [2, 2],
      [16, 2],
      [2, 16],
      [16, 16],
    ])
      shelf.rect("#fffdf6", x - 1, y - 1, 14, 14).rect("#ddd6c6", x, y, 12, 12);
    shelf
      .rect(blue, 3, 5, 10, 9)
      .rect("#3d8ed4", 3, 5, 10, 1)
      .rect("#ffffff", 6, 8, 4, 2)
      .rect(yellow, 17, 19, 10, 9)
      .rect("#fff07a", 17, 19, 10, 1)
      .rect("#a88400", 20, 22, 4, 2)
      .rect("#e8596f", 3, 19, 2, 9)
      .rect("#6fb58a", 5, 18, 3, 10)
      .rect("#f2b45a", 8, 20, 2, 8)
      .rect("#ffffff", 19, 10, 6, 4)
      .rect("#3b8a4c", 18, 6, 3, 4)
      .rect("#7fca5a", 21, 4, 2, 6)
      .rect("#3b8a4c", 23, 6, 3, 4);
    // A gallery of simple prints over the sofa.
    pictureFrame(p.at(couch - 24, wall - 48), 20, 19, birch, (q) =>
      q
        .rect("#e6eef4", 0, 0, 14, 13)
        .disc("#e8596f", 6, 6, 4)
        .rect(blue, 0, 9, 14, 4),
    );
    pictureFrame(p.at(couch + 1, wall - 45), 15, 16, birch, (q) =>
      q
        .rect("#3b8a4c", 4, 1, 1, 9)
        .rect("#7fca5a", 1, 2, 3, 3)
        .rect("#56ab50", 5, 4, 3, 3),
    );
    // The flag of Sweden on a pole.
    const flag = p.at(couch + 24, wall - 48);
    flag
      .rect("#8d6d4c", 0, 0, 1, 24)
      .rect("#fff8d8", -1, -1, 3, 1)
      .rect("#003e78", 1, 0, 18, 12)
      .rect("#0a6cc0", 1, 0, 17, 11)
      .rect(yellow, 6, 0, 3, 11)
      .rect(yellow, 1, 4, 17, 3);
    if (wall > 100) {
      // Paper globes hang where the ceiling is high.
      for (const [x, y, r] of [
        [desk, wall - 82, 12],
        [mid, wall - 74, 9],
        [couch, wall - 84, 13],
      ]) {
        p.rect("#3a4456", x, 0, 1, y - r)
          .disc("#cfc6b0", x, y, r)
          .disc("#fffaea", x - 1, y - 1, r - 1);
        for (let i = -r + 4; i < r - 1; i += 4)
          p.rect(
            "#e2d9c2",
            x - Math.round(Math.sqrt(r * r - i * i)) + 1,
            y + i,
            2 * Math.round(Math.sqrt(r * r - i * i)) - 2,
            1,
          );
      }
    }
    // Flat packs waiting to be carried home.
    const pile = p.at(mid, wall + 27);
    pile.rect("#2c335030", -13, -2, 28, 3);
    flatPack(pile.at(-13, -9), 26, 9, yellow);
    flatPack(pile.at(-11, -18), 23, 9, blue);
    flatPack(pile.at(-8, -26), 17, 8, yellow);
    // A rug in front of it all, and a plant in the corner.
    rug(p, { ...room, floor: room.floor - 6, h }, [
      "#28477a",
      blue,
      "#f8f6ee",
      "#dfe6ea",
      yellow,
      blue,
    ]);
    pottedPlant(p.at(w - 14, wall + 11), [
      "#707680",
      "#c9ced2",
      "#f4f4ef",
      "#ffffff",
    ]);
  },
  behind(p, room) {
    const couch = couchAt(p, room);
    sofaBack(couch, room.spots.couch.w, linen, false);
    pillow(couch, -27, -14, ["#a07a00", "#e6b800", yellow, "#fff28a"], blue);
    chairBack(deskAt(p, room), birch);
  },
  front(p, room) {
    const couch = couchAt(p, room);
    sofaFront(couch, room.spots.couch.w, linen, birch.dark);
    const desk = deskAt(p, room);
    const c = birch;
    // Trestle legs under a plain birch top.
    desk.rect("#2c335030", -31, 16, 64, 3);
    for (const x of [-26, 16])
      desk
        .rect(c.line, x, 4, 3, 14)
        .rect(c.line, x + 8, 4, 3, 14)
        .rect(c.top, x + 1, 4, 1, 13)
        .rect(c.top, x + 9, 4, 1, 13)
        .rect(c.line, x + 2, 10, 7, 3)
        .rect(c.lit, x + 2, 11, 7, 1);
    deskTop(desk, room.spots.desk.w, c, 5);
    deskLamp(desk.at(-29, -14), [blue, "#2f86d0", "#9ed0f5"]);
    mug(desk.at(-19, -8), "#ffffff", blue);
    manual(desk);
    // The price, on a string.
    desk
      .rect("#5a4a2a", -3, 4, 1, 3)
      .rect("#a07a00", -9, 7, 16, 10)
      .rect(yellow, -9, 6, 15, 10)
      .rect("#fff28a", -9, 6, 15, 1)
      .px("#5a4a2a", [-3, 7])
      .map(
        -7,
        9,
        [
          "###.###....",
          "#.#.#.#....",
          "###.###.###",
          "..#...#....",
          "###.###....",
        ],
        { "#": "#1f2a44" },
      );
  },
  live(p, room, t, busy) {
    const desk = deskAt(p, room);
    steam(desk.at(-19, -8), t);
    shelfKit(desk.at(12, -20), busy ? kitStage(t) : 2);
  },
};

/* Late-Night Café */

const leather: Fabric = {
  line: "#3a1420",
  deep: "#5c1e2b",
  dark: "#7c2b36",
  base: "#a33d42",
  lit: "#bf5650",
  shine: "#eb8f78",
};
const neonArt = [
  "............................##",
  "...........................##.",
  "..#####...####...######..######",
  ".##...##.##..##..##......##....",
  ".##......##..##..##......##....",
  ".##......######..#####...#####.",
  ".##......##..##..##......##....",
  ".##...##.##..##..##......##....",
  "..#####..##..##..##......######",
];
const pendants = (room: Room) => [
  room.spots.desk.seat.x,
  room.spots.couch.seat.x,
];
const lampDrop = ({ wall }: Room) =>
  wall > 100 ? wall - 84 : Math.max(8, wall - 46);
const cafe: Scene = {
  shadow: "#1408145c",
  back(p, room) {
    const { w, h, wall } = room;
    const mid = middle(room);
    // Checkered timber: every tile has its own grain direction.
    for (let y = wall, row = 0; y < h; y += 12, row++)
      for (let x = 0, col = 0; x < w; x += 16, col++) {
        const pale = (row + col) % 2;
        const n = Math.floor(noise(col, row) * 5);
        p.rect(pale ? "#a86d45" : "#6e4030", x, y, 16, 12)
          .rect(pale ? "#c0855a" : "#84503a", x, y, 16, 1)
          .rect(pale ? "#8d5738" : "#583126", x, y + 11, 16, 1)
          .rect(pale ? "#8d5738" : "#583126", x + 15, y, 1, 12);
        if (pale)
          p.rect("#97603d", x + 2 + n, y + 3, 7, 1).rect(
            "#b97d53",
            x + 3,
            y + 6 + (n % 3),
            9,
            1,
          );
        else
          p.rect("#5f372b", x + 4 + n, y + 2, 1, 7).rect(
            "#7c4836",
            x + 9 - n,
            y + 4,
            1,
            6,
          );
      }
    // Brick, then a green wainscot.
    p.rect("#4a2830", 0, 0, w, wall);
    for (let y = 0, row = 0; y < wall - 18; y += 5, row++)
      for (let x = row % 2 ? -5 : 0, col = 0; x < w; x += 11, col++) {
        const n = noise(col, row + 40);
        const color = n > 0.8 ? "#91504a" : n > 0.4 ? "#7c423f" : "#6d3839";
        p.rect(color, x, y, 10, 4)
          .rect("#a0605530", x, y, 10, 1)
          .rect("#2f182430", x, y + 3, 10, 1);
      }
    p.rect("#142e2c", 0, wall - 18, w, 18)
      .rect("#5f9480", 0, wall - 17, w, 1)
      .rect("#3b6e60", 0, wall - 16, w, 2)
      .rect("#2a5349", 0, wall - 13, w, 11);
    for (let x = 0; x < w; x += 9)
      p.rect("#1e3f39", x, wall - 13, 1, 11).rect(
        "#3b6e60",
        x + 1,
        wall - 13,
        1,
        11,
      );
    p.rect("#14081460", 0, wall, w, 3);

    const desk = room.spots.desk.seat.x;
    // The menu board.
    const board = p.at(desk - 30, wall - 44);
    board
      .rect(walnut.line, 0, 0, 25, 22)
      .rect(walnut.top, 1, 1, 23, 20)
      .rect("#22302f", 2, 2, 21, 18)
      .rect("#f7f0dc", 5, 4, 12, 1)
      .rect("#ffcf7a", 7, 5, 8, 1);
    for (let i = 0; i < 4; i++)
      board
        .rect("#a9bdb3", 4, 8 + i * 3, 7 + (i % 3) * 2, 1)
        .rect("#ffb0a0", 18, 8 + i * 3, 3, 1);
    // Bottles over the booth.
    const couch = room.spots.couch.seat.x;
    const bottles = p.at(couch - 28, wall - 31);
    for (let i = 0; i < 8; i++) {
      const color = ["#5fa27a", "#d98a4a", "#8fc4d0", "#b0505a"][i % 4];
      bottles
        .rect(color, 3 + i * 7, -8, 4, 8)
        .rect(color, 4 + i * 7, -11, 2, 3)
        .rect("#ffffff70", 3 + i * 7, -7, 1, 6)
        .rect("#f3e4c0", 3 + i * 7, -5, 4, 2);
    }
    bottles
      .rect(walnut.line, 0, 0, 60, 4)
      .rect(walnut.lit, 1, 0, 58, 1)
      .rect(walnut.top, 1, 1, 58, 2);

    // The espresso bar, running behind the tables.
    const bar = p.at(mid, wall + 14);
    bar.rect("#14081450", -37, -1, 76, 4);
    bar
      .rect(walnut.line, -36, -24, 72, 25)
      .rect(walnut.side, -35, -20, 70, 20)
      .rect(walnut.dark, -35, -4, 70, 4)
      .rect(walnut.line, -38, -26, 76, 5)
      .rect(walnut.shine, -37, -25, 74, 1)
      .rect(walnut.lit, -37, -24, 74, 2);
    for (let x = -34; x < 34; x += 10)
      bar
        .rect(walnut.dark, x, -18, 8, 12)
        .rect(walnut.top, x + 1, -17, 7, 11)
        .rect(walnut.side, x + 2, -16, 5, 9);
    bar.rect("#d9a63c", -35, -3, 70, 1);
    bar
      .outlined("#c4ccd8", "#3a3444", -11, -39, 22, 14)
      .rect("#f7faff", -10, -38, 20, 2)
      .rect("#8a93a6", -10, -31, 20, 1)
      .rect("#4a4456", -8, -30, 16, 4)
      .rect("#a33d42", -8, -36, 5, 3)
      .rect("#2a2434", 0, -36, 3, 3)
      .rect("#2a2434", 5, -36, 3, 3)
      .rect("#fff8ec", -5, -29, 4, 3)
      .rect("#fff8ec", 2, -29, 4, 3)
      .rect("#fff8ec", -8, -42, 5, 3)
      .rect("#e9dccb", -2, -42, 5, 3)
      .rect("#fff8ec", 4, -42, 5, 3);
    // Backing of the neon sign.
    p.rect("#1c0f1cb0", mid - 20, wall - 57, 40, 15);
    // Pools of lamp light on the floor.
    for (const x of pendants(room))
      p.disc("#ffc46a1c", x, wall + 34, 44, 17).disc(
        "#ffc46a1c",
        x,
        wall + 34,
        32,
        11,
      );
    // A runner in deep green.
    rug(p, room, [
      "#1a2c2c",
      "#2a5349",
      "#d9b98a",
      "#c7a373",
      "#a33d42",
      "#2a5349",
    ]);
    pottedPlant(p.at(w - 13, wall + 12), [
      "#1a2c2c",
      "#2a5349",
      "#3b6e60",
      "#6fa58f",
    ]);
  },
  glow(p, room, t) {
    const mid = middle(room);
    const sign = p.at(mid - 16, room.wall - 54);
    // The tubes buzz off for a moment now and then.
    const off = wrap(t, 7) < 0.12 || (wrap(t, 7) > 0.24 && wrap(t, 7) < 0.3);
    if (!off) {
      sign.rect("#ff5f9e24", -8, -6, 48, 22).rect("#ff5f9e34", -4, -3, 40, 16);
      sign.map(1, 0, neonArt, { "#": "#ff4f96c0" });
      sign.map(-1, 0, neonArt, { "#": "#ff4f96c0" });
    }
    sign.map(0, 0, neonArt, { "#": off ? "#7a3a58" : "#ffd3e6" });
    for (const x of pendants(room)) {
      const y = lampDrop(room);
      for (let i = 0; i < 26; i++)
        p.rect(
          "#ffd98a14",
          x - 7 - Math.floor(i / 2),
          y + 9 + i,
          15 + 2 * Math.floor(i / 2),
          1,
        );
      p.rect("#1a1018", x, 0, 1, y - 2).map(
        x - 8,
        y - 2,
        [
          ".......###.......",
          "......#lbb#......",
          "....##lbbbb##....",
          "..##lbbbbbbbb##..",
          ".#lbbbbbbbbbbbd#.",
          "#lbbbbbbbbbbbbbd#",
          "#################",
          "...yywwwwwwwyy...",
          ".....yywwwyy.....",
        ],
        {
          "#": "#241018",
          b: "#d08a3a",
          d: "#8f5526",
          l: "#ffd08a",
          w: "#fffbe0",
          y: "#ffd76a",
        },
      );
    }
  },
  behind(p, room) {
    const q = couchAt(p, room);
    const f = leather;
    // A tall booth back, padded in channels.
    q.rect("#14081450", -36, 13, 74, 4)
      .outlined(walnut.side, walnut.line, -35, -29, 70, 38)
      .rect(walnut.shine, -33, -28, 66, 1)
      .rect(walnut.lit, -34, -27, 68, 1);
    for (let i = 0; i < 6; i++) pad(q, f, -33 + i * 11, -25, 11, 25);
    q.rect(f.lit, -32, -3, 64, 5).rect(f.line, -32, -4, 64, 1);
    pillow(
      q,
      -27,
      -13,
      ["#2a3a2f", "#3f6d58", "#5f9480", "#9cc9ac"],
      "#ffd98a",
    );
    chairBack(deskAt(p, room), walnut);
  },
  front(p, room) {
    const q = couchAt(p, room);
    const f = leather;
    q.outlined(walnut.side, walnut.line, -33, 6, 66, 10).rect(
      walnut.dark,
      -32,
      13,
      64,
      2,
    );
    for (const x of [-32, 0]) {
      pad(q, f, x, 0, 32, 9);
      for (let i = 4; i < 28; i += 3) q.rect(f.shine, x + i, 5, 2, 1);
    }
    for (const x of [-36, 28])
      q.outlined(walnut.side, walnut.line, x, -13, 8, 30)
        .rect(walnut.shine, x + 1, -12, 5, 1)
        .rect(walnut.lit, x + 1, -11, 2, 26)
        .rect(walnut.dark, x + 6, -11, 1, 27);

    const desk = deskAt(p, room);
    // One cast iron foot under the table.
    desk
      .rect("#14081450", -22, 16, 46, 3)
      .rect("#1c1620", -3, 4, 6, 12)
      .rect("#4a4254", -2, 4, 1, 12)
      .outlined("#2e2736", "#1c1620", -14, 14, 28, 4)
      .rect("#5a5066", -12, 15, 22, 1);
    deskTop(desk, room.spots.desk.w, walnut, 9);
    saucer(desk);
    cake(desk.at(-23, -9));
    // A croissant and a candle.
    desk
      .rect("#fff8ec", 14, -3, 13, 2)
      .rect("#c9b8a4", 15, -1, 11, 1)
      .map(
        15,
        -8,
        [
          "...####....",
          ".##lolo##..",
          "#lolololo#.",
          "#oo#..#oo#.",
          ".##....##..",
        ],
        {
          "#": "#7a4422",
          l: "#ffcf86",
          o: "#dc9148",
        },
      );
    desk
      .outlined("#f3b45a", "#5a3020", -31, -8, 6, 6)
      .rect("#ffe6a0", -30, -7, 4, 2);
  },
  live(p, room, t, busy) {
    const desk = deskAt(p, room);
    if (!busy) {
      latte(desk.at(0, -2));
      steam(desk.at(-3, -10), t);
    }
    const flicker = Math.floor(t * 6) % 3;
    desk
      .rect("#ffd98a30", -34, -15, 12, 9)
      .rect("#ffdf6e", -29, -11 - (flicker ? 1 : 0), 2, 3 + (flicker ? 1 : 0))
      .px("#ffffff", [-28, -9]);
    steam(p.at(middle(room) + 2, room.wall - 26), t + 1);
  },
};

/* Lo-Fi Rooftop */

const plum: Fabric = {
  line: "#3a2358",
  deep: "#55347c",
  dark: "#6f479b",
  base: "#8f63bd",
  lit: "#ad83d6",
  shine: "#dcbcf5",
};
const crate: Timber = {
  line: "#3a2430",
  dark: "#6b4440",
  side: "#8d5e4a",
  top: "#b17c5a",
  lit: "#cc9a70",
  shine: "#eec594",
};
const bulbs = ["#ffd76a", "#ff9e6a", "#ffe9a8", "#ff8fb0"];
/** Where each bulb hangs, on lines strung between poles. */
function* fairyLights({ w, wall }: Room) {
  const top = Math.max(8, wall - 50);
  const span = Math.max(60, Math.round(w / Math.round(w / 90)));
  for (let x = 0; x < w; x++) {
    const u = (x % span) / span;
    yield { x, y: top + Math.round(40 * u * (1 - u)), bulb: x % 10 === 5 };
  }
}
const rooftop: Scene = {
  shadow: "#0a08205c",
  sky(p, { w, wall }) {
    const bands = ["#14143a", "#1d1b4d", "#2b2465", "#40307c", "#5f3f8f"];
    const step = Math.ceil(wall / bands.length);
    bands.forEach((color, i) => {
      p.rect(color, 0, i * step, w, step);
      if (i) p.dither(color, 0, i * step - 3, w, 3);
    });
    for (let i = 0; i < w / 4; i++)
      p.px(i % 3 ? "#a9a4e0" : "#ffffff", [
        Math.floor(noise(i, 5) * w),
        Math.floor(noise(5, i) * wall * 0.7),
      ]);
    const mx = Math.round(w * 0.5),
      my = wall > 100 ? Math.round(wall * 0.3) : 11;
    p.disc("#6a5fc030", mx, my, 12)
      .disc("#fff4cc", mx, my, 7)
      .disc("#ffdf9a", mx + 1, my + 1, 5)
      .disc("#fff4cc", mx, my, 5)
      // The bite is sky again, which leaves a crescent.
      .disc("#28235f", mx + 3, my - 2, 6);
  },
  drift(p, { w, wall }, t) {
    for (let i = 0; i < 9; i++) {
      if (Math.floor(t * 1.5 + i * 0.7) % 4 === 0) continue;
      const x = Math.floor(noise(i, 77) * w),
        y = 3 + Math.floor(noise(77, i) * wall * 0.45);
      p.rect("#ffffff", x, y, 1, 1);
      if (i % 3 === 0)
        p.rect("#c9c4ff", x - 1, y, 3, 1)
          .rect("#c9c4ff", x, y - 1, 1, 3)
          .px("#ffffff", [x, y]);
    }
  },
  back(p, room) {
    const { w, h, wall } = room;
    // Two rows of towers, the near ones with lit windows.
    const tall = Math.min(1.5, wall / 60);
    for (let x = -4, i = 0; x < w; i++) {
      const wide = 11 + Math.floor(noise(i, 3) * 12);
      const top = Math.round((18 + noise(3, i) * 22) * tall);
      p.rect("#3b2c74", x, wall - top, wide, top);
      if (noise(i, 8) > 0.6) p.rect("#3b2c74", x + 4, wall - top - 6, 1, 6);
      x += wide;
    }
    for (let x = -7, i = 0; x < w; i++) {
      const wide = 14 + Math.floor(noise(i, 21) * 14);
      const top = Math.round((13 + noise(21, i) * 17) * tall);
      p.rect("#1c1745", x, wall - top, wide, top)
        .rect("#332a68", x, wall - top, wide, 1)
        .rect("#332a68", x, wall - top, 1, top);
      for (let wy = wall - top + 3; wy < wall - 11; wy += 4)
        for (let wx = x + 3; wx < x + wide - 3; wx += 4) {
          const n = noise(wx, wy);
          if (n > 0.45)
            p.rect(
              n > 0.85 ? "#6ee7ff" : n > 0.75 ? "#ff8fb0" : "#ffcf6e",
              wx,
              wy,
              2,
              2,
            );
        }
      x += wide + 2;
    }
    // Concrete slabs with worn edges.
    p.rect("#585676", 0, wall, w, h - wall);
    for (let y = wall, row = 0; y < h; y += 16, row++)
      for (let x = row % 2 ? -12 : 0, col = 0; x < w; x += 24, col++) {
        const n = noise(col, row + 9);
        p.rect(
          n > 0.6 ? "#625f82" : n > 0.3 ? "#5b597a" : "#545170",
          x,
          y,
          24,
          16,
        )
          .rect("#726f94", x, y, 23, 1)
          .rect("#726f94", x, y, 1, 15)
          .rect("#3f3c5a", x, y + 15, 24, 1)
          .rect("#3f3c5a", x + 23, y, 1, 16);
        for (let i = 0; i < 4; i++)
          p.px(i % 2 ? "#6d6a8e" : "#4b4867", [
            x + 3 + Math.floor(noise(col * 7 + i, row) * 17),
            y + 3 + Math.floor(noise(row, col * 7 + i) * 10),
          ]);
      }
    // The parapet.
    p.rect("#2c2947", 0, wall - 10, w, 11)
      .rect("#8d8ab0", 0, wall - 10, w, 1)
      .rect("#6f6c94", 0, wall - 9, w, 3)
      .rect("#4b4869", 0, wall - 5, w, 5);
    for (let x = 6; x < w; x += 22) p.rect("#3a3756", x, wall - 5, 1, 5);
    p.rect("#0a082050", 0, wall + 1, w, 3);
    // Poles and the cable between them.
    for (const { x, y } of fairyLights(room)) {
      p.rect("#15122f", x, y, 1, 1);
      const span = Math.max(60, Math.round(w / Math.round(w / 90)));
      if (x % span === 0)
        p.rect("#15122f", x - 1, y - 2, 3, wall - y - 6).rect(
          "#4b4869",
          x - 1,
          y - 2,
          1,
          wall - y - 6,
        );
    }
    // Warm light spilling over the tiles.
    for (const { seat } of Object.values(room.spots))
      p.disc("#ffb45a16", seat.x, wall + 32, 46, 16).disc(
        "#ffb45a16",
        seat.x,
        wall + 32,
        32,
        10,
      );
    // A boombox on a milk crate, between the two spots.
    const box = p.at(middle(room), wall + 22);
    box
      .rect("#0a082050", -11, -2, 24, 3)
      .outlined("#3f8fa8", "#1c2a4a", -10, -12, 20, 12)
      .rect("#7fd0de", -9, -11, 18, 1);
    for (let x = -7; x < 8; x += 5) box.rect("#1c2a4a", x, -8, 3, 5);
    box
      .rect("#2a2342", -7, -28, 14, 2)
      .rect("#2a2342", -7, -28, 1, 5)
      .rect("#2a2342", 6, -28, 1, 5)
      .outlined("#e0607e", "#2a2342", -12, -25, 24, 13)
      .rect("#ffa0ae", -11, -24, 22, 1)
      .disc("#2a2342", -7, -18, 4)
      .disc("#8f8bb5", -7, -18, 2)
      .disc("#2a2342", 6, -18, 4)
      .disc("#8f8bb5", 6, -18, 2)
      .rect("#2a2342", -2, -22, 4, 4);
    rug(p, room, [
      "#2a1d4a",
      "#6f479b",
      "#e7c9b0",
      "#d3a99c",
      "#e0607e",
      "#3f8fa8",
    ]);
    pottedPlant(p.at(w - 14, wall + 12), [
      "#2a1d3a",
      "#8d4a4a",
      "#b8655a",
      "#e09a7c",
    ]);
  },
  glow(p, room, t) {
    // Rooftop signs, far away.
    const { wall, w } = room;
    const a = p.at(Math.round(w * 0.4), wall - 27);
    a.rect("#140f33", -1, -1, 9, 15)
      .rect("#6ee7ff", 0, 0, 7, 1)
      .rect("#6ee7ff", 0, 12, 7, 1);
    for (let i = 0; i < 3; i++)
      a.rect(
        Math.floor(t * 2) % 3 === i ? "#ffffff" : "#ff5f9e",
        2,
        2 + i * 3,
        3,
        2,
      );
    for (const { x, y, bulb } of fairyLights(room)) {
      if (!bulb) continue;
      const i = Math.floor(x / 10);
      const bright = Math.floor(t * 1.2 + i * 1.7) % 5 !== 0;
      if (bright)
        p.rect("#ffc86a28", x - 3, y - 1, 7, 7).rect(
          "#ffc86a38",
          x - 2,
          y,
          5,
          5,
        );
      p.rect("#15122f", x, y, 1, 1)
        .rect(bright ? bulbs[i % 4] : "#a8744e", x - 1, y + 1, 3, 3)
        .px(bright ? "#ffffff" : "#d9a06a", [x, y + 2]);
    }
    // Notes from the boombox.
    const n = wrap(t * 0.7, 3);
    const note = p.at(
      middle(room) + 7 + Math.round(Math.sin(t * 3) * 2),
      wall - 8 - Math.round(n * 7),
    );
    if (n < 2.4)
      note.map(0, 0, [".###", ".#.#", ".#.#", "##.#", "#.##"], {
        "#": "#ffd76a",
      });
  },
  behind(p, room) {
    const q = couchAt(p, room);
    const f = plum;
    // A beanbag, slumped around whoever sinks into it.
    q.rect("#0a082050", -33, 12, 69, 4)
      .disc(f.line, 0, -7, 30, 18)
      .disc(f.dark, 0, -7, 29, 17)
      .disc(f.base, -2, -8, 26, 15)
      .disc(f.lit, -7, -12, 17, 9);
    q.rect(f.shine, -17, -18, 11, 1)
      .rect(f.shine, -20, -16, 5, 1)
      .dither(f.base, -14, -4, 24, 5)
      .rect(f.line, -2, -26, 5, 3)
      .rect(f.lit, -1, -25, 3, 1);
    for (let i = 0; i < 12; i += 2) q.rect(f.dark, 1 + (i >> 2), -22 + i, 1, 1);
    chairBack(deskAt(p, room), crate);
  },
  front(p, room) {
    const q = couchAt(p, room);
    const f = plum;
    for (let y = -4; y < 15; y++) {
      // The near lip dips in the middle, where you sit.
      const half = Math.round(33 - ((y - 6) / 5) ** 2 * 1.7);
      for (let x = -half; x <= half; x++) {
        const lip = Math.round(5 - 9 * (Math.abs(x) / 33) ** 2);
        if (y < lip) continue;
        const edge = Math.abs(x) === half || y === 14;
        const depth = y - lip;
        q.rect(
          edge
            ? f.line
            : depth === 0
              ? f.deep
              : depth === 1 && x < 12
                ? f.shine
                : depth < 4
                  ? f.lit
                  : y > 11 || x > half - 5
                    ? f.dark
                    : depth === 4 && x % 2
                      ? f.lit
                      : f.base,
          x,
          y,
          1,
          1,
        );
      }
    }
    for (const x of [-19, 17])
      for (let i = 0; i < 4; i++)
        q.rect(f.dark, x + (x < 0 ? i : -i), 6 + i * 2, 1, 1);

    const desk = deskAt(p, room);
    desk.rect("#0a082050", -31, 16, 64, 3);
    // Two slatted crates carry a plank.
    for (const x of [-30, 6]) {
      desk.rect(crate.line, x, 3, 24, 15).rect("#24172a", x + 1, 4, 22, 13);
      for (const y of [4, 9, 14])
        desk
          .rect(crate.side, x + 1, y, 22, 3)
          .rect(crate.lit, x + 1, y, 22, 1)
          .rect(crate.dark, x + 7, y + 1, 6, 1);
      for (const post of [x + 1, x + 20])
        desk
          .rect(crate.top, post, 4, 3, 13)
          .rect(crate.shine, post, 4, 1, 13)
          .px(crate.line, [post + 1, 5], [post + 1, 10], [post + 1, 15]);
    }
    deskTop(desk, room.spots.desk.w, crate, 4);
    deskLamp(desk.at(-29, -14), ["#8a5a1c", "#ffb84a", "#ffe6a0"]);
    mug(desk.at(-22, -8), "#dff3ff", "#8f63bd");
    monitor(desk.at(18, -21), 14);
  },
  live(p, room, t, busy) {
    const desk = deskAt(p, room);
    steam(desk.at(-22, -8), t);
    turntables(desk, t, busy);
    if (busy) {
      equalizer(desk.at(18, -21), t);
      beatGlow(desk, t);
    } else monitorGlow(desk.at(18, -21), t, false, 14);
  },
};

export const scenes: Record<WorldId, Scene> = {
  office,
  field,
  ikea,
  cafe,
  rooftop,
};
