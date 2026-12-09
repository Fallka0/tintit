/**
 * Serves the site. The old workers.dev address sends visitors to the real
 * domain so links keep working.
 */
const HOME = "tintit.planary.ch";

interface Env {
  ASSETS: { fetch(req: Request): Promise<Response> };
}

export default {
  async fetch(req: Request, env: Env): Promise<Response> {
    const url = new URL(req.url);
    if (url.hostname.endsWith(".workers.dev")) {
      url.hostname = HOME;
      url.protocol = "https:";
      url.port = "";
      return Response.redirect(url.toString(), 301);
    }
    return env.ASSETS.fetch(req);
  },
};
