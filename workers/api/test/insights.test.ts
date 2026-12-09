import { describe, expect, it } from "vitest";
import { mapName, mapStats, recentMatch } from "../src/insights";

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
