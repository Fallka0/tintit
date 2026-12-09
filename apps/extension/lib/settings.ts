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
