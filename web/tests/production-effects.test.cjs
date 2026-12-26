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
