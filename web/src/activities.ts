import { bubbleFrame } from "./bubble.ts";
import type { Accessory, Sprite } from "../../scripts/schema";
import { facingAnimation, frameAt, type Animation } from "./library";
import { equip, inkFor } from "./accessories";
import { emotions, expressions, faceOf } from "./faces";
import { office, officeColors, officeIds, type Scene } from "./office";
import {
  headOf,
  latte,
  lift,
  phones,
  pipBox,
  sandwich,
  wrench,
} from "./handheld";

export const tickMs = 150;
const blink = [...Array(17).fill(0), 1];
function clip(
  id: string,
  count: number,
  label = id,
  { sequence, loop = true }: { sequence?: number[]; loop?: boolean } = {},
): Animation {
  const frames = Array.from({ length: count }, (_, i) => id + (i + 1));
  return {
    id,
    label: label[0].toUpperCase() + label.slice(1),
    frames,
    sequence: sequence ?? frames.map((_, i) => i),
    loop,
  };
}
/** Events: they play once, then hand back to the state before them. */
const once = { loop: false };
/** Faces are held still. Only a blink, a blush or a wink ever changes. */
const pace: Record<string, number[]> = {
  happy: [...Array(9).fill(0), ...Array(9).fill(1)],
  wink: [...Array(12).fill(0), ...Array(6).fill(1)],
  // Heavy lids that droop shut for a moment, like nodding off.
  sleepy: [...Array(13).fill(0), ...Array(5).fill(1)],
};
const idle: Animation = {
  id: "idle",
  label: "Idle",
  frames: ["idle", "idle2"],
  sequence: blink,
  loop: true,
};
const faces: Animation[] = emotions.map((id) =>
  clip(id, 2, id, { sequence: pace[id] ?? blink }),
);
// Slow pressure, a three-tick hold, then a quick overshoot and settle.
const squeeze = [
  [1, 1],
  [1, 0.93],
  [0.94, 0.81],
  [0.88, 0.68],
  [0.75, 0.55],
  [0.75, 0.43],
  [0.75, 0.43],
  [0.75, 0.43],
  [0.88, 1.14],
  [1.06, 0.92],
  [1, 1.04],
  [1, 1],
  [1, 1],
  [1, 1],
];
const compact: Animation = clip("compacting", squeeze.length, undefined, once);
const moves: Animation[] = [
  idle,
  clip("working", 8),
  clip("thinking", 12),
  clip("ultrathink", 16),
  clip("sleeping", 16),
  // Confetti needs time to rise and flutter down.
  clip("celebrate", 20, undefined, once),
  clip("walking", 16),
  clip("eating", 24),
  clip("assembling", 16),
  clip("sipping", 24, "Coffee Break"),
  clip("beats", 16),
  ...officeIds.map((id) =>
    clip(id, office[id].frames, office[id].label, { loop: office[id].loop }),
  ),
];
/** One move of their own, for sprites whose body has something to show off. */
const signatures: Record<string, Animation> = {
  deepseek: {
    id: "tail_wag",
    label: "Tail Wag",
    frames: ["tail_wag", "tail_wag2"],
    // Three happy wags, then the tail settles.
    sequence: [0, 0, 1, 1, 0, 0, 1, 1, 0, 0, 1, 1, 0, 0],
    loop: false,
  },
  "gemini-classic": clip("butterfly", 16, undefined, once),
  // The hat stays on through two showers of sparkles.
  "claude-classic": clip("wizard", 8, undefined, {
    ...once,
    sequence: [0, 1, 2, 3, 4, 5, 6, 7, 0, 1, 2, 3, 4, 5, 6, 7],
  }),
};

/** Neutral is the idle animation under another name. */
export const emotionsFor = (sprite: Sprite) =>
  faceOf(sprite) ? [idle, ...faces] : [idle];
export const activitiesFor = (sprite: Sprite) => [
  ...moves,
  ...(sprite.category === "classic" ? [compact] : []),
  ...(signatures[sprite.id] ? [signatures[sprite.id]] : []),
];
/** Activities that loop until something else is picked, emotions aside. */
export const statesFor = (sprite: Sprite) =>
  activitiesFor(sprite).filter((a) => a.loop);
/** Activities that happen once, like a wave, a slam or a deploy. */
export const oneShotsFor = (sprite: Sprite) =>
  activitiesFor(sprite).filter((a) => !a.loop);
/** Everything a sprite can do in Studio, each animation once. */
export const clipsFor = (sprite: Sprite) => [
  ...new Set([...emotionsFor(sprite), ...activitiesFor(sprite)]),
];
/** Every activity of any sprite, for the office menu. */
export const moveIds = [...moves, ...Object.values(signatures), compact].map(
  (a) => a.id,
);
export const activities = [
  ...new Set([...faces, ...moves, ...Object.values(signatures), compact]),
];

const colors: Record<string, string> = {
  k: "#393053",
  w: "#fff9ed",
  y: "#ffcf43",
  r: "#f34b62",
  p: "#ff98ba",
  v: "#7952dc",
  l: "#c1a2ff",
  b: "#427cea",
  c: "#5eeafb",
  g: "#46d89d",
  z: "#8f6cf0",
};

// Read the pixel buffer in the platform's native byte order.
const littleEndian = new Uint8Array(new Uint16Array([1]).buffer)[0] === 1;
const gridDecoder = new TextDecoder(littleEndian ? "utf-16le" : "utf-16be");

/** Scenes share one canvas, in cells, with room for effects around the body. */
const canvas = { width: 36, height: 32, feet: 28 };
const scenes = [
  compact.id,
  "thinking",
  "ultrathink",
  "sleeping",
  "celebrate",
  "butterfly",
  "wizard",
  "eating",
  "assembling",
  "sipping",
  "beats",
  ...officeIds,
];
/** Happy while they last, for sprites with a face to show it. */
const cheerful = ["celebrate", "eating", "sipping", "beats"];
const cellOf = (sprite: Sprite) => (sprite.size.width < 32 ? 1 : 2);
/** Rows a scene adds below the sprite's own canvas. */
export const sceneDrop = (sprite: Sprite) =>
  (canvas.height - canvas.feet) * cellOf(sprite);
/** The same for one animation: faces and native frames add nothing. */
export const clipDrop = (sprite: Sprite, id: string) =>
  scenes.includes(id) ? sceneDrop(sprite) : 0;

export const confettiBits = 28;
/**
 * Where a bit of confetti is on a frame, in cells, or null while it is not in
 * the air. It bursts up from behind the head, slows, then flutters down.
 */
export function confettiAt(bit: number, frame: number) {
  const age = frame - (bit % 3);
  if (age < 0) return null;
  // Unrelated steps spread direction and height without a visible pattern.
  const spread = (bit * 0.618) % 1;
  let x = 18,
    y = 14,
    vx = (spread - 0.5) * 9,
    vy = -3.9 - ((bit * 0.755) % 1) * 1.4;
  for (let i = 0; i < age; i++) {
    x += vx;
    y += vy;
    vx *= 0.66;
    vy = Math.min(vy + 1.35, 2 + (bit % 4) * 0.2);
  }
  // Paper only catches the air once it stops climbing.
  const falling = Math.min(1, Math.max(0, age - 3) / 3);
  x += Math.sin(age * 0.8 + bit) * 1.1 * falling;
  return y > canvas.feet ? null : { x, y };
}

/** Which frame of the dressed sprite a scene shows. */
function bodyFor(id: string, i: number, frames: Sprite["frames"]) {
  if (id === "sleeping") return frames.sleep;
  if (office[id]) {
    const { face, frames: count } = office[id];
    if (face === "closed") return frames.idle2;
    if (face === "focus")
      return frames[i % 8 < 4 ? "focus" : "focus2"] ?? frames.idle;
    // One blink, or whatever else the expression does, per loop.
    const second = i === count - 3 ? 1 : 0;
    return (
      frames[face + ["1", "2"][second]] ?? frames[["idle", "idle2"][second]]
    );
  }
  if (id === "compacting") return frames.idle;
  if (id === "assembling") return frames[id + (i + 1)];
  if (id === "celebrate") return frames.happy1 ?? frames.idle;
  // The second happy frame only warms the cheeks.
  if (cheerful.includes(id))
    return frames[i % 12 < 6 ? "happy1" : "happy2"] ?? frames.idle;
  // Eyes closed in concentration.
  if (id === "ultrathink") return frames.idle2;
  return frames[i === 6 ? "idle2" : "idle"];
}

/**
 * Draws an animation with the sprite's own frames. Expressions change its face
 * before the accessory goes on. Scenes put effects behind the body, so nothing
 * ever covers it. Each effect cell is one classic pixel or 2 by 2 pastel ones.
 */
export function renderClip(
  sprite: Sprite,
  anim: Animation,
  accessory?: Accessory,
  liveBubble = false,
): Sprite {
  const { id } = anim;
  const native = (names: string[]) =>
    Object.fromEntries(names.map((f) => [f, sprite.frames[f]]));
  if (id === "idle" || id === "tail_wag") {
    const worn = equip(sprite, accessory);
    return {
      ...worn,
      frames: Object.fromEntries(anim.frames.map((f) => [f, worn.frames[f]])),
    };
  }
  if (id === "walking") {
    const worn = equip(sprite, accessory);
    const directions = [
      facingAnimation(worn, "walk", "left"),
      facingAnimation(worn, "walk", "right"),
    ];
    const frames = Object.fromEntries(
      anim.frames.map((name, i) => {
        const direction = directions[Math.floor(i / 8)];
        const rows = worn.frames[frameAt(direction, i % 8)];
        return [
          name,
          direction.flip
            ? rows.map((row) => [...row].reverse().join(""))
            : rows,
        ];
      }),
    );
    return { ...worn, frames };
  }
  const isFace = faces.includes(anim);
  const working = id === "working" || id === "assembling";
  const scene = office[id];
  // Gemini Classic keeps its pink cheeks for Happy and Shy.
  const rosy = scene?.face === "happy" && sprite.id === "gemini-classic";
  const drawn = expressions(
    sprite,
    isFace
      ? [id as (typeof emotions)[number]]
      : scene
        ? scene.face === "focus"
          ? ["focus", "focus2"]
          : scene.face && scene.face !== "closed" && !rosy
            ? [scene.face]
            : []
        : working
          ? ["focus", "focus2"]
          : cheerful.includes(id) && sprite.id !== "gemini-classic"
            ? ["happy"]
            : [],
  );
  const work = Object.keys(sprite.frames).filter((f) => /^work\d*$/.test(f));
  const own: Sprite["frames"] = isFace
    ? Object.fromEntries(anim.frames.map((f) => [f, drawn.frames[f]]))
    : working
      ? Object.fromEntries(
          anim.frames.map((f, i) => [
            f,
            // With a single work frame, the eyes follow the screen instead.
            work.length < 2 && drawn.frames.focus
              ? drawn.frames[i % 8 < 4 ? "focus" : "focus2"]
              : sprite.frames[
                  work.length > 1
                    ? work[(i >> 1) % work.length]
                    : i % 8 === 6
                      ? "idle2"
                      : (work[0] ?? "idle")
                ],
          ]),
        )
      : { ...drawn.frames, ...native(["idle", "idle2", "sleep"]) };
  const spinningScene =
    accessory?.id === "propeller_cap" && scenes.includes(id);
  const framesToWear = spinningScene
    ? Object.fromEntries(
        anim.frames.map((name, i) => [name, bodyFor(id, i, own)]),
      )
    : own;
  const worn = equip(
    { ...sprite, palette: drawn.palette, frames: framesToWear },
    accessory,
  );
  if (!scenes.includes(id)) return worn;

  const unit = cellOf(sprite);
  const width = canvas.width * unit,
    height = canvas.height * unit;
  const palette = { ...worn.palette },
    ink = inkFor(palette);
  const keys = Object.fromEntries(
    Object.entries(colors).map(([k, v]) => [k, ink(v)]),
  );
  const officeKeys = scene && {
    ...keys,
    ...Object.fromEntries(
      Object.entries(officeColors).map(([k, v]) => [k, ink(v)]),
    ),
  };
  /** Each palette key halfway to red, mixed once. */
  const reds = new Map<string, string>();
  const reddened = (key: string) => {
    let red = reds.get(key);
    if (!red) {
      const mixed = [217, 58, 52].map((c, j) => {
        const own = parseInt(palette[key].slice(1 + 2 * j, 3 + 2 * j), 16);
        return Math.round((own + c) / 2)
          .toString(16)
          .padStart(2, "0");
      });
      reds.set(key, (red = ink("#" + mixed.join(""))));
    }
    return red;
  };
  const heart = "r.r/rrr/.r.";
  const head = headOf(sprite);
  const heldBox =
    id === "fired" && sprite.id === "claude-classic"
      ? pipBox(sprite.palette)
      : undefined;
  if (id === "beats" && sprite.id === "claude-classic") head.ear--;
  const total = anim.frames.length;
  const frames: Sprite["frames"] = {};
  // Reuse one buffer per clip. Each palette key occupies one UTF-16 code unit.
  const grid = new Uint16Array(width * height);
  const dot = (x: number, y: number, key: string) => {
    if (y >= 0 && y < height && x >= 0 && x < width)
      grid[y * width + x] = key.charCodeAt(0);
  };
  anim.frames.forEach((name, i) => {
    grid.fill(".".charCodeAt(0));
    /** Stamps a pattern in cells, snapped to pixels so motion stays fine. */
    const stamp = (x: number, y: number, pattern: string, inks = keys) =>
      pattern.split("/").forEach((row, dy) =>
        [...row].forEach((key, dx) => {
          if (key === ".") return;
          for (let a = 0; a < unit; a++)
            for (let b = 0; b < unit; b++)
              dot(
                Math.round(x * unit) + dx * unit + a,
                Math.round(y * unit) + dy * unit + b,
                inks[key],
              );
        }),
      );
    const sparkle = (x: number, y: number, j: number) =>
      stamp(
        x - 1,
        y - 1,
        [".../.y./...", ".y./ywy/.y.", ".../.w./..."][j % 4] ?? "",
      );
    const turn = (i / total) * Math.PI * 2;
    // Lift in pixels, so a hover can be as fine as the art itself.
    let rise = 0;
    if (id === "celebrate") rise = [0, 1, 3, 4, 4, 3, 1, 0][i % 8] * unit;
    if (id === "ultrathink")
      rise = Math.round((1 - Math.cos(turn)) * unit * 0.75);
    if (id === "assembling")
      rise = Math.min(unit, [0, 0, 1, 1, 2, 1, 0, 0][i % 8]);
    if (id === "beats") rise = [0, 0, 1, 1][i % 4];
    if (id === "butterfly") rise = Math.round((1 - Math.cos(turn)) * 2);
    // Tall hats keep the feet down rather than lose their top.
    rise = Math.max(0, Math.min(rise, canvas.feet * unit - worn.size.height));
    const move = scene?.move?.(i) ?? {};
    if (move.rise)
      rise = Math.max(
        0,
        Math.min(move.rise * unit, canvas.feet * unit - worn.size.height),
      );
    const shift = (move.dx ?? 0) * unit;
    const feet = canvas.feet * unit - rise;
    let body = spinningScene ? worn.frames[name] : bodyFor(id, i, worn.frames);
    const top =
      (feet - body.length + body.findIndex((row) => /[^.]/.test(row))) / unit;

    /** Little things drifting up beside the head, `bits` at a time. */
    const drift = (bits: string[]) =>
      bits.forEach((bit, j) => {
        const t = (i / total + j / bits.length) % 1;
        if (t > 0.9) return;
        const side = j % 2 ? 28 : 5;
        stamp(
          side + Math.sin(t * 9 + j) * 0.8,
          Math.max(0, top + 9 - 12 * t),
          bit,
        );
      });
    // Where the sprite's own canvas starts, in pixels.
    const left = (width - sprite.size.width) / 2,
      above = feet - sprite.size.height;
    /** Draws a prop in single pixels, with the first `bitten` columns gone. */
    const prop = (
      art: { fine: typeof sandwich.fine; plain: typeof sandwich.fine },
      x: number,
      y: number,
      bitten = 0,
    ) => {
      const { rows, ink: inks } = unit > 1 ? art.fine : art.plain;
      rows.forEach((row, dy) =>
        [...row].forEach((key, dx) => {
          // Teeth leave a scalloped edge.
          const edge = bitten && bitten + (dy % 3 === 1 ? 1 : 0);
          if (inks[key] && dx >= edge)
            dot(left + x + dx, above + y + dy, ink(inks[key]));
        }),
      );
    };
    const middle = sprite.size.width / 2;
    const stage: Scene | undefined = scene && {
      i,
      at: i / total,
      top,
      unit,
      head,
      heldBox,
      middle,
      stamp: (x, y, art) => stamp(x, y, art, officeKeys),
      prop: (art, x, y) => prop(art, x + shift, y),
      mini: (x, floor) => {
        const { idle } = sprite.frames;
        const last = idle.findLastIndex((row) => /[^.]/.test(row));
        for (let y = last % 2; y <= last; y += 2)
          for (let dx = 0; dx < idle[y].length; dx += 2) {
            // An eye or an outline wins over the plain color around it.
            const four = [idle[y][dx], idle[y][dx + 1]];
            const key = four.find((k) => k !== ".");
            if (key)
              dot(x * unit + dx / 2, floor * unit - 1 - (last - y) / 2, key);
          }
      },
    };
    scene?.behind?.(stage!);

    switch (id) {
      case "eating":
        drift([heart, ".", heart]);
        break;
      case "sipping":
        drift([heart, "w./.w/.w/w.", ".w/w./w./.w"]);
        break;
      case "assembling":
        drift([".b./b.b/.b.", ".y./ywy/.y.", "bbb/.b./.b.", ".y./ywy/.y."]);
        break;
      case "beats": {
        drift([
          ".pp/.p./pp.",
          ".yyyy/.y..y/yy.yy",
          ".cc/.c./cc.",
          ".llll/.l..l/ll.ll",
        ]);
        // The band arches over the head from behind, so hats go on top.
        const reach = (head.right - head.left) / 2,
          center = head.left + reach;
        const arch = (x: number, grow: number) => {
          const across = Math.abs(x + 0.5 - center) / (reach + grow);
          if (across >= 1) return head.ear;
          const tall = head.ear - head.top + grow;
          return Math.round(head.ear - tall * (1 - across ** 2.6) ** (1 / 2.6));
        };
        for (let x = head.left - 3; x < head.right + 3; x++) {
          const band = (from: number, to: number, color: string) => {
            for (let y = arch(x, from); y < arch(x, to); y++)
              dot(left + x, above + y, ink(color));
          };
          if (unit > 1) band(3, -1, phones.line);
          band(unit, 0, phones.base);
          if (unit > 1) band(2, 1, phones.lit);
        }
        break;
      }
      case "thinking": {
        if (liveBubble) break;
        const y = Math.max(0, Math.min(top - 10, 4)) + (i < 6 ? 0 : 1 / unit);
        bubbleFrame("thought", 13, 6, (x, dy, w, h, edge) => {
          for (let a = 0; a < w; a++)
            for (let b = 0; b < h; b++)
              stamp(20 + x + a, y + dy + b, edge ? "k" : "w");
        });
        for (let j = 0; j < 3; j++)
          stamp(23 + 3 * j, y + 2, i >> 2 >= j ? "vv/vv" : "ll/ll");
        break;
      }
      case "compacting": {
        const [sx, sy] = squeeze[i];
        const w = 2 * Math.round((body[0].length * sx) / 2);
        // Keep transparent padding and the last painted row anchored. Map
        // narrow feet forward so even single-pixel legs survive the squeeze.
        const last = body.findLastIndex((row) => /[^.]/.test(row));
        const gap = body.length - last - 1;
        const h = Math.min(feet - gap, Math.round((last + 1) * sy));
        const source = body;
        body = Array.from({ length: h + gap }, (_, y) => {
          if (y >= h) return ".".repeat(w);
          const row = source[Math.floor((y * last) / (h - 1))];
          const line = Array.from(
            { length: w },
            (_, x) => row[Math.round((x * (row.length - 1)) / (w - 1))],
          );
          if (y === h - 1)
            [...row].forEach((key, x) => {
              if (key !== ".")
                line[Math.floor(((x + 0.5) * w) / row.length)] = key;
            });
          return line.join("");
        });
        const side = w / (2 * unit);
        const mid = (feet - gap - h / 2) / unit;
        if (i >= 2 && i <= 6) {
          const dx = side + 2 + (i % 2);
          stamp(16 - dx, mid - 1, "cc./..w/cc.");
          stamp(18 + dx, mid - 1, ".cc/w../.cc");
        }
        if (i >= 8 && i <= 11) {
          sparkle(18 + side + 2, mid - 4, i - 7);
          sparkle(16 - side, mid - 2, i - 8);
        }
        break;
      }
      case "ultrathink": {
        const middle = [canvas.width / 2, 17.5] as const;
        // A thin halo, with comets of light circling it.
        for (let j = 0; j < 240; j++) {
          const a = (j * Math.PI) / 120;
          dot(
            Math.round((middle[0] + 13.9 * Math.cos(a)) * unit - 0.5),
            Math.round((middle[1] + 12.9 * Math.sin(a)) * unit - 0.5),
            keys.l,
          );
        }
        for (let j = 0; j < 3; j++)
          for (let tail = 6; tail >= 0; tail--) {
            const a = turn / 3 + (j * Math.PI * 2) / 3 - tail * 0.11;
            const [x, y] = [
              middle[0] + 14 * Math.cos(a),
              middle[1] + 13 * Math.sin(a),
            ];
            if (tail) stamp(x - 0.5, y - 0.5, tail > 3 ? "v" : "b");
            else stamp(x - 1.5, y - 1.5, ".c./cwc/.c.");
          }
        break;
      }
      case "sleeping":
        for (let j = 0; j < 3; j++) {
          const t = (i / total + j / 3) % 1;
          if (t > 0.92) continue;
          stamp(
            25 + 7 * t + Math.sin(t * 9) * 0.5,
            top + 4 - 15 * t,
            t < 0.25
              ? "z"
              : t < 0.6
                ? "zzz/.z./z../zzz"
                : "zzzz/..z./.z../zzzz",
          );
        }
        break;
      case "celebrate":
        for (let j = 0; j < confettiBits; j++) {
          const at = confettiAt(j, i);
          if (!at) continue;
          // Bits turn as they fall, showing a face and then an edge.
          const face = ((i + j) >> 1) % 2 === 0;
          const wide = unit === 1 && !face ? 1 : 2,
            tall = face ? unit : 1;
          for (let a = 0; a < tall; a++)
            for (let b = 0; b < wide; b++)
              dot(
                Math.round(at.x * unit) + b,
                Math.round(at.y * unit) + a,
                keys["rbgyvp"[j % 6]],
              );
        }
        break;
      case "butterfly": {
        // Wings in its own four colors grow from behind the round body.
        const wing = [
          "...AAAA./.AARRRRA/ARRHHRRR/ARHRRRRR/ARRRRRRR/.ARRRRRR/..AAARRR/..AGGGGG/.AGGgGGG/.AGGGGGG/..AGGGA./...AAA..",
          "..AAA./.ARRRA/ARHRRR/ARHRRR/ARRRRR/.ARRRR/..AARR/..AGGG/.AGgGG/.AGGGG/..AGGA/...AA.",
          ".AA./ARRA/ARRR/ARRR/ARRR/ARRR/.AAR/.AGG/AGgG/AGGG/.AGA/..A.",
        ][[0, 1, 2, 1][i % 4]];
        const own = Object.fromEntries([..."ARHGgBYyb"].map((k) => [k, k]));
        const span = wing.indexOf("/");
        const y = feet - 15;
        stamp(13 - span, y, wing, own);
        stamp(
          23,
          y,
          wing
            .split("/")
            .map((row) => [...row].reverse().join(""))
            .join("/")
            .replace(
              /[RHGg]/g,
              (k) => ({ R: "B", H: "W", G: "Y", g: "y" })[k]!,
            ),
          { ...own, W: "W" },
        );
        break;
      }
    }
    // The top of the head, where a hat takes the place of other headwear.
    const crown = feet - sprite.frames.idle.length + 4;
    for (let y = 0; y < body.length; y++) {
      const row = body[y];
      const py = feet - body.length + y;
      if (id === "wizard" && py < crown) continue;
      const start = (width - row.length) / 2 + shift;
      for (let x = 0; x < row.length; x++) {
        const k = row[x];
        if (k !== ".") dot(start + x, py, move.red ? reddened(k) : k);
      }
    }
    scene?.front?.(stage!);
    if (id === "eating") {
      // Three bites, then a happy chew before the next sandwich.
      const bite = Math.floor(i / 6),
        beat = i % 6;
      if (bite < 3) {
        const eaten = bite + (beat > 2 ? 1 : 0);
        const size = unit > 1 ? 3 : 1;
        const up = lift(beat, 1, 4);
        prop(
          sandwich,
          middle - 1 - eaten * size,
          head.mouth + (unit > 1 ? 2 : 1) - Math.round(up * unit * 1.5),
          eaten * size,
        );
        if (beat > 2)
          for (let j = 0; j < 4; j++)
            dot(
              left + middle + [-3, 4, -1, 2][j] * unit,
              above + head.mouth + (beat - 2 + (j % 2)) * unit,
              ink(sandwich.fine.ink[j % 2 ? "b" : "#"]),
            );
      }
    }
    if (id === "sipping")
      prop(
        latte,
        middle - 3 * unit,
        head.mouth + unit * 2 - Math.round(lift(i, 7, 17) * unit * 2) - unit,
      );
    if (id === "assembling")
      prop(
        wrench[(i >> 1) % 2],
        middle + unit,
        head.mouth - (unit - 1) - ((i >> 1) % 2 ? 0 : unit),
      );
    if (id === "beats") {
      const w = unit > 1 ? 6 : 2,
        h = unit > 1 ? 10 : 4;
      for (const [x, shine] of [
        [head.left - w / 2, unit > 1 ? 1 : 0],
        [head.right - w / 2, unit > 1 ? 3 : 1],
      ])
        for (let dy = 0; dy < h; dy++)
          for (let dx = 0; dx < w; dx++) {
            const rim = dx === 0 || dx === w - 1 || dy === 0 || dy === h - 1;
            const corner =
              (dx === 0 || dx === w - 1) && (dy === 0 || dy === h - 1);
            if (unit > 1 && corner) continue;
            dot(
              left + x + dx,
              above + head.ear - h / 2 + dy,
              ink(
                unit > 1 && rim
                  ? phones.line
                  : dx === shine
                    ? phones.lit
                    : phones.base,
              ),
            );
          }
    }
    if (id === "wizard") {
      // The brim rests on the flat top of the head.
      stamp(
        10.5,
        crown - 9,
        "......kkk....../.....kvvk....../.....kvvvk...../....kvlvvk...../....kvvvyvk..../...kvvvyyyvk.../...kvvvvyvvk.../..kyyyyyyyyyk../.kvvvvvvvvvvvk./kkkkkkkkkkkkkkk",
      );
      [
        [7, 9],
        [29, 7],
        [5, 18],
        [32, 16],
        [27, 2],
      ].forEach(([x, y], j) => sparkle(x, y, i + j * 3));
    }
    const pixels = gridDecoder.decode(grid);
    const rows = [];
    for (let offset = 0; offset < grid.length; offset += width)
      rows.push(pixels.slice(offset, offset + width));
    frames[name] = rows;
  });
  return { ...worn, size: { width, height }, palette, frames };
}
