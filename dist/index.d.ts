import type { SpriteId, AccessoryId } from "./ids.js";
export type { SpriteId, AccessoryId };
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
export interface Sprite {
  id: string;
  name: string;
  family: string;
  category: "classic" | "pastel-chibi";
  size: { width: number; height: number };
  author: string;
  license: "MIT" | "CC-BY-NC-SA-4.0";
  tags: string[];
  palette: Record<string, string>;
  frames: Record<string, string[]>;
}

export interface Accessory {
  id: string;
  name: string;
  palette: Sprite["palette"];
  brightPalette?: Sprite["palette"];
  exclude?: string[];
  layers: {
    category?: Sprite["category"];
    at:
      | "top"
      | "tuft"
      | "pin"
      | "ear_left"
      | "ear_right"
      | "eye_left"
      | "eye_right"
      | "bridge";
    dx: number;
    dy: number;
    rows: string[];
    alt?: string[];
    cycle?: string[][];
    views?: ("front" | "side" | "back")[];
    icon?: boolean;
  }[];
  waist?: {
    belt: string;
    buckle: string;
    buckleShade: string;
    pants: [string, string, string];
    darkPants: [string, string, string];
    icon: string[];
  };
}

export interface Animation {
  id: string;
  label: string;
  frames: string[];
  /** Index into frames for each tick. */
  sequence: number[];
  loop: boolean;
  flip?: boolean;
}

export function mitOnly(sprite: Sprite): boolean;
export function listSprites(options?: { mitOnly?: boolean }): CatalogSprite[];
/** Throws RangeError for an unknown id. */
export function getSprite(id: SpriteId): CatalogSprite;
/** Pass a sprite to show only compatible accessories. */
export function listAccessories(sprite?: Sprite): CatalogAccessory[];
/** Throws RangeError for an unknown id. */
export function getAccessory(id: AccessoryId): CatalogAccessory;
export function equip(sprite: Sprite, accessory?: Selection): Sprite;
export function recolor(sprite: Sprite, colors: Sprite["palette"]): Sprite;
export function clipsFor(sprite: Sprite): Animation[];
export function emotionsFor(sprite: Sprite): Animation[];
export function activitiesFor(sprite: Sprite): Animation[];
export function renderClip(
  sprite: Sprite,
  anim: Animation,
  accessory?: Selection,
  liveBubble?: boolean,
): Sprite;
export const tickMs: 150;

export type BubbleMessage = { kind: "speech" | "thought"; text: string };
/** Body size in pixels, excluding the speech (3px) or thought (6px) tail. */
export function measureBubble(
  text: string,
  maxWidth?: number,
): { width: number; height: number; lines: string[] };
export function drawBubble(
  context: CanvasRenderingContext2D,
  message: BubbleMessage,
  x: number,
  y: number,
  dark?: boolean,
  maxWidth?: number,
): void;

export interface Head {
  top: [number, number];
  tuft?: [number, number];
  ears: [[number, number], [number, number]];
  pin: [number, number];
  eyes?: [[number, number], [number, number]];
  blush?: boolean;
}
export function getHeadAnchor(id: SpriteId): {
  front: Head;
  side?: Head;
  brightRims?: boolean;
  eyeInk?: string;
};
export function canCombine(
  sprite: Sprite,
  ids: readonly AccessoryId[],
): CollisionResult;
export const checkWearableCollision: typeof canCombine;
export function readSprite(id: SpriteId): Frozen<CatalogSprite>;
export function readAccessory(id: AccessoryId): Frozen<CatalogAccessory>;
