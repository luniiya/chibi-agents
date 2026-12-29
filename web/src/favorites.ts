import { moveIds } from "./activities";

/** The office menu is a 3 by 3 grid. */
export const maxFavorites = 9;
/** Each sprite only shows the ones it can do. */
export const defaultFavorites = moveIds.slice(0, maxFavorites);

/** Reads the saved list. One that names a retired move is from an older version. */
export function parseFavorites(saved?: string | null): string[] {
  try {
    const list: unknown = JSON.parse(saved ?? "");
    if (Array.isArray(list) && list.every((id) => moveIds.includes(id)))
      return [...new Set(list)].slice(0, maxFavorites);
  } catch {
    // Nothing usable was saved.
  }
  return defaultFavorites;
}

/** Returns the same list when all nine slots are taken. */
export function toggleFavorite(list: string[], id: string) {
  if (list.includes(id)) return list.filter((f) => f !== id);
  return list.length < maxFavorites ? [...list, id] : list;
}
