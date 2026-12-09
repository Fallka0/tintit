import { cssVar } from "@tintit/themes";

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

/** Darkest shade, used where FACEIT uses near-black (#060606). */
const deep = mix(v("bg"), 70, "black");

/** FACEIT token (without the `--f-` prefix) → value in terms of Tintit variables. */
export const FACEIT_TOKENS: Record<string, string> = {
  // Surfaces: level-0 darkest … level-4 lightest
  "surface-level-0": deep,
  "surface-level-1": v("bg"),
  "surface-level-2": mix(v("bg"), 50, v("surface")),
  "surface-level-3": v("surface"),
  "surface-level-4": v("surfaceRaised"),

  // Near-black overlays and scrims
  "black-full": deep,
  "black-high": mix(deep, 88),
  "black-medium": mix(deep, 60),
  "black-low": mix(deep, 40),
  "black-disabled": mix(deep, 20),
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
  "core-primary-hover": mix(v("accent"), 85, "white"),
  "core-primary-focused": mix(v("accent"), 85, "white"),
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

/**
 * CSS that applies the active Tintit variables to FACEIT.
 *
 * FACEIT's font is only replaced when the theme names one. Overriding the font
 * token with a fallback like `inherit` drops some FACEIT pages (e.g. the login
 * screens) to the browser's default serif.
 */
export function faceitCss(opts: { font?: boolean } = {}): string {
  const entries = Object.entries(FACEIT_TOKENS);
  if (opts.font) entries.push(["font-family", `var(${cssVar("font")})`]);
  // Doubled :root beats FACEIT's own :root rule regardless of load order.
  const tokens = entries.map(([name, value]) => `  --f-${name}: ${value};`).join("\n");
  return `:root:root {\n${tokens}\n}
html, body { background-color: ${v("bg")} !important; }
::selection { background: ${v("accent")}; color: ${v("accentText")}; }
* { scrollbar-color: ${v("border")} transparent; }`;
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
