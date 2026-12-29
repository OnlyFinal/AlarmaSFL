const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");

const root = path.resolve(__dirname, "..");
const app = fs.readFileSync(path.join(root, "app.js"), "utf8");
const html = fs.readFileSync(path.join(root, "index.html"), "utf8");
const core = fs.readFileSync(path.join(root, "core.js"), "utf8");
const coreApi = require(path.join(root, "core.js"));
const fishing = fs.readFileSync(path.join(root, "fishing.js"), "utf8");
const worker = fs.readFileSync(path.resolve(root, "../backend/src/index.ts"), "utf8");
const pricing = fs.readFileSync(path.resolve(root, "../backend/src/pricing.ts"), "utf8");
const sw = fs.readFileSync(path.join(root, "sw.js"), "utf8");
const productionEffects = fs.readFileSync(path.join(root, "production-effects.js"), "utf8");
const pete = JSON.parse(fs.readFileSync(path.join(root, "data/pumpkin-pete-missions.json"), "utf8"));

function navIds() {
  const match = app.match(/const NAV_GROUPS = \[([\s\S]*?)\n\];/);
  assert.ok(match, "NAV_GROUPS must exist");
  return [...match[1].matchAll(/\["([^"]+)","[^"]+"/g)].map(item => item[1]);
}
function pageCases() {
  const match = app.match(/function pageContent\(id\)\{([\s\S]*?)\n\}\nfunction overviewPage/);
  assert.ok(match, "pageContent switch must exist");
  return [...match[1].matchAll(/case"([^"]+)":return/g)].map(item => item[1]);
}

test("every navigation destination has a page renderer", () => {
  const ids = navIds();
  const cases = new Set(pageCases());
  const missing = ids.filter(id => !cases.has(id));
  assert.equal(ids.length, 38, "expected 35 useful PrimerasCripto pages plus 3 AlarmaSFL tools");
  assert.deepEqual(missing, []);
});


test("application initializes state before reading its persisted page", () => {
  const stateIndex = app.indexOf("const state={");
  const pageValidationIndex = app.indexOf('if (state.page === "inicio" || !PAGE_META[state.page])');
  assert.ok(stateIndex >= 0 && pageValidationIndex > stateIndex,
    "state must exist before page validation runs");
});

test("Finance section is included with a local P2P ledger and portfolio snapshots", () => {
  const match = app.match(/const NAV_GROUPS = \[([\s\S]*?)\n\];/);
  assert.match(match[1], /\["finance","Finanzas"/);
  assert.match(app, /case"finance":return financePage\(\)/);
  assert.match(app, /function financePage\(\)/);
  assert.match(app, /function captureFinanceSnapshot\(\)/);
  assert.match(app, /sfl_finance_transactions/);
  assert.match(app, /sfl_finance_snapshots/);
  assert.match(app, /function normalizeMarketplaceProfile\(data,farmId=state\.farmId\)/);
  assert.match(app, /profile\.weeklyFlowerSpent/);
  assert.match(app, /profile\.weeklyFlowerEarned/);
  assert.match(app, /profile\.totalTrades/);
  assert.match(app, /profile\.friends/);
  assert.match(app, /CORE\.normalizeMarketplaceProfile\(data,farmId\)/);
  assert.match(app, /sfl_finance_profile_trades/);
  assert.match(app, /sfl_finance_profile_snapshots/);
  assert.match(app, /marketplaceProfile&farmId=/);
  assert.doesNotMatch(app, /SFL_COMMUNITY_API_KEY/);
});

test("production skill effects are applied to crops, fruit and greenhouse and cached offline", () => {
  assert.ok(html.includes("production-effects.js"));
  assert.ok(app.includes('productionSkillEffects("crop"'));
  assert.ok(app.includes('productionSkillEffects("fruit"'));
  assert.ok(app.includes('productionSkillEffects("greenhouse"'));
  assert.ok(app.includes("simulatorProfileAssetPanel"));
  const sw = fs.readFileSync(path.join(__dirname, "../sw.js"), "utf8");
  assert.ok(sw.includes("production-effects.js"));
  assert.ok(sw.includes("alarmasfl-shell-v99"));
});

test("official skill planner ships all 168 current skill definitions and works offline", () => {
  const catalog = JSON.parse(fs.readFileSync(path.join(__dirname, "../data/bumpkin-skills.json"), "utf8"));
  assert.equal(catalog.schema, "alarmasfl-official-bumpkin-skills-v1");
  assert.equal(catalog.skills.length, 168);
  assert.equal(catalog.categories.length, 13);
  assert.match(app, /async function loadSkillCatalog\(\)/);
  assert.match(app, /function setSkillRank\(name,rank\)/);
  assert.match(app, /data-skill-rank=/);
  assert.match(app, /skill-save-inputs/);
  assert.match(worker, /marketplaceProfile/);
  const sw = fs.readFileSync(path.join(__dirname, "../sw.js"), "utf8");
  assert.match(sw, /\.\/data\/bumpkin-skills\.json/);
  assert.match(sw, /alarmasfl-shell-v99/);
  assert.match(sw, /\.\/data\/pets-and-recipes\.json/);
  assert.match(sw, /\.\/data\/bumpkin-progression\.json/);
  const bumpkin = JSON.parse(fs.readFileSync(path.join(__dirname, "../data/bumpkin-progression.json"), "utf8"));
  assert.equal(bumpkin.schema, "alarmasfl-official-bumpkin-progression-v1");
  assert.equal(Object.keys(bumpkin.levels).length, 200);
  assert.equal(bumpkin.levels[80], 10183905);
  assert.match(app, /CORE\.bumpkinProgress/);
  const pets = JSON.parse(fs.readFileSync(path.join(__dirname, "../data/pets-and-recipes.json"), "utf8"));
  assert.equal(pets.schema, "alarmasfl-official-pet-and-recipe-data-v1");
  assert.equal(Object.keys(pets.foodXP.easy).length + Object.keys(pets.foodXP.medium).length + Object.keys(pets.foodXP.hard).length, 67);
  assert.equal(pets.shrines.length, 16);
  assert.deepEqual(pets.shrines.find(x => x.name === "Obsidian Shrine"), { name: "Obsidian Shrine", durationHours: 336, effect: "Bulk harvest, plant and fertilise crops, fruit and greenhouse", ingredients: { Obsidian: 1, Moonfur: 3, Acorn: 15 } });
  assert.match(app, /Suministro NFT/);
  assert.match(app, /type\.amount/);
});
test("all declared action buttons have a dispatcher branch", () => {
  const actions = [...new Set(
    [...app.matchAll(/actionButton\([^,]+,\s*"([^"]+)"/g)].map(match => match[1])
  )];
  const missing = actions.filter(action => !app.includes('action==="'+action+'"'));
  assert.deepEqual(missing, []);
});

test("application has no duplicate function declarations", () => {
  const names = [...app.matchAll(/\b(?:async\s+)?function\s+([A-Za-z_$][\w$]*)\s*\(/g)]
    .map(match => match[1]);
  const duplicates = [...new Set(names.filter((name, index) => names.indexOf(name) !== index))];
  assert.deepEqual(duplicates, []);
});

test("profile connection is asynchronous before using await", () => {
  assert.match(app, /async function connectFarm\(idOverride,forceRefresh=false\)/);
});

test("web shell loads styles and the calculation engine before the app", () => {
  assert.match(html, /href="styles\.css(?:\?[^"]*)?"/);
  const coreIndex = html.indexOf('<script src="core.js?v=20261226-skills-nft-production-1"></script>');
  const appIndex = html.indexOf('<script src="app.js?v=20261229-production-full-parity-13"></script>');
  assert.ok(coreIndex >= 0 && appIndex > coreIndex);
  assert.match(app, /const CORE = window\.AlarmSFLCore/);
  assert.match(core, /root\.AlarmSFLCore = api/);
});

test("P2P buy price and P2P sale price are not conflated", () => {
  assert.match(app, /function marketPrice\(nameOrKey\)[\s\S]*?item\.latest\?\?item\.referencePrice/);
  assert.match(app, /function marketBuyPrice\(nameOrKey\)[\s\S]*?item\.floor/);
  assert.match(app, /function calcIngredientCost\(lines\)[\s\S]*?marketBuyPrice\(item\.name\)[\s\S]*?marketPrice\(item\.name\)/);
});

test("net proceeds require a known marketplace fee", () => {
  assert.match(core, /fee=input\.feeRate===null\|\|input\.feeRate===undefined\?null:clampRate\(input\.feeRate\)/);
  assert.match(app, /const saleNet=gross!==null&&fee!==null\?/);
});

test("live farm animal page estimates the next feed using P2P prices and whole beetles", () => {
  assert.match(app, /function animalNextFeedPlan\(animal,raw,farm\)/);
  assert.match(app, /const feeds=Math\.ceil\(xpNeeded\/boostedXP\)/);
  assert.match(app, /getFeedXP\?\.\(type,progression\.level,name\)/);
  assert.match(app, /const requiredQty=\{Chicken:1,Cow:5,Sheep:3,Pig:1\}/);
  assert.match(app, /whole\?effects\.chonkyFeedXpMultiplier\*effects\.mudXpMultiplier:effects\.feedXpMultiplier\*effects\.mudXpMultiplier/);
  assert.match(app, /const feedingRows=roster\.map/);
  assert.match(app, /plan\.loop\?"Bucle de nivel 15"/);
  assert.match(app, /const p2pCandidates=candidates\.filter/);
  assert.match(app, /p2pAvailable\.length\?p2pAvailable:available/);
  assert.match(app, /Nunca se mezcla P2P con referencia para escoger ganador/);
  assert.match(app, /Las comidas normales\/slops conservan raciones fraccionarias/);
});

test("animal reference cards can be selected individually", () => {
  assert.match(app, /data-animal-reference=/);
  const module = fs.readFileSync(path.join(root, "animal-simulator.js"), "utf8");
  assert.match(module, /function animalPicker\(\)/);
  assert.match(module, /function filterAnimalReference\(referenceHtml\)/);
  assert.match(module, /animalSelection:"Gallina"/);
  assert.match(module, /data-animal-select=/);
  assert.match(module, /x\.dataset\.animalReference!==state\.animalSelection/);
});

test("animal feed comparison includes all four beetle XP values", () => {
  assert.match(app, /Green Beetle",xp:100/);
  assert.match(app, /Blue Beetle",xp:200/);
  assert.match(app, /Pink Beetle",xp:400/);
  assert.match(app, /Amber Beetle",xp:800/);
  assert.match(app, /function animalFeedComparisonRows/);
});

test("crafting recipe captures grid layout instead of quantity alone", () => {
  assert.match(app, /id="recipeLayout"/);
  assert.match(app, /layout:text\("recipeLayout"\)/);
});


test("digging page distinguishes discovered treasure from newly inferred treasure", () => {
  assert.match(app, /Tesoros ya hallados: "\+result\.knownTreasure\.length/);
  assert.match(app, /Tesoros que las pistas obligan a encontrar/);
  assert.match(app, /data-hint="safe"|dataset\.hint="safe"/);
});


test("Sequence quotes are labeled separately from completed P2P sales", () => {
  assert.match(app, /Cotización Sequence/);
  assert.match(app, /última venta completada/i);
  assert.match(app, /Floor, mejor oferta y venta completada permanecen separados/i);
  assert.match(app, /function marketPrice\(nameOrKey\)[\s\S]*?item\.latest\?\?item\.referencePrice/);
  assert.match(app, /function marketBuyPrice\(nameOrKey\)[\s\S]*?item\.floor/);
});




test("marketplace tax delegates to the shared tested calculation core", () => {
  assert.match(app, /function currentFee\(name\)[\s\S]*?resource:!!name&&isResourceItem\(name\)/);
  assert.match(app, /CORE\.marketplaceTax\(/);
  assert.match(app, /override:state\.feeRate/);
  assert.match(app, /function isResourceItem[\s\S]*?state\.catalog\?\.tradeResources/);
  assert.match(app, /function marketPrice\(nameOrKey\)[\s\S]*?isResourceItem\(item\)\?\(resourceFloorIsFresh\(item\)\?number\(item\.floor\):null\):number\(item\.latest/);
});

test("resource tax applies VIP and Trading Shrine adjustments in the core", () => {
  assert.match(app, /function hasVipAccess\(farm,now=Date\.now\(\)\)/);
  assert.match(app, /function hasActiveTradingShrine\([\s\S]*?farm\.interior\?\.ground\?\.collectibles[\s\S]*?farm\.interior\?\.level_one\?\.collectibles/);
  assert.match(core, /const vipAdjusted = vip \? base \* 0\.5 : base/);
  assert.match(core, /tradingShrine \? 0\.025 : 0/);
});

test("net animal production applies each product's own tax rate", () => {
  assert.match(app, /const fees=Object\.fromEntries\(names\.map\(name=>\[name,currentFee\(name\)\]\)\)/);
  assert.match(app, /CORE\.productBasketValue\(animal\.produce,prices,fees\)/);
});

test("recipe opportunity cost uses after-tax proceeds, while purchases use floor", () => {
  assert.match(app, /const buy=marketBuyPrice\(item\.name\),sale=marketPrice\(item\.name\),fee=currentFee\(item\.name\)/);
  assert.match(app, /opportunityTotal\+=item\.quantity\*sale\*\(1-fee\)/);
});


test("animal progression exposes the level-15 loop XP for each animal", () => {
  assert.match(app, /Gallina[^\n]*loopXP:320/);
  assert.match(app, /Vaca[^\n]*loopXP:960/);
  assert.match(app, /Oveja[^\n]*loopXP:640/);
  assert.match(app, /Cerdo[^\n]*loopXP:960/);
  assert.match(app, /Bucle en nivel 15: '\+animal\.loopXP/);
});

test("pig feed comparison includes all four slop recipes and their XP by stage", () => {
  assert.match(app, /const PIG_FEED_DATA=\[/);
  for (const feed of ["Basic Slop", "Hearty Slop", "Rich Slop", "Gourmet Slop"]) {
    assert.ok(app.includes('name:"'+feed+'"'), "missing "+feed);
  }
  assert.match(app, /animal\.name==="Cerdo"\)[\s\S]*?PIG_FEED_DATA\.forEach/);
});

test("animal profitability remains pending when stage costs disagree with the total reference", () => {
  assert.match(app, /const stageFeedTotal=animal\.stages\.reduce/);
  assert.match(app, /Math\.abs\(stageFeedTotal-animal\.feed\)<=0\.0015/);
  assert.match(app, /Pendiente por discrepancia en los costes de comida/);
  assert.match(app, /Inconsistencia de referencia: coste total guardado/);
});

test("startup errors render a visible diagnostic instead of leaving an empty screen", () => {
  assert.match(app, /function renderBootError\(error\)/);
  assert.match(app, /No se pudo iniciar AlarmaSFL/);
  assert.match(app, /error-detail/);
  assert.match(app, /catch\(error\)\{\s*renderBootError\(error\);\s*\}/);
});

test("local storage failures cannot abort initial application setup", () => {
  assert.match(app, /const readLocal = \(key,fallback=null\) => \{[\s\S]*?catch \{ return fallback; \}/);
  assert.match(app, /const writeLocal = \(key,value\) => \{[\s\S]*?catch\(error\)/);
  assert.match(app, /const removeLocal = key => \{[\s\S]*?catch\(error\)/);
});


test("timestamps accept Unix seconds, milliseconds and ISO date strings", () => {
  assert.match(app, /const numeric=number\(value\),date=numeric!==null\?new Date\(numeric\*\(Math\.abs\(numeric\)<1e12\?1000:1\)\):new Date\(value\)/);
});

test("expected fishing revenue subtracts the fish item's individual marketplace fee", () => {
  assert.match(app, /field\("Pez obtenido","fishCatch"/);
  assert.match(app, /fee=fish\?currentFee\(fish\):null/);
  assert.match(app, /saleNet=gross!==null&&fee!==null\?gross\*\(1-fee\):null/);
  assert.match(app, /Identifica el pez para aplicar su comisión correcta/);
});

test("catalog arrival refreshes the statistics and market category views", () => {
  assert.match(app, /state\.catalog=await response\.json\(\);\s*renderIfCurrent\(\["statistics","market"\]\)/);
});


test("Community API actions only request types allowed by the Worker", () => {
  for (const type of ["auctions", "discordAnnouncements", "marketplaceProfile", "ticketLeaderboard", "marksLeaderboard", "statsLeaderboard"]) {
    assert.ok(worker.includes('"'+type+'"'), "Worker allowlist missing "+type);
  }
  assert.match(app, /v1\/community-data\?type=auctions/);
  assert.match(app, /v1\/community-data\?type=discordAnnouncements/);
  assert.match(app, /v1\/community-data\?type=marketplaceProfile&farmId=/);
  assert.match(worker, /upstream\.searchParams\.set\("farmId", farmId\)/);
  assert.match(worker, /type === "marketplaceProfile"/);
  for (const type of ["ticketLeaderboard", "marksLeaderboard", "statsLeaderboard"]) {
    assert.ok(app.includes('loadCommunityLeaderboard("'+type+'"'), "Frontend loader missing "+type);
  }
});

test("obsolete duplicate renderers and tax helper are not reintroduced", () => {
  for (const name of ["resourceTaxRate", "renderFarmPlacedForCount", "farmPriceTable", "renderAllDynamic", "renderAnimalReference", "renderAnimals", "renderMaterials", "renderAlarmPage", "renderPageLoaded", "renderFarmDetails"]) {
    assert.doesNotMatch(app, new RegExp("\\bfunction\\s+"+name+"\\s*\\("), "legacy duplicate "+name+" reintroduced");
  }
});


test("fishing map calculator is wired to additive map boosts and validated math",()=>{
 assert.match(app,/expectedMapAttempts/);
 assert.match(html,/fishing\.js\?v=20261226-parity-39/);
});
 
test("fishing calculator uses live P2P buy and sale prices before manual fallback", () => {
  assert.match(app, /cost=value\("fishBaitCost"\)\?\?marketBuyPrice\(bait\)/);
  assert.match(app, /price=value\("fishPrice"\)\?\?\(fish\?marketPrice\(fish\):null\)/);
});


test("global UI delegation activates every page and action button", () => {
  assert.match(app, /function installGlobalEvents\(\)/);
  assert.match(app, /document\.addEventListener\("click"/);
  assert.match(app, /origin\.closest\("\[data-page\]"\)/);
  assert.match(app, /origin\.closest\("\[data-action\]"\)/);
  assert.match(app, /pageActions\(actionButton\.dataset\.action\)/);
  const eventInstallIndex = app.indexOf("installGlobalEvents();");
  const navRenderIndex = app.indexOf("navRender();", eventInstallIndex);
  assert.ok(eventInstallIndex >= 0 && navRenderIndex > eventInstallIndex);
});

test("dynamic controls have delegated handlers", () => {
  for (const selector of ["data-cell", "data-audit-animal", "data-crop-audit", "data-watch", "data-history", "data-alarm-delete", "data-ref-delete", "data-guide-task"]) {
    assert.ok(app.includes('closest("[' + selector + ']"') || app.includes('matches("[' + selector + ']"'), "missing event handler for " + selector);
  }
  assert.match(app, /target\.id==="referenceFile"/);
});

test("desktop sidebar has its own constrained scroll area", () => {
  const sidebar = fs.readFileSync(path.join(root, "styles.css"), "utf8");
  assert.match(sidebar, /\.sidebar\{[^}]*height:100dvh[^}]*overflow:hidden/);
  assert.match(sidebar, /\.nav-groups\{[^}]*flex:1 1 auto[^}]*min-height:0[^}]*overflow-y:auto/);
  assert.match(sidebar, /@media\(max-width:760px\)[\s\S]*?\.sidebar\{[^}]*overflow:visible/);
});

test("market data is restored from a compact local snapshot and retained after network failure", () => {
  assert.match(app, /const savedMarketCache=parseStored\("sfl_market_cache",null\)/);
  assert.match(app, /function saveMarketCache\(\)/);
  assert.match(app, /localStorage\.setItem\("sfl_market_cache"/);
  assert.match(app, /P2P guardado · /);
  assert.match(app, /últimos datos P2P guardados localmente/);
});

test("a previously connected farm remains readable when the API cannot be reached", () => {
  assert.match(app, /id===state\.farmId&&state\.farm/);
  assert.match(app, /último perfil guardado en este dispositivo/);
});


test("web app includes an offline-capable install manifest and service worker", () => {
  assert.match(html, /rel="manifest" href="manifest\.json"/);
  const sw = fs.readFileSync(path.join(root, "sw.js"), "utf8");
  const manifest = JSON.parse(fs.readFileSync(path.join(root, "manifest.json"), "utf8"));
  assert.equal(manifest.start_url, "./");
  assert.equal(manifest.display, "standalone");
  assert.match(sw, /addAll\(SHELL_ASSETS\)/);
  assert.match(sw, /request\.mode === "navigate"/);
  assert.match(sw, /caches\.match\("\.\/index\.html"\)/);
  assert.ok(app.includes('navigator.serviceWorker.register("./sw.js?v=20261229-production-full-parity-13")'));
});


test("navigation uses array selection rather than calling find on a DOM element", () => {
  assert.ok(app.includes('const activeNav=' + '$$' + '("#navigation [data-page]").find('));
  assert.ok(app.includes('const active=' + '$$' + '("#navigation [data-page]").find('));
  assert.ok(!app.includes('const activeNav=' + '$' + '("#navigation [data-page]").find('));
  assert.ok(!app.includes('const active=' + '$' + '("#navigation [data-page]").find('));
});

test("offline shell cache version changes when the application is fixed", () => {
  const sw = fs.readFileSync(path.join(root, "sw.js"), "utf8");
  assert.match(sw, /CACHE_NAME = "alarmasfl-shell-v99"/);
});


test("farm deliveries read the official GameState delivery.orders path", () => {
  assert.ok(app.includes("farm?.delivery||farm?.deliveries||farm?.orders"));
  assert.ok(app.includes("delivery?.orders||delivery?.activeOrders"));
  assert.ok(app.includes("order.readyAt"));
  assert.ok(app.includes("order.completedAt"));
});

test("chapter, faction and statistics pages load leaderboards automatically", () => {
  assert.ok(app.includes('state.page==="chapter"'));
  assert.ok(app.includes('loadCommunityLeaderboard("ticketLeaderboard"'));
  assert.ok(app.includes('loadCommunityLeaderboard("marksLeaderboard"'));
  assert.ok(app.includes('loadCommunityLeaderboard("statsLeaderboard"'));
  assert.ok(app.includes("communityResults"));
  assert.ok(app.includes("sfl_community_"));
});

test("the live animal and pet page reads official building maps and petHouse", () => {
  assert.ok(app.includes('const gameTypes={"Gallina":"Chicken","Vaca":"Cow","Oveja":"Sheep","Cerdo":"Pig"}'));
  assert.ok(app.includes("farm?.petHouse?.pets"));
  assert.ok(app.includes("Estado real de tus animales"));
  assert.ok(app.includes("animalLevelFromXP"));
});

test("EL JUEGO navigation is divided into named functional categories", () => {
  for (const category of ["PRODUCCIÓN", "MERCADO", "PROGRESO", "COMUNIDAD"]) {
    assert.ok(app.includes('"' + category + '"'), "missing navigation category " + category);
  }
  assert.ok(app.includes("nav-subgroup-title"));
});

test("the digging interface defaults to a persistent 10x10 board", () => {
  assert.ok(app.includes('digRows:number(readLocal("sfl_dig_rows",10))||10'));
  assert.ok(app.includes('digCols:number(readLocal("sfl_dig_cols",10))||10'));
  assert.ok(app.includes('store("sfl_dig_board",state.digBoard)'));
  assert.ok(app.includes("renderDiggingHints()"));
  assert.ok(app.includes("dig-cell-coordinate"));
});

test("page rendering shows a diagnostic card instead of stale previous content", () => {
  assert.ok(app.includes("page-error"));
  assert.ok(app.includes("No se pudo renderizar la página"));
});

test("the Worker forwards the upstream Community API error body for diagnosis", () => {
  assert.ok(worker.includes("upstream_status: response.status"));
  assert.ok(worker.includes("details: upstreamMessage"));
});


test("navigation registry is declared once and has a renderer", () => {
  assert.equal((app.match(/const NAV_GROUPS = \[/g) || []).length, 1);
  assert.match(app, /function navRender\(\)/);
});


test("digging solver preserves the marked clue and overlays deductions separately", () => {
  assert.match(app, /cell\.dataset\.state=mark/);
  assert.match(app, /cell\.dataset\.hint="safe"/);
  assert.match(app, /cell\.dataset\.hint="treasure"/);
  assert.doesNotMatch(app, /cell\.dataset\.state="unknown";\s*const index=Number\(cell\.dataset\.cell\)/);
});


test("flower catalog includes all 53 flowers and seven seasonal seed groups", () => {
  const vm = require("node:vm");
  const source = fs.readFileSync(path.join(root, "flowers.js"), "utf8");
  const context = { window: {} };
  vm.runInNewContext(source, context);
  const catalog = context.window.ALARMASFL_FLOWERS;
  assert.equal(catalog.flowers.length, 53);
  assert.equal(catalog.seedOrder.length, 7);
  assert.equal(new Set(catalog.flowers.map(item => item.name)).size, 53);
  assert.ok(catalog.flowers.every(item => item.ingredients.length > 0));
});

test("flower cards use ChuckFresco image paths with official artwork fallbacks", () => {
  assert.match(app, /https:\/\/chuckfresco\.com\/assets\/sunflower-land\/flowers\//);
  assert.match(app, /raw\.githubusercontent\.com\/sunflower-land\/sunflower-land\/main\/src\/assets\/flowers/);
  assert.match(app, /data-fallback=/);
  assert.match(app, /onerror=/);
});

test("flower section has seed groups, crossbreed alternatives, favorite details and recipe-use graph", () => {
  assert.match(app, /function flowerUseGraph\(\)/);
  assert.match(app, /function flowerFavorites\(name\)/);
  assert.match(app, /Plus one of these ingredients:/);
  assert.match(app, /Favorite of /);
  assert.match(app, /Used in /);
  assert.match(app, /function renderFlowerGroups\(\)/);
  assert.match(app, /function bindFlowers\(\)/);
});

test("flower catalog marks farm discoveries and inventory without inventing values", () => {
  assert.match(app, /farm\?\.flowers\|\|\{\}/);
  assert.match(app, /flowers\.discovered/);
  assert.match(app, /inventoryAmount\(inventory\[name\]\)/);
  assert.match(app, /state\.discoveredFlower/);
});

test("flower gift calculator applies base points, favorite bonus and Blossom Bonding", () => {
  assert.match(app, /function flowerGiftResult\(flowerName,npc,state\)/);
  assert.match(app, /total:base\+bonus\+state\.blossomBonus/);
  assert.match(app, /Blossom Bonding/);
});

test("flower data is included in the offline shell", () => {
  assert.match(html, /script src="flowers\.js"/);
  const sw = fs.readFileSync(path.join(root, "sw.js"), "utf8");
  assert.match(sw, /"\.\/flowers\.js"/);
});


test("ChuckFresco fishing catalogue contains 38 species and 8 Marine Marvels", () => {
  const fishingContext = { window: {} };
  vm.runInNewContext(fishing, fishingContext);
  assert.equal(fishingContext.window.ALARMASFL_FISHING.fish.length, 38);
  for (const name of [
    "Starlight Tuna", "Twilight Anglerfish", "Gilded Swordfish", "Radiant Ray",
    "Phantom Barracuda", "Macropinna", "Betta", "Manatee"
  ]) assert.ok(fishing.includes('"'+name+'"'), "missing Marine Marvel: "+name);
});

test("fishing reference is loaded before app.js and cached for offline shell", () => {
  const fishingIndex = html.indexOf('<script src="fishing.js?v=20261226-parity-39"></script>');
  const appIndex = html.indexOf('<script src="app.js?v=20261229-production-full-parity-13"></script>');
  assert.ok(fishingIndex >= 0 && appIndex > fishingIndex);
  const sw = fs.readFileSync(path.resolve(root, "sw.js"), "utf8");
  assert.ok(sw.includes('"./fishing.js?v=20261226-parity-39"'));
  assert.ok(sw.includes('"./app.js?v=20261229-production-full-parity-13"'));
  assert.ok(sw.includes('"./animal-simulator.js?v=20261226-skills-nft-production-1"'));
});

test("service worker registration is versioned to bypass stale browser worker", () => {
  assert.ok(app.includes('navigator.serviceWorker.register("./sw.js?v=20261229-production-full-parity-13")'));
});

test("fishing page retains expected-catch calculator and adds the eight PrimerasCripto sections", () => {
  assert.ok(app.includes('actionButton("Calcular coste esperado","fishing-calc"'));
  assert.ok(app.includes("function renderFishingTab(tab){"));
  for (const section of ["peces","codex","garantizados","market","crustaceos","mapas","boosts","xp"]) assert.ok(app.includes('["'+section+'"'));
  assert.ok(app.includes('if(state.page==="fishing")bindFishingGuide();'));
  assert.ok(app.includes("Marine Marvels"));
});


test("fishing catalogue keeps the provided source URLs and official fallback sprite renderer", () => {
  assert.ok(fishing.includes("https://chuckfresco.com/assets/sunflower-land/fishing/imgi_11_Anchovy.png"));
  assert.ok(fishing.includes("https://chuckfresco.com/assets/sunflower-land/fishing/imgi_96_Angelfish.png"));
  assert.ok(fishing.includes("https://primerascripto.com/sprites/items/barred_knifejaw.png"));
  assert.ok(fishing.includes("https://primerascripto.com/sprites/items/battle_fish.png"));
  assert.ok(app.includes("function fishingSpriteCell(fishName,additional=false)"));
  assert.ok(app.includes('table(["Sprite","Pez","Tipo / temporada"'));
});


test("all 38 guide fish and 8 Marine Marvels have verified game sprite mappings", () => {
  const context = { window: {} };
  vm.runInNewContext(fishing, context);
  const data = context.window.ALARMASFL_FISHING;
  assert.equal(data.fish.length, 38);
  assert.deepEqual(
    Array.from(data.fish.filter(item => !data.sprites[item.name]).map(item => item.name)),
    []
  );
  assert.equal(data.marineMarvels.length, 8);
  assert.deepEqual(
    Array.from(data.marineMarvels.filter(name => !data.sprites[name])),
    []
  );
  assert.ok(data.additionalSprites["Battle Fish"].url);
  assert.ok(data.additionalSprites["Battle Fish"].fallback);
});

test("ChuckFresco and PrimerasCrypto image URLs have official-game fallbacks", () => {
  const context = { window: {} };
  vm.runInNewContext(fishing, context);
  const data = context.window.ALARMASFL_FISHING;
  for (const name of ["Anchovy", "Angelfish", "Barred Knifejaw"]) {
    assert.ok(data.sprites[name].url);
    assert.ok(data.sprites[name].fallback);
  }
  assert.ok(data.sprites["Anchovy"].url.includes("chuckfresco.com"));
  assert.ok(data.sprites["Barred Knifejaw"].url.includes("primerascripto.com"));
});

test("all fish sprite rows render with a fallback if the preferred image host fails", () => {
  assert.ok(app.includes("function fishingSpriteCell(fishName,additional=false)"));
  assert.ok(app.includes("this.dataset.fallback"));
  assert.ok(app.includes('tag(spriteCount+" sprites")'));
  assert.ok(app.includes('FISHING_DATA.marineMarvels.map(name=>\'<div class="fish-marvel-card">\''));
});


test("market page restores Android two-slot widget and six history periods", () => {
  assert.ok(app.includes('selectField("Espacio 1","priceWidgetItem1"'));
  assert.ok(app.includes('selectField("Espacio 2","priceWidgetItem2"'));
  assert.ok(app.includes('selectField("Período","priceWidgetPeriod",[["1h","1 hora"],["6h","6 horas"],["24h","24 horas"],["7d","7 días"],["30d","30 días"],["1y","1 año"]]'));
  assert.ok(app.includes('actionButton("Guardar configuración","save-market-widget"'));
  assert.ok(app.includes('actionButton("Actualizar precios ahora","refresh-market"'));
});

test("P2P widget reads verified current sale prices and never substitutes listing floor", () => {
  assert.match(app, /function p2pVerifiedPrice\(nameOrKey\)[\s\S]*?state\.priceFeed\?\.prices/);
  assert.match(app, /function currentMarketPrice\(market,nameOrKey\)[\s\S]*?p2pVerifiedPrice\(nameOrKey\)/);
  assert.match(app, /api\("\/v1\/prices\/history\?crop="/);
  assert.match(worker, /if \(url\.pathname === "\/v1\/prices\/history"\)/);
  assert.match(worker, /"1h": 3600/);
  assert.match(worker, /"6h": 21600/);
  assert.match(worker, /"24h": 86400/);
  assert.match(worker, /"7d": 604800/);
});

test("Sequence market parser, current quote and local chart snapshots are implemented", () => {
  assert.ok(app.includes("function sequenceItemsFromPayload(payload)"));
  assert.ok(app.includes("function sequencePrice(nameOrKey)"));
  assert.ok(app.includes("function recordSequencePriceSnapshots()"));
  assert.ok(app.includes("sequenceHistoryPoints"));
  assert.ok(app.includes("state.sequencePriceHistory"));
  assert.ok(app.includes("refreshSelectedMarket()"));
});

test("market refresh and local web polling follow the backend 5-minute cadence", () => {
  assert.ok(app.includes("function startMarketAutoRefresh()"));
  assert.ok(app.includes("5*60*1000"));
  assert.ok(app.includes("document.visibilityState"));
  assert.ok(app.includes('window.addEventListener("online",()=>{state.isOnline=true;refreshSelectedMarket();})'));
});

test("web market ROI calculator matches Android's fixed 12.5 percent sale commission", () => {
  assert.ok(app.includes('CORE.buySell({investment,buyPrice:buy,sellPrice:sell,feePercent:12.5})'));
  assert.ok(app.includes("Precio mínimo = precio de compra / (1 − 0,125)"));
  assert.ok(app.includes('metric("Rentabilidad"'));
});

test("market alarms support separate buy and sell thresholds, pause, trigger and re-arm", () => {
  assert.ok(app.includes('state.alarms.push({id:crypto.randomUUID(),item,market,kind:"buy",target:buy,enabled:true,armed:true})'));
  assert.ok(app.includes('state.alarms.push({id:crypto.randomUUID(),item,market,kind:"sell",target:sell,enabled:true,armed:true})'));
  assert.ok(app.includes("function checkMarketAlarms(market)"));
  assert.ok(app.includes("alarm.armed=false"));
  assert.ok(app.includes("alarm.armed=true"));
  assert.ok(app.includes('data-alarm-toggle="'));
  assert.ok(app.includes("function requestMarketNotifications()"));
  assert.ok(app.includes("function notifyMarketAlarm(alarm,price)"));
});


test("alarm item selector follows the selected market rather than the previous market", () => {
  assert.ok(app.includes("function syncAlarmItemOptions(market)"));
  assert.ok(app.includes('priceWidgetOptionRows(state.marketSource)'));
  assert.ok(app.includes("syncAlarmItemOptions(selected)"));
  assert.match(app, /function renderAlarms\(\)[\s\S]*?currentMarketPrice\(market,alarm\.item\)/);
});

test("Sequence widget selection is normalized before its local history snapshot is recorded", () => {
  const loadSequence = app.slice(app.indexOf("async function loadSequencePrices()"), app.indexOf("function refreshSelectedMarket()"));
  assert.ok(loadSequence.indexOf("ensurePriceWidgetDefaults();") < loadSequence.indexOf("recordSequencePriceSnapshots();"));
});


test("market screen keeps an independent current-price lookup for the selected source", () => {
  assert.ok(app.includes('card("Consultar precio actual"'));
  assert.ok(app.includes('selectField("Objeto","priceLookupItem"'));
  assert.ok(app.includes("function renderPriceLookup()"));
  assert.ok(app.includes("currentMarketPrice(state.marketSource,name)"));
});

test("Sequence parser matches Android recursive extraction for nested maps and arrays", () => {
  const guardStart = app.indexOf("function isPlausibleSequenceQuote(");
  const guardEnd = app.indexOf("\nfunction sequencePrice(", guardStart);
  const start = app.indexOf("function findSequenceNode");
  const end = app.indexOf("function recordSequencePriceSnapshots()", start);
  assert.ok(guardStart >= 0 && guardEnd > guardStart && start >= 0 && end > start);
  const parser = app.slice(guardStart, guardEnd) + "\n" + app.slice(start, end) + "\nthis.sequenceItemsFromPayload = sequenceItemsFromPayload;";
  const context = {
    number(value) {
      if (value === null || value === undefined) return null;
      const parsed = Number(String(value).trim().replace(",", "."));
      return Number.isFinite(parsed) ? parsed : null;
    },
    dedupeResourceItems(items) { return items; }
  };
  vm.runInNewContext(parser, context);
  const fromMap = context.sequenceItemsFromPayload({
    data: { seq: { prices: {
      Pepper: { price: "0.0123" },
      Blueberry: { floor: 0.045 },
      meta: { timestamp: 123456 }
    } } }
  });
  assert.deepEqual(Array.from(fromMap.map(item => [item.name, item.latest])), [
    ["Pepper", 0.0123],
    ["Blueberry", 0.045]
  ]);
  const fromArray = context.sequenceItemsFromPayload({
    data: { seq: { items: [
      { name: "Pepper", price: 0.02 },
      { name: "Blueberry", floor: 0.06 }
    ] } }
  });
  assert.deepEqual(Array.from(fromArray.map(item => [item.name, item.latest])), [
    ["Pepper", 0.02],
    ["Blueberry", 0.06]
  ]);
});

test("alarm market selector updates the same global source used by widget and auto refresh", () => {
  assert.ok(app.includes('state.marketSource=selected;writeLocal("sfl_market_source",selected)'));
  assert.ok(app.includes("syncAlarmItemOptions(selected)"));
  assert.ok(app.includes("refreshSelectedMarket()"));
  assert.ok(app.includes('if(target.checked)checkMarketAlarms(alarm.market||"p2p")'));
});

test("Sequence historical samples are retained for all quoted items, not only widget slots", () => {
  const start = app.indexOf("function recordSequencePriceSnapshots()");
  const end = app.indexOf("function ensurePriceWidgetDefaults()", start);
  const block = app.slice(start, end);
  assert.ok(block.includes("(state.sequenceItems||[]).forEach(item=>"));
  assert.ok(block.includes("state.sequencePriceHistory"));
  assert.ok(block.includes("points.length>3000"));
});


test("market widget is async and standalone price lookup stays synchronous", () => {
  assert.ok(app.includes("async function renderPriceWidget(){"));
  assert.ok(app.includes("function renderPriceLookup(){"));
});


test("resource item helper accepts string and object arguments without temporal-dead-zone errors", () => {
  const start = app.indexOf("function isResourceItem(nameOrItem,itemOverride=null){");
  const end = app.indexOf("function marketPrice(", start);
  assert.ok(start >= 0 && end > start);
  const helper = app.slice(start, end) + "\nthis.isResourceItem = isResourceItem;";
  const context = { state: { catalog: { tradeResources: ["Pepper", "Wood"] } } };
  vm.runInNewContext(helper, context);
  assert.equal(context.isResourceItem("Pepper"), true);
  assert.equal(context.isResourceItem({ name: "Wood" }), true);
  assert.equal(context.isResourceItem("Blueberry"), false);
});


test("market resources are classified into the agreed catalog-backed categories", () => {
  assert.ok(app.includes('["resource","Recursos",resources.length]'));
  assert.ok(app.includes('["collectibles","Coleccionables",collectionCounts.collectibles]'));
  assert.ok(app.includes('["wearables","Wearables",collectionCounts.wearables]'));
  assert.ok(app.includes("market-primary-tabs"));
  for (const value of [
    '["resource-cultivo","Cultivos"]',
    '["resource-fruta","Frutas"]',
    '["resource-invernadero","Invernadero"]',
    '["resource-animal","Productos animales"]',
    '["resource-material","Materiales"]',
    '["resource-otro","Otros recursos"]'
  ]) assert.ok(app.includes(value), "missing resource category " + value);
  const start = app.indexOf("const RESOURCE_CATEGORY_LABELS=");
  const end = app.indexOf("function marketPrice(", start);
  assert.ok(start >= 0 && end > start);
  const helpers = app.slice(start, end) + "\nthis.resourceCategoryForItem=resourceCategoryForItem;";
  const context = {
    state: { catalog: {
      tradeResources: ["Pepper","Blueberry","Grape","Milk","Wood","Honey","Saltwort","Crystal Leaf","Ruffroot","Heart leaf","Green Beetle"],
      resourceCategories: {
        Pepper: {category:"Cultivo",officialName:"Pepper"},
        Blueberry: {category:"Fruta",officialName:"Blueberry"},
        Grape: {category:"Invernadero",officialName:"Grape"},
        Milk: {category:"Animal",officialName:"Milk"},
        Wood: {category:"Material",officialName:"Wood"},
        Honey: {category:"Otro",officialName:"Honey"},
        Buffroot: {category:"Otro",officialName:"Ruffroot"},
        "Heart Leaf": {category:"Otro",officialName:"Heart leaf"},
        "Green Beetle": {category:"Otro",officialName:"Green Beetle"}
      }
    }}
  };
  vm.runInNewContext(helpers, context);
  for (const [name,category] of [
    ["Pepper","Cultivo"],["Blueberry","Fruta"],["Grape","Invernadero"],
    ["Milk","Animal"],["Wood","Material"],["Honey","Otro"],
    ["Saltwort","Cultivo"],["Crystal Leaf","Cultivo"],["Ruffroot","Otro"],["Heart leaf","Otro"]
  ]) assert.equal(context.resourceCategoryForItem(name), category, name);
  assert.ok(app.includes("function renderMarketCategoryFilters(source)"));
});

test("P2P and Sequence market rows both open the integrated historical graph", () => {
  assert.ok(app.includes('data-history="\'+esc(item.key)+\'"'));
  assert.ok(app.includes('data-sequence-history="\'+esc(item.name)+\'"'));
  assert.match(app, /function showSequenceHistory\(name\)/);
  assert.match(app, /function priceWidgetChart\(points,targets=\[\],range="24h"\)/);
  assert.match(app, /function renderHistoryChart\(points\)[\s\S]*?priceWidgetChart\(valid,\[\],\$\("#historyRange"\)/);
  assert.ok(app.includes("data-market-category"));
});


test("FLOWER values use the supplied token sprite and the offline shell caches it", () => {
  assert.ok(app.includes('const FLOWER_ICON_SRC = "./assets/flower-token.webp"'));
  assert.ok(app.includes('class="flower-currency"'));
  const sw = fs.readFileSync(path.join(root, "sw.js"), "utf8");
  assert.ok(sw.includes('"./assets/flower-token.webp"'));
  assert.match(app, /function addAudit\([\s\S]*?inputs:inputs\.map\(plain\)/);
});

test("all tradeable resources resolve a catalog-backed official image", () => {
  const catalog = JSON.parse(fs.readFileSync(path.join(root, "catalog.json"), "utf8"));
  const start = app.indexOf("function resourceInventoryId(");
  const end = app.indexOf("function marketItemImageUrl(", start);
  assert.ok(start >= 0 && end > start);
  const helpers = app.slice(start, end) + "\nthis.resourceImageUrl=resourceImageUrl;";
  const context = { state: { catalog } };
  vm.runInNewContext(helpers, context);
  assert.deepEqual(Array.from(catalog.tradeResources.filter(name => !context.resourceImageUrl(name))), []);
  assert.equal(context.resourceImageUrl("Pepper"), "https://sunflower-land.com/play/erc1155/images/262.webp");
  assert.ok(app.includes("marketItemCell(item)"));
});

test("resource P2P floors use the lowest verified unit price from Tradeable listings", () => {
  assert.ok(app.includes('/v1/marketplace/current?refresh=unit-floor-v3'));
  assert.ok(app.includes('/v1/prices/current?refresh=unit-floor-v3'));
  assert.match(worker, /const RESOURCE_ITEM_IDS = new Set\(/);
  assert.match(worker, /PRIORITY_RESOURCE_ITEM_IDS = new Set\(\[260, 261, 262, 263, 265\]\)/);
  assert.match(worker, /floorCalculationVersion === RESOURCE_FLOOR_CALCULATION_VERSION/);
  assert.match(worker, /resource_floor_calculation_version: RESOURCE_FLOOR_CALCULATION_VERSION/);
  assert.match(worker, /TRADEABLE_REQUEST_GAP_MS = 12000/);
  assert.match(worker, /const listingFloorRaw = tradeableResourceFloor\(payload\)/);
  assert.match(pricing, /const unitPrice = sfl \/ quantity/);
  assert.match(pricing, /unitPrice < cheapestUnitPrice/);
  assert.match(pricing, /const floorValue = getCaseInsensitive\(data, "floor"\)/);
  assert.match(pricing, /Tradeable no devolvió floor ni listings/);
  assert.match(pricing, /value\.floor === null \|\| \(floor !== null && floor > 0\)/);
  assert.match(app, /resourceFloorIsFresh\(item\)\?number\(item\.floor\):null/);
  assert.match(app, /floorCalculationVersion===2&&item\?\.floorVerified===true/);
  assert.match(app, /latest:item\.latest\?\?\(isResourceItem\(item\)\?null:byKey\[item\.name\]\?\?byKey\[item\.key\]\?\?null\)/);
  assert.ok(!app.includes('latest:item.latest??byKey[item.name]??byKey[item.key]??null'));
  const cheapest = { sfl: 800, quantity: 100000 };
  assert.equal(cheapest.sfl / cheapest.quantity, 0.008);
});


test("duplicate resources are collapsed by official inventory ID", () => {
  assert.match(app, /function resourceIdentityKey\(item\)/);
  assert.match(app, /function dedupeResourceItems\(items\)/);
  assert.match(app, /dedupeResourceItems\(state\.marketSource==="sequence"\?state\.sequenceItems:state\.marketItems\)/);
  assert.match(app, /const list=dedupeResourceItems\(items\|\|\[\]\)/);
  assert.match(worker, /const uniqueItems = new Map<string, MarketplaceItem>\(\)/);
  assert.match(worker, /const canonicalKey = isResourceItem \? "resources-" \+ nameParts\.itemId/);
  assert.match(worker, /TRADEABLE_COLLECTIONS = new Set\(\["collectibles", "wearables"/);
});

test("resource FLOWER reference prices use fresh per-unit floors, not old sales", () => {
  assert.match(worker, /function currentReferencePrice\(item: MarketplaceItem/);
  assert.match(worker, /item\.collection === "resources"/);
  assert.match(worker, /item\.floorVerified === true/);
  assert.match(worker, /resource floor per unit \/ latest completed sale in FLOWER/);
  assert.match(worker, /const currentColumn = isResource \? "floor" : "latest"/);
  assert.match(app, /FLOWER_REFERENCE_METRIC/);
  assert.match(app, /resourceFloorIsFresh\(item\)/);
});

test("Pepper quotes parsed as thousands of FLOWER are excluded", () => {
  assert.match(worker, /item\.name\.toLowerCase\(\) === "pepper" && listingFloorRaw !== null && listingFloorRaw > 1/);
  assert.match(app, /key!=="pepper"\|\|price<=1/);
  assert.match(app, /priceWarning:!valid/);
  const start = app.indexOf("function isPlausibleSequenceQuote(");
  const end = app.indexOf("\nfunction sequencePrice(", start);
  const context = {};
  vm.runInNewContext(app.slice(start,end)+"\nthis.check=isPlausibleSequenceQuote;",context);
  assert.equal(context.check("Pepper",2000),false);
  assert.equal(context.check("Pepper",0.008),true);
});

test("resource sprites use compact dimensions in web tables", () => {
  const css = fs.readFileSync(path.join(root, "styles.css"), "utf8");
  assert.match(css, /\.market-item-icon\{[^}]*width:20px;height:20px/);
  assert.match(css, /\.flower-token-icon\{width:12px;height:12px/);
});

test("cooking and crafting calculators can load official catalog recipes", () => {
  assert.match(app, /function bindRecipes\(\)/);
  assert.match(app, /recipe-load-official/);
  assert.match(app, /state\.petData\?\.recipes/);
  assert.match(app, /officialRecipe/);
});


test("crafting reference catalog contains all 48 objects and never invents unknown forms", () => {
  const data = JSON.parse(fs.readFileSync(path.join(root, "data/crafting-recipes.json"), "utf8"));
  assert.equal(data.schema, "alarmasfl-crafting-recipes-v1");
  assert.equal(data.recipeCount, 48);
  assert.equal(Object.keys(data.recipes).length, 48);
  assert.deepEqual(data.categories, { Dolls: 26, Ingredients: 14, Beds: 8 });
  for (const recipe of Object.values(data.recipes)) {
    assert.ok(recipe.name && recipe.category && recipe.ingredients);
    assert.ok(recipe.layout === null || (Array.isArray(recipe.layout) && recipe.layout.length === 9));
  }
  assert.equal(data.recipes["Solar Doll"].layout, null);
  assert.deepEqual(data.recipes["Solar Doll"].ingredients, {});
  assert.match(app, /async function loadCraftingData\(\)/);
  assert.match(app, /data-craft-load/);
  assert.match(app, /recipeByName\(name,"crafting"\)/);
  assert.match(app, /buyCost=!ingredients\.length\|\|missing\.length\?null/);
});

test("PrimerasCripto cooking parity module loads before the app and exposes boost controls", () => {
  const html = fs.readFileSync(path.join(root, "index.html"), "utf8");
  const sw = fs.readFileSync(path.join(root, "sw.js"), "utf8");
  const cookingIndex = html.indexOf('<script src="cooking.js?v=20261226-cooking-6"></script>');
  const appIndex = html.indexOf('<script src="app.js?v=20261229-production-full-parity-13"></script>');
  assert.ok(cookingIndex >= 0 && cookingIndex < appIndex);
  assert.ok(sw.includes('"./cooking.js?v=20261226-cooking-6"'));
  const module = fs.readFileSync(path.join(root, "cooking.js"), "utf8");
  for (const boost of ["Fiery Jackpot","Double Nom","Luna's Hat","Fast Feasts","Swift Sizzle","Giant Truffle","Swiss Whiskers","Port Bud"]) assert.ok(module.includes(boost));
  assert.match(app, /function cookingPage\(\)/);
  assert.match(app, /AlarmSFLCooking\?\.bind/);
});

test("cooking catalogue includes all five official cooking stations including Smoothie Shack", () => {
  assert.match(app, /\["Fire Pit","Kitchen","Bakery","Deli","Smoothie Shack"\]/);
  const data = JSON.parse(fs.readFileSync(path.join(root, "data/pets-and-recipes.json"), "utf8"));
  const counts = Object.values(data.recipes).reduce((result, recipe) => {
    result[recipe.building] = (result[recipe.building] || 0) + 1;
    return result;
  }, {});
  assert.equal(counts["Fire Pit"], 21);
  assert.equal(counts["Kitchen"], 29);
  assert.equal(counts["Bakery"], 18);
  assert.equal(counts["Deli"], 9);
  assert.equal(counts["Smoothie Shack"], 12);
  assert.match(sw, /\.\/data\/crafting-recipes\.json/);
  assert.match(sw, /alarmasfl-shell-v99/);
});


test("buildings catalogue covers 21 buildings with level requirements and separate currencies", () => {
  const data = JSON.parse(fs.readFileSync(path.join(root, "data/buildings-economy.json"), "utf8"));
  assert.equal(data.schema, "alarmasfl-buildings-economy-v1");
  assert.equal(data.buildings.length, 21);
  for (const building of data.buildings) {
    assert.ok(building.name && building.maxLevel === building.steps.length);
    for (let i = 0; i < building.steps.length; i++) {
      assert.equal(building.steps[i].level, i + 1);
      assert.ok(Number.isFinite(building.steps[i].coins));
      assert.ok(building.steps[i].materials && typeof building.steps[i].materials === "object");
    }
  }
  assert.equal(data.buildings.find(x => x.name === "Cave").routeBuildSeconds.Marble, 172800);
  assert.equal(data.composters.length, 3);
  assert.deepEqual(Object.keys(data.lavaWell.seasons).sort(), ["Autumn", "Spring", "Summer", "Winter"]);
  assert.equal(data.lavaWell.seasons.Winter.swimwearIngredients["Merino Wool"], 75);
  assert.match(app, /async function loadBuildingsData\(\)/);
  assert.match(app, /function renderBuildingLevelDetails\(\)/);
  assert.match(app, /action==="building-plan-calc"/);
  assert.match(app, /action==="composter-calc"/);
  assert.match(app, /action==="lava-calc"/);
  assert.match(sw, /\.\/data\/buildings-economy\.json/);
  assert.match(sw, /alarmasfl-shell-v99/);
  assert.match(app, /sw\.js\?v=20261229-production-full-parity-13/);
});


test("animal feeding preserves fractional servings while beetles remain whole P2P units", () => {
  assert.match(app, /const servings=xpRequired\/xp,total=servings\*quote\.price/);
  assert.match(app, /Math\.ceil\(xpRequired\/beetle\.xp\)/);
  assert.match(app, /const liveFeedPrice=stage\?marketBuyPrice\(stage\.food\):null/);
  assert.match(app, /Floor P2P actual/);
  assert.match(app, /Coste de referencia guardado/);
  assert.match(sw, /alarmasfl-shell-v99/);
  assert.match(app, /sw\.js\?v=20261229-production-full-parity-13/);
});


test("production catalogue has official crop, fruit and greenhouse growth metadata", () => {
  const data = JSON.parse(fs.readFileSync(path.join(root, "data/production-catalog.json"), "utf8"));
  assert.equal(data.schema, "alarmasfl-production-catalog-v1");
  assert.equal(data.crops.length, 25);
  assert.equal(data.fruits.length, 9);
  assert.equal(data.greenhouse.length, 3);
  const potato = data.crops.find(item => item.name === "Potato");
  assert.equal(potato.growthSeconds, 300);
  assert.equal(potato.harvestCyclesPerDay, 288);
  const barley = data.crops.find(item => item.name === "Barley");
  assert.equal(barley.growthSeconds, 172800);
  assert.equal(barley.harvestCyclesPerDay, 0);
  const banana = data.fruits.find(item => item.name === "Banana");
  assert.equal(banana.seedName, "Banana Plant");
  assert.equal(banana.expectedHarvestsPerPlant, 4);
  const grape = data.greenhouse.find(item => item.name === "Grape");
  assert.equal(grape.growthSeconds, 43200);
  assert.match(app, /function productionEconomy\(item,harvests,plots,seedRate,projectedUnits=null,projectedSeeds=null\)/);
  assert.match(app, /marketPrice\(item\.name\)/);
  assert.match(app, /marketBuyPrice\(item\.seedName\)/);
  assert.match(app, /const profileAvailable=!!farmObject\(\)/);
  assert.match(app, /seedReplacementCost/);
  assert.match(app, /economicMargin/);
  assert.match(app, /cashResult/);
  assert.match(app, /navigator\.serviceWorker\.register\("\.\/sw\.js\?v=20261229-production-full-parity-13"\)/);
  assert.match(app, /async function loadProductionData\(\)/);
  assert.match(app, /function cropMachineProductionCard\(\)/);
  assert.match(sw, /\.\/data\/production-catalog\.json/);
  assert.match(sw, /alarmasfl-shell-v99/);
  assert.match(app, /sw\.js\?v=20261229-production-full-parity-13/);
});


test("production economy distinguishes unknown inventory, cash spend and full replacement value", () => {
  assert.match(app, /const profileAvailable=!!farmObject\(\)/);
  assert.match(app, /const stock=profileAvailable\?inventoryAmount\(farmInventory\(\)\[item\.seedName\]\):null/);
  assert.match(app, /const seedFromStock=stock===null\?null:/);
  assert.match(app, /const seedReplacementCost=seedFloor!==null\?seedRequired\*seedFloor:null/);
  assert.match(app, /const cashResult=netRevenue!==null&&seedCashCost!==null\?netRevenue-seedCashCost:null/);
  assert.match(app, /const economicMargin=netRevenue!==null&&seedReplacementCost!==null\?netRevenue-seedReplacementCost:null/);
  assert.match(app, /function auditCrop\(name\)/);
});


test("Aging Shed official catalogue includes 38 fish, active fermentation variants and historical-only recipes", () => {
  const data = JSON.parse(fs.readFileSync(path.join(root, "data/aging-shed.json"), "utf8"));
  assert.equal(data.schema, "alarmasfl-aging-shed-v1");
  assert.equal(data.fish.length, 38);
  assert.equal(data.fermentation.startable.length, 171);
  assert.equal(data.fermentation.legacy.length, 108);
  assert.equal(data.spiceRack.startable.length, 4);
  assert.equal(data.spiceRack.legacy.length, 2);
  assert.equal(data.fish.find(x => x.name === "Whale Shark").baseXP, 1370);
  assert.equal(data.fish.find(x => x.name === "Whale Shark").agedXP, 6850);
  assert.equal(data.fish.find(x => x.name === "Whale Shark").primeAgedXP, 8905);
  assert.equal(data.fermentation.startable.find(x => x.name === "Pickled Radish").durationSeconds, 3600);
  assert.equal(data.fermentation.legacy.find(x => x.name === "Pickled Cabbage").startable, false);
  assert.equal(data.spiceRack.startable.find(x => x.name === "Truffle Seasoning").outputs["Truffle Seasoning"], 5);
  assert.match(app, /async function loadAgingShedData\(\)/);
  assert.match(app, /action==="aging-rack-calc"/);
  assert.match(app, /action==="aging-fermentation-calc"/);
  assert.match(app, /action==="aging-spice-calc"/);
  assert.match(app, /getPrimeAgedChance|primeChance/);
  assert.match(sw, /\.\/data\/aging-shed\.json/);
  assert.match(sw, /alarmasfl-shell-v99/);
  assert.match(app, /sw\.js\?v=20261229-production-full-parity-13/);
});


test("resource nodes price consumed tool use, material recipes and Coins separately", () => {
  assert.match(app, /function nodeToolUseFactor\(item,scenario\)/);
  assert.match(app, /scenario\.foremanBeaver\?0:scenario\.logger\?0\.5:1/);
  assert.match(app, /item\.name==="Stone"&&scenario\.quarry/);
  assert.match(app, /item\.name==="Crimstone"&&scenario\.crimstoneSpikes/);
  assert.match(app, /const coinsPerTool=item\.coins\*effects\.toolCoinMultiplier/);
  assert.match(app, /const coins=missingTools===null\?null:missingTools\*coinsPerTool/);
  assert.match(app, /cashBeforeCoins/);
  assert.match(app, /Coins de tienda/);
  assert.match(app, /navigator\.serviceWorker\.register\("\.\/sw\.js\?v=20261229-production-full-parity-13"\)/);
  assert.match(sw, /alarmasfl-shell-v99/);
});


test("node tool costs remain pending when farm inventory is unknown rather than assuming every tool is missing", () => {
  assert.match(app, /const recipe=effects\.recipeOverride\|\|item\.recipe/);
  assert.match(app, /const buy=recipe\.length===0\?zeroCost:missingTools===null\?pendingCost/);
  assert.match(app, /const full=recipe\.length===0\?zeroCost:requiredTools===null\?pendingCost/);
  assert.match(app, /const ownedTools=inventoryKnown\?inventoryAmount\(scenario\.inventory\[item\.tool\]\):null/);
  assert.match(app, /const coinsPerTool=item\.coins\*effects\.toolCoinMultiplier/);
  assert.match(app, /const coins=missingTools===null\?null:missingTools\*coinsPerTool/);
});


test("expansion catalogue has current island caps, legacy rows and ascension formulas", () => {
  const data = JSON.parse(fs.readFileSync(path.join(root, "data/expansion-requirements.json"), "utf8"));
  assert.equal(data.schema, "alarmasfl-expansion-requirements-v1");
  assert.equal(data.staticRows.length, 82);
  assert.equal(data.staticRows.filter(x => x.active).length, 64);
  assert.deepEqual(data.islandCaps, { basic: 9, spring: 16, desert: 25, volcano: 30 });
  assert.equal(data.staticRows.find(x => x.island === "basic" && x.expansion === 4).resources.Wood, 3);
  assert.equal(data.staticRows.find(x => x.island === "spring" && x.expansion === 7).resources.Gem, 15);
  assert.equal(data.staticRows.find(x => x.island === "desert" && x.expansion === 11).resources.Gem, 45);
  assert.equal(data.staticRows.find(x => x.island === "volcano" && x.expansion === 10).resources.Obsidian, 1);
  assert.equal(data.staticRows.find(x => x.island === "basic" && x.expansion === 10).legacyOnly, true);
  assert.equal(data.ascension.firstExpansion, 31);
  assert.equal(data.ascension.lastExpansion, 42);
  assert.equal(data.ascension.secondsPerLocalExpansion, 25200);
  assert.deepEqual(data.ascension.levelGates, [1,4,8,12,16,20,24,28,32,36,40,45]);
  assert.match(app, /function expansionRequirement\(island,expansion,ascension\)/);
  assert.match(app, /function expansionApplyModifiers\(requirement,mods\)/);
  assert.match(app, /function expansionCalculate\(\)/);
  assert.match(app, /action==="expansion-plan-calc"/);
  assert.match(app, /async function loadExpansionsData\(\)/);
  assert.match(sw, /\.\/data\/expansion-requirements\.json/);
  assert.match(sw, /alarmasfl-shell-v99/);
  assert.match(app, /navigator\.serviceWorker\.register\("\.\/sw\.js\?v=20261229-production-full-parity-13"\)/);
});


test("island-upgrade transitions are separate and scale ascension costs by target ascension", () => {
  const data = JSON.parse(fs.readFileSync(path.join(root, "data/expansion-requirements.json"), "utf8"));
  assert.equal(data.islandUpgrades.length, 9);
  assert.deepEqual(data.islandUpgrades.find(x => x.from === "basic"), {
    from: "basic", to: "spring", requiredExpansions: 9, items: { Gold: 10 }, coins: 0, dynamicAscensionCost: false
  });
  assert.equal(data.islandUpgrades.find(x => x.from === "spring").items.Crimstone, 20);
  assert.equal(data.islandUpgrades.find(x => x.from === "desert").items.Oil, 200);
  assert.equal(data.ascensionUpgradeCost.baseItems.Crimstone, 30);
  assert.equal(data.ascensionUpgradeCost.baseItems.Oil, 50);
  assert.equal(data.ascensionUpgradeCost.baseItems.Obsidian, 3);
  assert.equal(data.ascensionUpgradeCost.baseCoins, 5000);
  assert.equal(data.ascensionUpgradeCost.multiplier, 1.4);
  assert.match(app, /function expansionUpgradeRequirements\(island,ascension\)/);
  assert.match(app, /action==="expansion-upgrade-calc"/);
  assert.match(app, /function expansionUpgradePreview\(\)/);
  assert.match(app, /function expansionUpgradeCalculate\(\)/);
});


test("Aging Shed queue display and finish projection account for occupied rack slots", () => {
  assert.match(app, /function agingQueueStats\(queue,level\)/);
  assert.match(app, /function agingQueuePanel\(queue,kind\)/);
  assert.match(app, /function agingQueueForecast\(queue,level,batches,durationSeconds\)/);
  assert.match(app, /const totalTime=forecast\.finishSeconds/);
  assert.match(app, /agingQueuePanel\(agingQueue,"aging"\)/);
  assert.match(app, /agingQueuePanel\(fermentationQueue,"fermentation"\)/);
  assert.match(app, /agingQueuePanel\(spiceQueue,"spice"\)/);
  assert.match(app, /navigator\.serviceWorker\.register\("\.\/sw\.js\?v=20261229-production-full-parity-13"\)/);
  assert.match(sw, /alarmasfl-shell-v99/);
});


test("flower planting planner uses official seasonal seeds, deterministic crossbreed requirements and discoveries", () => {
  const data = JSON.parse(fs.readFileSync(path.join(root, "data/flower-breeding.json"), "utf8"));
  assert.equal(data.schema, "alarmasfl-flower-breeding-v1");
  assert.equal(data.seeds.length, 7);
  assert.equal(data.flowers.length, 53);
  assert.equal(data.seeds.find(x => x.name === "Sunpetal Seed").plantSeconds, 86400);
  assert.equal(data.seeds.find(x => x.name === "Bloom Seed").plantSeconds, 172800);
  assert.equal(data.seeds.find(x => x.name === "Lily Seed").plantSeconds, 432000);
  assert.equal(data.seeds.find(x => x.name === "Edelweiss Seed").crossbreedAmounts.Rhubarb, 25);
  assert.equal(data.seeds.find(x => x.name === "Sunpetal Seed").crossbreedAmounts.Sunflower, 50);
  assert.equal(data.seasons.spring.includes("Sunpetal Seed"), true);
  assert.equal(data.seasons.summer.includes("Gladiolus Seed"), true);
  assert.equal(data.seasons.winter.includes("Edelweiss Seed"), true);
  assert.equal(data.boosts.guaranteedHarvest.legendaryShrine, 1);
  assert.match(app, /async function loadFlowerRulesData\(\)/);
  assert.match(app, /function flowerPlanResult\(\)/);
  assert.match(app, /function calculateFlowerPlan\(\)/);
  assert.match(app, /action==="flower-plan-calc"/);
  assert.match(app, /flowerPlanDiscovery\(seedName,crossbreed,state\)/);
  assert.match(sw, /\.\/data\/flower-breeding\.json/);
  assert.match(sw, /alarmasfl-shell-v99/);
  assert.match(app, /navigator\.serviceWorker\.register\("\.\/sw\.js\?v=20261229-production-full-parity-13"\)/);
});


test("map parser understands nested building placements, flower beds and greenhouse pots", () => {
  assert.match(app, /function collectPlaced\(farm\)/);
  assert.match(app, /farm\?\.flowers\?\.flowerBeds/);
  assert.match(app, /farm\?\.greenhouse\?\.pots/);
  assert.match(app, /raw\.coordinates/);
  assert.match(app, /function renderFarmMap\(\)/);
  assert.match(app, /data-map-cell/);
  assert.match(app, /function bindMap\(\)/);
  assert.match(app, /MAP_ITEMS\.length/);
  assert.match(app, /navigator\.serviceWorker\.register\("\.\/sw\.js\?v=20261229-production-full-parity-13"\)/);
  assert.match(sw, /alarmasfl-shell-v99/);
});


test("overview distinguishes partial gross/net inventory valuation and profile-based milestones", () => {
  assert.match(app, /function overviewPage\(\)/);
  assert.match(app, /netRows=rows\.filter\(row=>row\.net!==null\)/);
  assert.match(app, /Valor bruto parcial/);
  assert.match(app, /Valor neto parcial/);
  assert.match(app, /Reposición parcial/);
  assert.match(app, /const nextLand=landCount!==null&&cap!==null&&landCount<cap\?landCount\+1:null/);
  assert.match(app, /Siguiente hito detectado/);
  assert.match(app, /Un perfil desconectado no se considera una granja vacía/);
  assert.match(app, /navigator\.serviceWorker\.register\("\.\/sw\.js\?v=20261229-production-full-parity-13"\)/);
  assert.match(sw, /alarmasfl-shell-v99/);
});


test("guide next-step planner reads official expansions and preserves unknown land counts", () => {
  assert.match(app, /function guideExpansionProfileCount\(farm\)/);
  assert.match(app, /function renderGuideProgression\(\)/);
  assert.match(app, /expansionRequirement\(island,current\+1,ascension\)/);
  assert.match(app, /expansionUpgradeRequirements\(island,ascension\)/);
  assert.match(app, /function guideNormalizeIsland\(value\)/);
  assert.match(app, /guideExpansionCount/);
  assert.match(app, /no se inventa un valor/i);
  assert.match(app, /if\(value\("guideExpansionCount"\)!==null\)writeLocal\("sfl_guide_expansion_count"/);
  assert.match(sw, /alarmasfl-shell-v99/);
  assert.match(app, /navigator\.serviceWorker\.register\("\.\/sw\.js\?v=20261229-production-full-parity-13"\)/);
});


test("global excavation probabilities count all compatible logical boards in constrained components", () => {
  const result = coreApi.analyzeDigging(1, 3, ["unknown", "crab", "unknown"]);
  assert.equal(result.status, "ok");
  assert.equal(result.probabilityStatus, "exact");
  assert.equal(result.components.length, 1);
  assert.equal(result.components[0].models, 3);
  assert.ok(Math.abs(result.probabilities[0] - 2 / 3) < 1e-12);
  assert.ok(Math.abs(result.probabilities[2] - 2 / 3) < 1e-12);
  assert.deepEqual(result.safe, []);
  assert.deepEqual(result.treasure, []);
});

test("sand clues prove neighbouring cells safe and unconstrained cells get no fabricated probability", () => {
  const sand = coreApi.analyzeDigging(1, 3, ["unknown", "sand", "unknown"]);
  assert.equal(sand.probabilities[0], 0);
  assert.equal(sand.probabilities[2], 0);
  assert.deepEqual(sand.safe, [0, 2]);
  const open = coreApi.analyzeDigging(1, 1, ["unknown"]);
  assert.equal(open.probabilities[0], null);
  assert.deepEqual(open.unconstrained, [0]);
  assert.equal(open.probabilityStatus, "unavailable");
});

test("excavation analysis bounds recursive search and labels probability assumptions", () => {
  const result = coreApi.analyzeDigging(1, 3, ["unknown", "crab", "unknown"], 1000);
  assert.equal(result.probabilityStatus, "exact");
  assert.match(core, /function analyzeDigging\(rows,cols,board,maxSearchNodes=100000\)/);
  assert.match(app, /CORE\.analyzeDigging\(/);
  assert.match(app, /Probabilidad lógica de tesoro/);
  assert.match(app, /no son tasas oficiales/);
});


test("official announcements sort by publish date and only classify expiry when source publishes dates", () => {
  assert.match(app, /function announcementPublishedAt\(item\)/);
  assert.match(app, /function announcementEndAt\(item\)/);
  assert.match(app, /if\(ends!==null&&ends\.getTime\(\)<now\)return "Finalizado"/);
  assert.match(app, /if\(ends!==null&&ends\.getTime\(\)>=now\)return "Vigente"/);
  assert.match(app, /return "Fin no publicada"/);
  assert.match(app, /function announcementSourceUrl\(item\)/);
  assert.match(app, /\.sort\(\(a,b\)=>\(b\.published\?\.getTime\(\)\?\?-Infinity\)/);
  assert.match(app, /renderAnnouncements\(data\)/);
  assert.match(sw, /alarmasfl-shell-v99/);
  assert.match(app, /navigator\.serviceWorker\.register\("\.\/sw\.js\?v=20261229-production-full-parity-13"\)/);
});


test("official chapter calendar covers all 16 chapters and current Cave Dwellers dates/tickets", () => {
  const data = JSON.parse(fs.readFileSync(path.join(root, "data/chapter-calendar.json"), "utf8"));
  assert.equal(data.schema, "alarmasfl-chapter-calendar-v1");
  assert.equal(data.chapters.length, 16);
  const cave = data.chapters.find(item => item.name === "Cave Dwellers");
  assert.equal(cave.start, "2026-11-02T00:00:00.000Z");
  assert.equal(cave.tasksBegin, "2026-11-09T00:00:00.000Z");
  assert.equal(cave.end, "2027-02-01T00:00:00.000Z");
  assert.equal(cave.ticket, "Duende Cap");
  assert.equal(cave.raffleTicket, "Cave Dwellers Raffle Ticket");
  assert.equal(cave.artefact, "Clover Coin");
  assert.equal(cave.marvelFish, "Manatee");
  assert.equal(data.chapters.filter(item => item.raffleTicket).length, 5);
  assert.match(app, /function chapterCalendarSnapshot\(\)/);
  assert.match(app, /function chapterCalendarCard\(\)/);
  assert.match(app, /async function loadChapterCalendar\(\)/);
  assert.match(app, /await loadChapterCalendar\(\)/);
  assert.match(sw, /\.\/data\/chapter-calendar\.json/);
  assert.match(sw, /alarmasfl-shell-v99/);
  assert.match(app, /navigator\.serviceWorker\.register\("\.\/sw\.js\?v=20261229-production-full-parity-13"\)/);
});


test("faction economy catalogue includes official Eldric prices and bonus-week top-100 prizes", () => {
  const data = JSON.parse(fs.readFileSync(path.join(root, "data/faction-economy.json"), "utf8"));
  assert.equal(data.schema, "alarmasfl-faction-economy-v1");
  assert.equal(data.shopItems.length, 85);
  assert.equal(data.factions.length, 4);
  assert.equal(data.competition.weeklyPrizeTables.standard["1"].items.Mark, 10000);
  assert.equal(data.competition.weeklyPrizeTables.bonus["1"].items["Luxury Key"], 20);
  assert.equal(data.competition.weeklyPrizeTables.bonus["11"].items["Rare Key"], 3);
  assert.equal(data.competition.weeklyPrizeTables.bonus["26"].items["Treasure Key"], 5);
  assert.equal(data.competition.bonusWeeks.includes("2026-12-21"), true);
  assert.match(app, /async function loadFactionEconomyData\(\)/);
  assert.match(app, /function factionShopOptions\(faction,type,search\)/);
  assert.match(app, /action==="faction-shop-calc"/);
  assert.match(app, /factionWeeklyPrize\(rank,bonus\)/);
  assert.match(sw, /\.\/data\/faction-economy\.json/);
  assert.match(sw, /alarmasfl-shell-v99/);
  assert.match(app, /navigator\.serviceWorker\.register\("\.\/sw\.js\?v=20261229-production-full-parity-13"\)/);
});


test("auction page normalizes community lots, filters by state and does not invent active state without end date", () => {
  assert.match(app, /function auctionExtractRows\(data\)/);
  assert.match(app, /function auctionRecordStatus\(item,now=Date\.now\(\)\)/);
  assert.match(app, /if\(start&&start\.getTime\(\)<=now&&!end\)return "Fin no publicada"/);
  assert.match(app, /if\(start&&start\.getTime\(\)<=now&&end&&end\.getTime\(\)>=now\)return "En curso"/);
  assert.match(app, /function renderAuctionsAdvanced\(\)/);
  assert.match(app, /auctionStatusFilter/);
  assert.match(app, /function bindAuctionsAdvanced\(\)/);
  assert.match(sw, /alarmasfl-shell-v99/);
  assert.match(app, /navigator\.serviceWorker\.register\("\.\/sw\.js\?v=20261229-production-full-parity-13"\)/);
});


test("statistics page reports real P2P coverage and only values inventory with available prices and fees", () => {
  assert.match(app, /function statisticsPage\(\)/);
  assert.match(app, /floorCount=named\.filter\(x=>marketBuyPrice\(x\.name\)!==null\)\.length/);
  assert.match(app, /saleCount=named\.filter\(x=>marketPrice\(x\.name\)!==null\)\.length/);
  assert.match(app, /const net=CORE\.inventoryValue\(quantity,price,fee\)/);
  assert.match(app, /missingFees=inventoryRows\.filter/);
  assert.match(app, /"Artículos de Eldric"/);
  assert.match(sw, /alarmasfl-shell-v99/);
  assert.match(app, /navigator\.serviceWorker\.register\("\.\/sw\.js\?v=20261229-production-full-parity-13"\)/);
});


test("auction payload normalizer unwraps common Community API containers and keeps the raw response", () => {
  assert.match(app, /data\?\.auctions,data\?\.lots,data\?\.auctionLots/);
  assert.match(app, /AUCTION_DATA_PAYLOAD=data/);
  assert.match(app, /function auctionDateText\(date\)/);
  assert.match(app, /function auctionStatusFilterKey\(status\)/);
});


test("official shops catalogue includes 44 seeds, 11 workbench tools, treasure tools and NPC Gem restock rules", () => {
  const data = JSON.parse(fs.readFileSync(path.join(root, "data/shop-catalog.json"), "utf8"));
  assert.equal(data.schema, "alarmasfl-shop-catalog-v1");
  assert.equal(data.items.length, 57);
  assert.equal(data.items.filter(x => ["crop","fruit","flower","greenhouse_crop","greenhouse_fruit"].includes(x.category)).length, 44);
  assert.equal(data.items.filter(x => x.category === "workbench_tool").length, 11);
  assert.equal(data.items.filter(x => x.category === "treasure_tool").length, 2);
  assert.equal(data.items.find(x => x.name === "Sunflower Seed").baseStock, 800);
  assert.equal(data.items.find(x => x.name === "Axe").baseStock, 200);
  assert.equal(data.items.find(x => x.name === "Sand Shovel").baseStock, 125);
  assert.equal(data.items.find(x => x.name === "Oil Drill").ingredientVariants.oilRigRanks[0].ingredients.Wool, 20);
  assert.equal(data.restockRules.find(x => x.npc === "Betty").gemCost, 15);
  assert.equal(data.restockRules.find(x => x.npc === "Blacksmith").gemCost, 10);
  assert.equal(data.restockRules.find(x => x.npc === "Jafar").gemCost, 5);
  assert.equal(data.dailyRestockReference["Axe"], 50);
  assert.match(app, /async function loadShopCatalog\(\)/);
  assert.match(app, /function shopPurchaseQuote\(item,quantity\)/);
  assert.match(app, /function calculateShopPurchase\(\)/);
  assert.match(app, /shopLiveStock\(item\)/);
  assert.match(app, /action==="shop-calc"/);
  assert.match(sw, /\.\/data\/shop-catalog\.json/);
  assert.match(sw, /alarmasfl-shell-v99/);
  assert.match(app, /navigator\.serviceWorker\.register\("\.\/sw\.js\?v=20261229-production-full-parity-13"\)/);
});


test("chest rewards catalogue includes official weighted pools and reward boxes", () => {
  const data = JSON.parse(fs.readFileSync(path.join(root, "data/chest-rewards.json"), "utf8"));
  assert.equal(data.schema, "alarmasfl-chest-rewards-v1");
  assert.equal(data.bbToGemRatio, 20);
  assert.equal(Object.keys(data.miningChests).length, 11);
  assert.equal(Object.keys(data.rewardBoxes).length, 19);
  assert.equal(data.miningChests["Basic Chest"].length, 20);
  assert.equal(data.miningChests["Rare Chest"].length, 21);
  assert.equal(data.miningChests["Luxury Chest"].length, 17);
  assert.equal(data.miningChests["Luxury Chest"].find(x => x.wearables?.["Fish Trap"])?.weighting, 4500);
  assert.equal(data.rewardBoxes["Weekly Mega Box"].filter(x => x.vip).length, 4);
  assert.equal(data.rewardBoxes["Pet Egg"].length, 21);
  assert.match(app, /async function loadChestRewardsData\(\)/);
  assert.match(app, /function chestExpectedValue\(pool,rows,openCount,entryCost\)/);
  assert.match(app, /function renderChestExpected\(\)/);
  assert.match(app, /action==="chest-calc"/);
  assert.match(app, /pool.name==="Pet Egg"/);
  assert.match(app, /pool.name==="Weekly Mega Box"/);
  assert.match(sw, /\.\/data\/chest-rewards\.json/);
  assert.match(sw, /alarmasfl-shell-v99/);
  assert.match(app, /navigator\.serviceWorker\.register\("\.\/sw\.js\?v=20261229-production-full-parity-13"\)/);
});


test("animal roster and pet metadata use the official farm profile schema and capacity rules", () => {
  assert.ok(app.includes("function farmHasActiveCollectible(name,farm=farmObject())"));
  assert.ok(app.includes("function animalBuildingCapacity(animal,building,farm)"));
  assert.ok(app.includes("const pigpenCapacity={1:3,2:6,3:9}"));
  assert.ok(app.includes("const baseCapacity=animal.key==="));
  assert.ok(app.includes('capacityBoosts.push("Chicken Coop +"+capacityBonus)'));
  assert.ok(app.includes('capacityBoosts.push("Barn Blueprint +"+capacityBonus)'));
  assert.ok(app.includes("const commonSource=farm?.pets?.common||{};"));
  assert.ok(app.includes("const nftsSource=farm?.pets?.nfts||{};"));
  assert.ok(app.includes("const placementSource=farm?.petHouse?.pets||{},placements={};"));
  assert.ok(app.includes("petHouse.pets solo registra las colocaciones"));
  assert.ok(sw.includes('const CACHE_NAME = "alarmasfl-shell-v99";'));
  assert.ok(app.includes('navigator.serviceWorker.register("./sw.js?v=20261229-production-full-parity-13")'));
});

test("pet feeding planner reuses the unified common and NFT roster and shows Pet House placement state", () => {
  assert.match(app, /function farmPetRoster\(farm=farmObject\(\)\)/);
  assert.match(app, /const knownNames=new Set\(common\.map\(pet=>pet\.name\)\)/);
  assert.match(app, /function petFarmList\(\)/);
  assert.match(app, /const roster=farmPetRoster\(farm\),rows=\[\]/);
  assert.match(app, /for\(const pet of roster\.common\)/);
  assert.match(app, /for\(const pet of roster\.nfts\)/);
  assert.match(app, /pet\.placedCount\?tag\("Colocada/);
  assert.match(app, /data-pet-id=/);
  assert.match(app, /data-pet-import=/);
});

test("pet planner cache revision is updated for unified roster imports", () => {
  assert.ok(sw.includes('const CACHE_NAME = "alarmasfl-shell-v99";'));
  assert.ok(app.includes('navigator.serviceWorker.register("./sw.js?v=20261229-production-full-parity-13")'));
});

test("collectible profile view reads official placement locations and temporary expiry rules", () => {
  const data = JSON.parse(fs.readFileSync(path.join(root, "data/collectible-lifecycle.json"), "utf8"));
  assert.equal(data.schema, "alarmasfl-collectible-lifecycle-v1");
  assert.equal(Object.keys(data.cooldownsMs).length, 25);
  assert.equal(data.cooldownsMs["Blossom Hourglass"], 43200000);
  assert.equal(data.cooldownsMs["Legendary Shrine"], 86400000);
  assert.equal(data.cooldownsMs["Trading Shrine"], 2592000000);
  assert.deepEqual(data.locations, ["farm","home","interior.ground","interior.level_one"]);
  assert.match(app, /function collectibleProfilePlacements\(farm=farmObject\(\)\)/);
  assert.match(app, /function renderCollectiblePlacements\(\)/);
  assert.match(app, /createdAt\+cooldownMs\+extendedMs/);
  assert.match(app, /readyAt!==null&&readyAt>now/);
  assert.match(app, /function loadCollectibleLifecycle\(\)/);
  assert.match(sw, /\.\/data\/collectible-lifecycle\.json/);
  assert.match(sw, /alarmasfl-shell-v99/);
  assert.match(app, /navigator\.serviceWorker\.register\("\.\/sw\.js\?v=20261229-production-full-parity-13"\)/);
});

test("map parser includes profile collectibles, interiors, Buds and pets without inventing coordinates", () => {
  assert.match(app, /const MAP_GROUP_LABELS=\{/);
  assert.match(app, /\["collectibles",farm\?\.collectibles\]/);
  assert.match(app, /\["homeCollectibles",farm\?\.home\?\.collectibles\]/);
  assert.match(app, /\["interiorGround",farm\?\.interior\?\.ground\?\.collectibles\]/);
  assert.match(app, /\["interiorLevelOne",farm\?\.interior\?\.level_one\?\.collectibles\]/);
  assert.match(app, /\["buds",farm\?\.buds\]/);
  assert.match(app, /\["petHousePets",farm\?\.petHouse\?\.pets\]/);
  assert.match(app, /\["petNfts",farm\?\.pets\?\.nfts\]/);
  assert.match(app, /const positionOf=\(raw,obj\)=>/);
  assert.match(app, /if\(position\)/);
  assert.match(sw, /alarmasfl-shell-v99/);
  assert.match(app, /navigator\.serviceWorker\.register\("\.\/sw\.js\?v=20261229-production-full-parity-13"\)/);
});

test("simulator lists live profile skills and official numerical rankEffects/rankFields by tree", () => {
  assert.ok(app.includes("function simulatorFarmSkillRank(skill)"));
  assert.ok(app.includes("function simulatorRankEffect(skill,rank)"));
  assert.ok(app.includes('if(Array.isArray(skill.rankEffects))return skill.rankEffects[idx]??null;'));
  assert.ok(app.includes('if(skill.rankFields&&typeof skill.rankFields==="object")'));
  assert.ok(app.includes("function simulatorProfileSkills(tree)"));
  assert.ok(app.includes("function simulatorEffectGroups(skills)"));
  assert.ok(app.includes("function simulatorProfileSkillPanel()"));
  assert.match(app,/if\(state\.page==="simulator"\)bindSimulatorSkills\(\);/);
  assert.ok(sw.includes('const CACHE_NAME = "alarmasfl-shell-v99";'));
  assert.ok(app.includes('navigator.serviceWorker.register("./sw.js?v=20261229-production-full-parity-13")'));
});

test("PrimerasCripto fishing parity contains 63 fish entries, 18 map records and 38 XP rows", () => {
  const context = { window: {} };
  vm.runInNewContext(fishing, context);
  const data = context.window.ALARMASFL_FISHING;
  assert.equal(data.fish.length + data.parity.pastFish.length + data.marineMarvels.length, 63);
  assert.equal(data.parity.maps.length, 18);
  assert.equal(data.parity.xpFish.length, 38);
  assert.equal(data.parity.crustaceans.length, 16);
  assert.equal(data.parity.codex.length, 8);
  assert.equal(data.parity.fishMarket.length, 4);
});


test("Pumpkin Pete catalogue contains all 45 missions and renders P2P-only reward comparisons", () => {
  assert.equal(pete.length, 45);
  assert.ok(pete.every(mission => mission.name && mission.question && Array.isArray(mission.options) && mission.options.length >= 2));
  assert.ok(pete.some(mission => mission.name === "Mystic Well"));
  assert.ok(pete.some(mission => mission.name === "Wishing Well"));
  assert.match(app, /function peteRewardQuote\(rewards\)/);
  assert.match(app, /function renderPeteMissions\(\)/);
  assert.match(app, /function bindPeteMissions\(\)/);
  assert.match(app, /marketPrice\(name\),fee=currentFee\(name\)/);
  assert.match(app, /const best=allPriced\?Math\.max/);
  assert.match(app, /Valor P2P pendiente/);
  assert.match(app, /if\(state\.page==="pumpkin-pete-quests"\)bindPeteMissions\(\)/);
  assert.match(sw, /\.\/data\/pumpkin-pete-missions\.json/);
  assert.match(sw, /alarmasfl-shell-v99/);
});

test("beetle feed planner applies Chonky Feed and Mud but not Pig Onesie",()=>{
 assert.match(app,/const xpMultiplier=whole\?effects\.chonkyFeedXpMultiplier\*effects\.mudXpMultiplier/);
 assert.match(app,/chonkyFeedXpMultiplier:1/);
});

test("Fish Market labels fixed fish ingredient costs accurately",()=>{
 assert.match(app,/Coste de ingredientes fijos P2P/);
 assert.doesNotMatch(app,/Coste chum P2P/);
});


test("resource purchase quotes reject stale and future-dated verified floors", () => {
  assert.match(app, /function resourceFloorIsFresh\(item,now=Date\.now\(\)\)[\s\S]*?age>=0&&age<=45\*60\*1000/);
  assert.match(app, /function marketBuyPrice\(nameOrKey\)[\s\S]*?resourceFloorIsFresh\(item\)\?number\(item\.floor\):null/);
});


test("resource node timers preserve the user's corrected Crimstone duration", () => {
  assert.match(app, /\{name:"Wood",seconds:7200/);
  assert.match(app, /\{name:"Stone",seconds:14400/);
  assert.match(app, /\{name:"Iron",seconds:28800/);
  assert.match(app, /\{name:"Crimstone",seconds:14400/);
});


test("market history exposes every backend-supported range and trims Sequence history consistently", () => {
  assert.match(app, /\["30d","30 días"\]/);
  assert.match(app, /\["1y","1 año"\]/);
  assert.match(app, /"30d":2592000000/);
  assert.match(app, /"1y":31536000000/);
  assert.match(app, /function priceWidgetHistory\(name,market,range\)/);
  assert.match(app, /&range="\+encodeURIComponent\(range\)/);
  assert.match(sw, /alarmasfl-shell-v99/);
  assert.match(sw, /app\.js\?v=20261229-production-full-parity-13/);
  assert.match(html, /app\.js\?v=20261229-production-full-parity-13/);
});


test("animal production basket reports unknown quantities instead of treating them as zero", () => {
  assert.match(core, /missingQuantity/);
  assert.match(core, /parsedAmounts\.every\(amount => amount !== null && amount >= 0\)/);
  assert.match(core, /missing\.length \|\| missingQuantity\.length \? null : gross/);
  assert.match(sw, /alarmasfl-shell-v99/);
  assert.match(sw, /core\.js\?v=20261226-skills-nft-production-1/);
  assert.match(html, /core\.js\?v=20261226-skills-nft-production-1/);
});


test("video tutorial section is excluded from the product navigation", () => {
  assert.doesNotMatch(app, /\["videos","Vídeos"/);
  assert.doesNotMatch(app, /case"videos":/);
  assert.equal(navIds().length, 38);
  assert.match(core, /missingQuantity: \[\]/);
  assert.match(sw, /alarmasfl-shell-v99/);
  assert.match(html, /core\.js\?v=20261226-skills-nft-production-1/);
});

test("inventory, market and finance expose CSV exports with safe spreadsheet cells", () => {
  assert.match(app, /actionButton\("Exportar inventario CSV","inventory-export-csv"/);
  assert.match(app, /actionButton\("Exportar cotizaciones CSV","market-export-csv"/);
  assert.match(app, /actionButton\("Exportar CSV","finance-export-csv"/);
  assert.match(app, /if\(action==="inventory-export-csv"\)/);
  assert.match(app, /if\(action==="market-export-csv"\)/);
  assert.match(app, /if\(action==="finance-export-csv"\)/);
  assert.match(app, /function downloadCSV\(filename,headers,rows\)/);
  assert.match(app, /text="'"\+text/);
  assert.match(sw, /alarmasfl-shell-v99/);
  assert.match(html, /app\.js\?v=20261229-production-full-parity-13/);
});

test("Fish Market selects seasonal ingredients and calculates exact P2P recipe cost", () => {
  assert.match(app, /data-fish-market-pick/);
  assert.match(app, /fish-market-calc/);
  assert.match(app, /fishingIngredientCost\(lines\)/);
});
test("animal boost panel audits profile conditions for all reference boosts", () => {
  const module = fs.readFileSync(path.join(root, "animal-simulator.js"), "utf8");
  assert.match(module, /function boostAuditPanel\(farm\)/);
  assert.match(module, /boostAuditPanel\(farm\)/);
  assert.match(module, /auditBoosts\(farm\)/);
  assert.match(module, /Catálogo auditado/);
});
test("simulator previews verified animal boost dimensions from connected farm", () => {
  assert.match(app, /function animalBoostSimulatorPanel\(\)/);
  assert.match(app, /engine\.calculateAnimalBoostEffects\(farm,\{\},type\)/);
  assert.match(app, /No se convierten en un multiplicador universal de FLOWER/);
});


test("active animal shrines reduce the next sleep cycle by 25 percent", () => {
  const module = fs.readFileSync(path.join(root, "animal-simulator.js"), "utf8");
  assert.match(module, /if\(active\.has\("Bantam Shrine"\)\)\{factors\.sleep\*=0\.75/);
  assert.match(module, /if\(active\.has\("Collie Shrine"\)\)\{factors\.sleep\*=0\.75/);
  assert.match(module, /ventana temporal activa/);
  assert.match(module, /sleepDurationMs=Math\.max\(0,/);
});
test("manual farm refresh bypasses browser and Cloudflare cache", () => {
  assert.ok(app.includes("async function connectFarm(idOverride,forceRefresh=false)"));
  assert.ok(app.includes('const farmPath="/v1/farm/"+encodeURIComponent(id)+(forceRefresh?"?refresh=1":"");'));
  assert.ok(app.includes('api(farmPath,forceRefresh?{cache:"no-store"}:{})'));
  assert.ok(app.includes('connectFarm(undefined,true)'));
  assert.ok(app.includes('connectFarm(state.farmId,true)'));
  assert.ok(worker.includes("async function getFarm(env: Env, farmId: string, forceRefresh = false)"));
  assert.ok(worker.includes('forceRefresh ? "no-store" : "public, max-age=300'));
  assert.ok(worker.includes('url.searchParams.get("refresh") === "1"'));
  assert.ok(worker.includes("withEdgeCache(request, 300, () => getFarm(env, farmMatch[1]))"));
});

test("resource nodes apply verified tree and mining skills without merging Coins into FLOWER", () => {
  assert.match(productionEffects, /else if\(kind==="node"\)/);
  assert.match(productionEffects, /"Tree Charge"/);
  assert.match(productionEffects, /"Tree Turnaround"/);
  assert.match(productionEffects, /"Tough Tree"/);
  assert.match(productionEffects, /"Money Tree"/);
  assert.match(productionEffects, /"Rocky Favor"/);
  assert.match(productionEffects, /"Ferrous Favor"/);
  assert.match(productionEffects, /"Midas Sprint"/);
  assert.match(productionEffects, /"Midas Rush"/);
  assert.match(productionEffects, /"Fireside Alchemist"/);
  assert.match(productionEffects, /"Fire Kissed"/);
  assert.match(productionEffects, /"More Picks"/);
  assert.match(app, /function nodeEconomy\(item\)[\s\S]*?productionSkillEffects\("node"/);
  assert.match(app, /const coinsPerTool=item\.coins\*effects\.toolCoinMultiplier/);
  assert.match(app, /const expectedCoinsPerDay=attempts===null\?null:attempts\*effects\.expectedCoinsPerAction/);
  assert.match(app, /const availableStock=item\.stock\+effects\.toolStockBonus/);
  assert.match(app, /"Coins esperadas\/día"/);
  assert.match(app, /"Skills aplicadas"/);
  assert.match(app, /"Efectos condicionales"/);
});

test("Crop Machine panel applies skills to processing time, oil, capacity, queue and drill recipe", () => {
  assert.match(productionEffects, /profileWindows\(farm,"Tortoise Shrine",10\/9,7\*DAY_MS\)/);
  assert.match(app, /machine\.growthMultiplier\*seeds\/machine\.machinePlots/);
  assert.match(productionEffects, /else if\(kind==="cropMachine"\)/);
  assert.match(app, /function cropMachineProductionCard\(\)[\s\S]*?productionSkillEffects\("cropMachine"/);
  assert.match(app, /machine\.growthMultiplier/);
  assert.match(app, /machine\.oilConsumptionMultiplier/);
  assert.match(app, /machine\.machinePlots/);
  assert.match(app, /machine\.machineQueueCapacity/);
  assert.match(app, /machine\.oilCapacityHours/);
  assert.match(app, /machine\.unlockedMachineSeeds/);
  assert.match(app, /const estimatedSeconds=known&&seeds>0\?known\.growthSeconds\*machine\.growthMultiplier\*seeds\/machine\.machinePlots:null/);
  assert.match(app, /const recipe=effects\.recipeOverride\|\|item\.recipe/);
  assert.match(app, /const recipe=e\.recipe\.length\?e\.recipe\.map/);
});

test("node skill integration is included in the production module and offline shell", () => {
  assert.ok(html.includes('production-effects.js?v=20261229-production-full-parity-13'));
  assert.ok(sw.includes('"./production-effects.js?v=20261229-production-full-parity-13"'));
  assert.ok(sw.includes('const CACHE_NAME = "alarmasfl-shell-v99";'));
  assert.match(productionEffects, /else if\(kind==="node"\)/);
  assert.match(app, /function nodeEconomy\(item\)[\s\S]*?productionSkillEffects\("node"/);
  assert.match(app, /const coinsPerTool=item\.coins\*effects\.toolCoinMultiplier/);
  assert.match(app, /const expectedCoinsPerDay=attempts===null\?null:attempts\*effects\.expectedCoinsPerAction/);
  assert.match(app, /const availableStock=item\.stock\+effects\.toolStockBonus/);
  assert.match(app, /"Coins esperadas\/día"/);
  assert.match(app, /"Skills aplicadas"/);
  assert.match(app, /"Efectos condicionales"/);
});

test("crop production sorting uses farm-coordinate AOE cycles and full projected yield", () => {
  assert.match(app, /function cropProductionRows\(\)[\s\S]*?productionSkillEffects\("crop",\{\.\.\.item,plots\}\)/);
  assert.match(app, /harvestsPerPlotPerDay\?\?CORE\.cyclesPerDay\(effects\.effectiveGrowthSeconds\)/);
  assert.match(app, /productionEconomy\([\s\S]*?effects\.totalUnitsPerDay,effects\.totalSeedRequired/);
  assert.match(app, /sort==="time"\?a\.effects\.effectiveGrowthSeconds-b\.effects\.effectiveGrowthSeconds/);
  assert.match(app, /sort==="cycles"\?\(b\.cycles\?\?-1\)-\(a\.cycles\?\?-1\)/);
  assert.match(app, /const units=projectedUnits===null\|\|projectedUnits===undefined\?harvests\*plots/);
});
test("resource node profitability applies the strongest compatible placed Bud bonus", () => {
  assert.match(productionEffects, /function bestNodeBudYield\(farm,resource\)/);
  assert.match(productionEffects, /if\(bud\.type==="Woodlands"\)type=0\.2/);
  assert.match(productionEffects, /if\(bud\.type==="Cave"\)type=0\.2/);
  assert.match(productionEffects, /"Diamond Gem"/);
  assert.match(productionEffects, /"Ruby Gem"/);
  assert.match(productionEffects, /"Miner Hat"/);
  assert.match(productionEffects, /"Gold Gem"/);
  assert.match(productionEffects, /const nodeBud=bestNodeBudYield\(farm,name\)/);
});

test("fruit and greenhouse production apply official Bud yield traits and Saphiro speed", () => {
  assert.match(productionEffects, /function bestFruitBudYield\(farm,name,kind\)/);
  assert.match(productionEffects, /"Beach"/);
  assert.match(productionEffects, /"Banana"/);
  assert.match(productionEffects, /"Apple Head"/);
  assert.match(productionEffects, /"3 Leaf Clover"/);
  assert.match(productionEffects, /const budSpeed=bestCropBudSpeed\(farm\)/);
  assert.match(productionEffects, /function farmGreenhousePots\(farm,name\)/);
  assert.match(productionEffects, /function farmFruitPatches\(farm,name\)/);
  assert.match(productionEffects, /function greenhousePotWindows\(farm,plant,pot\)/);
  assert.match(productionEffects, /function fruitPatchWindows\(farm,patch\)/);
  assert.match(app, /function fruitProductionRows\(\)[\s\S]*?productionSkillEffects\("fruit",\{\.\.\.item,plots\}\)[\s\S]*?effects\.totalUnitsPerDay,effects\.totalSeedRequired/);
  assert.match(app, /function greenhouseProductionRows\(\)[\s\S]*?productionSkillEffects\("greenhouse",\{\.\.\.item,pots\}\)[\s\S]*?effects\.totalUnitsPerDay,effects\.totalSeedRequired/);
});

test("crop simulator applies verified wearable, collectible, Bud and spatial AOE rules", () => {
  assert.match(productionEffects, /function farmCropPlots\(farm\)/);
  assert.match(productionEffects, /function cropInAoe\(kind,origin,plot,rankValue=0\)/);
  assert.match(productionEffects, /function bestCropBudYield\(farm,crop,group\)/);
  assert.match(productionEffects, /function bestCropBudSpeed\(farm\)/);
  assert.match(productionEffects, /"Basic Scarecrow"/);
  assert.match(productionEffects, /"Scary Mike"/);
  assert.match(productionEffects, /"Laurie the Chuckle Crow"/);
  assert.match(productionEffects, /"Sir Goldensnout"/);
  assert.match(productionEffects, /"Queen Cornelia"/);
  assert.match(productionEffects, /"Gnome \+ Cobalt \+ Clementine"/);
  assert.match(productionEffects, /temporaryCollectibleActive\(farm,"Legendary Shrine",now,24\*60\*60\*1000\)/);
  assert.match(productionEffects, /"Power hour"/);
});

test("farm connection requests ignore late responses after a newer Farm ID request", () => {
  assert.match(app, /let farmConnectRequest=0;/);
  assert.match(app, /async function connectFarm\(idOverride,forceRefresh=false\)\{\s*const requestId=\+\+farmConnectRequest/);
  assert.match(app, /const response=await api\(farmPath,forceRefresh\?\{cache:"no-store"\}:\{\}\);\s*if\(requestId!==farmConnectRequest\)return;/);
  assert.match(app, /catch\(error\)\{\s*if\(requestId!==farmConnectRequest\)return;/);
});

test("marketplace profile responses are pinned to the Farm ID captured at request start", () => {
  assert.match(app, /let marketplaceProfileRequest=0;/);
  assert.match(app, /const requestedFarmId=String\(state\.farmId\),requestId=\+\+marketplaceProfileRequest/);
  assert.match(app, /encodeURIComponent\(requestedFarmId\)/);
  assert.match(app, /normalizeMarketplaceProfile\(data,requestedFarmId\)/);
  assert.match(app, /if\(requestId!==marketplaceProfileRequest\|\|String\(state\.farmId\)!==requestedFarmId\)return;/);
  assert.match(app, /finally\{if\(requestId===marketplaceProfileRequest\)state\.marketplaceProfileLoading=false;\}/);
  assert.match(app, /if\(previousFarmId!==id\)\{\s*marketplaceProfileRequest\+\+;\s*state\.marketplaceProfileLoading=false;/);
});

test("switching farms clears a cached marketplace profile belonging to another farm", () => {
  assert.match(app, /if\(state\.marketplaceProfile\)\{[\s\S]*?cachedProfileId=normalizeMarketplaceProfile\(state\.marketplaceProfile\)\.farmId[\s\S]*?if\(cachedProfileId!==id\)[\s\S]*?state\.marketplaceProfile=null;state\.marketplaceProfileUpdatedAt=0/);
  assert.match(app, /store\("sfl_marketplace_profile",null\);writeLocal\("sfl_marketplace_profile_updated",0\)/);
});

test("Worker honors forced refresh on current endpoints without contaminating catalog-version caching", () => {
  assert.match(worker, /async function getCurrentPrices\(env: Env, forceRefresh = false\)/);
  assert.match(worker, /async function getMarketplaceCurrent\(env: Env, forceRefresh = false\)/);
  assert.match(worker, /if \(forceRefresh\) return getCurrentPrices\(env, true\)/);
  assert.match(worker, /if \(forceRefresh\) return getMarketplaceCurrent\(env, true\)/);
  const pricesFn = worker.match(/async function getCurrentPrices\([\s\S]*?\n\}/)?.[0] || "";
  const versionFn = worker.match(/async function getMarketplaceVersion\([\s\S]*?\n\}/)?.[0] || "";
  const marketFn = worker.match(/async function getMarketplaceCurrent\([\s\S]*?\n\}/)?.[0] || "";
  assert.match(pricesFn, /forceRefresh \? "no-store" : "public, max-age=60/);
  assert.match(versionFn, /public, max-age=300/);
  assert.doesNotMatch(versionFn, /forceRefresh/);
  assert.match(marketFn, /forceRefresh \? "no-store" : "public, max-age=300/);
});

test("manual P2P market refresh bypasses browser cache and queues behind an active load", () => {
  assert.ok(app.includes("async function loadMarket(forceRefresh=false)"));
  assert.ok(app.includes('const marketPath="/v1/marketplace/current?refresh=unit-floor-v3"+(forceRefresh?"&refresh=1":"");'));
  assert.ok(app.includes('const pricesPath="/v1/prices/current?refresh=unit-floor-v3"+(forceRefresh?"&refresh=1":"");'));
  assert.ok(app.includes('api(marketPath,forceRefresh?{cache:"no-store"}:{})'));
  assert.ok(app.includes('api(pricesPath,forceRefresh?{cache:"no-store"}:{})'));
  assert.ok(app.includes('function refreshSelectedMarket(forceRefresh=false)'));
  assert.ok(app.includes("refreshSelectedMarket(true)"));
  assert.ok(app.includes("if(state.marketLoading){if(forceRefresh)state.marketForceRefreshPending=true;return;}"));
  assert.ok(app.includes("if(state.marketForceRefreshPending){state.marketForceRefreshPending=false;loadMarket(true);}"));
});

test("manual Community API refreshes bypass cache for announcements, auctions and leaderboards", () => {
  assert.ok(app.includes('const forceRefresh=showToastMessage;'));
  assert.ok(app.includes('const path="/v1/community-data?type=discordAnnouncements"+(forceRefresh?"&refresh=1":"");'));
  assert.ok(app.includes('async function loadAuctions(forceRefresh=false)'));
  assert.ok(app.includes('const path="/v1/community-data?type=auctions"+(forceRefresh?"&refresh=1":"");'));
  assert.ok(app.includes('if(!force&&now-last<6000)return;'));
  assert.ok(app.includes('const path="/v1/community-data?type="+encodeURIComponent(type)+(force?"&refresh=1":"");'));
  assert.ok(app.includes('loadAuctions(true)'));
  assert.ok(worker.includes('if (forceRefresh) return getCommunityData(env, type, farmId, true)'));
});

test("manual marketplace profile refresh bypasses browser and Cloudflare cache", () => {
  assert.ok(app.includes('const profilePath="/v1/community-data?type=marketplaceProfile&farmId="+encodeURIComponent(requestedFarmId)+(force?"&refresh=1":"");'));
  assert.ok(app.includes('api(profilePath,force?{cache:"no-store"}:{})'));
  assert.ok(worker.includes('const forceRefresh = url.searchParams.get("refresh") === "1"'));
  assert.ok(worker.includes('if (forceRefresh) return getCommunityData(env, type, farmId, true)'));
  assert.ok(worker.includes('forceRefresh ? "no-store" : "public, max-age=" + maxAge'));
});

test("Worker deploy verification tolerates only an explicit D1 free-tier quota response", () => {
  const workflow = fs.readFileSync(path.resolve(root, "../.github/workflows/worker-deploy.yml"), "utf8");
  assert.match(workflow, /catalog_version="\$\(curl --silent --show-error --max-time 15 -w/);
  assert.match(workflow, /\(D1\|database\).*free tier\|quota\|row limit\|rows read/);
  assert.match(workflow, /catalog_version_status.*= "200"/);
  assert.match(workflow, /catalog_version_body[\s\S]*jq -e/);
});

test("Worker deploy workflow includes the active web preview branch", () => {
  const workflow = fs.readFileSync(path.resolve(root, "../.github/workflows/worker-deploy.yml"), "utf8");
  assert.ok(workflow.includes("feature/alarmasfl-web-preview"));
});
test("resource Tradeable lookups use collectibles and item-level 400 responses do not block the scan", () => {
  assert.ok(pricing.includes('export function tradeableCollectionForItem(sourceCollection: string, isResource = false): string'));
  assert.ok(worker.includes('tradeableCollection: tradeableCollectionForItem(sourceCollection, isResourceItem)'));
  assert.ok(worker.includes('tradeableCollection: tradeableCollectionForItem(raw.tradeableCollection || raw.collection, true)'));
  assert.ok(worker.includes('const TRADEABLE_COLLECTIONS = new Set(["collectibles", "wearables", "buds", "pets"])'));
  assert.ok(worker.includes('se omite este objeto y continúa el escaneo'));
  assert.ok(worker.includes('processed += 1;\n        continue;'));
});
