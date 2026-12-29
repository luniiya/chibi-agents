import type { Accessory, Head, Layer, Sprite } from "../../scripts/schema";
import type { accessoriesSchema } from "../../scripts/schema";
import source from "../../agents/accessories.json";

// build-sprites validates this file before the site and library ship.
const { accessories, heads } = source as unknown as ReturnType<
  typeof accessoriesSchema.parse
>;
export { accessories };
export type Outfit = Accessory | Accessory[];
export const itemsOf = (value?: Outfit) =>
  value ? (Array.isArray(value) ? value : [value]) : [];
export const spins = (value?: Outfit) =>
  itemsOf(value).some((a) => a.id === "propeller_cap");
export function headAnchor(id: string) {
  return structuredClone(heads[id] ?? heads["pastel-chibi"]);
}
const hats = new Set([
  "antlers",
  "horns",
  "crown",
  "elf",
  "pumpkin",
  "party",
  "rainbow",
  "twintails",
  "helmet",
  "santa_hat",
  "witch_hat",
  "propeller_cap",
]);
function slot(a: Accessory) {
  if (hats.has(a.id)) return "hat";
  if (a.waist) return "waist";
  return a.layers[0]?.at;
}

export const canWear = (sprite: Sprite, accessory: Accessory) =>
  !accessory.exclude?.includes(sprite.id);
export const accessoriesFor = (sprite: Sprite) =>
  accessories.filter((a) => canWear(sprite, a));

/** Accessories live on a 16px grid. Pastel sprites have twice the detail. */
const GRID = 16;
// Each accessory cell covers two pixels on Pastel sprites. Tall crowns need a second cell.
const tuckedHats = new Set(["santa_hat", "witch_hat", "propeller_cap"]);
const raisedCrowns = new Set(["deepseek", "glm", "grok", "gpt"]);
/**
 * Hats that are part of a sprite's own art, so another hat can take their
 * place. Their colors turn into hair, `rows` deep from the top of the head.
 */
const ownHats: Record<string, { rows: number; hair: Record<string, string> }> =
  {
    deepseek: {
      rows: 11,
      hair: { W: "c", w: "b", v: "b", u: "h", g: "c", o: "c", y: "c" },
    },
  };
function bareheaded(sprite: Sprite): Sprite {
  const hat = ownHats[sprite.id];
  if (!hat) return sprite;
  const frames = Object.fromEntries(
    Object.entries(sprite.frames).map(([pose, rows]) => {
      const top = firstRow(rows);
      return [
        pose,
        rows.map((row, y) =>
          y > top + hat.rows
            ? row
            : row.replace(/./g, (key, x: number) => {
                const hair = hat.hair[key];
                if (hair !== "c") return hair ?? key;
                // Loose strands, like the rest of the hair.
                if ((x + 2 * y) % 7 === 0) return "b";
                return (x + 3 * y) % 11 === 0 ? "d" : hair;
              }),
        ),
      ];
    }),
  );
  return { ...sprite, frames };
}
type View = "front" | "side" | "back";
type Pixel = { x: number; y: number; color: string };

const firstRow = (rows: string[]) => rows.findIndex((r) => /[^.]/.test(r));

/** Anchors for a contributed sprite without its own entry, from its outline. */
function outlinedHead(rows: string[]): Head {
  const top = firstRow(rows);
  const row = rows[Math.min(rows.length - 1, top + 2)];
  const left = Math.max(0, row.search(/[^.]/));
  const right = Math.max(left, row.replace(/\.+$/, "").length - 1);
  return {
    top: [Math.floor((left + right) / 2), 0],
    ears: [
      [left, 1],
      [right, 1],
    ],
    pin: [right - 1, 0],
  };
}

function place(
  accessory: Accessory,
  head: Head,
  view: View,
  bright: boolean,
  step: number,
  category: Sprite["category"] | "icon",
  phase = step,
): Pixel[] {
  const [x, y] = head.top;
  const [eyeLeft, eyeRight] = head.eyes ?? [
    [x - 2, y + 1],
    [x + 3, y + 1],
  ];
  const anchors: Record<Layer["at"], readonly [number, number]> = {
    top: head.top,
    tuft: head.tuft ?? head.top,
    pin: head.pin,
    ear_left: head.ears[0],
    ear_right: head.ears[1],
    eye_left: eyeLeft,
    eye_right: eyeRight,
    bridge: [eyeLeft[0] + 3, eyeLeft[1]],
  };
  const palette = (bright && accessory.brightPalette) || accessory.palette;
  const hideCheeks = head.blush && accessory.id === "kawaii_bow";
  return accessory.layers
    .filter(
      (l) =>
        (!l.views || l.views.includes(view)) &&
        (category === "icon"
          ? l.icon !== false
          : !l.category || l.category === category) &&
        !(hideCheeks && l.at.startsWith("eye_")),
    )
    .flatMap((l) => {
      const [ax, ay] = anchors[l.at];
      // The bridge stretches over whatever gap the two lenses leave.
      const rows =
        l.at === "bridge"
          ? l.rows.map((r) =>
              r[0].repeat(Math.max(0, eyeRight[0] - eyeLeft[0] - 5)),
            )
          : l.cycle
            ? [l.rows, ...l.cycle][phase % (1 + l.cycle.length)]
            : (step % 2 && l.alt) || l.rows;
      return rows.flatMap((row, dy) =>
        [...row].flatMap((ink, dx) =>
          palette[ink]
            ? [{ x: ax + l.dx + dx, y: ay + l.dy + dy, color: palette[ink] }]
            : [],
        ),
      );
    });
}

function wornPixels(sprite: Sprite, accessory: Accessory, pose: string) {
  const cell = sprite.size.width / GRID;
  const rows = sprite.frames[pose];
  const base = pose.replace(/\d+$/, "");
  const index = Number(pose.slice(base.length) || 1) - 1;
  const step = base.startsWith("walk") ? index : 0;
  // idle2 is the blink. The other three rotor positions use idle3 to idle5.
  const phase = base.startsWith("idle") ? [0, 3, 1, 2, 3][index] : index;
  const known = heads[sprite.id] ?? heads[sprite.category];
  const front = known?.front ?? outlinedHead(rows);
  const facing = base.match(/_(left|right|up)$/)?.[1];
  const view: View =
    facing === "up" ? "back" : facing && known?.side ? "side" : "front";
  const head = view === "side" ? known!.side! : front;
  const flip = facing === "left" || facing === "up";
  const tuck =
    sprite.category === "pastel-chibi" && tuckedHats.has(accessory.id)
      ? raisedCrowns.has(sprite.id)
        ? 2
        : 1
      : 0;
  const top = Math.floor(firstRow(rows) / cell) + tuck;
  return place(
    accessory,
    head,
    view,
    !!known?.brightRims,
    step,
    sprite.category,
    phase,
  ).map((p) => ({
    ...p,
    x: flip ? GRID - 1 - p.x : p.x,
    y: p.y + top,
  }));
}

type Waist = NonNullable<Accessory["waist"]>;
const lumaOf = (hex: string) =>
  (0.299 * parseInt(hex.slice(1, 3), 16) +
    0.587 * parseInt(hex.slice(3, 5), 16) +
    0.114 * parseInt(hex.slice(5, 7), 16)) /
  255;
/** Painted stretches of a row, as [first, last] columns. */
function runs(row: string, keep = (k: string) => k !== ".") {
  const out: [number, number][] = [];
  for (let x = 0; x < row.length; x++) {
    if (!keep(row[x])) continue;
    const start = x;
    while (x + 1 < row.length && keep(row[x + 1])) x++;
    out.push([start, x]);
  }
  return out;
}
/**
 * The key a sprite draws its outline with: the one around its edge, as long
 * as it is a thin line and not the body itself, like Pip's orange.
 */
function outlineOf(rows: string[]) {
  const edge = new Map<string, number>();
  let painted = 0;
  rows.forEach((row, y) =>
    [...row].forEach((k, x) => {
      if (k === ".") return;
      painted++;
      const near = [rows[y - 1]?.[x], rows[y + 1]?.[x], row[x - 1], row[x + 1]];
      if (near.some((n) => n === undefined || n === "."))
        edge.set(k, (edge.get(k) ?? 0) + 1);
    }),
  );
  const [key, count] = [...edge].sort((a, b) => b[1] - a[1])[0] ?? [];
  const total = rows.join("").split(key ?? "").length - 1;
  return key && count && total < painted / 2 ? key : undefined;
}

/** Where the clothes go on one frame: rows, and the columns of each. */
function waistline(
  rows: string[],
  center: number,
  cell: number,
  outline?: string,
) {
  const isFill = (k: string) => k !== "." && k !== outline;
  const feet = rows.findLastIndex((row) => /[^.]/.test(row));
  if (feet < 0) return;
  // Legs are the rows at the bottom where the body splits in two or more.
  // On 16 pixel bodies an outline down the middle is enough of a split.
  const split = (row: string) =>
    runs(row).length > 1 ||
    (cell === 1 &&
      !isFill(row[center] ?? ".") &&
      !isFill(row[center - 1] ?? "."));
  let legsTop = feet + 1;
  while (legsTop > 0 && split(rows[legsTop - 1])) legsTop--;
  const legs = feet + 1 - legsTop;
  // Without legs, the last row is where it stands.
  if (!legs) legsTop = feet + 1 - cell;
  const hips = legsTop - cell;
  const beltTop = hips - cell;
  if (beltTop < 0) return;
  // Fine sprites keep their shoes. Classic legs are too short to spare any.
  const covered = !legs
    ? 0
    : cell > 1
      ? Math.max(1, legs - 2 * cell + 2)
      : legs;
  /** The stretch of a belt row around the middle of the body. */
  const around = (row: string) => {
    for (let d = 0; d <= 2 * cell; d++)
      for (const x of [center - d, center + d])
        if (row[x] && isFill(row[x]))
          return runs(row, isFill).find(([a, b]) => a <= x && x <= b)!;
  };
  const belt = Array.from({ length: cell }, (_, i) =>
    around(rows[beltTop + i]),
  );
  const spans = belt.filter((b) => b !== undefined);
  if (!spans.length) return;
  const left = Math.min(...spans.map(([a]) => a)) - 1;
  const right = Math.max(...spans.map(([, b]) => b)) + 1;
  const last = spans.at(-1)!;
  return {
    beltTop,
    belt,
    /** Where a buckle of two cells sits, centered on the belt. */
    buckle: Math.round((last[0] + last[1] + 1) / 2) - cell,
    hips,
    bottom: legsTop + covered - 1,
    legsTop,
    left,
    right,
    isFill,
  };
}

/**
 * Pants and a belt on the sprite's own pixels, from the waist to the ankles.
 * The outline stays, so they take the shape of every body, pose and step.
 */
function dress(sprite: Sprite, accessory: Accessory, waist: Waist): Sprite {
  const cell = sprite.size.width / GRID;
  const palette = { ...sprite.palette };
  const ink = inkFor(palette);
  // Clips carry only their own frames, so the first one stands in for idle.
  const base = sprite.frames.idle ?? Object.values(sprite.frames)[0];
  const outline = outlineOf(base);
  const known = heads[sprite.id] ?? heads[sprite.category];
  const middleOf = (pose: string, rows: string[]) => {
    const facing = pose.replace(/\d+$/, "").match(/_(left|right|up)$/)?.[1];
    const head =
      facing && facing !== "up" && known?.side
        ? known.side
        : (known?.front ?? outlinedHead(rows));
    const x =
      facing === "left" || facing === "up"
        ? GRID - 1 - head.top[0]
        : head.top[0];
    return { middle: x * cell + Math.floor(cell / 2), front: !facing };
  };
  // Lighter and darker parts of the body stay lighter and darker cloth.
  const lumas = Object.fromEntries(
    Object.entries(sprite.palette).map(([k, v]) => [k, lumaOf(v)]),
  );
  const idle = waistline(base, middleOf("idle", base).middle, cell, outline);
  const zone: string[] = [];
  if (idle)
    for (
      let y = idle.hips;
      y <= Math.max(idle.hips + cell - 1, idle.bottom);
      y++
    )
      for (let x = idle.left; x <= idle.right; x++) {
        const k = base[y]?.[x];
        if (k && idle.isFill(k)) zone.push(k);
      }
  const levels = zone.map((k) => lumas[k]);
  const [low, high] = [Math.min(...levels), Math.max(...levels)];
  // A blue body gets charcoal, so the pants still read as pants.
  const mean = [1, 3, 5].map(
    (j) =>
      zone.reduce((n, k) => n + parseInt(palette[k].slice(j, j + 2), 16), 0) /
      Math.max(1, zone.length),
  );
  const denim = accessory.palette[waist.pants[1]];
  const close =
    Math.hypot(
      ...[1, 3, 5].map((j, i) => parseInt(denim.slice(j, j + 2), 16) - mean[i]),
    ) < 90;
  const cloth = (close ? waist.darkPants : waist.pants).map((k) =>
    ink(accessory.palette[k]),
  );
  const tone = (k: string) => {
    if (!(high - low > 0.08)) return cloth[1];
    const t = ((lumas[k] ?? low) - low) / (high - low);
    return cloth[t > 0.66 ? 0 : t < 0.33 ? 2 : 1];
  };
  const leather = ink(accessory.palette[waist.belt]);
  const gold = [waist.buckle, waist.buckleShade].map((k) =>
    ink(accessory.palette[k]),
  );

  const frames = Object.fromEntries(
    Object.entries(sprite.frames).map(([pose, rows]) => {
      const { middle, front } = middleOf(pose, rows);
      const w = waistline(rows, middle, cell, outline);
      if (!w) return [pose, rows];
      const grid = rows.map((row) => [...row]);
      w.belt.forEach((span, i) => {
        if (!span) return;
        for (let x = span[0]; x <= span[1]; x++) {
          const buckle = front && x >= w.buckle && x < w.buckle + 2 * cell;
          // On fine sprites the lower half and the far edge are in shade.
          const shade =
            cell > 1 &&
            (i > 0 || x === w.buckle + 2 * cell - 1) &&
            x !== w.buckle;
          grid[w.beltTop + i][x] = buckle ? gold[shade ? 1 : 0] : leather;
        }
      });
      // Stick legs, all outline, get colored in themselves.
      let solid = false;
      for (let y = w.hips; y <= w.bottom; y++)
        for (let x = w.left; x <= w.right; x++)
          if (rows[y][x] && w.isFill(rows[y][x])) solid = true;
      const wearable = solid ? w.isFill : (k: string) => k !== ".";
      // Hips take every stretch that meets the belt. Each leg row takes what
      // hangs from the row above, which leaves tails and hands alone.
      const worn = new Set<string>();
      for (let y = w.hips; y <= Math.max(w.hips + cell - 1, w.bottom); y++) {
        if (y > w.hips + cell - 1 && y < w.legsTop) continue;
        for (const [a, b] of runs(rows[y], wearable)) {
          const meets =
            y < w.legsTop
              ? b >= w.left && a <= w.right
              : Array.from({ length: b - a + 3 }, (_, i) => a - 1 + i).some(
                  (x) => worn.has(x + "," + (y - 1)),
                );
          if (!meets) continue;
          for (let x = a; x <= b; x++) {
            worn.add(x + "," + y);
            grid[y][x] = solid ? tone(rows[y][x]) : cloth[1];
          }
        }
      }
      return [pose, grid.map((row) => row.join(""))];
    }),
  );
  return { ...sprite, palette, frames };
}

/** Gives every color a palette key that is not taken yet. */
export function inkFor(palette: Record<string, string>) {
  const keys = new Map<string, string>();
  let code = 33;
  return (color: string) => {
    if (!keys.has(color)) {
      while (
        '."\\'.includes(String.fromCharCode(code)) ||
        palette[String.fromCharCode(code)]
      )
        code++;
      palette[String.fromCharCode(code)] = color;
      keys.set(color, String.fromCharCode(code));
    }
    return keys.get(color)!;
  };
}

/**
 * Draws an accessory into every frame. The canvas grows at the top and evenly
 * at the sides when something sticks out, so the feet stay bottom center.
 */
export function equip(sprite: Sprite, outfit?: Outfit): Sprite {
  const items = itemsOf(outfit).filter((a) => canWear(sprite, a));
  if (items.some((a) => hats.has(a.id))) sprite = bareheaded(sprite);
  for (const a of items) if (a.waist) sprite = dress(sprite, a, a.waist);
  if (!items.some((a) => a.layers.length)) return sprite;
  const cell = sprite.size.width / GRID;
  // Keep the original poses addressable. Short loops need enough distinct
  // poses for a full turn even when the body is stationary or has two steps.
  if (spins(items)) {
    const frames = { ...sprite.frames };
    for (const pose of Object.keys(frames)) {
      if (!/^(idle|walk|sleep|work)(_[a-z]+)?$/.test(pose)) continue;
      const body = [frames[pose], frames[pose + "2"] ?? frames[pose]];
      for (let i = 1; i < 4; i++)
        frames[pose + (i + 1)] ??= body[pose.startsWith("idle") ? 0 : i % 2];
      if (pose.startsWith("idle")) frames[pose + "5"] = body[0];
    }
    sprite = { ...sprite, frames };
  }
  const worn = Object.keys(sprite.frames).map(
    (pose) =>
      [pose, items.flatMap((a) => wornPixels(sprite, a, pose))] as const,
  );
  const all = worn.flatMap(([, pixels]) => pixels);
  const padTop = Math.max(0, ...all.map((p) => -p.y));
  const padX = Math.max(0, ...all.map((p) => Math.max(-p.x, p.x - GRID + 1)));
  const width = sprite.size.width + 2 * padX * cell;
  const palette = { ...sprite.palette };
  const ink = inkFor(palette);
  const eyeInk = heads[sprite.id]?.eyeInk;
  const frames = Object.fromEntries(
    worn.map(([pose, pixels]) => {
      const side = ".".repeat(padX * cell);
      const grid = [
        ...Array.from({ length: padTop * cell }, () => ".".repeat(width)),
        ...sprite.frames[pose].map((row) => side + row + side),
      ].map((row) => [...row]);
      for (const p of pixels)
        for (let dy = 0; dy < cell; dy++)
          for (let dx = 0; dx < cell; dx++) {
            const row = grid[(p.y + padTop) * cell + dy];
            const x = (p.x + padX) * cell + dx;
            if (row && !eyeInk?.includes(row[x])) row[x] = ink(p.color);
          }
      return [pose, grid.map((row) => row.join(""))];
    }),
  );
  return {
    ...sprite,
    size: { width, height: sprite.size.height + padTop * cell },
    palette,
    frames,
  };
}

// Only new palette keys are paint. This excludes transparent holes, protected
// eyes and the hair revealed by removing native headwear. Align by the feet.
function footprint(sprite: Sprite, item: Accessory) {
  const worn = equip(sprite, item);
  const dx = (worn.size.width - sprite.size.width) / 2,
    dy = worn.size.height - sprite.size.height;
  const points = new Set<string>();
  for (const [pose, rows] of Object.entries(worn.frames)) {
    rows.forEach((row, y) => {
      for (let x = 0; x < row.length; x++) {
        const ink = row[x];
        if (ink !== "." && !Object.hasOwn(sprite.palette, ink))
          points.add(pose + ":" + (x - dx) + "," + (y - dy));
      }
    });
  }
  return points;
}
function overlap(a: Set<string>, b: Set<string>) {
  for (const key of a) if (b.has(key)) return true;
  return false;
}
export function collisions(sprite: Sprite, items: Accessory[]) {
  const conflicts: [string, string][] = [];
  const masks = new Map<Accessory, Set<string>>();
  function pixels(a: Accessory) {
    if (!masks.has(a)) masks.set(a, footprint(sprite, a));
    return masks.get(a)!;
  }
  for (const [i, a] of items.entries())
    for (const b of items.slice(i + 1)) {
      if (slot(a) === slot(b) || overlap(pixels(a), pixels(b)))
        conflicts.push([a.id, b.id]);
    }
  return {
    ok: !conflicts.length && items.every((a) => canWear(sprite, a)),
    conflicts,
  };
}
// The last selection wins, leaving unrelated pieces in place.
export function combine(
  sprite: Sprite,
  items: Accessory[],
): Outfit | undefined {
  const { conflicts } = collisions(sprite, items);
  let kept: Accessory[] = [];
  for (const a of items) {
    if (!canWear(sprite, a)) continue;

    kept = kept.filter(
      (b) =>
        !conflicts.some(([left, right]) => left === b.id && right === a.id),
    );
    kept.push(a);
  }
  return kept.length > 1 ? kept : kept[0];
}

/** The accessory on its own, cropped, as a one-frame sprite. */
export function accessoryIcon(accessory: Accessory): Sprite {
  const pixels = accessory.waist
    ? accessory.waist.icon.flatMap((row, y) =>
        [...row].flatMap((k, x) =>
          accessory.palette[k] ? [{ x, y, color: accessory.palette[k] }] : [],
        ),
      )
    : place(
        accessory,
        heads["claude-classic"].front,
        "front",
        false,
        0,
        "icon",
      );
  const xs = pixels.map((p) => p.x),
    ys = pixels.map((p) => p.y);
  const [left, top] = [Math.min(...xs), Math.min(...ys)];
  const size = {
    width: Math.max(...xs) - left + 1,
    height: Math.max(...ys) - top + 1,
  };
  const palette: Record<string, string> = {};
  const ink = inkFor(palette);
  const grid = Array.from({ length: size.height }, () =>
    Array<string>(size.width).fill("."),
  );
  for (const p of pixels) grid[p.y - top][p.x - left] = ink(p.color);
  return {
    id: accessory.id,
    name: accessory.name,
    family: "accessory",
    category: "classic",
    size,
    author: "Luniiya",
    license: "MIT",
    tags: ["accessory"],
    palette,
    frames: { idle: grid.map((row) => row.join("")) },
  };
}
