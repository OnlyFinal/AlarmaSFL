import { ITEM_NAMES } from "./itemNames";
import { isFreshVerifiedResourceFloor, tradeableCollectionForItem, tradeableResourceFloor } from "./pricing";
// Current resource references are unit-price floors; legacy aggregate snapshots are normalized on read.

export interface Env {
  DB: D1Database;
  SFL_COMMUNITY_API_KEY?: string;
}

type NullableNumber = number | null;
type JsonRecord = Record<string, unknown>;

type MarketplaceItem = {
  key: string;
  name: string;
  collection: string;
  tradeableCollection: string;
  itemId: string;
  floor: NullableNumber;
  floorVerified: boolean;
  floorUpdatedAt: NullableNumber;
  floorCalculationVersion: number | null;
  bestOffer: NullableNumber;
  latest: NullableNumber;
  latestSaleAt: NullableNumber;
  low: NullableNumber;
  high: NullableNumber;
  volume: NullableNumber;
  trades: NullableNumber;
  quantity: NullableNumber;
  listingCount: NullableNumber;
  offerCount: NullableNumber;
  referencePrice: NullableNumber;
  imageUrl: string | null;
};

const COMMUNITY_URL = "https://api.sunflower-land.com/community/data?type=marketplaceActivity";
const TRADEABLE_URL = "https://api.sunflower-land.com/community/data";
const TRADEABLE_COLLECTIONS = new Set(["collectibles", "wearables", "buds", "pets"]);
const RESOURCE_ITEM_IDS = new Set([201,202,203,204,205,206,207,208,209,210,211,212,213,214,215,216,217,251,252,253,254,255,256,257,258,259,260,261,262,263,264,265,266,267,268,601,602,603,604,605,614,636,641,642,643,644,645,665,2631,2632,2633,2634,2636,2637,2638,2639,2986,2987,2988,3027,3084,3085,3086,3087,3089,3090,3091]);
const PRIORITY_RESOURCE_ITEM_IDS = new Set([260, 261, 262, 263, 265]); // User-reported crop floors refresh first.
const RESOURCE_FLOOR_MAX_AGE_SECONDS = 45 * 60;
const RESOURCE_FLOOR_CALCULATION_VERSION = 2;
const RESOURCE_ID_BY_NAME = new Map(
  [...RESOURCE_ITEM_IDS]
    .map((id) => [String(ITEM_NAMES[String(id)] || "").trim().toLowerCase(), String(id)] as const)
    .filter(([name]) => name.length > 0)
);

function resourceIdForItem(item: Pick<MarketplaceItem, "name" | "itemId">): string | null {
  const byName = RESOURCE_ID_BY_NAME.get(String(item.name || "").trim().toLowerCase());
  const byId = String(item.itemId || "").trim();
  const candidate = byName || byId;
  return candidate && RESOURCE_ITEM_IDS.has(Number(candidate)) ? candidate : null;
}

function isResourceMarketplaceItem(item: MarketplaceItem): boolean {
  return resourceIdForItem(item) !== null;
}

/** Normalizes legacy D1 rows too, so stale duplicate resource keys cannot leak old prices. */
function canonicalizeStoredMarketplaceItems(source: MarketplaceItem[]): MarketplaceItem[] {
  const others: MarketplaceItem[] = [];
  const resources = new Map<string, MarketplaceItem>();
  const now = Math.floor(Date.now() / 1000);
  for (const raw of source) {
    const itemId = resourceIdForItem(raw);
    if (!itemId) {
      others.push(raw);
      continue;
    }
    const name = ITEM_NAMES[itemId] || raw.name;
    const updatedAt = numberValue(raw.floorUpdatedAt);
    const freshVerifiedFloor = isFreshVerifiedResourceFloor(
      raw,
      now,
      RESOURCE_FLOOR_MAX_AGE_SECONDS,
      name.toLowerCase() === "pepper"
    );
    const candidate: MarketplaceItem = {
      ...raw,
      key: "resources-" + itemId,
      name,
      collection: "resources",
      tradeableCollection: tradeableCollectionForItem(raw.tradeableCollection || raw.collection, true),
      itemId,
      floor: freshVerifiedFloor ? numberValue(raw.floor) : null,
      floorVerified: freshVerifiedFloor,
      floorUpdatedAt: freshVerifiedFloor ? updatedAt : null,
      floorCalculationVersion: freshVerifiedFloor ? RESOURCE_FLOOR_CALCULATION_VERSION : null,
    };
    const previous = resources.get(candidate.key);
    if (!previous) {
      resources.set(candidate.key, candidate);
      continue;
    }
    const oldTime = numberValue(previous.floorUpdatedAt) ?? 0;
    const newTime = numberValue(candidate.floorUpdatedAt) ?? 0;
    const preferred = freshVerifiedFloor && (!previous.floorVerified || newTime >= oldTime)
      ? candidate
      : previous;
    const fallback = preferred === candidate ? previous : candidate;
    resources.set(candidate.key, {
      ...fallback,
      ...preferred,
      floor: preferred.floorVerified && preferred.floor !== null ? preferred.floor : fallback.floor,
      floorVerified: preferred.floorVerified || fallback.floorVerified,
      floorUpdatedAt: Math.max(oldTime, newTime) || null,
      floorCalculationVersion: preferred.floorCalculationVersion ?? fallback.floorCalculationVersion,
      latestSaleAt: Math.max(numberValue(preferred.latestSaleAt) ?? 0, numberValue(fallback.latestSaleAt) ?? 0) || null,
      imageUrl: preferred.imageUrl ?? fallback.imageUrl,
    });
  }
  return [...others, ...resources.values()];
}
const TRADEABLE_BATCH_SIZE = 3;
const TRADEABLE_PRIORITY_BATCH_SIZE = 3;
const WATCHLIST_MAX_ITEMS = 30;
const WATCHLIST_ACTIVE_SECONDS = 30 * 24 * 60 * 60;
const TRADEABLE_REQUEST_GAP_MS = 12000; // Stay above the Community API's 10-second throttle backoff.
const YEAR_SECONDS = 365 * 24 * 60 * 60;
const HISTORY_RANGE_SECONDS: Record<string, number> = {
  "1h": 3600,
  "6h": 21600,
  "24h": 86400,
  "7d": 604800,
  "30d": 2592000,
  "1y": YEAR_SECONDS,
};

function json(data: unknown, status = 200, cacheControl = "no-store"): Response {
  return new Response(JSON.stringify(data), {
    status,
    headers: {
      "content-type": "application/json; charset=utf-8",
      "cache-control": cacheControl,
      "access-control-allow-origin": "*",
      "access-control-allow-methods": "GET, OPTIONS",
      "access-control-allow-headers": "Content-Type",
    },
  });
}

async function withEdgeCache(
  request: Request,
  ttlSeconds: number,
  load: () => Promise<Response>
): Promise<Response> {
  const cacheKey = new Request(new URL(request.url).toString(), { method: "GET" });
  let edgeCache: Cache | null = null;

  try {
    edgeCache = caches.default;
    const cached = await edgeCache.match(cacheKey);
    if (cached) return cached;
  } catch {
    // Cache API errors must not make the public API unavailable.
    edgeCache = null;
  }

  const response = await load();
  if (!edgeCache || response.status !== 200) return response;

  try {
    const headers = new Headers(response.headers);
    headers.set("Cache-Control", "public, max-age=" + ttlSeconds);
    headers.set("CDN-Cache-Control", "max-age=" + ttlSeconds);
    const cacheable = new Response(response.clone().body, {
      status: response.status,
      statusText: response.statusText,
      headers,
    });
    await edgeCache.put(cacheKey, cacheable);
  } catch {
    // A cache write failure should not affect the live response.
  }
  return response;
}

function asRecord(value: unknown): JsonRecord | null {
  return value !== null && typeof value === "object" && !Array.isArray(value)
    ? (value as JsonRecord)
    : null;
}

function getCaseInsensitive(record: JsonRecord | null, wanted: string): unknown {
  if (!record) return undefined;
  const key = Object.keys(record).find((candidate) => candidate.toLowerCase() === wanted.toLowerCase());
  return key === undefined ? undefined : record[key];
}

function numberValue(value: unknown, depth = 0): NullableNumber {
  if (depth > 3 || value === null || value === undefined) return null;
  if (typeof value === "number") return Number.isFinite(value) ? value : null;
  if (typeof value === "string") {
    const parsed = Number(value.trim().replace(",", "."));
    return Number.isFinite(parsed) ? parsed : null;
  }
  const object = asRecord(value);
  if (object) {
    for (const key of ["price", "value", "amount", "total"]) {
      const parsed = numberValue(getCaseInsensitive(object, key), depth + 1);
      if (parsed !== null) return parsed;
    }
  }
  return null;
}

function firstNumber(records: Array<JsonRecord | null>, keys: string[]): NullableNumber {
  for (const record of records) {
    for (const key of keys) {
      const parsed = numberValue(getCaseInsensitive(record, key));
      if (parsed !== null) return parsed;
    }
  }
  return null;
}

function unwrapReport(payload: unknown): JsonRecord {
  let current: unknown = payload;
  for (let i = 0; i < 4; i += 1) {
    const record = asRecord(current);
    const nested = asRecord(getCaseInsensitive(record, "data"));
    if (!nested) break;
    current = nested;
  }
  const result = asRecord(current);
  if (!result) throw new Error("Marketplace Activity devolvió un JSON inesperado");
  return result;
}

function looksLikeItemMap(record: JsonRecord): boolean {
  const entries = Object.entries(record);
  if (!entries.length) return false;
  const valid = entries.filter(([key, value]) => /^(?:[a-z][a-z0-9-]*-\d+)$/i.test(key) && asRecord(value));
  return valid.length > 0 && valid.length >= Math.ceil(entries.length * 0.8);
}

function findItemsMap(value: unknown, depth = 0): JsonRecord | null {
  if (depth > 8) return null;
  const record = asRecord(value);
  if (!record) return null;

  const items = asRecord(getCaseInsensitive(record, "items"));
  if (items && (looksLikeItemMap(items) || Object.keys(items).length === 0)) return items;
  if (looksLikeItemMap(record)) return record;

  for (const child of Object.values(record)) {
    const found = findItemsMap(child, depth + 1);
    if (found) return found;
  }
  return null;
}

function itemNameForKey(itemKey: string, item: JsonRecord): { name: string; collection: string; itemId: string } {
  const suppliedName = getCaseInsensitive(item, "name");
  const itemId = itemKey.slice(itemKey.lastIndexOf("-") + 1);
  const collection = itemKey.slice(0, Math.max(0, itemKey.lastIndexOf("-")));
  const knownName = ITEM_NAMES[itemId];
  const name = typeof suppliedName === "string" && suppliedName.trim()
    ? suppliedName.trim()
    : knownName || itemKey;
  return { name, collection, itemId };
}

function normalizeItem(itemKey: string, rawItem: unknown): MarketplaceItem | null {
  const item = asRecord(rawItem);
  if (!item) return null;

  const market = asRecord(getCaseInsensitive(item, "market"))
    || asRecord(getCaseInsensitive(item, "snapshot"))
    || item;
  const stats = asRecord(getCaseInsensitive(item, "stats")) || item;
  const nameParts = itemNameForKey(itemKey, item);
  const sourceCollection = nameParts.collection.toLowerCase();
  const isResourceItem = RESOURCE_ITEM_IDS.has(Number(nameParts.itemId)) &&
    (sourceCollection === "resources" || sourceCollection === "collectibles" || RESOURCE_ID_BY_NAME.has(nameParts.name.trim().toLowerCase()));
  const canonicalName = isResourceItem ? (ITEM_NAMES[nameParts.itemId] || nameParts.name) : nameParts.name;
  const canonicalKey = isResourceItem ? "resources-" + nameParts.itemId : itemKey;
  const collection = isResourceItem ? "resources" : sourceCollection;
  const reportedFloor = firstNumber([market, item], ["floor"]);
  const floor: NullableNumber = isResourceItem ? null : reportedFloor;
  const floorVerified = !isResourceItem && floor !== null;
  const bestOffer = firstNumber([market, item], ["bestOffer", "best_offer"]);
  // Marketplace Activity supplies order-book metrics; completed sales are enriched separately from Tradeable.
  const latest: NullableNumber = null;
  const low = firstNumber([stats, item], ["low"]);
  const high = firstNumber([stats, item], ["high"]);
  const volume = firstNumber([stats, item], ["volume"]);
  const trades = firstNumber([stats, item], ["trades", "tradeCount", "trade_count"]);
  const quantity = firstNumber([stats, item], ["quantity"]);
  const listingCount = firstNumber([market, item], ["listingCount", "listing_count"]);
  const offerCount = firstNumber([market, item], ["offerCount", "offer_count"]);
  // All calculator/alert reference prices use the latest completed sale only.
  // Floor remains a separate order-book metric and is never a price fallback.
  const referencePrice = latest;
  const rawImage = getCaseInsensitive(market, "image") ?? getCaseInsensitive(item, "image");
  const imageUrl = typeof rawImage === "string" ? rawImage.trim() || null : null;

  return {
    key: canonicalKey,
    name: canonicalName,
    collection,
    tradeableCollection: tradeableCollectionForItem(sourceCollection, isResourceItem),
    itemId: nameParts.itemId,
    floor,
    floorVerified,
    floorUpdatedAt: null,
    floorCalculationVersion: null,
    bestOffer,
    latest,
    latestSaleAt: null,
    low,
    high,
    volume,
    trades,
    quantity,
    listingCount,
    offerCount,
    referencePrice,
    imageUrl,
  };
}

function normalizeReport(payload: unknown, capturedAt: number) {
  const root = unwrapReport(payload);
  const itemsMap = findItemsMap(root);
  if (!itemsMap) throw new Error("Marketplace Activity no contiene el catálogo de items esperado");

  const normalizedItems = Object.entries(itemsMap)
    .map(([key, value]) => normalizeItem(key, value))
    .filter((item): item is MarketplaceItem => item !== null);
  const uniqueItems = new Map<string, MarketplaceItem>();
  for (const item of normalizedItems) {
    const previous = uniqueItems.get(item.key);
    if (!previous) {
      uniqueItems.set(item.key, item);
      continue;
    }
    const preferCurrent =
      (item.collection === "resources" && previous.collection !== "resources") ||
      (item.floorVerified && !previous.floorVerified) ||
      (item.latestSaleAt ?? 0) > (previous.latestSaleAt ?? 0) ||
      (!!item.imageUrl && !previous.imageUrl);
    const preferred = preferCurrent ? item : previous;
    const fallback = preferCurrent ? previous : item;
    uniqueItems.set(item.key, {
      ...fallback,
      ...preferred,
      floor: preferred.floorVerified ? preferred.floor : fallback.floor,
      floorVerified: preferred.floorVerified || fallback.floorVerified,
      floorUpdatedAt: preferred.floorUpdatedAt ?? fallback.floorUpdatedAt,
      latest: (preferred.latestSaleAt ?? 0) >= (fallback.latestSaleAt ?? 0) ? preferred.latest : fallback.latest,
      latestSaleAt: Math.max(preferred.latestSaleAt ?? 0, fallback.latestSaleAt ?? 0) || null,
      imageUrl: preferred.imageUrl ?? fallback.imageUrl,
    });
  }
  const items = canonicalizeStoredMarketplaceItems([...uniqueItems.values()]);
  if (!items.length) throw new Error("Marketplace Activity no devolvió items reconocibles");

  const totals = asRecord(getCaseInsensitive(root, "totals"));
  const flowerPrice = firstNumber([root], ["flowerPrice", "flower_price"]);
  const volume = firstNumber([root, totals], ["volume", "totalVolume", "total_volume"]);
  const tradeCount = firstNumber([root, totals], ["trades", "tradeCount", "totalTrades", "trade_count"]);
  const reportDate = getCaseInsensitive(root, "date") ?? getCaseInsensitive(root, "reportDate");

  return {
    capturedAt,
    reportDate: typeof reportDate === "string" ? reportDate : new Date(capturedAt * 1000).toISOString().slice(0, 10),
    volume,
    tradeCount,
    flowerPrice,
    items,
  };
}

type TradeableSale = { price: number; fulfilledAt: number };



function latestTradeableSale(payload: unknown): TradeableSale | null {
  const envelope = asRecord(payload);
  const data = asRecord(getCaseInsensitive(envelope, "data")) || envelope;
  const history = asRecord(getCaseInsensitive(data, "history"));
  const sales = getCaseInsensitive(history, "sales");
  if (!Array.isArray(sales)) return null;

  let latest: TradeableSale | null = null;
  for (const rawSale of sales) {
    const sale = asRecord(rawSale);
    if (!sale) continue;
    const totalSfl = numberValue(getCaseInsensitive(sale, "sfl"));
    const quantity = numberValue(getCaseInsensitive(sale, "quantity"));
    const fulfilledAt = numberValue(getCaseInsensitive(sale, "fulfilledAt"));
    if (totalSfl === null || totalSfl <= 0 || quantity === null || quantity <= 0 ||
        fulfilledAt === null || fulfilledAt <= 0) continue;

    const price = totalSfl / quantity;
    if (!Number.isFinite(price) || price <= 0) continue;
    if (!latest || fulfilledAt > latest.fulfilledAt) latest = { price, fulfilledAt };
  }
  return latest;
}

function wait(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function rotateMarketplaceItems(items: MarketplaceItem[], lastKey: string | null): MarketplaceItem[] {
  if (!items.length || !lastKey) return items;
  const previousIndex = items.findIndex((item) => item.key === lastKey);
  if (previousIndex < 0) return items;
  return [...items.slice(previousIndex + 1), ...items.slice(0, previousIndex + 1)];
}

/**
 * Checks watched objects first, then uses remaining request capacity for the
 * background catalogue scan. At most three Tradeable requests run per minute.
 */
async function scanTradeableBatch(env: Env, initialDelayMs = 0): Promise<void> {
  const apiKey = env.SFL_COMMUNITY_API_KEY?.trim();
  if (!apiKey) throw new Error("Falta el secreto SFL_COMMUNITY_API_KEY en Cloudflare Workers");

  const now = Math.floor(Date.now() / 1000);
  const [scanState, priorityState, marketState, watchlistState] = await Promise.all([
    env.DB.prepare("SELECT last_item_key, last_scan_at FROM tradeable_scan_state WHERE id=1")
      .first<{ last_item_key: string | null; last_scan_at: number | null }>(),
    env.DB.prepare("SELECT last_item_key FROM tradeable_priority_scan_state WHERE id=1")
      .first<{ last_item_key: string | null }>(),
    env.DB.prepare("SELECT items_json FROM marketplace_state WHERE id=1")
      .first<{ items_json: string }>(),
    env.DB.prepare(
      "SELECT item_key, collection, item_id FROM marketplace_watchlist " +
      "WHERE updated_at >= ? GROUP BY item_key, collection, item_id ORDER BY item_key"
    ).bind(now - WATCHLIST_ACTIVE_SECONDS).all<{ item_key: string; collection: string; item_id: string }>(),
  ]);
  if (!marketState?.items_json) return;

  const sourceItems = JSON.parse(marketState.items_json) as MarketplaceItem[];
  const items = canonicalizeStoredMarketplaceItems(sourceItems);
  const candidates = items
    .filter((item) => TRADEABLE_COLLECTIONS.has((item.collection || "").toLowerCase()) || isResourceMarketplaceItem(item))
    .sort((a, b) => a.key.localeCompare(b.key));
  if (!candidates.length) return;

  const watchedKeys = new Set((watchlistState.results || []).map((item) => item.item_key));
  const priorityCandidates = candidates.filter((item) =>
    watchedKeys.has(item.key) ||
    (isResourceMarketplaceItem(item) &&
      (item.floorVerified !== true || item.floorUpdatedAt === null ||
       now - Number(item.floorUpdatedAt) >= RESOURCE_FLOOR_MAX_AGE_SECONDS))
  );
  const backgroundCandidates = candidates.filter((item) => !watchedKeys.has(item.key));
  const priorityCount = Math.min(TRADEABLE_PRIORITY_BATCH_SIZE, priorityCandidates.length);
  const priorityBatch = rotateMarketplaceItems(priorityCandidates, priorityState?.last_item_key)
    .sort((a, b) =>
      Number(PRIORITY_RESOURCE_ITEM_IDS.has(Number(b.itemId))) -
      Number(PRIORITY_RESOURCE_ITEM_IDS.has(Number(a.itemId)))
    )
    .slice(0, priorityCount);
  const priorityBatchKeys = new Set(priorityBatch.map((item) => item.key));
  const backgroundSlots = Math.max(0, TRADEABLE_BATCH_SIZE - priorityBatch.length);
  const backgroundBatch = rotateMarketplaceItems(
    backgroundCandidates.filter((item) => !priorityBatchKeys.has(item.key)),
    scanState?.last_item_key
  ).slice(0, backgroundSlots);
  const batch = [...priorityBatch, ...backgroundBatch];
  if (!batch.length) return;
  let lastItemKey = scanState?.last_item_key ?? null;
  let lastPriorityItemKey = priorityState?.last_item_key ?? null;
  let processed = 0;
  let changed = items.length !== sourceItems.length;
  let lastError: string | null = null;

  for (let i = 0; i < batch.length; i += 1) {
    const item = batch[i];
    if (i === 0 && initialDelayMs > 0) await wait(initialDelayMs);
    else if (i > 0) await wait(TRADEABLE_REQUEST_GAP_MS);

    const url = new URL(TRADEABLE_URL);
    url.searchParams.set("type", "tradeable");
    url.searchParams.set("collection", item.tradeableCollection || item.collection);
    url.searchParams.set("id", item.itemId);

    try {
      const response = await fetch(url.toString(), {
        headers: {
          accept: "application/json",
          "user-agent": "AlarmaSFL/1.5",
          "x-api-key": apiKey,
        },
        signal: AbortSignal.timeout(7000),
      });

      if (response.status === 401) {
        lastError = "Tradeable API respondió 401: revisa la clave de Community API";
        break;
      }
      if (response.status === 429) {
        lastError = "Tradeable API respondió 429: se continuará en la próxima ejecución";
        break;
      }
      if (response.status === 400 || response.status === 404) {
        lastError = "Tradeable API respondió HTTP " + response.status + " para " + item.key + "; se omite este objeto y continúa el escaneo";
        if (priorityBatchKeys.has(item.key)) lastPriorityItemKey = item.key;
        else lastItemKey = item.key;
        processed += 1;
        continue;
      }
      if (!response.ok) {
        lastError = "Tradeable API respondió HTTP " + response.status;
        break;
      }

      const payload: unknown = await response.json();
      if (item.collection === "resources") {
        const listingFloorRaw = tradeableResourceFloor(payload);
        const listingFloor = item.name.toLowerCase() === "pepper" && listingFloorRaw !== null && listingFloorRaw > 1
          ? null
          : listingFloorRaw;
        if (item.floorVerified !== true || item.floor !== listingFloor ||
            item.floorUpdatedAt === null || now - Number(item.floorUpdatedAt) >= RESOURCE_FLOOR_MAX_AGE_SECONDS) {
          item.floor = listingFloor;
          item.floorVerified = true;
          item.floorUpdatedAt = now;
          item.floorCalculationVersion = RESOURCE_FLOOR_CALCULATION_VERSION;
          changed = true;
        }
      }
      const sale = latestTradeableSale(payload);
      if (sale && sale.fulfilledAt > (item.latestSaleAt ?? 0)) {
        item.latest = sale.price;
        item.latestSaleAt = sale.fulfilledAt;
        changed = true;
      }
      if (priorityBatchKeys.has(item.key)) lastPriorityItemKey = item.key;
      else lastItemKey = item.key;
      processed += 1;
    } catch (error) {
      lastError = error instanceof Error ? error.message : "Error consultando Tradeable API";
      break;
    }
  }

  if (changed) {
    const itemsJson = JSON.stringify(items);
    const latestPricesJson = JSON.stringify(buildLatestPriceMap(items));
    const updatedAt = Math.floor(Date.now() / 1000);
    await Promise.all([
      env.DB.prepare("UPDATE marketplace_state SET items_json=? WHERE id=1")
        .bind(itemsJson).run(),
      env.DB.prepare(
        "INSERT INTO marketplace_price_state (id, updated_at, prices_json) VALUES (1, ?, ?) " +
        "ON CONFLICT(id) DO UPDATE SET updated_at=excluded.updated_at, prices_json=excluded.prices_json"
      ).bind(updatedAt, latestPricesJson).run(),
    ]);
  }

  const scannedAt = processed > 0 ? Math.floor(Date.now() / 1000) : scanState?.last_scan_at ?? null;
  await Promise.all([
    env.DB.prepare(
      "INSERT INTO tradeable_scan_state (id, last_item_key, last_scan_at, last_error) " +
      "VALUES (1, ?, ?, ?) ON CONFLICT(id) DO UPDATE SET " +
      "last_item_key=excluded.last_item_key, last_scan_at=excluded.last_scan_at, last_error=excluded.last_error"
    ).bind(lastItemKey, scannedAt, lastError).run(),
    env.DB.prepare(
      "INSERT INTO tradeable_priority_scan_state (id, last_item_key, last_scan_at, last_error) " +
      "VALUES (1, ?, ?, ?) ON CONFLICT(id) DO UPDATE SET " +
      "last_item_key=excluded.last_item_key, last_scan_at=excluded.last_scan_at, last_error=excluded.last_error"
    ).bind(lastPriorityItemKey, scannedAt, lastError).run(),
  ]);
}



async function capture(env: Env): Promise<{ count: number; capturedAt: number; historySaved: boolean }> {
  const apiKey = env.SFL_COMMUNITY_API_KEY?.trim();
  if (!apiKey) throw new Error("Falta el secreto SFL_COMMUNITY_API_KEY en Cloudflare Workers");

  const response = await fetch(COMMUNITY_URL, {
    headers: {
      accept: "application/json",
      "user-agent": "AlarmaSFL/1.4",
      "x-api-key": apiKey,
    },
    signal: AbortSignal.timeout(8000),
  });

  if (response.status === 401) throw new Error("Community API respondió 401: revisa la API key, VIP y nivel de la granja");
  if (response.status === 429) throw new Error("Community API respondió 429: límite de solicitudes; se reintentará en la próxima captura");
  if (!response.ok) throw new Error("Community API respondió HTTP " + response.status);

  const payload: unknown = await response.json();
  const capturedAt = Math.floor(Date.now() / 1000);
  const report = normalizeReport(payload, capturedAt);

  // Preserve previously verified per-item sales when the catalogue snapshot refreshes.
  const previousState = await env.DB.prepare(
    "SELECT items_json FROM marketplace_state WHERE id=1"
  ).first<{ items_json: string }>();
  if (previousState?.items_json) {
    const previousItems = JSON.parse(previousState.items_json) as MarketplaceItem[];
    const previousByKey = new Map(previousItems.map((item) => [item.key, item]));
    report.items = report.items.map((item) => {
      const previous = previousByKey.get(item.key);
      const previousSaleAt = numberValue(previous?.latestSaleAt);
      const previousSalePrice = numberValue(previous?.latest);
      const keepSale = previousSaleAt !== null && previousSalePrice !== null;
      const keepResourceFloor = item.collection === "resources" &&
        previous?.floorCalculationVersion === RESOURCE_FLOOR_CALCULATION_VERSION &&
        previous.floorVerified === true && numberValue(previous.floorUpdatedAt) !== null;
      return {
        ...item,
        latest: keepSale ? previousSalePrice : item.latest,
        latestSaleAt: keepSale ? previousSaleAt : item.latestSaleAt,
        floor: keepResourceFloor ? previous.floor : item.floor,
        floorVerified: keepResourceFloor ? true : item.floorVerified,
        floorUpdatedAt: keepResourceFloor ? previous.floorUpdatedAt : item.floorUpdatedAt,
        floorCalculationVersion: keepResourceFloor ? previous.floorCalculationVersion : item.floorCalculationVersion,
      };
    });
  }

  const itemsJson = JSON.stringify(report.items);
  if (itemsJson.length > 1_500_000) throw new Error("El informe del mercado supera el tamaño seguro de almacenamiento");

  // El catálogo detallado y el caché de precios se guardan por separado.
  const priceMap = buildLatestPriceMap(report.items);
  const pricesJson = JSON.stringify(priceMap);
  await Promise.all([
    env.DB.prepare(
      "INSERT INTO marketplace_state (id, last_attempt_at, captured_at, report_date, volume, trade_count, flower_price_usd, items_json, last_error) " +
      "VALUES (1, ?, ?, ?, ?, ?, ?, ?, NULL) ON CONFLICT(id) DO UPDATE SET " +
      "last_attempt_at=excluded.last_attempt_at, captured_at=excluded.captured_at, report_date=excluded.report_date, " +
      "volume=excluded.volume, trade_count=excluded.trade_count, flower_price_usd=excluded.flower_price_usd, " +
      "items_json=excluded.items_json, last_error=NULL"
    ).bind(capturedAt, capturedAt, report.reportDate, report.volume, report.tradeCount, report.flowerPrice, itemsJson).run(),
    env.DB.prepare(
      "INSERT INTO marketplace_price_state (id, updated_at, prices_json) VALUES (1, ?, ?) " +
      "ON CONFLICT(id) DO UPDATE SET updated_at=excluded.updated_at, prices_json=excluded.prices_json"
    ).bind(capturedAt, pricesJson).run(),
  ]);

  // Publica una sola copia compartida para que los teléfonos no consulten D1.

  // El precio actual se actualiza cada 5 min. El historial detallado se guarda cada 15 min.
  const minute = new Date(capturedAt * 1000).getUTCMinutes();
  const historySaved = minute % 15 >= 10;
  if (historySaved) {
    // Detailed time-series history is only useful for items explicitly watched
    // by the user. Keep the two default widget crops for backward compatibility.
    // Writing every catalogue item every 15 minutes exhausted the D1 free quota.
    const activeWatchlist = await env.DB.prepare(
      "SELECT DISTINCT item_key FROM marketplace_watchlist WHERE updated_at >= ?"
    ).bind(capturedAt - WATCHLIST_ACTIVE_SECONDS)
      .all<{ item_key: string }>();
    const historyKeys = new Set((activeWatchlist.results || []).map((item) => item.item_key));
    const historyItems = report.items.filter((item) => {
      const hasVerifiedPrice = item.collection === "resources"
        ? item.floorVerified === true && item.floor !== null && item.floor > 0 && item.floorUpdatedAt !== null
        : item.latest !== null && item.latest > 0;
      return hasVerifiedPrice &&
        (historyKeys.has(item.key) || item.name.toLowerCase() === "pepper" || item.name.toLowerCase() === "blueberry");
    });
    const statements = historyItems
      .map((item) => env.DB.prepare(
        "INSERT INTO marketplace_history (item_key, item_name, sample_bucket, captured_at, floor, latest, best_offer, low, high, volume, trades, quantity, listing_count, offer_count, reference_price) " +
        "VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?) " +
        "ON CONFLICT(item_key, sample_bucket) DO UPDATE SET captured_at=excluded.captured_at, " +
        "floor=excluded.floor, latest=excluded.latest, best_offer=excluded.best_offer, low=excluded.low, high=excluded.high, " +
        "volume=excluded.volume, trades=excluded.trades, quantity=excluded.quantity, listing_count=excluded.listing_count, " +
        "offer_count=excluded.offer_count, reference_price=excluded.reference_price"
      ).bind(
        item.key, item.name, Math.floor(capturedAt / 900), capturedAt,
        item.floor, item.latest, item.bestOffer, item.low, item.high, item.volume, item.trades,
        item.quantity, item.listingCount, item.offerCount,
        item.collection === "resources" ? item.floor : item.latest
      ));

    // D1 batches are chunked to keep each transaction comfortably below statement limits.
    for (let i = 0; i < statements.length; i += 100) {
      await env.DB.batch(statements.slice(i, i + 100));
    }
  }

  const date = new Date(capturedAt * 1000);
  if (date.getUTCHours() === 0 && date.getUTCMinutes() < 5) {
    const cutoff = capturedAt - YEAR_SECONDS;
    await env.DB.batch([
      env.DB.prepare("DELETE FROM price_history WHERE captured_at < ?").bind(cutoff),
      env.DB.prepare("DELETE FROM marketplace_history WHERE captured_at < ?").bind(cutoff),
    ]);
  }

  return { count: report.items.length, capturedAt, historySaved };
}

function currentReferencePrice(item: MarketplaceItem, now = Math.floor(Date.now() / 1000)): NullableNumber {
  if (isResourceMarketplaceItem(item)) {
    const updatedAt = numberValue(item.floorUpdatedAt);
    const floor = item.floorVerified === true ? numberValue(item.floor) : null;
    if (updatedAt === null || now - updatedAt > RESOURCE_FLOOR_MAX_AGE_SECONDS) return null;
    if (item.name.toLowerCase() === "pepper" && floor !== null && floor > 1) return null;
    return floor !== null && floor > 0 ? floor : null;
  }
  const latest = numberValue(item.latest);
  return latest !== null && latest > 0 ? latest : null;
}

function buildLatestPriceMap(items: MarketplaceItem[]): Record<string, number> {
  const prices: Record<string, number> = {};
  for (const item of items) {
    const price = currentReferencePrice(item);
    if (price === null) continue;
    const key = Object.prototype.hasOwnProperty.call(prices, item.name) ? item.key : item.name;
    prices[key] = price;
  }
  return prices;
}

async function getCurrentPrices(env: Env, forceRefresh = false): Promise<Response> {
  const catalogue = await env.DB.prepare(
    "SELECT captured_at, items_json FROM marketplace_state WHERE id=1"
  ).first<{ captured_at: number; items_json: string }>();

  if (!catalogue || catalogue.captured_at <= 0) {
    return json({ error: "Aún no hay catálogo de Marketplace Activity", reference_metric: "resource floor per unit / latest completed sale in FLOWER" }, 503);
  }

  const items = canonicalizeStoredMarketplaceItems(JSON.parse(catalogue.items_json) as MarketplaceItem[]);
  const prices = buildLatestPriceMap(items);
  const latestSaleAt = items.reduce((latest, item) => {
    const saleAt = numberValue(item.latestSaleAt);
    return saleAt !== null && saleAt > latest ? saleAt : latest;
  }, 0);

  // Rebuild from verified sales on every read. The old compact cache may have
  // floor values from earlier versions and is deliberately never used as fallback.
  return json({
    market: "p2p",
    updated_at: latestSaleAt || catalogue.captured_at,
    reference_metric: "resource floor per unit / latest completed sale in FLOWER",
    resource_floor_calculation_version: RESOURCE_FLOOR_CALCULATION_VERSION,
    price_count: Object.keys(prices).length,
    prices,
  }, 200, forceRefresh ? "no-store" : "public, max-age=60, stale-while-revalidate=300, stale-if-error=3600");
}

function marketplaceCatalogVersion(items: MarketplaceItem[]): string {
  const structural = items
    .map((item) => [item.key, item.name, item.collection, item.itemId, item.imageUrl ?? ""].join("\\t"))
    .sort()
    .join("\\n");
  let hash = 2166136261;
  for (let index = 0; index < structural.length; index += 1) {
    hash ^= structural.charCodeAt(index);
    hash = Math.imul(hash, 16777619);
  }
  return items.length.toString() + "-" + (hash >>> 0).toString(16);
}

async function getMarketplaceVersion(env: Env): Promise<Response> {

  const row = await env.DB.prepare(
    "SELECT captured_at, items_json, last_error FROM marketplace_state WHERE id=1"
  ).first<{ captured_at: number; items_json: string; last_error: string | null }>();
  if (!row || row.captured_at <= 0) {
    return json({ error: row?.last_error || "Aún no hay catálogo de Marketplace Activity" }, 503);
  }
  const items = canonicalizeStoredMarketplaceItems(JSON.parse(row.items_json) as MarketplaceItem[]);
  const response = {
    market: "p2p",
    catalog_version: marketplaceCatalogVersion(items),
    item_count: items.length,
    captured_at: row.captured_at,
  };

  return json(response, 200, "public, max-age=300, stale-while-revalidate=3600, stale-if-error=86400");
}

async function getMarketplaceCurrent(env: Env, forceRefresh = false): Promise<Response> {

  const row = await env.DB.prepare(
    "SELECT captured_at, report_date, volume, trade_count, flower_price_usd, items_json, last_error FROM marketplace_state WHERE id=1"
  ).first<{
    captured_at: number;
    report_date: string | null;
    volume: number | null;
    trade_count: number | null;
    flower_price_usd: number | null;
    items_json: string;
    last_error: string | null;
  }>();
  if (!row || row.captured_at <= 0) return json({ error: row?.last_error || "Aún no hay capturas de Marketplace Activity" }, 503);

  const items = canonicalizeStoredMarketplaceItems(JSON.parse(row.items_json) as MarketplaceItem[]);
  const response = {
    market: "p2p",
    captured_at: row.captured_at,
    report_date: row.report_date,
    volume: row.volume,
    trade_count: row.trade_count,
    flower_price_usd: row.flower_price_usd,
    catalog_version: marketplaceCatalogVersion(items),
    items,
  };

  return json(response, 200, forceRefresh ? "no-store" : "public, max-age=300, stale-while-revalidate=3600, stale-if-error=86400");
}

async function getPriceHistory(env: Env, url: URL): Promise<Response> {
  const crop = (url.searchParams.get("crop") || "").trim();
  if (!crop || crop.length > 120) return json({ error: "Parámetro crop requerido (máximo 120 caracteres)" }, 400);
  const range = url.searchParams.get("range") || "24h";
  const duration = HISTORY_RANGE_SECONDS[range];
  if (!duration) return json({ error: "Rango no válido" }, 400);
  const now = Math.floor(Date.now() / 1000);
  const cutoff = now - duration;

  const catalogue = await env.DB.prepare(
    "SELECT items_json FROM marketplace_state WHERE id=1"
  ).first<{ items_json: string }>();
  const catalogueItems = catalogue?.items_json
    ? canonicalizeStoredMarketplaceItems(JSON.parse(catalogue.items_json) as MarketplaceItem[])
    : [];
  const matchingItem = catalogueItems.find((item) =>
    item.name.toLowerCase() === crop.toLowerCase() || item.key.toLowerCase() === crop.toLowerCase()
  );
  const isResource = !!matchingItem && isResourceMarketplaceItem(matchingItem);
  const currentColumn = isResource ? "floor" : "latest";
  const current = await env.DB.prepare(
    "SELECT " + currentColumn + " AS price, captured_at FROM marketplace_history " +
    "WHERE (item_name=? COLLATE NOCASE OR item_key=? COLLATE NOCASE) AND captured_at>=? ORDER BY captured_at ASC"
  ).bind(crop, crop, cutoff).all<{ price: number | null; captured_at: number }>();
  const byTime = new Map<number, number>();
  if (!isResource) {
    const legacy = await env.DB.prepare(
      "SELECT price, captured_at FROM price_history WHERE market='p2p' AND crop=? AND captured_at>=? ORDER BY captured_at ASC"
    ).bind(crop, cutoff).all<{ price: number; captured_at: number }>();
    for (const row of legacy.results) byTime.set(row.captured_at, row.price);
  }
  for (const row of current.results) {
    if (row.price !== null && row.price > 0) byTime.set(row.captured_at, row.price);
  }
  const points = [...byTime.entries()].sort((a, b) => a[0] - b[0])
    .map(([timestamp, price]) => ({ t: timestamp * 1000, p: price }));
  return json({ market: "p2p", crop, range, points });
}

async function getMarketplaceHistory(env: Env, url: URL): Promise<Response> {
  const item = (url.searchParams.get("item") || "").trim();
  if (!item || item.length > 160) return json({ error: "Parámetro item requerido (máximo 160 caracteres)" }, 400);
  const range = url.searchParams.get("range") || "24h";
  const duration = HISTORY_RANGE_SECONDS[range];
  if (!duration) return json({ error: "Rango no válido" }, 400);

  const metric = url.searchParams.get("metric") || "floor";
  const columns: Record<string, string> = {
    floor: "floor",
    bestOffer: "best_offer",
    latest: "latest",
    low: "low",
    high: "high",
    volume: "volume",
    trades: "trades",
    quantity: "quantity",
    listingCount: "listing_count",
    offerCount: "offer_count",
    referencePrice: "reference_price",
  };
  const column = columns[metric];
  if (!column) return json({ error: "Métrica no válida" }, 400);

  const cutoff = Math.floor(Date.now() / 1000) - duration;

  // Prefer the immutable marketplace key (e.g. collectibles-262). Display
  // names can be repeated across collections and community economies; matching
  // both key and name silently merges unrelated items into one chart.
  const isMarketplaceKey = /^(?:[a-z][a-z0-9]*-)+\d+$/i.test(item);
  let itemKey = item;
  if (!isMarketplaceKey) {
    const matches = await env.DB.prepare(
      "SELECT DISTINCT item_key, item_name FROM marketplace_history WHERE item_name=? COLLATE NOCASE ORDER BY item_key"
    ).bind(item).all<{ item_key: string; item_name: string }>();

    if (matches.results.length > 1) {
      return json({
        error: "El nombre coincide con varios objetos del mercado. Usa la clave exacta del item.",
        item,
        matches: matches.results.map((row) => ({ key: row.item_key, name: row.item_name })),
      }, 409);
    }
    if (matches.results.length === 0) {
      return json({ error: "No hay historial para este objeto", item }, 404);
    }
    itemKey = matches.results[0].item_key;
  }

  const sql = "SELECT captured_at, " + column + " AS value FROM marketplace_history " +
    "WHERE item_key=? COLLATE NOCASE AND captured_at>=? ORDER BY captured_at ASC";
  const rows = await env.DB.prepare(sql).bind(itemKey, cutoff)
    .all<{ captured_at: number; value: number | null }>();

  return json({
    market: "p2p",
    item: itemKey,
    metric,
    range,
    points: rows.results.filter((row) => row.value !== null)
      .map((row) => ({ t: row.captured_at * 1000, p: row.value })),
  });
}

async function getFarm(env: Env, farmId: string, forceRefresh = false): Promise<Response> {

  const apiKey = env.SFL_COMMUNITY_API_KEY?.trim();
  if (!apiKey) return json({ error: "Community API no configurada en el servidor" }, 503);

  const response = await fetch(
    "https://api.sunflower-land.com/community/farms/" + encodeURIComponent(farmId),
    {
      headers: {
        accept: "application/json",
        "user-agent": "AlarmaSFL/1.5",
        "x-api-key": apiKey,
      },
      signal: AbortSignal.timeout(20000),
    }
  );

  if (response.status === 401) return json({ error: "Community API rechazó la clave del servidor" }, 502);
  if (response.status === 404) return json({ error: "No se encontró una granja con ese Farm ID" }, 404);
  if (response.status === 429) return json({ error: "La Community API alcanzó su límite. Inténtalo más tarde." }, 429);
  if (!response.ok) return json({ error: "Community API respondió HTTP " + response.status }, 502);

  const payload: unknown = await response.json();
  const result = { farm_id: farmId, source: "Sunflower Land Community API", data: payload };

  return json(result, 200, forceRefresh ? "no-store" : "public, max-age=300, stale-while-revalidate=900, stale-if-error=86400");
}



const PUBLIC_COMMUNITY_DATA_TYPES = new Set([
  "auctions",
  "discordAnnouncements",
  "marketplaceProfile",
  "ticketLeaderboard",
  "marksLeaderboard",
  "statsLeaderboard",
]);

async function getCommunityData(env: Env, type: string, farmId?: string, forceRefresh = false): Promise<Response> {
  const apiKey = env.SFL_COMMUNITY_API_KEY?.trim();
  if (!apiKey) return json({ error: "Community API no configurada en el servidor" }, 503);

  const upstream = new URL("https://api.sunflower-land.com/community/data");
  upstream.searchParams.set("type", type);
  if (type === "marketplaceProfile") {
    if (!farmId || !/^[0-9]{1,24}$/.test(farmId)) {
      return json({ error: "Farm ID obligatorio y no válido para marketplaceProfile" }, 400);
    }
    upstream.searchParams.set("farmId", farmId);
  }
  const response = await fetch(upstream.toString(), {
    headers: {
      accept: "application/json",
      "user-agent": "AlarmaSFL/1.5",
      "x-api-key": apiKey,
    },
    signal: AbortSignal.timeout(15000),
  });

  if (!response.ok) {
    const upstreamMessage = (await response.text()).slice(0, 1200);
    const message = response.status === 401
      ? "Community API rechazó la clave del servidor. Verifica que la clave siga vigente y que la cuenta cumpla los requisitos de acceso (VIP y Bumpkin nivel 50 o superior)."
      : response.status === 403
        ? "Community API denegó el acceso a este conjunto de datos para la clave configurada."
      : response.status === 404
        ? "La Community API no reconoce el conjunto de datos: " + type
        : response.status === 429
          ? "La Community API alcanzó su límite. Inténtalo más tarde."
          : "Community API respondió HTTP " + response.status;
    return json({ error: message, upstream_status: response.status, details: upstreamMessage || "La API no devolvió texto de diagnóstico." }, 502);
  }

  const payload: unknown = await response.json();
  const maxAge = type === "discordAnnouncements" || type === "marketplaceProfile" ? 300 : 600;
  return json(payload, 200, forceRefresh ? "no-store" : "public, max-age=" + maxAge + ", stale-while-revalidate=1800, stale-if-error=86400");
}

async function saveWatchlist(request: Request, env: Env): Promise<Response> {
  let payload: unknown;
  try {
    payload = await request.json();
  } catch {
    return json({ error: "El cuerpo de la lista de seguimiento no es JSON válido" }, 400);
  }

  const body = asRecord(payload);
  const clientId = getCaseInsensitive(body, "client_id");
  const rawItems = getCaseInsensitive(body, "items");
  if (typeof clientId !== "string" ||
      !/^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(clientId)) {
    return json({ error: "Identificador de instalación no válido" }, 400);
  }
  if (!Array.isArray(rawItems)) return json({ error: "La lista items es obligatoria" }, 400);
  if (rawItems.length > WATCHLIST_MAX_ITEMS) {
    return json({ error: "Puedes seguir como máximo " + WATCHLIST_MAX_ITEMS + " objetos" }, 400);
  }

  const uniqueItems = new Map<string, { collection: string; itemId: string }>();
  for (const rawItem of rawItems) {
    const item = asRecord(rawItem);
    const collection = getCaseInsensitive(item, "collection");
    const itemId = getCaseInsensitive(item, "id");
    const key = getCaseInsensitive(item, "key");
    if (typeof collection !== "string" || typeof itemId !== "string" ||
        typeof key !== "string" || !TRADEABLE_COLLECTIONS.has(collection.toLowerCase()) ||
        !/^[0-9]{1,12}$/.test(itemId) || key !== collection + "-" + itemId) {
      return json({ error: "Uno de los objetos de seguimiento no tiene una colección o ID válido" }, 400);
    }
    uniqueItems.set(key, { collection: collection.toLowerCase(), itemId });
  }

  const updatedAt = Math.floor(Date.now() / 1000);
  const statements = [
    env.DB.prepare("DELETE FROM marketplace_watchlist WHERE client_id=?").bind(clientId),
    ...Array.from(uniqueItems.entries()).map(([key, item]) =>
      env.DB.prepare(
        "INSERT INTO marketplace_watchlist (client_id, item_key, collection, item_id, updated_at) " +
        "VALUES (?, ?, ?, ?, ?)"
      ).bind(clientId, key, item.collection, item.itemId, updatedAt)
    ),
  ];
  await env.DB.batch(statements);
  return json({ ok: true, tracked_items: uniqueItems.size, priority_scan: true });
}

async function route(request: Request, env: Env): Promise<Response> {
  if (request.method === "OPTIONS") return new Response(null, { status: 204, headers: {
    "access-control-allow-origin": "*",
    "access-control-allow-methods": "GET, PUT, OPTIONS",
    "access-control-allow-headers": "Content-Type",
  }});

  const url = new URL(request.url);
  if (request.method === "PUT" && url.pathname === "/v1/watchlist") {
    return saveWatchlist(request, env);
  }
  if (request.method !== "GET") return json({ error: "Method not allowed" }, 405);
  if (url.pathname === "/v1/health") {
    return withEdgeCache(request, 60, async () => {
    // Do not COUNT(*) across the legacy 580k+ row history table on health
    // checks. It consumed most of the D1 daily row-read allowance for no app value.
    const [latest, scan, priorityScan, watchlist] = await Promise.all([
      env.DB.prepare("SELECT captured_at, report_date, last_attempt_at, last_error FROM marketplace_state WHERE id=1")
        .first<{ captured_at: number; report_date: string | null; last_attempt_at: number | null; last_error: string | null }>(),
      env.DB.prepare("SELECT last_item_key, last_scan_at, last_error FROM tradeable_scan_state WHERE id=1")
        .first<{ last_item_key: string | null; last_scan_at: number | null; last_error: string | null }>(),
      env.DB.prepare("SELECT last_item_key, last_scan_at, last_error FROM tradeable_priority_scan_state WHERE id=1")
        .first<{ last_item_key: string | null; last_scan_at: number | null; last_error: string | null }>(),
      env.DB.prepare("SELECT COUNT(DISTINCT item_key) AS tracked_items FROM marketplace_watchlist WHERE updated_at >= ?")
        .bind(Math.floor(Date.now() / 1000) - WATCHLIST_ACTIVE_SECONDS)
        .first<{ tracked_items: number }>(),
    ]);
    return json({
      ok: true,
      market: "p2p",
      source: "Sunflower Land Community API / Marketplace Activity + Tradeable",
      community_api_key_configured: Boolean(env.SFL_COMMUNITY_API_KEY),
      interval_minutes: 5,
      tradeable_scan_interval_minutes: 1,
      tradeable_last_item_key: scan?.last_item_key ?? null,
      tradeable_last_scan: scan?.last_scan_at ?? null,
      tradeable_last_error: scan?.last_error ?? null,
      tracked_items: watchlist?.tracked_items ?? 0,
      priority_last_item_key: priorityScan?.last_item_key ?? null,
      priority_last_scan: priorityScan?.last_scan_at ?? null,
      priority_last_error: priorityScan?.last_error ?? null,
      history_interval_minutes: 15,
      retention_days: 365,
      last_capture: latest?.captured_at ?? null,
      report_date: latest?.report_date ?? null,
      last_attempt_at: latest?.last_attempt_at ?? null,
      last_error: latest?.last_error ?? null,
      points: null,
    });
    });
  }
  if (url.pathname === "/v1/prices/current") {
    const forceRefresh = url.searchParams.get("refresh") === "1";
    if (forceRefresh) return getCurrentPrices(env, true);
    return withEdgeCache(request, 300, () => getCurrentPrices(env));
  }
  if (url.pathname === "/v1/prices/history") return withEdgeCache(request, 900, () => getPriceHistory(env, url));
  if (url.pathname === "/v1/marketplace/version") return withEdgeCache(request, 300, () => getMarketplaceVersion(env));
  if (url.pathname === "/v1/marketplace/current") {
    const forceRefresh = url.searchParams.get("refresh") === "1";
    if (forceRefresh) return getMarketplaceCurrent(env, true);
    return withEdgeCache(request, 300, () => getMarketplaceCurrent(env));
  }
  if (url.pathname === "/v1/marketplace/history") return withEdgeCache(request, 900, () => getMarketplaceHistory(env, url));
  if (url.pathname === "/v1/community-data") {
    const type = (url.searchParams.get("type") || "").trim();
    if (!PUBLIC_COMMUNITY_DATA_TYPES.has(type)) {
      return json({ error: "Tipo de Community API no permitido" }, 400);
    }
    const farmId = (url.searchParams.get("farmId") || "").trim();
    if (type === "marketplaceProfile" && !/^[0-9]{1,24}$/.test(farmId)) {
      return json({ error: "Farm ID obligatorio y no válido para marketplaceProfile" }, 400);
    }
    const ttl = type === "discordAnnouncements" || type === "marketplaceProfile" ? 300 : 600;
    const forceRefresh = url.searchParams.get("refresh") === "1";
    if (forceRefresh) return getCommunityData(env, type, farmId, true);
    return withEdgeCache(request, ttl, () => getCommunityData(env, type, farmId));
  }
  const farmMatch = url.pathname.match(/^\/v1\/farm\/([0-9]{1,24})$/);
  if (farmMatch) {
    const forceRefresh = url.searchParams.get("refresh") === "1";
    if (forceRefresh) return getFarm(env, farmMatch[1], true);
    return withEdgeCache(request, 300, () => getFarm(env, farmMatch[1]));
  }
  return json({ error: "Not found" }, 404);
}

export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    try { return await route(request, env); }
    catch (error) {
      return json({ error: error instanceof Error ? error.message : "Internal error" }, 502);
    }
  },
  async scheduled(_event: ScheduledController, env: Env, ctx: ExecutionContext): Promise<void> {
    ctx.waitUntil((async () => {
      const state = await env.DB.prepare(
        "SELECT last_attempt_at FROM marketplace_state WHERE id=1"
      ).first<{ last_attempt_at: number | null }>();
      const now = Math.floor(Date.now() / 1000);
      const shouldCaptureActivity = !state?.last_attempt_at || now - state.last_attempt_at >= 300;
      let activityCaptured = false;

      if (shouldCaptureActivity) {
        try {
          await capture(env);
          activityCaptured = true;
        } catch (error) {
          const attemptedAt = Math.floor(Date.now() / 1000);
          const message = error instanceof Error ? error.message : "Error desconocido en Marketplace Activity";
          await env.DB.prepare(
            "INSERT INTO marketplace_state (id, last_attempt_at, captured_at, report_date, volume, trade_count, flower_price_usd, items_json, last_error) " +
            "VALUES (1, ?, 0, NULL, NULL, NULL, NULL, '[]', ?) ON CONFLICT(id) DO UPDATE SET " +
            "last_attempt_at=excluded.last_attempt_at, last_error=excluded.last_error"
          ).bind(attemptedAt, message).run();
          return;
        }
      }

      try {
        await scanTradeableBatch(env, activityCaptured ? TRADEABLE_REQUEST_GAP_MS : 0);
      } catch (error) {
        const message = error instanceof Error ? error.message : "Error desconocido en Tradeable API";
        await env.DB.prepare("UPDATE tradeable_scan_state SET last_error=? WHERE id=1")
          .bind(message).run();
      }
    })());
  },
};
