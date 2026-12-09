import { Hono } from "hono";
import { cors } from "hono/cors";
import type { Env } from "./env";
import { faceit } from "./faceit";
import { insights } from "./insights";
import { limit } from "./limit";
import { internal, stats } from "./stats";
import { themes } from "./themes";

const app = new Hono<{ Bindings: Env }>();

app.use(
  "/v1/*",
  cors({
    origin: (origin, c) => {
      const allowed = (c.env as Env).ALLOWED_ORIGINS.split(",").map((s) => s.trim());
      // Extension pages call us from their own origin.
      if (origin.startsWith("chrome-extension://") || origin.startsWith("moz-extension://")) {
        return origin;
      }
      return allowed.includes(origin) ? origin : null;
    },
  }),
);

app.get("/v1/health", (c) => c.json({ ok: true }));
app.use("/v1/faceit/*", limit("RL_FACEIT"));
app.use("/v1/insights/player/*", limit("RL_FACEIT"));
app.use("/v1/insights/history/*", limit("RL_FACEIT"));
app.use("/v1/insights/match/*", limit("RL_MATCH"));
app.use("/v1/ping", limit("RL_WRITE"));
app.on("POST", ["/v1/themes", "/v1/themes/*"], limit("RL_WRITE"));
app.route("/v1/faceit", faceit);
app.route("/v1/insights", insights);
app.route("/v1/themes", themes);
app.route("/v1", stats);
app.route("/internal", internal);
app.notFound((c) => c.json({ error: "not found" }, 404));

export default app;
