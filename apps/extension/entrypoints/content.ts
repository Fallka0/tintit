import { PRESETS, themeToVars, type Theme } from "@tintit/themes";
import { FACEIT_RULES } from "@/lib/faceit-adapter";
import { activeThemeId, enabled, importedThemes } from "@/lib/settings";

const STYLE_ID = "tintit-theme";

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
    return;
  }

  const style = existing ?? document.createElement("style");
  style.id = STYLE_ID;
  style.textContent = `${themeToVars(theme)}\n${FACEIT_RULES}`;
  // At document_start <head> may not exist yet; documentElement always does.
  if (!style.isConnected) (document.head ?? document.documentElement).append(style);
}
