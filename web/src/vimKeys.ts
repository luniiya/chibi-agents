// The pure half of the Vim keys (VimHud.tsx draws them), kept free of React and
// the DOM so every key and command has a unit test (vimKeys.test.ts).
import type { Filter } from "./library";
import type { Tab } from "./share";
import type { Backdrop } from "./Stage";

export type Page = "gallery" | "studio" | "play" | "docs";

/** The Studio dock, in the order it is drawn. */
export const dockTabs: readonly Tab[] = [
  "Agents",
  "Variant",
  "Accessories",
  "Colors",
  "Animations",
  "Export",
];
/** What the dock calls each tab. */
export const tabName = (tab: Tab) => (tab === "Accessories" ? "Wear" : tab);
export const packs: readonly Filter[] = ["classic", "pastel-chibi", "all"];

/** What the page around Vim carries out. Each page ignores what it lacks. */
export type Act =
  | { do: "pack"; pack: Filter }
  | { do: "theme"; theme: Backdrop }
  | { do: "tab"; tab: Tab }
  | { do: "agent"; id: string }
  | { do: "side"; dir: 1 | -1 }
  | { do: "docs"; path: string }
  | { do: "play" }
  | { do: "studio" }
  | { do: "gallery" }
  | { do: "toggle" }
  | { do: "reset" }
  | { do: "random" }
  | { do: "share" };

/** Everything a key or a command can lead to. VimHud.tsx runs the first nine. */
export type Step =
  | { do: "scroll"; by: "line" | "half"; dir: 1 | -1 }
  | { do: "top" }
  | { do: "bottom" }
  | { do: "hints"; tab?: boolean }
  | { do: "command" }
  | { do: "help" }
  | { do: "search" }
  | { do: "quit" }
  | { do: "say"; text: string; error?: boolean }
  | Act;

// Step through a list and wrap around at both ends (tabs, packs, doc pages).
export function cycle(length: number, index: number, dir: number) {
  if (length <= 0) return -1;
  if (index < 0 || index >= length) return dir < 0 ? length - 1 : 0;
  return (((index + dir) % length) + length) % length;
}

/** How long the first g of gg waits for the second. */
export const chordMs = 600;

/**
 * Normal mode. `pending` is a half typed chord (only "g" so far). Returns
 * null for keys Vim leaves alone, so the page keeps them: the Mini-Office
 * walks on h j k l and uses E and Space by itself.
 */
export function normalKey(
  key: string,
  page: Page,
  pending = "",
): { step: Step | null; pending: string } {
  const ok = (step: Step | null) => ({ step, pending: "" });
  if (pending === "g") {
    if (key === "g" && page !== "play") return ok({ do: "top" });
    // Like Vim, a broken chord is dropped and the key starts fresh.
  }
  if (key === "?") return ok({ do: "help" });
  if (key === ":") return ok({ do: "command" });
  if (key === "f") return ok({ do: "hints" });
  if (key === "F") return ok({ do: "hints", tab: true });
  if (page === "play") return ok(null);

  if (key === "g") return { step: null, pending: "g" };
  if (key === "G") return ok({ do: "bottom" });
  if (key === "j") return ok({ do: "scroll", by: "line", dir: 1 });
  if (key === "k") return ok({ do: "scroll", by: "line", dir: -1 });
  if (key === "d") return ok({ do: "scroll", by: "half", dir: 1 });
  if (key === "u") return ok({ do: "scroll", by: "half", dir: -1 });
  if (/^[hH[]$/.test(key)) return ok({ do: "side", dir: -1 });
  if (/^[lL\]]$/.test(key)) return ok({ do: "side", dir: 1 });
  if (key === "/" && page !== "docs") return ok({ do: "search" });
  if (key === "p" && page !== "docs") return ok({ do: "play" });
  if (page === "studio") {
    if (key === " ") return ok({ do: "toggle" });
    const n = Number(key);
    if (n >= 1 && n <= dockTabs.length) return ok({ do: "tab", tab: dockTabs[n - 1] });
  }
  return ok(null);
}

export type Agent = { id: string; name: string };

const plain = (text: string) =>
  text.toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();

/** `:e cod` finds Codex Classic. Ids win over names, whole words over starts. */
export function findAgent(query: string, agents: readonly Agent[]) {
  const q = plain(query);
  if (!q) return undefined;
  const id = (a: Agent) => plain(a.id);
  const name = (a: Agent) => plain(a.name);
  return (
    agents.find((a) => id(a) === q) ??
    agents.find((a) => name(a) === q) ??
    agents.find((a) => id(a).startsWith(q)) ??
    agents.find((a) => name(a).startsWith(q)) ??
    agents.find((a) => name(a).includes(q))
  );
}

type Command = {
  name: string;
  also?: string[];
  hint: string;
  step: (page: Page) => Step;
};
const tab =
  (tab: Tab): Command["step"] =>
  () => ({ do: "tab", tab });

/** Every `:` command, in the order the completion menu offers them. */
export const commands: readonly Command[] = [
  { name: "play", also: ["office"], hint: "Mini-Office", step: () => ({ do: "play" }) },
  { name: "studio", hint: "Studio", step: () => ({ do: "studio" }) },
  { name: "gallery", also: ["home"], hint: "All agents", step: () => ({ do: "gallery" }) },
  { name: "classic", hint: "Classic pack", step: () => ({ do: "pack", pack: "classic" }) },
  { name: "pastel", hint: "Pastel pack", step: () => ({ do: "pack", pack: "pastel-chibi" }) },
  { name: "all", hint: "Every pack", step: () => ({ do: "pack", pack: "all" }) },
  { name: "random", also: ["shuffle"], hint: "Surprise me", step: () => ({ do: "random" }) },
  { name: "agents", hint: "Studio tab 1", step: tab("Agents") },
  { name: "variant", hint: "Studio tab 2", step: tab("Variant") },
  { name: "wear", also: ["accessories"], hint: "Studio tab 3", step: tab("Accessories") },
  { name: "colors", also: ["colours"], hint: "Studio tab 4", step: tab("Colors") },
  { name: "animations", also: ["moves"], hint: "Studio tab 5", step: tab("Animations") },
  { name: "export", hint: "Studio tab 6", step: tab("Export") },
  {
    name: "reset",
    hint: "Default look",
    step: (page) =>
      page === "studio" || page === "play"
        ? { do: "reset" }
        : { do: "say", text: "E: :reset works on a character, open one first", error: true },
  },
  { name: "dark", hint: "Dark theme", step: () => ({ do: "theme", theme: "Dark" }) },
  { name: "light", hint: "Light theme", step: () => ({ do: "theme", theme: "Light" }) },
  { name: "auto", hint: "Match the system", step: () => ({ do: "theme", theme: "Auto" }) },
  { name: "docs", also: ["readme"], hint: "Read the docs", step: () => ({ do: "docs", path: "/docs" }) },
  { name: "contributing", hint: "Docs", step: () => ({ do: "docs", path: "/docs/contributing" }) },
  { name: "credits", hint: "Docs", step: () => ({ do: "docs", path: "/docs/credits" }) },
  { name: "license", also: ["licence"], hint: "Docs", step: () => ({ do: "docs", path: "/docs/license" }) },
  { name: "w", also: ["share", "write"], hint: "Copy the link", step: () => ({ do: "share" }) },
  { name: "help", also: ["h"], hint: "Cheatsheet", step: () => ({ do: "help" }) },
  { name: "q", also: ["quit", "q!", "qa", "qa!", "wq", "x"], hint: "Leave Vim mode", step: () => ({ do: "quit" }) },
];

const themeWords: Record<string, Backdrop> = {
  dark: "Dark",
  light: "Light",
  auto: "Auto",
};

/** What a typed `:` command does. Leading colons and spaces are fine. */
export function runCommand(
  input: string,
  page: Page,
  agents: readonly Agent[] = [],
): Step {
  const c = input.trim().replace(/^:+/, "").trim();
  if (!c) return { do: "say", text: "" };
  const lower = c.toLowerCase();
  if (lower === "0" || (lower === "1" && page !== "studio"))
    return { do: "top" };
  if (lower === "$") return { do: "bottom" };
  if (/^\d+$/.test(lower)) {
    const n = Number(lower);
    if (page === "studio" && n <= dockTabs.length)
      return { do: "tab", tab: dockTabs[n - 1] };
    return {
      do: "say",
      text: page === "studio"
        ? `E16: Invalid range (the dock has ${dockTabs.length} tabs)`
        : "E16: Invalid range",
      error: true,
    };
  }
  // :set bg=dark and :colorscheme light, for muscle memory.
  const theme = lower.match(
    /^(?:set\s+(?:bg|background)\s*=\s*|colo(?:rscheme)?\s+)(\w+)$/,
  )?.[1];
  if (theme !== undefined)
    return theme in themeWords
      ? { do: "theme", theme: themeWords[theme] }
      : { do: "say", text: `E185: Cannot find color scheme '${theme}'`, error: true };
  const command = commands.find(
    (cmd) => cmd.name === lower || cmd.also?.includes(lower),
  );
  if (command) return command.step(page);
  // :e claude, :b gemini, or just :deepseek
  const edit = c.match(/^(?:e|e!|edit|b|buffer|open)\s+(.+)$/i)?.[1];
  const agent = findAgent(edit ?? c, agents);
  if (agent) return { do: "agent", id: agent.id };
  if (edit !== undefined)
    return { do: "say", text: `E94: No matching agent for ${edit.slice(0, 24)}`, error: true };
  return { do: "say", text: `E492: Not an editor command: ${c.slice(0, 24)}`, error: true };
}

export type Suggestion = { text: string; hint: string };

/** The completion menu over the command line: commands, then agents. */
export function complete(
  input: string,
  agents: readonly Agent[] = [],
  limit = 7,
): Suggestion[] {
  const c = input.replace(/^:+/, "").trimStart().toLowerCase();
  const edit = c.match(/^(?:e|edit|b|buffer|open)\s+(.*)$/)?.[1];
  const agentRows = (q: string, prefix: string) =>
    agents
      .filter((a) => {
        const words = plain(q);
        return !words || plain(a.id).startsWith(words) || plain(a.name).includes(words);
      })
      .map((a) => ({ text: prefix + a.id, hint: a.name }));
  if (edit !== undefined)
    return agentRows(edit, c.slice(0, c.length - edit.length)).slice(0, limit);
  const rows = commands
    .filter(
      (cmd) =>
        cmd.name.length > 1 &&
        (cmd.name.startsWith(c) || cmd.also?.some((a) => a.length > 1 && a.startsWith(c))),
    )
    .map((cmd) => ({ text: cmd.name, hint: cmd.hint }));
  if (c.length >= 2) rows.push(...agentRows(c, "e "));
  return rows.slice(0, limit);
}

/**
 * Hint labels for `f`, like Vimium: as short as they can be and prefix free,
 * so a label is picked the moment it is typed out.
 */
export const hintKeys = "sadfjklewcmpgh";
export function hintLabels(count: number, keys = hintKeys): string[] {
  if (count <= 0) return [];
  // Split the first label into one per key until there are enough leaves.
  const labels = [""];
  let offset = 0;
  while (labels.length - offset < count || labels.length === 1) {
    const parent = labels[offset++];
    for (const key of keys) labels.push(parent + key);
  }
  return labels.slice(offset, offset + count).sort();
}

/** The labels still in play once `typed` is typed, and the one it picks. */
export function filterHints(labels: readonly string[], typed: string) {
  const left = labels.filter((label) => label.startsWith(typed));
  return { left, picked: left.length === 1 && left[0] === typed ? left[0] : undefined };
}

/** Like Vim's ruler: Top, Bot, All or a percent. */
export function scrollPos(top: number, total: number, view: number) {
  const room = total - view;
  if (room <= 1) return "All";
  if (top <= 0) return "Top";
  if (top >= room - 1) return "Bot";
  return Math.round((top / room) * 100) + "%";
}

/*
 * A 3 by 5 pixel font for the HUD's badges and hint labels. Wide letters
 * take five columns.
 */
const glyphs: Record<string, string> = {
  A: ".#.,#.#,###,#.#,#.#",
  B: "##.,#.#,##.,#.#,##.",
  C: ".##,#..,#..,#..,.##",
  D: "##.,#.#,#.#,#.#,##.",
  E: "###,#..,##.,#..,###",
  F: "###,#..,##.,#..,#..",
  G: ".##,#..,#.#,#.#,.##",
  H: "#.#,#.#,###,#.#,#.#",
  I: "###,.#.,.#.,.#.,###",
  J: "..#,..#,..#,#.#,.#.",
  K: "#.#,#.#,##.,#.#,#.#",
  L: "#..,#..,#..,#..,###",
  M: "#...#,##.##,#.#.#,#...#,#...#",
  N: "#..#,##.#,#.##,#..#,#..#",
  O: ".#.,#.#,#.#,#.#,.#.",
  P: "##.,#.#,##.,#..,#..",
  Q: ".#.,#.#,#.#,##.,.##",
  R: "##.,#.#,##.,#.#,#.#",
  S: ".##,#..,.#.,..#,##.",
  T: "###,.#.,.#.,.#.,.#.",
  U: "#.#,#.#,#.#,#.#,###",
  V: "#.#,#.#,#.#,#.#,.#.",
  W: "#...#,#...#,#.#.#,##.##,#...#",
  X: "#.#,#.#,.#.,#.#,#.#",
  Y: "#.#,#.#,.#.,.#.,.#.",
  Z: "###,..#,.#.,#..,###",
  "0": "###,#.#,#.#,#.#,###",
  "1": ".#.,##.,.#.,.#.,###",
  "2": "##.,..#,.#.,#..,###",
  "3": "##.,..#,.#.,..#,##.",
  "4": "#.#,#.#,###,..#,..#",
  "5": "###,#..,##.,..#,##.",
  "6": ".##,#..,###,#.#,###",
  "7": "###,..#,.#.,.#.,.#.",
  "8": "###,#.#,###,#.#,###",
  "9": "###,#.#,###,..#,##.",
  ":": ".,#,.,#,.",
  "?": "##.,..#,.#.,...,.#.",
  "/": "..#,..#,.#.,#..,#..",
  "-": "...,...,###,...,...",
  ".": ".,.,.,.,#",
  "%": "#.#,..#,.#.,#..,#.#",
  " ": "..,..,..,..,..",
};

/** One SVG path for a line of pixel text, and its size in pixels. */
export function pixelText(text: string) {
  let x = 0;
  let d = "";
  for (const ch of text.toUpperCase()) {
    const rows = (glyphs[ch] ?? glyphs["?"]).split(",");
    rows.forEach((row, y) => {
      for (const run of row.matchAll(/#+/g))
        d += `M${x + run.index} ${y}h${run[0].length}v1h-${run[0].length}z`;
    });
    x += rows[0].length + 1;
  }
  return { d, width: Math.max(0, x - 1), height: 5 };
}
