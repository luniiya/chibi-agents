import type { SpriteId, AccessoryId } from "./types/ids.js";
export type { SpriteId, AccessoryId };
import type { Sprite, Accessory } from "../scripts/schema";
import {
  accessories,
  accessoriesFor,
  collisions,
  combine,
  equip as draw,
  headAnchor,
} from "../web/src/accessories";
import { renderClip as render } from "../web/src/activities";
import type { Animation } from "../web/src/library";
import data from "./sprites";

export type { Sprite, Accessory };
export type { Animation } from "../web/src/library";
export type CatalogSprite = Sprite & { id: SpriteId };
export type CatalogAccessory = Accessory & { id: AccessoryId };
export type Wearable = Accessory | AccessoryId;
export type Selection = Wearable | readonly Wearable[];
export type Frozen<T> = T extends object
  ? { readonly [K in keyof T]: Frozen<T[K]> }
  : T;
export interface CollisionResult {
  ok: boolean;
  conflicts: [AccessoryId, AccessoryId][];
}

export {
  clipsFor,
  emotionsFor,
  activitiesFor,
  tickMs,
} from "../web/src/activities";
export {
  drawBubble,
  bubbleLayout as measureBubble,
  type BubbleMessage,
} from "../web/src/bubble.ts";

const sprites = data as CatalogSprite[];
export const mitOnly = (sprite: Sprite) => sprite.license === "MIT";

export function listSprites(
  options: { mitOnly?: boolean } = {},
): CatalogSprite[] {
  return structuredClone(options.mitOnly ? sprites.filter(mitOnly) : sprites);
}

export function listAccessories(sprite?: Sprite): CatalogAccessory[] {
  return structuredClone(
    sprite ? accessoriesFor(sprite) : accessories,
  ) as CatalogAccessory[];
}

function lookup<T extends { id: string }>(items: T[], id: string): T {
  const item = items.find((item) => item.id === id);
  if (!item) throw new RangeError("Unknown chibi-agents id: " + id);
  return item;
}

function freeze<T>(value: T): Frozen<T> {
  if (value && typeof value === "object" && !Object.isFrozen(value)) {
    for (const child of Object.values(value)) freeze(child);
    Object.freeze(value);
  }
  return value as Frozen<T>;
}
export const readSprite = (id: SpriteId) => freeze(lookup(sprites, id));
export const readAccessory = (id: AccessoryId) =>
  freeze(lookup(accessories as CatalogAccessory[], id));
export const getSprite = (id: SpriteId) => structuredClone(lookup(sprites, id));
export const getAccessory = (id: AccessoryId) =>
  structuredClone(lookup(accessories as CatalogAccessory[], id));
export function getHeadAnchor(id: SpriteId) {
  lookup(sprites, id);
  return headAnchor(id);
}
function resolve(item: Wearable) {
  return typeof item === "string" ? lookup(accessories, item) : item;
}
export function canCombine(
  sprite: Sprite,
  ids: readonly AccessoryId[],
): CollisionResult {
  return collisions(sprite, ids.map(resolve)) as CollisionResult;
}
export const checkWearableCollision = canCombine;
function outfit(sprite: Sprite, input?: Selection) {
  if (!input) return;
  if (typeof input === "string" || "id" in input) return resolve(input);
  return combine(sprite, input.map(resolve));
}
export function equip(sprite: Sprite, input?: Selection) {
  return draw(sprite, outfit(sprite, input));
}
export function renderClip(
  sprite: Sprite,
  anim: Animation,
  input?: Selection,
  liveBubble = false,
) {
  return render(sprite, anim, outfit(sprite, input), liveBubble);
}

export function recolor(sprite: Sprite, colors: Sprite["palette"]): Sprite {
  return { ...sprite, palette: { ...sprite.palette, ...colors } };
}
