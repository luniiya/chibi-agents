import { clipsFor } from "./activities";
import type { Sprite } from "../../scripts/schema";

export type Category = Sprite["category"];
export type Agent = { id: string; name: string; variants: Sprite[] };
export type Animation = {
  id: string;
  label: string;
  frames: string[];
  /** Frame index per tick, so blinks stay short and idles stay calm. */
  sequence: number[];
  /**
   * A state loops until something else is picked. An animation plays once,
   * as an event, then hands back to whatever state came before it.
   */
  loop: boolean;
  /** Drawn mirrored because the sprite has no native frames for it. */
  flip?: boolean;
};

export const categoryLabel: Record<Category, string> = {
  classic: "Classic",
  "pastel-chibi": "Pastel Chibi",
};

export type Filter = Category | "all";
export const filters = [
  ["classic", categoryLabel.classic],
  ["pastel-chibi", categoryLabel["pastel-chibi"]],
  ["all", "All"],
] as const;

// Only called for agents visible in the selected pack.
export function previewFor(agent: Agent, filter: Filter) {
  return agent.variants.find((v) => filter === "all" || v.category === filter)!;
}

// Display order. Families missing here are appended under their sprite name.
const names: Record<string, string> = {
  claude: "Claude",
  codex: "Codex / GPT",
  gemini: "Gemini",
  deepseek: "DeepSeek",
  grok: "Grok",
  qwen: "Qwen",
  glm: "GLM",
  meta: "Meta",
  kimi: "Kimi",
  minimax: "MiniMax",
  opencode: "OpenCode",
};
const aliases: Record<string, string> = { gpt: "codex" };

export function groupAgents(sprites: Sprite[]): Agent[] {
  const agents = new Map<string, Agent>(
    Object.entries(names).map(([id, name]) => [id, { id, name, variants: [] }]),
  );
  for (const s of sprites) {
    const id = aliases[s.family] ?? s.family;
    if (!agents.has(id))
      agents.set(id, {
        id,
        name: s.name.replace(/ Classic$/, ""),
        variants: [],
      });
    agents.get(id)!.variants.push(s);
  }
  for (const a of agents.values())
    a.variants.sort(
      (x, y) =>
        Number(y.category === "classic") - Number(x.category === "classic"),
    );
  return [...agents.values()].filter((a) => a.variants.length);
}

export function variantLabel(agent: Agent, sprite: Sprite) {
  const peers = agent.variants.filter((v) => v.category === sprite.category);
  return peers.length > 1 ? sprite.name : categoryLabel[sprite.category];
}

/** For small tiles: "Coder" instead of "Qwen Classic · Coder". */
export function outfitLabel(agent: Agent, sprite: Sprite) {
  if (sprite.id === "qwen-classic") return "Official";
  if (sprite.id === "qwen-classic-winter") return "Winter Scarf";
  return variantLabel(agent, sprite).split(" · ").at(-1)!;
}

/** An agent's variants by category, with the pack being browsed on top. */
export function variantGroups(agent: Agent, pack: Filter) {
  return (Object.keys(categoryLabel) as Category[])
    .sort((a, b) => Number(b === pack) - Number(a === pack))
    .map((category) => ({
      category,
      variants: agent.variants.filter((v) => v.category === category),
    }))
    .filter(({ variants }) => variants.length);
}

export function matchesAgent(agent: Agent, category: Filter, query: string) {
  const q = query.trim().toLowerCase();
  return (
    (category === "all" ||
      agent.variants.some((v) => v.category === category)) &&
    [agent.name, ...agent.variants.flatMap((v) => [v.name, ...v.tags])]
      .join(" ")
      .toLowerCase()
      .includes(q)
  );
}

export const baseOf = (pose: string) => pose.replace(/\d+$/, "");

const arrows: Record<string, string> = {
  down: "↓",
  left: "←",
  right: "→",
  up: "↑",
};
function labelOf(base: string) {
  return base
    .split("_")
    .map((w) => arrows[w] ?? w[0].toUpperCase() + w.slice(1))
    .join(" ");
}

// Four open-eye rotor positions, with the original second pose for a blink.
export const spinningIdle = {
  frames: ["idle", "idle2", "idle3", "idle4", "idle5"],
  sequence: [0, 2, 3, 4, 0, 2, 3, 4, 0, 2, 3, 4, 0, 2, 3, 1],
};

function sequenceOf(base: string, count: number) {
  if (base.startsWith("idle") && count === 5) return spinningIdle.sequence;
  if (base.startsWith("idle") && count === 2)
    return [0, 0, 0, 0, 0, 0, 0, 0, 1];
  const hold = base.startsWith("walk") ? 1 : 2;
  return Array.from({ length: count * hold }, (_, i) => Math.floor(i / hold));
}

const order = [
  "idle",
  "work",
  "walk",
  "walk_down",
  "walk_left",
  "walk_right",
  "walk_up",
  "sleep",
  "tail_wag",
];
const rank = (id: string) => {
  const i = order.indexOf(id);
  return i < 0 ? order.length : i;
};

export function animationsOf(sprite: Sprite): Animation[] {
  const groups = new Map<string, string[]>();
  for (const pose of Object.keys(sprite.frames)) {
    const base = baseOf(pose);
    groups.set(base, [...(groups.get(base) ?? []), pose]);
  }
  const list: Animation[] = [...groups].map(([id, frames]) => ({
    id,
    label: labelOf(id),
    frames,
    sequence: sequenceOf(id, frames.length),
    loop: true,
  }));
  const left = groups.get("walk_left");
  if (left && !groups.has("walk_right"))
    list.push({
      id: "walk_right",
      label: "Walk →",
      frames: left,
      sequence: sequenceOf("walk_right", left.length),
      loop: true,
      flip: true,
    });
  return list.sort((a, b) => rank(a.id) - rank(b.id));
}

const plural = (n: number, word: string) => `${n} ${word}${n === 1 ? "" : "s"}`;
/** "9 animations" and "21 frames", summed over the given sprites. */
export function countLabels(...sprites: Sprite[]) {
  const sum = (count: (s: Sprite) => number) =>
    sprites.reduce((n, s) => n + count(s), 0);
  return {
    animations: plural(
      sum((s) => clipsFor(s).length),
      "animation",
    ),
    frames: plural(
      sum((s) => Object.keys(s.frames).length),
      "frame",
    ),
  };
}

export function allFrames(sprite: Sprite): Animation {
  const frames = Object.keys(sprite.frames);
  return {
    id: "all",
    label: "All Frames",
    frames,
    sequence: sequenceOf("all", frames.length),
    loop: true,
  };
}

export const frameAt = (a: Animation, tick: number) =>
  a.frames[a.sequence[tick % a.sequence.length]];

/** Ticks a one-shot rests on its first frame before a preview plays it again. */
export const replayRest = 6;
/** Ticks of one pass in a preview: the clip, plus the rest for a one-shot. */
export const passOf = (a: Animation) =>
  a.sequence.length + (a.loop ? 0 : replayRest);
/**
 * Previews loop everything, so a one-shot rests between passes. That way
 * each pass reads as one event, the way the Mini-Office plays it.
 */
export function replayFrameAt(a: Animation, tick: number) {
  const i = tick % passOf(a);
  return a.frames[a.sequence[i < a.sequence.length ? i : 0]];
}

export type Facing = "down" | "left" | "right" | "up";

/** The best animation a sprite has for moving or standing in a direction. */
export function facingAnimation(
  sprite: Sprite,
  kind: "walk" | "idle",
  facing: Facing,
): Animation {
  const list = animationsOf(sprite);
  const find = (id: string) => list.find((a) => a.id === id);
  const native =
    find(kind + "_" + facing) ?? (facing === "down" ? find(kind) : undefined);
  if (native) return native;
  const mirror = facing === "right" && find(kind + "_left");
  if (mirror) return { ...mirror, flip: true };
  const plain = find(kind) ?? find(kind + "_down") ?? find("idle")!;
  return { ...plain, flip: facing === "left" };
}

export const poseAnimation = (sprite: Sprite, id: string) => {
  const list = animationsOf(sprite);
  return list.find((a) => a.id === id) ?? list.find((a) => a.id === "idle")!;
};
