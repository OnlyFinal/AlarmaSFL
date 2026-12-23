-- Estado del escaneo incremental de ventas individuales por item.
CREATE TABLE IF NOT EXISTS tradeable_scan_state (
  id INTEGER PRIMARY KEY CHECK (id = 1),
  last_item_key TEXT,
  last_scan_at INTEGER,
  last_error TEXT
);

INSERT OR IGNORE INTO tradeable_scan_state (id, last_item_key, last_scan_at, last_error)
VALUES (1, NULL, NULL, NULL);
