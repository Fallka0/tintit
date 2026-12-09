/**
 * A Tintit theme is pure data: a set of color tokens plus a few safe knobs.
 * Themes never carry raw CSS, so a theme from the public gallery cannot
 * inject selectors, url() loads or anything else beyond colors.
 */
export const THEME_SCHEMA_VERSION = 1 as const;

export const COLOR_TOKENS = [
  "bg", // page background
  "surface", // cards, panels
  "surfaceRaised", // hovered / elevated surfaces, inputs
  "border",
  "text",
  "textMuted",
  "accent", // primary brand color (buttons, links, highlights)
  "accentText", // text drawn on top of accent
  "win",
  "loss",
] as const;

export type ColorToken = (typeof COLOR_TOKENS)[number];

export interface Theme {
  schema: typeof THEME_SCHEMA_VERSION;
  id: string;
  name: string;
  author: string;
  colors: Record<ColorToken, string>;
  /** Corner radius in px, 0–24. */
  radius: number;
  /** Optional font family name (must be installed or a web-safe family). */
  font: string | null;
}

const HEX = /^#[0-9a-fA-F]{6}$/;
const ID = /^[a-z0-9][a-z0-9-]{1,47}$/;
const FONT = /^[A-Za-z0-9 -]{1,40}$/;
const NAME_MAX = 40;

export type ValidationResult =
  | { ok: true; theme: Theme }
  | { ok: false; errors: string[] };

function cleanText(value: unknown, field: string, max: number, errors: string[]): string {
  if (typeof value !== "string" || value.trim().length === 0) {
    errors.push(`${field} is required`);
    return "";
  }
  const v = value.trim();
  if (v.length > max) errors.push(`${field} must be at most ${max} characters`);
  if (/[<>{};]/.test(v)) errors.push(`${field} contains forbidden characters`);
  return v;
}

/** Validates untrusted input (gallery submissions, imports) into a Theme. */
export function validateTheme(input: unknown): ValidationResult {
  const errors: string[] = [];
  if (typeof input !== "object" || input === null) {
    return { ok: false, errors: ["theme must be an object"] };
  }
  const raw = input as Record<string, unknown>;

  if (raw.schema !== THEME_SCHEMA_VERSION) errors.push(`schema must be ${THEME_SCHEMA_VERSION}`);

  const id = typeof raw.id === "string" ? raw.id : "";
  if (!ID.test(id)) errors.push("id must be 2–48 chars of a-z, 0-9 and dashes");

  const name = cleanText(raw.name, "name", NAME_MAX, errors);
  const author = cleanText(raw.author, "author", NAME_MAX, errors);

  const colors = {} as Record<ColorToken, string>;
  const rawColors = (typeof raw.colors === "object" && raw.colors !== null
    ? raw.colors
    : {}) as Record<string, unknown>;
  for (const token of COLOR_TOKENS) {
    const c = rawColors[token];
    if (typeof c !== "string" || !HEX.test(c)) {
      errors.push(`colors.${token} must be a #rrggbb hex color`);
    } else {
      colors[token] = c.toLowerCase();
    }
  }

  const radius = raw.radius ?? 4;
  if (typeof radius !== "number" || !Number.isInteger(radius) || radius < 0 || radius > 24) {
    errors.push("radius must be an integer between 0 and 24");
  }

  const font = raw.font ?? null;
  if (font !== null && (typeof font !== "string" || !FONT.test(font))) {
    errors.push("font must be a plain font family name");
  }

  if (errors.length > 0) return { ok: false, errors };
  return {
    ok: true,
    theme: {
      schema: THEME_SCHEMA_VERSION,
      id,
      name,
      author,
      colors,
      radius: radius as number,
      font: font as string | null,
    },
  };
}
