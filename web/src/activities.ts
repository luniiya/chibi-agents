import type { Sprite } from "../../scripts/schema";
import type { Animation } from "./library";
import { inkFor } from "./accessories";

export const tickMs = 150;
export const groups = {
  Working: [
    "typing",
    "thinking",
    "ultrathink",
    "debugging",
    "wizard",
    "compacting",
    "building",
    "juggling",
    "conducting",
    "carrying",
  ],
  Moods: [
    "idle",
    "happy",
    "reading",
    "coffee",
    "yawn",
    "sleeping",
    "alert",
    "error",
    "annoyed",
    "celebrate",
  ],
};
export const activities: Animation[] = Object.values(groups)
  .flat()
  .map((id) => {
    const frames =
      id === "idle"
        ? ["idle", "idle2"]
        : Array.from({ length: 8 }, (_, i) => id + (i + 1));
    return {
      id,
      label:
        id === "coffee" ? "Coffee Break" : id[0].toUpperCase() + id.slice(1),
      frames,
      sequence:
        id === "idle" ? [...Array(17).fill(0), 1] : frames.map((_, i) => i),
    };
  });

const colors: Record<string, string> = {
  k: "#393053",
  w: "#fff9ed",
  y: "#ffcf43",
  o: "#d67936",
  r: "#f34b62",
  p: "#ff98ba",
  v: "#7952dc",
  l: "#c1a2ff",
  b: "#427cea",
  c: "#5eeafb",
  g: "#46d89d",
  t: "#338687",
  s: "#9998bb",
  d: "#635987",
  a: "#ffbc79",
};
const star = "..o../.oyo./oywyo/.oyo./..o..";
const glove = ".kk./kwwk/kask/.kk.";
const puff = ".ss./swws/swss/.ss.";
const note = "..kkk/..k.k/..k../kkk../kkk..";

// Each prop cell covers one classic pixel or a 2 by 2 block on pastel art.
// Anchor the dressed sprite by its feet so expanded hats move with the body.
export function renderClip(worn: Sprite, anim: Animation): Sprite {
  if (anim.id === "idle")
    return {
      ...worn,
      frames: { idle: worn.frames.idle, idle2: worn.frames.idle2 },
    };
  const unit = worn.size.width < 32 ? 1 : 2;
  const width = 36 * unit,
    height = 32 * unit;
  const palette = { ...worn.palette },
    ink = inkFor(palette);
  const keys = Object.fromEntries(
    Object.entries(colors).map(([k, v]) => [k, ink(v)]),
  );
  const frames: Sprite["frames"] = {};
  anim.frames.forEach((name, i) => {
    const grid = Array.from({ length: height }, () =>
      Array<string>(width).fill("."),
    );
    function stamp(x: number, y: number, pattern: string) {
      pattern.split("/").forEach((row, dy) =>
        [...row].forEach((key, dx) => {
          if (key === ".") return;
          for (let a = 0; a < unit; a++)
            for (let b = 0; b < unit; b++) {
              const px = (Math.round(x) + dx) * unit + a,
                py = (Math.round(y) + dy) * unit + b;
              if (grid[py] && px >= 0 && px < width) grid[py][px] = keys[key];
            }
        }),
      );
    }
    function line(x: number, y: number, X: number, Y: number, key: string) {
      const n = Math.max(Math.abs(X - x), Math.abs(Y - y), 1);
      for (let j = 0; j <= n; j++)
        stamp(x + ((X - x) * j) / n, y + ((Y - y) * j) / n, key);
    }
    function sparkle(x: number, y: number, j = i) {
      stamp(x - 1, y - 1, j % 4 < 2 ? ".y./ywy/.y." : ".../.o./...");
    }
    const phase = (i * Math.PI) / 4,
      swing = Math.round(Math.sin(phase) * 2),
      beat = i % 2;
    const hop = [0, 1, 3, 4, 4, 3, 1, 0][i];
    const id = anim.id;
    let lift = 0,
      shift = 0;
    switch (id) {
      case "happy":
      case "celebrate":
        lift = hop;
        break;
      case "alert":
        lift = [0, 4, 5, 3, 1, 0, 0, 0][i];
        break;
      case "wizard":
        lift = Math.min(
          Math.floor(hop / 2),
          Math.max(-4, 19 - Math.ceil(worn.size.height / unit)),
        );
        break;
      case "ultrathink":
      case "yawn":
        lift = Math.floor(hop / 2);
        break;
      case "typing":
        lift = i % 4 === 2 ? 1 : 0;
        break;
      case "thinking":
      case "reading":
      case "coffee":
        lift = i >= 2 && i <= 4 ? 1 : 0;
        break;
      case "carrying":
        lift = beat;
        shift = Math.sign(swing);
        break;
      case "annoyed":
        shift = i < 4 ? beat : 0;
        break;
      case "debugging":
      case "compacting":
      case "conducting":
      case "juggling":
        shift = Math.sign(swing);
        break;
      case "building":
        lift = i === 4 ? 1 : 0;
        break;
      case "sleeping":
        lift = i < 4 ? 0 : -1;
        break;
    }
    const feet = Math.max(28 - lift, Math.ceil(worn.size.height / unit));
    const closed =
      ["sleeping", "annoyed"].includes(id) || (id === "yawn" && hop > 1);
    const body = worn.frames[closed ? "idle2" : "idle"];
    const top =
      feet -
      body.length / unit +
      body.findIndex((row) => /[^.]/.test(row)) / unit;
    if (id === "ultrathink") {
      for (let j = 0; j < 64; j++) {
        const angle = (j * Math.PI) / 32,
          x = 17.5 + 13 * Math.cos(angle),
          y = 17 + 11 * Math.sin(angle);
        stamp(x - 1, y - 1, ".l./lvl/.l.");
      }
    }
    body.forEach((row, y) =>
      [...row].forEach((k, x) => {
        if (k !== ".")
          grid[feet * unit - body.length + y][
            (width - worn.size.width) / 2 + shift * unit + x
          ] = k;
      }),
    );
    switch (id) {
      case "typing":
        stamp(
          10,
          25,
          ".kkkkkkkkkkkkkk./kswswswswswswswk/kwrwswswswswcwsk/ksddwwwwwwwddssk/.kkkkkkkkkkkkkk.",
        );
        stamp(12, 21 + beat, glove);
        stamp(20, 22 - beat, glove);
        stamp(5, 18 - i, "..t/.t./t../.t./..t");
        stamp(27, 18 - ((i + 4) % 8), "v../.v./..v/.v./v..");
        break;
      case "thinking":
        stamp(
          20,
          2 + (swing > 0 ? 1 : 0),
          ".kkkkkkkkk./kwwwwwwwwwk/kwwwwwwwwwk/kwwwwwwwwwk/.kkkkkkkkk./..kk.......",
        );
        stamp(19, 9, "kk/k.");
        for (let j = 0; j <= Math.floor(i / 2) && j < 3; j++)
          stamp(23 + 2 * j, 5 + (swing > 0 ? 1 : 0), "d");
        break;
      case "ultrathink":
        for (let j = 0; j < 5; j++) {
          const a = phase + (j * Math.PI * 2) / 5;
          stamp(
            16 + 13 * Math.cos(a),
            15 + 11 * Math.sin(a),
            "..b../.bcb./bcwcb/.bcb./..b..",
          );
        }
        sparkle(8, 7, i + 2);
        sparkle(28, 26);
        break;
      case "debugging": {
        const x = 24 + swing;
        stamp(
          24 - swing,
          27,
          "k...k/.kkk./krkrk/.kkk./k...k".replaceAll("r", i < 4 ? "r" : "g"),
        );
        line(x + 6, 21, x + 1, 25, "k");
        line(x + 7, 21, x + 2, 25, "o");
        stamp(
          x + 2,
          16,
          "..kkk../.kwcck./kwcccck/kccccck/kcccctk/.kcttk./..kkk..",
        );
        stamp(x, 23, glove);
        break;
      }
      case "wizard": {
        const y = Math.max(0, Math.floor(top) - 9);
        stamp(
          11,
          y,
          "......kkkk..../.....kvllk..../.....klvk...../....klvvk...../...klvyvvk..../...kvyyyvk..../..kvvvyvvvk.../..kooyyyyok.../kkvvvvvvvvvkk./.kkkkkkkkkkk..",
        );
        line(24, 24, 29 + swing, 15, "k");
        stamp(23, 22, glove);
        stamp(27 + swing, 12, star);
        sparkle(33, 8);
        sparkle(28, 5, i + 2);
        sparkle(32, 19, i + 1);
        break;
      }
      case "compacting": {
        const x = 26 + swing * 2;
        line(25, 16, x, 26, "k");
        line(26, 16, x + 1, 26, "o");
        stamp(24, 20, glove);
        stamp(x - 2, 24, "..kk../.kyyk./.krrk./kyaayk/kyoyok/oooooo");
        stamp(x - 7, 26 - beat, puff);
        stamp(x - 10, 28 - (i % 4), "ss/ss");
        break;
      }
      case "building": {
        for (let j = 0; j <= Math.floor(i / 3); j++)
          stamp(
            27,
            26 - 4 * j,
            "kkkkkk/k" + "ayc"[j] + "wwwk/k" + "orb"[j].repeat(4) + "k/kkkkkk",
          );
        const strike = i % 3 === 2;
        line(
          23,
          22,
          strike ? 29 : 26,
          strike ? 22 - 4 * Math.floor(i / 3) : 12,
          "o",
        );
        stamp(21, 21, glove);
        stamp(
          strike ? 27 : 23,
          strike ? 21 - 4 * Math.floor(i / 3) : 10,
          strike ? "kkkk/kwsk/kssk/kkkk" : "kkkkkkk/kwssssk/ksddssk/kkk.kkk",
        );
        if (strike) sparkle(33, 21 - 4 * Math.floor(i / 3));
        break;
      }
      case "juggling":
        for (let j = 0; j < 3; j++) {
          // Offset the three throws so each reaches the apex in turn.
          const t = (i / 8 + j / 3) % 1;
          stamp(
            4 + 24 * t,
            2 + 52 * (t - 0.5) ** 2,
            ".xxx./xwwxx/xwxxz/xxxzz/.zzz."
              .replaceAll("x", "cpy"[j])
              .replaceAll("z", "bro"[j]),
          );
        }
        stamp(6, 19 + swing, glove);
        stamp(26, 19 - swing, glove);
        break;
      case "conducting":
        line(24, 22, 30 + swing, 14 + swing, "k");
        stamp(23, 20, glove);
        stamp(6, 20 + swing, glove);
        stamp(26, 8 - i, note.replaceAll("k", "v"));
        stamp(5, 13 - ((i + 3) % 8), note.replaceAll("k", "b"));
        break;
      case "carrying":
        stamp(
          12 + shift,
          feet - 6,
          "kkkkkkkkkkkk/kyaaaawaaayk/koooowwooook/kaaaawwaaaak/kaaaaaaawwak/kooooooooook/kkkkkkkkkkkk",
        );
        stamp(10 + shift, feet - 4, glove);
        stamp(22 + shift, feet - 4, glove);
        break;
      case "happy":
        stamp(4, 12 - swing, star);
        stamp(27, 8 + swing, star);
        sparkle(9, 5);
        sparkle(29, 21, i + 2);
        break;
      case "reading":
        stamp(
          11,
          22,
          "kkkkkk..kkkkkk/kwawwwkkwwaawk/kwsswwkkwssswk/kwwwwwkkwwwwwk/kvvvvvkkvvvvvk/.kkkkkkkkkkkk.",
        );
        line(18, 25, 22 - i, 21, "s");
        line(17, 25, 21 - i, 21, "w");
        break;
      case "coffee":
        stamp(
          21,
          22,
          "kkkkkkk../koooookkk/kwwwwsk.k/kwwwwskkk/.ksssk.../kkkkkkkk.",
        );
        for (let j = 0; j < 2; j++)
          stamp(22 + j * 3, 19 - ((i + j * 3) % 6), ".s/s./.s");
        break;
      case "yawn":
        stamp(6, 21 - hop * 2, glove);
        stamp(26, 21 - hop * 2, glove);
        stamp(26, 9 - hop, ".ddd./dwwwd/dwswd/dwwwd/.ddd.");
        stamp(25, 15 - hop, "d");
        break;
      case "sleeping":
        for (let j = 0; j < 3; j++)
          stamp(
            24 + j * 4,
            11 - j * 4 - Math.floor(i / 3),
            j === 1 ? "vv/.v/v./vv" : "bbb/..b/.b./b../bbb",
          );
        break;
      case "alert":
        stamp(
          26,
          7 - lift,
          ".kkkkk./krrrrrk/krrwrrk/krrwrrk/krrwrrk/krrrrrk/krrwrrk/.kkkkk.",
        );
        break;
      case "error":
        for (let j = 0; j < 3; j++) {
          const a = phase + (j * 2 * Math.PI) / 3;
          stamp(16 + 11 * Math.cos(a), 4 + 2 * Math.sin(a), star);
        }
        stamp(6, 14 + Math.floor(i / 2), "..b../.bcb./bwccb/bcccb/.bbb.");
        stamp(27, 14 + beat, "rr..rr/rrrrrr/.rrrr./.rrrr./rrrrrr/rr..rr");
        break;
      case "annoyed": {
        const [left, right, y] =
          worn.id === "qwen-classic"
            ? [14, 21, 14]
            : worn.id === "deepseek"
              ? [13, 18, 17]
              : worn.id === "opencode-classic"
                ? [15, 20, 15]
                : [15, 20, 17];
        const brow =
          worn.id === "codex-classic"
            ? "c"
            : worn.id === "grok-classic"
              ? "w"
              : "k";
        stamp(left - 1 + shift, y - 1, brow + brow + "./.." + brow);
        stamp(right - 1 + shift, y - 1, "." + brow + brow + "/" + brow + "..");
        stamp(
          24 + beat,
          7,
          "..r.r../..r.r../rrr.rrr/......./rrr.rrr/..r.r../..r.r..",
        );
        break;
      }
      case "celebrate":
        for (let j = 0; j < 22; j++) {
          const a = j * 2.4,
            r = 5 + i * 1.35;
          stamp(
            17 + Math.sin(a) * r,
            15 + Math.cos(a) * r * 0.8 + i * i * 0.08,
            "rbgyv"[j % 5].repeat(1 + ((j + i) % 2)),
          );
        }
        stamp(6, 19 - hop, glove);
        stamp(26, 19 - hop, glove);
        break;
    }
    frames[name] = grid.map((row) => row.join(""));
  });
  return { ...worn, size: { width, height }, palette, frames };
}
