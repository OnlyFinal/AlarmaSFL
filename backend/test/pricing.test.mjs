import assert from "node:assert/strict";
import testCase from "node:test";
import { lowestTradeableListing } from "../src/pricing.ts";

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
