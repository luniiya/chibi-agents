import type { Sprite, Accessory } from "../scripts/schema";
import { accessories, accessoriesFor } from "../web/src/accessories";
import data from "./sprites";

export type { Sprite, Accessory };
export type { Animation } from "../web/src/library";
export { equip } from "../web/src/accessories";
export {
  clipsFor,
  emotionsFor,
  activitiesFor,
  renderClip,
  tickMs,
} from "../web/src/activities";
export {
  drawBubble,
  bubbleLayout as measureBubble,
  type BubbleMessage,
} from "../web/src/bubble.ts";

const sprites = data as Sprite[];
export const mitOnly = (sprite: Sprite) => sprite.license === "MIT";

export function listSprites(options: { mitOnly?: boolean } = {}): Sprite[] {
  return structuredClone(options.mitOnly ? sprites.filter(mitOnly) : sprites);
}

export function listAccessories(sprite?: Sprite): Accessory[] {
  return structuredClone(sprite ? accessoriesFor(sprite) : accessories);
}

function lookup<T extends { id: string }>(items: T[], id: string): T {
  const item = items.find((item) => item.id === id);
  if (!item) throw new RangeError("Unknown chibi-agents id: " + id);
  return structuredClone(item);
}

export const getSprite = (id: string) => lookup(sprites, id);
export const getAccessory = (id: string) => lookup(accessories, id);

export function recolor(sprite: Sprite, colors: Sprite["palette"]): Sprite {
  return { ...sprite, palette: { ...sprite.palette, ...colors } };
}
