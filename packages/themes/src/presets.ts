import type { Theme } from "./schema";

const base = { schema: 1, author: "Tintit" } as const;

export const PRESETS: Theme[] = [
  {
    ...base, id: "midnight", name: "Midnight", radius: 6,
    style: "glass", background: "midnight", font: null,
    colors: {
      bg: "#0a0d14", surface: "#121826", surfaceRaised: "#1a2233", border: "#26314a",
      text: "#e8ecf4", textMuted: "#8f9bb3", accent: "#3d6df2", accentText: "#ffffff",
      win: "#3ddc97", loss: "#ff5c74",
    },
  },
  {
    ...base, id: "arctic", name: "Arctic", radius: 8,
    style: "glass", background: "arctic", font: "familjen-grotesk",
    colors: {
      bg: "#1b2230", surface: "#252e3d", surfaceRaised: "#323c4e", border: "#435066",
      text: "#eef3f8", textMuted: "#a6b2c4", accent: "#4f7cb0", accentText: "#eef3f8",
      win: "#9fd4a6", loss: "#e07a84",
    },
  },
  {
    ...base, id: "ember", name: "Ember", radius: 4,
    style: "gradient", background: "ember", font: "familjen-grotesk",
    colors: {
      bg: "#130c09", surface: "#1f1511", surfaceRaised: "#2c1d17", border: "#3e2a21",
      text: "#f6ebe3", textMuted: "#b8a090", accent: "#c94f0c", accentText: "#ffffff",
      win: "#86dc97", loss: "#ff5a4d",
    },
  },
  {
    ...base, id: "forest", name: "Forest", radius: 6,
    style: "glass", background: "forest", font: null,
    colors: {
      bg: "#0c130f", surface: "#142019", surfaceRaised: "#1c2b22", border: "#2a3e31",
      text: "#e5f0e8", textMuted: "#92ab9a", accent: "#17803f", accentText: "#ffffff",
      win: "#5be08f", loss: "#f87171",
    },
  },
  {
    ...base, id: "sakura", name: "Sakura", radius: 12,
    style: "glass", background: "sakura", font: "zen-maru-gothic",
    colors: {
      bg: "#1a1116", surface: "#261920", surfaceRaised: "#34232c", border: "#4a313d",
      text: "#fdf0f5", textMuted: "#c9a7b5", accent: "#c13d6c", accentText: "#ffffff",
      win: "#94dbb0", loss: "#ff7d8e",
    },
  },
  {
    ...base, id: "mono", name: "Mono", radius: 0,
    style: "flat", background: "mono", font: "jetbrains-mono",
    colors: {
      bg: "#0b0b0b", surface: "#151515", surfaceRaised: "#202020", border: "#333333",
      text: "#f2f2f2", textMuted: "#9a9a9a", accent: "#5a5a5a", accentText: "#f2f2f2",
      win: "#e6e6e6", loss: "#7a7a7a",
    },
  },
  {
    ...base, id: "dusk", name: "Dusk", radius: 8,
    style: "gradient", background: "dusk", font: "familjen-grotesk",
    colors: {
      bg: "#140f1f", surface: "#1e172e", surfaceRaised: "#2a2040", border: "#3c2e5a",
      text: "#f2ecfb", textMuted: "#ad9fc8", accent: "#7046d6", accentText: "#ffffff",
      win: "#72e5b8", loss: "#ff6e8e",
    },
  },
  {
    ...base, id: "lagoon", name: "Lagoon", radius: 10,
    style: "glass", background: "lagoon", font: null,
    colors: {
      bg: "#061518", surface: "#0c2226", surfaceRaised: "#133035", border: "#1f4449",
      text: "#e6f8f6", textMuted: "#8cbcb6", accent: "#0e7c84", accentText: "#ffffff",
      win: "#61e8ab", loss: "#ff7d6d",
    },
  },
  {
    ...base, id: "neon", name: "Neon", radius: 2,
    style: "gradient", background: null, font: "jetbrains-mono",
    colors: {
      bg: "#07060b", surface: "#110e1a", surfaceRaised: "#1a1528", border: "#2e2445",
      text: "#f8f4ff", textMuted: "#ab9fcb", accent: "#d1127f", accentText: "#ffffff",
      win: "#00f0c8", loss: "#ff4d6d",
    },
  },
  {
    ...base, id: "contrast", name: "Contrast", radius: 4,
    style: "flat", background: null, font: null,
    colors: {
      bg: "#000000", surface: "#0e0e0e", surfaceRaised: "#1c1c1c", border: "#6b6b6b",
      text: "#ffffff", textMuted: "#d4d4d4", accent: "#0046c0", accentText: "#ffffff",
      win: "#3cf08c", loss: "#ff6b6b",
    },
  },
  {
    ...base, id: "paper", name: "Paper", radius: 6,
    style: "flat", background: null, font: "familjen-grotesk",
    colors: {
      bg: "#f2eee5", surface: "#fbf8f2", surfaceRaised: "#ffffff", border: "#d6cdbd",
      text: "#1c1a17", textMuted: "#5d584e", accent: "#e39a2d", accentText: "#1c1a17",
      win: "#15803d", loss: "#b91c1c",
    },
  },
];
