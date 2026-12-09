import { cssVar as v } from "@tintit/themes";

/**
 * Maps Tintit tokens onto FACEIT's DOM.
 *
 * This is the only file that knows FACEIT's markup. When FACEIT ships a
 * redesign, fixes go here. Prefer stable hooks (element types, ARIA roles,
 * data-* attributes, FACEIT's own CSS variables) over hashed class names.
 *
 * TODO: the rules below are a conservative baseline (page chrome only).
 * Map the real components (nav, match room, profile, lobby) against the live
 * site; see the "Map FACEIT DOM" issue.
 */
export const FACEIT_RULES = /* css */ `
html, body {
  background-color: var(${v("bg")}) !important;
  color: var(${v("text")});
  font-family: var(${v("font")}, inherit);
}
::selection {
  background: var(${v("accent")});
  color: var(${v("accentText")});
}
* {
  scrollbar-color: var(${v("border")}) var(${v("bg")});
}
`;
