import { describe, expect, it } from "vitest";
import { pageFromPath } from "../lib/insights-types";

describe("pageFromPath", () => {
  it("finds match rooms", () => {
    expect(pageFromPath("/en/cs2/room/1-2a32eda8-d721-45d8-be66-2f7ab714f48c")).toEqual({ kind: "match", id: "1-2a32eda8-d721-45d8-be66-2f7ab714f48c" });
    expect(pageFromPath("/de/cs2/room/1-2a32eda8-d721-45d8-be66-2f7ab714f48c/scoreboard")).toMatchObject({ kind: "match" });
  });

  it("finds profiles in any language and tab", () => {
    expect(pageFromPath("/en/players/donk666")).toEqual({ kind: "profile", nickname: "donk666" });
    expect(pageFromPath("/pt-br/players/donk666/stats/cs2")).toEqual({ kind: "profile", nickname: "donk666" });
  });

  it("ignores everything else", () => {
    expect(pageFromPath("/en/home")).toBeNull();
    expect(pageFromPath("/en/players/<x>")).toBeNull();
  });
});
