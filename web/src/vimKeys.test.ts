import { describe, expect, test } from "bun:test";
import {
  commands,
  complete,
  cycle,
  dockTabs,
  filterHints,
  findAgent,
  hintKeys,
  hintLabels,
  normalKey,
  pixelText,
  runCommand,
  scrollPos,
  type Page,
} from "./vimKeys";
import index from "../../agents/index.json";

const agents = index.map(({ id, name }) => ({ id, name }));
const key = (k: string, page: Page = "gallery", pending = "") =>
  normalKey(k, page, pending);

describe("normal mode keys", () => {
  test("gg is a chord and G jumps to the bottom", () => {
    expect(key("g")).toEqual({ step: null, pending: "g" });
    expect(key("g", "gallery", "g").step).toEqual({ do: "top" });
    expect(key("G").step).toEqual({ do: "bottom" });
  });
  test("a broken chord drops the g and runs the new key", () => {
    expect(key("j", "gallery", "g")).toEqual({
      step: { do: "scroll", by: "line", dir: 1 },
      pending: "",
    });
  });
  test("scrolling and sideways steps", () => {
    expect(key("k").step).toEqual({ do: "scroll", by: "line", dir: -1 });
    expect(key("d").step).toEqual({ do: "scroll", by: "half", dir: 1 });
    expect(key("u").step).toEqual({ do: "scroll", by: "half", dir: -1 });
    for (const k of ["h", "H", "["]) expect(key(k).step).toEqual({ do: "side", dir: -1 });
    for (const k of ["l", "L", "]"]) expect(key(k).step).toEqual({ do: "side", dir: 1 });
  });
  test("f, F, :, ? and / open the HUD", () => {
    expect(key("f").step).toEqual({ do: "hints" });
    expect(key("F").step).toEqual({ do: "hints", tab: true });
    expect(key(":").step).toEqual({ do: "command" });
    expect(key("?").step).toEqual({ do: "help" });
    expect(key("/").step).toEqual({ do: "search" });
    expect(key("/", "docs").step).toBeNull();
  });
  test("Studio: 1 to 6 pick dock tabs, Space plays, p opens the office", () => {
    dockTabs.forEach((tab, i) =>
      expect(key(String(i + 1), "studio").step).toEqual({ do: "tab", tab }),
    );
    expect(key("7", "studio").step).toBeNull();
    expect(key("0", "studio").step).toBeNull();
    expect(key(" ", "studio").step).toEqual({ do: "toggle" });
    expect(key("p", "studio").step).toEqual({ do: "play" });
    // Digits and Space mean nothing in the gallery.
    expect(key("1").step).toBeNull();
    expect(key(" ").step).toBeNull();
  });
  test("the Mini-Office keeps walking keys to itself", () => {
    for (const k of ["h", "j", "k", "l", "w", "a", "s", "d", "e", "E", " ", "g", "G", "p", "1"])
      expect(key(k, "play")).toEqual({ step: null, pending: "" });
    expect(key(":", "play").step).toEqual({ do: "command" });
    expect(key("?", "play").step).toEqual({ do: "help" });
    expect(key("f", "play").step).toEqual({ do: "hints" });
  });
  test("unknown keys pass through", () => {
    for (const k of ["x", "Enter", "Tab", "ArrowDown", "Escape"])
      expect(key(k, "studio").step).toBeNull();
  });
});

describe(": commands", () => {
  const run = (input: string, page: Page = "gallery") =>
    runCommand(input, page, agents);
  test("the pages and packs", () => {
    expect(run("play")).toEqual({ do: "play" });
    expect(run("office")).toEqual({ do: "play" });
    expect(run("classic")).toEqual({ do: "pack", pack: "classic" });
    expect(run("pastel")).toEqual({ do: "pack", pack: "pastel-chibi" });
    expect(run("all")).toEqual({ do: "pack", pack: "all" });
    expect(run("docs")).toEqual({ do: "docs", path: "/docs" });
    expect(run("credits")).toEqual({ do: "docs", path: "/docs/credits" });
    expect(run("random")).toEqual({ do: "random" });
    expect(run("gallery")).toEqual({ do: "gallery" });
  });
  test("leading colons, spaces and capitals are fine", () => {
    expect(run("::  Dark ")).toEqual({ do: "theme", theme: "Dark" });
    expect(run(":LIGHT")).toEqual({ do: "theme", theme: "Light" });
  });
  test("themes, the Vim way too", () => {
    expect(run("auto")).toEqual({ do: "theme", theme: "Auto" });
    expect(run("set bg=dark")).toEqual({ do: "theme", theme: "Dark" });
    expect(run("set background = light")).toEqual({ do: "theme", theme: "Light" });
    expect(run("colorscheme dark")).toEqual({ do: "theme", theme: "Dark" });
    expect(run("colo blorp")).toMatchObject({ do: "say", error: true });
  });
  test("Studio tabs by name or number", () => {
    expect(run("wear")).toEqual({ do: "tab", tab: "Accessories" });
    expect(run("colours")).toEqual({ do: "tab", tab: "Colors" });
    expect(run("3", "studio")).toEqual({ do: "tab", tab: "Accessories" });
    expect(run("9", "studio")).toMatchObject({ do: "say", error: true });
    expect(run("0", "studio")).toEqual({ do: "top" });
    expect(run("$")).toEqual({ do: "bottom" });
  });
  test(":reset needs a character", () => {
    expect(run("reset", "studio")).toEqual({ do: "reset" });
    expect(run("reset", "play")).toEqual({ do: "reset" });
    expect(run("reset")).toMatchObject({ do: "say", error: true });
  });
  test("quitting, writing and help", () => {
    for (const q of ["q", "q!", "quit", "wq", "x", "qa"]) expect(run(q)).toEqual({ do: "quit" });
    expect(run("w")).toEqual({ do: "share" });
    expect(run("help")).toEqual({ do: "help" });
    expect(run("h")).toEqual({ do: "help" });
    expect(run("")).toEqual({ do: "say", text: "" });
  });
  test("agents by :e, :b or bare name", () => {
    expect(run("e gemini")).toEqual({ do: "agent", id: "gemini" });
    expect(run("b codex")).toEqual({ do: "agent", id: "codex-classic" });
    expect(run("deepseek")).toEqual({ do: "agent", id: "deepseek" });
    expect(run("e Qwen Classic Sailor")).toEqual({ do: "agent", id: "qwen-classic-sailor" });
    expect(run("e nobody")).toMatchObject({ do: "say", error: true, text: expect.stringContaining("E94") });
    expect(run("frobnicate")).toMatchObject({ do: "say", error: true, text: expect.stringContaining("E492") });
  });
  test("every command and alias is unique", () => {
    const names = commands.flatMap((c) => [c.name, ...(c.also ?? [])]);
    expect(new Set(names).size).toBe(names.length);
  });
});

describe("findAgent", () => {
  test("exact ids beat names, which beat prefixes", () => {
    expect(findAgent("claude", agents)?.id).toBe("claude");
    expect(findAgent("claude classic", agents)?.id).toBe("claude-classic");
    expect(findAgent("open", agents)?.id).toBe("opencode-classic");
    expect(findAgent("yukata", agents)?.id).toBe("qwen-classic-yukata");
    expect(findAgent("  ", agents)).toBeUndefined();
  });
});

describe("completion", () => {
  test("commands by prefix, with hints", () => {
    expect(complete("pa", agents).map((s) => s.text)).toContain("pastel");
    expect(complete(":da", agents)[0]).toEqual({ text: "dark", hint: "Dark theme" });
    expect(complete("col", agents).map((s) => s.text)).toEqual(["colors"]);
  });
  test(":e completes agents and keeps the :e", () => {
    const rows = complete("e gem", agents).map((s) => s.text);
    expect(rows).toEqual(["e gemini", "e gemini-classic"]);
  });
  test("agent names show up for bare words", () => {
    expect(complete("deeps", agents)).toContainEqual({ text: "e deepseek", hint: "DeepSeek" });
  });
  test("the menu stays short", () => {
    expect(complete("", agents).length).toBeLessThanOrEqual(7);
    expect(complete("e ", agents, 4).length).toBe(4);
  });
});

describe("hint labels", () => {
  const prefixFree = (labels: string[]) =>
    labels.every((a) => labels.every((b) => a === b || !b.startsWith(a)));
  test("one key each while they fit", () => {
    const labels = hintLabels(hintKeys.length);
    expect(labels.every((l) => l.length === 1)).toBe(true);
  });
  test.each([0, 1, 5, 14, 15, 40, 196, 300])("%i labels are unique and prefix free", (n) => {
    const labels = hintLabels(n);
    expect(labels.length).toBe(n);
    expect(new Set(labels).size).toBe(n);
    expect(prefixFree(labels)).toBe(true);
    expect(labels.every((l) => [...l].every((ch) => hintKeys.includes(ch)))).toBe(true);
  });
  test("short labels stay short", () => {
    const labels = hintLabels(20);
    expect(labels.filter((l) => l.length === 1).length).toBe(13);
    expect(Math.max(...labels.map((l) => l.length))).toBe(2);
  });
  test("typing narrows the set and picks a full label", () => {
    const labels = hintLabels(20);
    const two = labels.find((l) => l.length === 2)!;
    expect(filterHints(labels, two[0]).left.length).toBeGreaterThan(1);
    expect(filterHints(labels, two[0]).picked).toBeUndefined();
    expect(filterHints(labels, two).picked).toBe(two);
    expect(filterHints(labels, "zz").left).toEqual([]);
  });
});

describe("helpers", () => {
  test("cycle wraps both ways", () => {
    expect(cycle(3, 2, 1)).toBe(0);
    expect(cycle(3, 0, -1)).toBe(2);
    expect(cycle(3, -1, 1)).toBe(0);
    expect(cycle(3, -1, -1)).toBe(2);
    expect(cycle(0, 0, 1)).toBe(-1);
  });
  test("the ruler reads like Vim", () => {
    expect(scrollPos(0, 500, 500)).toBe("All");
    expect(scrollPos(0, 2000, 500)).toBe("Top");
    expect(scrollPos(1500, 2000, 500)).toBe("Bot");
    expect(scrollPos(750, 2000, 500)).toBe("50%");
  });
  test("pixel text has whole pixel runs and a known width", () => {
    const hi = pixelText("hi");
    expect(hi.width).toBe(7);
    expect(hi.height).toBe(5);
    expect(hi.d).toMatch(/^(M\d+ \d+h\d+v1h-\d+z)+$/);
    // Wide letters take five columns.
    expect(pixelText("m").width).toBe(5);
    expect(pixelText("").width).toBe(0);
    // Unknown characters fall back to a question mark.
    expect(pixelText("~").d).toBe(pixelText("?").d);
  });
});
