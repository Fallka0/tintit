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

/** Backdrops that ship inside the extension. Themes pick one by id, never by URL. */
export const BACKGROUNDS = [
  "midnight", "arctic", "ember", "forest", "mono", "sakura", "dusk", "lagoon",
] as const;
export type BackgroundId = (typeof BACKGROUNDS)[number];

/** Typefaces that ship inside the extension. */
export const FONTS = ["familjen-grotesk", "jetbrains-mono", "zen-maru-gothic"] as const;
export type FontId = (typeof FONTS)[number];

/**
 * How surfaces are drawn:
 * - flat: solid colours (FACEIT's own look)
 * - glass: translucent panels over a blurred backdrop
 * - gradient: solid panels on a page lit by the accent
 */
export const STYLES = ["flat", "glass", "gradient"] as const;
export type ThemeStyle = (typeof STYLES)[number];

export interface Theme {
  schema: typeof THEME_SCHEMA_VERSION;
  id: string;
  name: string;
  author: string;
  colors: Record<ColorToken, string>;
  /** Corner radius in px, 0–24. */
  radius: number;
  /** A bundled typeface, or null to keep FACEIT's. */
  font: FontId | null;
  /** Surface treatment. Defaults to flat. */
  style: ThemeStyle;
  /** A bundled backdrop photo, or null for none. */
  background: BackgroundId | null;
  /** Backdrop blur in px (0–40); unset = the style's default. */
  blur?: number | null;
  /** How much the theme colour covers the photo, in % (0–95); unset = the style's default. */
  dim?: number | null;
}

export const BLUR_MAX = 40;
export const DIM_MAX = 95;

/** What a style does with a photo when the theme doesn't say. */
export function backdropDefaults(style: ThemeStyle): { blur: number; dim: number } {
  return style === "glass" ? { blur: 22, dim: 34 } : style === "gradient" ? { blur: 0, dim: 80 } : { blur: 0, dim: 86 };
}

const HEX = /^#[0-9a-fA-F]{6}$/;
const ID = /^[a-z0-9][a-z0-9-]{1,47}$/;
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
  if (font !== null && !(FONTS as readonly unknown[]).includes(font)) {
    errors.push(`font must be null or one of: ${FONTS.join(", ")}`);
  }

  const style = raw.style ?? "flat";
  if (!(STYLES as readonly unknown[]).includes(style)) {
    errors.push(`style must be one of: ${STYLES.join(", ")}`);
  }

  const background = raw.background ?? null;
  if (background !== null && !(BACKGROUNDS as readonly unknown[]).includes(background)) {
    errors.push(`background must be null or one of: ${BACKGROUNDS.join(", ")}`);
  }

  const knob = (key: "blur" | "dim", max: number) => {
    const value = raw[key] ?? null;
    if (value !== null && (typeof value !== "number" || !Number.isInteger(value) || value < 0 || value > max)) {
      errors.push(`${key} must be null or an integer between 0 and ${max}`);
    }
    return value as number | null;
  };
  const blur = knob("blur", BLUR_MAX);
  const dim = knob("dim", DIM_MAX);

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
      font: font as FontId | null,
      style: style as ThemeStyle,
      background: background as BackgroundId | null,
      ...(blur !== null ? { blur } : {}),
      ...(dim !== null ? { dim } : {}),
    },
  };
}
