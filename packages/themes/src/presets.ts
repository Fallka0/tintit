import type { Theme } from "./schema";

const base = { schema: 1, author: "Tintit", font: null } as const;

export const PRESETS: Theme[] = [
  {
    ...base,
    id: "midnight",
    name: "Midnight",
    radius: 6,
    colors: {
      bg: "#0b0e14", surface: "#131823", surfaceRaised: "#1b2230", border: "#262f40",
      text: "#e6e9ef", textMuted: "#8a93a6", accent: "#3f6fe0", accentText: "#ffffff",
      win: "#3ecf8e", loss: "#ff5c6c",
    },
  },
  {
    ...base,
    id: "arctic",
    name: "Arctic",
    radius: 8,
    colors: {
      bg: "#242933", surface: "#2e3440", surfaceRaised: "#3b4252", border: "#434c5e",
      text: "#eceff4", textMuted: "#a3abbd", accent: "#5e81ac", accentText: "#eceff4",
      win: "#a3be8c", loss: "#bf616a",
    },
  },
  {
    ...base,
    id: "ember",
    name: "Ember",
    radius: 4,
    colors: {
      bg: "#120d0b", surface: "#1d1512", surfaceRaised: "#2a1e19", border: "#3a2a22",
      text: "#f4e9e2", textMuted: "#b09a8c", accent: "#d9540b", accentText: "#ffffff",
      win: "#7bd88f", loss: "#ff4d4d",
    },
  },
  {
    ...base,
    id: "forest",
    name: "Forest",
    radius: 6,
    colors: {
      bg: "#0d1410", surface: "#142019", surfaceRaised: "#1c2b22", border: "#27392d",
      text: "#e3efe6", textMuted: "#8fa898", accent: "#15803d", accentText: "#ffffff",
      win: "#4ade80", loss: "#f87171",
    },
  },
  {
    ...base,
    id: "mono",
    name: "Mono",
    radius: 0,
    colors: {
      bg: "#0a0a0a", surface: "#141414", surfaceRaised: "#1f1f1f", border: "#2e2e2e",
      text: "#f2f2f2", textMuted: "#8c8c8c", accent: "#5c5c5c", accentText: "#f2f2f2",
      win: "#d4d4d4", loss: "#737373",
    },
  },
  {
    ...base,
    id: "sakura",
    name: "Sakura",
    radius: 8,
    colors: {
      bg: "#1a1216", surface: "#251a20", surfaceRaised: "#33242c", border: "#46313c",
      text: "#fbeef3", textMuted: "#c4a5b2", accent: "#c4416f", accentText: "#ffffff",
      win: "#8fd6a8", loss: "#ff7a8a",
    },
  },
  {
    ...base,
    id: "dusk",
    name: "Dusk",
    radius: 6,
    colors: {
      bg: "#15111f", surface: "#1e182c", surfaceRaised: "#2a213d", border: "#3a2e54",
      text: "#efeaf9", textMuted: "#a99fc2", accent: "#6d4bd1", accentText: "#ffffff",
      win: "#6fe3b4", loss: "#ff6b8b",
    },
  },
  {
    ...base,
    id: "lagoon",
    name: "Lagoon",
    radius: 10,
    colors: {
      bg: "#071618", surface: "#0d2225", surfaceRaised: "#143034", border: "#1f4246",
      text: "#e4f7f5", textMuted: "#8ab8b3", accent: "#0f7f86", accentText: "#ffffff",
      win: "#5ee6a8", loss: "#ff7b6b",
    },
  },
];
