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

/** The user's own FACEIT nickname (optional): marks "your" team and keeps your Elo record. */
export const myNickname = storage.defineItem<string>("local:myNickname", { fallback: "" });

/** The user's Elo, one entry per day ("YYYY-MM-DD" → Elo), recorded when their own stats load. Local only. */
export const eloLog = storage.defineItem<Record<string, number>>("local:eloLog", { fallback: {} });

/** Blur / photo visibility the user set on a theme they can't edit (built-in or from the gallery), by theme id. */
export const themeTweaks = storage.defineItem<Record<string, { blur?: number; dim?: number }>>("local:themeTweaks", {
  fallback: {},
});

/** Images the user uploaded for their own themes (data URLs), by theme id. Never sent anywhere. */
export const themeImages = storage.defineItem<Record<string, string>>("local:themeImages", { fallback: {} });

/** Theme ids the user starred; they're listed first in the popup. */
export const favoriteThemes = storage.defineItem<string[]>("local:favoriteThemes", { fallback: [] });

/** Stats modules the user switched off (ids from lib/stats-modules.ts). */
export const hiddenStats = storage.defineItem<string[]>("local:hiddenStats", { fallback: [] });
