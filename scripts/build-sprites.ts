import { wordmark } from "../web/src/wordmark";
import { renderHero } from "./render-hero-banner";
import { renderClassicShowcase } from "./render-showcase-classic";
import { cpSync, mkdirSync, readdirSync, rmSync, writeFileSync } from "node:fs";
import { PNG } from "pngjs";
import {
  accessoriesSchema,
  spriteSchema,
  type Sprite,
  type Entry,
} from "./schema";
import { pixels } from "../web/src/pixels";
const order =
  "gpt gemini glm deepseek claude qwen grok meta kimi minimax claude-classic codex-classic gemini-classic opencode-classic grok-classic qwen-classic".split(
    " ",
  );
const sprites: Sprite[] = [];
for (const dir of readdirSync("agents").sort()) {
  if (dir.endsWith(".json")) continue;
  const file = "agents/" + dir + "/sprite.json";
  const parsed = spriteSchema.safeParse(await Bun.file(file).json());
  if (!parsed.success) throw Error(file + " " + parsed.error.message);
  if (parsed.data.id !== dir) throw Error(file + " id must match directory");
  sprites.push(parsed.data);
}
accessoriesSchema.parse(await Bun.file("agents/accessories.json").json());
const rank = (s: Sprite) =>
  order.includes(s.id) ? order.indexOf(s.id) : Infinity;
sprites.sort((a, b) => rank(a) - rank(b));
function png(s: Sprite, scale: number) {
  const { width, height, data } = pixels(s, "idle", scale);
  const out = new PNG({ width, height });
  out.data.set(data);
  return out;
}
function save(file: string, p: PNG) {
  writeFileSync(file, PNG.sync.write(p));
}
const index: Entry[] = sprites.map(({ palette, frames, ...rest }) => ({
  ...rest,
  poses: Object.keys(frames),
}));
for (const s of sprites) {
  save("agents/" + s.id + "/1x.png", png(s, 1));
  save("agents/" + s.id + "/preview.png", png(s, 6));
}
writeFileSync("agents/index.json", JSON.stringify(index, null, 2) + "\n");
mkdirSync("assets", { recursive: true });
const hero = renderHero(sprites);
writeFileSync("assets/showcase-pastel.png", hero);
mkdirSync("web/public", { recursive: true });
writeFileSync("web/public/showcase-pastel.png", hero);
{
  const group = ["claude", "codex", "gemini", "grok", "opencode", "qwen"].map(
    (id) => sprites.find((s) => s.id === id + "-classic")!,
  );
  // The README and X get the office scene, the Gallery carousel keeps the strip.
  writeFileSync("assets/showcase-classic.png", renderClassicShowcase(group));
  const cell = 150;
  const width = group.length * cell;
  const banner = new PNG({ width, height: cell });
  for (let i = 0; i < width * cell; i++)
    banner.data.writeUInt32BE(
      i >= width * (cell - 30) ? 0x342e50ff : 0xf6f2ffff,
      i * 4,
    );
  group.forEach((s, i) => {
    const p = png(s, 96 / s.size.width);
    const left = i * cell + (cell - p.width) / 2;
    const top = cell - 18 - p.height;
    for (let y = 0; y < p.height; y++)
      for (let x = 0; x < p.width; x++) {
        const offset = 4 * (y * p.width + x);
        if (p.data[offset + 3])
          banner.data.writeUInt32BE(
            p.data.readUInt32BE(offset),
            4 * ((top + y) * width + left + x),
          );
      }
  });
  save("assets/showcase-classic-strip.png", banner);

  const scale = 4;
  const logo = new PNG({ width: 154 + wordmark.width * scale, height: 96 });
  function buddy(sprite: Sprite, left: number, top: number, angle: number) {
    const source = png(sprite, 3);
    const radians = (angle * Math.PI) / 180;
    const c = Math.cos(radians),
      s = Math.sin(radians);
    // Inverse mapping keeps the tilted sprites on the nearest pixel.
    for (let y = -28; y < 28; y++) {
      for (let x = -28; x < 28; x++) {
        const u = Math.floor(c * (x + 0.5) + s * (y + 0.5)) + 24;
        const v = Math.floor(c * (y + 0.5) - s * (x + 0.5)) + 24;
        if (u < 0 || v < 0 || u >= source.width || v >= source.height) continue;
        const offset = 4 * (v * source.width + u);
        if (source.data[offset + 3])
          logo.data.writeUInt32BE(
            source.data.readUInt32BE(offset),
            4 * ((top + y) * logo.width + left + x),
          );
      }
    }
  }
  const [pip, codex, gemini] = group;
  buddy(pip, 28, 51, -10);
  buddy(gemini, 108, 51, 10);
  buddy(codex, 68, 43, 0);

  // Draw the outline and dropped shadow before filling the lettering.
  for (const border of [2, 0]) {
    for (const { x, y, width } of wordmark.runs) {
      for (let j = -border; j < scale + border + (border ? 1 : 0); j++)
        for (let i = -border; i < width * scale + border; i++)
          logo.data.writeUInt32BE(
            border ? 0x221f35ff : 0xffffffff,
            4 * ((32 + y * scale + j) * logo.width + 150 + x * scale + i),
          );
    }
  }
  save("assets/logo-banner.png", logo);
}
rmSync("web/public/agents", { recursive: true, force: true });
cpSync("agents", "web/public/agents", { recursive: true });
console.log("Built", sprites.length, "agents");
