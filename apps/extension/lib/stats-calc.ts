import type { HistoryMatch, MatchInsight } from "./insights-types";

export interface TeamMap {
  /** Combined win rate of the team's players on the map, weighted by matches played. */
  winRate: number | null;
  /** Matches the five have played there together (sum). */
  matches: number;
}

export interface VetoRow {
  map: string;
  a: TeamMap;
  b: TeamMap;
  /** a − b in percentage points, null when either side has too little data. */
  edge: number | null;
}

/** Below this many matches (all five together) a team's map number is too thin to compare. */
export const MIN_MATCHES = 20;

function teamOn(match: MatchInsight, team: number, map: string): TeamMap {
  let won = 0;
  let played = 0;
  for (const p of match.teams[team]?.players ?? []) {
    const m = p.maps.find((x) => x.map === map);
    if (!m) continue;
    won += (m.winRate / 100) * m.matches;
    played += m.matches;
  }
  return { winRate: played ? (won / played) * 100 : null, matches: played };
}

/** Each map up for the vote, best for team one first. */
export function vetoRows(match: MatchInsight): VetoRow[] {
  const pool = match.pool?.length ? match.pool : match.maps;
  return pool
    .map((map) => {
      const a = teamOn(match, 0, map);
      const b = teamOn(match, 1, map);
      const ok = a.winRate !== null && b.winRate !== null && a.matches >= MIN_MATCHES && b.matches >= MIN_MATCHES;
      return { map, a, b, edge: ok ? a.winRate! - b.winRate! : null };
    })
    .sort((x, y) => (y.edge ?? -999) - (x.edge ?? -999));
}

/** Index of the team the user plays in, from their nickname; null if they're not in this match. */
export function myTeam(match: MatchInsight, nickname: string): number | null {
  const me = nickname.trim().toLowerCase();
  if (!me) return null;
  const i = match.teams.findIndex((t) => t.players.some((p) => p.nickname?.toLowerCase() === me || p.alias?.toLowerCase() === me));
  return i >= 0 ? i : null;
}

export interface Rate {
  wins: number;
  played: number;
}
const rate = (ms: HistoryMatch[]): Rate => ({ wins: ms.filter((m) => m.win).length, played: ms.length });

export const DAYPARTS = [
  { label: "Night", from: 0, to: 6 },
  { label: "Morning", from: 6, to: 12 },
  { label: "Afternoon", from: 12, to: 18 },
  { label: "Evening", from: 18, to: 24 },
] as const;

/** Win rate per part of the day, in the viewer's local time. */
export function byDaypart(ms: HistoryMatch[], hourOf = (t: number) => new Date(t).getHours()) {
  return DAYPARTS.map((d) => ({ label: d.label, ...rate(ms.filter((m) => hourOf(m.at) >= d.from && hourOf(m.at) < d.to)) }));
}

/** Teammates in at least `min` of these matches count as regulars (a party, mostly). */
export function regulars(ms: HistoryMatch[], names: Record<string, string>, min = 3) {
  const count = new Map<string, HistoryMatch[]>();
  for (const m of ms) for (const id of m.mates) count.set(id, [...(count.get(id) ?? []), m]);
  const regs = [...count].filter(([, list]) => list.length >= min).map(([id, list]) => ({ id, name: names[id] ?? "?", ...rate(list) }));
  regs.sort((a, b) => b.played - a.played);
  const ids = new Set(regs.map((r) => r.id));
  return {
    list: regs,
    with: rate(ms.filter((m) => m.mates.some((id) => ids.has(id)))),
    without: rate(ms.filter((m) => !m.mates.some((id) => ids.has(id)))),
  };
}
