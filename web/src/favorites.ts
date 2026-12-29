import { moveIds } from "./activities";
import { officeIds } from "./office";

/** The office menu is a 3 by 3 grid. */
export const maxFavorites = 9;
/** The desks of the Mini-Office already offer the first four. The rest are for starring. */
const optional = ["eating", "assembling", "sipping", "beats", ...officeIds];
/** Each sprite only shows the ones it can do. */
export const defaultFavorites = moveIds.filter((id) => !optional.includes(id));

/** Reads the saved list. One that names a retired move is from an older version. */
export function parseFavorites(saved?: string | null): string[] {
  try {
    const list: unknown = JSON.parse(saved ?? "");
    if (Array.isArray(list) && list.every((id) => moveIds.includes(id)))
      return [...new Set(list)];
  } catch {
    // Nothing usable was saved.
  }
  return defaultFavorites;
}

/** Only moves available on this character occupy a slot. */
export function toggleFavorite(
  list: string[],
  id: string,
  available = moveIds,
) {
  if (list.includes(id)) return list.filter((f) => f !== id);
  return available.includes(id) &&
    list.filter((f) => available.includes(f)).length < maxFavorites
    ? [...list, id]
    : list;
}
