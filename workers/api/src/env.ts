export interface Env {
  DB: D1Database;
  FACEIT_API_KEY: string;
  ADMIN_TOKEN: string;
  ALLOWED_ORIGINS: string;
  /** Shared with planary-org; guards /internal/*. Unset = internal API off. */
  INTERNAL_KEY?: string;
}
