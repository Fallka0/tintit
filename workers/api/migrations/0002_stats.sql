-- Anonymous usage counts. One row per day, metric and key with a running total.
-- No identifiers: no install id, no IP, no FACEIT account. A count is all there is.
CREATE TABLE counts (
  day     TEXT NOT NULL,              -- YYYY-MM-DD (UTC)
  metric  TEXT NOT NULL,              -- install, update, active, theme, browser, version, site_view, download, try
  key     TEXT NOT NULL DEFAULT '',   -- e.g. the theme id for metric "theme"
  n       INTEGER NOT NULL DEFAULT 0,
  PRIMARY KEY (day, metric, key)
);
