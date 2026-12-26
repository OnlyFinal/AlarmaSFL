const test = require("node:test");
const assert = require("node:assert/strict");
const C = require("../core.js");

test("blank and malformed inputs stay missing", () => {
  assert.equal(C.number(""), null);
  assert.equal(C.number("0,125"), 0.125);
  assert.equal(C.number("not-a-number"), null);
});

test("marketplace profile normalization uses official seller/buyer semantics and preserves profile metrics", () => {
  const fulfilledAt = 1800000000;
  const profile = C.normalizeMarketplaceProfile({
    id: 123,
    username: "OnlyFinal",
    level: 50,
    ascension: 1,
    totalTrades: 345,
    profit: 987.65,
    weeklyFlowerSpent: 12.5,
    weeklyFlowerEarned: 18.75,
    friends: [{ id: 456, username: "Trader", trades: 7 }],
    listings: [{ id: "listing-1", sfl: 4, quantity: 2 }],
    offers: [{ tradeId: "offer-1", sfl: 3, quantity: 1 }],
    trades: [
      {
        id: "sale-listing",
        sfl: 10,
        quantity: 2,
        fulfilledAt,
        source: "listing",
        itemId: 99,
        collection: "collectibles",
        fulfilledBy: { id: 456, username: "Buyer" },
        initiatedBy: { id: 123, username: "OnlyFinal" }
      },
      {
        id: "sale-offer",
        sfl: 6,
        quantity: 3,
        fulfilledAt,
        source: "offer",
        itemId: 100,
        collection: "wearables",
        fulfilledBy: { id: 789, username: "Seller" },
        initiatedBy: { id: 123, username: "OnlyFinal" }
      }
    ]
  }, 123);

  assert.equal(profile.farmId, "123");
  assert.equal(profile.totalTrades, 345);
  assert.equal(profile.profit, 987.65);
  assert.equal(profile.weeklyFlowerSpent, 12.5);
  assert.equal(profile.weeklyFlowerEarned, 18.75);
  assert.equal(profile.friends.length, 1);
  assert.equal(profile.listings.length, 1);
  assert.equal(profile.offers.length, 1);
  assert.equal(profile.trades[0].type, "sell");
  assert.equal(profile.trades[0].counterparty, "Buyer");
  assert.equal(profile.trades[0].unitPrice, 5);
  assert.equal(profile.trades[1].type, "buy");
  assert.equal(profile.trades[1].counterparty, "Seller");
  assert.equal(profile.trades[1].unitPrice, 2);
  assert.equal(profile.trades[0].date, new Date(fulfilledAt * 1000).toISOString().slice(0, 10));
});

test("marketplace profile normalizer rejects malformed payloads", () => {
  assert.throws(() => C.normalizeMarketplaceProfile(null, 123), /must be an object/i);
});

test("skill planner calculates rank point and shard costs and per-tree tier unlocks", () => {
  const catalog = {
    categories: ["Crops"],
    upgradePointsByTier: { 1: 1, 2: 3, 3: 6 },
    upgradeShardsByTier: { 1: 1, 2: 2, 3: 3 },
    treeTierThresholds: { Crops: { 1: 0, 2: 2, 3: 5 } },
    skills: [
      { name: "A", tree: "Crops", island: "basic", tier: 1, points: 1, maxLevel: 3 },
      { name: "B", tree: "Crops", island: "basic", tier: 1, points: 1, maxLevel: 1 },
      { name: "C", tree: "Crops", island: "basic", tier: 2, points: 2, maxLevel: 1 },
      { name: "D", tree: "Crops", island: "basic", tier: 3, points: 1, maxLevel: 1 }
    ]
  };
  const valid = C.skillPlanSummary(catalog, { A: 2, B: 1, C: 1 }, 6, 2);
  assert.equal(valid.usedPoints, 5);
  assert.equal(valid.usedShards, 1);
  assert.equal(valid.unlockedTiers.Crops, 2);
  assert.equal(valid.valid, true);
  assert.equal(valid.availablePoints, 1);
  assert.equal(valid.availableShards, 1);
  const invalid = C.skillPlanSummary(catalog, { A: 2, B: 1, C: 1, D: 1 }, 5, 0);
  assert.equal(invalid.unlockedTiers.Crops, 2);
  assert.equal(invalid.valid, false);
  assert.ok(invalid.errors.some(message => message.includes("Tier 3")));
  assert.ok(invalid.errors.some(message => message.includes("Shards")));
});


test("pet level and daily request rules match official thresholds", () => {
  assert.equal(C.petXPForLevel(1), 0);
  assert.equal(C.petXPForLevel(3), 300);
  assert.equal(C.petLevelFromXP(43500), 30);
  assert.deepEqual(C.petDailyRequests("Dog", 9), { easy: 1, medium: 1, hard: 0 });
  assert.deepEqual(C.petDailyRequests("Dog", 10), { easy: 1, medium: 1, hard: 1 });
  assert.deepEqual(C.petDailyRequests("Wolf", 29, true), { easy: 1, medium: 1, hard: 1 });
  assert.deepEqual(C.petDailyRequests("Wolf", 30, true), { easy: 1, medium: 2, hard: 1 });
  assert.deepEqual(C.petDailyRequests("Wolf", 200, true), { easy: 1, medium: 2, hard: 2 });
});

test("Ram common pet and Ram NFT use different official food request rules", () => {
  assert.deepEqual(C.petDailyRequests("Ram", 9, false), { easy: 1, medium: 1, hard: 0 });
  assert.deepEqual(C.petDailyRequests("Ram", 29, true), { easy: 1, medium: 1, hard: 1 });
  assert.ok(Math.abs(C.petSearchYield("Ram", 60, "Ruffroot", false)-1.15)<1e-9);
  assert.ok(Math.abs(C.petSearchYield("Ram", 60, "Ruffroot", true)-2.15)<1e-9);
});

test("pet search yield modifiers are cumulative and exclude Fossil Shell", () => {
  assert.ok(Math.abs(C.petSearchYield("Dog", 15, "Ribbon")-1.1)<1e-9);
  assert.ok(Math.abs(C.petSearchYield("Dog", 18, "Acorn")-2.1)<1e-9);
  assert.ok(Math.abs(C.petSearchYield("Dog", 50, "Ribbon")-1.15)<1e-9);
  assert.ok(Math.abs(C.petSearchYield("Wolf", 60, "Ribbon", true)-2.15)<1e-9);
  assert.ok(Math.abs(C.petSearchYield("Wolf", 150, "Moonfur", true)-1.5)<1e-9);
  assert.equal(C.petSearchYield("Wolf", 200, "Fossil Shell"), 1);
});
test("pet plan computes meal averages, XP/energy boosts, recipe costs and search profit", () => {
  const catalog = {
    foodXP: { easy: { Soup: 10 }, medium: { Cake: 50 }, hard: { Pie: 100 } },
    recipes: {
      Soup: { building: "Fire Pit", ingredients: { Potato: 2 } },
      Cake: { building: "Bakery", ingredients: { Wheat: 3 } },
      Pie: { building: "Bakery", ingredients: { Egg: 2 } }
    },
    petTypes: { Dog: { fetches: [["Acorn", 1, 100], ["Chewed Bone", 3, 200]] } }
  };
  const plan = C.petPlan(catalog, {
    petType: "Dog", level: 10, currentXP: 0, targetLevel: 3,
    selectedFoods: { Soup: true, Cake: true, Pie: true },
    prices: { Potato: 2, Wheat: 3, Egg: 4, "Chewed Bone": 10 },
    boosts: { walrusOnesie: true, houndShrine: true, petBowls: true }
  });
  assert.equal(plan.requests.hard, 1);
  assert.equal(plan.dailyXP, 10 + 50 + 100 + 3 * 110); // base meals + hound/pet bowls bonuses
  assert.equal(plan.dailyEnergy, 10 + 10 + 50 + 10 + 100 + 10);
  assert.equal(plan.dailyCost, 2 * 2 + 3 * 3 + 2 * 4);
  assert.equal(plan.fetches[1].marketValue, 10);
  assert.equal(plan.costKnown, true);
});

test("skill planner reports point over-allocation instead of hiding it", () => {
  const catalog = {
    categories: ["Trees"], upgradePointsByTier: { 1: 1, 2: 3, 3: 6 },
    upgradeShardsByTier: { 1: 1, 2: 2, 3: 3 },
    treeTierThresholds: { Trees: { 1: 0, 2: 1, 3: 2 } },
    skills: [{ name: "Oak", tree: "Trees", island: "basic", tier: 1, points: 2, maxLevel: 1 }]
  };
  const result = C.skillPlanSummary(catalog, { Oak: 1 }, 1, 0);
  assert.equal(result.usedPoints, 2);
  assert.equal(result.availablePoints, -1);
  assert.equal(result.valid, false);
});

test("continuous crop model counts full cycles and immediate replanting", () => {
  const result = C.crop24h({
    growthSeconds: 3600, unitsPerHarvest: 5, seedCostPerCycle: 0.02,
    pricePerUnit: 0.01, feeRate: 0
  });
  assert.equal(result.cycles, 24);
  assert.equal(result.produced, 120);
  assert.equal(result.gross, 1.2);
  assert.ok(Math.abs(result.profit - 0.72) < 1e-12);
  assert.equal(result.remainingSeconds, 0);
});

test("crop profitability remains incomplete when any essential input is unknown", () => {
  const missingYield = C.crop24h({
    growthSeconds: 3600, unitsPerHarvest: null, seedCostPerCycle: 0.02,
    pricePerUnit: 0.01, feeRate: 0
  });
  assert.equal(missingYield.cycles, 24);
  assert.equal(missingYield.profit, null);
  assert.equal(missingYield.status, "incomplete");

  const missingFee = C.crop24h({
    growthSeconds: 3600, unitsPerHarvest: 5, seedCostPerCycle: 0.02,
    pricePerUnit: 0.01, feeRate: null
  });
  assert.equal(missingFee.gross, 1.2);
  assert.equal(missingFee.saleNet, null);
  assert.equal(missingFee.profit, null);
});

test("resource output and gross sale value do not deduct tool recipe per mined unit", () => {
  const result = C.resourceNode({
    cyclesPerDay: 12, nodes: 19, yieldPerNode: 1.2, pricePerUnit: 0.0132,
    storeToolStock: 200, storeRestockDaily: 50, feeRate: 0,
    recipeCostPerUse: null, toolUsesPerNode: null
  });
  assert.ok(Math.abs(result.produced - 273.6) < 1e-12);
  assert.ok(Math.abs(result.gross - 3.61152) < 1e-12);
  assert.equal(result.profit, null);
  assert.equal(result.storeToolsAfterRestock, 250);
});

test("resource profit requires explicit recipe cost and tool cost per use", () => {
  const complete = C.resourceNode({
    cyclesPerDay: 1, nodes: 2, yieldPerNode: 3, pricePerUnit: 1,
    storeToolStock: 5, storeRestockDaily: 1, feeRate: 0,
    recipeCostPerUse: 0.5, toolCostFlowerPerUse: 0,
    toolUsesPerNode: 1, coinsPerUse: 2
  });
  assert.equal(complete.produced, 6);
  assert.equal(complete.totalUses, 2);
  assert.equal(complete.recipeTotal, 1);
  assert.equal(complete.profit, 5);
  assert.equal(complete.coinCostTotal, 4);

  const unknownToolCost = C.resourceNode({
    cyclesPerDay: 1, nodes: 2, yieldPerNode: 3, pricePerUnit: 1,
    feeRate: 0, recipeCostPerUse: 0.5, toolUsesPerNode: 1
  });
  assert.equal(unknownToolCost.totalCost, null);
  assert.equal(unknownToolCost.profit, null);
});

test("buy/sell break-even includes selling commission", () => {
  const result = C.buySell({
    investment: 10, buyPrice: 2, sellPrice: 2.5, feePercent: 10
  });
  assert.equal(result.units, 5);
  assert.ok(Math.abs(result.breakEvenPrice - 2.2222222222222223) < 1e-12);
  assert.equal(result.saleNet, 11.25);
  assert.equal(result.profit, 1.25);
});

test("recipe profit does not assume zero fee when commission is unknown", () => {
  const result = C.recipeProfit({ units: 10, price: 1, cost: 5, feeRate: null });
  assert.equal(result.gross, 10);
  assert.equal(result.saleNet, null);
  assert.equal(result.profit, null);
});

test("inventory net value stays pending when commission is unknown", () => {
  assert.equal(C.inventoryValue(10, 1, null), null);
  assert.equal(C.inventoryValue(10, 1, 0.1), 9);
});

test("expected value validates probability sum", () => {
  const valid = C.expectedValue([
    { value: 1, probability: 50 }, { value: 3, probability: 50 }
  ]);
  assert.equal(valid.status, "complete");
  assert.equal(valid.expected, 2);
  assert.equal(C.expectedValue([{ value: 1, probability: 70 }]).status, "invalid-probability");
});

test("digging uses the four orthogonal neighbours, not diagonals", () => {
  const board = Array(9).fill("unknown");
  board[4] = "crab";
  board[1] = "treasure"; // orthogonal neighbour
  const result = C.solveDigging(3, 3, board);
  assert.ok(result.knownTreasure.includes(1));
  assert.equal(result.status, "ok");
});

test("sand clue forces the four orthogonal neighbours empty", () => {
  const board = Array(9).fill("unknown");
  board[4] = "sand";
  assert.deepEqual(C.solveDigging(3, 3, board).safe.sort((a, b) => a - b), [1, 3, 5, 7]);
});

test("crab and four sand neighbours create a contradiction", () => {
  const board = Array(9).fill("unknown");
  board[4] = "crab";
  [1, 3, 5, 7].forEach(index => { board[index] = "sand"; });
  assert.equal(C.solveDigging(3, 3, board).status, "contradiction");
});

test("animal stage cost is distributed only as an explicit approximation", () => {
  assert.ok(Math.abs(C.animalStageCost(0.6, 3, 2) - 0.2) < 1e-12);
  assert.equal(C.animalStageCost(0.6, 0, 1), null);
});

test("days to target handles an already completed goal", () => {
  assert.equal(C.estimateDays(10, 8, 2), 0);
  assert.equal(C.estimateDays(10, 20, 0), null);
});


test("animal production basket values all progression levels, not only level 15", () => {
  const result = C.productBasketValue({
    Egg: [1, 1, 2],
    Feather: [0, 1, 1]
  }, { Egg: 0.02, Feather: 0.01 });
  assert.deepEqual(result.quantities, { Egg: 4, Feather: 2 });
  assert.ok(Math.abs(result.gross - 0.10) < 1e-12);
  assert.deepEqual(result.missing, []);
});
test("animal production basket stays incomplete when any product has no sale", () => {
  const result = C.productBasketValue({ Egg: [1, 2], Feather: [1] }, { Egg: 0.02, Feather: null });
  assert.equal(result.gross, null);
  assert.deepEqual(result.missing, ["Feather"]);
});


test("animal basket applies a separate tax rate to each product", () => {
  const result = C.productBasketValue(
    { Egg: [1, 1], Feather: [0, 1] },
    { Egg: 0.02, Feather: 0.01 },
    { Egg: 0.10, Feather: 0.25 }
  );
  assert.ok(Math.abs(result.gross - 0.05) < 1e-12);
  assert.ok(Math.abs(result.saleNet - 0.0435) < 1e-12);
  assert.deepEqual(result.missingTax, []);
});
test("animal basket net value remains pending when one item tax is unknown", () => {
  const result = C.productBasketValue(
    { Egg: [1], Feather: [1] },
    { Egg: 0.02, Feather: 0.01 },
    { Egg: 0.10, Feather: null }
  );
  assert.equal(result.gross, 0.03);
  assert.equal(result.saleNet, null);
  assert.deepEqual(result.missingTax, ["Feather"]);
});


test("standard marketplace tax is ten percent", () => {
  assert.equal(C.marketplaceTax({ resource: false }), 0.10);
});
test("resource marketplace tax uses island table", () => {
  assert.equal(C.marketplaceTax({ resource: true, island: "basic" }), 1);
  assert.equal(C.marketplaceTax({ resource: true, island: "spring" }), 0.55);
  assert.equal(C.marketplaceTax({ resource: true, island: "desert" }), 0.25);
  assert.equal(C.marketplaceTax({ resource: true, island: "volcano" }), 0.15);
  assert.equal(C.marketplaceTax({ resource: true, island: "swamp" }), 0.15);
  assert.equal(C.marketplaceTax({ resource: true, island: "unknown" }), null);
});
test("VIP halves resource tax before Trading Shrine reduces it by 2.5 percentage points", () => {
  assert.equal(C.marketplaceTax({ resource: true, island: "basic", vip: true }), 0.5);
  assert.equal(C.marketplaceTax({ resource: true, island: "basic", vip: true, tradingShrine: true }), 0.475);
  assert.equal(C.marketplaceTax({ resource: true, island: "desert", tradingShrine: true }), 0.225);
  assert.equal(C.marketplaceTax({ resource: true, island: "desert", vip: true, tradingShrine: true }), 0.10);
});
test("manual marketplace tax override validates the percentage and supersedes automatic tax", () => {
  assert.equal(C.marketplaceTax({ resource: true, island: "basic", vip: true, override: 0.12 }), 0.12);
  assert.equal(C.marketplaceTax({ resource: false, override: 0 }), 0);
  assert.equal(C.marketplaceTax({ resource: true, island: "basic", override: 1 }), null);
  assert.equal(C.marketplaceTax({ resource: true, island: "basic", override: -0.1 }), null);
});


test("crab clue cells are already known empty and cannot be suggested as treasure", () => {
  const board = Array(9).fill("unknown");
  board[4] = "crab";
  board[1] = "sand";
  const result = C.solveDigging(3, 3, board);
  assert.equal(result.uncertain.includes(4), false);
  assert.equal(result.safe.includes(4), false);
  assert.equal(result.treasure.includes(4), false);
});

test("official Bumpkin progression covers legacy levels and ascension bands", () => {
  const data = {
    preAscensionMaxLevel: 3,
    levels: {1:0,2:10,3:30},
    ascension: {levelsPerAscension:3,baseBandXP:100, growth:1.45,rounding:5,totalWeight:4.09,weightPerLevel:0.03,levelUpsPerBand:2}
  };
  const legacy = C.bumpkinProgress(data,{experience:20,ascension:0,targetAscension:0,targetLevel:3,dailyXP:5});
  assert.equal(legacy.level,2);
  assert.equal(legacy.experienceToNextLevel,20);
  assert.equal(legacy.remainingXP,10);
  assert.equal(legacy.daysToTarget,2);
  assert.equal(C.bumpkinBandXP(data,1),100);
  assert.equal(C.bumpkinAscensionBaseline(data,1),30);
  const ascended = C.bumpkinProgress(data,{experience:30,ascension:1,targetAscension:1,targetLevel:2,dailyXP:10});
  assert.equal(ascended.level,1);
  assert.ok(ascended.targetXP>30);
  const ready = C.bumpkinProgress(data,{experience:130,ascension:1,targetAscension:1,targetLevel:3});
  assert.equal(ready.level,3);
  assert.equal(ready.readyToAscend,true);
});

test("Paw Aura makes pet feeding cost and cost per energy zero even when ingredient prices are unavailable",()=>{
 const catalog={
  foodXP:{easy:{Soup:10},medium:{Cake:50},hard:{Pie:100}},
  recipes:{Soup:{ingredients:{Potato:2}},Cake:{ingredients:{Wheat:3}},Pie:{ingredients:{Egg:2}}},
  petTypes:{Dog:{fetches:[]}}
 };
 const plan=C.petPlan(catalog,{
  petType:"Dog",level:10,currentXP:0,targetLevel:3,
  selectedFoods:{Soup:true,Cake:true,Pie:true},
  prices:{},boosts:{pawAura:true}
 });
 assert.equal(plan.freeFeeding,true);
 assert.equal(plan.dailyCost,0);
 assert.equal(plan.costPerEnergy,0);
 assert.equal(plan.costKnown,true);
});


test("crop profit per hour scales with the requested calculation horizon", () => {
  const result = C.crop24h({
    growthSeconds: 3600, horizonSeconds: 12 * 3600, unitsPerHarvest: 5,
    seedCostPerCycle: 0.02, pricePerUnit: 0.01, feeRate: 0
  });
  assert.equal(result.cycles, 12);
  assert.ok(Math.abs(result.profit - 0.36) < 1e-12);
  assert.ok(Math.abs(result.profitPerHour - 0.03) < 1e-12);
});

test("buy/sell calculator does not silently treat a missing fee as zero", () => {
  const result = C.buySell({ investment: 10, buyPrice: 2, sellPrice: 2.5 });
  assert.equal(result.status, "incomplete");
  assert.equal(result.saleNet, undefined);
  assert.match(result.reason, /selling fee/i);
});


test("animal production basket never silently converts missing or negative quantities to zero", () => {
  const missing = C.productBasketValue(
    { Egg: [1, null, 2], Feather: [1] },
    { Egg: 0.02, Feather: 0.01 },
    { Egg: 0.1, Feather: 0.1 }
  );
  assert.equal(missing.quantities.Egg, null);
  assert.deepEqual(missing.missingQuantity, ["Egg"]);
  assert.equal(missing.gross, null);
  assert.equal(missing.saleNet, null);
  const negative = C.productBasketValue(
    { Egg: [1, -1, 2] }, { Egg: 0.02 }, { Egg: 0.1 }
  );
  assert.equal(negative.quantities.Egg, null);
  assert.deepEqual(negative.missingQuantity, ["Egg"]);
  assert.equal(negative.gross, null);
  const validZero = C.productBasketValue(
    { Egg: [1, 0, 2] }, { Egg: 0.02 }, { Egg: 0.1 }
  );
  assert.equal(validZero.quantities.Egg, 3);
  assert.ok(Math.abs(validZero.gross - 0.06) < 1e-12);
});


test("invalid product basket input always exposes a stable incomplete-result shape", () => {
  const invalid = C.productBasketValue(null, {}, {});
  assert.equal(invalid.gross, null);
  assert.equal(invalid.saleNet, null);
  assert.deepEqual(invalid.missing, []);
  assert.deepEqual(invalid.missingTax, []);
  assert.deepEqual(invalid.missingQuantity, []);
  assert.deepEqual(invalid.quantities, {});
});
