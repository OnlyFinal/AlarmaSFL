import { ITEM_NAMES } from "./itemNames";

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
  itemId: string;
  floor: NullableNumber;
  bestOffer: NullableNumber;
  latest: NullableNumber;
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
const YEAR_SECONDS = 365 * 24 * 60 * 60;
const HISTORY_RANGE_SECONDS: Record<string, number> = {
  "1h": 3600,
  "6h": 21600,
  "24h": 86400,
  "7d": 604800,
  "30d": 2592000,
  "1y": YEAR_SECONDS,
};

function json(data: unknown, status = 200): Response {
  return new Response(JSON.stringify(data), {
    status,
    headers: {
      "content-type": "application/json; charset=utf-8",
      "cache-control": "no-store",
      "access-control-allow-origin": "*",
      "access-control-allow-methods": "GET, OPTIONS",
      "access-control-allow-headers": "Content-Type",
    },
  });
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
  const floor = firstNumber([market, item], ["floor"]);
  const bestOffer = firstNumber([market, item], ["bestOffer", "best_offer"]);
  const latest = firstNumber([stats, item], ["latest"]);
  const low = firstNumber([stats, item], ["low"]);
  const high = firstNumber([stats, item], ["high"]);
  const volume = firstNumber([stats, item], ["volume"]);
  const trades = firstNumber([stats, item], ["trades", "tradeCount", "trade_count"]);
  const quantity = firstNumber([stats, item], ["quantity"]);
  const listingCount = firstNumber([market, item], ["listingCount", "listing_count"]);
  const offerCount = firstNumber([market, item], ["offerCount", "offer_count"]);
  // Marketplace Activity is a daily trading report, not the live listings endpoint.
  // Use its last completed sale as the displayed FLOWER price. Do not fall back
  // to the report's floor/best-offer statistics: those are not verified live
  // per-unit listing prices and caused values such as Pepper 800 to be shown.
  const referencePrice = latest;
  const rawImage = getCaseInsensitive(market, "image") ?? getCaseInsensitive(item, "image");
  const imageUrl = typeof rawImage === "string" ? rawImage.trim() || null : null;

  return {
    key: itemKey,
    name: nameParts.name,
    collection: nameParts.collection,
    itemId: nameParts.itemId,
    floor,
    bestOffer,
    latest,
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

  const items = Object.entries(itemsMap)
    .map(([key, value]) => normalizeItem(key, value))
    .filter((item): item is MarketplaceItem => item !== null);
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

async function capture(env: Env): Promise<{ count: number; capturedAt: number; historySaved: boolean }> {
  const apiKey = env.SFL_COMMUNITY_API_KEY?.trim();
  if (!apiKey) throw new Error("Falta el secreto SFL_COMMUNITY_API_KEY en Cloudflare Workers");

  const response = await fetch(COMMUNITY_URL, {
    headers: {
      accept: "application/json",
      "user-agent": "AlarmaSFL/1.4",
      "x-api-key": apiKey,
    },
    signal: AbortSignal.timeout(20000),
  });

  if (response.status === 401) throw new Error("Community API respondió 401: revisa la API key, VIP y nivel de la granja");
  if (response.status === 429) throw new Error("Community API respondió 429: límite de solicitudes; se reintentará en la próxima captura");
  if (!response.ok) throw new Error("Community API respondió HTTP " + response.status);

  const payload: unknown = await response.json();
  const capturedAt = Math.floor(Date.now() / 1000);
  const report = normalizeReport(payload, capturedAt);
  const itemsJson = JSON.stringify(report.items);
  if (itemsJson.length > 1_500_000) throw new Error("El informe del mercado supera el tamaño seguro de almacenamiento");

  // Una sola fila mantiene el catálogo completo más reciente sin miles de escrituras por captura.
  await env.DB.prepare(
    "INSERT INTO marketplace_state (id, last_attempt_at, captured_at, report_date, volume, trade_count, flower_price_usd, items_json, last_error) " +
    "VALUES (1, ?, ?, ?, ?, ?, ?, ?, NULL) ON CONFLICT(id) DO UPDATE SET " +
    "last_attempt_at=excluded.last_attempt_at, captured_at=excluded.captured_at, report_date=excluded.report_date, " +
    "volume=excluded.volume, trade_count=excluded.trade_count, flower_price_usd=excluded.flower_price_usd, " +
    "items_json=excluded.items_json, last_error=NULL"
  ).bind(capturedAt, capturedAt, report.reportDate, report.volume, report.tradeCount, report.flowerPrice, itemsJson).run();

  // El precio actual se actualiza cada 5 min. El historial detallado se guarda cada 15 min.
  const minute = new Date(capturedAt * 1000).getUTCMinutes();
  const historySaved = minute % 15 >= 10;
  if (historySaved) {
    const statements = report.items
      .filter((item) => item.referencePrice !== null)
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
        item.quantity, item.listingCount, item.offerCount, item.referencePrice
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

async function getCurrentPrices(env: Env): Promise<Response> {
  const row = await env.DB.prepare(
    "SELECT captured_at, items_json, last_error FROM marketplace_state WHERE id=1"
  ).first<{ captured_at: number; items_json: string; last_error: string | null }>();
  if (!row || row.captured_at <= 0) return json({ error: row?.last_error || "Aún no hay capturas de Marketplace Activity" }, 503);

  const items = JSON.parse(row.items_json) as MarketplaceItem[];
  const prices: Record<string, number> = {};
  for (const item of items) {
    if (item.referencePrice === null || !Number.isFinite(item.referencePrice)) continue;
    const key = Object.prototype.hasOwnProperty.call(prices, item.name) ? item.key : item.name;
    prices[key] = item.referencePrice;
  }
  return json({
    market: "p2p",
    updated_at: row.captured_at,
    reference_metric: "latest sale in FLOWER",
    prices,
    // Detailed catalogue is included for the Android category browser. Existing
    // consumers can continue reading the same prices map without modification.
    items,
  });
}

async function getMarketplaceCurrent(env: Env): Promise<Response> {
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

  return json({
    market: "p2p",
    captured_at: row.captured_at,
    report_date: row.report_date,
    volume: row.volume,
    trade_count: row.trade_count,
    flower_price_usd: row.flower_price_usd,
    items: JSON.parse(row.items_json) as MarketplaceItem[],
  });
}

async function getPriceHistory(env: Env, url: URL): Promise<Response> {
  const crop = (url.searchParams.get("crop") || "").trim();
  if (!crop || crop.length > 120) return json({ error: "Parámetro crop requerido (máximo 120 caracteres)" }, 400);
  const range = url.searchParams.get("range") || "24h";
  const duration = HISTORY_RANGE_SECONDS[range];
  if (!duration) return json({ error: "Rango no válido" }, 400);
  const now = Math.floor(Date.now() / 1000);
  const cutoff = now - duration;

  const [legacy, current] = await Promise.all([
    env.DB.prepare(
      "SELECT price, captured_at FROM price_history WHERE market='p2p' AND crop=? AND captured_at>=? ORDER BY captured_at ASC"
    ).bind(crop, cutoff).all<{ price: number; captured_at: number }>(),
    env.DB.prepare(
      "SELECT reference_price AS price, captured_at FROM marketplace_history " +
      "WHERE (item_name=? COLLATE NOCASE OR item_key=? COLLATE NOCASE) AND captured_at>=? ORDER BY captured_at ASC"
    ).bind(crop, crop, cutoff).all<{ price: number; captured_at: number }>(),
  ]);

  const byTime = new Map<number, number>();
  for (const row of legacy.results) byTime.set(row.captured_at, row.price);
  for (const row of current.results) byTime.set(row.captured_at, row.price);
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

async function getFarm(env: Env, farmId: string): Promise<Response> {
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
  return json({ farm_id: farmId, source: "Sunflower Land Community API", data: payload });
}

async function route(request: Request, env: Env): Promise<Response> {
  if (request.method === "OPTIONS") return new Response(null, { status: 204, headers: {
    "access-control-allow-origin": "*",
    "access-control-allow-methods": "GET, OPTIONS",
    "access-control-allow-headers": "Content-Type",
  }});
  if (request.method !== "GET") return json({ error: "Method not allowed" }, 405);

  const url = new URL(request.url);
  if (url.pathname === "/v1/health") {
    const [old, latest] = await Promise.all([
      env.DB.prepare("SELECT COUNT(*) AS points, MAX(captured_at) AS last_capture FROM price_history WHERE market='p2p'")
        .first<{ points: number; last_capture: number | null }>(),
      env.DB.prepare("SELECT captured_at, report_date, last_attempt_at, last_error FROM marketplace_state WHERE id=1")
        .first<{ captured_at: number; report_date: string | null; last_attempt_at: number | null; last_error: string | null }>(),
    ]);
    return json({
      ok: true,
      market: "p2p",
      source: "Sunflower Land Community API / Marketplace Activity",
      community_api_key_configured: Boolean(env.SFL_COMMUNITY_API_KEY),
      interval_minutes: 5,
      history_interval_minutes: 15,
      retention_days: 365,
      last_capture: latest?.captured_at ?? old?.last_capture ?? null,
      report_date: latest?.report_date ?? null,
      last_attempt_at: latest?.last_attempt_at ?? null,
      last_error: latest?.last_error ?? null,
      points: old?.points ?? 0,
    });
  }
  if (url.pathname === "/v1/prices/current") return getCurrentPrices(env);
  if (url.pathname === "/v1/prices/history") return getPriceHistory(env, url);
  if (url.pathname === "/v1/marketplace/current") return getMarketplaceCurrent(env);
  if (url.pathname === "/v1/marketplace/history") return getMarketplaceHistory(env, url);
  const farmMatch = url.pathname.match(/^\/v1\/farm\/([0-9]{1,24})$/);
  if (farmMatch) return getFarm(env, farmMatch[1]);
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
    ctx.waitUntil(capture(env).catch(async (error) => {
      const attemptedAt = Math.floor(Date.now() / 1000);
      const message = error instanceof Error ? error.message : "Error desconocido en Marketplace Activity";
      await env.DB.prepare(
        "INSERT INTO marketplace_state (id, last_attempt_at, captured_at, report_date, volume, trade_count, flower_price_usd, items_json, last_error) " +
        "VALUES (1, ?, 0, NULL, NULL, NULL, NULL, '[]', ?) ON CONFLICT(id) DO UPDATE SET " +
        "last_attempt_at=excluded.last_attempt_at, last_error=excluded.last_error"
      ).bind(attemptedAt, message).run();
    }));
  },
};
