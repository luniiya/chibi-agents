import { PNG } from "pngjs";
import { join } from "node:path";
import { spriteSchema, type Sprite } from "./schema";
import { Pen, type Surface } from "../web/src/pen";
import { makeRoom, type Room } from "../web/src/play";
import { scenes } from "../web/src/worlds";
import { pixels } from "../web/src/pixels";
import { fit } from "../web/src/Art";
import { frameAt } from "../web/src/library";
import { activitiesFor, clipDrop, renderClip } from "../web/src/activities";

/** 320 by 180 room pixels, scaled 5 times: 1600 by 900, the 16:9 of a post. */
const W = 320,
  H = 180,
  SCALE = 5;

/** A tiny canvas that only knows the calls room art is made of. */
class Layer implements Surface {
  data = new Float32Array(W * H * 4);
  fillStyle: Surface["fillStyle"] = "#000";
  fillRect(x: number, y: number, w: number, h: number) {
    const [r, g, b, a] = color(String(this.fillStyle));
    for (let j = Math.max(0, y); j < Math.min(H, y + h); j++)
      for (let i = Math.max(0, x); i < Math.min(W, x + w); i++)
        this.blend(i, j, r, g, b, a);
  }
  clearRect(x: number, y: number, w: number, h: number) {
    for (let j = Math.max(0, y); j < Math.min(H, y + h); j++)
      this.data.fill(
        0,
        (j * W + Math.max(0, x)) * 4,
        (j * W + Math.min(W, x + w)) * 4,
      );
  }
  /** Source over, the way a canvas puts one pixel on another. */
  blend(i: number, j: number, r: number, g: number, b: number, a: number) {
    if (a <= 0) return;
    const o = (j * W + i) * 4,
      d = this.data;
    const under = d[o + 3] * (1 - a),
      out = a + under;
    d[o] = (r * a + d[o] * under) / out;
    d[o + 1] = (g * a + d[o + 1] * under) / out;
    d[o + 2] = (b * a + d[o + 2] * under) / out;
    d[o + 3] = out;
  }
  draw(top: Layer) {
    const s = top.data;
    for (let j = 0; j < H; j++)
      for (let i = 0; i < W; i++) {
        const o = (j * W + i) * 4;
        this.blend(i, j, s[o], s[o + 1], s[o + 2], s[o + 3]);
      }
  }
  image(
    art: { data: Uint8ClampedArray; width: number; height: number },
    x: number,
    y: number,
  ) {
    for (let j = 0; j < art.height; j++)
      for (let i = 0; i < art.width; i++) {
        const o = (j * art.width + i) * 4;
        const px = x + i,
          py = y + j;
        if (px < 0 || py < 0 || px >= W || py >= H) continue;
        const a = art.data[o + 3] / 255;
        this.blend(px, py, art.data[o], art.data[o + 1], art.data[o + 2], a);
      }
  }
}

function color(css: string): [number, number, number, number] {
  let hex = /^#([0-9a-f]+)$/i.exec(css)?.[1];
  if (hex && hex.length <= 4) hex = [...hex].map((c) => c + c).join("");
  if (hex && (hex.length === 6 || hex.length === 8)) {
    const n = (k: number) => parseInt(hex!.slice(k, k + 2), 16);
    return [n(0), n(2), n(4), hex.length === 8 ? n(6) / 255 : 1];
  }
  const rgb = /^rgba?\(([^)]+)\)$/.exec(css)?.[1].split(",").map(Number);
  if (rgb) return [rgb[0], rgb[1], rgb[2], rgb[3] ?? 1];
  throw Error("Unknown color " + css);
}

/** One buddy: who, where their feet are, and what they are up to. */
type Buddy = {
  id: string;
  x: number;
  y: number;
  /** A native pose, or a library clip and the frame to show. */
  pose?: string;
  clip?: { id: string; frame: number };
  flip?: boolean;
  seat?: "desk" | "couch";
};

/** The art and how far above the feet its top sits, as the Mini-Office draws it. */
function figure(sprite: Sprite, buddy: Buddy) {
  const scale = fit(sprite, 1);
  const idle = sprite.frames.idle;
  const lastRow = idle.findLastIndex((row) => /[^.]/.test(row));
  const feet = (lastRow + 1) * scale;
  const under = (idle.length - 1 - lastRow) * scale;
  if (buddy.clip) {
    const anim = activitiesFor(sprite).find((a) => a.id === buddy.clip!.id);
    if (!anim) throw Error(sprite.id + " has no " + buddy.clip.id);
    const art = renderClip(sprite, anim, undefined, true);
    const image = pixels(art, frameAt(anim, buddy.clip.frame), scale, false);
    return {
      image,
      above: image.height - clipDrop(sprite, anim.id) * scale - under,
    };
  }
  const image = pixels(sprite, buddy.pose ?? "idle", scale, buddy.flip);
  return { image, above: feet };
}

export function cast(room: Room): Buddy[] {
  const { desk, couch } = room.spots;
  return [
    {
      id: "opencode-classic",
      ...desk.seat,
      seat: "desk",
      clip: { id: "working", frame: 2 },
    },
    {
      id: "gemini-classic",
      ...couch.seat,
      seat: "couch",
      clip: { id: "sipping", frame: 9 },
    },
    // The three stars, front and center on the rug.
    { id: "claude-classic", x: 119, y: 146 },
    { id: "codex-classic", x: 161, y: 148, pose: "idle_right" },
    { id: "grok-classic", x: 201, y: 147, pose: "idle_left" },
    { id: "qwen-classic", x: 262, y: 140, pose: "idle_left" },
  ];
}

/** The Classic mascots hanging out in the Cozy Office, light mode. */
export function renderClassicShowcase(sprites: Sprite[], t = 12) {
  const room = makeRoom(W, H);
  const scene = scenes.office;
  const main = new Layer();
  const layer = (paint?: (p: Pen, room: Room) => void) => {
    if (!paint) return;
    const ink = new Layer();
    paint(new Pen(ink), room);
    main.draw(ink);
  };
  const buddies = cast(room).map((b) => {
    const sprite = sprites.find((s) => s.id === b.id);
    if (!sprite) throw Error("Missing " + b.id);
    return { ...b, ...figure(sprite, b) };
  });
  const paint = (b: (typeof buddies)[number]) =>
    main.image(b.image, b.x - Math.floor(b.image.width / 2), b.y - b.above);

  layer(scene.sky);
  scene.drift?.(new Pen(main), room, t);
  layer(scene.back);
  scene.glow?.(new Pen(main), room, t);
  layer(scene.behind);
  buddies.filter((b) => b.seat).forEach(paint);
  layer(scene.front);
  scene.live(new Pen(main), room, t, true);
  const standing = buddies.filter((b) => !b.seat).sort((a, b) => a.y - b.y);
  for (const b of standing)
    new Pen(main).at(b.x, b.y).soft(scene.shadow, -10, -2, 20, 4);
  standing.forEach(paint);

  const png = new PNG({ width: W * SCALE, height: H * SCALE });
  for (let y = 0; y < png.height; y++)
    for (let x = 0; x < png.width; x++) {
      const o = (Math.floor(y / SCALE) * W + Math.floor(x / SCALE)) * 4;
      if (main.data[o + 3] < 0.999) throw Error(`Hole in the room at ${o / 4}`);
      const p = (y * png.width + x) * 4;
      for (let c = 0; c < 3; c++)
        png.data[p + c] = Math.round(main.data[o + c]);
      png.data[p + 3] = 255;
    }
  return PNG.sync.write(png);
}

if (import.meta.main) {
  const root = join(import.meta.dir, "..");
  const ids = ["claude", "codex", "gemini", "grok", "opencode", "qwen"];
  const sprites = await Promise.all(
    ids.map(async (id) =>
      spriteSchema.parse(
        await Bun.file(
          join(root, "agents", id + "-classic", "sprite.json"),
        ).json(),
      ),
    ),
  );
  const t = Number(Bun.argv.find((a) => a.startsWith("--t="))?.slice(4) ?? 12);
  await Bun.write(
    "/tmp/chibi-showcase-classic.png",
    renderClassicShowcase(sprites, t),
  );
}
