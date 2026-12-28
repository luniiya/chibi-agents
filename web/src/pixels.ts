import type { Sprite } from "../../scripts/schema";
export function pixels(s: Sprite, pose: string, scale: number, flip = false) {
  const width = s.size.width * scale,
    height = s.size.height * scale;
  const data = new Uint8ClampedArray(width * height * 4);
  const colors = new Map(
    Object.entries(s.palette).map(([k, v]) => [k, parseInt(v.slice(1), 16)]),
  );
  for (let y = 0; y < height; y++)
    for (let x = 0; x < width; x++) {
      const column = Math.floor(x / scale);
      const c = colors.get(
        s.frames[pose][Math.floor(y / scale)][
          flip ? s.size.width - 1 - column : column
        ],
      );
      if (c !== undefined)
        data.set([c >> 16, (c >> 8) & 255, c & 255, 255], 4 * (y * width + x));
    }
  return { width, height, data };
}
