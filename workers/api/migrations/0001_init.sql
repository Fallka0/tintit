-- Community theme gallery. Themes are stored as validated JSON (colors only,
-- never raw CSS) and must be approved before they are listed publicly.
CREATE TABLE themes (
  id          TEXT PRIMARY KEY,
  name        TEXT NOT NULL,
  author      TEXT NOT NULL,
  data        TEXT NOT NULL,            -- JSON of the validated Theme
  status      TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'approved', 'rejected')),
  installs    INTEGER NOT NULL DEFAULT 0,
  created_at  TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
);

CREATE INDEX themes_status_installs ON themes (status, installs DESC);
