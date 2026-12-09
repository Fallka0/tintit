import { describe, expect, it } from "vitest";
import type { MatchInsight, PlayerInsight } from "../lib/insights-types";
import { pairPlayers } from "../lib/stats-match";

const p = (nickname: string, alias = nickname): PlayerInsight => ({ id: nickname, nickname, alias, avatar: null, elo: null, level: null, recent: [], form: null, maps: [] });
const match: MatchInsight = {
  id: "1-x",
  status: "FINISHED",
  maps: ["Nuke"],
  teams: [
    { name: "a", players: [p("lilpeepfan-"), p("donk666"), p("sugondese", "hjartrud_old"), p("NoTr0ublE"), p("stefienson")] },
    { name: "b", players: [p("notineki"), p("Br4tkO"), p("JackLondon_"), p("Fixedinho"), p("K3n0m")] },
  ],
};

describe("pairPlayers", () => {
  it("pairs by name, and a renamed player by what's left in the team", () => {
    const shown = ["donk666", "lilpeepfan-", "hjartrud", "NoTr0ublE", "stefienson", "notineki", "Br4tkO", "JackLondon_", "Fixedinho", "k3n0m"];
    const got = pairPlayers(shown, match).map((x) => x?.nickname);
    expect(got).toEqual(["donk666", "lilpeepfan-", "sugondese", "NoTr0ublE", "stefienson", "notineki", "Br4tkO", "JackLondon_", "Fixedinho", "K3n0m"]);
  });

  it("never pairs across teams", () => {
    const shown = ["x1", "x2", "x3", "x4", "x5", "notineki", "Br4tkO", "JackLondon_", "Fixedinho", "K3n0m"];
    const got = pairPlayers(shown, match);
    expect(got.slice(0, 5).every((x) => match.teams[0]!.players.includes(x!))).toBe(true);
  });
});
