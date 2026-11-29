CREATE TABLE IF NOT EXISTS sessions (
  id            TEXT PRIMARY KEY,
  nickname      TEXT NOT NULL,
  category      TEXT NOT NULL CHECK (category IN ('student','college','faculty','guest')),
  mode          TEXT NOT NULL CHECK (mode IN ('quick','gauntlet')),
  difficulty    TEXT NOT NULL CHECK (difficulty IN ('easy','medium','hard')),
  started_at    INTEGER NOT NULL,
  finished_at   INTEGER
);

CREATE TABLE IF NOT EXISTS scores (
  id             INTEGER PRIMARY KEY AUTOINCREMENT,
  session_id     TEXT NOT NULL REFERENCES sessions(id),
  game_id        TEXT NOT NULL,
  difficulty     TEXT NOT NULL,
  score          INTEGER NOT NULL,
  solved         INTEGER NOT NULL,
  moves          INTEGER,
  time_ms        INTEGER NOT NULL,
  optimal        INTEGER,
  gauntlet_round INTEGER,
  partial        INTEGER NOT NULL DEFAULT 0,
  voided         INTEGER NOT NULL DEFAULT 0,
  created_at     INTEGER NOT NULL
);

CREATE TABLE IF NOT EXISTS gauntlet_runs (
  id            INTEGER PRIMARY KEY AUTOINCREMENT,
  session_id    TEXT NOT NULL REFERENCES sessions(id),
  total         INTEGER NOT NULL,
  difficulty    TEXT NOT NULL,
  partial       INTEGER NOT NULL DEFAULT 0,
  created_at    INTEGER NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_scores_board ON scores (game_id, difficulty, score DESC, time_ms ASC);
CREATE INDEX IF NOT EXISTS idx_gauntlet_board ON gauntlet_runs (total DESC, created_at ASC);
