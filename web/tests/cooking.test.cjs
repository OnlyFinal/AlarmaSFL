"use strict";
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const vm = require("node:vm");
const source = fs.readFileSync(require("node:path").join(__dirname,"../cooking.js"),"utf8");
const window = {};
vm.runInNewContext(source,{window,Math,Number,String,Object,Array,JSON});
test("cooking boost model applies station restrictions and expected servings",()=>{
 window.AlarmSFLCooking.setBoosts({oil:true,luna:true,fastFeasts:3,swiftSizzle:3,doubleNom:2});
 const r=window.AlarmSFLCooking.effects({name:"Mashed Potato",building:"Fire Pit",experience:3,cookingSeconds:30,ingredients:{Potato:8}});
 assert.ok(Math.abs(r.time-.2)<1e-9);
 assert.equal(r.extra,2);
 assert.equal(r.ingredient,3);
});
test("Fire Pit oil cost is calculated from base cooking time, separately from ingredient multipliers",()=>{
 window.AlarmSFLCooking.setBoosts({oil:true,doubleNom:3});
 const cost=window.AlarmSFLCooking.costFor({name:"Soup",building:"Fire Pit",cookingSeconds:86400,ingredients:{Potato:2}},n=>n==="Potato"?2:n==="Oil"?5:null,n=>n==="Potato"?3:n==="Oil"?6:null,()=>0);
 assert.equal(cost.oilRequired,1);
 assert.equal(cost.oilBuyCost,5);
 assert.equal(cost.oilOppCost,6);
});
test("Swift Sizzle does not apply without cooking oil",()=>{
 window.AlarmSFLCooking.setBoosts({swiftSizzle:3});
 const r=window.AlarmSFLCooking.effects({name:"Mashed Potato",building:"Fire Pit",experience:3,cookingSeconds:30,ingredients:{}});
 assert.equal(r.time,1);
});
test("Deli XP boosts and cheese flat XP are scoped to their recipes",()=>{
 window.AlarmSFLCooking.setBoosts({truffle:true,swiss:true,luminous:true,shrimpy:true,portBud:true});
 const deli=window.AlarmSFLCooking.effects({name:"Cheese",building:"Deli",experience:100,cookingSeconds:10,ingredients:{}});
 assert.equal(deli.xp,1.6);
 assert.equal(deli.flatXP,500);
 const fish=window.AlarmSFLCooking.effects({name:"Fish Soup",building:"Kitchen",experience:100,cookingSeconds:10,ingredients:{Salmon:1}});
 assert.equal(fish.xp,1.5*1.2*1.1);
});

test("faction pet cooking XP rank and Swiss Whiskers flat XP stack correctly",()=>{
 window.AlarmSFLCooking.setBoosts({factionPet:4,swiss:true});
 const plain=window.AlarmSFLCooking.effects({name:"Cheese",building:"Deli",experience:100,cookingSeconds:60,ingredients:{}});
 assert.equal(plain.xp,1.5);
 assert.equal(plain.flatXP,500);
 const fish=window.AlarmSFLCooking.effects({name:"Fish Soup",building:"Kitchen",experience:100,cookingSeconds:60,ingredients:{Salmon:1}});
 assert.equal(fish.xp,1.5);
});

test("Swiss Whiskers adds a flat 500 XP even when base recipe XP is zero",()=>{
 window.AlarmSFLCooking.setBoosts({swiss:true});
 const result=window.AlarmSFLCooking.effects({name:"Cheese",building:"Deli",experience:0,cookingSeconds:60,ingredients:{}});
 assert.equal(result.xp,1);
 assert.equal(result.flatXP,500);
 assert.ok(Number.isFinite(result.xp));
});
