import { clipsFor } from "./activities";
import { expect, test } from "bun:test";
import index from "../../agents/index.json";
import { spriteSchema, type Sprite } from "../../scripts/schema";
import { accessories } from "./accessories";
import { allFrames, animationsOf } from "./library";
import {
  galleryPath,
  parseRoute,
  studioPath,
  tabPath,
  type Tab,
} from "./share";
import type { View } from "./usePlayer";

const sprites: Sprite[] = await Promise.all(
  index.map(async ({ id }) =>
    spriteSchema.parse(
      await Bun.file(
        new URL(`../../agents/${id}/sprite.json`, import.meta.url),
      ).json(),
    ),
  ),
);
const sprite = (id: string) => sprites.find((s) => s.id === id)!;
const open = (path: string) =>
  parseRoute(new URL(path, "https://example.com"), sprites);
function studio(path: string) {
  const route = open(path);
  if (route.page !== "studio") throw Error(path + " is not a studio link");
  return route;
}
function paint(s: Sprite, colors: Record<string, string>): Sprite {
  return { ...s, palette: { ...s.palette, ...colors } };
}

test("default characters need no query, in Studio and in the office", () => {
  for (const s of sprites)
    for (const play of [false, true]) {
      const path = studioPath(
        s,
        { sprite: s },
        { anim: "idle" },
        play ? "play" : "",
      );
      expect(path).toBe(`/${s.id}${play ? "/play" : ""}`);
      const route = studio(path);
      expect(route.look).toEqual({ sprite: s, pose: "idle" });
      expect(route.look.sprite).toBe(s);
      expect(route.play).toBe(play);
      expect(route.view).toBeUndefined();
    }
});

test("every accessory takes one letter", () => {
  const s = sprite("deepseek");
  const paths = accessories.map((accessory) => {
    const path = studioPath(s, { sprite: s, accessory });
    expect(studio(path).look.accessory).toBe(accessory);
    return path;
  });
  expect(paths).toEqual(
    [..."stgbehxwpjadcfkyrml"].map((letter) => "/deepseek?a=" + letter),
  );
});

test("excluded accessories are ignored in Studio links", () => {
  for (const id of ["gemini-classic", "grok-classic"])
    expect(studio("/" + id + "?a=j").look.accessory).toBeUndefined();
  expect(studio("/claude-classic?a=j").look.accessory).toBe(accessories[9]);
});

test("changed colors take five characters each", () => {
  const s = sprite("gemini");
  const keys = Object.keys(s.palette);
  const one = paint(s, { [keys[0]]: "#000000" });
  const two = paint(s, { [keys[3]]: "#ffffff", [keys.at(-1)!]: "#12ab9f" });
  const all = paint(
    s,
    Object.fromEntries(
      keys.map((k, i) => [k, "#0000" + (16 + i).toString(16)]),
    ),
  );
  for (const [edited, length] of [
    [one, 5],
    [two, 10],
    [all, 5 * keys.length],
  ] as const) {
    const path = studioPath(s, { sprite: edited });
    expect(path).toHaveLength("/gemini?c=".length + length);
    expect(path).toMatch(/^\/gemini\?c=[\w-]+$/);
    expect(studio(path).look.sprite).toEqual(edited);
  }
  // Picking the original color again is not an edit.
  const same = paint(s, { [keys[0]]: s.palette[keys[0]].toUpperCase() });
  expect(studioPath(s, { sprite: same })).toBe("/gemini");
});

test("palettes with more than 64 colors survive", () => {
  const base = sprite("claude-classic");
  const extra = Array.from({ length: 94 }, (_, i) =>
    String.fromCharCode(33 + i),
  )
    .filter((k) => k !== ".")
    .map((k) => [k, "#abcdef"]);
  const big = { ...base, palette: Object.fromEntries(extra) };
  const edited = paint(big, { "~": "#010203" });
  const path = studioPath(big, { sprite: edited });
  const route = parseRoute(new URL(path, "https://example.com"), [big]);
  expect(route).toMatchObject({ look: { sprite: edited } });
});

test("every animation, motion and held frame round-trips", () => {
  for (const s of sprites)
    for (const a of [...clipsFor(s), ...animationsOf(s), allFrames(s)]) {
      const views: View[] = [
        { anim: a.id },
        ...(["native", "bounce", "bob", "flip", "wave"] as const).map(
          (motion) => ({ anim: a.id, motion }),
        ),
        ...a.frames.map((_, i) => ({ anim: a.id, hold: i + 1 })),
      ];
      for (const view of views) {
        const path = studioPath(s, { sprite: s }, view);
        const code = path.split("?p=")[1] ?? "";
        // Clips from the office take a 0 before their letter.
        expect(code.length).toBeLessThanOrEqual(
          ((view.hold ?? 1) > 9 ? 3 : 2) + (code[0] === "0" ? 1 : 0),
        );
        const route = studio(path);
        expect(route.look.pose).toBe(a.frames[(view.hold ?? 1) - 1]);
        expect(route.look.flip).toBe(a.flip);
        if (code) expect(route.view).toEqual(view);
        else expect(a.id).toBe("idle");
      }
    }
});

test("contributed animations fall back to their name", () => {
  const base = sprite("claude-classic");
  const s = {
    ...base,
    frames: { ...base.frames, jump: base.frames.idle, jump2: base.frames.work },
  };
  const view = { anim: "jump", hold: 2 };
  const path = studioPath(s, { sprite: s }, view);
  expect(path).toBe("/claude-classic?p=jump.2");
  const route = parseRoute(new URL(path, "https://example.com"), [s]);
  expect(route).toMatchObject({ view, look: { pose: "jump2" } });
});

test("a fully customized office link stays short", () => {
  const s = sprite("deepseek");
  const [first, second] = Object.keys(s.palette);
  const edited = paint(s, { [first]: "#ff8800", [second]: "#0088ff" });
  const path = studioPath(
    s,
    { sprite: edited, accessory: accessories[0] },
    { anim: "walk_left", motion: "bounce" },
    "play",
  );
  expect(path.length).toBeLessThan(45);
  const route = studio(path);
  expect(route.play).toBe(true);
  expect(route.look).toMatchObject({
    sprite: edited,
    accessory: accessories[0],
    pose: "walk_left",
  });
});

test("every inspector tab has a path that keeps the look", () => {
  const s = sprite("deepseek");
  const accessory = accessories[4];
  const paths = (
    [
      "Agents",
      "Variant",
      "Animations",
      "Accessories",
      "Colors",
      "Export",
    ] as Tab[]
  ).map((tab) => {
    const path = studioPath(
      s,
      { sprite: s, accessory },
      undefined,
      tabPath(tab),
    );
    const route = studio(path);
    expect(route.tab).toBe(tab);
    expect(route.play).toBe(false);
    expect(route.look.accessory).toBe(accessory);
    return path;
  });
  expect(paths[0]).toBe("/deepseek/agents?a=e");
  expect(paths[1]).toBe("/deepseek?a=e");
  expect(studio("/deepseek/variant?a=e")).toEqual(studio(paths[1]));
  expect(studio("/deepseek/wear?a=e")).toEqual(studio(paths[3]));
  for (const alias of ["poses", "emotions"])
    expect(studio(`/deepseek/${alias}?a=e`)).toEqual(studio(paths[2]));
  expect(paths[4]).toBe("/deepseek/colors?a=e");
});

test("packs, unknown paths and broken parameters resolve safely", () => {
  for (const pack of ["classic", "pastel-chibi", "all"] as const)
    expect(open(galleryPath(pack))).toEqual({ page: "gallery", pack });
  expect(galleryPath("classic")).toBe("/");
  expect(galleryPath("pastel-chibi")).toBe("/pastel");
  expect(open("/classic")).toEqual({ page: "gallery", pack: "classic" });
  expect(open("/?pack=pastel")).toEqual(open("/pastel"));
  for (const path of [
    "/nobody",
    "/gpt/nope",
    "/gpt/play/x",
    "/all/x",
    "/?pack=x",
  ])
    expect(open(path)).toEqual({ page: "gallery", pack: "classic" });
  expect(studio("/gpt/").original.id).toBe("gpt");
  const gpt = sprite("gpt");
  for (const query of [
    "a=zz",
    "p=!!",
    "p=l99",
    "p=k",
    // Retired moves, and a signature of another sprite.
    "p=J4",
    "p=Z",
    "c=A",
    "c=_AAAA",
    "c=A!AAA",
  ])
    expect(studio("/gpt?" + query).look).toEqual({ sprite: gpt, pose: "idle" });
});

test("stacked wearables round-trip and conflicting hats swap in shared links", () => {
  const s = sprite("claude-classic");
  const path = "/claude-classic?a=jga";
  const look = studio(path).look;
  expect(studioPath(s, look)).toBe(path);
  expect(studioPath(s, studio(path + "d").look)).toBe("/claude-classic?a=jgd");
});
