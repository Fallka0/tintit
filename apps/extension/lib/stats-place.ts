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

/** The column between the two rosters in a match room. */
function matchColumn(): HTMLElement | null {
  const names = [...document.querySelectorAll<HTMLElement>(SEL.name)].filter((el) => el.closest(SEL.names));
  if (names.length < 2) return null;
  const a = names[0]!;
  const b = names[names.length - 1]!;
  let grid: HTMLElement | null = a.parentElement;
  while (grid && !grid.contains(b)) grid = grid.parentElement;
  if (!grid) return null;
  const cols = [...grid.children].filter((c) => !c.contains(a) && !c.contains(b));
  return (cols.find((c) => (c as HTMLElement).offsetWidth > 150) as HTMLElement | undefined) ?? null;
}

/** While stats load (or after they failed), a one-line note where the stats will go. */
export function placeStatus(page: "match" | "profile", text: string) {
  const existing = document.querySelector<HTMLElement>(`.${MARK}.box`);
  if (existing?.dataset.status === text) return;
  existing?.remove();
  const target = page === "match" ? matchColumn() : document.querySelector<HTMLElement>(SEL.profileStack);
  if (!target) return;
  const box = document.createElement("div");
  box.className = `${MARK} box`;
  box.dataset.status = text;
  const bar = document.createElement("div");
  bar.className = `${MARK} bar`;
  const label = document.createElement("span");
  label.className = "cap";
  label.textContent = text;
  bar.append(label);
  box.append(bar);
  if (page === "match") target.append(box);
  else target.prepend(box);
}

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
  const middle = matchColumn();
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
