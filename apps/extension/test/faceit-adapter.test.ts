import { describe, expect, it } from "vitest";
import { rewriteValue } from "../lib/faceit-adapter";

describe("rewriteValue", () => {
  it("maps FACEIT token literals to their variables", () => {
    expect(rewriteValue("rgb(255, 75, 0)")).toBe("var(--f-core-primary-enabled)");
    expect(rewriteValue("1px solid rgb(56, 56, 56)")).toBe("1px solid var(--f-core-secondary-enabled)");
  });

  it("maps match-history win/loss colors to outcomes", () => {
    expect(rewriteValue("rgba(106, 222, 67, 0.16)")).toBe(
      "color-mix(in srgb, var(--f-common-outcome-win) 16%, transparent)",
    );
    expect(rewriteValue("rgb(255, 39, 39)")).toBe("var(--f-common-outcome-loss)");
  });

  it("keeps alpha as a color-mix", () => {
    expect(rewriteValue("rgba(241, 241, 241, 0.16)")).toBe(
      "color-mix(in srgb, var(--f-white-full) 16%, transparent)",
    );
  });

  it("leaves brand and unknown colors alone", () => {
    expect(rewriteValue("rgb(255, 255, 255)")).toBe("rgb(255, 255, 255)");
    expect(rewriteValue("rgb(252, 217, 42)")).toBe("rgb(252, 217, 42)");
  });
});
