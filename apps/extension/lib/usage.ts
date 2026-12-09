import { activeThemeId, enabled, lastActiveDay, shareUsage } from "./settings";

/**
 * Anonymous usage counts. Once a day the extension adds 1 to a few daily
 * totals on Tintit's API: "active", the active theme, the browser and the
 * extension version. Install and update add 1 to their own totals.
 *
 * There is no install id, nothing about the FACEIT account and no browsing
 * data, so two pings can't be linked to each other or to a person.
 * Off in the popup; on Firefox it also needs the user's data-collection consent.
 */
/** WXT sets BROWSER at build time. */
export const IS_FIREFOX = import.meta.env.BROWSER === "firefox";

export const API = "https://tintit-api.planary.workers.dev";

export type UsageEvent = "install" | "update" | "active";

export function browserName(): string {
  if (IS_FIREFOX) return "firefox";
  const brands = (navigator as Navigator & { userAgentData?: { brands: { brand: string }[] } }).userAgentData?.brands ?? [];
  if (brands.some((b) => /Edge/.test(b.brand))) return "edge";
  if (brands.some((b) => /Opera/.test(b.brand))) return "opera";
  return "chrome";
}

/** Firefox: the user must have granted technical-and-interaction data collection. */
async function consented(): Promise<boolean> {
  if (!(await shareUsage.getValue())) return false;
  if (!IS_FIREFOX) return true;
  try {
    return await browser.permissions.contains({ data_collection: ["technicalAndInteraction"] } as never);
  } catch {
    return false;
  }
}

/** Never throws: a count must not break anything else. */
export async function send(event: UsageEvent): Promise<void> {
  try {
    await post(event);
  } catch {
    // ignore
  }
}

async function post(event: UsageEvent): Promise<void> {
  if (!(await consented())) return;
  const body: Record<string, string> = { event, browser: browserName(), version: browser.runtime.getManifest().version };
  if (event === "active") body.theme = (await enabled.getValue()) ? await activeThemeId.getValue() : "off";
  await fetch(`${API}/v1/ping`, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(body) });
}

/** Sends the day's "active" count if it hasn't gone out yet today. */
export async function sendDailyActive(now = new Date()): Promise<void> {
  const day = now.toISOString().slice(0, 10);
  if ((await lastActiveDay.getValue()) === day) return;
  if (!(await consented())) return;
  await lastActiveDay.setValue(day);
  await send("active");
}
