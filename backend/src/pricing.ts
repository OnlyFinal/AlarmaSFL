type NullableNumber = number | null;
type JsonRecord = Record<string, unknown>;

/** Sunflower Land exposes tradable farm resources through the collectibles collection. */
export function tradeableCollectionForItem(sourceCollection: string, isResource = false): string {
  const collection = String(sourceCollection || "").trim().toLowerCase();
  return isResource || collection === "resources" ? "collectibles" : collection;
}

function asRecord(value: unknown): JsonRecord | null {
  return value !== null && typeof value === "object" && !Array.isArray(value)
    ? value as JsonRecord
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
    const normalized = value.trim();
    if (normalized === "") return null;
    const parsed = Number(normalized.replace(",", "."));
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

/**
 * Finds the lowest FLOWER price per unit across all active resource listings.
 * Listing totals cannot be compared directly because sellers offer different
 * quantities; each candidate must be normalized before choosing the minimum.
 */
export function lowestTradeableListing(payload: unknown): NullableNumber {
  const envelope = asRecord(payload);
  const data = asRecord(getCaseInsensitive(envelope, "data")) || envelope;
  const listings = getCaseInsensitive(data, "listings");
  if (!Array.isArray(listings)) return null;

  let cheapestUnitPrice: number | null = null;
  let cheapestTotalSfl: number | null = null;

  for (const rawListing of listings) {
    const listing = asRecord(rawListing);
    if (!listing) continue;

    const sfl = numberValue(getCaseInsensitive(listing, "sfl"));
    const quantity = numberValue(getCaseInsensitive(listing, "quantity"));
    if (sfl === null || sfl <= 0 || quantity === null || quantity <= 0) continue;

    const unitPrice = sfl / quantity;
    if (!Number.isFinite(unitPrice) || unitPrice <= 0) continue;

    if (
      cheapestUnitPrice === null ||
      unitPrice < cheapestUnitPrice ||
      (unitPrice === cheapestUnitPrice && (cheapestTotalSfl === null || sfl < cheapestTotalSfl))
    ) {
      cheapestUnitPrice = unitPrice;
      cheapestTotalSfl = sfl;
    }
  }

  return cheapestUnitPrice;
}

export function isFreshVerifiedResourceFloor(
  value: {
    floor: unknown;
    floorVerified: unknown;
    floorUpdatedAt: unknown;
    floorCalculationVersion: unknown;
  },
  now: number,
  maxAgeSeconds: number,
  isPepper = false
): boolean {
  const updatedAt = numberValue(value.floorUpdatedAt);
  const ageSeconds = updatedAt === null ? null : now - updatedAt;
  const floor = value.floor === null ? null : numberValue(value.floor);
  const validFloor = value.floor === null || (floor !== null && floor > 0);
  return value.floorCalculationVersion === 2 &&
    value.floorVerified === true &&
    ageSeconds !== null &&
    ageSeconds >= 0 &&
    ageSeconds <= maxAgeSeconds &&
    validFloor &&
    !(isPepper && floor !== null && floor > 1);
}

/**
 * Prefer the authoritative per-unit floor returned by Tradeable.
 * Older payloads without floor may fall back to normalizing every listing.
 * A malformed response is an error, not proof that the order book is empty.
 */
export function tradeableResourceFloor(payload: unknown): NullableNumber {
  const envelope = asRecord(payload);
  const data = asRecord(getCaseInsensitive(envelope, "data")) || envelope;
  const floorValue = getCaseInsensitive(data, "floor");

  if (floorValue !== undefined) {
    if (floorValue === null) return null;
    const floor = numberValue(floorValue);
    if (floor === null || floor < 0) {
      throw new Error("Tradeable devolvió un floor no válido");
    }
    return floor > 0 ? floor : null;
  }

  const listings = getCaseInsensitive(data, "listings");
  if (!Array.isArray(listings)) {
    throw new Error("Tradeable no devolvió floor ni listings; no se puede verificar el precio");
  }
  return lowestTradeableListing(payload);
}
