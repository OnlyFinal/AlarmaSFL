/* AlarmaSFL calculation core — pure functions, unit-tested in Node. */
(function (root, factory) {
  const api = factory();
  if (typeof module !== "undefined" && module.exports) module.exports = api;
  if (root) root.AlarmSFLCore = api;
})(typeof globalThis !== "undefined" ? globalThis : this, function () {
  "use strict";
  const DAY_SECONDS = 86400;

  function skillPlanSummary(catalog, ranks, totalPoints, availableShards) {
    const skills = Array.isArray(catalog?.skills) ? catalog.skills : [];
    const selected = ranks && typeof ranks === "object" ? ranks : {};
    const pointsBudget = number(totalPoints);
    const shardBudget = number(availableShards);
    const upgradePointsByTier = catalog?.upgradePointsByTier || { 1: 1, 2: 3, 3: 6 };
    const upgradeShardsByTier = catalog?.upgradeShardsByTier || { 1: 1, 2: 2, 3: 3 };
    const treeSpent = {};
    const normalized = [];
    let usedPoints = 0;
    let usedShards = 0;
    const errors = [];
    for (const skill of skills) {
      const rank = Math.max(0, Math.min(Number(skill.maxLevel || 1), Math.floor(number(selected[skill.name]) ?? 0)));
      if (!rank) continue;
      const tier = Number(skill.tier);
      const basePoints = Number(skill.points || 0);
      const upgradePoints = Number(upgradePointsByTier[tier] || 0);
      const upgradeShards = Number(upgradeShardsByTier[tier] || 0);
      const points = basePoints + Math.max(0, rank - 1) * upgradePoints;
      const shards = Math.max(0, rank - 1) * upgradeShards;
      usedPoints += points;
      usedShards += shards;
      if (tier !== 3) treeSpent[skill.tree] = (treeSpent[skill.tree] || 0) + basePoints;
      normalized.push({ name: skill.name, tree: skill.tree, island: skill.island, tier, rank, maxLevel: Number(skill.maxLevel || 1), points, shards, basePoints, upgradePoints, upgradeShards });
    }
    const tierThresholds = catalog?.treeTierThresholds || {};
    const unlockedTiers = {};
    for (const tree of catalog?.categories || []) {
      const thresholds = tierThresholds[tree] || { 1: 0, 2: 3, 3: 7 };
      const spent = treeSpent[tree] || 0;
      unlockedTiers[tree] = spent >= Number(thresholds[3] ?? 7) ? 3 : spent >= Number(thresholds[2] ?? 3) ? 2 : 1;
    }
    for (const chosen of normalized) {
      if (unlockedTiers[chosen.tree] < chosen.tier) {
        errors.push(chosen.name + ": requiere Tier " + chosen.tier + " en " + chosen.tree);
      }
      if (chosen.rank > 1) {
        const neededTier = Math.min(3, chosen.tier + chosen.rank - 1);
        if (unlockedTiers[chosen.tree] < neededTier) errors.push(chosen.name + ": rango " + chosen.rank + " requiere Tier " + neededTier);
      }
    }
    if (pointsBudget !== null && usedPoints > pointsBudget) errors.push("Puntos insuficientes: " + usedPoints + "/" + pointsBudget);
    if (shardBudget !== null && usedShards > shardBudget) errors.push("Ascension Shards insuficientes: " + usedShards + "/" + shardBudget);
    return {
      selected: normalized,
      usedPoints,
      availablePoints: pointsBudget === null ? null : pointsBudget - usedPoints,
      totalPoints: pointsBudget,
      usedShards,
      availableShards: shardBudget === null ? null : shardBudget - usedShards,
      unlockedTiers,
      treeSpent,
      valid: errors.length === 0,
      errors
    };
  }
  function bumpkinBandXP(data, ascension) {
    const cfg = data?.ascension;
    if (!cfg) return null;
    const a = Math.max(1, Math.floor(number(ascension) ?? 1));
    const raw = cfg.baseBandXP * Math.pow(cfg.growth, a - 1);
    return Math.floor(raw / cfg.rounding + 0.5) * cfg.rounding;
  }

  function bumpkinAscensionBaseline(data, ascension) {
    const levels = data?.levels || {};
    const preCap = Number(data?.preAscensionMaxLevel || 150);
    let xp = Number(levels[preCap]);
    const a = Math.max(1, Math.floor(number(ascension) ?? 1));
    for (let band = 1; band < a; band++) xp += bumpkinBandXP(data, band);
    return xp;
  }

  function bumpkinLevelXP(data, ascension, level) {
    const cfg = data?.ascension;
    if (!cfg) return null;
    const band = bumpkinBandXP(data, ascension);
    const n = Math.min(Number(cfg.levelUpsPerBand || Number(cfg.levelsPerAscension || 50) - 1), Math.max(1, Math.floor(number(level) ?? 1)));
    return band * (1 + cfg.weightPerLevel * n) / cfg.totalWeight;
  }

  function bumpkinXPAt(data, ascension, level) {
    const a = Math.max(0, Math.floor(number(ascension) ?? 0));
    const n = Math.max(0, Math.floor(number(level) ?? 1));
    if (a === 0) return number(data?.levels?.[Math.min(150, Math.max(1, n))]);
    let xp = bumpkinAscensionBaseline(data, a);
    if (n >= Number(data.ascension.levelsPerAscension || 50)) return xp + bumpkinBandXP(data, a);
    for (let step = 1; step < n; step++) xp += bumpkinLevelXP(data, a, step);
    return xp;
  }

  function bumpkinProgress(data, input = {}) {
    if (!data?.levels || !data?.ascension) throw new TypeError("Bumpkin progression data is required.");
    const experience = Math.max(0, number(input.experience) ?? 0);
    const ascension = Math.max(0, Math.floor(number(input.ascension) ?? 0));
    const targetAscension = Math.max(0, Math.floor(number(input.targetAscension) ?? ascension));
    const targetLevel = Math.max(1, Math.floor(number(input.targetLevel) ?? 1));
    const preCap = Number(data.preAscensionMaxLevel || 150);
    const bandLevels = Number(data.ascension.levelsPerAscension || 50);
    const bandLevelUps = Number(data.ascension.levelUpsPerBand || bandLevels - 1);
    let level = 1, currentStart = 0, xpToNext = 0, readyToAscend = false;
    if (ascension === 0) {
      const levels = data.levels;
      for (let n = 1; n <= preCap; n++) {
        const threshold = Number(levels[n]);
        if (experience >= threshold) { level = n; currentStart = threshold; }
        else break;
      }
      readyToAscend = experience >= Number(levels[preCap]);
      xpToNext = readyToAscend ? Number(levels[preCap]) - Number(levels[preCap - 1]) : Number(levels[level + 1]) - currentStart;
    } else {
      const baseline = bumpkinAscensionBaseline(data, ascension);
      const bandXP = bumpkinBandXP(data, ascension);
      if (experience < baseline) {
        level = 0; currentStart = experience; xpToNext = baseline - experience;
      } else if (experience >= baseline + bandXP) {
        level = bandLevels; currentStart = baseline + bandXP - bumpkinLevelXP(data, ascension, bandLevelUps);
        xpToNext = bumpkinLevelXP(data, ascension, bandLevelUps); readyToAscend = true;
      } else {
        level = 1; currentStart = baseline;
        for (let n = 1; n < bandLevelUps; n++) {
          const nextStart = currentStart + bumpkinLevelXP(data, ascension, n);
          if (experience >= nextStart) { level = n + 1; currentStart = nextStart; }
          else break;
        }
        xpToNext = bumpkinLevelXP(data, ascension, level);
      }
    }
    const totalLevel = ascension >= 1 ? preCap + (ascension - 1) * 50 + level : level;
    const targetXP = bumpkinXPAt(data, targetAscension, targetLevel);
    const remainingXP = targetXP === null ? null : Math.max(0, targetXP - experience);
    const dailyXP = number(input.dailyXP);
    return {
      experience, ascension, level, totalLevel, currentStart,
      currentExperienceProgress: Math.max(0, experience - currentStart),
      experienceToNextLevel: xpToNext, readyToAscend,
      nextLevelXP: Math.max(0, xpToNext - (experience - currentStart)),
      targetAscension, targetLevel, targetXP, remainingXP,
      daysToTarget: dailyXP !== null && dailyXP > 0 && remainingXP !== null ? remainingXP / dailyXP : null
    };
  }

  function petXPForLevel(level) {
    const n = Math.max(1, Math.floor(number(level) ?? 1));
    return 50 * (n - 1) * n;
  }

  function petLevelFromXP(totalXP) {
    const xp = Math.max(0, number(totalXP) ?? 0);
    return Math.floor((1 + Math.sqrt(1 + 0.08 * xp)) / 2);
  }

  function petDailyRequests(petType, level, isNFT = false) {
    const nft = Boolean(isNFT);
    const n = Math.max(1, Math.floor(number(level) ?? 1));
    if (!nft) return { easy: 1, medium: 1, hard: n >= 10 ? 1 : 0 };
    if (n < 30) return { easy: 1, medium: 1, hard: 1 };
    if (n < 200) return { easy: 1, medium: 2, hard: 1 };
    return { easy: 1, medium: 2, hard: 2 };
  }

  function petSearchYield(petType, level, resource, isNFT = false) {
    const nft = Boolean(isNFT);
    const n = Math.max(1, Math.floor(number(level) ?? 1));
    if (resource === "Fossil Shell") return 1;
    let amount = 1;
    if (n >= 15) amount += 0.1;
    if (n >= 18 && resource === "Acorn") amount += 1;
    if (n >= 50) amount += 0.05;
    if (n >= 60 && nft && resource !== "Acorn" && resource !== "Moonfur") amount += 1;
    if (n >= 100) amount += 0.1;
    if (n >= 150 && nft && resource === "Moonfur") amount += 0.25;
    return amount;
  }

  function petPlan(catalog, input = {}) {
    if (!catalog || !catalog.foodXP || !catalog.recipes) throw new TypeError("Pet catalogue is required.");
    const petType = String(input.petType || "Dog");
    const level = Math.max(1, Math.floor(number(input.level) ?? 1));
    const currentXP = Math.max(0, number(input.currentXP) ?? 0);
    const targetLevel = Math.max(level, Math.floor(number(input.targetLevel) ?? level));
    const nft = input.isNFT === undefined ? Boolean(catalog.petTypes?.[petType]?.nftOnly) : Boolean(input.isNFT);
    const counts = petDailyRequests(petType, level, nft);
    const selected = input.selectedFoods && typeof input.selectedFoods === "object" ? input.selectedFoods : {};
    const prices = input.prices && typeof input.prices === "object" ? input.prices : {};
    const boosts = input.boosts && typeof input.boosts === "object" ? input.boosts : {};
    const baseExperienceMultiplier = 1 + (level >= 27 ? 0.1 : 0) + (nft && level >= 40 ? 0.15 : 0) + (nft && level >= 85 ? 0.25 : 0);
    const energyLevelBonus = (level >= 5 ? 5 : 0) + (level >= 35 ? 5 : 0) + (level >= 75 ? 5 : 0);
    const energyExternalBonus = (boosts.walrusOnesie ? 5 : 0) + (boosts.vipPawPrints ? 5 : 0);
    const auraMultiplier = nft ? ({ none: 1, common: 1.5, rare: 2, mythic: 3 }[boosts.aura || "none"] || 1) : 1;
    const bibBonus = nft ? ({ baby: 0, collar: 5, gold: 10 }[boosts.bib || "baby"] || 0) : 0;
    const tierRows = {};
    const allFoodRows = [];
    let dailyXP = 0;
    let dailyEnergy = 0;
    let dailyCost = 0;
    let costKnown = true;
    let unpricedFoodCount = 0;
    let usedRequests = 0;
    for (const tier of ["easy", "medium", "hard"]) {
      const foods = Object.entries(catalog.foodXP[tier] || {}).map(([name, baseXP]) => {
        const recipe = catalog.recipes[name];
        const ingredientRows = Object.entries(recipe?.ingredients || {});
        const missing = ingredientRows.filter(([ingredient]) => number(prices[ingredient]) === null);
        const cost = ingredientRows.length && !missing.length
          ? ingredientRows.reduce((sum, [ingredient, quantity]) => sum + Number(quantity) * Number(prices[ingredient]), 0)
          : null;
        const checked = selected[name] !== false;
        const base = Number(baseXP);
        let xp = base * baseExperienceMultiplier + (boosts.houndShrine ? 100 : 0) + (boosts.petBowls ? 10 : 0) + (boosts.beastShoes && tier === "medium" ? 100 : 0) + (boosts.beastShoes && tier === "hard" ? 250 : 0) + bibBonus;
        const energy = (base + energyLevelBonus) * auraMultiplier + energyExternalBonus;
        return { name, tier, baseXP: base, xp, energy, cost, costPerEnergy: cost !== null && energy > 0 ? cost / energy : null, checked, building: recipe?.building || null, ingredients: recipe?.ingredients || {}, missingIngredients: missing.map(([x]) => x) };
      });
      const chosen = foods.filter(row => row.checked);
      const priced = chosen.filter(row => row.cost !== null);
      const missing = chosen.filter(row => row.cost === null);
      const requests = counts[tier];
      const averageXP = chosen.length ? chosen.reduce((sum, row) => sum + row.xp, 0) / chosen.length : 0;
      const averageEnergy = chosen.length ? chosen.reduce((sum, row) => sum + row.energy, 0) / chosen.length : 0;
      const averageCost = priced.length ? priced.reduce((sum, row) => sum + row.cost, 0) / priced.length : null;
      const fullCost = chosen.length === priced.length;
      const tierXP = averageXP * requests;
      const tierEnergy = averageEnergy * requests;
      const tierCost = averageCost === null ? null : averageCost * requests;
      dailyXP += tierXP;
      dailyEnergy += tierEnergy;
      if (requests && chosen.length) usedRequests += requests;
      if (requests && (missing.length || averageCost === null)) { costKnown = false; unpricedFoodCount += missing.length; }
      if (requests && tierCost !== null) dailyCost += tierCost;
      tierRows[tier] = { requestCount: requests, selectedCount: chosen.length, pricedCount: priced.length, unpricedCount: missing.length, averageXP, averageEnergy, averageCost, fullCost, dailyXP: tierXP, dailyEnergy: tierEnergy, dailyCost: tierCost, foods };
      allFoodRows.push(...foods);
    }
    const freeFeeding = Boolean(boosts.pawAura);
    if (freeFeeding) dailyCost = 0;
    const costPerEnergy = dailyEnergy > 0 && costKnown ? dailyCost / dailyEnergy : null;
    const targetXP = petXPForLevel(targetLevel);
    const xpRemaining = Math.max(0, targetXP - currentXP);
    const daysToTarget = dailyXP > 0 ? xpRemaining / dailyXP : null;
    const fetches = (catalog.petTypes?.[petType]?.fetches || []).filter(([, levelRequired]) => level >= levelRequired).map(([resource, levelRequired, energy]) => {
      const amount = petSearchYield(petType, level, resource, nft);
      const marketPrice = number(prices[resource]);
      const costPerSearch = costPerEnergy === null ? null : costPerEnergy * energy;
      const marketValue = !["Acorn", "Fossil Shell"].includes(resource) && marketPrice !== null ? marketPrice * amount : null;
      return { resource, levelRequired, energy, amount, marketPrice, costPerSearch, marketValue, profit: marketValue !== null && costPerSearch !== null ? marketValue - costPerSearch : null, profitPer1000Energy: marketValue !== null && costPerEnergy !== null ? marketValue * 1000 / energy - costPerEnergy * 1000 : null };
    });
    return {
      petType, nft, level, currentXP, targetLevel, targetXP, xpRemaining, daysToTarget,
      requests: counts, dailyXP, dailyEnergy, dailyCost: costKnown ? dailyCost : null,
      partialDailyCost: freeFeeding ? 0 : dailyCost, costKnown: freeFeeding || costKnown,
      costPerEnergy, freeFeeding, tiers: tierRows, foodRows: allFoodRows,
      fetches, unpricedFoodCount, usedRequests,
      boostsApplied: { baseExperienceMultiplier, energyLevelBonus, auraMultiplier, bibBonus }
    };
  }

  function normalizeMarketplaceProfile(input, farmId) {
    const profile = input?.profile || input?.data || input;
    if (!profile || typeof profile !== "object" || Array.isArray(profile)) {
      throw new TypeError("Marketplace profile must be an object.");
    }
    const id = String(profile.id ?? farmId ?? "");
    const trades = Array.isArray(profile.trades) ? profile.trades : [];
    const normalizedTrades = trades.filter((sale) => sale && typeof sale === "object").map((sale) => {
      const source = String(sale.source || "");
      const seller = source === "listing" ? sale.initiatedBy : sale.fulfilledBy;
      const buyer = source === "listing" ? sale.fulfilledBy : sale.initiatedBy;
      const sellerId = String(seller?.id ?? "");
      const buyerId = String(buyer?.id ?? "");
      const type = sellerId === id ? "sell" : buyerId === id ? "buy" : "other";
      const quantity = number(sale.quantity);
      const total = number(sale.sfl);
      const fulfilledAt = number(sale.fulfilledAt);
      const dateMs = fulfilledAt === null ? null : fulfilledAt < 1e12 ? fulfilledAt * 1000 : fulfilledAt;
      const date = dateMs === null || !Number.isFinite(dateMs) ? "" : new Date(dateMs).toISOString().slice(0, 10);
      return {
        id: String(sale.id ?? [fulfilledAt, sale.itemId, sellerId, buyerId].join(":")),
        farmId: id,
        type,
        total,
        quantity,
        unitPrice: quantity && total !== null ? total / quantity : null,
        date,
        at: fulfilledAt,
        item: String(sale.collection || "item") + " #" + String(sale.itemId ?? "?"),
        itemId: sale.itemId,
        collection: sale.collection,
        source,
        counterparty: type === "sell" ? (buyer?.username || buyerId) : type === "buy" ? (seller?.username || sellerId) : "—",
        seller: seller?.username || sellerId,
        buyer: buyer?.username || buyerId,
        raw: sale
      };
    });
    return {
      ...profile,
      farmId: id,
      trades: normalizedTrades,
      friends: Array.isArray(profile.friends) ? profile.friends : [],
      listings: Array.isArray(profile.listings) ? profile.listings : [],
      offers: Array.isArray(profile.offers) ? profile.offers : [],
      totalTrades: number(profile.totalTrades),
      profit: number(profile.profit),
      weeklyFlowerSpent: number(profile.weeklyFlowerSpent),
      weeklyFlowerEarned: number(profile.weeklyFlowerEarned)
    };
  }

  function number(value) {
    if (value === null || value === undefined || String(value).trim() === "") return null;
    const parsed = Number(String(value).trim().replace(",", "."));
    return Number.isFinite(parsed) ? parsed : null;
  }
  function clampRate(value) {
    const rate = number(value);
    return rate !== null && rate >= 0 && rate < 1 ? rate : null;
  }
  function cyclesPerDay(seconds, duration = DAY_SECONDS) {
    const s = number(seconds), d = number(duration);
    if (s === null || d === null || s <= 0 || d < 0) return null;
    return Math.floor(d / s);
  }
  /* Continuous crop model. The parcel is replanted immediately after harvest.
     seedCostPerCycle is the FLOWER cost to replant a full cycle, not per unit.
     Unknown inputs stay null; no zero-price fallback is applied. */
  function crop24h(input) {
    const seconds = number(input.growthSeconds);
    const horizon = number(input.horizonSeconds) ?? DAY_SECONDS;
    const cycles = cyclesPerDay(seconds, horizon);
    const units = number(input.unitsPerHarvest), seed = number(input.seedCostPerCycle);
    const price = number(input.pricePerUnit), fee = input.feeRate === null || input.feeRate === undefined ? null : clampRate(input.feeRate);
    const produced = cycles !== null && units !== null ? cycles * units : null;
    const gross = produced !== null && price !== null ? produced * price : null;
    const saleNet = gross !== null && fee !== null ? gross * (1 - fee) : null;
    const seedTotal = cycles !== null && seed !== null ? cycles * seed : null;
    const profit = saleNet !== null && seedTotal !== null ? saleNet - seedTotal : null;
    return {horizonSeconds:horizon,cycles,unitsPerHarvest:units,produced,gross,saleNet,seedTotal,profit,
      profitPerHour:profit===null?null:profit/24,
      remainingSeconds:seconds!==null&&cycles!==null?horizon-cycles*seconds:null,
      status:profit===null?"incomplete":"complete"};
  }
  /* Store tool stock is not mined-material stock. Net profit requires actual
     tool uses/durability; a recipe for a tool is never deducted per material unit. */
  function resourceNode(input) {
    const cycles=number(input.cyclesPerDay),nodes=number(input.nodes),yieldPerNode=number(input.yieldPerNode);
    const price=number(input.pricePerUnit),fee=input.feeRate===null||input.feeRate===undefined?null:clampRate(input.feeRate);
    const produced=cycles!==null&&nodes!==null&&yieldPerNode!==null?cycles*nodes*yieldPerNode:null;
    const gross=produced!==null&&price!==null?produced*price:null;
    const saleNet=gross!==null&&fee!==null?gross*(1-fee):null;
    const usesPerNode=number(input.toolUsesPerNode),recipeCostPerUse=number(input.recipeCostPerUse);
    const toolCostFlowerPerUse=number(input.toolCostFlowerPerUse),coinsPerUse=number(input.coinsPerUse);
    const totalUses=cycles!==null&&nodes!==null&&usesPerNode!==null?cycles*nodes*usesPerNode:null;
    const recipeTotal=totalUses!==null&&recipeCostPerUse!==null?totalUses*recipeCostPerUse:null;
    const toolTotal=totalUses!==null&&toolCostFlowerPerUse!==null?totalUses*toolCostFlowerPerUse:null;
    const coinTotal=totalUses!==null&&coinsPerUse!==null?totalUses*coinsPerUse:null;
    const totalCost=recipeTotal!==null&&toolTotal!==null?recipeTotal+toolTotal:null;
    const profit=saleNet!==null&&totalCost!==null?saleNet-totalCost:null;
    const stock=number(input.storeToolStock),restock=number(input.storeRestockDaily),stockUses=stock!==null&&usesPerNode!==null?stock*usesPerNode:null;
    return {cycles,produced,gross,saleNet,totalUses,recipeTotal,toolCostTotal:toolTotal,coinCostTotal:coinTotal,totalCost,profit,
      storeToolStock:stock,storeRestockDaily:restock,
      storeToolsAfterRestock:stock!==null&&restock!==null?stock+restock:null,
      possibleUsesFromStore:stockUses,status:profit===null?"incomplete":"complete"};
  }
  function animalStageCost(totalStageCost,levelsInStage,levelIndex) {
    const total=number(totalStageCost),count=number(levelsInStage),index=number(levelIndex);
    if(total===null||count===null||index===null||count<=0||index<1||index>count)return null;
    return total/count;
  }
  function animalLevelReport(levels,stageCosts) {
    if(!Array.isArray(levels)||levels.length===0)return [];
    let totalXp=0,cumulativeCost=0;
    return levels.map((level,index)=>{
      const xp=number(level.xp),stage=stageCosts.find(s=>index+1>=s.from&&index+1<=s.to);
      const levelCost=stage?animalStageCost(stage.cost,stage.to-stage.from+1,index+1-stage.from+1):null;
      if(xp!==null)totalXp+=xp;if(levelCost!==null)cumulativeCost+=levelCost;
      return {level:index+1,xp,cumulativeXp:totalXp,levelCost,cumulativeCost,produce:level.produce||[]};
    });
  }
  function buySell(input) {
    const investment=number(input.investment),buy=number(input.buyPrice),sell=number(input.sellPrice);
    const fee=clampRate(number(input.feePercent)/100);
    if(investment===null||investment<=0||buy===null||buy<=0||fee===null)
      return {status:"incomplete",reason:"Investment, purchase price and fee must be valid."};
    const units=investment/buy,breakEven=buy/(1-fee);
    const saleGross=sell!==null&&sell>0?units*sell:null;
    const saleNet=saleGross!==null?saleGross*(1-fee):null,profit=saleNet!==null?saleNet-investment:null;
    return {status:"complete",units,breakEvenPrice:breakEven,saleGross,saleNet,profit,roi:profit===null?null:profit/investment*100};
  }
  function upgradeROI(input = {}) {
    const baseDaily = number(input.baseDaily);
    const currentMultiplier = number(input.currentMultiplier);
    const nextMultiplier = number(input.nextMultiplier);
    const purchaseCost = number(input.purchaseCost);
    const resaleValue = number(input.resaleValue ?? 0);
    const days = number(input.days);
    const feeRate = input.feeRate === null || input.feeRate === undefined ? null : clampRate(input.feeRate);
    if ([baseDaily,currentMultiplier,nextMultiplier,purchaseCost,resaleValue,days,feeRate].some(value => value === null) ||
        baseDaily < 0 || currentMultiplier < 0 || nextMultiplier < 0 || purchaseCost < 0 ||
        resaleValue < 0 || days < 0 || resaleValue > purchaseCost) {
      return { status: "incomplete", reason: "Revisa producción, multiplicadores, coste, reventa, días y comisión." };
    }
    const currentGrossDaily = baseDaily * currentMultiplier;
    const nextGrossDaily = baseDaily * nextMultiplier;
    const grossDailyIncrement = nextGrossDaily - currentGrossDaily;
    const netDailyIncrement = grossDailyIncrement * (1 - feeRate);
    const netResaleValue = resaleValue * (1 - feeRate);
    const netInvestment = Math.max(0, purchaseCost - netResaleValue);
    const paybackDays = netDailyIncrement > 0 ? netInvestment / netDailyIncrement : null;
    const periodIncrement = netDailyIncrement * days;
    const periodNetProfit = periodIncrement - netInvestment;
    return {
      status: "complete", currentGrossDaily, nextGrossDaily, grossDailyIncrement, netDailyIncrement,
      netResaleValue, netInvestment, paybackDays, days, periodIncrement, periodNetProfit,
      roi: netInvestment > 0 ? periodNetProfit / netInvestment * 100 : null,
      feeRate
    };
  }
  function recipeProfit(input) {
    const units=number(input.units),price=number(input.price),fee=input.feeRate===null||input.feeRate===undefined?null:clampRate(input.feeRate),cost=number(input.cost);
    const gross=units!==null&&price!==null?units*price:null,net=gross!==null&&fee!==null?gross*(1-fee):null;
    return {gross,saleNet:net,cost,profit:net!==null&&cost!==null?net-cost:null};
  }
  const RESOURCE_TAX_BY_ISLAND = Object.freeze({
    basic: 1,
    spring: 0.55,
    desert: 0.25,
    volcano: 0.15,
    swamp: 0.15,
    spooky: 0.15,
    crystal: 0.15,
    galaxy: 0.15,
    marble: 0.15
  });

  function marketplaceTax({ resource = false, island = null, vip = false, tradingShrine = false, override = null } = {}) {
    const manual = number(override);
    if (manual !== null) {
      if (manual < 0 || manual >= 1) return null;
      return manual;
    }
    if (!resource) return 0.10;
    const base = RESOURCE_TAX_BY_ISLAND[String(island ?? "").toLowerCase()];
    if (base === undefined) return null;
    const vipAdjusted = vip ? base * 0.5 : base;
    return Math.max(0, vipAdjusted - (tradingShrine ? 0.025 : 0));
  }

  function productBasketValue(outputs, prices, feeRates = {}) {
    if (!outputs || typeof outputs !== "object" || Array.isArray(outputs) ||
        !prices || typeof prices !== "object" || Array.isArray(prices) ||
        !feeRates || typeof feeRates !== "object" || Array.isArray(feeRates)) {
      return { gross: null, saleNet: null, missing: [], missingTax: [], quantities: {} };
    }
    let gross = 0, saleNet = 0;
    const missing = [], missingTax = [], quantities = {};
    for (const [name, rawAmounts] of Object.entries(outputs)) {
      const amounts = Array.isArray(rawAmounts) ? rawAmounts : [rawAmounts];
      const quantity = amounts.reduce((sum, amount) => {
        const parsed = number(amount);
        return parsed === null || parsed < 0 ? sum : sum + parsed;
      }, 0);
      quantities[name] = quantity;
      const price = number(prices[name]);
      const fee = feeRates[name] === null || feeRates[name] === undefined
        ? null : clampRate(feeRates[name]);
      if (price === null || price <= 0) {
        missing.push(name);
        continue;
      }
      gross += quantity * price;
      if (fee === null) {
        missingTax.push(name);
        continue;
      }
      saleNet += quantity * price * (1 - fee);
    }
    return {
      gross: missing.length ? null : gross,
      saleNet: missing.length || missingTax.length ? null : saleNet,
      missing, missingTax, quantities
    };
  }
  function expectedValue(entries) {
    if(!Array.isArray(entries)||!entries.length)return {status:"incomplete",sumProbability:0,expected:null};
    let sumProbability=0,expected=0;
    for(const item of entries){const value=number(item.value),probability=number(item.probability);
      if(value===null||probability===null||probability<0)return {status:"incomplete",sumProbability,expected:null};
      sumProbability+=probability;expected+=value*probability/100;}
    return {status:Math.abs(sumProbability-100)<0.000001?"complete":"invalid-probability",sumProbability,expected};
  }
  /* Crab = >=1 treasure among orthogonal neighbours. Sand = zero treasures
     among those same four neighbours. This is deterministic constraint propagation,
     not probability estimation or a claim of globally solved board. */
  function solveDigging(rows,cols,board) {
    const r=Math.trunc(number(rows)),c=Math.trunc(number(cols));
    if(!Number.isInteger(r)||!Number.isInteger(c)||r<1||c<1||r*c>100)return {status:"invalid",message:"Board must contain 1–100 cells."};
    if(!Array.isArray(board)||board.length!==r*c)return {status:"invalid",message:"Board size does not match dimensions."};
    const neighbours=i=>{const y=Math.floor(i/c),x=i%c,out=[];if(y>0)out.push(i-c);if(y+1<r)out.push(i+c);if(x>0)out.push(i-1);if(x+1<c)out.push(i+1);return out;};
    const constraints=[];
    for(let i=0;i<board.length;i++){if(board[i]==="crab")constraints.push({clue:i,min:1,max:Infinity,cells:neighbours(i)});
      if(board[i]==="sand")constraints.push({clue:i,min:0,max:0,cells:neighbours(i)});}
    const values=board.map(v=>v==="treasure"?1:(v==="dug"||v==="sand"||v==="crab")?0:null);
    const forced=new Set();let changed=true,conflict=null,passes=0;
    while(changed&&!conflict&&passes<board.length+2){changed=false;passes++;
      for(const rule of constraints){const known=rule.cells.filter(i=>values[i]===1).length,unknown=rule.cells.filter(i=>values[i]===null);
        if(known>rule.max||known+unknown.length<rule.min){conflict="Contradiction around clue cell "+(rule.clue+1)+".";break;}
        if(known===rule.max){for(const i of unknown){values[i]=0;changed=true;forced.add(i);}}
        else if(known+unknown.length===rule.min){for(const i of unknown){values[i]=1;changed=true;forced.add(i);}}
      }}
    return {status:conflict?"contradiction":"ok",message:conflict,
      knownTreasure:board.map((value,i)=>value==="treasure"?i:null).filter(i=>i!==null),
      safe:[...forced].filter(i=>values[i]===0).sort((a,b)=>a-b),
      treasure:[...forced].filter(i=>values[i]===1).sort((a,b)=>a-b),
      uncertain:values.map((v,i)=>v===null?i:null).filter(v=>v!==null),
      constraintsChecked:constraints.length,passes};
  }
  function analyzeDigging(rows,cols,board,maxSearchNodes=100000){
    const base=solveDigging(rows,cols,board);
    if(base.status!=="ok")return {...base,probabilities:Array.isArray(board)?Array(board.length).fill(null):[],
      unconstrained:[],components:[],probabilityStatus:"unavailable",
      probabilityNote:"El tablero no es válido o contiene pistas contradictorias."};
    const r=Math.trunc(number(rows)),c=Math.trunc(number(cols)),size=board.length;
    const neighbours=i=>{
      const y=Math.floor(i/c),x=i%c,out=[];
      if(y>0)out.push(i-c);if(y+1<r)out.push(i+c);
      if(x>0)out.push(i-1);if(x+1<c)out.push(i+1);
      return out;
    };
    const values=Array(size).fill(null);
    board.forEach((value,index)=>{
      if(value==="treasure")values[index]=1;
      else if(value==="dug"||value==="sand"||value==="crab")values[index]=0;
    });
    base.safe.forEach(index=>{values[index]=0;});
    base.treasure.forEach(index=>{values[index]=1;});
    const uncertain=new Set(base.uncertain),rawRules=[];
    for(let index=0;index<size;index++){
      if(board[index]!=="crab"&&board[index]!=="sand")continue;
      const cells=neighbours(index),fixedOnes=cells.filter(cell=>values[cell]===1).length;
      const vars=cells.filter(cell=>values[cell]===null);
      const minimum=board[index]==="crab"?1:0,maximum=board[index]==="crab"?Infinity:0;
      if(fixedOnes>maximum||fixedOnes+vars.length<minimum){
        return {...base,status:"contradiction",message:"Contradicción global alrededor de la casilla "+(index+1)+".",
          probabilities:Array(size).fill(null),unconstrained:[],components:[],probabilityStatus:"unavailable"};
      }
      const min=Math.max(0,minimum-fixedOnes),max=maximum===Infinity?vars.length:maximum-fixedOnes;
      // A clue already satisfied by a confirmed treasure adds no restriction to its remaining neighbours.
      if(vars.length&&(min>0||max<vars.length))rawRules.push({clue:index,vars,min,max});
    }
    const variableRules=new Map();
    rawRules.forEach((rule,ruleIndex)=>rule.vars.forEach(variable=>{
      if(!variableRules.has(variable))variableRules.set(variable,[]);
      variableRules.get(variable).push(ruleIndex);
    }));
    const components=[],seen=new Set();
    for(const variable of uncertain){
      if(seen.has(variable)||!variableRules.has(variable))continue;
      const queue=[variable],variables=[],ruleSet=new Set();seen.add(variable);
      while(queue.length){
        const current=queue.pop();variables.push(current);
        for(const ruleIndex of variableRules.get(current)||[]){
          ruleSet.add(ruleIndex);
          for(const neighbour of rawRules[ruleIndex].vars){
            if(!seen.has(neighbour)){seen.add(neighbour);queue.push(neighbour);}
          }
        }
      }
      components.push({variables,ruleIndexes:[...ruleSet]});
    }
    const probabilities=Array(size).fill(null);
    values.forEach((value,index)=>{if(value===0||value===1)probabilities[index]=value;});
    const maxNodes=Math.max(1000,Math.floor(number(maxSearchNodes)||100000));
    const componentResults=[];
    let exactComponents=0,limitedComponents=0,globalContradiction=null;
    for(const component of components){
      const rules=component.ruleIndexes.map(index=>rawRules[index]);
      const degree=new Map(component.variables.map(variable=>[variable,0]));
      rules.forEach(rule=>rule.vars.forEach(variable=>degree.set(variable,(degree.get(variable)||0)+1)));
      const order=[...component.variables].sort((a,b)=>(degree.get(b)||0)-(degree.get(a)||0)||a-b);
      const assigned=new Int8Array(size);assigned.fill(-1);
      const onesByVariable=new Map(component.variables.map(variable=>[variable,0]));
      let models=0,visited=0,exhausted=false;
      const feasible=()=>{
        for(const rule of rules){
          let ones=0,unassigned=0;
          for(const variable of rule.vars){
            const value=assigned[variable];
            if(value===1)ones++;else if(value<0)unassigned++;
          }
          if(ones>rule.max||ones+unassigned<rule.min)return false;
        }
        return true;
      };
      const search=position=>{
        if(exhausted)return;
        visited++;
        if(visited>maxNodes){exhausted=true;return;}
        if(!feasible())return;
        if(position===order.length){
          models++;
          component.variables.forEach(variable=>{if(assigned[variable]===1)onesByVariable.set(variable,onesByVariable.get(variable)+1);});
          return;
        }
        const variable=order[position];
        assigned[variable]=0;search(position+1);
        if(exhausted){assigned[variable]=-1;return;}
        assigned[variable]=1;search(position+1);
        assigned[variable]=-1;
      };
      search(0);
      if(!exhausted&&models===0){
        globalContradiction="No existe una configuración compatible para el componente de pistas.";
        break;
      }
      if(!exhausted){
        exactComponents++;
        component.variables.forEach(variable=>{probabilities[variable]=onesByVariable.get(variable)/models;});
      }else limitedComponents++;
      componentResults.push({cells:[...component.variables].sort((a,b)=>a-b),models:exhausted?null:models,
        searchNodes:Math.min(visited,maxNodes),exact:!exhausted});
    }
    if(globalContradiction)return {...base,status:"contradiction",message:globalContradiction,
      probabilities,unconstrained:[],components:componentResults,probabilityStatus:"unavailable"};
    const safe=[...new Set([...base.safe,...uncertain].filter(cell=>probabilities[cell]===0))].sort((a,b)=>a-b);
    const treasure=[...new Set([...base.treasure,...uncertain].filter(cell=>probabilities[cell]===1))].sort((a,b)=>a-b);
    const uncertainRemaining=base.uncertain.filter(cell=>probabilities[cell]===null||(probabilities[cell]>0&&probabilities[cell]<1));
    const unconstrained=base.uncertain.filter(cell=>!variableRules.has(cell));
    const allCovered=uncertainRemaining.every(cell=>probabilities[cell]!==null);
    const probabilityStatus=allCovered?"exact":exactComponents>0?"partial":"unavailable";
    return {...base,safe,treasure,uncertain:uncertainRemaining,probabilities,unconstrained,components:componentResults,
      probabilityStatus,exactComponents,limitedComponents,
      probabilityNote:"Probabilidad lógica bajo peso uniforme de cada configuración válida en cada componente de pistas. No usa una tasa oficial ni un total global de tesoros."};
  }
function estimateDays(current,target,perDay){const now=number(current),goal=number(target),daily=number(perDay);
    if(now===null||goal===null||daily===null||daily<=0)return null;return Math.max(0,goal-now)/daily;}
  function inventoryValue(quantity,price,feeRate){const q=number(quantity),p=number(price),fee=feeRate===null||feeRate===undefined?null:clampRate(feeRate);
    if(q===null||p===null||fee===null)return null;return q*p*(1-fee);}
  return {DAY_SECONDS,number,clampRate,cyclesPerDay,crop24h,resourceNode,animalStageCost,animalLevelReport,buySell,recipeProfit,productBasketValue,marketplaceTax,RESOURCE_TAX_BY_ISLAND,expectedValue,solveDigging,analyzeDigging,estimateDays,inventoryValue,upgradeROI,normalizeMarketplaceProfile,skillPlanSummary,petXPForLevel,petLevelFromXP,petDailyRequests,petSearchYield,petPlan,bumpkinBandXP,bumpkinAscensionBaseline,bumpkinLevelXP,bumpkinXPAt,bumpkinProgress};
});
