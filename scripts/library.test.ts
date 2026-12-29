import { test, expect } from "bun:test";
import { PNG } from "pngjs";
import { unzipSync, strFromU8 } from "fflate";
import { spriteSchema } from "./schema";
import { pixels } from "../web/src/pixels";
import { makeZip } from "../web/src/archive";
import index from "../agents/index.json";

const read = async (id: string) =>
  spriteSchema.parse(await Bun.file("agents/" + id + "/sprite.json").json());
test("invalid grids, metadata and undefined colors fail validation", async () => {
  const s = await read("deepseek");
  for (const patch of [
    { id: "../bad" },
    { license: "other" },
    { name: "x".repeat(41) },
    { author: "author\n" },
    { tags: ["<script>"] },
    { palette: {} },
    { frames: {} },
    { frames: { idle: s.frames.idle.slice(1) } },
    { frames: { idle: s.frames.idle.map((r) => r.slice(1)) } },
    { category: "classic" },
  ]) {
    expect(spriteSchema.safeParse({ ...s, ...patch }).success).toBe(false);
  }
  expect(s.frames.idle2).not.toEqual(s.frames.idle);
});
test("every preview and native PNG matches idle with transparency", async () => {
  for (const a of index) {
    const s = await read(a.id);
    for (const [name, n] of [
      ["1x", 1],
      ["preview", 6],
    ] as const) {
      const png = PNG.sync.read(
        Buffer.from(
          await Bun.file("agents/" + s.id + "/" + name + ".png").arrayBuffer(),
        ),
      );
      expect(png.width).toBe(s.size.width * n);
      expect(png.height).toBe(s.size.height * n);
      expect(png.data.equals(Buffer.from(pixels(s, "idle", n).data))).toBe(
        true,
      );
      expect(png.data.some((v, i) => i % 4 === 3 && v === 0)).toBe(true);
    }
  }
});
test("selected ZIP embeds license, JSON and three transparent frame renders per sprite", async () => {
  const items = await Promise.all(
    ["codex-classic", "deepseek"].map(async (id) => ({
      sprite: await read(id),
      pose: "walk_left",
      zoom: 4,
    })),
  );
  const license = await Bun.file("LICENSE").text();
  const files = unzipSync(
    await makeZip(items, license, async ({ sprite, pose }, scale) => {
      const { width, height, data } = pixels(sprite, pose, scale);
      const p = new PNG({ width, height });
      p.data.set(data);
      return PNG.sync.write(p);
    }),
  );
  expect(Object.keys(files)).toHaveLength(12);
  for (const name of ["bubble.ts", "Bubble.tsx"])
    expect(strFromU8(files[name])).toBe(
      await Bun.file("web/src/" + name).text(),
    );
  expect(strFromU8(files.LICENSE)).toBe(license);
  for (const { sprite, pose } of items) {
    expect(JSON.parse(strFromU8(files[sprite.id + "/sprite.json"]))).toEqual(
      sprite,
    );
    for (const n of [1, 4, 8]) {
      const png = PNG.sync.read(
        Buffer.from(files[sprite.id + "/" + n + "x.png"]),
      );
      expect(png.data.equals(Buffer.from(pixels(sprite, pose, n).data))).toBe(
        true,
      );
    }
  }
});
