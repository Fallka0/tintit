import { describe, expect, it } from "vitest";
import { PRESETS } from "@tintit/themes";
import { faceitCss, rewriteValue } from "../lib/faceit-adapter";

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

describe("faceitCss", () => {
  const asset = (p: string) => `ext://${p}`;
  const contrast = PRESETS.find((p) => p.id === "contrast")!;
  const neon = PRESETS.find((p) => p.id === "neon")!;
  const arctic = PRESETS.find((p) => p.id === "arctic")!;

  it("leaves FACEIT's font alone when the theme sets none", () => {
    expect(faceitCss(contrast, asset)).not.toContain("--f-font-family");
  });

  it("loads a bundled font when the theme names one", () => {
    const css = faceitCss(neon, asset);
    expect(css).toContain("--f-font-family: var(--tintit-font);");
    expect(css).toContain('url("ext://fonts/jetbrains-mono.woff2")');
  });

  it("registers every weight file of a font", () => {
    const sakura = PRESETS.find((p) => p.id === "sakura")!;
    const css = faceitCss(sakura, asset);
    expect(css).toContain("fonts/zen-maru-gothic-500.woff2");
    expect(css).toContain("fonts/zen-maru-gothic-700.woff2");
  });

  it("puts the backdrop behind translucent surfaces for glass themes", () => {
    const css = faceitCss(arctic, asset);
    expect(css).toContain('url("ext://bg/arctic.webp")');
    expect(css).toContain("blur(");
    expect(css).toMatch(/--f-surface-level-3: color-mix\(in srgb, var\(--tintit-surface\) \d+%, transparent\)/);
  });

  it("makes surfaces solid again inside overlays on see-through themes", () => {
    const css = faceitCss(arctic, asset);
    const dialog = css.slice(css.indexOf('[role="dialog"]'));
    expect(dialog).toContain("--f-surface-level-3: var(--tintit-surface);");
    expect(dialog).toContain("--f-common-overlay: var(--tintit-bg);");
  });

  it("keeps flat themes without a backdrop solid", () => {
    const css = faceitCss(contrast, asset);
    expect(css).not.toContain("html::before");
    expect(css).toContain("--f-surface-level-3: var(--tintit-surface);");
  });
});

describe("backdrop knobs", () => {
  const asset = (p: string) => `chrome-extension://x/${p}`;
  const glass = PRESETS.find((t) => t.style === "glass" && t.background)!;

  it("uses the theme's own blur and dim", () => {
    const css = faceitCss({ ...glass, blur: 8, dim: 60 }, asset);
    expect(css).toContain("filter: blur(8px)");
    expect(css).toContain("inset: -22px");
    expect(css).toMatch(/var\(--tintit-bg\) 60%/);
  });

  it("turns blur off at 0 and keeps defaults when unset", () => {
    expect(faceitCss({ ...glass, blur: 0 }, asset)).toContain("filter: none");
    expect(faceitCss(glass, asset)).toContain("filter: blur(22px)");
  });

  it("shows an uploaded image instead of the bundled photo, even without one", () => {
    const own = { ...glass, background: null };
    const css = faceitCss(own, asset, "data:image/webp;base64,AAAA");
    expect(css).toContain('url("data:image/webp;base64,AAAA")');
    expect(css).not.toContain("/bg/");
  });
});
