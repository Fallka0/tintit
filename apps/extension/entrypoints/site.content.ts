import { parseSiteMessage } from "@/lib/site-bridge";
import { activeThemeId, enabled } from "@/lib/settings";

/**
 * Runs only on the Tintit website. Tells the page that Tintit is installed
 * (and which theme is active) and lets the page switch to a built-in theme.
 */
export default defineContentScript({
  matches: ["https://tintit-web.planary.workers.dev/*"],
  runAt: "document_start",
  async main() {
    const root = document.documentElement;
    const publish = async () => {
      root.dataset.tintitInstalled = browser.runtime.getManifest().version;
      root.dataset.tintitTheme = (await enabled.getValue()) ? await activeThemeId.getValue() : "";
      window.postMessage({ type: "tintit:state", theme: root.dataset.tintitTheme }, location.origin);
    };

    window.addEventListener("message", async (event) => {
      if (event.source !== window || event.origin !== location.origin) return;
      const msg = parseSiteMessage(event.data);
      if (!msg) return;
      await enabled.setValue(true);
      await activeThemeId.setValue(msg.id);
    });

    activeThemeId.watch(publish);
    enabled.watch(publish);
    await publish();
  },
});
