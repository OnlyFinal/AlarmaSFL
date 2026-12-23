-- Compact current marketplace floor cache, separate from detailed catalogue JSON.
CREATE TABLE IF NOT EXISTS marketplace_price_state (
  id INTEGER PRIMARY KEY CHECK (id = 1),
  updated_at INTEGER NOT NULL,
  prices_json TEXT NOT NULL
);
