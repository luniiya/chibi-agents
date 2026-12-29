import { expect, test } from "bun:test";
import { execFileSync } from "node:child_process";
import * as api from "chibi-agents";
import { Bubble } from "chibi-agents/react";
import index from "../agents/index.json";

// Keep the standalone declarations in sync with the shared implementation.
type Check<T extends true> = T;
type Source = typeof import("../src/index");
type Public = typeof api;
type Contract = Check<
  Source extends Public ? (Public extends Source ? true : false) : false
>;
type ReactContract = Check<
  typeof import("../src/react").Bubble extends typeof Bubble ? true : false
>;

test("the installed roster matches the manifest and filters by license", () => {
  const all = api.listSprites();
  expect(all.map<string>((s) => s.id)).toEqual(index.map((s) => s.id));
  const mit = api.listSprites({ mitOnly: true });
  expect(mit).toEqual(all.filter(api.mitOnly));
  expect(mit.map<string>((s) => s.id)).toEqual(
    index.filter((s) => s.license === "MIT").map((s) => s.id),
  );
  expect(api.getSprite("claude-classic").license).toBe("MIT");
  // @ts-expect-error Unknown IDs can still arrive from JavaScript.
  expect(() => api.getSprite("missing")).toThrow(RangeError);
});

test("equip, recolor and render a clip without changing the catalog", () => {
  const sprite = api.getSprite("deepseek");
  const hat = api.getAccessory("sprout");
  expect(api.listAccessories(sprite)).toContainEqual(hat);
  const equipped = api.equip(sprite, hat);
  expect(equipped.frames.idle).not.toEqual(sprite.frames.idle);
  const idle = api.clipsFor(sprite).find((a) => a.id === "idle")!;
  const rendered = api.renderClip(sprite, idle, hat);
  expect(rendered.frames.idle).toEqual(equipped.frames.idle);
  expect(api.tickMs).toBe(150);
  const key = Object.keys(sprite.palette)[0];
  expect(api.recolor(sprite, { [key]: "#123456" }).palette[key]).toBe(
    "#123456",
  );
  sprite.palette[key] = "changed";
  expect(api.getSprite("deepseek").palette[key]).not.toBe("changed");
});

test("pixel bubbles draw without a browser and React is a separate entry", () => {
  let pixels = 0;
  const context = {
    canvas: { width: 200 },
    save() {},
    restore() {},
    translate() {},
    fillRect() {
      pixels++;
    },
  } as unknown as CanvasRenderingContext2D;
  expect(api.measureBubble("Hi").lines).toEqual(["Hi"]);
  api.drawBubble(context, { kind: "speech", text: "Hi" }, 100, 50);
  expect(pixels).toBeGreaterThan(0);
  expect(typeof Bubble).toBe("function");
});

test("npm packs only the public library and notices", () => {
  const report = JSON.parse(
    execFileSync("npm", ["pack", "--dry-run", "--json"], { encoding: "utf8" }),
  );
  const { files } = report[0] ?? report["chibi-agents"];
  expect(files.map((file: { path: string }) => file.path).sort()).toEqual(
    [
      "CREDITS.md",
      "LICENSE",
      "README.md",
      "dist/index.d.ts",
      "dist/index.js",
      "dist/react.d.ts",
      "dist/react.js",
      "dist/shared.js",
      "dist/ids.d.ts",
      ...index.flatMap(({ id }) => [
        "dist/sprites/" + id + ".js",
        "dist/sprites/" + id + ".d.ts",
      ]),
      "package.json",
    ].sort(),
  );
});

test("subpaths, anchors and frozen reads agree with the editable catalog", async () => {
  for (const { id } of index) {
    const { default: sprite } = await import("chibi-agents/sprites/" + id);
    const saved = api.readSprite(sprite.id);
    expect(sprite).toEqual(saved);
    expect(api.readSprite(sprite.id)).toBe(saved);
    expect(Object.isFrozen(saved.frames.idle)).toBe(true);
    expect(api.getHeadAnchor(sprite.id).front.top).toHaveLength(2);
  }
  const hat = api.readAccessory("antlers");
  expect(Object.isFrozen(hat.layers[0].rows)).toBe(true);
  expect(api.getAccessory("antlers")).not.toBe(hat);
});

test("stacking aligns layers by the original grid and swaps only conflicts", () => {
  const pip = api.getSprite("claude-classic");
  const ids = ["pants_belt", "round_glasses", "antlers"] as const;
  expect(api.canCombine(pip, ids)).toEqual({ ok: true, conflicts: [] });
  const stack = api.equip(pip, ids);
  for (const id of ids) {
    const single = api.equip(pip, id);
    expect(single).toEqual(api.equip(pip, api.getAccessory(id)));
    const dx = (stack.size.width - single.size.width) / 2,
      dy = stack.size.height - single.size.height;
    for (const [pose, rows] of Object.entries(single.frames))
      rows.forEach((row, y) =>
        [...row].forEach((key, x) => {
          if (key !== "." && !pip.palette[key])
            expect(stack.palette[stack.frames[pose][y + dy][x + dx]]).toBe(
              single.palette[key],
            );
        }),
      );
  }
  expect(
    api.checkWearableCollision(pip, ["star_clip", "antlers", "horns"])
      .conflicts,
  ).toContainEqual(["star_clip", "antlers"]);
  expect(api.canCombine(pip, ["helmet", "party"]).conflicts).toEqual([
    ["helmet", "party"],
  ]);
  expect(api.equip(pip, [...ids, "horns"])).toEqual(
    api.equip(pip, ["pants_belt", "round_glasses", "horns"]),
  );
  expect(api.renderClip(pip, api.clipsFor(pip)[0], ids).frames.idle).toEqual(
    stack.frames.idle,
  );
});
