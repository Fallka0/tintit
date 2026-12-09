/** The pieces of Tintit's stats that can be switched off one by one. */
export const MODULES = [
  { id: "match.lines", page: "match", label: "Form under each player" },
  { id: "match.h2h", page: "match", label: "Head to head" },
  { id: "match.maps", page: "match", label: "Map picks" },
  { id: "profile.overview", page: "profile", label: "Elo, K/D and recent results" },
  { id: "profile.maps", page: "profile", label: "Map table" },
  { id: "profile.time", page: "profile", label: "Time of day" },
  { id: "profile.mates", page: "profile", label: "Teammates" },
  { id: "profile.elo", page: "profile", label: "Your Elo over time" },
] as const;

export type ModuleId = (typeof MODULES)[number]["id"];
export type Hidden = ReadonlySet<string>;

export const PAGE_LABEL = { match: "Match rooms", profile: "Profiles" } as const;

export const shown = (hidden: Hidden, id: ModuleId) => !hidden.has(id);
