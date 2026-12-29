import { bubbleLayout, messageFor } from "../web/src/bubble.ts";
import {
  activities,
  activitiesFor,
  clipDrop,
  clipsFor,
  confettiAt,
  confettiBits,
  emotionsFor,
  oneShotsFor,
  renderClip,
  sceneDrop,
  tickMs,
} from "../web/src/activities";
import { office, officeHeld } from "../web/src/office";
import {
  defaultFavorites,
  parseFavorites,
  toggleFavorite,
} from "../web/src/favorites";
import { describe, test, expect } from "bun:test";
import { strFromU8, strToU8, unzipSync } from "fflate";
import { spriteSchema, type Sprite } from "./schema";
import { pixels } from "../web/src/pixels";
import { composed, promptFor } from "../web/src/export";
import { accessories, accessoriesFor, equip } from "../web/src/accessories";
import { makeZip } from "../web/src/archive";
import {
  interact,
  makeRoom,
  nearby,
  overBucket,
  perform,
  spawn,
  spotAt,
  step,
  useSpot,
  walkTo,
  type State,
} from "../web/src/play";
import { Pen, type Surface } from "../web/src/pen";
import { parseWorld, scenes, worlds } from "../web/src/worlds";
import { spots } from "../web/src/spots";
import { headOf } from "../web/src/handheld";
import {
  allFrames,
  animationsOf,
  countLabels,
  facingAnimation,
  frameAt,
  groupAgents,
  matchesAgent,
  passOf,
  previewFor,
  replayFrameAt,
  replayRest,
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
    "Antigravity",
    "Copilot",
  ]);
  const qwen = agents.find((a) => a.name === "Qwen")!;
  expect(qwen.variants.map((v) => variantLabel(qwen, v))).toEqual([
    "Qwen Classic",
    "Qwen Classic · Boss Suit",
    "Qwen Classic · Coder",
    "Qwen Classic · Purple Hoodie",
    "Qwen Classic · Natural",
    "Qwen Classic · Sailor",
    "Qwen Classic · Winter",
    "Qwen Classic · Yukata",
    "Pastel Chibi",
  ]);
  expect(agents.flatMap((a) => a.variants)).toHaveLength(sprites.length);
  for (const name of ["Claude", "Codex / GPT", "Gemini", "Grok"]) {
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
  expect(names("all")).toHaveLength(13);
  expect(names("pastel-chibi")).toHaveLength(10);
  expect(names("classic")).toHaveLength(8);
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
  const leftOnly = { ...sprite("claude"), frames: { walk_left: ["..."] } };
  expect(
    animationsOf(leftOnly).find((a) => a.id === "walk_right"),
  ).toMatchObject({ flip: true, label: "Walk →" });
  expect(right("claude")!.flip).toBeUndefined();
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

test("all sprites stand still and blink for just one idle tick", () => {
  expect(sprites).toHaveLength(25);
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
        s.family === "qwen" && s.category === "classic"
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

test("Gemini Classic keeps its eye visible and blushes only for Happy and Shy", () => {
  const s = sprite("gemini-classic");
  for (const rows of Object.values(s.frames))
    expect(rows.join("")).not.toContain("P");
  for (const a of clipsFor(s)) {
    const clip = renderClip(s, a);
    for (const rows of Object.values(clip.frames)) {
      const pink = [...rows.join("")].some((k) =>
        ["#ff83a2", "#ff5c8a"].includes(clip.palette[k]),
      );
      expect(pink, a.id).toBe(["happy", "shy"].includes(a.id));
    }
  }
  for (const accessory of accessoriesFor(s)) {
    const worn = equip(s, accessory);
    for (const [pose, rows] of Object.entries(s.frames)) {
      const expected = rows.join("").match(/[Bb]/g);
      expect(worn.frames[pose].join("").match(/[Bb]/g)).toEqual(expected);
    }
  }
});

test("accessories fit every eligible sprite, frame and direction", () => {
  expect(accessories.map((a) => a.id)).toEqual([
    "sprout",
    "star_clip",
    "round_glasses",
    "kawaii_bow",
    "cat_ears",
    "mini_halo",
    "santa_hat",
    "witch_hat",
    "propeller_cap",
    "pants_belt",
    "antlers",
    "horns",
    "crown",
    "elf",
    "pumpkin",
    "party",
    "rainbow",
    "twintails",
    "helmet",
  ]);
  for (const s of sprites)
    for (const a of accessoriesFor(s)) {
      const worn = equip(s, a);
      const { width, height } = worn.size;
      expect(Object.keys(worn.frames)).toEqual(
        expect.arrayContaining(Object.keys(s.frames)),
      );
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

test("wearables leave the visible eyes intact in every direction", () => {
  const classicInk: Record<string, string> = {
    "claude-classic": "B",
    "codex-classic": "E",
    "gemini-classic": "Bb",
    "grok-classic": "C",
    "agy-classic": "k",
    "copilot-classic": "kw",
    "opencode-classic": "FG",
  };
  for (const s of sprites) {
    const eyes: [string, number, number, string][] = [];
    for (const [pose, rows] of Object.entries(s.frames)) {
      if (!/^(idle|walk)/.test(pose) || pose.includes("_up")) continue;
      const top = rows.findIndex((row) => /[^.]/.test(row));
      rows.forEach((row, y) =>
        [...row].forEach((key, x) => {
          // Qwen shares its outline color with the eyes. Exclude the
          // eyebrows and the muzzle, and follow the bob of each step.
          const column = pose.includes("left") ? 31 - x : x;
          const profile = /left|right/.test(pose);
          const eye =
            s.category === "pastel-chibi"
              ? y >= 14 && y <= 18 && "EGe".includes(key)
              : s.family === "qwen"
                ? key === "A" &&
                  y - top >= 10 &&
                  y - top <= 12 &&
                  (profile
                    ? column >= 14 && column <= 17
                    : (x >= 7 && x <= 10) || (x >= 21 && x <= 24))
                : classicInk[s.id]?.includes(key);
          if (eye) eyes.push([pose, x, y, key]);
        }),
      );
    }
    expect(eyes.length, s.id).toBeGreaterThan(0);
    for (const a of accessoriesFor(s)) {
      const worn = equip(s, a);
      const dx = (worn.size.width - s.size.width) / 2,
        dy = worn.size.height - s.size.height;
      for (const [pose, x, y, key] of eyes)
        if (worn.frames[pose][y + dy][x + dx] !== key)
          throw Error(`${s.id} ${a.id} ${pose} covers eye at ${x},${y}`);
    }
  }
});

test("propeller turns in office poses, Studio walks and exported idle strips", () => {
  const accessory = accessories.find((a) => a.id === "propeller_cap")!;
  for (const s of sprites) {
    const worn = equip(s, accessory);
    const rotor = (rows: string[]) => {
      const first = rows.findIndex((r) => /[^.]/.test(r));
      return rows.slice(first, first + (3 * s.size.width) / 16).join("");
    };
    for (const facing of ["down", "up", "left", "right"] as const) {
      const a = facingAnimation(worn, "idle", facing);
      const turns = [0, 1, 2, 3].map((i) => rotor(worn.frames[frameAt(a, i)]));
      expect(new Set(turns).size, s.id + " " + facing).toBe(4);
    }
    const walk = activitiesFor(s).find((a) => a.id === "walking")!;
    const clip = renderClip(s, walk, accessory);
    expect(
      new Set(walk.frames.slice(0, 4).map((f) => rotor(clip.frames[f]))).size,
      s.id,
    ).toBe(4);
    const item = composed({ sprite: s, pose: "idle", zoom: 4, accessory });
    if (!("animation" in item)) throw Error("missing animation");
    const { frames, sequence } = item.animation;
    expect(
      new Set(
        sequence.slice(0, 4).map((i) => rotor(item.sprite.frames[frames[i]])),
      ).size,
    ).toBe(4);
  }
});

test("a hat replaces the beret DeepSeek was drawn with", () => {
  const s = sprite("deepseek");
  const beret = (rows: string[]) => {
    const first = s.frames.idle.findIndex((r) => /[^.]/.test(r));
    const top = rows.slice(-s.size.height).slice(first, first + 11);
    return top.join("").match(/[Wwv]/g)?.length ?? 0;
  };
  expect(beret(s.frames.idle)).toBeGreaterThan(100);
  for (const a of accessoriesFor(s)) {
    const worn = equip(s, a);
    const isHat = [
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
    ].includes(a.id);
    for (const pose of Object.keys(s.frames))
      if (isHat) expect(beret(worn.frames[pose]), a.id + pose).toBe(0);
    if (!isHat) expect(beret(worn.frames.idle)).toBeGreaterThan(50);
  }
});

test("every propeller blade is outlined and none of it leaves the canvas", () => {
  const cap = accessories.find((a) => a.id === "propeller_cap")!;
  const { rows, cycle = [] } = cap.layers.find((l) => l.cycle)!;
  for (const turn of [rows, ...cycle]) {
    expect(turn[0]).toMatch(/^[.K]*K[.K]*$/);
    for (const row of turn) expect(row).toMatch(/^\.*K.*K\.*$/);
  }
  for (const s of sprites) {
    // Scenes may float something above the hat. Check the available headroom once.
    expect(equip(s, cap).size.height).toBeLessThanOrEqual(sceneDrop(s) * 7);
    for (const a of activitiesFor(s)) {
      if (clipDrop(s, a.id)) continue;
      const { frames, palette } = renderClip(s, a, cap);
      const lids = Object.values(frames).map((rows) => {
        const lid = rows.find((r) => /[^.]/.test(r))!;
        return palette[lid.replaceAll(".", "")[0]];
      });
      expect(new Set(lids), s.id + " " + a.id).toEqual(new Set(["#292445"]));
    }
  }
});

test("contributed sprites without anchors can still wear accessories", () => {
  const s = { ...sprite("claude-classic"), id: "newcomer" };
  for (const a of accessoriesFor(s))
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
  expect(
    facingAnimation(sprite("claude"), "walk", "right").flip,
  ).toBeUndefined();
  const grok = sprite("grok-classic");
  for (const kind of ["idle", "walk"] as const) {
    for (const direction of ["left", "right", "up"] as const) {
      const a = facingAnimation(grok, kind, direction);
      expect(a.id).toBe(kind + "_" + direction);
      if (direction === "up")
        for (const f of a.frames)
          expect(grok.frames[f].join("")).not.toContain("C");
    }
  }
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
  test("a one-shot plays once, then hands back to the state it interrupted", () => {
    const once = (id: string) => {
      const a = activities.find((a) => a.id === id)!;
      return (a.sequence.length * tickMs) / 1000;
    };
    const length = once("approved");
    let s = run(perform(spawn(room), room, "reading"), 1);
    s = perform(s, room, "approved", length);
    expect(run(s, length - 0.1).activity?.id).toBe("approved");
    const after = run(s, length + 0.1).activity!;
    expect(after.id).toBe("reading");
    expect(after.t).toBeGreaterThan(0.9);
    // A one-shot after another still goes back to the same state.
    const twice = perform(run(s, 0.3), room, "hello", once("hello"));
    expect(run(twice, once("hello") + 0.1).activity?.id).toBe("reading");
    // Without a state before it, it ends at idle.
    const alone = perform(spawn(room), room, "celebrate", once("celebrate"));
    expect(run(alone, once("celebrate") + 0.1).activity).toBeNull();
    // Walking off ends it early, like any activity.
    expect(step(s, room, { x: 1, y: 0 }, 0.016).activity).toBeNull();
  });
  test("performing from a seat gets up first", () => {
    const seated = run(useSpot(spawn(room), room, "couch"), 5);
    const up = run(perform(seated, room, "celebrate"), 1);
    expect(up).toMatchObject({ seat: null, hop: null });
    expect(up).toMatchObject(room.spots.couch.approach);
    expect(up.activity?.id).toBe("celebrate");
  });
  test("the paint bucket is in reach on foot, clear of the seats and the start", () => {
    // Small, desktop, phone and landscape phone.
    for (const [w, h, reserve] of [
      [200, 140, 6],
      [288, 180, 20],
      [195, 422, 38],
      [422, 195, 38],
    ] as const) {
      const room = makeRoom(w, h, reserve);
      const start = spawn(room);
      expect(nearby(start, room)).toBeNull();
      for (const spot of ["desk", "couch"] as const) {
        const at = { ...start, ...room.spots[spot].approach };
        expect(nearby(at, room)).toBe(spot);
      }
      let s = walkTo(start, room, room.bucket);
      for (let t = 0; t < 8; t += 0.016) s = step(s, room, still, 0.016);
      expect(s).toMatchObject(room.bucket);
      expect(nearby(s, room)).toBe("bucket");
      const { x, y } = room.bucket;
      expect(overBucket(room, { x, y: y - 10 })).toBe(true);
      expect(overBucket(room, start)).toBe(false);
      expect(spotAt(room, { x, y: y - 10 })).toBeNull();
    }
  });
  test("interacting at the bucket stops there without a sparkle or a seat", () => {
    const s = { ...spawn(room), ...room.bucket, moving: true };
    expect(interact(s, room)).toMatchObject({
      ...room.bucket,
      moving: false,
      gesture: null,
      seat: null,
      target: null,
    });
  });
  test("a saved world is restored, anything else is the office", () => {
    expect(worlds).toHaveLength(5);
    for (const { id } of worlds) expect(parseWorld(id)).toBe(id);
    for (const bad of [undefined, null, "", "moon", "toString"])
      expect(parseWorld(bad)).toBe("office");
  });
  test("every seat plays an animation from the library", () => {
    const seats = worlds.map(({ id }) =>
      Object.values(spots[id]).map(({ label, clip }) => label + ": " + clip),
    );
    expect(seats).toEqual([
      ["Work: working", "Sleep: sleeping"],
      ["Picnic: eating", "Nap: sleeping"],
      ["Assemble: assembling", "Test Sofa: sleeping"],
      ["Sip Coffee: sipping", "Chill: sleeping"],
      ["Beats: beats", "Lounge: sleeping"],
    ]);
    for (const s of sprites) {
      const ids = activitiesFor(s).map((a) => a.id);
      for (const { id } of worlds)
        for (const { clip } of Object.values(spots[id]))
          expect(ids, s.id).toContain(clip);
    }
  });
  test("props find the face of every sprite", () => {
    for (const s of sprites) {
      const { mouth, ear, top, left, right } = headOf(s);
      expect(top).toBeLessThan(ear);
      expect(ear).toBeLessThan(mouth);
      expect(mouth).toBeLessThan(s.size.height * 0.62);
      expect(left).toBeLessThan(s.size.width / 4);
      expect(right).toBeGreaterThan((s.size.width * 3) / 4);
    }
  });
  test("every sprite holds its props in whole pixels", () => {
    for (const s of sprites)
      for (const [id, colors] of [
        ["eating", ["#eeb268", "#4fae4a"]],
        ["assembling", ["#aeb9cf"]],
        ["sipping", ["#fffaf0", "#5f9480"]],
        ["beats", ["#ff7fa8"]],
      ] as const) {
        const anim = activitiesFor(s).find((a) => a.id === id)!;
        const { frames, palette } = renderClip(s, anim);
        const art = frames[anim.frames[0]].join("");
        for (const color of colors) {
          const key = Object.keys(palette).findLast(
            (k) => palette[k] === color,
          )!;
          expect(
            art.split(key).length,
            `${s.id} ${id} ${color}`,
          ).toBeGreaterThan(2);
        }
      }
  });
  test.each([
    [195, 422, 38],
    [289, 181, 20],
  ])(
    "every world is flat whole pixels, fills a %d by %d room and has both spots",
    (w, h, reserve) => {
      const room = makeRoom(w, h, reserve);
      const pictures = worlds.map(({ id }) => {
        const scene = scenes[id];
        const paint = (draw: ((p: Pen) => void)[]) => {
          const canvas = new Map<number, string>();
          const each = ([x, y, w, h]: number[], put: (at: number) => void) => {
            expect([x, y, w, h].every(Number.isInteger)).toBe(true);
            for (let j = Math.max(0, y); j < Math.min(room.h, y + h); j++)
              for (let i = Math.max(0, x); i < Math.min(room.w, x + w); i++)
                put(j * room.w + i);
          };
          const surface: Surface = {
            fillStyle: "",
            fillRect(...box) {
              const color = this.fillStyle as string;
              expect(color).toMatch(/^#[0-9a-f]{6}([0-9a-f]{2})?$/);
              each(box, (at) => canvas.set(at, color));
            },
            clearRect: (...box) => each(box, (at) => canvas.delete(at)),
          };
          for (const layer of draw) layer(new Pen(surface));
          return canvas;
        };
        const still = paint([(p) => scene.back(p, room)]);
        const sky = paint([(p) => scene.sky?.(p, room)]);
        for (let at = 0; at < room.w * room.h; at++)
          if (!still.has(at) && !sky.has(at))
            throw Error(id + " has a hole at " + at);
        const front = paint([
          (p) => scene.behind(p, room),
          (p) => scene.front(p, room),
        ]);
        for (const { seat, w } of Object.values(room.spots)) {
          const drawn = [...front.keys()].filter((at) => {
            const x = at % room.w,
              y = Math.floor(at / room.w);
            return (
              Math.abs(x - seat.x) <= w / 2 &&
              y > seat.y - 30 &&
              y < seat.y + 20
            );
          });
          expect(drawn.length).toBeGreaterThan(900);
        }
        paint([
          (p) => scene.drift?.(p, room, 3.7),
          (p) => scene.glow?.(p, room, 3.7),
          (p) => scene.live(p, room, 3.7, true),
          (p) => scene.live(p, room, 3.7, false),
        ]);
        return JSON.stringify([...still]);
      });
      expect(new Set(pictures).size).toBe(worlds.length);
    },
  );
});

test("every clip moves and stays on its pixel grid with each accessory and custom colors", () => {
  for (const s of sprites) {
    const key = Object.keys(s.palette)[0];
    const edited = { ...s, palette: { ...s.palette, [key]: "#123456" } };
    const clips = clipsFor(s);
    for (const accessory of [undefined, ...accessoriesFor(s)]) {
      const signatures = new Set<string>();
      for (const a of clips) {
        const clip = renderClip(edited, a, accessory);
        expect(Object.keys(clip.frames)).toEqual(a.frames);
        expect(clip.palette[key]).toBe("#123456");
        const drawings = a.frames.map((f) => clip.frames[f].join(""));
        expect(
          new Set(drawings).size,
          s.id + " " + a.id + " " + accessory?.id,
        ).toBeGreaterThan(1);
        const signature = drawings.join("");
        signatures.add(signature);
        for (const rows of Object.values(clip.frames)) {
          expect(rows).toHaveLength(clip.size.height);
          expect(rows.every((r) => r.length === clip.size.width)).toBe(true);
        }
        // Scan the full strip without building a Set from millions of pixels.
        const inks = Object.keys(clip.palette).filter((k) => clip.palette[k]);
        const unknownInk = new RegExp(`[^.${RegExp.escape(inks.join(""))}]`);
        expect(unknownInk.test(signature)).toBe(false);
      }
      expect(signatures.size).toBe(clips.length);
    }
  }
}, 60000);

test("ZIP strip and prompt use the same dressed animation as the player", async () => {
  const item = {
    sprite: sprite("claude-classic"),
    pose: "wizard4",
    accessory: accessories[0],
    zoom: 4,
  };
  const anim = activities.find((a) => a.id === "wizard")!;
  const clip = renderClip(item.sprite, anim, item.accessory);
  const files = unzipSync(
    await makeZip([item], "MIT", async ({ sprite, pose }) =>
      strToU8(sprite.frames[pose].join("\n")),
    ),
  );
  const read = (name: string) => strFromU8(files["claude-classic/" + name]);
  expect(read("wizard.png")).toBe(
    clip.frames.wizard1
      .map((_, y) => anim.frames.map((f) => clip.frames[f][y]).join(""))
      .join("\n"),
  );
  const exported: Sprite = JSON.parse(read("sprite.json"));
  const worn = equip(item.sprite, item.accessory);
  const pad = ".".repeat((clip.size.width - worn.size.width) / 2);
  const colors = (s: Sprite, rows: string[]) =>
    rows.map((row) => [...row].map((k) => s.palette[k] ?? "."));
  const drop = clipDrop(item.sprite, anim.id);
  expect(
    colors(
      exported,
      exported.frames.idle.slice(-drop - worn.size.height, -drop),
    ),
  ).toEqual(
    colors(
      worn,
      worn.frames.idle.map((row) => pad + row + pad),
    ),
  );
  expect(
    read("sheet.png")
      .split("\n")
      .map((row) => row.slice(-clip.size.width)),
  ).toEqual(exported.frames.idle);
  expect(files["README.md"]).toBeDefined();
  expect(JSON.parse(read("animation.json"))).toEqual({
    id: "wizard",
    tickMs,
    frames: anim.frames,
    sequence: anim.sequence,
    loop: false,
    returnTo: "idle",
  });
  expect(promptFor([item])).toContain(read("animation.json"));
  expect(promptFor([item])).toContain(JSON.stringify(exported));
});

test("expressions only change the face, never the body or outline", () => {
  const ids = "idle happy shy wink sleepy surprised annoyed sad smug confused";
  for (const s of sprites) {
    const emotions = emotionsFor(s);
    expect(emotions.map((a) => a.id).join(" ")).toBe(ids);
    // Nothing below the head moves: the rows from here down stay native.
    const chin = { classic: 11, "pastel-chibi": 22 }[s.category];
    for (const a of emotions)
      for (const rows of Object.values(renderClip(s, a).frames)) {
        const label = s.id + " " + a.id;
        expect(outline(rows), label).toEqual(outline(s.frames.idle));
        const body = s.id.startsWith("qwen-classic") ? 20 : chin;
        expect(rows.slice(body), label).toEqual(s.frames.idle.slice(body));
      }
  }
});

test("a sprite with an unknown face keeps to Neutral", () => {
  const known = sprite("claude-classic");
  const s = { ...known, id: "newcomer", family: "newcomer" };
  expect(emotionsFor(s).map((a) => a.id)).toEqual(["idle"]);
  for (const a of clipsFor(s))
    expect(Object.keys(renderClip(s, a).frames)).toEqual(a.frames);
  // Outfits share the face of the original.
  expect(
    emotionsFor({ ...sprite("qwen-classic"), id: "qwen-classic-coder" }),
  ).toHaveLength(10);
});

test("scenes keep the body whole, at its idle size, standing on the idle baseline", () => {
  for (const s of sprites)
    for (const accessory of [undefined, ...accessoriesFor(s)]) {
      const drop = sceneDrop(s);
      const worn = equip(s, accessory);
      for (const a of activitiesFor(s)) {
        const clip = renderClip(s, a, accessory);
        const deep = clipDrop(s, a.id);
        if (!deep) {
          expect(clip.size.height).toBeGreaterThanOrEqual(s.size.height);
          continue;
        }
        // The Stage sizes itself to 9 by 8 drops for every scene.
        expect(clip.size).toEqual({ width: drop * 9, height: drop * 8 });
        if (accessory?.id === "propeller_cap")
          for (const frame of Object.values(clip.frames))
            expect(frame.some((row) => /[^.]/.test(row))).toBe(true);
        const body = worn.frames[a.id === "sleeping" ? "sleep" : "idle"];
        const rows = clip.frames[a.frames[0]].slice(0, -drop);
        const left = (clip.size.width - worn.size.width) / 2;
        // Hands hold these, in front of the body.
        if (
          ["eating", "assembling", "sipping", "beats", ...officeHeld].includes(
            a.id,
          )
        )
          continue;
        // From the shoulders down everything is the sprite's own pixels.
        const from = body.length - Math.floor(s.size.height * 0.28);
        body.forEach((row, y) => {
          if (y < from) return;
          [...row].forEach((k, x) => {
            if (k !== "." && worn.palette[k] === s.palette[k])
              expect(
                rows[rows.length - body.length + y][left + x],
                `${s.id} ${a.id} ${x},${y}`,
              ).toBe(k);
          });
        });
      }
    }
}, 60000);

test("activities are universal, plus a signature move for some", () => {
  const universal = [
    "idle",
    "working",
    "thinking",
    "ultrathink",
    "sleeping",
    "celebrate",
    "walking",
    "eating",
    "assembling",
    "sipping",
    "beats",
    "calm",
    "humming",
    "curious",
    "worried",
    "irritated",
    "proud",
    "puzzled",
    "excited",
    "gloomy",
    "furious",
    "hello",
    "panicking",
    "delegating",
    "crashing",
    "petted",
    "reading",
    "gaming",
    "watering",
    "phoning",
    "stamping",
    "slamming",
    "fighting",
    "fired",
    "table_tennis",
    "bathing",
    "deploying",
    "debugging",
    "rubber_duck",
    "approved",
  ];
  const own: Record<string, string> = {
    deepseek: "tail_wag",
    "gemini-classic": "butterfly",
    "claude-classic": "wizard",
  };
  for (const s of sprites)
    expect(activitiesFor(s).map((a) => a.id)).toEqual([
      ...universal,
      ...(s.category === "classic" ? ["compacting"] : []),
      ...(own[s.id] ? [own[s.id]] : []),
    ]);
});

test("office clips start at rest, loop on their frames and hold whole props", () => {
  for (const [id, { frames, move }] of Object.entries(office)) {
    const first = move?.(0) ?? {};
    expect([first.dx ?? 0, first.rise ?? 0, first.red ?? false], id).toEqual([
      0,
      0,
      false,
    ]);
    for (const s of sprites) {
      const clip = renderClip(
        s,
        activitiesFor(s).find((a) => a.id === id)!,
      );
      expect(Object.keys(clip.frames)).toHaveLength(frames);
      // Exports carry the palette, so every key has to be plain text.
      for (const key of Object.keys(clip.palette))
        expect(key).toMatch(/^[!-~]$/);
      for (const color of Object.values(clip.palette))
        expect(color).toMatch(/^#[0-9a-f]{6}$/i);
    }
  }
});

test("Red flashes tint the body and leave its shape alone", () => {
  const s = sprite("claude-classic");
  const anim = activitiesFor(s).find((a) => a.id === "crashing")!;
  const clip = renderClip(s, anim);
  const [body] = Object.keys(s.palette).filter(
    (k) => s.frames.idle.join("").split(k).length > 40,
  );
  expect(clip.frames.crashing1.join("")).toContain(body);
  expect(clip.frames.crashing5.join("")).not.toContain(body);
});

test("working and sleeping use the sprite's own frames", () => {
  for (const s of sprites) {
    const list = activitiesFor(s);
    const work = Object.keys(s.frames).filter((f) => /^work\d*$/.test(f));
    const working = renderClip(s, list[1]);
    if (work.length > 1)
      expect(new Set(Object.values(working.frames))).toEqual(
        new Set(work.map((f) => s.frames[f])),
      );
    const clip = renderClip(s, list[4]);
    const left = (clip.size.width - s.size.width) / 2;
    const drop = sceneDrop(s);
    const rows = clip.frames.sleeping1.slice(-drop - s.size.height, -drop);
    s.frames.sleep.forEach((row, y) =>
      [...row].forEach((k, x) => {
        if (k !== ".") expect(rows[y][left + x]).toBe(k);
      }),
    );
  }
});

test("office favorites survive bad storage and retired moves", () => {
  for (const s of sprites)
    expect(
      activitiesFor(s).filter((a) => defaultFavorites.includes(a.id)).length,
    ).toBeLessThanOrEqual(9);
  expect(parseFavorites()).toEqual(defaultFavorites);
  for (const bad of ["", "{", "{}", "null", '["typing","wizard"]', '["sad"]'])
    expect(parseFavorites(bad)).toEqual(defaultFavorites);
  expect(parseFavorites("[]")).toEqual([]);
  expect(parseFavorites('["idle","idle","wizard"]')).toEqual([
    "idle",
    "wizard",
  ]);
  const eight = toggleFavorite(defaultFavorites, "wizard");
  expect(eight).not.toContain("wizard");
  expect(
    toggleFavorite(
      eight,
      "wizard",
      activitiesFor(sprite("claude-classic")).map((a) => a.id),
    ),
  ).toEqual([...eight, "wizard"]);
  expect(toggleFavorite(defaultFavorites, "tenth")).toBe(defaultFavorites);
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
  const classic = ["classic", "Official", "Coder"];
  const pastel = ["pastel-chibi", "Pastel Chibi"];
  expect(order("classic")).toEqual([classic, pastel]);
  expect(order("all")).toEqual([classic, pastel]);
  expect(order("pastel-chibi")).toEqual([pastel, classic]);
  // Outfits carry the same art credit as the original.
  expect(promptFor([{ sprite: coder, pose: "idle", zoom: 4 }])).toContain(
    "CC BY-NC-SA 4.0",
  );
});

test("Pastel Gemini opens her visible eyes until she winks or blinks", () => {
  const s = sprite("gemini");
  for (const [pose, rows] of Object.entries(s.frames)) {
    if (/up|sleep|idle.*2/.test(pose)) continue;
    const pixels = rows.join("");
    if (!pose.includes("right")) expect(pixels, pose).toContain("EGGe");
    if (!pose.includes("left")) expect(pixels, pose).toContain("eGGE");
  }
  const { wink1 } = renderClip(
    s,
    emotionsFor(s).find((a) => a.id === "wink")!,
  ).frames;
  expect(wink1.join("")).toContain("EGGe");
  expect(wink1.join("")).not.toContain("eGGE");
});

test("Compacting holds the idle baseline throughout the squeeze and rebound", () => {
  for (const s of sprites.filter((s) => s.category === "classic")) {
    const a = activitiesFor(s).find((a) => a.id === "compacting")!;
    for (const accessory of [undefined, ...accessoriesFor(s)]) {
      const worn = equip(s, accessory);
      const clip = renderClip(s, a, accessory);
      const gap = (rows: string[]) =>
        rows.length - 1 - rows.findLastIndex((row) => /[^.]/.test(row));
      for (const rows of Object.values(clip.frames))
        expect(gap(rows) - sceneDrop(s), s.id).toBe(gap(worn.frames.idle));
      // The propeller keeps turning after the body settles.
      const height = s.size.height + sceneDrop(s);
      expect(clip.frames.compacting1.slice(-height)).toEqual(
        clip.frames.compacting14.slice(-height),
      );
      expect(clip.frames.compacting6).not.toEqual(clip.frames.compacting1);
    }
  }
});
test("Walking follows native side frames and mirrors missing directions", () => {
  for (const s of sprites) {
    const a = activitiesFor(s).find((a) => a.id === "walking")!;
    const clip = renderClip(s, a);
    a.frames.forEach((f, i) => {
      const direction = facingAnimation(s, "walk", i < 8 ? "left" : "right");
      const rows = s.frames[frameAt(direction, i % 8)];
      expect(clip.frames[f]).toEqual(
        direction.flip ? rows.map((r) => [...r].reverse().join("")) : rows,
      );
    });
  }
});
test("Bubble wraps words, splits long tokens and supplies a live Thinking message", async () => {
  expect(bubbleLayout("ready to ship", 44).lines).toEqual([
    "ready",
    "to",
    "ship",
  ]);
  expect(bubbleLayout("abcdefghijklmnop", 44).width).toBeLessThanOrEqual(44);
  expect(messageFor(undefined, "thinking")).toEqual({
    kind: "thought",
    text: "Thinking...",
  });
  for (const [id, text] of Object.entries({
    compacting: "Compacting...",
    ultrathink: "Ultrathinking...",
    deploying: "Deploying...",
    approved: "LGTM!",
    debugging: "A bug!",
  })) {
    expect(messageFor(undefined, id)?.text).toBe(text);
    expect(messageFor(null, id)).toBeUndefined();
    const custom = { kind: "thought" as const, text: "My message" };
    expect(messageFor(custom, id)).toEqual(custom);
  }
  expect(messageFor(undefined, "idle")).toBeUndefined();
  expect(messageFor(null, "thinking")).toBeUndefined();
  const item = {
    sprite: sprite("gemini-classic"),
    pose: "thinking1",
    zoom: 4,
    bubble: { kind: "speech" as const, text: "Shipped PR #45!" },
  };
  const files = unzipSync(
    await makeZip([item], "license", async () => new Uint8Array()),
  );
  expect(JSON.parse(strFromU8(files["gemini-classic/bubble.json"]))).toEqual({
    kind: "speech",
    text: item.bubble.text,
  });
  expect(promptFor([item])).toContain("<Bubble");
});

test("states loop and animations play once", () => {
  const ids = (list: { id: string }[]) => list.map((a) => a.id).sort();
  const once = [
    "compacting",
    "celebrate",
    "hello",
    "panicking",
    "delegating",
    "crashing",
    "petted",
    "stamping",
    "slamming",
    "fighting",
    "fired",
    "deploying",
    "debugging",
    "rubber_duck",
    "approved",
    "wizard",
    "butterfly",
    "tail_wag",
  ];
  expect(ids(activities.filter((a) => !a.loop))).toEqual([...once].sort());
  for (const s of sprites) {
    for (const a of emotionsFor(s)) expect(a.loop).toBe(true);
    for (const a of animationsOf(s)) expect(a.loop).toBe(true);
    expect(oneShotsFor(s).every((a) => once.includes(a.id))).toBe(true);
    expect(clipsFor(s).every((a) => typeof a.loop === "boolean")).toBe(true);
  }
  // Seats are states, so they keep playing while the character sits.
  for (const world of Object.values(spots))
    for (const { clip } of Object.values(world))
      expect(activities.find((a) => a.id === clip)?.loop).toBe(true);
  // Previews rest on the first frame between passes of a one-shot.
  const hello = activities.find((a) => a.id === "hello")!;
  const n = hello.sequence.length;
  expect(passOf(hello)).toBe(n + replayRest);
  expect(replayFrameAt(hello, n - 1)).toBe(frameAt(hello, n - 1));
  expect(replayFrameAt(hello, n)).toBe(hello.frames[hello.sequence[0]]);
  expect(replayFrameAt(hello, n + replayRest)).toBe(frameAt(hello, 0));
  const reading = activities.find((a) => a.id === "reading")!;
  for (let t = 0; t < 40; t++)
    expect(replayFrameAt(reading, t)).toBe(frameAt(reading, t));
});

test("pants skip bodyless mascots and sit below the face on eligible sprites", () => {
  const pants = accessories.find((a) => a.id === "pants_belt")!;
  expect(pants.layers).toHaveLength(0);
  const belt = pants.palette[pants.waist!.belt];
  for (const s of sprites) {
    const worn = equip(s, pants);
    const excluded = [
      "gemini-classic",
      "grok-classic",
      "agy-classic",
      "copilot-classic",
    ].includes(s.id);
    expect(accessoriesFor(s).includes(pants)).toBe(!excluded);
    if (excluded) {
      expect(worn).toBe(s);
      continue;
    }
    const { mouth } = headOf(s);
    for (const pose of ["idle", "walk", "walk_left", "walk_up"]) {
      if (!s.frames[pose]) continue;
      const rows = worn.frames[pose];
      const leather = Object.keys(worn.palette).filter(
        (k) => worn.palette[k] === belt && !s.palette[k],
      );
      const y = rows.findIndex((row) => leather.some((k) => row.includes(k)));
      expect(y).toBeGreaterThan(mouth);
      // Only the waist and legs change, never the head.
      expect(rows.slice(0, mouth + 1)).toEqual(
        s.frames[pose].slice(0, mouth + 1),
      );
    }
  }
});

test("README counts match the Studio library", async () => {
  const readme = await Bun.file("README.md").text();
  expect(readme).toContain(
    `${sprites.length} sprites, ${countLabels(...sprites).animations}, ${accessories.length} accessories`,
  );
});
