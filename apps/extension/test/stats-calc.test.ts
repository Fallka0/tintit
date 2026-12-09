import { describe, expect, it } from "vitest";
import type { HistoryMatch, MatchInsight, PlayerInsight } from "../lib/insights-types";
import { byDaypart, myTeam, regulars, vetoRows } from "../lib/stats-calc";

const p = (nickname: string, maps: [string, number, number][]): PlayerInsight => ({
  id: nickname, nickname, alias: nickname, avatar: null, elo: null, level: null, recent: [], form: null,
  maps: maps.map(([map, matches, winRate]) => ({ map, matches, winRate, kd: null })),
});

const match: MatchInsight = {
  id: "1-x", status: "VOTING", maps: [], pool: ["Ancient", "Nuke", "Train"],
  teams: [
    { name: "a", players: [p("me", [["Ancient", 100, 60], ["Nuke", 50, 40]]), p("mate", [["Ancient", 100, 56]])] },
    { name: "b", players: [p("x", [["Ancient", 80, 50], ["Nuke", 60, 55]]), p("y", [["Nuke", 40, 50], ["Train", 5, 100]])] },
  ],
};

describe("vetoRows", () => {
  it("weights win rates by matches and sorts best for team one first", () => {
    const rows = vetoRows(match);
    expect(rows.map((r) => r.map)).toEqual(["Ancient", "Nuke", "Train"]);
    expect(rows[0]!.edge).toBeCloseTo(58 - 50);
    expect(rows[1]!.edge).toBeCloseTo(40 - 53);
  });

  it("doesn't compare maps a side has barely played", () => {
    expect(vetoRows(match).find((r) => r.map === "Train")!.edge).toBeNull();
  });

  it("finds the user's team by nickname", () => {
    expect(myTeam(match, "ME")).toBe(0);
    expect(myTeam(match, "y")).toBe(1);
    expect(myTeam(match, "")).toBeNull();
  });
});

describe("history", () => {
  const h = (hour: number, win: boolean, mates: string[]): HistoryMatch => ({ at: hour, win, mates });
  const ms = [h(1, false, ["f"]), h(2, false, ["f"]), h(9, true, ["f"]), h(20, true, ["z"]), h(21, true, ["q"])];

  it("splits by part of the day", () => {
    const parts = byDaypart(ms, (t) => t);
    expect(parts.map((x) => `${x.label}:${x.wins}/${x.played}`)).toEqual(["Night:0/2", "Morning:1/1", "Afternoon:0/0", "Evening:2/2"]);
  });

  it("finds regulars and compares with and without them", () => {
    const r = regulars(ms, { f: "Friend" });
    expect(r.list).toEqual([{ id: "f", name: "Friend", wins: 1, played: 3 }]);
    expect(r.with).toEqual({ wins: 1, played: 3 });
    expect(r.without).toEqual({ wins: 2, played: 2 });
  });
});
