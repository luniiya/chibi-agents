import { renderHero } from "./render-hero-banner";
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
  save("assets/showcase-classic.png", banner);

  // Keep the README lockup self-contained when served through GitHub.
  function buddy(sprite: Sprite, name: string) {
    const data = PNG.sync.write(png(sprite, 1)).toString("base64");
    return `<image class="${name}" width="48" height="48" href="data:image/png;base64,${data}"/>`;
  }
  const [pip, codex, gemini] = group;
  writeFileSync(
    "assets/logo-banner.svg",
    `<svg xmlns="http://www.w3.org/2000/svg" width="374" height="96" viewBox="0 0 374 96">
  <style>
    image {
      image-rendering: pixelated;
      transform-origin: 24px 24px;
      animation: bloom 760ms cubic-bezier(.22, 1, .36, 1) backwards;
    }
    .pip { transform: translate(2px, 27px) rotate(-10deg); --start: 14px }
    .codex { transform: translate(42px, 19px); --start: 42px; animation-delay: 55ms }
    .gemini { transform: translate(82px, 27px) rotate(10deg); --start: 70px; animation-delay: 110ms }
    @keyframes bloom {
      from { transform: translate(var(--start), 31px) scale(.84); filter: grayscale(1) }
      65% { filter: grayscale(0) }
    }
    @media (prefers-reduced-motion: reduce) { image { animation: none } }
    text { fill: #18181b; font: bold 36px system-ui, sans-serif; letter-spacing: -1px }
    @media (prefers-color-scheme: dark) { text { fill: #fafafa } }
  </style>
  ${buddy(pip, "pip")}
  ${buddy(gemini, "gemini")}
  ${buddy(codex, "codex")}
  <text x="150" y="60" textLength="220" lengthAdjust="spacingAndGlyphs">chibi-agents</text>
</svg>
`,
  );
}
rmSync("web/public/agents", { recursive: true, force: true });
cpSync("agents", "web/public/agents", { recursive: true });
console.log("Built", sprites.length, "agents");
