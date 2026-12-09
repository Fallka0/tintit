import { Hono } from "hono";
import { validateTheme } from "@tintit/themes";
import type { Env } from "./env";

/** Community theme gallery backed by D1. */
export const themes = new Hono<{ Bindings: Env }>();

const PAGE_SIZE = 30;

themes.get("/", async (c) => {
  const page = Math.max(0, Number.parseInt(c.req.query("page") ?? "0", 10) || 0);
  const { results } = await c.env.DB.prepare(
    `SELECT data, installs FROM themes WHERE status = 'approved'
     ORDER BY installs DESC, created_at DESC LIMIT ? OFFSET ?`,
  )
    .bind(PAGE_SIZE, page * PAGE_SIZE)
    .all<{ data: string; installs: number }>();
  return c.json({
    themes: results.map((r) => ({ ...JSON.parse(r.data), installs: r.installs })),
    page,
  });
});

themes.get("/:id", async (c) => {
  const row = await c.env.DB.prepare(`SELECT data FROM themes WHERE id = ? AND status = 'approved'`)
    .bind(c.req.param("id"))
    .first<{ data: string }>();
  return row ? c.json(JSON.parse(row.data)) : c.json({ error: "not found" }, 404);
});

/** Counts an install. Not authenticated; it is a popularity hint, not a metric. */
themes.post("/:id/install", async (c) => {
  await c.env.DB.prepare(
    `UPDATE themes SET installs = installs + 1 WHERE id = ? AND status = 'approved'`,
  )
    .bind(c.req.param("id"))
    .run();
  return c.body(null, 204);
});

/** Submit a theme. It is stored as 'pending' until an admin approves it. */
themes.post("/", async (c) => {
  const body = await c.req.json().catch(() => null);
  const result = validateTheme(body);
  if (!result.ok) return c.json({ errors: result.errors }, 422);

  const { theme } = result;
  const inserted = await c.env.DB.prepare(
    `INSERT INTO themes (id, name, author, data) VALUES (?, ?, ?, ?) ON CONFLICT (id) DO NOTHING`,
  )
    .bind(theme.id, theme.name, theme.author, JSON.stringify(theme))
    .run();
  if (inserted.meta.changes === 0) return c.json({ errors: ["id already taken"] }, 409);
  return c.json({ id: theme.id, status: "pending" }, 201);
});

/** Moderation: approve or reject. Requires the ADMIN_TOKEN secret. */
themes.post("/:id/status", async (c) => {
  if (!c.env.ADMIN_TOKEN || c.req.header("Authorization") !== `Bearer ${c.env.ADMIN_TOKEN}`) {
    return c.json({ error: "unauthorized" }, 401);
  }
  const { status } = await c.req.json<{ status?: string }>().catch(() => ({ status: undefined }));
  if (status !== "approved" && status !== "rejected") {
    return c.json({ error: "status must be approved or rejected" }, 400);
  }
  await c.env.DB.prepare(`UPDATE themes SET status = ? WHERE id = ?`)
    .bind(status, c.req.param("id"))
    .run();
  return c.body(null, 204);
});
