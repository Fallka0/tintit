import type { InsightRequest, MatchInsight, Page, PlayerInsight } from "@/lib/insights-types";
import { pageFromPath } from "@/lib/insights-types";
import { showStats } from "@/lib/settings";
import { mountPanel, renderMatch, renderProfile } from "@/lib/stats-panel";

/** Player stats on FACEIT match rooms and profiles. FACEIT is a single-page app, so we follow the URL. */
export default defineContentScript({
  matches: ["*://www.faceit.com/*"],
  runAt: "document_idle",
  async main() {
    let panel: ReturnType<typeof mountPanel> | null = null;
    let current = "";
    let hiddenFor = "";
    let enabled = await showStats.getValue();
    showStats.watch((v) => {
      enabled = v;
      current = "";
      check();
    });

    const keyOf = (p: Page) => (p ? (p.kind === "match" ? `m:${p.id}` : `p:${p.nickname.toLowerCase()}`) : "");

    async function load(page: NonNullable<Page>, key: string) {
      panel ??= mountPanel(() => {
        hiddenFor = current;
        panel?.remove();
        panel = null;
      });
      const req: InsightRequest =
        page.kind === "match" ? { type: "tintit:insights", kind: "match", id: page.id } : { type: "tintit:insights", kind: "profile", nickname: page.nickname };
      panel.loading(page.kind === "match" ? "Match stats" : page.nickname, "loading…");
      const data = (await browser.runtime.sendMessage(req).catch(() => ({ error: "offline" }))) as (MatchInsight | PlayerInsight) & { error?: string };
      if (key !== current || !panel) return; // navigated away meanwhile
      if (!data || data.error) {
        panel.error(page.kind === "match" ? "Match stats" : page.nickname, data?.error?.startsWith("player 404") ? "No FACEIT player with that name." : "Stats didn't load. FACEIT may be busy; try again in a minute.");
        return;
      }
      if (page.kind === "match") {
        const m = data as MatchInsight;
        panel.show("Match stats", m.maps[0] ? m.maps[0] : "map not picked yet", renderMatch(m));
      } else {
        const p = data as PlayerInsight;
        panel.show(p.nickname ?? page.nickname, `last ${p.form?.played ?? 0} matches`, renderProfile(p));
      }
    }

    function check() {
      const page = enabled ? pageFromPath(location.pathname) : null;
      const key = keyOf(page);
      if (key === current) return;
      current = key;
      if (!page || key === hiddenFor) {
        panel?.remove();
        panel = null;
        return;
      }
      void load(page, key);
    }

    check();
    // Cheap and robust for a single-page app: look at the URL twice a second.
    setInterval(check, 500);
  },
});
