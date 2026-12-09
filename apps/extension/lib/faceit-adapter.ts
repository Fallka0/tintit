import { backdropDefaults, BLUR_MAX, cssVar, DIM_MAX, FONT_FAMILY, luminance, type FontId, type Theme, type ThemeStyle } from "@tintit/themes";

/**
 * Maps Tintit tokens onto FACEIT.
 *
 * FACEIT has its own design-token system: ~250 `--f-*` custom properties on
 * :root, used ~3,300 times across its CSS. We theme FACEIT by redefining those
 * semantic tokens in terms of Tintit's variables, not by targeting class names,
 * so FACEIT redesigns rarely break us.
 *
 * Older parts of the site are built with styled-components, which inline the
 * same token values as literal colors (e.g. rgb(255, 75, 0) for the primary
 * color). `rewriteLiteralColors` turns those literals back into `var(--f-*)`.
 * With no theme active the variables resolve to FACEIT's own values, so the
 * rewrite is visually a no-op.
 *
 * This file is the only place that knows about FACEIT internals.
 */

const v = (token: string) => `var(${cssVar(token)})`;
const mix = (a: string, pct: number, b = "transparent") => `color-mix(in srgb, ${a} ${pct}%, ${b})`;

/** Resolves a file bundled with the extension (bg/…, fonts/…) to a URL. */
export type AssetUrl = (path: string) => string;

/**
 * FACEIT token (without the `--f-` prefix) → value in terms of Tintit variables.
 *
 * `light`: light themes get a slightly darker deepest layer instead of near-black.
 * `see-through`: surfaces become translucent so a backdrop shows through
 * (alpha per layer; 100 = solid).
 */
export function faceitTokens(opts: { light?: boolean; alpha?: number[] } = {}): Record<string, string> {
  const deep = opts.light ? mix(v("bg"), 92, "black") : mix(v("bg"), 70, "black");
  const ink = opts.light ? v("text") : deep; // FACEIT's "black" scale
  const a = opts.alpha ?? [100, 100, 100, 100, 100];
  const layer = (value: string, i: number) => (a[i]! >= 100 ? value : mix(value, a[i]!));

  return {
    // Surfaces: level-0 deepest … level-4 highest
    "surface-level-0": layer(deep, 0),
    "surface-level-1": layer(v("bg"), 1),
    "surface-level-2": layer(mix(v("bg"), 50, v("surface")), 2),
    "surface-level-3": layer(v("surface"), 3),
    "surface-level-4": layer(v("surfaceRaised"), 4),

    // Near-black overlays and scrims
    "black-full": ink,
    "black-high": mix(ink, 88),
    "black-medium": mix(ink, 60),
    "black-low": mix(ink, 40),
    "black-disabled": mix(ink, 20),
    "common-overlay": mix(deep, 88),

    // Text scale
    "white-full": v("text"),
    "white-high": mix(v("text"), 60, v("textMuted")),
    "white-medium": v("textMuted"),
    "white-low": mix(v("textMuted"), 50, v("bg")),
    "white-disabled": v("border"),

    // Primary (brand) color
    "core-primary-enabled": v("accent"),
    "core-primary-active": v("accent"),
    "core-primary-hover": mix(v("accent"), 85, opts.light ? "black" : "white"),
    "core-primary-focused": mix(v("accent"), 85, opts.light ? "black" : "white"),
    "core-primary-low": mix(v("accent"), 8),
    "core-primary-medium": mix(v("accent"), 16),
    "core-primary-high": mix(v("accent"), 24),
    "focus-visible-outline": `1px solid ${v("accent")}`,
    "common-playing": v("accent"),

    // Secondary (neutral buttons, chips, dividers)
    "core-secondary-enabled": v("border"),
    "core-secondary-active": v("border"),
    "core-secondary-hover": mix(v("border"), 80, v("text")),
    "core-secondary-focused": mix(v("border"), 80, v("text")),
    "core-secondary-low": mix(v("border"), 8),
    "core-secondary-medium": mix(v("border"), 16),
    "core-secondary-high": mix(v("border"), 24),

    // Hover / press washes
    "interaction-enabled": mix(v("text"), 5),
    "interaction-active": mix(v("text"), 5),
    "interaction-focused": mix(v("text"), 8),
    "interaction-hover": mix(v("text"), 16),

    // Outcomes and status
    "common-outcome-win": v("win"),
    "common-success": v("win"),
    "common-online": v("win"),
    "common-outcome-loss": v("loss"),
    "common-error": v("loss"),
    "common-destructive": v("loss"),
    "common-busy": v("loss"),
  };
}

/** Kept for tests and simple callers: the flat, dark mapping. */
export const FACEIT_TOKENS = faceitTokens();

/** Bundled font files per font: [file, weight range]. Variable fonts have one file. */
const FONT_FILES: Record<FontId, [string, string][]> = {
  "familjen-grotesk": [["familjen-grotesk", "400 700"]],
  "jetbrains-mono": [["jetbrains-mono", "100 800"]],
  "zen-maru-gothic": [["zen-maru-gothic-500", "100 500"], ["zen-maru-gothic-700", "600 900"]],
};

/**
 * Things that float above the page: overlays, popovers, menus, tooltips and
 * FACEIT's floating widgets (voice, chat). They get solid surfaces.
 */
const FLOATING = [
  '[role="dialog"]', '[role="menu"]', '[role="listbox"]', '[role="tooltip"]',
  '[class*="_floater"]', '[class*="Popover"]', '[class*="Dropdown__"]', '[class*="Tooltip__Content"]',
].join(", ");

const clamp = (n: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, Math.round(n)));

/** Per-layer opacity (level-0 … level-4) for each style when a backdrop is shown. */
const SEE_THROUGH: Record<ThemeStyle, number[]> = {
  glass: [38, 30, 48, 58, 70],
  gradient: [70, 0, 92, 100, 100],
  flat: [88, 84, 100, 100, 100],
};

/**
 * CSS that applies a theme to FACEIT.
 *
 * FACEIT's font is only replaced when the theme names one. Overriding the font
 * token with a fallback like `inherit` drops some FACEIT pages (e.g. the login
 * screens) to the browser's default serif.
 */
export function faceitCss(theme?: Theme, asset?: AssetUrl, image?: string | null): string {
  const light = theme ? luminance(theme.colors.bg) > 0.4 : false;
  const style: ThemeStyle = theme?.style ?? "flat";
  // An uploaded image (data URL, kept in the browser) replaces the bundled photo.
  const photo = image ? image : theme?.background && asset ? asset(`bg/${theme.background}.webp`) : null;
  const backdrop = Boolean(photo) || style === "gradient";
  const tokens = faceitTokens({ light, alpha: backdrop ? SEE_THROUGH[style] : undefined });

  const entries = Object.entries(tokens);
  if (theme?.font) entries.push(["font-family", `var(${cssVar("font")})`]);
  // Doubled :root beats FACEIT's own :root rule regardless of load order.
  const out = [
    `:root:root {\n${entries.map(([name, value]) => `  --f-${name}: ${value};`).join("\n")}\n}`,
    `html { background-color: ${v("bg")} !important; }`,
    `body { background-color: ${backdrop ? "transparent" : v("bg")} !important; }`,
    `::selection { background: ${v("accent")}; color: ${v("accentText")}; }`,
    `* { scrollbar-color: ${v("border")} transparent; }`,
  ];

  // The profile card draws the nickname over the player's own banner image,
  // which stays dark whatever the theme: keep it white on light themes.
  if (light) out.push(`h1[class*="styles__Nickname"] { color: #fff !important; text-shadow: 0 1px 8px rgb(0 0 0 / 0.6); }`);

  if (theme?.font && asset) {
    const family = FONT_FAMILY[theme.font];
    out.unshift(...FONT_FILES[theme.font].map(([file, weight]) =>
      `@font-face { font-family: "${family}"; src: url("${asset(`fonts/${file}.woff2`)}") format("woff2"); font-weight: ${weight}; font-display: swap; }`));
  }

  // Overlays (a profile opened over another page, popovers) sit on top of the
  // page: with see-through surfaces the page below would show through them.
  // Inside a dialog the surfaces are solid again, and so is its own backdrop.
  if (backdrop) {
    const solid = faceitTokens({ light });
    const keep = Object.entries(solid).filter(([name]) => name.startsWith("surface-level-"));
    keep.push(["common-overlay", solid["surface-level-1"]!]);
    out.push(`${FLOATING} {\n${keep.map(([name, value]) => `  --f-${name}: ${value};`).join("\n")}\n}`);
  }

  if (backdrop && theme) {
    const layers: string[] = [];
    if (style === "gradient") {
      layers.push(`radial-gradient(90% 60% at 50% -10%, ${mix(v("accent"), 38)}, transparent 70%)`);
      layers.push(`radial-gradient(60% 50% at 100% 110%, ${mix(v("accent"), 16)}, transparent 70%)`);
    }
    // A wash of the theme background keeps text readable over any photo.
    const defaults = backdropDefaults(style);
    const wash = clamp(theme.dim ?? defaults.dim, 0, DIM_MAX);
    const blur = clamp(theme.blur ?? defaults.blur, 0, BLUR_MAX);
    layers.push(`linear-gradient(${mix(v("bg"), wash)}, ${mix(v("bg"), wash)})`);
    if (photo) layers.push(`url("${photo.replace(/["\\\n]/g, "")}") center / cover no-repeat`);
    // Blurring pulls in the edges, so the layer reaches past the viewport.
    const filter = photo && blur > 0 ? `blur(${blur}px) saturate(1.2)` : "none";
    const inset = filter === "none" ? 0 : -Math.ceil(blur * 2.75);
    out.push(
      `html::before { content: ""; position: fixed; inset: ${inset}px; z-index: -1; pointer-events: none; background: ${layers.join(", ")}; filter: ${filter}; }`,
    );
  }
  return out.join("\n");
}

/**
 * FACEIT's base token colors as they appear once styled-components resolve them
 * ("r,g,b" → token). Brand/rank colors are deliberately absent.
 */
const LITERALS: Record<string, string> = {
  "6,6,6": "surface-level-0",
  "18,18,18": "surface-level-1",
  "22,22,22": "surface-level-1",
  "29,29,29": "surface-level-2",
  "36,36,36": "surface-level-3",
  "46,46,46": "surface-level-4",
  "56,56,56": "core-secondary-enabled",
  "93,93,93": "white-low",
  "167,167,167": "white-medium",
  "204,204,204": "white-high",
  "241,241,241": "white-full",
  "255,75,0": "core-primary-enabled",
  "255,97,43": "core-primary-hover",
  "239,0,0": "common-error",
  "5,255,0": "common-success",
  // Match-history win/loss badges use their own green/red.
  "106,222,67": "common-outcome-win",
  "255,39,39": "common-outcome-loss",
};

const RGB = /rgba?\(\s*(\d+),\s*(\d+),\s*(\d+)(?:,\s*([\d.]+))?\s*\)/g;

/** Replaces FACEIT token literals in one CSS value with `var(--f-*)` references. */
export function rewriteValue(value: string): string {
  return value.replace(RGB, (match, r, g, b, a) => {
    const token = LITERALS[`${r},${g},${b}`];
    if (!token) return match;
    const ref = `var(--f-${token})`;
    if (a === undefined || Number(a) === 1) return ref;
    return `color-mix(in srgb, ${ref} ${Math.round(Number(a) * 100)}%, transparent)`;
  });
}

const processed = new WeakSet<CSSRule>();

function rewriteRules(rules: CSSRuleList) {
  for (const rule of Array.from(rules)) {
    if (processed.has(rule)) continue;
    processed.add(rule);
    if (rule instanceof CSSGroupingRule) {
      rewriteRules(rule.cssRules);
      continue;
    }
    if (!(rule instanceof CSSStyleRule)) continue;
    const { style } = rule;
    for (const prop of Array.from(style)) {
      if (prop.startsWith("--")) continue;
      const value = style.getPropertyValue(prop);
      if (!value.includes("rgb") || value.includes("var(")) continue;
      const next = rewriteValue(value);
      if (next !== value) style.setProperty(prop, next, style.getPropertyPriority(prop));
    }
  }
}

/**
 * Rewrites literal colors in same-origin stylesheets (styled-components inserts
 * its rules into <style data-styled>). Cross-origin CDN sheets are already
 * token-based and cannot be read anyway.
 */
export function rewriteLiteralColors(doc: Document = document) {
  for (const sheet of Array.from(doc.styleSheets)) {
    if (sheet.href) continue;
    try {
      rewriteRules(sheet.cssRules);
    } catch {
      // Inaccessible sheet; skip.
    }
  }
}

/**
 * Keeps rewriting as FACEIT renders. styled-components adds rules via
 * insertRule (no DOM mutation), but always alongside a render, so a throttled
 * pass after each DOM mutation batch catches them.
 */
export function watchLiteralColors(doc: Document = document): () => void {
  let queued = false;
  const run = () => {
    queued = false;
    rewriteLiteralColors(doc);
  };
  const schedule = () => {
    if (queued) return;
    queued = true;
    requestAnimationFrame(run);
  };
  const observer = new MutationObserver(schedule);
  observer.observe(doc.documentElement, { childList: true, subtree: true });
  schedule();
  return () => observer.disconnect();
}
