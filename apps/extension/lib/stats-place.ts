import type { MatchInsight, ProfileInsight } from "./insights-types";
import { myTeam } from "./stats-calc";
import { MARK, headToHead, historyCards, playerLine, profileCards } from "./stats-inline";
import { pairPlayers } from "./stats-match";

// FACEIT's styled-components keep these name prefixes across builds (the hashes change).
const SEL = {
  name: '[class*="Nickname__Name"]',
  names: '[class*="NamesContainer"]',
  profileStack: '[class*="styles__MainContent"] [class*="styles__CardStack"]',
};

/** Puts (or keeps) a line under each player and the head-to-head box. Safe to call repeatedly. */
export function placeMatch(m: MatchInsight, me = "") {
  const names = [...document.querySelectorAll<HTMLElement>(SEL.name)].filter((el) => el.closest(SEL.names));
  if (names.length < 2) return;
  const map = m.maps[0] ?? null;
  const players = pairPlayers(names.map((n) => n.textContent ?? ""), m);
  names.forEach((el, i) => {
    const p = players[i];
    const box = el.closest<HTMLElement>(SEL.names)!;
    const mine = box.querySelector<HTMLElement>(`:scope > .${MARK}`);
    if (!p) return mine?.remove();
    if (mine?.dataset.tintit === p.id) return;
    mine?.remove();
    box.append(playerLine(p, map));
  });

  // Head to head: at the end of the column between the two rosters.
  if (document.querySelector(`.${MARK}.h2h`)) return;
  const a = names[0]!;
  const b = names[names.length - 1]!;
  let grid: HTMLElement | null = a.parentElement;
  while (grid && !grid.contains(b)) grid = grid.parentElement;
  if (!grid) return;
  const cols = [...grid.children].filter((c) => !c.contains(a) && !c.contains(b));
  const middle = cols.find((c) => (c as HTMLElement).offsetWidth > 150) as HTMLElement | undefined;
  middle?.append(headToHead(m, myTeam(m, me)));
}

/** Puts the two cards at the top of the profile's main column. */
export function placeProfile(p: ProfileInsight) {
  if (document.querySelector(`.${MARK}.profile`)) return;
  const stack = document.querySelector<HTMLElement>(SEL.profileStack);
  if (!stack) return;
  const extra = historyCards(p);
  if (extra) stack.prepend(extra);
  stack.prepend(profileCards(p));
}
