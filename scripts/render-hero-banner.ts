import { PNG } from "pngjs";
import { join } from "node:path";
import { spriteSchema, type Sprite } from "./schema";

const panels = [
  ["gpt", 0xe2d4ff, 0xb89eff, 0xf5edff, 0x7143af],
  ["gemini", 0x5ee6b8, 0x5ec8f5, 0xa8f0e8, 0x087d82],
  ["glm", 0x222645, 0x4a558c, 0x8a95c9, 0x353963],
  ["deepseek", 0x52b8f5, 0x7fd3ff, 0xc4ebff, 0x205fad],
  ["claude", 0xe87d52, 0xf49f73, 0xffd3b8, 0xb64c26],
  ["qwen", 0x4a68d8, 0x6e8cf0, 0xb5c6ff, 0x354da5],
  ["grok", 0xb06ef0, 0xe878d8, 0xffc4ef, 0xa03689],
  ["meta", 0xc8d8e8, 0x78b4f0, 0xbfe0ff, 0x2361a6],
  ["kimi", 0x262c4a, 0x4b5380, 0x9ca6d4, 0x393561],
  ["minimax", 0xf27494, 0xff9cb8, 0xffd4e2, 0xbc365d],
] as const;
const marks = [
  "01000000010/10000000001/10000000001/11001110011/01111111110/00111111100/00011011000/00001010000",
  "00000100000/00000100000/00001110000/00001110000/00111111100/11111111111/00111111100/00001110000/00001110000/00000100000/00000100000",
  "111111111/111111111/000001110/000011100/000111000/001110000/011100000/111111111/111111111",
  "0000000001001/0000000001111/0000110000110/0111111100100/1111111111100/1011111111000/0111111110000/0011111000000",
  "0000110000/0110110110/0111111110/0011111100/1111001111/1111001111/0011111100/0111111110/0110110110/0000110000",
  "00001110000/00011111000/01001110010/11101110111/11110101011/01111011110/00000100000/00111011100/01111011110/01111011110/00110001100",
  "1110000000111/0111010101010/0011111111100/0011111111100/0000111110000/0000011100000/0000001000000",
  "0011100011100/0111110111110/1100111100011/1100011100011/1100011110011/0111110111110/0011100011100",
  "000111100/001110000/011100000/111000000/111000000/111000000/111100001/011111111/001111110/000111100",
  "00000010000/00001010000/00101010100/00101010100/10101010101/10101010101/10101010101/00101010100/00101010100/00001010000/00001000000",
];
// Each hex digit describes a row of a four-column glyph.
const font: Record<string, string> = {
  l: "4444444",
  G: "798bb97",
  P: "e99e888",
  T: "e444444",
  L: "888888f",
  M: "9ff9999",
  D: "e99999e",
  S: "788611e",
  C: "7888887",
  Q: "69999a5",
  K: "99acaa9",
  e: "0069f87",
  m: "009ff99",
  i: "4044444",
  n: "00e9999",
  p: "00e99e8",
  a: "00e1797",
  u: "0099997",
  d: "1179997",
  w: "0099ff6",
  r: "00bc888",
  o: "0069996",
  k: "889aca9",
  t: "044e443",
  x: "0099699",
};
const bayer = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
const W = 480,
  H = 252,
  white = 0xffffff;
function mix(a: number, b: number, t: number) {
  const channel = (s: number) =>
    Math.round(((a >> s) & 255) * (1 - t) + ((b >> s) & 255) * t) << s;
  return channel(16) | channel(8) | channel(0);
}
export function renderHero(sprites: Sprite[]) {
  const grid = new Uint32Array(W * H);
  function dot(x: number, y: number, color = white, opacity = 1) {
    if (x < 0 || x >= W || y < 0 || y >= H) return;
    const i = y * W + x;
    grid[i] = opacity === 1 ? color : mix(grid[i], color, opacity);
  }
  function stamp(
    x: number,
    y: number,
    art: string,
    color = white,
    scale = 1,
    opacity = 1,
  ) {
    const rows = art.split("/");
    const left = x - Math.floor((rows[0].length * scale) / 2),
      top = y - Math.floor((rows.length * scale) / 2);
    rows.forEach((row, j) =>
      [...row].forEach((v, i) => {
        if (v === "1")
          for (let k = 0; k < scale * scale; k++)
            dot(
              left + i * scale + (k % scale),
              top + j * scale + Math.floor(k / scale),
              color,
              opacity,
            );
      }),
    );
  }
  const tilt = (y: number) => Math.floor((y - 124) / 7);
  for (let y = 0; y < H; y++)
    for (let x = 0; x < W; x++) {
      const u = x - tilt(y),
        i = Math.max(0, Math.min(9, Math.floor(u / 48)));
      const [, a, b, c] = panels[i];
      const threshold = (bayer[(y % 4) * 4 + (x % 4)] + 0.5) / 16;
      const quant = (v: number, n: number) => Math.floor(v * n + threshold) / n;
      const t = quant((y / H) * 2, 9);
      let color = t < 1 ? mix(a, b, t) : mix(b, c, t - 1);
      const ray = (x + y * (i % 3 === 0 ? -0.95 : 0.76) + i * 21 + 300) % 86;
      if (ray < 9 || ray > 82) color = mix(color, white, ray < 9 ? 0.14 : 0.24);
      if (u > 0 && u < 480 && u % 48 < 2) color = white;
      const mist = Math.max(0, Math.min(1, (y - 165) / 67));
      dot(x, y, mix(color, white, quant(mist * mist * 0.95, 14)));
    }
  let seed = 42;
  const random = (n: number) => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed % n;
  };
  function star(x: number, y: number, r: number) {
    for (let j = -r; j <= r; j++)
      for (let k = -r; k <= r; k++)
        if ((Math.abs(j) + 1) * (Math.abs(k) + 1) <= r + 1) dot(x + k, y + j);
  }
  const crystal =
    "0001000/0011100/0101010/1001001/1001001/0101010/0101010/0011100/0001000";
  const bubble = "0011100/0100010/1010001/1000001/1000001/0100010/0011100";
  const team = panels.map(([id], i) => {
    const s = sprites.find((s) => s.id === id);
    if (!s) throw Error("Missing sprite " + id);
    const cx = 24 + i * 48,
      top = i % 2 ? 116 : 89;
    const sy = 62,
      sx = Math.max(20, cx + tilt(sy));
    for (let j = 0; j < 68; j++) {
      const y = random(207),
        x = cx + tilt(y) + random(42) - 20;
      if (Math.abs(y - sy) < 18 && Math.abs(x - sx) < 17) continue;
      if (j < 11) star(x, y, 1 + random(4));
      else dot(x, y, white, 0.35 + random(6) / 10);
    }
    for (let j = 0; j < 4; j++) {
      const y = [13, 32, 49, 76][j] + random(6);
      if (Math.abs(y - sy) < 17) continue;
      const x = cx + tilt(y) + (j % 2 ? 11 : -9);
      if (i === 0) stamp(Math.max(6, x), y, crystal, white, 1, 0.85);
      else if (i === 3)
        stamp(
          x,
          y,
          j === 1
            ? "0001000/0001000/1111111/0111110/0011100/0110110/0100010"
            : bubble,
          white,
          1,
          0.8,
        );
      else if (i === 4 || i === 5) stamp(x, y, marks[i], 0xffe6ef, 1, 0.78);
      else star(x, y, 4 + random(3));
    }
    const ink = i === 0 ? panels[i][4] : white;
    stamp(sx, sy + 2, marks[i], panels[i][4], 2, 0.35);
    stamp(sx, sy, marks[i], ink, 2);
    return { s, cx, top, i };
  });
  // Build scalloped banks of mist below the lineup.
  for (let layer = 0; layer < 3; layer++) {
    const edge = new Int16Array(W).fill(H);
    for (let x = -10; x < W + 20; x += 9 + random(13)) {
      const r = 9 + random(14),
        cy = 203 + layer * 11 + random(11);
      for (let k = -r; k <= r; k++)
        if (x + k >= 0 && x + k < W)
          edge[x + k] = Math.min(
            edge[x + k],
            cy - Math.round(Math.sqrt(r * r - k * k)),
          );
    }
    edge.forEach((h, x) => {
      for (let y = h; y < H; y++) dot(x, y, white, y === h ? 0.85 : 0.34);
    });
  }
  for (const { cx, top, i } of team) {
    for (let y = -3; y <= 3; y++)
      for (let x = -24; x <= 24; x++)
        if (x * x + 48 * y * y <= 576)
          dot(cx + x, top + 69 + y, panels[i][4], 0.28);
  }
  for (const { s, cx, top } of [...team].sort((a, b) => a.top - b.top)) {
    const pixels: [number, number, number][] = [];
    s.frames.idle.forEach((row, y) =>
      [...row].forEach((key, x) => {
        if (key !== ".")
          for (let k = 0; k < 4; k++)
            pixels.push([
              cx - 32 + (cx === 24 ? 5 : cx === 456 ? -5 : 0) + x * 2 + (k % 2),
              top + y * 2 + (k >> 1),
              parseInt(s.palette[key].slice(1), 16),
            ]);
      }),
    );
    for (const [x, y] of pixels) dot(x + 1, y + 3, 0x443867, 0.4);
    for (const [x, y] of pixels)
      for (let k = 0; k < 9; k++)
        dot(x + (k % 3) - 1, y + Math.floor(k / 3) - 1);
    for (const [x, y, color] of pixels) dot(x, y, color);
  }
  for (const { s, cx, i } of team) {
    const color = panels[i][4];
    stamp(cx, 213, marks[i], color);
    const letters = [...s.name].map((ch) =>
      font[ch]
        .split("")
        .map((n) => parseInt(n, 16).toString(2).padStart(4, "0")),
    );
    const wide: Record<string, string[]> = {
      m: [
        "0000000",
        "0000000",
        "1111110",
        "1001001",
        "1001001",
        "1001001",
        "1001001",
      ],
      w: ["000000", "000000", "100001", "100001", "101001", "101001", "011110"],
      M: ["100001", "110011", "111111", "101101", "100001", "100001", "100001"],
    };
    const widths = letters.map((_, j) =>
      "il".includes(s.name[j])
        ? 3
        : wide[s.name[j]]
          ? wide[s.name[j]][0].length + 2
          : 6,
    );
    let x = cx - Math.floor((widths.reduce((a, b) => a + b) - 1) / 2);
    letters.forEach((glyph, index) => {
      const rows = wide[s.name[index]] ?? glyph;
      rows.forEach((row, j) =>
        [...row].forEach((v, k) => {
          if (v === "1")
            for (let dx = 0; dx < 2; dx++)
              dot(x + k + dx - (widths[index] === 3 ? 1 : 0), 229 + j, color);
        }),
      );
      x += widths[index];
    });
  }
  const png = new PNG({ width: W * 4, height: H * 4 });
  for (let i = 0; i < png.width * png.height; i++) {
    const c = grid[Math.floor(i / (W * 16)) * W + (Math.floor(i / 4) % W)];
    png.data.writeUInt32BE(c * 256 + 255, i * 4);
  }
  return PNG.sync.write(png);
}
if (import.meta.main) {
  const root = join(import.meta.dir, "..");
  const sprites = await Promise.all(
    panels.map(async ([id]) =>
      spriteSchema.parse(
        await Bun.file(join(root, "agents", id, "sprite.json")).json(),
      ),
    ),
  );
  const banner = renderHero(sprites);
  await Bun.write("/tmp/chibi-agents-hero-banner.png", banner);
  if (!Bun.argv.includes("--preview")) {
    await Bun.write(join(root, "web/public/showcase-pastel.png"), banner);
    await Bun.write(join(root, "assets/showcase-pastel.png"), banner);
  }
}
