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
export function listSprites(options?: { mitOnly?: boolean }): Sprite[];
/** Throws RangeError for an unknown id. */
export function getSprite(id: string): Sprite;
/** Pass a sprite to show only compatible accessories. */
export function listAccessories(sprite?: Sprite): Accessory[];
/** Throws RangeError for an unknown id. */
export function getAccessory(id: string): Accessory;
export function equip(sprite: Sprite, accessory?: Accessory): Sprite;
export function recolor(sprite: Sprite, colors: Sprite["palette"]): Sprite;
export function clipsFor(sprite: Sprite): Animation[];
export function emotionsFor(sprite: Sprite): Animation[];
export function activitiesFor(sprite: Sprite): Animation[];
export function renderClip(
  sprite: Sprite,
  anim: Animation,
  accessory?: Accessory,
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
