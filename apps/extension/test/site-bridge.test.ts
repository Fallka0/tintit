import { describe, expect, it } from "vitest";
import { parseSiteMessage } from "../lib/site-bridge";

describe("parseSiteMessage", () => {
  it("accepts a built-in theme id", () => {
    expect(parseSiteMessage({ type: "tintit:set-theme", id: "arctic" })).toEqual({
      type: "tintit:set-theme",
      id: "arctic",
    });
  });

  it("rejects unknown ids, theme data and other messages", () => {
    expect(parseSiteMessage({ type: "tintit:set-theme", id: "evil" })).toBeNull();
    expect(parseSiteMessage({ type: "tintit:set-theme", id: { colors: {} } })).toBeNull();
    expect(parseSiteMessage({ type: "other", id: "arctic" })).toBeNull();
    expect(parseSiteMessage("tintit:set-theme")).toBeNull();
    expect(parseSiteMessage(null)).toBeNull();
  });
});
