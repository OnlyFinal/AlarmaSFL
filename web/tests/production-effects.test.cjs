const test = require("node:test");
const assert = require("node:assert/strict");
require("../production-effects.js");
const engine = globalThis.AlarmSFLProductionEffects;
const skill = (name, tree, effectKind, rankEffects, rankFields={}) => ({name,tree,effectKind,rankEffects,rankFields});
const catalog = {skills:[
 skill("Green Thumb","Crops","growthMultiplier",[0.95,0.94,0.925]),
 skill("Young Farmer","Crops","additiveYield",[0.1,0.125,0.15]),
 skill("Old Farmer","Crops","additiveYield",[0.1,0.125,0.15]),
 skill("Fruitful Fumble","Fruit Patch","additiveYield",[0.1,0.15,0.2]),
 skill("Catchup","Fruit Patch","growthMultiplier",[0.9,0.85,0.8]),
 skill("Long Pickings","Fruit Patch","growthWithDebuff",null,{buff:[0.75,0.65,0.55],debuff:[1.1,1.125,1.15]}),
 skill("Glass Room","Greenhouse","additiveYield",[0.1,0.15,0.2]),
 skill("Greenhouse Gamble","Greenhouse","chance",[30,40,50]),
 skill("Seedy Business","Greenhouse","costMultiplier",[0.85,0.8,0.75])
]};
test("crop projections apply only the selected crop skill ranks",()=>{
 const farm={bumpkin:{skills:{"Green Thumb":2,"Young Farmer":1}}};
 const out=engine.calculate("crop",{name:"Sunflower",group:"B",growthSeconds:60,baseYieldPerHarvest:1},catalog,farm,{});
 assert.equal(out.effectiveGrowthSeconds,57);
 assert.ok(Math.abs(out.yieldPerHarvest-1.1)<1e-9);
 assert.deepEqual(out.applied.map(x=>x.name),["Green Thumb","Young Farmer"]);
});
test("fruit growth skills respect their named fruit scope",()=>{
 const farm={bumpkin:{skills:{"Catchup":1,"Long Pickings":1,"Fruitful Fumble":1}}};
 const apple=engine.calculate("fruit",{name:"Apple",growthSeconds:100,baseYieldPerHarvest:1},catalog,farm,{});
 const orange=engine.calculate("fruit",{name:"Orange",growthSeconds:100,baseYieldPerHarvest:1},catalog,farm,{});
 assert.equal(apple.effectiveGrowthSeconds,68);
 assert.equal(orange.effectiveGrowthSeconds,99);
 assert.ok(Math.abs(apple.yieldPerHarvest-1.1)<1e-9);
});
test("greenhouse expected yield, seed cost and seed bonus are exposed separately",()=>{
 const farm={bumpkin:{skills:{"Glass Room":1,"Greenhouse Gamble":1,"Seedy Business":1}}};
 const out=engine.calculate("greenhouse",{name:"Grape",growthSeconds:100,baseYieldPerHarvest:1},catalog,farm,{});
 assert.ok(Math.abs(out.yieldPerHarvest-1.4)<1e-9);
 assert.equal(out.seedMultiplier,0.85);
 assert.equal(out.seedExtraPerCycle,0);
 assert.ok(out.applied.some(x=>x.name==="Greenhouse Gamble"&&String(x.value).includes("30%")));
});
const nodeCatalog = {skills:[
 skill("Lumberjack's Extra","Trees","additiveYield",[0.1,0.15,0.2]),
 skill("Tree Charge","Trees","growthMultiplier",[0.9,0.875,0.85]),
 skill("Tree Turnaround","Trees","chance",[15,25,35]),
 skill("Tough Tree","Trees","chance",[10,20,30]),
 skill("Money Tree","Trees","chance",[1,2,3]),
 skill("More Axes","Trees","stockBonus",null),
 skill("Feller's Discount","Trees","costMultiplier",[0.8,0.75,0.7]),
 skill("Rock'N'Roll","Mining","additiveYield",[0.1,0.15,0.2]),
 skill("Rocky Favor","Mining","yieldWithDebuff",null,{buff:[1,1.4,1.8],debuff:[0.5,0.6,0.7]}),
 skill("Ferrous Favor","Mining","yieldWithDebuff",null,{buff:[1,1.5,2],debuff:[0.5,0.6,0.7]}),
 skill("Speed Miner","Mining","growthMultiplier",[0.8,0.75,0.7]),
 skill("Iron Bumpkin","Mining","additiveYield",[0.1,0.15,0.2]),
 skill("Iron Hustle","Mining","growthMultiplier",[0.7,0.65,0.6]),
 skill("Golden Touch","Mining","additiveYield",[0.5,0.75,1]),
 skill("Midas Sprint","Mining","growthMultiplier",[0.9,0.875,0.85]),
 skill("Midas Rush","Mining","growthMultiplier",[0.8,0.75,0.7]),
 skill("Fireside Alchemist","Mining","growthMultiplier",[0.85,0.75,0.6]),
 skill("Fire Kissed","Mining","additiveYield",[1,1.35,1.75]),
 skill("Frugal Miner","Mining","costMultiplier",[0.8,0.7,0.6]),
 skill("More Picks","Mining","stockBonus",null),
 skill("Oil Be Back","Machinery","growthMultiplier",[0.8,0.7,0.6]),
 skill("Oil Extraction","Machinery","additiveYield",[1,1.5,2])
]};
test("wood node projections apply recovery, expected yield, expected Coins, axe cost and stock skills",()=>{
 const farm={bumpkin:{skills:{"Tree Charge":2,"Tree Turnaround":1,"Lumberjack's Extra":2,"Tough Tree":1,"Money Tree":1,"More Axes":1,"Feller's Discount":1}}};
 const out=engine.calculate("node",{name:"Wood",growthSeconds:1000,baseYieldPerHarvest:1.2,tool:"Axe"},nodeCatalog,farm,{});
 assert.equal(out.effectiveGrowthSeconds,744); // 1000 × 0.875 × (1 - 15%)
 assert.ok(Math.abs(out.yieldPerHarvest-1.55)<1e-9); // +0.15 flat, +0.20 expected Tough Tree
 assert.equal(out.expectedCoinsPerAction,2); // 1% × 200 Coins
 assert.equal(out.toolCoinMultiplier,0.8);
 assert.equal(out.toolStockBonus,50);
});
test("stone and iron nodes apply official cross-resource skill buff/debuff fields",()=>{
 const farm={bumpkin:{skills:{"Rock'N'Roll":1,"Rocky Favor":2,"Ferrous Favor":1,"Speed Miner":3,"Iron Bumpkin":2,"Iron Hustle":1}}};
 const stone=engine.calculate("node",{name:"Stone",growthSeconds:14400,baseYieldPerHarvest:2.2,tool:"Pickaxe"},nodeCatalog,farm,{});
 const iron=engine.calculate("node",{name:"Iron",growthSeconds:28800,baseYieldPerHarvest:0.5,tool:"Stone Pickaxe"},nodeCatalog,farm,{});
 assert.equal(stone.effectiveGrowthSeconds,10080);
 assert.ok(Math.abs(stone.yieldPerHarvest-3.2)<1e-9);
 assert.equal(iron.effectiveGrowthSeconds,20160);
 assert.ok(Math.abs(iron.yieldPerHarvest-1.05)<1e-9);
});
test("gold recovery skills stack while Crimstone fifth-streak bonus remains conditional",()=>{
 const farm={bumpkin:{skills:{"Golden Touch":3,"Midas Sprint":1,"Midas Rush":2,"Fireside Alchemist":2,"Fire Kissed":3}}};
 const gold=engine.calculate("node",{name:"Gold",growthSeconds:86400,baseYieldPerHarvest:1,tool:"Iron Pickaxe"},nodeCatalog,farm,{});
 const crim=engine.calculate("node",{name:"Crimstone",growthSeconds:14400,baseYieldPerHarvest:1,tool:"Gold Pickaxe"},nodeCatalog,farm,{});
 assert.equal(gold.effectiveGrowthSeconds,58320);
 assert.equal(gold.yieldPerHarvest,2);
 assert.equal(crim.effectiveGrowthSeconds,10800);
 assert.equal(crim.yieldPerHarvest,1);
 assert.equal(crim.conditionalYieldBonus,1.75);
 assert.ok(crim.pending.some(x=>x.includes("quinta extracción consecutiva")));
});
test("Oil skill recovery is applied without inventing an unknown reserve yield",()=>{
 const farm={bumpkin:{skills:{"Oil Be Back":3,"Oil Extraction":2}}};
 const out=engine.calculate("node",{name:"Oil",growthSeconds:72000,baseYieldPerHarvest:null,tool:"Oil Drill"},nodeCatalog,farm,{});
 assert.equal(out.effectiveGrowthSeconds,43200);
 assert.equal(out.yieldPerHarvest,null);
 assert.equal(out.conditionalYieldBonus,1.5);
 assert.ok(out.pending.some(x=>x.includes("carga de reservas")));
});
test("unknown growth duration stays pending instead of becoming a one-second cycle",()=>{
 const out=engine.calculate("greenhouse",{name:"Unknown Crop",growthSeconds:null,baseYieldPerHarvest:1},catalog,{},{});
 assert.equal(out.effectiveGrowthSeconds,null);
});

test("profile asset audit separates wearables, placed collectibles, Buds and NFT pets",()=>{
 const out=engine.profileAssets({
  bumpkin:{equipped:{hat:"Chef Hat",shirt:"Chef Apron"}},
  collectibles:{ "Time Warp Totem":[{coordinates:{x:1,y:2},used:false}] },
  buds:[{id:"bud-1",name:"Bud One"}],
  pets:{nfts:{pet1:{name:"NFT Pet"}}}
 });
 assert.deepEqual(out.wearables,["Chef Hat","Chef Apron"]);
 assert.equal(out.collectibles.length,1);
 assert.equal(out.collectibles[0].ready,true);
 assert.deepEqual(out.buds,["Bud One"]);
 assert.deepEqual(out.petNfts,["NFT Pet"]);
});
