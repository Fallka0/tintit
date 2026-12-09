interface RateLimit {
  limit(opts: { key: string }): Promise<{ success: boolean }>;
}

export interface Env {
  RL_FACEIT?: RateLimit;
  RL_MATCH?: RateLimit;
  RL_WRITE?: RateLimit;
  DB: D1Database;
  FACEIT_API_KEY: string;
  ADMIN_TOKEN: string;
  ALLOWED_ORIGINS: string;
  /** Shared with planary-org; guards /internal/*. Unset = internal API off. */
  INTERNAL_KEY?: string;
}
