-- Alarma SFL: migración de Marketplace Activity.
CREATE TABLE IF NOT EXISTS marketplace_state (
  id INTEGER PRIMARY KEY CHECK (id = 1),
  last_attempt_at INTEGER,
  captured_at INTEGER NOT NULL DEFAULT 0,
  report_date TEXT,
  volume REAL,
  trade_count REAL,
  flower_price_usd REAL,
  items_json TEXT NOT NULL DEFAULT '[]',
  last_error TEXT
);

CREATE TABLE IF NOT EXISTS marketplace_history (
  item_key TEXT NOT NULL,
  item_name TEXT NOT NULL,
  sample_bucket INTEGER NOT NULL,
  captured_at INTEGER NOT NULL,
  floor REAL,
  latest REAL,
  best_offer REAL,
  low REAL,
  high REAL,
  volume REAL,
  trades REAL,
  quantity REAL,
  listing_count REAL,
  offer_count REAL,
  reference_price REAL,
  PRIMARY KEY (item_key, sample_bucket)
);

CREATE INDEX IF NOT EXISTS idx_marketplace_history_name_time
ON marketplace_history (item_name, captured_at);

CREATE INDEX IF NOT EXISTS idx_marketplace_history_key_time
ON marketplace_history (item_key, captured_at);
