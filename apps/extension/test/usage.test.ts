import { beforeEach, describe, expect, it, vi } from "vitest";
import { browser } from "wxt/browser";
import { fakeBrowser } from "wxt/testing/fake-browser";
import { shareUsage } from "../lib/settings";
import { sendDailyActive } from "../lib/usage";

describe("daily usage count", () => {
  const fetchMock = vi.fn(async () => new Response(null, { status: 204 }));

  beforeEach(() => {
    fakeBrowser.reset();
    fetchMock.mockClear();
    vi.stubGlobal("fetch", fetchMock);
    vi.spyOn(browser.runtime, "getManifest").mockReturnValue({ version: "0.2.0" } as never);
  });

  it("goes out once a day with no identifier", async () => {
    const day = new Date("2026-12-09T10:00:00Z");
    await sendDailyActive(day);
    await sendDailyActive(new Date("2026-12-09T22:00:00Z"));
    expect(fetchMock).toHaveBeenCalledTimes(1);
    const body = JSON.parse((fetchMock.mock.calls[0] as unknown as [string, RequestInit])[1].body as string);
    expect(Object.keys(body).sort()).toEqual(["browser", "event", "theme", "version"]);

    await sendDailyActive(new Date("2026-12-10T08:00:00Z"));
    expect(fetchMock).toHaveBeenCalledTimes(2);
  });

  it("sends nothing when switched off", async () => {
    await shareUsage.setValue(false);
    await sendDailyActive(new Date("2026-12-09T10:00:00Z"));
    expect(fetchMock).not.toHaveBeenCalled();
  });
});
