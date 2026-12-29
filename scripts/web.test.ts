import {
  activities,
  clipDrop,
  confettiAt,
  confettiBits,
  groups,
  renderClip,
  tickMs,
} from "../web/src/activities";
import {
  defaultFavorites,
  parseFavorites,
  toggleFavorite,
} from "../web/src/favorites";
import { describe, test, expect } from "bun:test";
import { strFromU8, strToU8, unzipSync } from "fflate";
import { spriteSchema, type Sprite } from "./schema";
import { pixels } from "../web/src/pixels";
import { promptFor } from "../web/src/export";
import { accessories, equip } from "../web/src/accessories";
import { makeZip } from "../web/src/archive";
import {
  interact,
  makeRoom,
  perform,
  spawn,
  spotAt,
  step,
  useSpot,
  walkTo,
  type State,
} from "../web/src/play";
import {
  allFrames,
  animationsOf,
  facingAnimation,
  frameAt,
  groupAgents,
  matchesAgent,
  previewFor,
  filters,
  outfitLabel,
  variantGroups,
  variantLabel,
} from "../web/src/library";
import index from "../agents/index.json";

const sprites: Sprite[] = await Promise.all(
  index.map(async ({ id }) =>
    spriteSchema.parse(await Bun.file(`agents/${id}/sprite.json`).json()),
  ),
);
const agents = groupAgents(sprites);
const sprite = (id: string) => sprites.find((s) => s.id === id)!;

test("sprites group into one roster entry per agent", () => {
  expect(agents.map((a) => a.name)).toEqual([
    "Claude",
    "Codex / GPT",
    "Gemini",
    "DeepSeek",
    "Grok",
    "Qwen",
    "GLM",
    "Meta",
    "Kimi",
    "MiniMax",
    "OpenCode",
  ]);
  expect(agents.flatMap((a) => a.variants)).toHaveLength(sprites.length);
  for (const name of ["Claude", "Codex / GPT", "Gemini", "Grok", "Qwen"]) {
    const a = agents.find((a) => a.name === name)!;
    expect(a.variants.map((v) => variantLabel(a, v))).toEqual([
      "Classic",
      "Pastel Chibi",
    ]);
  }
});

test("contributed families and duplicate categories stay distinguishable", () => {
  const base = sprite("claude");
  const extra = { ...base, id: "claude-alt", name: "Claude Alt" };
  const other = { ...base, id: "new", name: "Newbie", family: "newbie" };
  const grouped = groupAgents([base, extra, other]);
  expect(grouped.map((a) => a.name)).toEqual(["Claude", "Newbie"]);
  expect(grouped[0].variants.map((v) => variantLabel(grouped[0], v))).toEqual([
    "Claude",
    "Claude Alt",
  ]);
});

test("pack previews favor Classic in All and respect explicit packs", () => {
  expect(filters.map(([id]) => id)).toEqual(["classic", "pastel-chibi", "all"]);
  for (const agent of agents) {
    for (const [filter] of filters) {
      if (!matchesAgent(agent, filter, "")) continue;
      const expected =
        filter === "all"
          ? agent.variants.some((v) => v.category === "classic")
            ? "classic"
            : "pastel-chibi"
          : filter;
      expect(previewFor(agent, filter).category).toBe(expected);
    }
  }
});

test("category and search filter agents", () => {
  const names = (c: "all" | "classic" | "pastel-chibi", q = "") =>
    agents.filter((a) => matchesAgent(a, c, q)).map((a) => a.name);
  expect(names("all")).toHaveLength(11);
  expect(names("pastel-chibi")).toHaveLength(10);
  expect(names("classic")).toHaveLength(6);
  expect(names("all", " OpenAI ")).toEqual(["Codex / GPT"]);
  expect(names("classic", "deepseek")).toEqual([]);
});

test("every native frame is reachable and sequences stay in range", () => {
  for (const s of sprites) {
    const list = animationsOf(s);
    expect(new Set(list.flatMap((a) => a.frames))).toEqual(
      new Set(Object.keys(s.frames)),
    );
    for (const a of [...list, allFrames(s)]) {
      const played = a.sequence.map((_, i) => frameAt(a, i));
      expect(new Set(played)).toEqual(new Set(a.frames));
    }
  }
  expect(animationsOf(sprite("deepseek")).map((a) => a.label)).toContain(
    "Tail Wag",
  );
});

test("missing walk right mirrors walk left, native frames win", () => {
  const right = (id: string) =>
    animationsOf(sprite(id)).find((a) => a.id === "walk_right");
  expect(right("claude")).toMatchObject({ flip: true, label: "Walk →" });
  expect(right("deepseek")!.flip).toBeUndefined();
  expect(right("claude-classic")!.flip).toBeUndefined();
  expect(right("gemini-classic")?.frames).toEqual([
    "walk_right",
    "walk_right2",
  ]);

  const s = sprite("claude");
  const plain = pixels(s, "walk_left", 1).data;
  const mirrored = pixels(s, "walk_left", 1, true).data;
  const w = s.size.width;
  for (let y = 0; y < s.size.height; y++)
    for (let x = 0; x < w; x++) {
      const a = 4 * (y * w + x),
        b = 4 * (y * w + w - 1 - x);
      expect(mirrored.slice(a, a + 4)).toEqual(plain.slice(b, b + 4));
    }
});

test("Qwen Classic keeps its art credit in mixed exports", () => {
  const item = { sprite: sprite("qwen"), pose: "idle", zoom: 4 };
  const credit = "tungsten-w/clawd-office";
  expect(promptFor([item])).not.toContain(credit);
  const mixed = promptFor([item, { ...item, sprite: sprite("qwen-classic") }]);
  expect(mixed).toContain(credit);
  expect(mixed).toContain("CC BY-NC-SA 4.0");
});

test("prompt carries the pose, mirroring and edited palette", () => {
  const s = sprite("claude-classic");
  const key = Object.keys(s.palette)[0];
  const edited = { ...s, palette: { ...s.palette, [key]: "#123456" } };
  const prompt = promptFor([
    { sprite: edited, pose: "walk", zoom: 6, flip: true },
  ]);
  expect(prompt).toContain(`"${key}":"#123456"`);
  expect(prompt).toContain('"pose":"walk","zoom":6,"flip":true');
});

const outline = (rows: string[]) => rows.map((r) => r.replace(/[^.]/g, "#"));

test("all 16 sprites stand still and blink for just one idle tick", () => {
  expect(sprites).toHaveLength(16);
  for (const s of sprites) {
    const idles = animationsOf(s).filter((a) => a.id.startsWith("idle"));
    expect(idles.map((a) => a.id)).toContain("idle");
    for (const a of idles) {
      const label = s.id + "/" + a.id;
      if (a.id === "idle_up") {
        expect(a.frames, label).toEqual(["idle_up"]);
        continue;
      }
      expect(a.frames, label).toEqual([a.id, a.id + "2"]);
      expect(a.sequence, label).toEqual([0, 0, 0, 0, 0, 0, 0, 0, 1]);
      const [open, closed] = a.frames.map((name) => s.frames[name]);
      expect(outline(closed), label).toEqual(outline(open));
      expect(closed, label).not.toEqual(open);
      // Also catch movement inside the silhouette, including clothing and feet.
      const [top, bottom, left, right] =
        s.id === "qwen-classic"
          ? [12, 14, 7, 24]
          : s.category === "classic"
            ? [4, 9, 3, 12]
            : [14, 18, 5, 25];
      const outsideEyes = (rows: string[]) =>
        rows.map((row, y) =>
          y < top || y > bottom
            ? row
            : row.slice(0, left) + row.slice(right + 1),
        );
      expect(outsideEyes(closed), label).toEqual(outsideEyes(open));
    }
  }
});

test("Gemini Classic can still move while working", () => {
  const { idle, work3 } = sprite("gemini-classic").frames;
  expect(outline(work3)).not.toEqual(outline(idle));
});

test("Gemini Classic keeps its eye and blush visible under every accessory", () => {
  const s = sprite("gemini-classic");
  for (const accessory of accessories) {
    const worn = equip(s, accessory);
    for (const [pose, rows] of Object.entries(s.frames)) {
      const expected = rows.join("").match(/[BbP]/g);
      expect(worn.frames[pose].join("").match(/[BbP]/g)).toEqual(expected);
    }
  }
});

test("accessories fit every sprite, frame and direction", () => {
  expect(accessories.map((a) => a.id)).toEqual([
    "sprout",
    "star_clip",
    "round_glasses",
    "kawaii_bow",
    "cat_ears",
    "mini_halo",
  ]);
  for (const s of sprites)
    for (const a of accessories) {
      const worn = equip(s, a);
      const { width, height } = worn.size;
      expect(Object.keys(worn.frames)).toEqual(Object.keys(s.frames));
      for (const [pose, rows] of Object.entries(worn.frames)) {
        expect(rows).toHaveLength(height);
        for (const row of rows) {
          expect(row).toHaveLength(width);
          for (const k of row)
            if (k !== "." && !worn.palette[k]) throw Error(s.id + " " + pose);
        }
      }
      // Original colors keep their keys, and the art really changed.
      expect(worn.palette).toMatchObject(s.palette);
      expect(worn.frames.idle).not.toEqual(s.frames.idle);
    }
  const plain = sprite("claude");
  expect(equip(plain)).toBe(plain);
});

test("contributed sprites without anchors can still wear accessories", () => {
  const s = { ...sprite("claude-classic"), id: "newcomer" };
  for (const a of accessories)
    expect(equip(s, a).frames.idle).not.toEqual(s.frames.idle);
});

test("ZIP and prompt include the worn accessory", async () => {
  const s = sprite("claude");
  const accessory = accessories.find((a) => a.id === "mini_halo")!;
  const item = { sprite: s, pose: "idle", zoom: 8, accessory };
  const files = unzipSync(
    await makeZip([item], "MIT", async (c, scale) =>
      strToU8([c.sprite.size.height * scale, scale].join()),
    ),
  );
  const worn = equip(s, accessory);
  expect(worn.size.height).toBeGreaterThan(s.size.height);
  expect(JSON.parse(strFromU8(files["claude/sprite.json"]))).toEqual(worn);
  expect(JSON.parse(strFromU8(files["claude/accessory.json"]))).toEqual(
    accessory,
  );
  expect(strFromU8(files["claude/4x.png"])).toBe(worn.size.height * 4 + ",4");
  const prompt = promptFor([item]);
  expect(prompt).toContain('"id":"mini_halo"');
  expect(prompt).toContain(JSON.stringify(worn.frames.idle));
});

test("every sprite can walk and stand in all four directions", () => {
  for (const s of sprites)
    for (const facing of ["up", "down", "left", "right"] as const)
      for (const kind of ["walk", "idle"] as const) {
        const a = facingAnimation(s, kind, facing);
        expect(a.id.startsWith(kind)).toBe(true);
        for (const f of a.frames) expect(s.frames[f]).toBeDefined();
      }
  expect(facingAnimation(sprite("claude"), "walk", "right").flip).toBe(true);
  expect(facingAnimation(sprite("grok-classic"), "walk", "left").flip).toBe(
    true,
  );
});

test("Claude Classic has native frames for every direction", () => {
  const s = sprite("claude-classic");
  for (const kind of ["walk", "idle"] as const) {
    for (const facing of ["left", "right", "up"] as const) {
      const a = facingAnimation(s, kind, facing);
      expect(a.id).toBe(`${kind}_${facing}`);
      expect(a.flip).toBeUndefined();
    }
  }
  // No eyes from behind.
  for (const pose of ["idle_up", "walk_up", "walk_up2"])
    expect(s.frames[pose].join("")).not.toContain("B");
});

describe("playground", () => {
  const room = makeRoom(200, 140);
  const still = { x: 0, y: 0 };
  const run = (s: State, seconds: number, input = still) => {
    for (let t = 0; t < seconds; t += 0.016) s = step(s, room, input, 0.016);
    return s;
  };
  test("steering walks, faces and stays inside the room", () => {
    let s = run(spawn(room), 0.3, { x: -1, y: 0 });
    expect(s).toMatchObject({ facing: "left", moving: true });
    s = run(s, 9, { x: -1, y: -1 });
    expect(s.x).toBeGreaterThan(0);
    expect(s.y).toBeGreaterThan(room.wall);
    s = run(s, 9, { x: 1, y: 1 });
    expect(s.x).toBeLessThan(room.w);
    expect(s.y).toBeLessThan(room.h);
    expect(run(s, 0.1).moving).toBe(false);
  });
  test("analog steering scales speed and caps diagonals", () => {
    const start = spawn(room);
    const travel = (x: number, y: number) => {
      const end = step(start, room, { x, y }, 0.05);
      return Math.hypot(end.x - start.x, end.y - start.y);
    };
    expect(travel(0.3, 0.4)).toBeCloseTo(travel(1, 0) / 2);
    expect(travel(1, 1)).toBeCloseTo(travel(1, 0));
  });
  test("tapping walks there", () => {
    const s = run(walkTo(spawn(room), room, { x: 40, y: 120 }), 5);
    expect(s).toMatchObject({ x: 40, y: 120, moving: false, target: null });
  });
  test("desk and couch seat the character, moving gets up", () => {
    for (const spot of ["desk", "couch"] as const) {
      let s = run(useSpot(spawn(room), room, spot), 5);
      expect(s).toMatchObject({ seat: spot, hop: null });
      expect(s).toMatchObject(room.spots[spot].seat);
      expect(spotAt(room, { x: s.x, y: s.y - 10 })).toBe(spot);
      s = run(s, 0.4, { x: 0, y: 1 });
      expect(s.seat).toBeNull();
      expect(s.y).toBeGreaterThan(room.wall);
    }
  });
  test("interact uses the spot in reach, or sparkles and ends", () => {
    const near = { ...spawn(room), ...room.spots.couch.approach };
    const seated = run(interact(near, room), 1);
    expect(seated.seat).toBe("couch");
    expect(interact(seated, room).seat).toBeNull();
    const far = interact(spawn(makeRoom(400, 400)), makeRoom(400, 400));
    expect(far.gesture?.kind).toBe("sparkle");
    expect(run(far, 2).gesture).toBeNull();
  });
  test("a performance loops in place until walking or idle ends it", () => {
    const s = run(perform(spawn(room), room, "ultrathink"), 5);
    expect(s.activity?.id).toBe("ultrathink");
    expect(s.activity!.t).toBeGreaterThan(4.9);
    expect(s).toMatchObject({ x: spawn(room).x, y: spawn(room).y });
    expect(step(s, room, { x: 0.2, y: 0 }, 0.016)).toMatchObject({
      activity: null,
      moving: true,
      facing: "right",
    });
    for (const next of [
      walkTo(s, room, { x: 40, y: 120 }),
      useSpot(s, room, "desk"),
      interact(s, room),
      perform(s, room, "idle"),
    ])
      expect(next.activity).toBeNull();
  });
  test("performing from a seat gets up first", () => {
    const seated = run(useSpot(spawn(room), room, "couch"), 5);
    const up = run(perform(seated, room, "celebrate"), 1);
    expect(up).toMatchObject({ seat: null, hop: null });
    expect(up).toMatchObject(room.spots.couch.approach);
    expect(up.activity?.id).toBe("celebrate");
  });
});

test("every expressive clip moves and stays on its pixel grid with each accessory and custom colors", () => {
  expect(activities).toHaveLength(24);
  for (const s of sprites) {
    const key = Object.keys(s.palette)[0];
    const edited = { ...s, palette: { ...s.palette, [key]: "#123456" } };
    for (const accessory of [undefined, ...accessories]) {
      const worn = equip(edited, accessory);
      const signatures = new Set<string>();
      for (const a of activities) {
        const clip = renderClip(worn, a);
        expect(clip.palette[key]).toBe("#123456");
        const drawings = a.frames.map((f) => clip.frames[f].join(""));
        expect(new Set(drawings).size).toBeGreaterThan(1);
        signatures.add(drawings.join(""));
        expect(
          Object.values(clip.frames).every(
            (rows) =>
              rows.length === clip.size.height &&
              rows.every((row) => row.length === clip.size.width),
          ),
        ).toBe(true);
        expect(
          [...new Set(drawings.join(""))].every(
            (k) => k === "." || !!clip.palette[k],
          ),
        ).toBe(true);
      }
      expect(signatures.size).toBe(24);
    }
  }
}, 30000);

test("ZIP strip and prompt use the same dressed animation as the player", async () => {
  const item = {
    sprite: sprite("codex-classic"),
    pose: "wizard4",
    accessory: accessories[0],
    zoom: 4,
  };
  const anim = activities.find((a) => a.id === "wizard")!;
  const clip = renderClip(equip(item.sprite, item.accessory), anim);
  const files = unzipSync(
    await makeZip([item], "MIT", async ({ sprite, pose }) =>
      strToU8(sprite.frames[pose].join("\n")),
    ),
  );
  const read = (name: string) => strFromU8(files["codex-classic/" + name]);
  expect(read("wizard.png")).toBe(
    clip.frames.wizard1
      .map((_, y) => anim.frames.map((f) => clip.frames[f][y]).join(""))
      .join("\n"),
  );
  expect(JSON.parse(read("sprite.json"))).toEqual(clip);
  expect(JSON.parse(read("animation.json"))).toEqual({
    id: "wizard",
    tickMs,
    frames: anim.frames,
    sequence: anim.sequence,
  });
  expect(promptFor([item])).toContain(read("animation.json"));
  expect(promptFor([item])).toContain(JSON.stringify(clip));
});

test("clips keep the body at its idle size, standing on the idle baseline", () => {
  for (const s of sprites)
    for (const accessory of [undefined, accessories.at(-1)!]) {
      const worn = equip(s, accessory);
      const drop = clipDrop(s);
      for (const a of activities.filter((a) => a.id !== "idle")) {
        const clip = renderClip(worn, a);
        // The Stage sizes itself to 9 by 8 drops for every activity.
        expect(clip.size).toEqual({ width: drop * 9, height: drop * 8 });
        // Props may cover the body, so count how much of it is in place.
        const open = worn.frames.idle;
        const closed = worn.frames.idle2;
        const rows = clip.frames[a.frames[0]].slice(0, -drop);
        const left = (clip.size.width - worn.size.width) / 2;
        const hits = (body: string[], shift: number) => {
          let same = 0,
            all = 0;
          body.forEach((row, y) =>
            [...row].forEach((k, x) => {
              if (k === ".") return;
              all++;
              if (rows[rows.length - body.length + y][left + shift + x] === k)
                same++;
            }),
          );
          return same / all;
        };
        expect(
          Math.max(hits(open, 0), hits(closed, 0)),
          s.id + " " + a.id,
        ).toBeGreaterThan(0.6);
      }
    }
});

test("Emotions and Activities list every animation between them", () => {
  expect(groups.Activities).toHaveLength(14);
  expect(groups.Emotions).toHaveLength(11);
  // Idle doubles as the Neutral expression.
  expect(groups.Emotions[0]).toBe("idle");
  expect(activities.map((a) => a.id)).toEqual([
    ...groups.Emotions,
    ...groups.Activities.slice(1),
  ]);
});

test("office favorites fill nine slots and survive bad storage", () => {
  expect(defaultFavorites).toHaveLength(9);
  expect(parseFavorites()).toEqual(defaultFavorites);
  for (const bad of ["", "{", "{}", "null"])
    expect(parseFavorites(bad)).toEqual(defaultFavorites);
  expect(parseFavorites("[]")).toEqual([]);
  // Emotions have no star, so they cannot get stuck in the menu.
  expect(parseFavorites('["idle","idle",3,"gone","sad","typing"]')).toEqual([
    "idle",
    "typing",
  ]);
  expect(parseFavorites(JSON.stringify(groups.Activities))).toHaveLength(9);
  expect(toggleFavorite(defaultFavorites, "idle")).toBe(defaultFavorites);
  const eight = toggleFavorite(defaultFavorites, "wizard");
  expect(eight).not.toContain("wizard");
  expect(toggleFavorite(eight, "idle")).toEqual([...eight, "idle"]);
});

test("confetti rises once, then drifts down without jumping", () => {
  const { frames } = activities.find((a) => a.id === "celebrate")!;
  for (let bit = 0; bit < confettiBits; bit++) {
    const path = frames.map((_, i) => confettiAt(bit, i));
    const air = path.filter((p) => p !== null);
    // Launches from behind the head and has landed before the loop restarts.
    expect(air[0].y).toBe(14);
    expect(path.at(-1)).toBeNull();
    expect(air.at(-1)!.y).toBeGreaterThan(25);
    let falling = false;
    air.slice(1).forEach((p, i) => {
      const dx = p.x - air[i].x,
        dy = p.y - air[i].y;
      expect(Math.abs(dx)).toBeLessThan(5);
      expect(Math.abs(dy)).toBeLessThan(6);
      if (falling) {
        expect(dy).toBeGreaterThan(0);
        expect(dy).toBeLessThan(3);
      }
      falling ||= dy > 0;
      expect(p.x).toBeGreaterThan(0);
      expect(p.x).toBeLessThan(35);
      expect(p.y).toBeGreaterThan(0);
    });
    expect(falling).toBe(true);
  }
});

test("the Variant tab leads with the pack being browsed", () => {
  const base = sprite("qwen-classic");
  const coder = {
    ...base,
    id: "qwen-classic-coder",
    name: "Qwen Classic · Coder",
  };
  const [qwen] = groupAgents([sprite("qwen"), base, coder]);
  const order = (pack: "all" | "classic" | "pastel-chibi") =>
    variantGroups(qwen, pack).map((g) => [
      g.category,
      ...g.variants.map((v) => outfitLabel(qwen, v)),
    ]);
  const classic = ["classic", "Qwen Classic", "Coder"];
  const pastel = ["pastel-chibi", "Pastel Chibi"];
  expect(order("classic")).toEqual([classic, pastel]);
  expect(order("all")).toEqual([classic, pastel]);
  expect(order("pastel-chibi")).toEqual([pastel, classic]);
  // Outfits carry the same art credit as the original.
  expect(promptFor([{ sprite: coder, pose: "idle", zoom: 4 }])).toContain(
    "CC BY-NC-SA 4.0",
  );
});
