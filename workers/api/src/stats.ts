import { Hono } from "hono";
import { PRESETS } from "@tintit/themes";
import type { Env } from "./env";

/**
 * Anonymous usage counts.
 *
 * The extension sends one "active" ping a day (plus one on install and on
 * update) with its version, browser and the active theme; the site counts
 * visits, download clicks and "try" clicks. Nothing identifies a person or an
 * install: each ping only adds 1 to a few daily totals.
 */
export const stats = new Hono<{ Bindings: Env }>();

const PRESET_IDS = new Set(PRESETS.map((p) => p.id));
const BROWSERS = new Set(["chrome", "firefox", "edge", "opera", "other"]);
const EVENTS = new Set(["install", "update", "active", "site_view", "download", "try"]);
const VERSION = /^\d{1,3}\.\d{1,3}\.\d{1,3}$/;

/** A theme id as counted: presets by name, "off" when theming is off, anything else as "custom". */
const themeKey = (v: unknown) => (v === "off" ? "off" : typeof v === "string" && PRESET_IDS.has(v) ? v : "custom");
const browserKey = (v: unknown) => (typeof v === "string" && BROWSERS.has(v) ? v : "other");
const today = () => new Date().toISOString().slice(0, 10);

export interface Ping {
  event: string;
  theme?: unknown;
  browser?: unknown;
  version?: unknown;
}

/** The [metric, key] pairs one ping adds 1 to; empty for anything invalid. */
export function countsFor(ping: Ping): [string, string][] {
  if (!EVENTS.has(ping.event)) return [];
  const out: [string, string][] = [[ping.event, ""]];
  if (ping.event === "active") {
    out.push(["theme", themeKey(ping.theme)], ["browser", browserKey(ping.browser)]);
    if (typeof ping.version === "string" && VERSION.test(ping.version)) out.push(["version", ping.version]);
  }
  if (ping.event === "download") out.push(["download_browser", browserKey(ping.browser)]);
  if (ping.event === "try") out.push(["try_theme", themeKey(ping.theme)]);
  return out;
}

stats.post("/ping", async (c) => {
  const body = (await c.req.json().catch(() => null)) as Ping | null;
  const pairs = body && typeof body === "object" ? countsFor(body) : [];
  if (!pairs.length) return c.body(null, 204);
  const day = today();
  const stmt = c.env.DB.prepare(
    `INSERT INTO counts (day, metric, key, n) VALUES (?, ?, ?, 1)
     ON CONFLICT (day, metric, key) DO UPDATE SET n = n + 1`,
  );
  await c.env.DB.batch(pairs.map(([metric, key]) => stmt.bind(day, metric, key)));
  return c.body(null, 204);
});

/** Internal: the numbers for the Planary Console. Needs x-internal-key. */
export const internal = new Hono<{ Bindings: Env }>();

internal.use("*", async (c, next) => {
  const key = c.env.INTERNAL_KEY;
  if (!key || c.req.header("x-internal-key") !== key) return c.json({ message: "unauthorized" }, 401);
  await next();
});

internal.get("/stats", async (c) => {
  const days = Math.min(90, Math.max(7, Number(c.req.query("days")) || 30));
  const from = new Date(Date.now() - (days - 1) * 86_400_000).toISOString().slice(0, 10);
  const weekFrom = new Date(Date.now() - 6 * 86_400_000).toISOString().slice(0, 10);

  const [rows, gallery] = await Promise.all([
    c.env.DB.prepare(`SELECT day, metric, key, n FROM counts WHERE day >= ? ORDER BY day`)
      .bind(from)
      .all<{ day: string; metric: string; key: string; n: number }>(),
    c.env.DB.prepare(`SELECT status, COUNT(*) AS n, COALESCE(SUM(installs), 0) AS installs FROM themes GROUP BY status`)
      .all<{ status: string; n: number; installs: number }>(),
  ]);

  // Daily series for the totals.
  const series = new Map<string, Record<string, number>>();
  for (let i = 0; i < days; i++) {
    const d = new Date(Date.now() - (days - 1 - i) * 86_400_000).toISOString().slice(0, 10);
    series.set(d, { install: 0, update: 0, active: 0, site_view: 0, download: 0, try: 0 });
  }
  // Breakdowns over the last 7 days ("theme" counts are one per active install per day).
  const week: Record<string, Map<string, number>> = {};
  for (const r of rows.results) {
    if (r.key === "") {
      const day = series.get(r.day);
      if (day && r.metric in day) day[r.metric] = r.n;
    } else if (r.day >= weekFrom) {
      const m = (week[r.metric] ??= new Map());
      m.set(r.key, (m.get(r.key) ?? 0) + r.n);
    }
  }
  const top = (metric: string) =>
    [...(week[metric] ?? new Map<string, number>())].map(([key, n]) => ({ key, n })).sort((a, b) => b.n - a.n);

  const g = Object.fromEntries(gallery.results.map((r) => [r.status, r]));
  return c.json({
    days: [...series].map(([day, v]) => ({ day, ...v })),
    themes: top("theme"),
    browsers: top("browser"),
    versions: top("version"),
    tries: top("try_theme"),
    gallery: {
      approved: g.approved?.n ?? 0,
      pending: g.pending?.n ?? 0,
      installs: g.approved?.installs ?? 0,
    },
  });
});
