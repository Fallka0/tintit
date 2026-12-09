import { API } from "./usage";
import type { InsightRequest, MatchInsight, PlayerInsight } from "./insights-types";

/** Runs in the background: the API only accepts the extension's own origin. */
export async function fetchInsight(req: InsightRequest): Promise<MatchInsight | PlayerInsight | { error: string }> {
  try {
    if (req.kind === "match") {
      const res = await fetch(`${API}/v1/insights/match/${encodeURIComponent(req.id)}`);
      return res.ok ? await res.json() : { error: `match ${res.status}` };
    }
    const who = await fetch(`${API}/v1/faceit/players/${encodeURIComponent(req.nickname)}`);
    if (!who.ok) return { error: `player ${who.status}` };
    const { player_id } = (await who.json()) as { player_id?: string };
    if (!player_id) return { error: "player not found" };
    const res = await fetch(`${API}/v1/insights/player/${player_id}`);
    return res.ok ? await res.json() : { error: `player ${res.status}` };
  } catch {
    return { error: "offline" };
  }
}
