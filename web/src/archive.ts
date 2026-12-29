import core from "./bubble.ts?raw";
import wrapper from "./Bubble.tsx?raw";
import { zipSync, strToU8, type Zippable } from "fflate";
import { composed, type Choice } from "./export";
export const bubbleSources = { "bubble.ts": core, "Bubble.tsx": wrapper };
const guide = `# Chibi Agents

Folders are named by sprite, then by clip for a character pack.

- sprite.json contains the palette, frame rows and native size. Each character
  is one pixel and a dot is transparent. Accessories are already drawn in.
- animation.json lists frame names in sheet.png order. Read sequence one
  zero-based index per tickMs milliseconds. Each sheet cell has the sprite's
  native size. The clip-named PNG contains just the animation strip.
- Repeat when loop is true. Otherwise play once, then show sprite.frames[returnTo]
  (idle), also the last cell of sheet.png. Keep the same canvas and position.
- 1x.png, 4x.png and 8x.png are stills. Use nearest-neighbor scaling.
- bubble.ts draws a live canvas bubble. Bubble.tsx wraps it for React.
  Use bubble.json for the selected message when present.

See LICENSE and each sprite's license field. MIT applies except to Qwen Classic
artwork, including its outfits (CC-BY-NC-SA-4.0, noncommercial, share alike).
`;

export async function makeZip(
  items: Choice[],
  license: string,
  encode: (item: Choice, scale: number) => Promise<Uint8Array>,
) {
  const files: Zippable = {
    LICENSE: strToU8(license),
    "README.md": strToU8(guide),
  };
  for (const [file, code] of Object.entries(bubbleSources))
    files[file] = strToU8(code);
  const characterPack =
    items.length > 1 && items.every((i) => i.sprite.id === items[0].sprite.id);
  for (const source of items) {
    const item = composed(source);
    const root =
      item.sprite.id +
      "/" +
      (characterPack && "animation" in item ? item.animation.id + "/" : "");
    files[root + "sprite.json"] = strToU8(
      JSON.stringify(item.sprite, null, 2) + "\n",
    );
    if (item.bubble)
      files[root + "bubble.json"] = strToU8(JSON.stringify(item.bubble));
    if ("animation" in item) {
      const a = item.animation;
      files[root + "animation.json"] = strToU8(JSON.stringify(a));
      const strip = (names: string[]) => {
        const rows = item.sprite.frames[a.frames[0]].map((_, y) =>
          names.map((f) => item.sprite.frames[f][y]).join(""),
        );
        const size = {
          width: item.sprite.size.width * names.length,
          height: item.sprite.size.height,
        };
        return encode(
          {
            ...item,
            pose: "strip",
            sprite: { ...item.sprite, size, frames: { strip: rows } },
          },
          1,
        );
      };
      const png = await strip(a.frames);
      files[root + a.id + ".png"] = png;
      files[root + "sheet.png"] = a.returnTo
        ? await strip([...a.frames, a.returnTo])
        : png;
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
