import type { Accessory, Head, Layer, Sprite } from "../../scripts/schema";
import { accessoriesSchema } from "../../scripts/schema";
import source from "../../agents/accessories.json";

const { accessories, heads } = accessoriesSchema.parse(source);
export { accessories };

/** Accessories live on a 16px grid. Pastel sprites have twice the detail. */
const GRID = 16;
// Nest brims below the bonnet, crest or ears, leaving clips and halos alone.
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
  icon = false,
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
        !(icon && l.icon === false) &&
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
    raisedCrowns.has(sprite.id) && tuckedHats.has(accessory.id) ? 2 : 0;
  const top = Math.floor(firstRow(rows) / cell) + tuck;
  return place(
    accessory,
    head,
    view,
    !!known?.brightRims,
    step,
    false,
    phase,
  ).map((p) => ({
    ...p,
    x: flip ? GRID - 1 - p.x : p.x,
    y: p.y + top,
  }));
}

/** Gives every color a palette key that is not taken yet. */
export function inkFor(palette: Record<string, string>) {
  const keys = new Map<string, string>();
  return (color: string) => {
    if (!keys.has(color)) {
      let code = 33;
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
export function equip(sprite: Sprite, accessory?: Accessory): Sprite {
  if (!accessory) return sprite;
  if (tuckedHats.has(accessory.id)) sprite = bareheaded(sprite);
  const cell = sprite.size.width / GRID;
  // Keep the original poses addressable. Short loops need enough distinct
  // poses for a full turn even when the body is stationary or has two steps.
  if (accessory.id === "propeller_cap") {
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
    (pose) => [pose, wornPixels(sprite, accessory, pose)] as const,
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

/** The accessory on its own, cropped, as a one-frame sprite. */
export function accessoryIcon(accessory: Accessory): Sprite {
  const pixels = place(
    accessory,
    heads["claude-classic"].front,
    "front",
    false,
    0,
    true,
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
