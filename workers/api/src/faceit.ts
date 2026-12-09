import { Hono } from "hono";
import type { Env } from "./env";

/**
 * Thin, cached proxy to the FACEIT Data API so the API key never ships
 * inside the extension. Only an allowlisted set of read-only lookups is exposed.
 */
export const faceit = new Hono<{ Bindings: Env }>();

const FACEIT_API = "https://open.faceit.com/data/v4";
const NICKNAME = /^[A-Za-z0-9_-]{2,32}$/;
const CACHE_SECONDS = 300;

faceit.get("/players/:nickname", async (c) => {
  const nickname = c.req.param("nickname");
  if (!NICKNAME.test(nickname)) return c.json({ error: "invalid nickname" }, 400);

  const upstream = `${FACEIT_API}/players?nickname=${encodeURIComponent(nickname)}`;
  return cachedFetch(c.executionCtx, upstream, c.env.FACEIT_API_KEY);
});

async function cachedFetch(ctx: { waitUntil(p: Promise<unknown>): void }, url: string, apiKey: string): Promise<Response> {
  const cache = caches.default;
  const cacheKey = new Request(url);
  const hit = await cache.match(cacheKey);
  if (hit) return hit;

  const res = await fetch(url, { headers: { Authorization: `Bearer ${apiKey}` } });
  // Pass through status, but never upstream headers (they may include rate-limit internals).
  const body = await res.text();
  const out = new Response(body, {
    status: res.status,
    headers: {
      "Content-Type": "application/json",
      "Cache-Control": res.ok ? `public, max-age=${CACHE_SECONDS}` : "no-store",
    },
  });
  if (res.ok) ctx.waitUntil(cache.put(cacheKey, out.clone()));
  return out;
}
