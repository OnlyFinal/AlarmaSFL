"use strict";
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const vm = require("node:vm");
const source = fs.readFileSync(require("node:path").join(__dirname,"../fishing.js"),"utf8");
const window = {};
vm.runInNewContext(source,{window,Math,Number,String,Object,Array,JSON});
test("fishing parity catalogue exposes all eight source sections",()=>{
 const p=window.ALARMASFL_FISHING.parity;
 assert.deepEqual(Object.keys(p.counts).sort(),["boosts","codex","crustaceans","fish","fishMarket","fishXP","guaranteed","maps"].sort());
 assert.equal(p.codex.length,8);
 assert.equal(p.guaranteed.length,8);
 assert.equal(p.fishMarket.length,4);
 assert.equal(p.crustaceans.length,16);
 assert.equal(p.maps.length,18);
 assert.equal(p.dailyRolls.length,10);
 assert.equal(p.xpFish.length,38);
 assert.equal(window.ALARMASFL_FISHING.fish.length+p.pastFish.length+window.ALARMASFL_FISHING.marineMarvels.length,63);
});
test("fishing expected-cost model calculates total and per-catch economics",()=>{
 const r=window.ALARMASFL_FISHING_MATH.expectedCost({baitCost:2,chumCost:3,attempts:10,probabilityPercent:20,fishPrice:40});
 assert.equal(r.costPerAttempt,5);
 assert.equal(r.totalCost,50);
 assert.equal(r.expectedCatches,2);
 assert.equal(r.costPerExpectedCatch,25);
 assert.equal(r.expectedGross,80);
 assert.equal(r.expectedNet,30);
});
test("fishing expected-cost model rejects impossible or incomplete inputs",()=>{
 assert.equal(window.ALARMASFL_FISHING_MATH.expectedCost({baitCost:null,chumCost:0,attempts:10,probabilityPercent:20}),null);
 assert.equal(window.ALARMASFL_FISHING_MATH.expectedCost({baitCost:1,chumCost:0,attempts:10,probabilityPercent:0}),null);
 assert.equal(window.ALARMASFL_FISHING_MATH.expectedCost({baitCost:1,chumCost:0,attempts:10,probabilityPercent:120}),null);
});
