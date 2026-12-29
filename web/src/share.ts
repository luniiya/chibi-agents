import { clipsFor } from "./activities";
import type { Sprite } from "../../scripts/schema";
import { accessoriesFor, itemsOf, combine } from "./accessories";
import type { Choice } from "./export";
import { animationsOf, allFrames, type Filter } from "./library";
import type { Motion, View } from "./usePlayer";

/*
 * Links hold only what differs from the default character:
 *   a  accessories, one letter each
 *   p  animation letter, or 0 and a letter for the office clips, then a motion letter or a held frame number
 *   c  changed colors, each a palette slot plus 24-bit RGB in base64url
 */
export type Look = Pick<Choice, "sprite" | "accessory" | "pose" | "flip">;
export type Route =
  | { page: "gallery"; pack: Filter }
  | {
      page: "studio";
      /** The untouched sprite. `look.sprite` has the shared colors. */
      original: Sprite;
      look: Look;
      view?: View;
      tab: Tab;
      play: boolean;
    };
export type Tab =
  "Agents" | "Variant" | "Animations" | "Accessories" | "Colors" | "Export";

const accessoryCodes: Record<string, string> = {
  sprout: "s",
  star_clip: "t",
  round_glasses: "g",
  kawaii_bow: "b",
  cat_ears: "e",
  mini_halo: "h",
  santa_hat: "x",
  witch_hat: "w",
  propeller_cap: "p",
  pants_belt: "j",
  antlers: "a",
  horns: "d",
  crown: "c",
  elf: "f",
  pumpkin: "k",
  party: "y",
  rainbow: "r",
  twintails: "m",
  helmet: "l",
};
// Animation and motion letters must not overlap.
const animCodes: Record<string, string> = {
  idle: "",
  happy: "h",
  shy: "y",
  wink: "K",
  sleepy: "z",
  surprised: "A",
  annoyed: "N",
  sad: "X",
  smug: "G",
  confused: "Q",
  working: "T",
  thinking: "H",
  compacting: "C",
  walking: "D",
  ultrathink: "V",
  sleeping: "S",
  celebrate: "P",
  wizard: "Z",
  butterfly: "F",
  eating: "E",
  assembling: "M",
  sipping: "c",
  beats: "B",
  idle_left: "L",
  idle_right: "R",
  idle_up: "U",
  work: "w",
  work_up: "W",
  walk: "k",
  walk_down: "d",
  walk_left: "l",
  walk_right: "r",
  walk_up: "u",
  sleep: "s",
  tail_wag: "t",
  all: "a",
  calm: "0t",
  humming: "0h",
  curious: "0c",
  worried: "0w",
  irritated: "0i",
  proud: "0p",
  puzzled: "0q",
  excited: "0e",
  gloomy: "0g",
  furious: "0f",
  hello: "0H",
  panicking: "0P",
  delegating: "0D",
  crashing: "0C",
  petted: "0l",
  reading: "0r",
  gaming: "0G",
  watering: "0W",
  phoning: "0o",
  stamping: "0s",
  slamming: "0S",
  fighting: "0F",
  fired: "0x",
  table_tennis: "0T",
  bathing: "0b",
  deploying: "0d",
  debugging: "0B",
  rubber_duck: "0R",
  approved: "0a",
};
// Held frames never start with 0, so it can open a second set of letters.
const animLetters = Object.values(animCodes)
  .filter((code) => code.length === 1)
  .join("");
const motionCodes: Record<Motion, string> = {
  native: "n",
  bounce: "b",
  bob: "o",
  flip: "f",
  wave: "v",
};
const viewCode = new RegExp(
  `^(?:([a-z_]+)\\.|(0[A-Za-z]|[${animLetters}]?))([nbofv]|[1-9]\\d?)?$`,
);
const packPaths: Record<Filter, string> = {
  classic: "classic",
  "pastel-chibi": "pastel",
  all: "all",
};
const tabPaths: Record<Tab, string> = {
  Agents: "agents",
  Variant: "",
  Animations: "animations",
  Accessories: "accessories",
  Colors: "colors",
  Export: "export",
};
const tabAliases = new Map<string, Tab>([
  ["variant", "Variant"],
  ["wear", "Accessories"],
  ["poses", "Animations"],
  ["emotions", "Animations"],
]);
export const tabPath = (tab: Tab) => tabPaths[tab];
const base64 =
  "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_";

const keyOf = <K extends string>(codes: Record<K, string>, code: string) =>
  (Object.keys(codes) as K[]).find((k) => codes[k] === code);

function toDigits(value: number, length: number) {
  let out = "";
  for (let i = length - 1; i >= 0; i--)
    out += base64[Math.floor(value / 64 ** i) % 64];
  return out;
}
const fromDigits = (text: string) =>
  [...text].reduce((n, ch) => n * 64 + base64.indexOf(ch), 0);
/** One character addresses 64 slots, which only a huge palette exceeds. */
const slotLength = (sprite: Sprite) =>
  Object.keys(sprite.palette).length > 64 ? 2 : 1;

export function encodeColors(original: Sprite, edited: Sprite) {
  if (original === edited) return "";
  return Object.entries(original.palette)
    .map(([key, color], slot) => {
      const next = edited.palette[key].toLowerCase();
      return next === color.toLowerCase()
        ? ""
        : toDigits(slot, slotLength(original)) +
            toDigits(parseInt(next.slice(1), 16), 4);
    })
    .join("");
}

/** Returns the original itself when the code changes nothing or is broken. */
export function decodeColors(original: Sprite, code: string): Sprite {
  const slots = slotLength(original);
  const size = slots + 4;
  if (!code || code.length % size || /[^\w-]/.test(code)) return original;
  const keys = Object.keys(original.palette);
  const palette = { ...original.palette };
  for (let i = 0; i < code.length; i += size) {
    const key = keys[fromDigits(code.slice(i, i + slots))];
    if (!key) return original;
    const rgb = fromDigits(code.slice(i + slots, i + size));
    palette[key] = "#" + rgb.toString(16).padStart(6, "0");
  }
  const sprite = { ...original, palette };
  return encodeColors(original, sprite) ? sprite : original;
}

export function encodeView({ anim, motion, hold }: View) {
  const suffix = hold ? String(hold) : motion ? motionCodes[motion] : "";
  // Holding the first idle frame looks just like the default character.
  if (anim === "idle" && hold === 1) return "";
  const code = animCodes[anim];
  // Contributed animations have no letter, so their name is spelled out.
  return code === undefined ? anim + "." + suffix : code + suffix;
}

export function decodeView(
  sprite: Sprite,
  code: string,
): { view: View; pose: string; flip?: boolean } | undefined {
  const [, name, letter = "", suffix = ""] = code.match(viewCode) ?? [];
  if (name === undefined && !letter && !suffix) return;
  const id = name ?? keyOf(animCodes, letter);
  const anim = [
    ...clipsFor(sprite),
    ...animationsOf(sprite),
    allFrames(sprite),
  ].find((a) => a.id === id);
  if (!anim) return;
  const hold = Number(suffix) || undefined;
  const pose = anim.frames[(hold ?? 1) - 1];
  if (!pose) return;
  const motion = hold ? undefined : keyOf(motionCodes, suffix);
  return { view: { anim: anim.id, motion, hold }, pose, flip: anim.flip };
}

/** Classic is the default pack, so it also answers to plain "/". */
export function galleryPath(pack: Filter) {
  return pack === "classic" ? "/" : "/" + packPaths[pack];
}

export function studioPath(
  original: Sprite,
  { sprite, accessory }: Pick<Look, "sprite" | "accessory">,
  view?: View,
  /** A tab path or "play". */
  page = "",
) {
  const params = [
    [
      "a",
      itemsOf(accessory)
        .map((a) => accessoryCodes[a.id])
        .join(""),
    ],
    ["p", view && encodeView(view)],
    ["c", encodeColors(original, sprite)],
  ]
    .filter(([, value]) => value)
    .map((pair) => pair.join("="));
  return (
    "/" +
    original.id +
    (page && "/" + page) +
    (params.length ? "?" + params.join("&") : "")
  );
}

/** Unknown paths lead to the gallery and broken parameters are ignored. */
export function parseRoute(
  { pathname, search }: { pathname: string; search: string },
  sprites: Sprite[],
): Route {
  const params = new URLSearchParams(search);
  const read = (key: string) => params.get(key) ?? "";
  const [id, sub, ...rest] = pathname.split("/").filter(Boolean);
  const original = sprites.find((s) => s.id === id);
  const tab = tabAliases.get(sub) ?? keyOf(tabPaths, sub ?? "");
  const play = sub === "play";
  if (!original || rest.length || !(tab || play))
    return {
      page: "gallery",
      pack: (!sub && keyOf(packPaths, id ?? read("pack"))) || "classic",
    };
  const worn = read("a");
  const shared = decodeView(original, read("p"));
  return {
    page: "studio",
    original,
    look: {
      sprite: decodeColors(original, read("c")),
      accessory: combine(
        original,
        [...new Set(worn)].flatMap((code) =>
          accessoriesFor(original).filter((a) => accessoryCodes[a.id] === code),
        ),
      ),
      pose: shared?.pose ?? "idle",
      flip: shared?.flip,
    },
    view: shared?.view,
    tab: tab ?? "Variant",
    play,
  };
}
