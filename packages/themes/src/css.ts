import { COLOR_TOKENS, type FontId, type Theme } from "./schema";

/** CSS family names of the bundled fonts. */
export const FONT_FAMILY: Record<FontId, string> = {
  "familjen-grotesk": "Tintit Familjen Grotesk",
  "jetbrains-mono": "Tintit JetBrains Mono",
  "zen-maru-gothic": "Tintit Zen Maru Gothic",
};

const kebab = (s: string) => s.replace(/[A-Z]/g, (m) => `-${m.toLowerCase()}`);

/** CSS custom property name for a token, e.g. surfaceRaised -> --tintit-surface-raised */
export const cssVar = (token: string) => `--tintit-${kebab(token)}`;

/**
 * Turns a (validated) theme into a block of CSS custom properties.
 * Site adapters reference these variables; this function never emits selectors
 * other than the given scope.
 */
export function themeToVars(theme: Theme, scope = ":root"): string {
  const lines = COLOR_TOKENS.map((t) => `  ${cssVar(t)}: ${theme.colors[t]};`);
  lines.push(`  ${cssVar("radius")}: ${theme.radius}px;`);
  if (theme.font) lines.push(`  ${cssVar("font")}: "${FONT_FAMILY[theme.font]}", system-ui, sans-serif;`);
  return `${scope} {\n${lines.join("\n")}\n}`;
}
