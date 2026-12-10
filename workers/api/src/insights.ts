import { Hono } from "hono";
import type { Env } from "./env";

/**
 * Player stats for the extension, built from the FACEIT Data API.
 *
 * - GET /v1/insights/player/:id   one player's form, Elo and map win rates
 * - GET /v1/insights/match/:id    the same, short, for all ten players of a match
 *
 * Only public data, cached at the edge, and shaped here so the extension
 * gets small, stable objects instead of FACEIT's raw responses.
 */
export const insights = new Hono<{ Bindings: Env }>();

const FACEIT_API = "https://open.faceit.com/data/v4";
const ID = /^[0-9a-f-]{36}$/;
const MATCH_ID = /^1-[0-9a-f-]{36}$/;
const GAME = "cs2";

type Json = Record<string, unknown>;

class Upstream extends Error {
  constructor(public status: number) {
    super(`FACEIT answered ${status}`);
  }
}

/** GET from FACEIT through the edge cache. */
async function get(env: Env, path: string, ttl: number): Promise<Json> {
  const url = `${FACEIT_API}${path}`;
  const cache = caches.default;
  const key = new Request(url);
  const hit = await cache.match(key);
  if (hit) return hit.json();
  let res = await fetch(url, { headers: { Authorization: `Bearer ${env.FACEIT_API_KEY}` } });
  for (let wait = 400; res.status === 429 && wait <= 1600; wait *= 2) {
    await new Promise((r) => setTimeout(r, wait));
    res = await fetch(url, { headers: { Authorization: `Bearer ${env.FACEIT_API_KEY}` } });
  }
  if (!res.ok) {
    console.log("faceit", res.status, path);
    throw new Upstream(res.status);
  }
  const body = await res.text();
  await cache.put(key, new Response(body, { headers: { "Cache-Control": `public, max-age=${ttl}` } }));
  return JSON.parse(body) as Json;
}

const n = (v: unknown): number | null => {
  const x = typeof v === "number" ? v : Number.parseFloat(String(v ?? ""));
  return Number.isFinite(x) ? x : null;
};
const s = (v: unknown, max = 64) => (typeof v === "string" ? v.slice(0, max) : null);
const avg = (xs: (number | null)[]) => {
  const ok = xs.filter((x): x is number => x !== null);
  return ok.length ? Math.round((ok.reduce((a, b) => a + b, 0) / ok.length) * 100) / 100 : null;
};

/** "de_mirage" and "Mirage" both become "Mirage". */
export function mapName(v: unknown): string | null {
  const raw = s(v);
  if (!raw) return null;
  const bare = raw.replace(/^(de|cs|ar)_/i, "").replace(/_/g, " ");
  return bare.charAt(0).toUpperCase() + bare.slice(1);
}

/** Runs `fn` over `items`, at most `limit` at a time, keeping order. */
async function pool<T, R>(items: T[], limit: number, fn: (x: T) => Promise<R>): Promise<R[]> {
  const out: R[] = new Array(items.length);
  let next = 0;
  await Promise.all(
    Array.from({ length: Math.min(limit, items.length) }, async () => {
      while (next < items.length) {
        const i = next++;
        out[i] = await fn(items[i]!);
      }
    }),
  );
  return out;
}

export interface RecentMatch {
  win: boolean | null;
  map: string | null;
  kills: number | null;
  deaths: number | null;
  kd: number | null;
  adr: number | null;
  hs: number | null;
  at: number | null;
  matchId: string | null;
}

export interface MapStat {
  map: string;
  matches: number;
  winRate: number;
  kd: number | null;
}

export interface PlayerInsight {
  id: string;
  nickname: string | null;
  avatar: string | null;
  country: string | null;
  elo: number | null;
  level: number | null;
  matches: number | null;
  winRate: number | null;
  /** Newest first. */
  recent: RecentMatch[];
  /** Averages over `recent`. */
  form: { wins: number; played: number; kd: number | null; adr: number | null; hs: number | null; kills: number | null };
  maps: MapStat[];
}

/** One row of /players/:id/games/cs2/stats. */
export function recentMatch(item: Json): RecentMatch {
  const st = (item?.stats ?? {}) as Json;
  const result = s(st["Result"]);
  const at = n(st["Match Finished At"]) ?? n(st["Updated At"]);
  return {
    win: result === "1" ? true : result === "0" ? false : null,
    map: mapName(st["Map"]),
    kills: n(st["Kills"]),
    deaths: n(st["Deaths"]),
    kd: n(st["K/D Ratio"]),
    adr: n(st["ADR"]),
    hs: n(st["Headshots %"]),
    at: at === null ? null : at < 1e12 ? at * 1000 : at,
    matchId: s(st["Match Id"], 80),
  };
}

/** Map segments of /players/:id/stats/cs2. */
export function mapStats(stats: Json): MapStat[] {
  const segs = Array.isArray(stats?.segments) ? (stats.segments as Json[]) : [];
  return segs
    .filter((g) => g.type === "Map" && (g.mode === undefined || g.mode === "5v5"))
    .map((g) => {
      const st = (g.stats ?? {}) as Json;
      return {
        map: mapName(g.label) ?? "?",
        matches: n(st["Matches"]) ?? 0,
        winRate: n(st["Win Rate %"]) ?? 0,
        kd: n(st["Average K/D Ratio"]),
      };
    })
    .filter((m) => m.matches > 0)
    .sort((a, b) => b.matches - a.matches);
}

async function player(env: Env, id: string, limit: number): Promise<PlayerInsight> {
  const [profile, lifetime, history] = await Promise.all([
    get(env, `/players/${id}`, 300),
    get(env, `/players/${id}/stats/${GAME}`, 600).catch(() => ({}) as Json),
    get(env, `/players/${id}/games/${GAME}/stats?limit=${limit}`, 300).catch(() => ({}) as Json),
  ]);
  const game = (((profile.games ?? {}) as Json)[GAME] ?? {}) as Json;
  const life = (lifetime.lifetime ?? {}) as Json;
  const recent = (Array.isArray(history.items) ? (history.items as Json[]) : []).map(recentMatch);
  return {
    id,
    nickname: s(profile.nickname),
    avatar: s(profile.avatar, 300),
    country: s(profile.country, 4),
    elo: n(game.faceit_elo),
    level: n(game.skill_level),
    matches: n(life["Matches"]),
    winRate: n(life["Win Rate %"]),
    recent,
    form: {
      wins: recent.filter((m) => m.win).length,
      played: recent.length,
      kd: avg(recent.map((m) => m.kd)),
      adr: avg(recent.map((m) => m.adr)),
      hs: avg(recent.map((m) => m.hs)),
      kills: avg(recent.map((m) => m.kills)),
    },
    maps: mapStats(lifetime),
  };
}

function fail(e: unknown) {
  const status = e instanceof Upstream ? e.status : 502;
  return { body: { error: status === 404 ? "not found" : "FACEIT didn't answer" }, status: status === 404 ? 404 : 502 } as const;
}

insights.get("/player/:id", async (c) => {
  const id = c.req.param("id");
  if (!ID.test(id)) return c.json({ error: "invalid id" }, 400);
  try {
    return c.json(await player(c.env, id, 30), 200, { "Cache-Control": "public, max-age=120" });
  } catch (e) {
    const f = fail(e);
    return c.json(f.body, f.status);
  }
});

insights.get("/match/:id", async (c) => {
  const id = c.req.param("id");
  if (!MATCH_ID.test(id)) return c.json({ error: "invalid id" }, 400);
  try {
    // Short cache: during check-in and the veto the room changes by the second.
    const match = await get(c.env, `/matches/${id}`, 10);
    const teams = (match.teams ?? {}) as Record<string, Json>;
    const voting = (match.voting ?? {}) as Json;
    const picked = (((voting.map ?? {}) as Json).pick ?? []) as unknown[];
    // The map pool of this match (known before the vote).
    const mapPool = ((((voting.map ?? {}) as Json).entities ?? []) as Json[])
      .map((e) => mapName(e.class_name ?? e.game_map_id ?? e.name))
      .filter((m): m is string => Boolean(m));
    const sides = ["faction1", "faction2"].map((f) => {
      const t = teams[f] ?? {};
      return { name: s(t.name), roster: (Array.isArray(t.roster) ? (t.roster as Json[]) : []).slice(0, 5) };
    });
    // FACEIT throttles bursts: at most 3 players (9 requests) at a time.
    const all = await pool(sides.flatMap((t) => t.roster), 3, async (r) => {
      const pid = s(r.player_id, 40) ?? "";
      // One retry after a pause: FACEIT sometimes refuses a burst.
      const p = ID.test(pid)
        ? await player(c.env, pid, 10).catch(() => new Promise((r) => setTimeout(r, 700)).then(() => player(c.env, pid, 10)).catch(() => null))
        : null;
      // `alias`: the name in this match's roster, which can differ from today's nickname.
      const alias = s(r.nickname);
      return p
        ? { ...p, alias, recent: p.recent.map(({ win, map }) => ({ win, map })) }
        : { id: pid, alias, nickname: alias, avatar: null, level: n(r.skill_level), elo: null, recent: [], maps: [], form: null, missing: true };
    });
    let i = 0;
    const out = sides.map((t) => ({ name: t.name, players: t.roster.map(() => all[i++]) }));
    return c.json(
      { id, status: s(match.status), maps: picked.map(mapName).filter(Boolean), pool: [...new Set(mapPool)], teams: out },
      200,
      // Finished matches don't change; live ones do (map pick, missing players).
      { "Cache-Control": `public, max-age=${/^(FINISHED|CANCELLED)$/i.test(s(match.status) ?? "") ? 600 : 10}` },
    );
  } catch (e) {
    const f = fail(e);
    return c.json(f.body, f.status);
  }
});


export interface HistoryMatch {
  /** Unix ms. */
  at: number;
  win: boolean;
  /** Teammates' player ids. */
  mates: string[];
}

/** One item of /players/:id/history → what the history card needs. */
export function historyMatch(item: Json, playerId: string): HistoryMatch | null {
  const teams = (item.teams ?? {}) as Record<string, Json>;
  const winner = s(((item.results ?? {}) as Json).winner);
  const at = n(item.started_at);
  for (const [faction, team] of Object.entries(teams)) {
    const players = (Array.isArray(team?.players) ? team.players : []) as Json[];
    if (!players.some((p) => p.player_id === playerId)) continue;
    if (!winner || at === null) return null;
    return {
      at: at < 1e12 ? at * 1000 : at,
      win: winner === faction,
      mates: players.map((p) => s(p.player_id, 40)).filter((x): x is string => !!x && x !== playerId),
    };
  }
  return null;
}

/** A player's last 100 finished matches: when, won or lost, and with whom. */
insights.get("/history/:id", async (c) => {
  const id = c.req.param("id");
  if (!ID.test(id)) return c.json({ error: "invalid id" }, 400);
  try {
    const h = await get(c.env, `/players/${id}/history?game=${GAME}&limit=100`, 600);
    const items = Array.isArray(h.items) ? (h.items as Json[]) : [];
    const matches = items.map((it) => historyMatch(it, id)).filter((m): m is HistoryMatch => m !== null);
    // Names of teammates seen at least twice, for the "played with" list.
    const seen = new Map<string, number>();
    for (const m of matches) for (const mate of m.mates) seen.set(mate, (seen.get(mate) ?? 0) + 1);
    const names: Record<string, string> = {};
    for (const it of items) {
      for (const team of Object.values((it.teams ?? {}) as Record<string, Json>)) {
        for (const p of (Array.isArray(team?.players) ? team.players : []) as Json[]) {
          const pid = s(p.player_id, 40);
          if (pid && (seen.get(pid) ?? 0) >= 2 && !names[pid]) names[pid] = s(p.nickname) ?? "?";
        }
      }
    }
    return c.json({ id, matches, names }, 200, { "Cache-Control": "public, max-age=300" });
  } catch (e) {
    const f = fail(e);
    return c.json(f.body, f.status);
  }
});
