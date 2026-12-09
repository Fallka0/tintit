import { API } from "./usage";
import type { InsightRequest, MatchInsight, ProfileInsight } from "./insights-types";
import { eloLog, myNickname } from "./settings";

/** Runs in the background: the API only accepts the extension's own origin. */
export async function fetchInsight(req: InsightRequest): Promise<MatchInsight | ProfileInsight | { error: string }> {
  try {
    if (req.kind === "match") {
      const res = await fetch(`${API}/v1/insights/match/${encodeURIComponent(req.id)}`);
      return res.ok ? await res.json() : { error: `match ${res.status}` };
    }
    const who = await fetch(`${API}/v1/faceit/players/${encodeURIComponent(req.nickname)}`);
    if (!who.ok) return { error: `player ${who.status}` };
    const { player_id } = (await who.json()) as { player_id?: string };
    if (!player_id) return { error: "player not found" };
    const [res, hist] = await Promise.all([
      fetch(`${API}/v1/insights/player/${player_id}`),
      fetch(`${API}/v1/insights/history/${player_id}`).catch(() => null),
    ]);
    if (!res.ok) return { error: `player ${res.status}` };
    const out = (await res.json()) as ProfileInsight;
    out.history = hist?.ok ? await hist.json() : null;
    // The name typed in the popup wins; otherwise the one FACEIT shows as signed in.
    const mine = ((await myNickname.getValue()).trim() || (req.me ?? "")).toLowerCase();
    if (mine && out.nickname?.toLowerCase() === mine) out.eloLog = await recordElo(out.elo);
    return out;
  } catch {
    return { error: "offline" };
  }
}

/** Keeps one Elo value per day for the user's own account (last 365 days). */
export async function recordElo(elo: number | null, now = new Date()): Promise<Record<string, number>> {
  const log = { ...(await eloLog.getValue()) };
  if (elo !== null) {
    log[now.toISOString().slice(0, 10)] = elo;
    const days = Object.keys(log).sort();
    for (const d of days.slice(0, Math.max(0, days.length - 365))) delete log[d];
    await eloLog.setValue(log);
  }
  return log;
}
