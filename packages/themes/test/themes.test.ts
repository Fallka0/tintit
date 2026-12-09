import { describe, expect, it } from "vitest";
import { contrastRatio, PRESETS, themeToVars, validateTheme } from "../src";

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

  it("only allows bundled fonts and backgrounds, never URLs", () => {
    expect(validateTheme({ ...good, font: "Comic Sans MS" }).ok).toBe(false);
    expect(validateTheme({ ...good, background: "https://evil.test/x.png" }).ok).toBe(false);
    expect(validateTheme({ ...good, style: "neon-glow" }).ok).toBe(false);
    expect(validateTheme({ ...good, font: "jetbrains-mono", background: "forest", style: "glass" }).ok).toBe(true);
  });

  it("defaults style and background for older themes", () => {
    const { style: _s, background: _b, ...old } = good;
    const r = validateTheme(old);
    expect(r.ok && r.theme.style === "flat" && r.theme.background === null).toBe(true);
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
    expect(css).toContain(`--tintit-surface-raised: ${PRESETS[0]!.colors.surfaceRaised};`);
    expect(css).toContain("--tintit-radius: 6px;");
  });
});

describe("preset contrast", () => {
  // FACEIT draws its normal text color on top of the primary color (buttons),
  // so the accent must contrast with `text`, not only with `accentText`.
  it.each(PRESETS.map((p) => [p.id, p] as const))("%s keeps text readable", (_id, p) => {
    expect(contrastRatio(p.colors.text, p.colors.bg)).toBeGreaterThanOrEqual(7);
    expect(contrastRatio(p.colors.textMuted, p.colors.surface)).toBeGreaterThanOrEqual(4.5);
    expect(contrastRatio(p.colors.text, p.colors.accent)).toBeGreaterThanOrEqual(3);
  });
});
