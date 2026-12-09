import { storage } from "#imports";
import type { Theme } from "@tintit/themes";

/** Whether theming is active at all. */
export const enabled = storage.defineItem<boolean>("local:enabled", { fallback: true });

/** Id of the selected theme (a preset id or an imported theme id). */
export const activeThemeId = storage.defineItem<string>("local:activeThemeId", {
  fallback: "midnight",
});

/** Themes the user imported from the gallery or a file (already validated). */
export const importedThemes = storage.defineItem<Theme[]>("local:importedThemes", {
  fallback: [],
});

/** Whether the anonymous daily count may be sent (see lib/usage.ts). */
export const shareUsage = storage.defineItem<boolean>("local:shareUsage", { fallback: true });

/** UTC day (YYYY-MM-DD) of the last "active" count, so it is sent at most once a day. */
export const lastActiveDay = storage.defineItem<string>("local:lastActiveDay", { fallback: "" });

/** Whether the player-stats panel shows on match rooms and profiles. */
export const showStats = storage.defineItem<boolean>("local:showStats", { fallback: true });
