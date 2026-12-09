import { send, sendDailyActive } from "@/lib/usage";

export default defineBackground(() => {
  browser.runtime.onInstalled.addListener(({ reason }) => {
    if (reason === "install") void send("install");
    if (reason === "update") void send("update");
    void sendDailyActive();
  });
  browser.runtime.onStartup.addListener(() => void sendDailyActive());

  // Browsers that stay open for days still count once a day.
  browser.alarms.create("tintit-daily", { periodInMinutes: 60 });
  browser.alarms.onAlarm.addListener((a) => {
    if (a.name === "tintit-daily") void sendDailyActive();
  });
});
