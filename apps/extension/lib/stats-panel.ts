import type { MatchInsight, PlayerInsight, RecentMatch } from "./insights-types";

/**
 * The Tintit stats panel: a small box in the corner of FACEIT's match room and
 * profile pages. It lives in a shadow root so FACEIT's CSS can't reach it, and
 * reads the active theme's --tintit-* variables (they inherit into the shadow
 * root), with neutral fallbacks when theming is off.
 */

const CSS = `
:host { all: initial; }
.box {
  position: fixed; right: 16px; bottom: 16px; z-index: 2147483000; width: 400px; max-height: calc(100vh - 32px);
  display: flex; flex-direction: column; overflow: hidden;
  font: 13px/1.35 var(--tintit-font, system-ui, sans-serif);
  color: var(--tintit-text, #eceef2); background: var(--tintit-surface, #17191f);
  border: 1px solid var(--tintit-border, #2b2f38); border-radius: 12px;
  box-shadow: 0 12px 40px rgb(0 0 0 / 0.45);
}
.box.min { width: auto; }
.box.min .body { display: none; }
header { display: flex; align-items: center; gap: 8px; padding: 10px 12px; cursor: pointer; user-select: none; }
header b { font-weight: 700; }
header .sub { color: var(--tintit-text-muted, #9aa1ad); }
header .sp { flex: 1; }
header button { all: unset; cursor: pointer; color: var(--tintit-text-muted, #9aa1ad); padding: 2px 6px; border-radius: 6px; }
header button:hover, header button:focus-visible { background: var(--tintit-surface-raised, #20232b); color: var(--tintit-text, #eceef2); }
.dot { width: 8px; height: 8px; border-radius: 50%; background: var(--tintit-accent, #ff5500); }
.body { overflow: auto; padding: 0 12px 12px; }
.team { margin-top: 6px; }
.team-h { display: flex; justify-content: space-between; color: var(--tintit-text-muted, #9aa1ad); font-size: 11px; text-transform: uppercase; letter-spacing: .04em; padding: 6px 0 4px; border-bottom: 1px solid var(--tintit-border, #2b2f38); }
table { width: 100%; border-collapse: collapse; font-variant-numeric: tabular-nums; table-layout: fixed; }
table.match col.elo { width: 50px; } table.match col.form { width: 66px; } table.match col.kd { width: 46px; } table.match col.map { width: 86px; }
th { text-align: right; font-weight: 500; font-size: 11px; color: var(--tintit-text-muted, #9aa1ad); padding: 4px 0 2px; }
th:first-child, td:first-child { text-align: left; }
td { padding: 5px 0; text-align: right; white-space: nowrap; border-bottom: 1px solid color-mix(in srgb, var(--tintit-border, #2b2f38) 50%, transparent); }
tr:last-child td { border-bottom: 0; }
td.nick { overflow: hidden; text-overflow: ellipsis; }
td.nick a { color: inherit; text-decoration: none; }
td.nick a:hover { text-decoration: underline; }
.lvl { display: inline-grid; place-items: center; width: 18px; height: 18px; margin-right: 6px; border-radius: 50%; font-size: 10px; font-weight: 700; color: #111; vertical-align: -4px; }
.form { display: inline-flex; gap: 2px; }
.form i { width: 6px; height: 14px; border-radius: 2px; background: var(--tintit-border, #2b2f38); }
.form i.w { background: var(--tintit-win, #3ddc97); }
.form i.l { background: var(--tintit-loss, #ff5c74); }
.good { color: var(--tintit-win, #3ddc97); }
.bad { color: var(--tintit-loss, #ff5c74); }
.muted { color: var(--tintit-text-muted, #9aa1ad); }
.kpis { display: grid; grid-template-columns: repeat(5, 1fr); gap: 6px; margin: 4px 0 10px; }
.kpi { background: var(--tintit-surface-raised, #20232b); border-radius: 8px; padding: 7px 8px; }
.kpi span { display: block; font-size: 10px; color: var(--tintit-text-muted, #9aa1ad); text-transform: uppercase; letter-spacing: .04em; }
.kpi b { font-size: 15px; }
.strip { display: flex; gap: 2px; margin: 2px 0 10px; }
.strip i { flex: 1; height: 16px; border-radius: 2px; background: var(--tintit-border, #2b2f38); }
.strip i.w { background: var(--tintit-win, #3ddc97); }
.strip i.l { background: var(--tintit-loss, #ff5c74); }
.label { font-size: 11px; color: var(--tintit-text-muted, #9aa1ad); text-transform: uppercase; letter-spacing: .04em; margin: 8px 0 2px; }
.note { color: var(--tintit-text-muted, #9aa1ad); padding: 8px 0 2px; }
.sk { height: 160px; border-radius: 8px; background: linear-gradient(90deg, var(--tintit-surface-raised, #20232b) 30%, var(--tintit-border, #2b2f38) 50%, var(--tintit-surface-raised, #20232b) 70%); background-size: 300% 100%; animation: sk 1.2s linear infinite; }
@keyframes sk { from { background-position: 100% 0; } to { background-position: 0 0; } }
@media (prefers-reduced-motion: reduce) { .sk { animation: none; } }
`;

type Child = Node | string | null | undefined | false;

function h(tag: string, attrs: Record<string, string> = {}, ...children: Child[]): HTMLElement {
  const el = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs)) el.setAttribute(k, v);
  for (const c of children) if (c !== null && c !== undefined && c !== false) el.append(c);
  return el;
}

/** FACEIT's level colours, roughly. */
function levelColor(level: number | null): string {
  if (!level) return "#9aa1ad";
  if (level <= 1) return "#eeeeee";
  if (level <= 3) return "#1ce400";
  if (level <= 7) return "#ffc800";
  if (level <= 9) return "#ff6309";
  return "#fe1f00";
}

const fmt = (v: number | null | undefined, digits = 0) => (v === null || v === undefined ? "–" : v.toFixed(digits));

function level(lvl: number | null) {
  const b = h("span", { class: "lvl", title: lvl ? `Level ${lvl}` : "Level unknown" }, lvl ? String(lvl) : "?");
  b.style.background = levelColor(lvl);
  return b;
}

function form(recent: RecentMatch[], count: number) {
  const box = h("span", { class: "form", "aria-label": `Last ${count}: ${recent.slice(0, count).map((m) => (m.win ? "W" : m.win === false ? "L" : "?")).join(" ")}` });
  for (const m of recent.slice(0, count)) box.append(h("i", { class: m.win ? "w" : m.win === false ? "l" : "" }));
  return box;
}

function kdCell(kd: number | null | undefined) {
  return h("td", { class: kd === null || kd === undefined ? "muted" : kd >= 1.1 ? "good" : kd < 0.9 ? "bad" : "" }, fmt(kd, 2));
}

function profileLink(nick: string | null) {
  if (!nick) return "?";
  return h("a", { href: `/en/players/${encodeURIComponent(nick)}`, title: nick }, nick);
}

export function renderMatch(data: MatchInsight): HTMLElement {
  const map = data.maps[0] ?? null;
  const body = h("div", {});
  for (const team of data.teams) {
    const elos = team.players.map((p) => p.elo).filter((e): e is number => e !== null);
    const avg = elos.length ? Math.round(elos.reduce((a, b) => a + b, 0) / elos.length) : null;
    const table = h(
      "table",
      { class: "match" },
      h("colgroup", {}, h("col", {}), h("col", { class: "elo" }), h("col", { class: "form" }), h("col", { class: "kd" }), h("col", { class: "map" })),
      h("tr", {}, h("th", {}, ""), h("th", {}, "Elo"), h("th", {}, "Last 5"), h("th", { title: "K/D over the last 10 matches" }, "K/D"), h("th", { title: map ? `Win rate and matches on ${map}` : "Win rate on the map" }, map ?? "Map")),
    );
    for (const p of team.players) {
      const onMap = map ? p.maps.find((m) => m.map === map) : undefined;
      table.append(
        h(
          "tr",
          {},
          h("td", { class: "nick" }, level(p.level), profileLink(p.nickname)),
          h("td", {}, fmt(p.elo)),
          h("td", {}, form(p.recent, 5)),
          kdCell(p.form?.kd),
          h(
            "td",
            { class: !onMap ? "muted" : onMap.winRate >= 55 ? "good" : onMap.winRate < 45 ? "bad" : "" },
            onMap ? `${onMap.winRate}% · ${onMap.matches}` : "–",
          ),
        ),
      );
    }
    body.append(h("div", { class: "team" }, h("div", { class: "team-h" }, h("span", {}, team.name ?? "Team"), h("span", {}, avg ? `avg ${avg} Elo` : "")), table));
  }
  return body;
}

export function renderProfile(p: PlayerInsight): HTMLElement {
  const f = p.form;
  const played = f?.played ?? 0;
  const body = h(
    "div",
    {},
    h(
      "div",
      { class: "kpis" },
      h("div", { class: "kpi" }, h("span", {}, "Elo"), h("b", {}, fmt(p.elo))),
      h("div", { class: "kpi" }, h("span", {}, "Won"), h("b", {}, played ? `${f!.wins}/${played}` : "–")),
      h("div", { class: "kpi" }, h("span", {}, "K/D"), h("b", {}, fmt(f?.kd, 2))),
      h("div", { class: "kpi" }, h("span", {}, "ADR"), h("b", {}, fmt(f?.adr, 0))),
      h("div", { class: "kpi" }, h("span", {}, "HS %"), h("b", {}, fmt(f?.hs, 0))),
    ),
  );
  if (played) {
    body.append(h("div", { class: "label" }, `Last ${played}, newest left`));
    const strip = h("div", { class: "strip", role: "img", "aria-label": `${f!.wins} wins in the last ${played}` });
    for (const m of p.recent) {
      const i = h("i", { class: m.win ? "w" : m.win === false ? "l" : "" });
      i.title = `${m.win ? "Win" : m.win === false ? "Loss" : "?"} · ${m.map ?? "?"} · ${fmt(m.kills)} kills · K/D ${fmt(m.kd, 2)}`;
      strip.append(i);
    }
    body.append(strip);
  }
  if (p.maps.length) {
    // Recent results per map, next to the lifetime numbers.
    const recentByMap = new Map<string, { w: number; n: number }>();
    for (const m of p.recent) {
      if (!m.map) continue;
      const r = recentByMap.get(m.map) ?? { w: 0, n: 0 };
      r.n++;
      if (m.win) r.w++;
      recentByMap.set(m.map, r);
    }
    const table = h("table", {}, h("tr", {}, h("th", {}, "Map"), h("th", {}, "Matches"), h("th", {}, "Win %"), h("th", {}, "K/D"), h("th", { title: `Wins in the last ${played} matches on this map` }, "Recent")));
    for (const m of p.maps.slice(0, 8)) {
      const r = recentByMap.get(m.map);
      table.append(
        h(
          "tr",
          {},
          h("td", {}, m.map),
          h("td", {}, String(m.matches)),
          h("td", { class: m.winRate >= 55 ? "good" : m.winRate < 45 ? "bad" : "" }, `${m.winRate}%`),
          kdCell(m.kd),
          h("td", { class: r ? "" : "muted" }, r ? `${r.w}/${r.n}` : "–"),
        ),
      );
    }
    body.append(h("div", { class: "label" }, "Maps, all time"), table);
  } else {
    body.append(h("p", { class: "note" }, "No CS2 matches on FACEIT yet."));
  }
  return body;
}

/** The panel shell; `set` swaps what's inside. */
export function mountPanel(onClose: () => void) {
  const host = document.createElement("tintit-stats");
  const root = host.attachShadow({ mode: "closed" });
  const style = document.createElement("style");
  style.textContent = CSS;
  const title = h("b", {}, "Stats");
  const sub = h("span", { class: "sub" }, "");
  const toggle = h("button", { type: "button", "aria-expanded": "true", title: "Fold" }, "–");
  const close = h("button", { type: "button", title: "Hide on this page", "aria-label": "Hide stats" }, "×");
  const header = h("header", {}, h("span", { class: "dot" }), title, sub, h("span", { class: "sp" }), toggle, close);
  const body = h("div", { class: "body" });
  const box = h("section", { class: "box", "aria-label": "Tintit stats" }, header, body);
  root.append(style, box);

  let min = sessionStorage.getItem("tintit-stats-min") === "1";
  const apply = () => {
    box.classList.toggle("min", min);
    toggle.textContent = min ? "+" : "–";
    toggle.setAttribute("aria-expanded", String(!min));
  };
  apply();
  const flip = () => {
    min = !min;
    sessionStorage.setItem("tintit-stats-min", min ? "1" : "0");
    apply();
  };
  header.addEventListener("click", (e) => {
    if (e.target === close) return;
    flip();
  });
  close.addEventListener("click", (e) => {
    e.stopPropagation();
    onClose();
  });
  document.documentElement.append(host);

  return {
    loading(t: string, s: string) {
      title.textContent = t;
      sub.textContent = s;
      body.replaceChildren(h("div", { class: "sk", "aria-busy": "true" }));
    },
    show(t: string, s: string, content: HTMLElement) {
      title.textContent = t;
      sub.textContent = s;
      body.replaceChildren(content);
    },
    error(t: string, msg: string) {
      title.textContent = t;
      sub.textContent = "";
      body.replaceChildren(h("p", { class: "note" }, msg));
    },
    remove() {
      host.remove();
    },
  };
}
