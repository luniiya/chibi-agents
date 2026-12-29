import core from "./bubble.ts?raw";
import wrapper from "./Bubble.tsx?raw";
import { zipSync, strToU8, type Zippable } from "fflate";
import { composed, type Choice } from "./export";
export const bubbleSources = { "bubble.ts": core, "Bubble.tsx": wrapper };
export async function makeZip(
  items: Choice[],
  license: string,
  encode: (item: Choice, scale: number) => Promise<Uint8Array>,
) {
  const files: Zippable = { LICENSE: strToU8(license) };
  for (const [file, code] of Object.entries(bubbleSources))
    files[file] = strToU8(code);
  for (const source of items) {
    const item = composed(source);
    const root = item.sprite.id + "/";
    files[root + "sprite.json"] = strToU8(
      JSON.stringify(item.sprite, null, 2) + "\n",
    );
    if (item.bubble)
      files[root + "bubble.json"] = strToU8(JSON.stringify(item.bubble));
    if ("animation" in item) {
      const a = item.animation;
      files[root + "animation.json"] = strToU8(JSON.stringify(a));
      const rows = item.sprite.frames[a.frames[0]].map((_, y) =>
        a.frames.map((f) => item.sprite.frames[f][y]).join(""),
      );
      const size = {
        width: item.sprite.size.width * a.frames.length,
        height: item.sprite.size.height,
      };
      files[root + a.id + ".png"] = await encode(
        {
          ...item,
          pose: "strip",
          sprite: { ...item.sprite, size, frames: { strip: rows } },
        },
        1,
      );
    }
    if (item.accessory)
      files[root + "accessory.json"] = strToU8(
        JSON.stringify(item.accessory, null, 2) + "\n",
      );
    for (const scale of [1, 4, 8]) {
      files[root + scale + "x.png"] = await encode(item, scale);
    }
  }
  return zipSync(files);
}
