import { describe, expect, it } from "vitest";
import { PRESETS, themeToVars, validateTheme } from "../src";

describe("presets", () => {
  it.each(PRESETS.map((p) => [p.id, p] as const))("%s is valid", (_id, preset) => {
    expect(validateTheme(preset)).toEqual({ ok: true, theme: preset });
  });

  it("have unique ids", () => {
    expect(new Set(PRESETS.map((p) => p.id)).size).toBe(PRESETS.length);
  });
});

describe("validateTheme", () => {
  const good = PRESETS[0]!;

  it("rejects non-hex colors (blocks url()/expression injection)", () => {
    const r = validateTheme({ ...good, colors: { ...good.colors, bg: "url(https://evil.test/x)" } });
    expect(r.ok).toBe(false);
  });

  it("rejects CSS-breaking characters in names and fonts", () => {
    expect(validateTheme({ ...good, name: "x} body{display:none" }).ok).toBe(false);
    expect(validateTheme({ ...good, font: 'Inter"; } *{' }).ok).toBe(false);
  });

  it("rejects out-of-range radius", () => {
    expect(validateTheme({ ...good, radius: 99 }).ok).toBe(false);
  });

  it("drops unknown fields", () => {
    const r = validateTheme({ ...good, customCss: "body{}" });
    expect(r.ok && "customCss" in r.theme).toBe(false);
  });
});

describe("themeToVars", () => {
  it("emits one variable per token", () => {
    const css = themeToVars(PRESETS[0]!);
    expect(css).toContain("--tintit-surface-raised: #1b2230;");
    expect(css).toContain("--tintit-radius: 6px;");
  });
});
