const test = require("node:test");
const assert = require("node:assert/strict");
const C = require("../core.js");

test("blank and malformed inputs stay missing", () => {
  assert.equal(C.number(""), null);
  assert.equal(C.number("0,125"), 0.125);
  assert.equal(C.number("not-a-number"), null);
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


test("skill planner validates ranks, tier gates, and point budgets", () => {
  const skills = [
    {name:"A",tree:"Crops",requirements:{points:1,tier:1},upgrade:{maxLevel:3,effect:{kind:"additiveYield",ranks:[0.1,0.2,0.3]}}},
    {name:"B",tree:"Crops",requirements:{points:1,tier:1},upgrade:{maxLevel:3,effect:{kind:"additiveYield",ranks:[0.1,0.2,0.3]}}},
    {name:"C",tree:"Crops",requirements:{points:2,tier:2},upgrade:{maxLevel:3,effect:{kind:"growthMultiplier",ranks:[0.9,0.8,0.7]}}}
  ];
  const report = C.skillBuildReport({skills,build:{A:2},totalSkillPoints:4});
  assert.equal(report.status,"valid");
  assert.equal(report.pointsUsed,2);
  assert.equal(report.pointsRemaining,2);
  assert.equal(report.treeStates.find(x=>x.tree==="Crops").availableTier,2);
  const invalid = C.skillBuildReport({skills,build:{A:3},totalSkillPoints:2});
  assert.equal(invalid.status,"invalid");
  assert.ok(invalid.errors.some(x=>x.includes("rango 3")));
  assert.ok(invalid.errors.some(x=>x.includes("consume")));
});
test("boost ROI uses expected extra output, commission, eligible cost reductions and days", () => {
  const result = C.projectBoostROI({
    baseGrossPerDay:100,baseCostPerDay:20,eligibleCostPerDay:10,commission:0.125,
    eventsPerDay:2,unitPrice:2,premiumValueDelta:0,investment:100,resale:20,days:10,
    skillEffects:[{kind:"productionFactor",value:1.1,label:"Skill"}],
    nftEffects:[{kind:"extraUnitsPerEvent",value:0.5,label:"Extra yield"},{kind:"eligibleCostMultiplier",value:0.5,label:"Cost cut"}]
  });
  assert.equal(result.status,"complete");
  assert.ok(Math.abs(result.boostedGrossPerDay-112)<1e-9);
  assert.equal(result.boostedCostPerDay,15);
  assert.ok(Math.abs(result.boostedProfitPerDay-83)<1e-9);
  assert.ok(Math.abs(result.incrementalProfitPerDay-15.5)<1e-9);
  assert.equal(result.netInvestment,80);
  assert.ok(result.paybackDays>5);
  assert.ok(Math.abs(result.horizonResult-750)<1e-9);
});

test("daily extra fishing reels are not treated as guaranteed fish", () => {
  const result = C.projectBoostROI({
    baseGrossPerDay:0,baseCostPerDay:0,eligibleCostPerDay:0,commission:0,
    eventsPerDay:10,unitPrice:3,premiumValueDelta:0,investment:0,resale:0,days:1,
    nftEffects:[{kind:"dailyExtraEvents",value:5,label:"Five extra reels"},{kind:"extraUnitsPerEvent",value:1/15,label:"One fish every 15 reels"}]
  });
  assert.ok(Math.abs(result.extraOutputValuePerDay-3)<1e-9);
});

test("skill ROI handles flat yield and reduces only eligible cost", () => {
  const result = C.projectBoostROI({
    baseGrossPerDay:100,baseCostPerDay:30,eligibleCostPerDay:10,commission:0,
    eventsPerDay:4,unitPrice:2,premiumValueDelta:0,investment:0,resale:0,days:1,
    skillEffects:[
      {kind:"extraUnitsPerEvent",value:0.5,label:"Flat yield"},
      {kind:"eligibleCostMultiplier",value:0.5,label:"Eligible cost cut"}
    ]
  });
  assert.equal(result.boostedGrossPerDay,104);
  assert.equal(result.boostedCostPerDay,25);
  assert.equal(result.boostedProfitPerDay,79);
});

test("animal feed planner uses whole feeding actions and keeps unpriced feeds pending", () => {
  const report = C.animalFeedPlan({xpRequired:121,foodQuantity:3,feeds:[
    {name:"Hay",xpPerAction:60,unitCost:0.02,verified:true,ingredients:[{name:"Wheat",quantity:1}]},
    {name:"Beetle",xpPerAction:100,unitCost:null,kind:"beetle"}
  ]});
  assert.equal(report.status,"partial");
  assert.equal(report.plans[0].actions,3);
  assert.equal(report.plans[0].totalUnits,9);
  assert.ok(Math.abs(report.plans[0].totalCost-0.18)<1e-9);
  assert.equal(report.plans[1].totalCost,null);
  assert.equal(report.bestAvailable.name,"Hay");
});
test("animal cycle economics applies commission once and scales feed cost by cycles", () => {
  const report=C.animalCycleEconomics({animalCount:2,sleepHours:24,sleepMultiplier:.8,horizonHours:24,feedCostPerDay:1.5,
    producePerCycle:{Egg:2,Feather:1},prices:{Egg:.1,Feather:.2},feeRates:{Egg:.1,Feather:.1}});
  assert.equal(report.status,"complete");
  assert.ok(Math.abs(report.cyclesPerAnimal-1.25)<1e-9);
  assert.ok(Math.abs(report.gross-1)<1e-9);
  assert.ok(Math.abs(report.saleNet-.9)<1e-9);
  assert.ok(Math.abs(report.feedCost-3)<1e-9);
  assert.ok(Math.abs(report.profit+2.1)<1e-9);
});
test("bee hive progress distinguishes incomplete and full hives", () => {
  const partial=C.beeHiveProgress({producedMs:43200000});
  assert.equal(partial.progress,.5);
  assert.equal(partial.estimatedHarvest,.5);
  assert.equal(partial.isFull,false);
  const full=C.beeHiveProgress({producedMs:86400000,harvestMultiplier:1.35,fullHiveBonus:.05});
  assert.equal(full.isFull,true);
  assert.ok(Math.abs(full.estimatedHarvest-1.4)<1e-9);
});

test("fruit tree lifecycle uses four expected harvests and keeps axe/tree removal outside margin", () => {
  const result = C.fruitTreeCycle({growthSeconds: 21600, expectedHarvests: 4, minHarvests: 3, maxHarvests: 5,
    unitsPerHarvest: 1, pricePerUnit: 0.2, feeRate: 0.1, seedCost: 30});
  assert.equal(result.production, 4);
  assert.equal(result.expectedDurationSeconds, 86400);
  assert.ok(Math.abs(result.saleNet - 0.72) < 1e-12);
  assert.ok(Math.abs(result.marginBeforeTreeRemoval + 29.28) < 1e-12);
  const fullMoon = C.fruitTreeCycle({growthSeconds: 21600, expectedHarvests: 4, minHarvests: 4, maxHarvests: 4,
    unitsPerHarvest: 1, pricePerUnit: 1, feeRate: 0, seedCost: 300});
  assert.equal(fullMoon.production, 4);
});
test("fruit lifecycle stays pending when its sale fee or seed cost is unknown", () => {
  const result = C.fruitTreeCycle({growthSeconds: 3600, expectedHarvests: 4, minHarvests: 3, maxHarvests: 5, unitsPerHarvest: 1,
    pricePerUnit: 0.2, feeRate: null, seedCost: null});
  assert.equal(result.gross, 0.8);
  assert.equal(result.saleNet, null);
  assert.equal(result.marginBeforeTreeRemoval, null);
});

test("fruit tree expected lifecycle uses the exclusive randomInt maximum", () => {
  const result=C.fruitTreeCycle({growthSeconds:3600,expectedHarvests:4,minHarvests:3,maxHarvests:5,
    unitsPerHarvest:1,pricePerUnit:1,feeRate:0,seedCost:0});
  assert.equal(result.expectedHarvests,4);
  assert.equal(result.minHarvests,3);
  assert.equal(result.maxHarvests,5);
});

test("resource node projection separates tool ingredients in FLOWER from tool Coins", () => {
  const r=C.resourceNodeProjection({recoverySeconds:14400,placedNodes:2,baseNodeEquivalents:5,
    expectedYieldPerBaseNode:1.2,pricePerUnit:2,feeRate:0.1,toolRecipeCostPerUse:0.5,toolCoinsPerUse:20});
  assert.equal(r.cycles,6); assert.equal(r.toolUses,12); assert.equal(r.produced,36);
  assert.equal(r.saleNet,64.8); assert.equal(r.recipeTotal,6);
  assert.equal(r.profitBeforeCoins,58.8); assert.equal(r.coinsTotal,240);
});
test("resource node projection leaves unknown nodes and recipe prices pending", () => {
  const r=C.resourceNodeProjection({recoverySeconds:86400,placedNodes:null,baseNodeEquivalents:null,
    expectedYieldPerBaseNode:1.2,pricePerUnit:2,feeRate:0.1,toolRecipeCostPerUse:null,toolCoinsPerUse:100});
  assert.equal(r.produced,null); assert.equal(r.toolUses,null); assert.equal(r.profitBeforeCoins,null);
  assert.equal(r.status,"incomplete");
});
