import { describe, expect, it } from "vitest";
import { historyMatch, mapName, mapStats, recentMatch } from "../src/insights";

describe("insights parsing", () => {
  it("normalizes map names from both FACEIT spellings", () => {
    expect(mapName("de_mirage")).toBe("Mirage");
    expect(mapName("Mirage")).toBe("Mirage");
    expect(mapName(undefined)).toBeNull();
  });

  it("reads one match row", () => {
    const m = recentMatch({
      stats: { Result: "0", Map: "de_nuke", Kills: "21", Deaths: "23", "K/D Ratio": "0.91", ADR: "88.6", "Headshots %": "57", "Match Finished At": 1793836863000, "Match Id": "1-x" },
    });
    expect(m).toEqual({ win: false, map: "Nuke", kills: 21, deaths: 23, kd: 0.91, adr: 88.6, hs: 57, at: 1793836863000, matchId: "1-x" });
  });

  it("keeps 5v5 map segments with matches, most played first", () => {
    const maps = mapStats({
      segments: [
        { type: "Map", mode: "5v5", label: "Dust2", stats: { Matches: "10", "Win Rate %": "50", "Average K/D Ratio": "1.1" } },
        { type: "Map", mode: "5v5", label: "Mirage", stats: { Matches: "40", "Win Rate %": "60", "Average K/D Ratio": "1.3" } },
        { type: "Map", mode: "Wingman", label: "Inferno", stats: { Matches: "99" } },
        { type: "Map", mode: "5v5", label: "Vertigo", stats: { Matches: "0" } },
      ],
    });
    expect(maps.map((m) => m.map)).toEqual(["Mirage", "Dust2"]);
  });
});

describe("historyMatch", () => {
  const item = {
    started_at: 1796748689,
    results: { winner: "faction2" },
    teams: {
      faction1: { players: [{ player_id: "a" }, { player_id: "b" }] },
      faction2: { players: [{ player_id: "me" }, { player_id: "friend" }, { player_id: "c" }] },
    },
  };

  it("finds the player's side, the result and the teammates", () => {
    expect(historyMatch(item, "me")).toEqual({ at: 1796748689000, win: true, mates: ["friend", "c"] });
    expect(historyMatch(item, "a")).toMatchObject({ win: false, mates: ["b"] });
  });

  it("skips matches without a result or without the player", () => {
    expect(historyMatch({ ...item, results: {} }, "me")).toBeNull();
    expect(historyMatch(item, "stranger")).toBeNull();
  });
});
