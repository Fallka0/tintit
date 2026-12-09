import type { MiddlewareHandler } from "hono";
import type { Env } from "./env";

type Limiter = "RL_FACEIT" | "RL_MATCH" | "RL_WRITE";

/**
 * Per-IP rate limit. The IP is only used as the counter's key inside
 * Cloudflare's limiter; it isn't stored or logged by us.
 * Without the binding (local dev, tests) nothing is limited.
 */
export function limit(...names: Limiter[]): MiddlewareHandler<{ Bindings: Env }> {
  return async (c, next) => {
    const ip = c.req.header("cf-connecting-ip") ?? "unknown";
    for (const name of names) {
      const rl = c.env[name];
      if (rl && !(await rl.limit({ key: ip })).success) {
        return c.json({ error: "too many requests, try again in a minute" }, 429, { "Retry-After": "60" });
      }
    }
    await next();
  };
}
