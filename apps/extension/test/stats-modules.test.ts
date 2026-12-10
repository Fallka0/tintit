// @vitest-environment happy-dom
import { describe, expect, it } from "vitest";
import type { MatchInsight, ProfileInsight } from "../lib/insights-types";
import { customizeBar, headToHead, historyCards, profileCards } from "../lib/stats-inline";

const player = (nickname: string) => ({
  id: nickname, nickname, alias: nickname, avatar: null, elo: 2000, level: 10,
  recent: [], form: null, maps: [{ map: "Nuke", matches: 50, winRate: 55, kd: 1.1 }],
});
const match: MatchInsight = { id: "1-x", status: "FINISHED", maps: ["Nuke"], pool: ["Nuke"], teams: [{ name: "a", players: [player("x")] }, { name: "b", players: [player("y")] }] };
const profile = {
  ...player("me"),
  history: { matches: Array.from({ length: 6 }, (_, i) => ({ at: i * 3.6e6, win: i % 2 === 0, mates: ["f"] })), names: { f: "Friend" } },
} as ProfileInsight;

describe("stats modules", () => {
  it("drops the parts that are switched off", () => {
    expect(headToHead(match, 0, new Set(["match.h2h", "match.maps"]))).toBeNull();
    const onlyMaps = headToHead(match, 0, new Set(["match.h2h"]))!;
    expect(onlyMaps.textContent).not.toContain("Head to head");
    expect(onlyMaps.querySelector(".veto")).not.toBeNull();

    expect(profileCards(profile, new Set(["profile.overview", "profile.maps"]))).toBeNull();
    expect(profileCards(profile, new Set(["profile.maps"]))!.children).toHaveLength(1);
    expect(historyCards(profile, new Set(["profile.time"]))!.textContent).not.toContain("Time of day");
  });

  it("saves the new hidden list when a box is unticked", () => {
    let saved: string[] = [];
    const bar = customizeBar("profile", new Set(), (h) => (saved = h), () => {});
    const boxes = bar.querySelectorAll<HTMLInputElement>("input[type=checkbox]");
    expect(boxes).toHaveLength(5);
    boxes[1]!.checked = false;
    boxes[1]!.dispatchEvent(new Event("change"));
    expect(saved).toEqual(["profile.maps"]);
  });

  it("says so when everything on the page is hidden", () => {
    const all = new Set(["match.lines", "match.h2h", "match.maps"]);
    expect(customizeBar("match", all, () => {}, () => {}).textContent).toContain("hidden here");
  });
});

describe("loading note", () => {
  it("shows where the profile stats will go and is replaced, not stacked", async () => {
    const { placeStatus } = await import("../lib/stats-place");
    document.body.innerHTML = '<div class="styles__MainContent-x"><div class="styles__CardStack-y"><div>FACEIT</div></div></div>';
    placeStatus("profile", "Tintit · loading stats…");
    placeStatus("profile", "Tintit · stats didn't load, trying again…");
    const boxes = document.querySelectorAll(".tintit-st.box");
    expect(boxes).toHaveLength(1);
    expect(boxes[0]!.textContent).toContain("trying again");
  });
});
