import { PRESETS } from "@tintit/themes";

/**
 * Messages the Tintit website may send to the extension. The site can only
 * pick one of the built-in presets by id; it can never send theme data.
 */
export interface SetThemeMessage {
  type: "tintit:set-theme";
  id: string;
}

export function parseSiteMessage(data: unknown): SetThemeMessage | null {
  if (typeof data !== "object" || data === null) return null;
  const msg = data as Record<string, unknown>;
  if (msg.type !== "tintit:set-theme" || typeof msg.id !== "string") return null;
  if (!PRESETS.some((p) => p.id === msg.id)) return null;
  return { type: "tintit:set-theme", id: msg.id };
}
