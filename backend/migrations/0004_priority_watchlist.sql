-- Per-installation marketplace follow lists and independent priority-scan cursor.
CREATE TABLE IF NOT EXISTS marketplace_watchlist (
  client_id TEXT NOT NULL,
  item_key TEXT NOT NULL,
  collection TEXT NOT NULL CHECK (collection IN ('collectibles', 'wearables', 'buds', 'pets')),
  item_id TEXT NOT NULL,
  updated_at INTEGER NOT NULL,
  PRIMARY KEY (client_id, item_key)
);

CREATE INDEX IF NOT EXISTS idx_marketplace_watchlist_recent
ON marketplace_watchlist (updated_at, item_key);

CREATE TABLE IF NOT EXISTS tradeable_priority_scan_state (
  id INTEGER PRIMARY KEY CHECK (id = 1),
  last_item_key TEXT,
  last_scan_at INTEGER,
  last_error TEXT
);

INSERT OR IGNORE INTO tradeable_priority_scan_state (id, last_item_key, last_scan_at, last_error)
VALUES (1, NULL, NULL, NULL);
