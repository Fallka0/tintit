// Shapes returned by tintit-api's /v1/insights (see workers/api/src/insights.ts).

export interface RecentMatch {
  win: boolean | null;
  map: string | null;
  kills?: number | null;
  kd?: number | null;
  adr?: number | null;
  hs?: number | null;
  at?: number | null;
}

export interface MapStat {
  map: string;
  matches: number;
  winRate: number;
  kd: number | null;
}

export interface Form {
  wins: number;
  played: number;
  kd: number | null;
  adr: number | null;
  hs: number | null;
  kills: number | null;
}

export interface PlayerInsight {
  id: string;
  /** Nickname in a match roster (match data only); may differ from today's nickname. */
  alias?: string | null;
  /** Match data only: FACEIT didn't answer for this player. */
  missing?: boolean;
  nickname: string | null;
  avatar: string | null;
  elo: number | null;
  level: number | null;
  matches?: number | null;
  winRate?: number | null;
  recent: RecentMatch[];
  form: Form | null;
  maps: MapStat[];
}

export interface MatchInsight {
  id: string;
  status: string | null;
  maps: string[];
  /** Maps up for the vote. */
  pool?: string[];
  teams: { name: string | null; players: PlayerInsight[] }[];
}

export interface HistoryMatch {
  at: number;
  win: boolean;
  mates: string[];
}

/** What a profile shows: the player, their last 100 matches, and (own profile only) the Elo record. */
export interface ProfileInsight extends PlayerInsight {
  history: { matches: HistoryMatch[]; names: Record<string, string> } | null;
  /** Set only on the user's own profile. */
  eloLog?: Record<string, number>;
}

export type InsightRequest =
  | { type: "tintit:insights"; kind: "match"; id: string }
  | { type: "tintit:insights"; kind: "profile"; nickname: string; me?: string };

/** Where on FACEIT we are, from the URL. */
export type Page = { kind: "match"; id: string } | { kind: "profile"; nickname: string } | null;

export function pageFromPath(path: string): Page {
  const room = /^\/(?:[a-z]{2}(?:-[a-z]{2})?\/)?cs2\/room\/(1-[0-9a-f-]{36})(?:\/|$)/i.exec(path);
  if (room) return { kind: "match", id: room[1]!.toLowerCase() };
  const player = /^\/(?:[a-z]{2}(?:-[a-z]{2})?\/)?players\/([A-Za-z0-9_-]{2,32})(?:\/|$)/.exec(path);
  if (player) return { kind: "profile", nickname: player[1]! };
  return null;
}

/** The logged-in user's nickname, from FACEIT's account button in the sidebar. */
export function signedInNickname(doc: Document = document): string {
  return doc.querySelector('[class*="_profileLink"] [class*="_nickname"]')?.textContent?.trim() ?? "";
}
