import type { InsightRequest, MatchInsight, Page, ProfileInsight } from "@/lib/insights-types";
import { pageFromPath, signedInNickname } from "@/lib/insights-types";
import { hiddenStats, myNickname, showStats } from "@/lib/settings";
import { CSS, MARK } from "@/lib/stats-inline";
import { placeMatch, placeProfile, placeStatus, type Prefs } from "@/lib/stats-place";

/**
 * Player stats inside FACEIT's match rooms and profiles. FACEIT is a
 * single-page app that re-renders often, so we follow the URL and put our
 * pieces back whenever FACEIT's DOM changes. If FACEIT's layout changes and
 * we can't find our anchors, nothing is shown rather than something broken.
 */

// Before the veto FACEIT's data can be incomplete or slow, so a failed load is
// retried, and a live match is reloaded now and then (map pick, late players).
const LIVE_REFRESH = 20_000;
const RETRY = [3_000, 6_000, 12_000, 20_000, 30_000];

export default defineContentScript({
  matches: ["*://www.faceit.com/*"],
  runAt: "document_idle",
  async main() {
    let enabled = await showStats.getValue();
    let me = await myNickname.getValue();
    let hidden: Set<string> = new Set(await hiddenStats.getValue());
    const prefs = (): Prefs => ({
      hidden,
      save: (next) => void hiddenStats.setValue(next),
      hideAll: () => void showStats.setValue(false),
    });
    hiddenStats.watch((v) => {
      hidden = new Set(v);
      clear();
      schedule();
    });
    myNickname.watch((v) => {
      me = v;
      clear();
      schedule();
    });
    let key = "";
    let data: MatchInsight | ProfileInsight | null = null;
    let timer = 0;
    let attempt = 0;
    let scheduled = false;

    // After an extension update the old copy of this script can still be on the page.
    document.querySelectorAll(`style#tintit-stats`).forEach((el) => el.remove());
    const style = document.createElement("style");
    style.id = "tintit-stats";
    style.textContent = CSS;

    const clear = () => document.querySelectorAll(`.${MARK}`).forEach((el) => el.remove());

    function place() {
      scheduled = false;
      const page = enabled ? pageFromPath(location.pathname) : null;
      if (!page) return;
      if (!style.isConnected) document.head.append(style);
      if (!data) {
        const text = attempt > RETRY.length + 4 ? "Tintit · stats unavailable for this page" : attempt > 1 ? "Tintit · stats didn't load, trying again…" : "Tintit · loading stats…";
        return placeStatus(page.kind, text);
      }
      if (page.kind === "match") placeMatch(data as MatchInsight, me || signedInNickname(), prefs());
      else placeProfile(data as ProfileInsight, prefs());
    }

    const schedule = () => {
      if (scheduled) return;
      scheduled = true;
      requestAnimationFrame(place);
    };
    new MutationObserver(schedule).observe(document.body, { childList: true, subtree: true });

    async function load(page: NonNullable<Page>, k: string) {
      const req: InsightRequest =
        page.kind === "match"
          ? { type: "tintit:insights", kind: "match", id: page.id }
          : { type: "tintit:insights", kind: "profile", nickname: page.nickname, me: signedInNickname() };
      const res = (await browser.runtime.sendMessage(req).catch(() => null)) as ((MatchInsight | ProfileInsight) & { error?: string }) | null;
      if (k !== key) return; // navigated away meanwhile
      if (res && !res.error) {
        attempt = 0;
        const changed = JSON.stringify(res) !== JSON.stringify(data);
        data = res;
        if (changed) {
          clear();
          schedule();
        }
        const live = page.kind === "match" && !/^(FINISHED|CANCELLED)$/i.test((res as MatchInsight).status ?? "");
        if (live) timer = window.setTimeout(() => void load(page, k), LIVE_REFRESH);
      } else {
        attempt++;
        if (!data) schedule(); // shows "trying again" / "unavailable"
        // About three minutes of tries, then give up until the page changes.
        if (attempt <= RETRY.length + 4) timer = window.setTimeout(() => void load(page, k), RETRY[Math.min(attempt - 1, RETRY.length - 1)]);
      }
    }

    function check() {
      const page = enabled ? pageFromPath(location.pathname) : null;
      const k = page ? (page.kind === "match" ? `m:${page.id}` : `p:${page.nickname.toLowerCase()}`) : "";
      if (k === key) return;
      key = k;
      data = null;
      attempt = 0;
      clearTimeout(timer);
      clear();
      if (page) void load(page, k);
    }

    showStats.watch((v) => {
      enabled = v;
      key = "";
      check();
    });
    check();
    setInterval(check, 500);
  },
});
