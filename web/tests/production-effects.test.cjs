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
 skill("Generous Orchard","Fruit Patch","chance",[20,30,50]),
 skill("Loyal Macaw","Fruit Patch","additiveYield",[0.2,0.25,0.3]),
 skill("Fruitful Bounty","Fruit Patch","multiplier",[2,3,4]),
 skill("Catchup","Fruit Patch","growthMultiplier",[0.9,0.85,0.8]),
 skill("Long Pickings","Fruit Patch","growthWithDebuff",null,{buff:[0.75,0.65,0.55],debuff:[1.1,1.125,1.15]}),
 skill("Glass Room","Greenhouse","additiveYield",[0.1,0.15,0.2]),
 skill("Greenhouse Gamble","Greenhouse","chance",[30,40,50]),
 skill("Seedy Business","Greenhouse","costMultiplier",[0.85,0.8,0.75]),
 skill("Greasy Plants","Greenhouse","yieldWithOilDebuff",null,{yield:[1,1.5,2],oilMultiplier:[2,3,4]}),
 skill("Seeded Bounty","Greenhouse","additiveYield",[0.5,0.75,1])
]};
test("crop projections apply only the selected crop skill ranks",()=>{
 const farm={bumpkin:{skills:{"Green Thumb":2,"Young Farmer":1}}};
 const out=engine.calculate("crop",{name:"Sunflower",group:"B",growthSeconds:60,baseYieldPerHarvest:1},catalog,farm,{});
 assert.equal(out.effectiveGrowthSeconds,57);
 assert.ok(Math.abs(out.yieldPerHarvest-1.1)<1e-9);
 assert.deepEqual(out.applied.map(x=>x.name),["Green Thumb","Young Farmer"]);
});
const cropCatalog={skills:[
 skill("Green Thumb","Crops","growthMultiplier",[0.95,0.94,0.925]),
 skill("Young Farmer","Crops","additiveYield",[0.1,0.125,0.15]),
 skill("Chonky Scarecrow","Crops","aoe",null,{aoeYield:[0,0.05,0.1]}),
 skill("Pollen Power Up","Crops","additiveYield",[0.1,0.15,0.2]),
 skill("Horror Mike","Crops","aoe",null,{aoeYield:[0.1,0.15,0.2]}),
 skill("Laurie's Gains","Crops","aoe",null,{aoeYield:[0.1,0.15,0.2]})
]};
test("Sparrow Shrine applies its official 1.35x crop speed window",()=>{
 const farm={crops:[{x:1,y:1}],collectibles:{"Sparrow Shrine":[{createdAt:Date.now()-1000,coordinates:{x:2,y:2}}]}};
 const out=engine.calculate("crop",{name:"Sunflower",group:"B",growthSeconds:60,baseYieldPerHarvest:1,plots:1},cropCatalog,farm,{});
 assert.equal(out.harvestsPerPlotPerDay,1944);
 assert.ok(out.applied.some(x=>x.name==="Ventanas temporales de crecimiento"));
});
test("Super and Time Warp Totem windows merge and never stack with each other",()=>{
 const now=Date.now()-1000;
 const one={crops:[{x:1,y:1}],collectibles:{"Super Totem":[{createdAt:now,coordinates:{x:2,y:2}}]}};
 const both={crops:[{x:1,y:1}],collectibles:{
  "Super Totem":[{createdAt:now,coordinates:{x:2,y:2}}],
  "Time Warp Totem":[{createdAt:now,coordinates:{x:3,y:3}}]
 }};
 const single=engine.calculate("crop",{name:"Sunflower",group:"B",growthSeconds:60,baseYieldPerHarvest:1,plots:1},cropCatalog,one,{});
 const stacked=engine.calculate("crop",{name:"Sunflower",group:"B",growthSeconds:60,baseYieldPerHarvest:1,plots:1},cropCatalog,both,{});
 assert.equal(stacked.harvestsPerPlotPerDay,single.harvestsPerPlotPerDay);
});

test("crop AOE uses real plot coordinates and projects mixed harvest cycles",()=>{
 const farm={bumpkin:{skills:{"Chonky Scarecrow":2}},crops:[
  {x:0,y:-1},{x:1,y:-1},{x:2,y:-2},{x:-5,y:-1},{x:4,y:-1},{x:0,y:2}
 ],collectibles:{"Basic Scarecrow":[{coordinates:{x:0,y:0},used:false,readyAt:0}]}};
 const out=engine.calculate("crop",{name:"Sunflower",group:"B",growthSeconds:60,baseYieldPerHarvest:1,plots:6},cropCatalog,farm,{});
 const insideCycles=Math.floor(86400/(60*0.7)),outsideCycles=Math.floor(86400/60);
 const expectedCycles=insideCycles*3+outsideCycles*3;
 const expectedUnits=insideCycles*3*1.05+outsideCycles*3;
 assert.equal(out.aoePlots.basicGrowth,3);
 assert.equal(out.aoePlots.basicYield,3);
 assert.equal(out.harvestsPerPlotPerDay,expectedCycles/6);
 assert.ok(Math.abs(out.totalUnitsPerDay-expectedUnits)<1e-8);
 assert.equal(out.totalSeedRequired,expectedCycles);
 assert.equal(out.effectiveGrowthSeconds,51);
 assert.equal(out.growthLabel,"Mixto · 50% con AOE");
});
test("Scary Mike and Laurie AOE yields are restricted to their crop groups and ranks",()=>{
 const mikeFarm={bumpkin:{skills:{"Horror Mike":2}},crops:[{x:2,y:-2}],
  collectibles:{"Scary Mike":[{coordinates:{x:0,y:0},used:false}]}};
 const mike=engine.calculate("crop",{name:"Broccoli",group:"M",growthSeconds:7200,baseYieldPerHarvest:1,plots:1},cropCatalog,mikeFarm,{});
 assert.equal(mike.aoePlots.medium,1);
 assert.ok(Math.abs(mike.totalUnitsPerDay-Math.floor(86400/7200)*1.35)<1e-9);
 const laurieFarm={bumpkin:{skills:{"Laurie's Gains":3}},crops:[{x:4,y:-5}],
  collectibles:{"Laurie the Chuckle Crow":[{coordinates:{x:0,y:0},used:false}]}};
 const laurie=engine.calculate("crop",{name:"Artichoke",group:"A",growthSeconds:43200,baseYieldPerHarvest:1,plots:1},cropCatalog,laurieFarm,{});
 assert.equal(laurie.aoePlots.advanced,1);
 assert.equal(laurie.totalUnitsPerDay,2*1.4);
});
test("Sir Goldensnout uses its official asymmetric horizontal area",()=>{
 const farm={crops:[{x:12,y:11},{x:13,y:11}],
  collectibles:{"Sir Goldensnout":[{coordinates:{x:10,y:10},used:false}]}};
 const out=engine.calculate("crop",{name:"Sunflower",group:"B",growthSeconds:86400,baseYieldPerHarvest:1,plots:2},cropCatalog,farm,{});
 assert.equal(out.aoePlots.goldensnout,1);
 assert.equal(out.totalUnitsPerDay,2.5);
});
test("crop yield wearables and placed collectibles stack with crop-specific scope",()=>{
 const farm={
  bumpkin:{equipped:{hat:"Duende Hat",amulet:"Carrot Amulet",pitchfork:"Infernal Pitchfork"}},
  collectibles:{
   "Easter Bunny":[{coordinates:{x:1,y:1},used:false}],
   "Pablo The Bunny":[{coordinates:{x:2,y:2},used:false}]
  }
 };
 const out=engine.calculate("crop",{name:"Carrot",group:"M",growthSeconds:3600,baseYieldPerHarvest:1,plots:1},cropCatalog,farm,{});
 assert.equal(out.effectiveGrowthSeconds,2592);
 assert.ok(Math.abs(out.yieldPerHarvest-4.3)<1e-9);
 assert.ok(out.applied.some(x=>x.name==="Duende Hat"));
 assert.ok(out.applied.some(x=>x.name==="Carrot Amulet"));
 assert.ok(out.applied.some(x=>x.name==="Infernal Pitchfork"));
});
test("crop plot fertiliser string and Knowledge Crab bonuses are counted per harvest",()=>{
 const farm={crops:[{x:4,y:4,fertiliser:"Sprout Mix"}],
  collectibles:{"Knowledge Crab":[{coordinates:{x:1,y:1},used:false}]}};
 const out=engine.calculate("crop",{name:"Sunflower",group:"B",growthSeconds:60,baseYieldPerHarvest:1,plots:1},cropCatalog,farm,{});
 assert.equal(out.totalUnitsPerDay,Math.floor(86400/60)+0.4);
});
test("additive crop skills are not multiplied by Green Amulet or Scarecrow yield multipliers",()=>{
 const farm={bumpkin:{skills:{"Young Farmer":1},equipped:{amulet:"Green Amulet"}},
  collectibles:{"Scarecrow":[{coordinates:{x:1,y:1},used:false}]}};
 const out=engine.calculate("crop",{name:"Sunflower",group:"B",growthSeconds:86400,baseYieldPerHarvest:1},cropCatalog,farm,{});
 assert.ok(Math.abs(out.yieldPerHarvest-2.38)<1e-9);
});
test("fertiliser and bee swarm crop bonuses apply to the attached crop harvest only",()=>{
 const farm={bumpkin:{skills:{"Pollen Power Up":2}},
  crops:[{x:1,y:1,fertiliser:"Sprout Mix",beeSwarm:{count:2},crop:{name:"Sunflower",plantedAt:Date.now(),baseDurationMs:60000}}]};
 const out=engine.calculate("crop",{name:"Sunflower",group:"B",growthSeconds:60,baseYieldPerHarvest:1,plots:1},cropCatalog,farm,{});
 const cycles=Math.floor(86400/60);
 assert.equal(out.totalUnitsPerDay,cycles+0.2+2*(0.2+0.15));
 assert.ok(Math.abs(out.yieldPerHarvest-(1+(0.2+0.7)/cycles))<1e-9);
});
test("expired Legendary Shrine is not counted as active crop yield",()=>{
 const expired={createdAt:Date.now()-25*60*60*1000,coordinates:{x:1,y:1},used:false};
 const farm={collectibles:{"Legendary Shrine":[expired]}};
 const out=engine.calculate("crop",{name:"Sunflower",group:"B",growthSeconds:86400,baseYieldPerHarvest:1},cropCatalog,farm,{});
 assert.equal(out.yieldPerHarvest,1);
 assert.ok(!out.applied.some(x=>x.name==="Legendary Shrine"));
});
test("Legendary Shrine adds +1 only to harvests completed before its 24-hour expiry",()=>{
 const active={createdAt:Date.now()-2*60*60*1000,coordinates:{x:1,y:1},used:false};
 const farm={crops:[{x:1,y:1}],collectibles:{"Legendary Shrine":[active]}};
 const out=engine.calculate("crop",{name:"Sunflower",group:"B",growthSeconds:3600,baseYieldPerHarvest:1,plots:1},cropCatalog,farm,{});
 assert.equal(out.harvestsPerPlotPerDay,24);
 assert.equal(out.totalUnitsPerDay,45);
 assert.equal(out.yieldPerHarvest,1.875);
 assert.ok(out.applied.some(x=>x.name==="Legendary Shrine"&&x.value==="21 cosechas"));
});
test("an already-ready crop can be harvested now before its following 24-hour replant cycle",()=>{
 const plantedAt=Date.now()-25*60*60*1000;
 const farm={crops:[{x:1,y:1,crop:{name:"Radish",plantedAt,baseDurationMs:86400000}}]};
 const out=engine.calculate("crop",{name:"Radish",group:"A",growthSeconds:86400,baseYieldPerHarvest:1,plots:1},cropCatalog,farm,{});
 assert.equal(out.harvestsPerPlotPerDay,2);
 assert.equal(out.totalUnitsPerDay,2);
});

test("crop Buds apply only the strongest placed type and stem yield bonus with aura",()=>{
 const farm={buds:{
  "101":{type:"Plaza",stem:"Basic Leaf",aura:"Green",coordinates:{x:1,y:1}},
  "102":{type:"Plaza",stem:"3 Leaf Clover",aura:"Mythical",coordinates:{x:2,y:2}},
  "103":{type:"Plaza",stem:"3 Leaf Clover",aura:"Rare"}
 }};
 const out=engine.calculate("crop",{name:"Sunflower",group:"B",growthSeconds:60,baseYieldPerHarvest:1},cropCatalog,farm,{});
 assert.equal(out.yieldPerHarvest,5);
 assert.ok(out.applied.some(x=>x.name==="Bud #102"&&x.value==="+4"));
 assert.ok(!out.applied.some(x=>x.name==="Bud #101"));
});
test("Saphiro Bud applies the strongest aura-adjusted crop growth speed",()=>{
 const farm={buds:{
  "201":{type:"Saphiro",stem:"Fish Hat",aura:"Green",coordinates:{x:1,y:1}},
  "202":{type:"Saphiro",stem:"Apple Head",aura:"Rare",coordinates:{x:2,y:2}}
 }};
 const out=engine.calculate("crop",{name:"Sunflower",group:"B",growthSeconds:1000,baseYieldPerHarvest:1},cropCatalog,farm,{});
 assert.equal(out.effectiveGrowthSeconds,800);
 assert.ok(out.applied.some(x=>x.name==="Bud #202 · Saphiro"&&x.value==="×0.8"));
});
test("seasonal crop wearables and Hoot apply only in their matching season or crop duration",()=>{
 const spring={season:{season:"spring"},bumpkin:{equipped:{shirt:"Blossom Ward"}},
  crops:[],collectibles:{}};
 const springOut=engine.calculate("crop",{name:"Sunflower",group:"B",growthSeconds:60,baseYieldPerHarvest:1},cropCatalog,spring,{});
 assert.equal(springOut.yieldPerHarvest,2);
 const summer={season:{season:"summer"},bumpkin:{equipped:{shirt:"Solflare Aegis"}}};
 const summerOut=engine.calculate("crop",{name:"Potato",group:"B",growthSeconds:300,baseYieldPerHarvest:1},cropCatalog,summer,{});
 assert.equal(summerOut.effectiveGrowthSeconds,150);
 const winter={season:{season:"winter"},bumpkin:{equipped:{shirt:"Frozen Heart"}},
  collectibles:{Hoot:[{coordinates:{x:1,y:1},used:false}]}};
 const winterOut=engine.calculate("crop",{name:"Turnip",group:"A",growthSeconds:86400,baseYieldPerHarvest:1},cropCatalog,winter,{});
 assert.equal(winterOut.yieldPerHarvest,2.5);
});
test("Power Hour projects its 2x speed window and +0.2 only for in-window crop harvests",()=>{
 const farm={crops:[{x:1,y:1}],buffs:{"Power hour":{startedAt:Date.now()-10*60*1000,durationMS:70*60*1000}}};
 const active=engine.calculate("crop",{name:"Sunflower",group:"B",growthSeconds:60,baseYieldPerHarvest:1,plots:1},cropCatalog,farm,{});
 assert.ok(active.harvestsPerPlotPerDay>=1498);
 assert.ok(active.yieldPerHarvest>1&&active.yieldPerHarvest<1.02);
 assert.ok(active.applied.some(x=>x.name==="Power Hour"));
 const expired=engine.calculate("crop",{name:"Sunflower",group:"B",growthSeconds:60,baseYieldPerHarvest:1,plots:1},
  cropCatalog,{crops:[{x:1,y:1}],buffs:{"Power hour":{startedAt:Date.now()-7200000,durationMS:3600000}}},{});
 assert.equal(expired.harvestsPerPlotPerDay,1440);
 assert.equal(expired.yieldPerHarvest,1);
});

test("fruit growth skills respect their named fruit scope",()=>{
 const farm={bumpkin:{skills:{"Catchup":1,"Long Pickings":1,"Fruitful Fumble":1}}};
 const apple=engine.calculate("fruit",{name:"Apple",growthSeconds:100,baseYieldPerHarvest:1},catalog,farm,{});
 const orange=engine.calculate("fruit",{name:"Orange",growthSeconds:100,baseYieldPerHarvest:1},catalog,farm,{});
 assert.equal(apple.effectiveGrowthSeconds,68);
 assert.equal(orange.effectiveGrowthSeconds,99);
 assert.ok(Math.abs(apple.yieldPerHarvest-1.1)<1e-9);
});
test("fruit Buds use the strongest compatible Beach or fruit-stem bonus with aura",()=>{
 const farm={buds:{
  "301":{type:"Beach",stem:"Banana",aura:"Green",coordinates:{x:1,y:1}},
  "302":{type:"Beach",stem:"Apple Head",aura:"Rare",coordinates:{x:2,y:2}}
 }};
 const out=engine.calculate("fruit",{name:"Apple",growthSeconds:100,baseYieldPerHarvest:1},catalog,farm,{});
 assert.equal(out.yieldPerHarvest,1.8);
 assert.ok(out.applied.some(x=>x.name==="Bud #302"&&x.value==="+0.8"));
 assert.ok(!out.applied.some(x=>x.name==="Bud #301"));
});
test("fruit harvest yield stacks official wearables, collectibles, faction quiver and expected skills",()=>{
 const now=Date.now();
 const farm={
  faction:{name:"goblins"},
  bumpkin:{skills:{"Generous Orchard":3,"Loyal Macaw":3,"Fruitful Fumble":1,"Fruitful Bounty":2},equipped:{wings:"Goblin Quiver"}},
  collectibles:{
   Macaw:[{coordinates:{x:1,y:1}}],
   "Lady Bug":[{coordinates:{x:2,y:2}}]
  },
  fruitPatches:[{x:3,y:3,fruit:{name:"Apple",plantedAt:now},fertiliser:{name:"Fruitful Blend",fertilisedAt:now}}]
 };
 const out=engine.calculate("fruit",{name:"Apple",growthSeconds:43200,baseYieldPerHarvest:1,expectedHarvestsPerPlant:4,plots:1},catalog,farm,{});
 assert.ok(Math.abs(out.yieldPerHarvest-2.7)<1e-9);
 assert.ok(out.applied.some(x=>x.name==="Generous Orchard"&&x.value.includes("50%")));
 assert.ok(out.applied.some(x=>x.name==="Loyal Macaw"&&x.value==="+0.3"));
 assert.ok(out.applied.some(x=>x.name==="Goblin Quiver"));
 assert.ok(out.applied.some(x=>x.name==="Fruitful Blend / Turbofruit Mix"));
});
test("Fruit Patch Toucan Shrine and Turbofruit Mix windows accelerate daily harvest count",()=>{
 const now=Date.now()-60*60*1000;
 const farm={fruitPatches:[{x:1,y:1,fruit:{name:"Blueberry",plantedAt:Date.now()}}],
  collectibles:{"Toucan Shrine":[{createdAt:now,coordinates:{x:2,y:2}}]},
  };
 farm.fruitPatches[0].fertiliser={name:"Turbofruit Mix",fertilisedAt:now};
 const out=engine.calculate("fruit",{name:"Blueberry",growthSeconds:21600,baseYieldPerHarvest:1,expectedHarvestsPerPlant:4,plots:1},catalog,farm,{});
 assert.equal(out.harvestsPerPlotPerDay,6);
 assert.equal(out.totalUnitsPerDay,6.6);
 assert.ok(out.applied.some(x=>x.name==="Ventanas del huerto"));
});
test("Fruitful Blend uses the 0.1 base buff multiplied by Fruitful Bounty rank",()=>{
 const farm={bumpkin:{skills:{"Fruitful Bounty":3}},fruitPatches:[
  {x:1,y:1,fruit:{name:"Apple",plantedAt:Date.now()},fertiliser:{name:"Fruitful Blend"}}
 ]};
 const out=engine.calculate("fruit",{name:"Apple",growthSeconds:43200,baseYieldPerHarvest:1,plots:1,expectedHarvestsPerPlant:4},catalog,farm,{});
 assert.equal(out.yieldPerHarvest,1.4);
});
test("greenhouse Bud bonuses distinguish greenhouse fruit from greenhouse crops",()=>{
 const farm={buds:{
  "401":{type:"Beach",stem:"Apple Head",aura:"Green",coordinates:{x:1,y:1}},
  "402":{type:"Woodlands",stem:"3 Leaf Clover",aura:"Mythical",coordinates:{x:2,y:2}},
  "403":{type:"Saphiro",stem:"Fish Hat",aura:"Rare",coordinates:{x:3,y:3}}
 }};
 const grape=engine.calculate("greenhouse",{name:"Grape",growthSeconds:100,baseYieldPerHarvest:1},catalog,farm,{});
 const rice=engine.calculate("greenhouse",{name:"Rice",growthSeconds:1000,baseYieldPerHarvest:1},catalog,farm,{});
 assert.equal(grape.yieldPerHarvest,1.48);
 assert.equal(rice.yieldPerHarvest,3.5);
 assert.equal(rice.effectiveGrowthSeconds,800);
 assert.ok(rice.applied.some(x=>x.name==="Bud #403 · Saphiro"));
});

test("Rice and Olive wearables and collectibles add their verified greenhouse yield",()=>{
 const riceFarm={bumpkin:{equipped:{hat:"Non La Hat",shirt:"Rice Shirt"}},
  collectibles:{"Rice Panda":[{coordinates:{x:1,y:1}}],"Pharaoh Gnome":[{coordinates:{x:2,y:2}}]}};
 const oliveFarm={bumpkin:{equipped:{shirt:"Olive Royalty Shirt",shield:"Olive Shield"}}};
 const rice=engine.calculate("greenhouse",{name:"Rice",growthSeconds:115200,baseYieldPerHarvest:1},catalog,riceFarm,{});
 const olive=engine.calculate("greenhouse",{name:"Olive",growthSeconds:158400,baseYieldPerHarvest:1},catalog,oliveFarm,{});
 assert.equal(rice.yieldPerHarvest,5.25);
 assert.equal(olive.yieldPerHarvest,2.25);
});
test("Grape applies Antique Dress expected yield and its named collectibles and wearable",()=>{
 const farm={bumpkin:{equipped:{dress:"Antique Dress",pants:"Grape Pants"}},
  collectibles:{Vinny:[{coordinates:{x:1,y:1}}],"Grape Granny":[{coordinates:{x:2,y:2}}],"Pharaoh Gnome":[{coordinates:{x:3,y:3}}]}};
 const out=engine.calculate("greenhouse",{name:"Grape",growthSeconds:43200,baseYieldPerHarvest:1},catalog,farm,{});
 assert.equal(out.yieldPerHarvest,5.45);
 assert.ok(out.applied.some(x=>x.name==="Antique Dress"&&x.value==="+1 esperado"));
});
test("Tortoise Shrine accelerates greenhouse Rice through its 1.5x window",()=>{
 const now=Date.now();
 const farm={greenhouse:{pots:{1:{plant:{name:"Rice",plantedAt:now}}}},
  collectibles:{"Tortoise Shrine":[{createdAt:now-1000,coordinates:{x:1,y:1}}]}};
 const out=engine.calculate("greenhouse",{name:"Rice",growthSeconds:32*3600,baseYieldPerHarvest:1,pots:1},catalog,farm,{});
 assert.equal(out.harvestsPerPotPerDay,1);
 assert.ok(out.applied.some(x=>x.name==="Ventanas del invernadero"));
});
test("Greenhouse Goodie adds +0.2 only on the fertilised pot's first projected harvest",()=>{
 const now=Date.now();
 const farm={greenhouse:{pots:{1:{plant:{name:"Grape",plantedAt:now},fertiliser:{name:"Greenhouse Goodie",fertilisedAt:now}}}}};
 const out=engine.calculate("greenhouse",{name:"Grape",growthSeconds:12*3600,baseYieldPerHarvest:1,pots:1},catalog,farm,{});
 assert.equal(out.harvestsPerPotPerDay,2);
 assert.equal(out.totalUnitsPerDay,2.2);
});
test("Greenhouse Glow fertilizer applies its 1.25x grow window to the active pot",()=>{
 const now=Date.now();
 const farm={greenhouse:{pots:{1:{plant:{name:"Grape",plantedAt:now},fertiliser:{name:"Greenhouse Glow",fertilisedAt:now}}}}};
 const out=engine.calculate("greenhouse",{name:"Grape",growthSeconds:10*3600,baseYieldPerHarvest:1,pots:1},catalog,farm,{});
 assert.equal(out.harvestsPerPotPerDay,2);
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
 skill("Oil Extraction","Machinery","additiveYield",[1,1.5,2]),
 skill("Oil Rig","Machinery","flatBonus",[20,15,10]),
 skill("Crop Processor Unit","Machinery","growthWithOilDebuff",null,{growth:[0.95,0.9,0.85],oilPenalty:[0.1,0.15,0.2]}),
 skill("Rapid Rig","Machinery","growthWithOilDebuff",null,{growth:[0.8,0.7,0.6],oilPenalty:[0.4,0.5,0.6]}),
 skill("Oil Gadget","Machinery","oilReduction",[0.1,0.15,0.2]),
 skill("Efficiency Extension Module","Machinery","oilReduction",[0.3,0.4,0.5]),
 skill("Leak-Proof Tank","Machinery","multiplier",[3,4,5]),
 skill("Field Expansion Module","Machinery","flatBonus",[5,7,10]),
 skill("Field Extension Module","Machinery","flatBonus",[5,7,10]),
 skill("Crop Extension Module I","Machinery",null,null),
 skill("Crop Extension Module II","Machinery",null,null),
 skill("Crop Extension Module III","Machinery",null,null)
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
test("wood and mineral nodes use the strongest compatible placed Bud instead of stacking Buds",()=>{
 const wood=engine.calculate("node",{name:"Wood",growthSeconds:7200,baseYieldPerHarvest:1.2,tool:"Axe"},
  nodeCatalog,{buds:{
   "501":{type:"Woodlands",stem:"Tree Hat",aura:"Green",coordinates:{x:1,y:1}},
   "502":{type:"Woodlands",stem:"Acorn Hat",aura:"Mythical",coordinates:{x:2,y:2}}
  }},{});
 const stone=engine.calculate("node",{name:"Stone",growthSeconds:14400,baseYieldPerHarvest:2.2,tool:"Pickaxe"},
  nodeCatalog,{buds:{
   "503":{type:"Cave",stem:"Diamond Gem",aura:"Rare",coordinates:{x:1,y:1}},
   "504":{type:"Cave",stem:"Ruby Gem",aura:"Green",coordinates:{x:2,y:2}}
  }},{});
 const gold=engine.calculate("node",{name:"Gold",growthSeconds:86400,baseYieldPerHarvest:1,tool:"Iron Pickaxe"},
  nodeCatalog,{buds:{"505":{type:"Cave",stem:"Gold Gem",aura:"Mythical",coordinates:{x:3,y:3}}}},{});
 assert.equal(wood.yieldPerHarvest,2.7);
 assert.equal(stone.yieldPerHarvest,3);
 assert.equal(gold.yieldPerHarvest,3);
 assert.ok(wood.applied.some(x=>x.name==="Bud #502"&&x.value==="+1.5"));
 assert.ok(!wood.applied.some(x=>x.name==="Bud #501"));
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
test("Oil Rig replaces the Oil Drill leather recipe with wool based on skill rank",()=>{
 const farm={bumpkin:{skills:{"Oil Rig":2}}};
 const out=engine.calculate("node",{name:"Oil",growthSeconds:72000,baseYieldPerHarvest:null,tool:"Oil Drill"},nodeCatalog,farm,{});
 assert.deepEqual(out.recipeOverride,[["Wood",20],["Iron",9],["Wool",15]]);
 assert.equal(out.oilDrillWoolPerCraft,15);
});

test("Crop Machine skills calculate official processing, oil, tank, field and queue modifiers",()=>{
 const farm={bumpkin:{skills:{
  "Crop Processor Unit":2,"Rapid Rig":1,"Oil Gadget":1,"Efficiency Extension Module":2,
  "Field Extension Module":2,"Field Expansion Module":3,"Leak-Proof Tank":1,"Oil Rig":2,
  "Crop Extension Module I":1,"Crop Extension Module III":1
 }}};
 const out=engine.calculate("cropMachine",{name:"Crop Machine",growthSeconds:null,baseYieldPerHarvest:null},nodeCatalog,farm,{});
 assert.ok(Math.abs(out.growthMultiplier-0.72)<1e-9);
 assert.ok(Math.abs(out.oilConsumptionMultiplier-0.775)<1e-9);
 assert.equal(out.machinePlots,17);
 assert.equal(out.machineQueueCapacity,15);
 assert.equal(out.oilCapacityHours,144);
 assert.equal(out.oilDrillWoolPerCraft,15);
 assert.deepEqual(out.unlockedMachineSeeds,["Sunflower Seed","Potato Seed","Pumpkin Seed","Rhubarb Seed","Zucchini Seed","Yam Seed","Broccoli Seed"]);
});

test("active Tortoise Shrine gives Crop Machine its official 10/9 speed window",()=>{
 const farm={collectibles:{"Tortoise Shrine":[{createdAt:Date.now()-60*60*1000,coordinates:{x:1,y:1}}]}};
 const out=engine.calculate("cropMachine",{name:"Crop Machine",growthSeconds:null,baseYieldPerHarvest:null},nodeCatalog,farm,{});
 assert.ok(Math.abs(out.growthMultiplier-0.9)<1e-9);
 assert.ok(out.applied.some(x=>x.name==="Tortoise Shrine"&&x.value==="×0.9"));
});
test("expired Tortoise Shrine does not change Crop Machine package time",()=>{
 const farm={collectibles:{"Tortoise Shrine":[{createdAt:Date.now()-8*24*60*60*1000,coordinates:{x:1,y:1}}]}};
 const out=engine.calculate("cropMachine",{name:"Crop Machine",growthSeconds:null,baseYieldPerHarvest:null},nodeCatalog,farm,{});
 assert.equal(out.growthMultiplier,1);
 assert.ok(!out.applied.some(x=>x.name==="Tortoise Shrine"));
});

test("Crop Machine defaults preserve official base capacity without active skills",()=>{
 const out=engine.calculate("cropMachine",{name:"Crop Machine",growthSeconds:null,baseYieldPerHarvest:null},nodeCatalog,{},{});
 assert.equal(out.growthMultiplier,1);
 assert.equal(out.oilConsumptionMultiplier,1);
 assert.equal(out.machinePlots,10);
 assert.equal(out.machineQueueCapacity,5);
 assert.equal(out.oilCapacityHours,48);
 assert.deepEqual(out.unlockedMachineSeeds,["Sunflower Seed","Potato Seed","Pumpkin Seed"]);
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
