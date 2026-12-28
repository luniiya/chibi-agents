import { zipSync, strToU8, type Zippable } from "fflate";
import { composed, type Choice } from "./export";
export async function makeZip(
  items: Choice[],
  license: string,
  encode: (item: Choice, scale: number) => Promise<Uint8Array>,
) {
  const files: Zippable = { LICENSE: strToU8(license) };
  for (const item of items.map(composed)) {
    const root = item.sprite.id + "/";
    files[root + "sprite.json"] = strToU8(
      JSON.stringify(item.sprite, null, 2) + "\n",
    );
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
