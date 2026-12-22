CREATE TABLE IF NOT EXISTS price_history (
  market TEXT NOT NULL CHECK (market = 'p2p'),
  crop TEXT NOT NULL,
  price REAL NOT NULL CHECK (price >= 0),
  captured_at INTEGER NOT NULL,
  PRIMARY KEY (market, crop, captured_at)
);

CREATE INDEX IF NOT EXISTS idx_price_history_crop_time
ON price_history (market, crop, captured_at);

-- Último informe completo de Marketplace Activity. Se actualiza cada cinco minutos.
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

-- Historial detallado por item. Se toma una muestra cada quince minutos.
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
