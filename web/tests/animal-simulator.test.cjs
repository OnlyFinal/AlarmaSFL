"use strict";
const vm = require("node:vm");
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");

const data = JSON.parse(fs.readFileSync(path.join(__dirname, "../data/animal-simulator.json"), "utf8"));

test("animal simulator reference includes every reconstructed section", () => {
  assert.equal(data.counts.boosts, 75);
  assert.equal(data.boosts.length, 75);
  assert.equal(data.foods.length, 10);
  assert.equal(data.buildings.length, 3);
  assert.equal(data.loveRows.length, 15);
});

test("all three animal buildings include construction and both upgrades", () => {
  for (const building of data.buildings) {
    assert.equal(building.levels.length, 3, building.name);
    assert.ok(building.levels.every(level => level.resources.length > 0), building.name);
  }
});

test("pig Slops are single-choice ingredient recipes by tier", () => {
  const slops = data.foods.filter(food => food.name.endsWith("Slop"));
  assert.equal(slops.length, 4);
  assert.deepEqual(slops.map(food => food.tier), [1, 2, 3, 4]);
  assert.ok(slops.every(food => food.recipeMode === "choose-one"));
  assert.deepEqual(slops[0].ingredients.slice(0, 2), ["Sunflower ×800", "Potato ×150"]);
});

test("beetles remain food options and use whole-item XP", () => {
  assert.deepEqual(data.beetles.map(beetle => beetle.xp), [100, 200, 400, 800]);
  assert.equal(new Set(data.beetles.map(beetle => beetle.name)).size, 4);
});

test("boost records have searchable labels and valid scopes", () => {
  const scopes = new Set(["yield", "feed", "sleep", "xp", "capacity", "other"]);
  for (const boost of data.boosts) {
    assert.ok(boost.name);
    assert.ok(boost.effect);
    assert.ok(boost.kind);
    assert.ok(scopes.has(boost.scope), boost.name);
    assert.ok(Array.isArray(boost.animals), boost.name);
  }
});

 
test("boost audit distinguishes active effects from inventory ownership", () => {
  const vm = require("node:vm");
  const source = fs.readFileSync(path.join(__dirname, "../animal-simulator.js"), "utf8");
  const context = { window: {}, document: { addEventListener() {} }, Date, console };
  vm.runInNewContext(source, context);
  const audit = context.window.AlarmSFLAnimalSimulator.auditBoosts({
    inventory: { "Chicken Coop": 1, "Chicken Suit": 1 },
    bumpkin: { equipped: { suit: "Chicken Suit" }, skills: { "Efficient Feeding": 2 } },
    collectibles: { "Chicken Coop": [{ id: "1", coordinates: { x: 1, y: 1 }, readyAt: 0 }] },
    henHouse: { animals: { a: { feedBuff: { name: "Salt Lick", harvestsRemaining: 2 } } } }
  });
  const find = name => audit.find(boost => boost.name === name);
  assert.equal(find("Chicken Coop").active, true);
  assert.equal(find("Chicken Suit").active, true);
  assert.equal(find("Efficient Feeding").rank, 2);
  assert.equal(find("Salt Lick").active, true);
  assert.equal(find("Rich Chicken").active, false);
});

 
test("animal feed and sleep modifiers use verified rank multipliers", () => {
  const vm=require("node:vm");
  const source=fs.readFileSync(path.join(__dirname,"../animal-simulator.js"),"utf8");
  const context={window:{},document:{addEventListener(){}},Date,console};
  vm.runInNewContext(source,context);
  const farm={
   bumpkin:{equipped:{},skills:{"Efficient Feeding":3,"Chonky Feed":2,"Restless Animals":1}},
   collectibles:{
    "Fat Chicken":[{coordinates:{x:1,y:1},readyAt:0}],
    "Speed Chicken":[{coordinates:{x:2,y:1},readyAt:0}]
   },
   inventory:{}
  };
  const result=context.window.AlarmSFLAnimalSimulator.calculateAnimalBoostEffects(farm,{},"Chicken");
  assert.equal(result.feedMultiplier,0.9*0.925*1.75);
  assert.equal(result.feedXpMultiplier,2.5);
  assert.equal(result.sleepMultiplier,0.9*0.9);
  assert.equal(result.sleepFixedMs,0);
  assert.ok(result.feedBoosts.some(item=>item.name==="Chonky Feed"));
  assert.ok(result.sleepBoosts.some(item=>item.name==="Speed Chicken"));
});

 
test("inventory-based animal boosts are recognized as active",()=>{
 const vm=require("node:vm");
 const source=fs.readFileSync(path.join(__dirname,"../animal-simulator.js"),"utf8");
 const context={window:{},document:{addEventListener(){}},Date,console};
 vm.runInNewContext(source,context);
 const audit=context.window.AlarmSFLAnimalSimulator.auditBoosts({inventory:{Wrangler:1,"Barn Manager":1}});
 for(const name of ["Wrangler","Barn Manager"]){
  const boost=audit.find(item=>item.name===name);
  assert.equal(boost.active,true);
  assert.match(boost.status,/inventario/);
 }
});

 
test("animal produce projection stacks official flat and multiplicative boosts",()=>{
 const vm=require("node:vm");
 const source=fs.readFileSync(path.join(__dirname,"../animal-simulator.js"),"utf8");
 const context={window:{},document:{addEventListener(){}},Date,console};
 vm.runInNewContext(source,context);
 const farm={
  bumpkin:{equipped:{suit:"Chicken Suit"},skills:{"Abundant Harvest":1,"Fine Fibers":1,"Featherweight":1,"Double Bale":1}},
  inventory:{"Barn Manager":1},
  collectibles:{
   "Chicken Coop":[{coordinates:{x:1,y:1},readyAt:0}],
   "Rich Chicken":[{coordinates:{x:2,y:1},readyAt:0}],
   "Alien Chicken":[{coordinates:{x:3,y:1},readyAt:0}],
   Bale:[{coordinates:{x:4,y:1},readyAt:0}],
   Cattlegrim:[]
  }
 };
 const animal={multiplier:1.2,feedBuff:{name:"Salt Lick",harvestsRemaining:2}};
 const result=context.window.AlarmSFLAnimalSimulator.calculateAnimalProduce(farm,animal,"Chicken",4);
 const egg=result.find(item=>item.resource==="Egg");
 const feather=result.find(item=>item.resource==="Feather");
 assert.equal(egg.amount,4.12);
 assert.equal(egg.flat,1.6);
 assert.equal(feather.amount,2.91);
 assert.equal(feather.flat,1.65);
});

 
test("farm hand equipment is included in active wearable detection",()=>{
 const vm=require("node:vm");
 const source=fs.readFileSync(path.join(__dirname,"../animal-simulator.js"),"utf8");
 const context={window:{},document:{addEventListener(){}},Date,console};
 vm.runInNewContext(source,context);
 const audit=context.window.AlarmSFLAnimalSimulator.auditBoosts({
  farmHands:{bumpkins:{hand1:{equipped:{shirt:"Chicken Suit"}}}}
 });
 const boost=audit.find(item=>item.name==="Chicken Suit");
 assert.equal(boost.active,true);
 assert.match(boost.status,/equipado/);
});

 
test("pig truffle yield uses its multiplicative rank and flat bonuses",()=>{
 const vm=require("node:vm");
 const source=fs.readFileSync(path.join(__dirname,"../animal-simulator.js"),"utf8");
 const context={window:{},document:{addEventListener(){}},Date,console};
 vm.runInNewContext(source,context);
 const farm={bumpkin:{equipped:{},skills:{"Truffle Yield":2}},inventory:{"Barn Manager":1}};
 const result=context.window.AlarmSFLAnimalSimulator.calculateAnimalProduce(farm,{multiplier:1.1,feedBuff:{name:"Salt Lick",harvestsRemaining:1}},"Pig",4);
 assert.equal(result[0].multiplier,1.386);
 assert.equal(result[0].flat,0.1);
 assert.equal(result[0].amount,2.87);
});

 
test("Pig Onesie and Mud affect feed XP but Chonky skips beetles",()=>{
 const vm=require("node:vm");
 const source=fs.readFileSync(path.join(__dirname,"../animal-simulator.js"),"utf8");
 const context={window:{},document:{addEventListener(){}},Date,console};
 vm.runInNewContext(source,context);
 const farm={bumpkin:{equipped:{onesie:"Pig Onesie"},skills:{"Chonky Feed":2}},inventory:{}};
 const result=context.window.AlarmSFLAnimalSimulator.calculateAnimalBoostEffects(farm,{mud:{harvestsRemaining:1}},"Pig");
 assert.equal(result.feedXpMultiplier,2.5*1.05);
 assert.equal(result.mudXpMultiplier,1.25);
 assert.equal(result.feedMultiplier,1.75);
});
 
test("golden animal assets make the next feed free only for covered species",()=>{
 const vm=require("node:vm");
 const source=fs.readFileSync(path.join(__dirname,"../animal-simulator.js"),"utf8");
 const context={window:{},document:{addEventListener(){}},Date,console};
 vm.runInNewContext(source,context);
 const farm={bumpkin:{equipped:{},skills:{}},collectibles:{"Gold Egg":[{coordinates:{x:1,y:1},readyAt:0}]}};
 const chicken=context.window.AlarmSFLAnimalSimulator.calculateAnimalBoostEffects(farm,{},"Chicken");
 const pig=context.window.AlarmSFLAnimalSimulator.calculateAnimalBoostEffects(farm,{},"Pig");
 assert.equal(chicken.freeFeed,"Gold Egg");
 assert.equal(pig.freeFeed,null);
});

 
test("active animal shrines reduce feed only while their seven-day window is valid",()=>{
 const vm=require("node:vm");
 const source=fs.readFileSync(path.join(__dirname,"../animal-simulator.js"),"utf8");
 const context={window:{},document:{addEventListener(){}},Date,console};
 vm.runInNewContext(source,context);
 const now=1000000000;
 const farm={bumpkin:{equipped:{},skills:{}},collectibles:{"Bantam Shrine":[{coordinates:{x:1,y:1},createdAt:now-1000}]}};
 const audit=context.window.AlarmSFLAnimalSimulator.auditBoosts(farm,now);
 assert.equal(audit.find(item=>item.name==="Bantam Shrine").active,true);
 const effects=context.window.AlarmSFLAnimalSimulator.calculateAnimalBoostEffects(farm,{},"Chicken",now);
 assert.equal(effects.feedMultiplier,0.95);
 assert.ok(effects.sleepBoosts.some(item=>item.name==="Bantam Shrine"));
 const expired=context.window.AlarmSFLAnimalSimulator.auditBoosts({bumpkin:{skills:{}},collectibles:{"Bantam Shrine":[{coordinates:{x:1,y:1},createdAt:now-8*24*60*60*1000}]}},now);
 assert.equal(expired.find(item=>item.name==="Bantam Shrine").active,false);
});

 
test("animal feeding XP treats beetles as whole-item food and excludes normal-food XP boosts",()=>{
 const vm=require("node:vm");
 const source=fs.readFileSync(path.join(__dirname,"../animal-simulator.js"),"utf8");
 const context={window:{},document:{addEventListener(){}},Date,console};
 vm.runInNewContext(source,context);
 const calculate=context.window.AlarmSFLAnimalSimulator.calculateAnimalFeedXP;
 const farm={bumpkin:{equipped:{shirt:"Pig Onesie"},skills:{"Chonky Feed":2}},inventory:{}};
 const animal={mud:{harvestsRemaining:1}};
 const beetle=calculate(farm,animal,"Chicken",1,"Amber Beetle");
 const normal=calculate(farm,animal,"Chicken",1,"Kernel Blend");
 assert.equal(beetle.base,800);
 assert.equal(beetle.multiplier,3.125);
 assert.equal(beetle.amount,2500);
 assert.equal(beetle.isBeetle,true);
 assert.equal(beetle.boosts.map(boost=>boost.name).join(","),"Chonky Feed,Mud");
 assert.equal(normal.base,60);
 assert.equal(normal.multiplier,2.5*1.05*1.25);
 assert.equal(normal.amount,196.88);
 assert.equal(calculate(farm,{},"Chicken",1,"Unknown Food").amount,0);
});

test("official feed XP is level-specific for all four animal types",()=>{
 const vm=require("node:vm");
 const source=fs.readFileSync(path.join(__dirname,"../animal-simulator.js"),"utf8");
 const context={window:{},document:{addEventListener(){}},Date,console};
 vm.runInNewContext(source,context);
 const xp=context.window.AlarmSFLAnimalSimulator.getFeedXP;
 assert.equal(xp("Chicken",1,"Kernel Blend"),60);
 assert.equal(xp("Chicken",3,"Kernel Blend"),10);
 assert.equal(xp("Cow",3,"Hay"),60);
 assert.equal(xp("Pig",6,"Rich Slop"),60);
 assert.equal(xp("Pig",6,"Basic Slop"),10);
});

 
test("permanent sleep projection applies fixed hours before percentage reductions",()=>{
 const vm=require("node:vm");
 const source=fs.readFileSync(path.join(__dirname,"../animal-simulator.js"),"utf8");
 const context={window:{},document:{addEventListener(){}},Date,console};
 vm.runInNewContext(source,context);
 const farm={bumpkin:{equipped:{},skills:{"Restless Animals":1}},inventory:{},collectibles:{
  "El Pollo Veloz":[{coordinates:{x:1,y:1},readyAt:0}],
  "Speed Chicken":[{coordinates:{x:2,y:1},readyAt:0}]
 }};
 const result=context.window.AlarmSFLAnimalSimulator.calculateAnimalBoostEffects(farm,{},"Chicken");
 assert.ok(Math.abs(result.sleepDurationMs/3600000-17.82)<1e-9);
});


test("pig bristle trade-in curve matches level milestones and eligibility", () => {
  assert.deepEqual(data.bristleLevels, [0,0,0,1,1,2,3,3,4,5,6,6,7,8,9,12]);
  assert.equal(data.bristleLevels[2], 0);
  assert.equal(data.bristleLevels[3], 1);
  assert.equal(data.bristleLevels[6], 3);
  assert.equal(data.bristleLevels[10], 6);
  assert.equal(data.bristleLevels[15], 12);
});


test("pig bristle payout applies generic boosts, Bristle Payout, then sickness", () => {
  const source = fs.readFileSync(path.join(__dirname, "../animal-simulator.js"), "utf8");
  const window = {};
  vm.runInNewContext(source, { window, document: { addEventListener() {} }, Date, Math, Number, String, Object, Array, Set, Map, JSON });
  const calculate = window.AlarmSFLAnimalSimulator.calculatePigBristlePayout;
  const farm = {
    bumpkin: { skills: { "Bristle Payout": 3 } },
    inventory: { "Barn Manager": 1 },
    buds: {
      "1": { type: "Retreat", stem: "Acorn Hat", aura: "Green", coordinates: { x: 1, y: 1 } },
      "2": { type: "Retreat", stem: "Acorn Hat", aura: "Basic", coordinates: { x: 2, y: 2 } }
    }
  };
  assert.equal(calculate(farm, {}, 2, false).eligible, false);
  const healthy = calculate(farm, {}, 15, false);
  const sick = calculate(farm, {}, 15, true);
  assert.equal(healthy.base, 12);
  assert.ok(Math.abs(healthy.beforeSickness - 15.94) < 1e-9);
  assert.ok(Math.abs(healthy.amount - 15.94) < 1e-9);
  assert.ok(Math.abs(sick.amount - 11.96) < 1e-9);
  const pigProduce = window.AlarmSFLAnimalSimulator.calculateAnimalProduce(farm, {}, "Pig", 15);
  assert.ok(Math.abs(pigProduce[0].amount - 4.34) < 1e-9);
  assert.equal(pigProduce[0].boosts.filter(boost => boost.name.startsWith("Bud #")).length, 1);
});


test("animal care, sickness, healing and bounty boosts expose verified numeric effects",()=>{
 const vm=require("node:vm");
 const source=fs.readFileSync(path.join(__dirname,"../animal-simulator.js"),"utf8");
 const context={window:{},document:{addEventListener(){}},Date,console};
 vm.runInNewContext(source,context);
 const farm={
  bumpkin:{equipped:{hat:"Oracle Syringe"},skills:{"Heartwarming Instruments":2,"Bountiful Bounties":3,"Healthy Livestock":1}},
  collectibles:{
   "Baby Cow":[{coordinates:{x:1,y:1},readyAt:0}]
  }
 };
 const cow=context.window.AlarmSFLAnimalSimulator.calculateAnimalBoostEffects(farm,{},"Cow");
 assert.equal(cow.careXpMultiplier,1.6);
 assert.equal(cow.careXpFlat,10);
 assert.equal(cow.bountyCoinMultiplier,2);
 assert.equal(cow.sicknessChanceMultiplier,0.5);
 assert.equal(cow.healingCostMultiplier,0);
 assert.ok(cow.careBoosts.some(item=>item.name==="Baby Cow"));
 assert.ok(cow.careBoosts.some(item=>item.name==="Oracle Syringe"));
});

test("Spa Sheep adds five affection XP and Medic Apron halves healing cost",()=>{
 const vm=require("node:vm");
 const source=fs.readFileSync(path.join(__dirname,"../animal-simulator.js"),"utf8");
 const context={window:{},document:{addEventListener(){}},Date,console};
 vm.runInNewContext(source,context);
 const farm={bumpkin:{equipped:{shirt:"Medic Apron"},skills:{"Heartwarming Instruments":1}},collectibles:{"Spa Sheep":[{coordinates:{x:1,y:1},readyAt:0}]}};
 const sheep=context.window.AlarmSFLAnimalSimulator.calculateAnimalBoostEffects(farm,{},"Sheep");
 assert.equal(sheep.careXpMultiplier,1.5);
 assert.equal(sheep.careXpFlat,5);
 assert.equal(sheep.healingCostMultiplier,0.5);
});


test("affection XP table applies live Heartwarming Instruments and per-animal flat XP boosts",()=>{
 const vm=require("node:vm");
 const source=fs.readFileSync(path.join(__dirname,"../animal-simulator.js"),"utf8");
 const context={window:{},document:{addEventListener(){}},Date,console};
 vm.runInNewContext(source,context);
 const farm={
  bumpkin:{equipped:{},skills:{"Heartwarming Instruments":2}},
  collectibles:{
   "Baby Cow":[{coordinates:{x:1,y:1},readyAt:0}],
   "Spa Sheep":[{coordinates:{x:2,y:1},readyAt:0}]
  }
 };
 const api=context.window.AlarmSFLAnimalSimulator;
 const html=api.render("",farm);
 assert.match(html,/XP gallina/);
 assert.match(html,/XP vaca/);
 assert.match(html,/XP oveja/);
 assert.deepEqual(JSON.parse(JSON.stringify(api.calculateAnimalAffectionXP(farm,"Chicken",25,50))),{perCare:40,perNight:80,multiplier:1.6,flat:0,boosts:[{name:"Heartwarming Instruments",value:1.6,label:"XP de herramientas de cariño ×1.6"}]});
 assert.equal(api.calculateAnimalAffectionXP(farm,"Cow",25,50).perCare,50);
 assert.equal(api.calculateAnimalAffectionXP(farm,"Cow",25,50).perNight,100);
 assert.equal(api.calculateAnimalAffectionXP(farm,"Sheep",25,50).perCare,45);
 assert.equal(api.calculateAnimalAffectionXP(farm,"Sheep",25,50).perNight,90);
});

test("animal food tab exposes a live feed XP calculator for all species and beetles",()=>{
 const vm=require("node:vm");
 const source=fs.readFileSync(path.join(__dirname,"../animal-simulator.js"),"utf8");
 const context={window:{},document:{addEventListener(){}},Date,console};
 vm.runInNewContext(source,context);
 const html=context.window.AlarmSFLAnimalSimulator.render("",null);
 assert.match(html,/data-feed-xp-animal/);
 assert.match(html,/data-feed-xp-level/);
 assert.match(html,/data-feed-xp-food/);
 assert.match(html,/Amber Beetle/);
 assert.match(html,/XP por comida/);
});
