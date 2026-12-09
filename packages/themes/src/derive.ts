import { contrastRatio, luminance } from "./contrast";
import type { Theme } from "./schema";

/** Mixes two #rrggbb colours; `t` = share of `b` (0–1). */
export function mixHex(a: string, b: string, t: number): string {
  const ch = (hex: string, i: number) => Number.parseInt(hex.slice(i, i + 2), 16);
  return (
    "#" +
    [1, 3, 5]
      .map((i) => Math.round(ch(a, i) * (1 - t) + ch(b, i) * t))
      .map((v) => v.toString(16).padStart(2, "0"))
      .join("")
  );
}

export const isLight = (bg: string) => luminance(bg) > 0.4;

/**
 * A full palette from the three colours people pick: background, accent and
 * text. Panels, borders and muted text follow the background so FACEIT stays
 * consistent; win/loss keep readable defaults unless given.
 */
export function deriveColors(pick: { bg: string; accent: string; text: string; win?: string; loss?: string }): Theme["colors"] {
  const light = isLight(pick.bg);
  const lift = "#ffffff";
  const sink = light ? "#000000" : "#ffffff";
  return {
    bg: pick.bg,
    surface: light ? mixHex(pick.bg, lift, 0.55) : mixHex(pick.bg, lift, 0.05),
    surfaceRaised: light ? "#ffffff" : mixHex(pick.bg, lift, 0.1),
    border: light ? mixHex(pick.bg, sink, 0.14) : mixHex(pick.bg, sink, 0.18),
    text: pick.text,
    textMuted: mixHex(pick.text, pick.bg, light ? 0.38 : 0.4),
    accent: pick.accent,
    accentText: contrastRatio(pick.accent, "#ffffff") >= contrastRatio(pick.accent, "#111111") ? "#ffffff" : "#111111",
    win: pick.win ?? (light ? "#15803d" : "#4fd18b"),
    loss: pick.loss ?? (light ? "#b91c1c" : "#ff6b7d"),
  };
}

export interface ContrastCheck {
  label: string;
  ratio: number;
  need: number;
  ok: boolean;
}

/** The same readability rules the built-in themes are held to. */
export function contrastChecks(c: Theme["colors"]): ContrastCheck[] {
  const check = (label: string, a: string, b: string, need: number) => {
    const ratio = contrastRatio(a, b);
    return { label, ratio, need, ok: ratio >= need };
  };
  return [
    check("Text on background", c.text, c.bg, 7),
    check("Muted text on panels", c.textMuted, c.surface, 4.5),
    // FACEIT writes the normal text colour on its main buttons.
    check("Text on accent buttons", c.text, c.accent, 3),
  ];
}
