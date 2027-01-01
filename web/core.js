/* AlarmaSFL calculation core — pure functions, unit-tested in Node. */
(function (root, factory) {
  const api = factory();
  if (typeof module !== "undefined" && module.exports) module.exports = api;
  if (root) root.AlarmSFLCore = api;
})(typeof globalThis !== "undefined" ? globalThis : this, function () {
  "use strict";
  const DAY_SECONDS = 86400;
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
  function resourceNodeProjection(input) {
    const seconds=number(input.recoverySeconds),placed=number(input.placedNodes),equivalents=number(input.baseNodeEquivalents);
    const yieldPerBase=number(input.expectedYieldPerBaseNode),price=number(input.pricePerUnit);
    const fee=input.feeRate===null||input.feeRate===undefined?null:clampRate(input.feeRate);
    const cycles=seconds!==null&&seconds>0?Math.floor(86400/seconds):null;
    const toolUses=cycles!==null&&placed!==null?cycles*placed:null;
    const produced=cycles!==null&&equivalents!==null&&yieldPerBase!==null?cycles*equivalents*yieldPerBase:null;
    const gross=produced!==null&&price!==null?produced*price:null;
    const saleNet=gross!==null&&fee!==null?gross*(1-fee):null;
    const recipeCost=number(input.toolRecipeCostPerUse);
    const recipeTotal=toolUses!==null&&recipeCost!==null?toolUses*recipeCost:null;
    const profitBeforeCoins=saleNet!==null&&recipeTotal!==null?saleNet-recipeTotal:null;
    const coinsPerUse=number(input.toolCoinsPerUse);
    const coinsTotal=toolUses!==null&&coinsPerUse!==null?toolUses*coinsPerUse:null;
    return {cycles,placedNodes:placed,baseNodeEquivalents:equivalents,toolUses,produced,gross,saleNet,
      recipeCostPerUse:recipeCost,recipeTotal,profitBeforeCoins,coinsPerUse,coinsTotal,
      status:profitBeforeCoins===null?"incomplete":"complete"};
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
  function estimateDays(current,target,perDay){const now=number(current),goal=number(target),daily=number(perDay);
    if(now===null||goal===null||daily===null||daily<=0)return null;return Math.max(0,goal-now)/daily;}
  function inventoryValue(quantity,price,feeRate){const q=number(quantity),p=number(price),fee=feeRate===null||feeRate===undefined?null:clampRate(feeRate);
    if(q===null||p===null||fee===null)return null;return q*p*(1-fee);}

  function skillBuildReport({ skills, build, totalSkillPoints }) {
    const list = Array.isArray(skills) ? skills : [];
    const ranks = build && typeof build === "object" ? build : {};
    const budget = number(totalSkillPoints);
    const byTree = new Map();
    list.forEach(skill => { if (skill?.tree) { if (!byTree.has(skill.tree)) byTree.set(skill.tree, []); byTree.get(skill.tree).push(skill); } });
    const tiers = {};
    for (const [tree, entries] of byTree.entries()) {
      const costs = entries.filter(s => s?.requirements?.tier === 1).map(s => number(s.requirements.points) ?? 0).sort((a,b)=>a-b);
      const sum = costs.reduce((a,b)=>a+b,0);
      tiers[tree] = { 1:0, 2:costs.slice(0,Math.ceil(costs.length/2)).reduce((a,b)=>a+b,0), 3:sum+1 };
    }
    const selected = [], errors = [], warnings = [];
    const usedByTree = {};
    let pointsUsed = 0;
    for (const skill of list) {
      const rankRaw = ranks[skill.name];
      const rank = Math.max(0, Math.floor(number(rankRaw) ?? 0));
      if (!rank) continue;
      const maxRank = skill.upgrade?.maxLevel ?? 1;
      const tier = Number(skill.requirements?.tier) || 1;
      const points = Number(skill.requirements?.points) || 0;
      const rankPoints = ({1:1,2:3,3:6})[tier] || 0;
      const cost = points + Math.max(0,rank-1)*rankPoints;
      pointsUsed += cost;
      if (rank > maxRank) errors.push(skill.name+": rango superior al máximo permitido ("+maxRank+").");
      if (skill.disabled) errors.push(skill.name+": skill deshabilitada por el juego.");
      if (!skill.upgrade && rank > 1) errors.push(skill.name+": no admite mejoras de rango.");
      if (!usedByTree[skill.tree]) usedByTree[skill.tree]=0;
      if (tier !== 3) usedByTree[skill.tree] += points;
      selected.push({name:skill.name,tree:skill.tree,rank,maxRank,tier,points,cost,effectKind:skill.upgrade?.effect?.kind||null,effect:skill.upgrade?.effect||null,requirements:skill.requirements||{}});
    }
    const treeStates = Object.entries(tiers).map(([tree,thresholds]) => {
      const used = usedByTree[tree] || 0;
      const availableTier = used >= thresholds[3] ? 3 : used >= thresholds[2] ? 2 : 1;
      return {tree,used,thresholds,availableTier};
    });
    const availableByTree = Object.fromEntries(treeStates.map(t=>[t.tree,t.availableTier]));
    selected.forEach(skill => {
      const available = availableByTree[skill.tree] || 1;
      if (skill.tier > available) errors.push(skill.name+": requiere tier "+skill.tier+" y el árbol "+skill.tree+" solo desbloquea tier "+available+".");
      if (skill.rank >= 2) {
        const required = Math.min(3,skill.tier+1);
        if (available < required) errors.push(skill.name+": rango 2 requiere desbloquear tier "+required+" en "+skill.tree+".");
      }
      if (skill.rank >= 3) {
        const required = Math.min(3,skill.tier+2);
        if (available < required) errors.push(skill.name+": rango 3 requiere desbloquear tier "+required+" en "+skill.tree+".");
      }
      const items = skill.requirements?.items;
      if (items && Object.keys(items).length) warnings.push(skill.name+": revisa también los materiales requeridos ("+Object.entries(items).map(([n,q])=>n+" × "+q).join(", ")+").");
    });
    const pointsRemaining = budget === null ? null : budget-pointsUsed;
    if (budget === null) warnings.push("Introduce el presupuesto de puntos obtenido por nivel y ascensión.");
    else if (pointsRemaining < 0) errors.push("El build consume "+pointsUsed+" puntos, pero el presupuesto es "+budget+".");
    return {status:errors.length?"invalid":warnings.length?"review":"valid",totalSkillPoints:budget,pointsUsed,pointsRemaining,selected,treeStates,errors,warnings};
  }
  function projectBoostROI({baseGrossPerDay,baseCostPerDay,eligibleCostPerDay,commission,eventsPerDay,unitPrice,premiumValueDelta,investment,resale,days,skillEffects,nftEffects}) {
    const gross = number(baseGrossPerDay), cost = number(baseCostPerDay), fee = commission===null||commission===undefined?null:clampRate(commission);
    const eligible = Math.max(0,number(eligibleCostPerDay)||0), events = Math.max(0,number(eventsPerDay)||0), price = Math.max(0,number(unitPrice)||0);
    const premiumDelta = Math.max(0,number(premiumValueDelta)||0), horizon = Math.max(0,number(days)||0);
    const purchase = Math.max(0,number(investment)||0), resaleValue = Math.max(0,number(resale)||0);
    if (gross===null||cost===null||fee===null) return {status:"incomplete",warnings:["Falta valor bruto, coste diario o comisión válida."],baseProfitPerDay:null,boostedProfitPerDay:null};
    let productionFactor=1,costFactor=1,eligibleCostFactor=1,extraUnitsPerEvent=0,dailyExtraEvents=0,premiumChanceDelta=0;
    const warnings=[],applied=[];
    for(const effect of (skillEffects||[])){
      const value=number(effect?.value); if(value===null) continue;
      if(effect.kind==="productionFactor"&&value>0){productionFactor*=value;applied.push(effect.label||"Skill");}
      else if(effect.kind==="timeMultiplier"&&value>0){productionFactor*=1/value;applied.push(effect.label||"Skill");}
      else if(effect.kind==="costMultiplier"&&value>=0){costFactor*=value;applied.push(effect.label||"Skill");}
      else if(effect.kind==="eligibleCostMultiplier"&&value>=0){eligibleCostFactor*=value;applied.push(effect.label||"Skill");}
      else if(effect.kind==="extraUnitsPerEvent"&&value>=0){extraUnitsPerEvent+=value;applied.push(effect.label||"Skill");}
      else warnings.push((effect.label||"Skill")+": su efecto no se traduce directamente a FLOWER/día en este simulador.");
    }
    for(const effect of (nftEffects||[])){
      const value=number(effect?.value); if(value===null) continue;
      if(effect.kind==="revenueMultiplier"&&value>0){productionFactor*=value;applied.push(effect.label||"NFT");}
      else if(effect.kind==="timeMultiplier"&&value>0){productionFactor*=1/value;applied.push(effect.label||"NFT");}
      else if(effect.kind==="eligibleCostMultiplier"&&value>=0){eligibleCostFactor*=value;applied.push(effect.label||"NFT");}
      else if(effect.kind==="extraUnitsPerEvent"&&value>=0){extraUnitsPerEvent+=value;applied.push(effect.label||"NFT");}
      else if(effect.kind==="dailyExtraEvents"&&value>=0){dailyExtraEvents+=value;applied.push(effect.label||"NFT");}
      else if(effect.kind==="premiumChanceDelta"&&value>=0){premiumChanceDelta+=value;applied.push(effect.label||"NFT");}
    }
    if((extraUnitsPerEvent>0||dailyExtraEvents>0)&&price<=0)warnings.push("Falta precio P2P por unidad/reel adicional; los outputs planos no se monetizan.");
    const extraOutputValue=extraUnitsPerEvent*(events+dailyExtraEvents)*price;
    const premiumValue= premiumChanceDelta*events*premiumDelta;
    const boostedGross = gross*productionFactor + extraOutputValue + premiumValue;
    const baseSaleNet = gross*(1-fee), boostedSaleNet = boostedGross*(1-fee);
    const baseProfitPerDay = baseSaleNet-cost;
    const boostedCost = cost*costFactor - eligible*(1-eligibleCostFactor);
    const boostedProfitPerDay = boostedSaleNet-boostedCost;
    const incrementalProfitPerDay = boostedProfitPerDay-baseProfitPerDay;
    const netInvestment = Math.max(0,purchase-resaleValue);
    const paybackDays = incrementalProfitPerDay>0 ? netInvestment/incrementalProfitPerDay : (netInvestment===0?0:null);
    const horizonResult = boostedProfitPerDay*horizon-netInvestment;
    return {status:warnings.length?"review":"complete",baseProfitPerDay,boostedGrossPerDay:boostedGross,boostedSaleNetPerDay:boostedSaleNet,boostedCostPerDay:boostedCost,boostedProfitPerDay,incrementalProfitPerDay,paybackDays,netInvestment,horizonDays:horizon,horizonResult,extraOutputValuePerDay:extraOutputValue,premiumValuePerDay:premiumValue,productionFactor,costFactor,eligibleCostFactor,applied,warnings};
  }

  function animalFeedPlan({xpRequired,feeds,foodQuantity=1}) {
    const xp=number(xpRequired),quantity=number(foodQuantity);
    if(xp===null||xp<0||quantity===null||quantity<=0||!Array.isArray(feeds))return {status:"invalid",plans:[],missing:[]};
    const missing=[];
    const plans=feeds.map(feed=>{
      const xpPerAction=number(feed.xpPerAction),unitCost=number(feed.unitCost);
      if(xpPerAction===null||xpPerAction<=0)return null;
      const actions=Math.ceil(xp/xpPerAction),totalCost=unitCost===null?null:actions*quantity*unitCost;
      if(totalCost===null)missing.push(feed.name);
      return {name:feed.name,kind:feed.kind||"food",xpPerAction,actions,foodQuantity:quantity,totalUnits:actions*quantity,
        totalCost,costPer1000Xp:totalCost===null||xp===0?null:totalCost/xp*1000,ingredients:feed.ingredients||[],verified:feed.verified===true};
    }).filter(Boolean);
    const priced=plans.filter(p=>p.totalCost!==null).sort((a,b)=>a.totalCost-b.totalCost);
    return {status:plans.length===0?"incomplete":missing.length?"partial":"complete",xpRequired:xp,foodQuantity:quantity,plans,missing,bestAvailable:priced[0]||null,allPriced:missing.length===0};
  }
  function animalCycleEconomics({animalCount=1,sleepHours=24,sleepMultiplier=1,producePerCycle,prices,feeRates,feedCostPerDay=0,horizonHours=24}) {
    const count=number(animalCount),sleep=number(sleepHours),multiplier=number(sleepMultiplier),horizon=number(horizonHours),feed=number(feedCostPerDay);
    const outputs=producePerCycle&&typeof producePerCycle==="object"?producePerCycle:{};
    if(count===null||count<0||sleep===null||sleep<=0||multiplier===null||multiplier<=0||horizon===null||horizon<0||feed===null||feed<0)
      return {status:"invalid",cyclesPerAnimal:null,gross:null,saleNet:null,feedCost:null,profit:null,products:[]};
    const cycles=horizon/(sleep*multiplier),products=[],missing=[],missingTax=[];let gross=0,saleNet=0;
    for(const [name,rawQty] of Object.entries(outputs)){
      const qty=number(rawQty),price=number(prices?.[name]),fee=feeRates?.[name]===null||feeRates?.[name]===undefined?null:clampRate(feeRates[name]);
      if(qty===null||qty<0){missing.push(name);continue;}
      const produced=qty*cycles*count,productGross=price===null||price<=0?null:produced*price;
      const productNet=productGross===null||fee===null?null:productGross*(1-fee);
      if(productGross===null)missing.push(name);else gross+=productGross;
      if(productGross!==null&&fee===null)missingTax.push(name);else if(productNet!==null)saleNet+=productNet;
      products.push({name,quantityPerCycle:qty,produced,price,fee,gross:productGross,saleNet:productNet});
    }
    const feedCost=feed*(horizon/24)*count,complete=missing.length===0&&missingTax.length===0;
    return {status:complete?"complete":missingTax.length?"missing-tax":"missing-price",cyclesPerAnimal:cycles,animalCount:count,
      gross:missing.length?null:gross,saleNet:complete?saleNet:null,feedCost,profit:complete?saleNet-feedCost:null,products,
      missing:[...new Set(missing)],missingTax:[...new Set(missingTax)],
      assumptions:["Recogida y re-alimentación inmediatas al completar cada ciclo","Sin enfermedad, huecos de actividad ni retrasos del jugador","Rendimiento base o boosts explícitos introducidos por el llamador"]};
  }
  function beeHiveProgress({producedMs,fullDurationMs=86400000,harvestMultiplier=1,fullHiveBonus=0}) {
    const produced=number(producedMs),duration=number(fullDurationMs),multiplier=number(harvestMultiplier),bonus=number(fullHiveBonus);
    if(produced===null||produced<0||duration===null||duration<=0||multiplier===null||multiplier<0||bonus===null||bonus<0)
      return {status:"invalid",baseHoney:null,estimatedHarvest:null,progress:null,isFull:false};
    const baseHoney=produced/duration,progress=Math.min(1,baseHoney),isFull=baseHoney>=1;
    return {status:"complete",baseHoney,progress,isFull,estimatedHarvest:baseHoney*multiplier+(isFull?bonus:0),
      fullDurationMs:duration,excessWorkMs:Math.max(0,produced-duration)};
  }

  /* Fruit patch lifecycle: randomInt(3,6) has an exclusive maximum, so normal seeds yield 3–5 harvests (4 expected);
     Full Moon fruits have exactly four. Margin excludes tree removal/tool economics. */
  function fruitTreeCycle({growthSeconds,expectedHarvests=4,minHarvests=3,maxHarvests=5,unitsPerHarvest=1,
      pricePerUnit,feeRate,seedCost}) {
    const seconds=number(growthSeconds),harvests=number(expectedHarvests),minimum=number(minHarvests),
      maximum=number(maxHarvests),units=number(unitsPerHarvest),price=number(pricePerUnit),
      fee=feeRate===null||feeRate===undefined?null:clampRate(feeRate),seed=number(seedCost);
    if(seconds===null||seconds<=0||harvests===null||harvests<=0||units===null||units<0)
      return {status:"invalid",expectedHarvests:harvests,production:null,gross:null,saleNet:null,seedCost:seed,marginBeforeTreeRemoval:null};
    const production=harvests*units,gross=price===null||price<=0?null:production*price;
    const saleNet=gross===null||fee===null?null:gross*(1-fee);
    const margin=saleNet===null||seed===null?null:saleNet-seed;
    return {status:margin===null?"incomplete":"complete",growthSeconds:seconds,expectedHarvests:harvests,
      minHarvests:minimum,maxHarvests:maximum,expectedDurationSeconds:seconds*harvests,
      unitsPerHarvest:units,production,gross,saleNet,seedCost:seed,feeRate:fee,marginBeforeTreeRemoval:margin};
  }

  return {DAY_SECONDS,number,clampRate,cyclesPerDay,crop24h,resourceNode,resourceNodeProjection,animalStageCost,animalLevelReport,buySell,recipeProfit,productBasketValue,marketplaceTax,RESOURCE_TAX_BY_ISLAND,expectedValue,solveDigging,estimateDays,inventoryValue,skillBuildReport,projectBoostROI,animalFeedPlan,animalCycleEconomics,beeHiveProgress,fruitTreeCycle};
});
