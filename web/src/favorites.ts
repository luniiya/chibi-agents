import { groups } from "./activities";

/** The office menu is a 3 by 3 grid. */
export const maxFavorites = 9;
export const defaultFavorites = [
  "ultrathink",
  "wizard",
  "compacting",
  "typing",
  "debugging",
  "coffee",
  "building",
  "juggling",
  "reading",
];

/** Reads the saved list, dropping emotions and anything unknown, repeated or over nine. */
export function parseFavorites(saved?: string | null): string[] {
  try {
    const list: unknown = JSON.parse(saved ?? "");
    if (Array.isArray(list))
      return [...new Set(list)]
        .filter((id) => groups.Activities.includes(id))
        .slice(0, maxFavorites);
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
