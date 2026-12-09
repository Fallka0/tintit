import { PRESETS, themeToVars, type Theme } from "@tintit/themes";
import { faceitCss, watchLiteralColors } from "@/lib/faceit-adapter";
import { activeThemeId, enabled, importedThemes } from "@/lib/settings";

const STYLE_ID = "tintit-theme";
const asset = (path: string) => browser.runtime.getURL(`/${path}` as "/");

export default defineContentScript({
  matches: ["*://*.faceit.com/*"],
  runAt: "document_start",
  async main() {
    await apply();
    enabled.watch(apply);
    activeThemeId.watch(apply);
    importedThemes.watch(apply);
  },
});

let stopWatching: (() => void) | null = null;

async function apply() {
  const [isEnabled, id, imported] = await Promise.all([
    enabled.getValue(),
    activeThemeId.getValue(),
    importedThemes.getValue(),
  ]);
  const theme: Theme | undefined = [...PRESETS, ...imported].find((t) => t.id === id);
  const existing = document.getElementById(STYLE_ID);

  if (!isEnabled || !theme) {
    existing?.remove();
    // Rewritten rules point at FACEIT's own tokens again, so nothing to undo.
    stopWatching?.();
    stopWatching = null;
    return;
  }

  const style = existing ?? document.createElement("style");
  style.id = STYLE_ID;
  style.textContent = `${themeToVars(theme)}\n${faceitCss(theme, asset)}`;
  // At document_start <head> may not exist yet; documentElement always does.
  if (!style.isConnected) (document.head ?? document.documentElement).append(style);

  stopWatching ??= watchLiteralColors();
}
