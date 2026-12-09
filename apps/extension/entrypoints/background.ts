import { fetchInsight } from "@/lib/insights-fetch";
import type { InsightRequest } from "@/lib/insights-types";
import { send, sendDailyActive } from "@/lib/usage";

export default defineBackground(() => {
  browser.runtime.onInstalled.addListener(({ reason }) => {
    if (reason === "install") void send("install");
    if (reason === "update") void send("update");
    void sendDailyActive();
  });
  // Stats panel: content scripts ask, we fetch (only our own API, only these two shapes).
  browser.runtime.onMessage.addListener((msg: unknown, sender) => {
    const m = msg as InsightRequest;
    if (m?.type !== "tintit:insights" || !sender.url?.includes("faceit.com")) return undefined;
    if (m.kind !== "match" && m.kind !== "profile") return undefined;
    return fetchInsight(m);
  });

  browser.runtime.onStartup.addListener(() => void sendDailyActive());

  // Browsers that stay open for days still count once a day.
  browser.alarms.create("tintit-daily", { periodInMinutes: 60 });
  browser.alarms.onAlarm.addListener((a) => {
    if (a.name === "tintit-daily") void sendDailyActive();
  });
});
