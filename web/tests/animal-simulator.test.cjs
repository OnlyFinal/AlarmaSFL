"use strict";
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
