import assert from "node:assert/strict";
import testCase from "node:test";
import { isFreshVerifiedResourceFloor, lowestTradeableListing, tradeableCollectionForItem, tradeableResourceFloor } from "../src/pricing.ts";

testCase("selects the lowest unit price, not the lowest listing total", () => {
  const payload = {
    data: {
      listings: [
        { sfl: 8, quantity: 100 },    // 0.08 FLOWER/unit (8 total)
        { sfl: 12, quantity: 1000 },  // 0.012 FLOWER/unit (12 total): correct floor
        { sfl: 4, quantity: 200 },    // 0.02 FLOWER/unit (4 total)
      ],
    },
  };

  assert.equal(lowestTradeableListing(payload), 0.012);
});

testCase("accepts numeric strings and nested numeric values", () => {
  const payload = {
    data: {
      listings: [
        { sfl: { amount: "0.9" }, quantity: "30" },
        { sfl: "1.2", quantity: "100" },
      ],
    },
  };

  assert.equal(lowestTradeableListing(payload), 0.012);
});

testCase("ignores invalid or empty listings", () => {
  const payload = {
    data: {
      listings: [
        { sfl: 0, quantity: 10 },
        { sfl: 5, quantity: 0 },
        { sfl: -1, quantity: 10 },
        { sfl: 4, quantity: 100 },
      ],
    },
  };

  assert.equal(lowestTradeableListing(payload), 0.04);
  assert.equal(lowestTradeableListing({ data: { listings: [] } }), null);
  assert.equal(lowestTradeableListing({ data: {} }), null);
});

testCase("keeps a fresh verified empty order book distinct from an unverified floor", () => {
  const verifiedEmpty = {
    floor: null,
    floorVerified: true,
    floorUpdatedAt: 10_000,
    floorCalculationVersion: 2,
  };

  assert.equal(isFreshVerifiedResourceFloor(verifiedEmpty, 10_030, 2_700), true);
  assert.equal(isFreshVerifiedResourceFloor({ ...verifiedEmpty, floorCalculationVersion: 1 }, 10_030, 2_700), false);
  assert.equal(isFreshVerifiedResourceFloor({ ...verifiedEmpty, floor: undefined }, 10_030, 2_700), false);
  assert.equal(isFreshVerifiedResourceFloor({ ...verifiedEmpty, floor: 2 }, 10_030, 2_700, true), false);
  assert.equal(isFreshVerifiedResourceFloor({ ...verifiedEmpty, floorUpdatedAt: 1 }, 10_030, 2_700), false);
});

testCase("uses the official Tradeable floor instead of reconstructing it from lot totals", () => {
  const payload = {
    data: {
      floor: 0.011,
      listings: [
        { sfl: 0.1119, quantity: 10 },
        { sfl: 0.22, quantity: 20 },
      ],
    },
  };

  assert.equal(tradeableResourceFloor(payload), 0.011);
  assert.equal(tradeableResourceFloor({ data: { floor: 0, listings: [] } }), null);
});

testCase("falls back to per-unit listings only when the official floor field is absent", () => {
  const payload = {
    data: {
      listings: [
        { sfl: 8, quantity: 100 },
        { sfl: 12, quantity: 1000 },
      ],
    },
  };
  assert.equal(tradeableResourceFloor(payload), 0.012);
  assert.throws(() => tradeableResourceFloor({ data: { message: "unexpected response" } }), /no devolvió floor ni listings/i);
});

testCase("rejects a verified floor timestamp that is in the future", () => {
  const future = {
    floor: 0.01,
    floorVerified: true,
    floorUpdatedAt: 10_031,
    floorCalculationVersion: 2,
  };
  assert.equal(isFreshVerifiedResourceFloor(future, 10_030, 2_700), false);
});


testCase("treats blank numeric strings as missing instead of zero-priced listings", () => {
  assert.equal(lowestTradeableListing({
    data: { listings: [
      { sfl: " ", quantity: "10" },
      { sfl: "1.5", quantity: " " },
      { sfl: "2", quantity: "100" },
    ] },
  }), 0.02);
});

testCase("maps farm resources to the official collectibles Tradeable collection", () => {
  assert.equal(tradeableCollectionForItem("resources", true), "collectibles");
  assert.equal(tradeableCollectionForItem("collectibles", true), "collectibles");
  assert.equal(tradeableCollectionForItem("wearables", false), "wearables");
  assert.equal(tradeableCollectionForItem("pets", false), "pets");
});
