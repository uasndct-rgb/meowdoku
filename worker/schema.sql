CREATE TABLE IF NOT EXISTS players (
  id INTEGER PRIMARY KEY, -- Telegram ID
  name TEXT NOT NULL,
  hidden INTEGER NOT NULL DEFAULT 0
);
-- одна строка на игрока и поле: повторное прохождение того же поля не засчитывается
CREATE TABLE IF NOT EXISTS runs (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id INTEGER NOT NULL,
  n INTEGER NOT NULL,
  seed INTEGER NOT NULL,
  started INTEGER NOT NULL, -- мс, время сервера
  finished INTEGER,
  ms INTEGER,
  miss INTEGER,
  hints INTEGER,
  points INTEGER
);
CREATE UNIQUE INDEX IF NOT EXISTS uq_runs_board ON runs (user_id, n, seed);
CREATE INDEX IF NOT EXISTS idx_runs_finished ON runs (finished);
CREATE INDEX IF NOT EXISTS idx_runs_size ON runs (n, ms);
