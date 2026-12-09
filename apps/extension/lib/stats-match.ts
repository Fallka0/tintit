import type { MatchInsight, PlayerInsight } from "./insights-types";

/**
 * Pairs the names shown in FACEIT's match room (in page order: team one's
 * five, then team two's) with the players from the API. By current nickname
 * or the roster's nickname first; whoever is left over in a team is paired
 * in order, which covers name changes.
 */
export function pairPlayers(shown: string[], data: MatchInsight): (PlayerInsight | null)[] {
  const out: (PlayerInsight | null)[] = shown.map(() => null);
  const half = Math.ceil(shown.length / 2);
  data.teams.slice(0, 2).forEach((team, t) => {
    const idx = shown.map((_, i) => i).filter((i) => (t === 0 ? i < half : i >= half));
    const left = [...team.players];
    for (const i of idx) {
      const name = shown[i]!.trim().toLowerCase();
      const k = left.findIndex((p) => p.nickname?.toLowerCase() === name || p.alias?.toLowerCase() === name);
      if (k >= 0) out[i] = left.splice(k, 1)[0]!;
    }
    for (const i of idx) if (!out[i] && left.length) out[i] = left.shift()!;
  });
  return out;
}
