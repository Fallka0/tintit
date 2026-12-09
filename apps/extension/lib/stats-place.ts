import type { MatchInsight, ProfileInsight } from "./insights-types";
import { myTeam } from "./stats-calc";
import { MARK, customizeBar, headToHead, historyCards, playerLine, profileCards } from "./stats-inline";
import { shown, type Hidden } from "./stats-modules";
import { pairPlayers } from "./stats-match";

// FACEIT's styled-components keep these name prefixes across builds (the hashes change).
const SEL = {
  name: '[class*="Nickname__Name"]',
  names: '[class*="NamesContainer"]',
  profileStack: '[class*="styles__MainContent"] [class*="styles__CardStack"]',
};

/** Puts (or keeps) a line under each player and the head-to-head box. Safe to call repeatedly. */
export interface Prefs {
  hidden: Hidden;
  save: (hidden: string[]) => void;
  hideAll: () => void;
}

export function placeMatch(m: MatchInsight, me: string, prefs: Prefs) {
  const names = [...document.querySelectorAll<HTMLElement>(SEL.name)].filter((el) => el.closest(SEL.names));
  if (names.length < 2) return;
  const map = m.maps[0] ?? null;
  const players = pairPlayers(names.map((n) => n.textContent ?? ""), m);
  names.forEach((el, i) => {
    const p = players[i];
    const box = el.closest<HTMLElement>(SEL.names)!;
    const mine = box.querySelector<HTMLElement>(`:scope > .${MARK}`);
    if (!p || !shown(prefs.hidden, "match.lines")) return mine?.remove();
    if (mine?.dataset.tintit === p.id) return;
    mine?.remove();
    box.append(playerLine(p, map));
  });

  // Customize bar and head to head: at the end of the column between the two rosters.
  if (document.querySelector(`.${MARK}.box`)) return;
  const a = names[0]!;
  const b = names[names.length - 1]!;
  let grid: HTMLElement | null = a.parentElement;
  while (grid && !grid.contains(b)) grid = grid.parentElement;
  if (!grid) return;
  const cols = [...grid.children].filter((c) => !c.contains(a) && !c.contains(b));
  const middle = cols.find((c) => (c as HTMLElement).offsetWidth > 150) as HTMLElement | undefined;
  if (!middle) return;
  const box = document.createElement("div");
  box.className = `${MARK} box`;
  box.append(customizeBar("match", prefs.hidden, prefs.save, prefs.hideAll));
  const h2h = headToHead(m, myTeam(m, me), prefs.hidden);
  if (h2h) box.append(h2h);
  middle.append(box);
}

/** Puts the customize bar and the chosen cards at the top of the profile's main column. */
export function placeProfile(p: ProfileInsight, prefs: Prefs) {
  if (document.querySelector(`.${MARK}.box`)) return;
  const stack = document.querySelector<HTMLElement>(SEL.profileStack);
  if (!stack) return;
  const box = document.createElement("section");
  box.className = `${MARK} box`;
  box.setAttribute("aria-label", "Tintit stats");
  box.append(customizeBar("profile", prefs.hidden, prefs.save, prefs.hideAll));
  const main = profileCards(p, prefs.hidden);
  const extra = historyCards(p, prefs.hidden);
  if (main) box.append(main);
  if (extra) box.append(extra);
  stack.prepend(box);
}
