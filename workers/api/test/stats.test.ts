import { describe, expect, it } from "vitest";
import { countsFor } from "../src/stats";

describe("countsFor", () => {
  it("counts a daily ping with its theme, browser and version", () => {
    expect(countsFor({ event: "active", theme: "arctic", browser: "firefox", version: "0.2.0" })).toEqual([
      ["active", ""], ["theme", "arctic"], ["browser", "firefox"], ["version", "0.2.0"],
    ]);
  });

  it("never stores free text: unknown themes, browsers and versions are bucketed or dropped", () => {
    expect(countsFor({ event: "active", theme: "my secret theme", browser: "<script>", version: "x" })).toEqual([
      ["active", ""], ["theme", "custom"], ["browser", "other"],
    ]);
  });

  it("ignores unknown events", () => {
    expect(countsFor({ event: "nickname" })).toEqual([]);
  });
});
