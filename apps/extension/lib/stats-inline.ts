import type { MatchInsight, PlayerInsight, ProfileInsight, RecentMatch } from "./insights-types";
import { byDaypart, regulars, vetoRows } from "./stats-calc";

/**
 * Tintit's stats, drawn inside FACEIT's own page ("quiet" design): one line
 * under each player in a match room, a head-to-head box, and two cards on
 * profiles. Plain text in the theme's colours; colour only marks wins,
 * losses and a clearly high or low K/D.
 *
 * Everything we add carries the `tintit-st` class and is styled by one
 * scoped stylesheet, so FACEIT's CSS doesn't change it and ours can't leak.
 */

export const MARK = "tintit-st";

const v = (name: string, fallback: string) => `var(--tintit-${name}, ${fallback})`;
const C = {
  text: v("text", "#e8ecf4"),
  muted: v("text-muted", "#8a93a6"),
  border: v("border", "#2a2f3a"),
  surface: v("surface", "#16181d"),
  win: `color-mix(in srgb, ${v("win", "#4fbf8c")} 80%, ${v("text-muted", "#8a93a6")})`,
  loss: `color-mix(in srgb, ${v("loss", "#e0697a")} 80%, ${v("text-muted", "#8a93a6")})`,
};

export const CSS = `
.${MARK} { all: revert; box-sizing: border-box; font: inherit; color: ${C.text}; font-variant-numeric: tabular-nums; letter-spacing: normal; text-transform: none; }
.${MARK} * { box-sizing: border-box; }
.${MARK}.line { display: flex; align-items: center; gap: 8px; margin-top: 4px; font-size: 12px; container-type: inline-size; width: 100%; line-height: 16px; color: ${C.muted}; white-space: nowrap; }
.${MARK} b { font-weight: 500; color: ${C.text}; }
/* FACEIT clips the name column at 140–185px depending on badges: drop words before numbers. */
@container (max-width: 168px) { .${MARK} .mapname { display: none; } }
@container (max-width: 128px) { .${MARK} .unit { display: none; } }
.${MARK} .w, .${MARK}.w { color: ${C.win}; } .${MARK} .l { color: ${C.loss}; }
.${MARK} .ticks { display: inline-flex; gap: 3px; align-items: center; }
.${MARK} .ticks i { display: block; width: 3px; height: 10px; background: ${C.border}; }
.${MARK} .ticks i.w { background: ${C.win}; } .${MARK} .ticks i.l { background: ${C.loss}; }
.${MARK} .cap { font-size: 10.5px; letter-spacing: .08em; text-transform: uppercase; color: ${C.muted}; font-weight: 500; }
.${MARK}.h2h { margin-top: 12px; padding: 14px 16px; background: ${C.surface}; border-radius: 4px; }
.${MARK}.h2h .row { display: grid; grid-template-columns: 1fr auto 1fr; padding: 7px 0; border-top: 1px solid ${C.border}; font-size: 13px; }
.${MARK}.h2h .row span:last-child { text-align: right; }
.${MARK}.h2h .row em { font-style: normal; font-size: 12px; color: ${C.muted}; }
.${MARK}.h2h .dim { color: ${C.muted}; }
.${MARK} .veto { margin-top: 12px; }
.${MARK} .vh { display: flex; justify-content: space-between; padding-bottom: 6px; }
.${MARK} .vr { display: grid; grid-template-columns: 1fr auto 96px; gap: 10px; padding: 6px 0; border-top: 1px solid ${C.border}; font-size: 13px; }
.${MARK} .vr span:last-child { text-align: right; font-size: 12px; }
.${MARK} .vr.on span:first-child::after { content: " · played"; color: ${C.muted}; font-size: 11px; }
.${MARK}.history { display: grid; grid-template-columns: 1fr 1fr 1fr; gap: 12px; margin-top: 12px; }
.${MARK} .hrow { display: grid; grid-template-columns: 1fr 1fr 76px; gap: 10px; align-items: center; padding: 8px 0; border-top: 1px solid ${C.border}; font-size: 13px; }
.${MARK} .hrow > span:last-child { text-align: right; white-space: nowrap; }
.${MARK} .hrow .bar { height: 2px; background: ${C.border}; } .${MARK} .hrow .bar i { display: block; height: 2px; background: ${C.text}; opacity: .7; }
.${MARK} .note { color: ${C.muted}; font-size: 12px; margin: 10px 0 0; }
.${MARK}.profile { display: grid; grid-template-columns: minmax(300px, 360px) 1fr; gap: 12px; }
.${MARK} .card { background: ${C.surface}; border-radius: 4px; padding: 18px 20px; min-width: 0; }
.${MARK} .head { display: flex; justify-content: space-between; align-items: center; }
.${MARK} .elo { display: flex; gap: 10px; align-items: center; }
.${MARK} .elo b { font-size: 26px; line-height: 1; }
.${MARK} .stats { display: grid; grid-template-columns: repeat(4, 1fr); gap: 8px; margin: 18px 0 16px; }
.${MARK} .stats b { display: block; font-size: 20px; margin-top: 3px; }
.${MARK} .sub { display: flex; justify-content: space-between; margin: 14px 0 6px; }
.${MARK} svg { display: block; overflow: visible; }
.${MARK} .strip { display: flex; gap: 3px; }
.${MARK} .strip i { display: block; flex: 1; max-width: 6px; height: 14px; background: ${C.border}; }
.${MARK} .strip i.w { background: ${C.win}; } .${MARK} .strip i.l { background: ${C.loss}; }
.${MARK} table { width: 100%; border-collapse: collapse; font-size: 13px; }
.${MARK} th { text-align: right; padding: 0 0 6px; }
.${MARK} th:first-child, .${MARK} td:first-child { text-align: left; }
.${MARK} td { text-align: right; padding: 9px 0 9px 12px; border-top: 1px solid ${C.border}; white-space: nowrap; }
.${MARK} td:first-child { padding-left: 0; }
.${MARK} td.bar { width: 40%; }
.${MARK} td.bar div { height: 2px; background: ${C.border}; }
.${MARK} td.bar div i { display: block; height: 2px; background: ${C.text}; opacity: .7; }
.${MARK} .m { color: ${C.muted}; }
`;

type Child = Node | string | null | undefined | false;
function h(tag: string, cls = "", ...children: Child[]): HTMLElement {
  const el = document.createElement(tag);
  if (cls) el.className = cls;
  for (const c of children) if (c !== null && c !== undefined && c !== false) el.append(c);
  return el;
}
const fmt = (x: number | null | undefined, d = 0) => (x === null || x === undefined ? "–" : x.toFixed(d));
const kdClass = (k: number | null | undefined) => (k == null ? "" : k >= 1.15 ? "w" : k < 0.9 ? "l" : "");
const wl = (m: RecentMatch) => (m.win ? "w" : m.win === false ? "l" : "");

function ticks(recent: RecentMatch[], n: number, cls = "ticks") {
  const box = h("span", cls);
  box.setAttribute("aria-label", `Last ${Math.min(n, recent.length)}: ` + recent.slice(0, n).map((m) => (m.win ? "W" : m.win === false ? "L" : "?")).join(" "));
  for (const m of recent.slice(0, n)) box.append(h("i", wl(m)));
  return box;
}

/** FACEIT-like level gauge: 10 thin segments on an open ring, neutral colours. */
function gauge(level: number | null, size = 24) {
  const ns = "http://www.w3.org/2000/svg";
  const svg = document.createElementNS(ns, "svg");
  svg.setAttribute("width", String(size));
  svg.setAttribute("height", String(size));
  svg.setAttribute("viewBox", "0 0 22 22");
  svg.setAttribute("aria-label", level ? `Level ${level}` : "Level unknown");
  const r = 8.5;
  for (let i = 0; i < 10; i++) {
    const a0 = (-200 + i * 22 + 2) * (Math.PI / 180);
    const a1 = (-200 + i * 22 + 20) * (Math.PI / 180);
    const p = document.createElementNS(ns, "path");
    p.setAttribute("d", `M${11 + r * Math.cos(a0)},${11 + r * Math.sin(a0)} A${r},${r} 0 0 1 ${11 + r * Math.cos(a1)},${11 + r * Math.sin(a1)}`);
    p.setAttribute("fill", "none");
    p.setAttribute("stroke-width", "1.6");
    p.setAttribute("stroke", level && i < level ? C.text : C.border);
    svg.append(p);
  }
  const t = document.createElementNS(ns, "text");
  t.setAttribute("x", "11");
  t.setAttribute("y", "14.2");
  t.setAttribute("text-anchor", "middle");
  t.setAttribute("font-size", "8");
  t.setAttribute("font-weight", "600");
  t.setAttribute("fill", C.text);
  t.textContent = level ? String(level) : "?";
  svg.append(t);
  return svg;
}

/** K/D per match as a thin line, oldest left, with a dashed 1.00 line. */
function kdLine(recent: RecentMatch[], width = 320, height = 60) {
  const pts = recent.slice(0, 14).map((m) => m.kd ?? null).reverse().filter((x): x is number => x !== null);
  const ns = "http://www.w3.org/2000/svg";
  const svg = document.createElementNS(ns, "svg");
  svg.setAttribute("viewBox", `0 0 ${width} ${height}`);
  svg.setAttribute("width", "100%");
  svg.setAttribute("height", String(height));
  svg.setAttribute("preserveAspectRatio", "none");
  if (pts.length < 2) return svg;
  const lo = Math.min(...pts, 1) - 0.1;
  const hi = Math.max(...pts, 1) + 0.1;
  const y = (k: number) => height - 4 - ((k - lo) / (hi - lo)) * (height - 8);
  const base = document.createElementNS(ns, "line");
  base.setAttribute("x1", "0");
  base.setAttribute("x2", String(width));
  base.setAttribute("y1", String(y(1)));
  base.setAttribute("y2", String(y(1)));
  base.setAttribute("stroke", C.border);
  base.setAttribute("stroke-dasharray", "3 4");
  base.setAttribute("vector-effect", "non-scaling-stroke");
  const path = document.createElementNS(ns, "path");
  path.setAttribute("d", pts.map((k, i) => `${i ? "L" : "M"}${((i * width) / (pts.length - 1)).toFixed(1)},${y(k).toFixed(1)}`).join(" "));
  path.setAttribute("fill", "none");
  path.setAttribute("stroke", C.text);
  path.setAttribute("stroke-width", "1.5");
  path.setAttribute("stroke-linejoin", "round");
  path.setAttribute("vector-effect", "non-scaling-stroke");
  svg.append(base, path);
  return svg;
}

/** The line under a player's name in the match room. FACEIT already shows Elo and level. */
export function playerLine(p: PlayerInsight, map: string | null): HTMLElement {
  const line = h("div", `${MARK} line`);
  line.dataset.tintit = p.id;
  if (p.missing) {
    line.append("–");
    line.title = "FACEIT didn't send this player's stats. Reload to try again.";
    return line;
  }
  if (!p.recent.length) {
    line.append("No CS2 matches yet");
    return line;
  }
  line.append(ticks(p.recent, 5));
  line.append(h("span", "", h("b", kdClass(p.form?.kd), fmt(p.form?.kd, 2)), h("span", "unit", " K/D")));
  const onMap = map ? p.maps.find((m) => m.map === map) : undefined;
  if (map) {
    const cell = h("span", "", onMap ? h("b", "", `${onMap.winRate}%`) : "–", h("span", "mapname", ` ${map}`));
    cell.title = onMap ? `${onMap.winRate}% won in ${onMap.matches} matches on ${map}` : `No matches on ${map}`;
    line.append(cell);
  }
  line.title ||= `Last 5, K/D over the last 10 matches${map ? `, win rate on ${map}` : ""}`;
  return line;
}

/** Team-against-team numbers for the middle column. */
export function headToHead(data: MatchInsight, mine: number | null = null): HTMLElement {
  const map = data.maps[0] ?? null;
  const team = (i: number) => {
    const ps = data.teams[i]?.players ?? [];
    const mean = (xs: (number | null | undefined)[]) => {
      const ok = xs.filter((x): x is number => typeof x === "number");
      return ok.length ? ok.reduce((a, b) => a + b, 0) / ok.length : null;
    };
    let won = 0;
    let played = 0;
    for (const p of ps) {
      const m = map ? p.maps.find((x) => x.map === map) : undefined;
      if (m) {
        won += (m.winRate / 100) * m.matches;
        played += m.matches;
      }
    }
    return { elo: mean(ps.map((p) => p.elo)), kd: mean(ps.map((p) => p.form?.kd)), map: played ? (won / played) * 100 : null };
  };
  const a = team(0);
  const b = team(1);
  const box = h("div", `${MARK} h2h`, h("div", "cap", "Head to head"));
  const row = (label: string, x: number | null, y: number | null, d: number, suffix = "") => {
    const better = x !== null && y !== null ? (x > y ? 0 : y > x ? 1 : -1) : -1;
    box.append(
      h("div", "row", h("span", better === 1 ? "dim" : "", x === null ? "–" : `${x.toFixed(d)}${suffix}`), h("em", "", label), h("span", better === 0 ? "dim" : "", y === null ? "–" : `${y.toFixed(d)}${suffix}`)),
    );
  };
  row("avg Elo", a.elo, b.elo, 0);
  if (map) row(`${map} win rate`, a.map, b.map, 1, "%");
  row("avg K/D", a.kd, b.kd, 2);
  box.append(veto(data, mine));
  return box;
}

/**
 * The map pool, each map with both teams' combined win rate there and who it
 * favours. With the user's team known it says "you"/"them"; best for the user first.
 */
function veto(data: MatchInsight, mine: number | null): HTMLElement {
  // Columns stay in team order (like the rows above); "you"/"them" are just labels.
  const sign = mine === 1 ? -1 : 1;
  const rows = vetoRows(data).sort((x, y) => sign * ((y.edge ?? -999 * sign) - (x.edge ?? -999 * sign)));
  const picked = data.maps[0] ?? null;
  const names =
    mine === null ? [data.teams[0]?.name ?? "Team 1", data.teams[1]?.name ?? "Team 2"]
    : mine === 0 ? ["You", "Them"] : ["Them", "You"];
  const wrap = h("div", "veto", h("div", "cap vh", h("span", "", picked ? "Map pool" : "Map vote"), h("span", "", `${names[0]} · ${names[1]}`)));
  for (const r of rows) {
    const pct = (t: { winRate: number | null }) => (t.winRate === null ? "–" : `${Math.round(t.winRate)}%`);
    const even = r.edge !== null && Math.abs(r.edge) < 3;
    const side = r.edge === null || even ? null : r.edge > 0 ? 0 : 1;
    const edge = r.edge === null ? "too few matches" : even ? "even" : `+${Math.round(Math.abs(r.edge))} ${names[side!]!.toLowerCase()}`;
    // Colour only says good or bad for the user, so without a known team it stays neutral.
    const cls = side === null ? "m" : mine === null ? "" : side === mine ? "w" : "l";
    const line = h("div", `vr${r.map === picked ? " on" : ""}`, h("span", "", r.map), h("span", "m", `${pct(r.a)} · ${pct(r.b)}`), h("span", cls, edge));
    line.title = `${names[0]}: ${pct(r.a)} over ${r.a.matches} matches · ${names[1]}: ${pct(r.b)} over ${r.b.matches} matches (all five players together)`;
    wrap.append(line);
  }
  return wrap;
}

/** The two profile cards (P3a). */
export function profileCards(p: PlayerInsight): HTMLElement {
  const f = p.form;
  const played = f?.played ?? 0;
  const stat = (label: string, value: string, cls = "") => h("div", "", h("div", "cap", label), h("b", cls, value));
  const left = h(
    "div",
    "card",
    h("div", "head", h("div", "elo", gauge(p.level, 26), h("b", "", fmt(p.elo)), h("span", "m", "Elo")), h("span", "cap", `Last ${played}`)),
    h("div", "stats", stat("Won", played ? `${f!.wins}/${played}` : "–"), stat("K/D", fmt(f?.kd, 2)), stat("ADR", fmt(f?.adr)), stat("HS", f?.hs == null ? "–" : `${fmt(f.hs)}%`)),
    h("div", "sub cap", h("span", "", `K/D, last ${Math.min(14, played)}`), h("span", "", "- - 1.00")),
    kdLine(p.recent),
    h("div", "sub cap", h("span", "", "Results, newest left")),
    ticks(p.recent, 30, "strip"),
  );

  const recent = new Map<string, { w: number; n: number }>();
  for (const m of p.recent) {
    if (!m.map) continue;
    const r = recent.get(m.map) ?? { w: 0, n: 0 };
    r.n++;
    if (m.win) r.w++;
    recent.set(m.map, r);
  }
  const table = h("table", "");
  const th = (t: string) => h("th", "cap", t);
  table.append(h("tr", "", th("Map"), th(""), th("Win"), th("Played"), th("K/D"), th("Recent")));
  for (const m of p.maps.slice(0, 8)) {
    const bar = h("div", "");
    const fill = h("i", "");
    fill.style.width = `${Math.max(0, Math.min(100, m.winRate))}%`;
    bar.append(fill);
    const r = recent.get(m.map);
    table.append(
      h("tr", "", h("td", "", m.map), h("td", "bar", bar), h("td", "", `${m.winRate}%`), h("td", "m", String(m.matches)), h("td", "", fmt(m.kd, 2)), h("td", "m", r ? `${r.w}/${r.n}` : "–")),
    );
  }
  const right = h("div", "card", p.maps.length ? table : h("p", "m", "No CS2 matches on FACEIT yet."));
  const section = h("section", `${MARK} profile`, left, right);
  section.setAttribute("aria-label", "Tintit stats");
  return section;
}

const pctOf = (r: { wins: number; played: number }) => (r.played ? Math.round((r.wins / r.played) * 100) : null);

function rateRow(label: string, r: { wins: number; played: number }) {
  const p = pctOf(r);
  const bar = h("div", "bar");
  const fill = h("i", "");
  fill.style.width = `${p ?? 0}%`;
  bar.append(fill);
  return h("div", "hrow", h("span", "", label), bar, p === null ? h("span", "m", "–") : h("span", "", `${p}% `, h("span", "m", `(${r.played})`)));
}

/** Elo per recorded day as a thin line (own profile only). */
function eloLine(log: Record<string, number>, width = 300, height = 56) {
  const days = Object.keys(log).sort();
  const pts = days.map((d) => log[d]!);
  const ns = "http://www.w3.org/2000/svg";
  const svg = document.createElementNS(ns, "svg");
  svg.setAttribute("viewBox", `0 0 ${width} ${height}`);
  svg.setAttribute("width", "100%");
  svg.setAttribute("height", String(height));
  svg.setAttribute("preserveAspectRatio", "none");
  const lo = Math.min(...pts) - 5;
  const hi = Math.max(...pts) + 5;
  const path = document.createElementNS(ns, "path");
  path.setAttribute("d", pts.map((e, i) => `${i ? "L" : "M"}${((i * width) / Math.max(1, pts.length - 1)).toFixed(1)},${(height - 4 - ((e - lo) / (hi - lo)) * (height - 8)).toFixed(1)}`).join(" "));
  path.setAttribute("fill", "none");
  path.setAttribute("stroke", C.text);
  path.setAttribute("stroke-width", "1.5");
  path.setAttribute("vector-effect", "non-scaling-stroke");
  svg.append(path);
  return svg;
}

/** Third row on profiles: time of day, with and without regulars, and (own profile) Elo over time. */
export function historyCards(p: ProfileInsight): HTMLElement | null {
  const ms = p.history?.matches ?? [];
  if (ms.length < 5) return null;
  const day = h("div", "card", h("div", "head", h("span", "cap", "Time of day"), h("span", "cap", `last ${ms.length}`)));
  for (const d of byDaypart(ms)) day.append(rateRow(d.label, d));
  day.append(h("p", "note", "Your local time."));

  const regs = regulars(ms, p.history!.names);
  const mates = h("div", "card", h("div", "head", h("span", "cap", "Teammates"), h("span", "cap", "3+ matches together")));
  mates.append(rateRow("With regulars", regs.with), rateRow("Without", regs.without));
  for (const r of regs.list.slice(0, 4)) mates.append(rateRow(r.name, r));
  if (!regs.list.length) mates.append(h("p", "note", "No regular teammates in these matches."));

  const cards = [day, mates];
  if (p.eloLog) {
    const days = Object.keys(p.eloLog).sort();
    const elo = h("div", "card", h("div", "head", h("span", "cap", "Your Elo"), h("span", "cap", days.length > 1 ? `since ${days[0]}` : "")));
    if (days.length > 1) {
      const first = p.eloLog[days[0]!]!;
      const last = p.eloLog[days.at(-1)!]!;
      const diff = last - first;
      elo.append(h("div", "elo", h("b", "", String(last)), h("span", diff > 0 ? "w" : diff < 0 ? "l" : "m", `${diff > 0 ? "+" : ""}${diff}`)), eloLine(p.eloLog));
    } else {
      elo.append(h("p", "note", "FACEIT doesn't share past Elo, so Tintit writes yours down once a day from today. The line starts tomorrow."));
    }
    cards.push(elo);
  }
  const section = h("section", `${MARK} history`, ...cards);
  section.style.gridTemplateColumns = `repeat(${cards.length}, 1fr)`;
  return section;
}
