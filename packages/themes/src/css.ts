import { COLOR_TOKENS, type Theme } from "./schema";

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
  if (theme.font) lines.push(`  ${cssVar("font")}: "${theme.font}", system-ui, sans-serif;`);
  return `${scope} {\n${lines.join("\n")}\n}`;
}
