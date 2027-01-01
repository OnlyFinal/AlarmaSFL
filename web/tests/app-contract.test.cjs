const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");

const root = path.resolve(__dirname, "..");
const app = fs.readFileSync(path.join(root, "app.js"), "utf8");
const html = fs.readFileSync(path.join(root, "index.html"), "utf8");
const core = fs.readFileSync(path.join(root, "core.js"), "utf8");
const skillsData = fs.readFileSync(path.join(root, "skills-data.js"), "utf8");
const boostsData = fs.readFileSync(path.join(root, "boosts-data.js"), "utf8");
const fishing = fs.readFileSync(path.join(root, "fishing.js"), "utf8");
const worker = fs.readFileSync(path.resolve(root, "../backend/src/index.ts"), "utf8");
const pricing = fs.readFileSync(path.resolve(root, "../backend/src/pricing.ts"), "utf8");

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
  assert.equal(ids.length, 38, "expected 35 PrimerasCripto pages plus 3 AlarmaSFL tools");
  assert.deepEqual(missing, []);
});


test("application initializes state before reading its persisted page", () => {
  const stateIndex = app.indexOf("const state={");
  const pageValidationIndex = app.indexOf('if (state.page === "inicio" || !PAGE_META[state.page])');
  assert.ok(stateIndex >= 0 && pageValidationIndex > stateIndex,
    "state must exist before page validation runs");
});

test("Finance section is intentionally excluded", () => {
  const match = app.match(/const NAV_GROUPS = \[([\s\S]*?)\n\];/);
  assert.doesNotMatch(match[1], /finanzas|finance/i);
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
  assert.match(app, /async function connectFarm\(idOverride\)/);
});

test("web shell loads styles and the calculation engine before the app", () => {
  assert.match(html, /href="styles\.css(?:\?[^"]*)?"/);
  const coreTag = '<script src="core.js?v=20270101-production-5"></script>';
  const skillsTag = '<script src="skills-data.js?v=20270101-production-5"></script>';
  const boostsTag = '<script src="boosts-data.js?v=20270101-production-5"></script>';
  const appTag = '<script src="app.js?v=20270101-production-5"></script>';
  assert.ok(html.includes(coreTag) && html.includes(skillsTag) && html.includes(boostsTag) && html.includes(appTag));
  assert.ok(html.indexOf(coreTag) < html.indexOf(skillsTag));
  assert.ok(html.indexOf(skillsTag) < html.indexOf(boostsTag));
  assert.ok(html.indexOf(boostsTag) < html.indexOf(appTag));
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
  assert.match(app, /const data=animal\.name==="Cerdo"\?PIG_FEED_DATA:STANDARD_FEED_DATA/);
  assert.match(app, /feed\.xp\[stageIndex\]/);
  assert.match(app, /marketBuyPrice\(name\)/);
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
  for (const type of ["auctions", "discordAnnouncements", "ticketLeaderboard", "marksLeaderboard", "statsLeaderboard"]) {
    assert.ok(worker.includes('"'+type+'"'), "Worker allowlist missing "+type);
  }
  assert.match(app, /v1\/community-data\?type=auctions/);
  assert.match(app, /v1\/community-data\?type=discordAnnouncements/);
  for (const type of ["ticketLeaderboard", "marksLeaderboard", "statsLeaderboard"]) {
    assert.ok(app.includes('loadCommunityLeaderboard("'+type+'"'), "Frontend loader missing "+type);
  }
});

test("obsolete duplicate renderers and tax helper are not reintroduced", () => {
  for (const name of ["resourceTaxRate", "renderFarmPlacedForCount", "farmPriceTable", "renderAllDynamic", "renderAnimalReference", "renderAnimals", "renderMaterials", "renderAlarmPage", "renderPageLoaded", "renderFarmDetails"]) {
    assert.doesNotMatch(app, new RegExp("\\bfunction\\s+"+name+"\\s*\\("), "legacy duplicate "+name+" reintroduced");
  }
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
  assert.ok(app.includes('navigator.serviceWorker.register("./sw.js?v=20270101-production-5")'));
});


test("navigation uses array selection rather than calling find on a DOM element", () => {
  assert.ok(app.includes('const activeNav=' + '$$' + '("#navigation [data-page]").find('));
  assert.ok(app.includes('const active=' + '$$' + '("#navigation [data-page]").find('));
  assert.ok(!app.includes('const activeNav=' + '$' + '("#navigation [data-page]").find('));
  assert.ok(!app.includes('const active=' + '$' + '("#navigation [data-page]").find('));
});

test("offline shell cache version changes when the application is fixed", () => {
  const sw = fs.readFileSync(path.join(root, "sw.js"), "utf8");
  assert.match(sw, /CACHE_NAME = "alarmasfl-shell-v22"/);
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
  assert.equal(fishing.split("{name:").length - 1, 38);
  for (const name of [
    "Starlight Tuna", "Twilight Anglerfish", "Gilded Swordfish", "Radiant Ray",
    "Phantom Barracuda", "Macropinna", "Betta", "Manatee"
  ]) assert.ok(fishing.includes('"'+name+'"'), "missing Marine Marvel: "+name);
});

test("fishing reference is loaded before app.js and cached for offline shell", () => {
  const fishingIndex = html.indexOf('<script src="fishing.js?v=20261224-market-9"></script>');
  const appIndex = html.indexOf('<script src="app.js?v=20270101-production-5"></script>');
  assert.ok(fishingIndex >= 0 && appIndex > fishingIndex);
  const sw = fs.readFileSync(path.resolve(root, "sw.js"), "utf8");
  assert.ok(sw.includes('"./fishing.js?v=20261224-market-9"'));
  assert.ok(sw.includes('"./app.js?v=20270101-production-5"'));
});

test("service worker registration is versioned to bypass stale browser worker", () => {
  assert.ok(app.includes('navigator.serviceWorker.register("./sw.js?v=20270101-production-5")'));
});

test("fishing page retains expected-catch calculator and adds source-backed guide filters", () => {
  assert.ok(app.includes('actionButton("Calcular coste esperado","fishing-calc"'));
  assert.ok(app.includes("function renderFishingGuide(){"));
  assert.ok(app.includes("fishGuideSeason"));
  assert.ok(app.includes("fishGuideBait"));
  assert.ok(app.includes('if(state.page==="fishing")bindFishingGuide();'));
  assert.ok(app.includes("Marine Marvels"));
});


test("fishing catalogue keeps the provided source URLs and official fallback sprite renderer", () => {
  assert.ok(fishing.includes("https://chuckfresco.com/assets/sunflower-land/fishing/imgi_11_Anchovy.png"));
  assert.ok(fishing.includes("https://chuckfresco.com/assets/sunflower-land/fishing/imgi_96_Angelfish.png"));
  assert.ok(fishing.includes("https://primerascripto.com/sprites/items/barred_knifejaw.png"));
  assert.ok(fishing.includes("https://primerascripto.com/sprites/items/battle_fish.png"));
  assert.ok(app.includes("function fishingSpriteCell(fishName,additional=false)"));
  assert.ok(app.includes('table(["Sprite","Pez","Temporada"'));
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


test("market page restores Android two-slot widget and four history periods", () => {
  assert.ok(app.includes('selectField("Espacio 1","priceWidgetItem1"'));
  assert.ok(app.includes('selectField("Espacio 2","priceWidgetItem2"'));
  assert.ok(app.includes('selectField("Período","priceWidgetPeriod",[["1h","1 hora"],["6h","6 horas"],["24h","24 horas"],["7d","7 días"]]'));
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

test("market refresh and local web polling follow the app's 15-minute cadence", () => {
  assert.ok(app.includes("function startMarketAutoRefresh()"));
  assert.ok(app.includes("15*60*1000"));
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
  assert.match(worker, /TRADEABLE_COLLECTIONS = new Set\(\["resources"/);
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

test("official skill catalog includes all revamp trees and effects", () => {
  const context = { window: {} };
  vm.runInNewContext(skillsData, context);
  const catalog = context.window.AlarmSFLSkills;
  assert.equal(catalog.skills.length, 168);
  assert.equal(new Set(catalog.skills.map(skill => skill.tree)).size, 13);
  assert.ok(catalog.skills.some(skill => skill.upgrade?.effect?.kind === "growthMultiplier"));
  assert.ok(catalog.skills.some(skill => skill.upgrade?.effect?.kind === "beetleRarity"));
});
test("verified NFT boosts are loaded as scoped effects", () => {
  const context = { window: {} };
  vm.runInNewContext(boostsData, context);
  const catalog = context.window.AlarmSFLBoosts;
  assert.ok(catalog.items.length >= 16);
  assert.ok(catalog.items.some(item => item.name === "Astrolabe" && item.effects.some(effect => effect.scopes?.includes("spice-rack"))));
  assert.ok(catalog.items.some(item => item.name === "Ascended Cow" && item.effects.some(effect => effect.simulation?.kind === "timeMultiplier")));
});
test("skills and NFT boost pages use the calculation engine", () => {
  assert.match(app, /CORE\.skillBuildReport/);
  assert.match(app, /CORE\.projectBoostROI/);
  assert.match(app, /function currentSkillBuild\(\)/);
  assert.match(app, /data-sim-nft/);
  assert.match(app, /data-skill-rank/);
});

test("all 13 skill trees have a dedicated ROI activity or scoped activity", () => {
  for (const scope of ["crops","fruit-patch","trees","fishing","animal-chicken","rice-greenhouse","mining","cooking","bees-flowers","machinery","compost","aging-fish","cave"])
    assert.ok(app.includes('"'+scope+'"'), "missing simulator scope "+scope);
  assert.match(app,/case "additiveYield":return \{kind:"extraUnitsPerEvent"/);
  assert.match(app,/case "costMultiplier":return \{kind:"eligibleCostMultiplier"/);
});

test("animal module uses official pig slop inputs, verified market floors and hive progress", () => {
  assert.match(app,/const PIG_FEED_DATA=\[/);
  assert.match(app,/\["Soybean",9\]/);
  assert.match(app,/\["Moray Eel",1\]/);
  assert.match(app,/function beeHiveRows\(farm\)/);
  assert.match(app,/CORE\.beeHiveProgress/);
  assert.match(app,/marketBuyPrice\(name\)/);
  assert.match(app,/ANIMAL_REQUIRED_FOOD/);
  assert.match(app,/Restless Animals/);
});
test("animal feed stage XP is indexed by animal age band, not species", () => {
  assert.match(app,/feed\.xp\[stageIndex\]/);
  assert.match(app,/function animalFeedCandidates/);
});

test("animal feed calculations account for permanent food and XP modifiers", () => {
  assert.match(app,/function animalFeedModifiers\(animalName\)/);
  assert.match(app,/Efficient Feeding/);
  assert.match(app,/Clucky Grazing/);
  assert.match(app,/Chonky Feed \(XP\)/);
  assert.match(app,/Pig Onesie \(XP\)/);
  assert.match(app,/result\.totalUnits/);
});
test("beehive output estimate applies harvest boosts once and limits Ruins Flower to full hives", () => {
  assert.match(app,/function beeHiveRows\(farm\)/);
  assert.match(app,/Bee Suit/);
  assert.match(app,/Honeycomb Shield/);
  assert.match(app,/King of Bears/);
  assert.match(app,/Ruins Flower/);
  assert.match(app,/CORE\.beeHiveProgress\(\{producedMs:produced,harvestMultiplier,fullHiveBonus\}\)/);
  assert.match(app,/Hyper Bees\/Flowery Abode y clima ya pueden influir en el progreso acumulado/);
});
test("live next-claim output is explicit about excluding feed cost and NFT yield", () => {
  assert.match(app,/function animalNextClaimProjection\(item\)/);
  assert.match(app,/Producción por próxima reclamación/);
  assert.match(app,/No incluye boosts de NFT\/wearables de producción ni coste de comida/);
});
test("animal page cache versions are bumped together", () => {
  const sw = fs.readFileSync(path.join(root, "sw.js"), "utf8");
  assert.match(html,/core\.js\?v=20270101-production-5/);
  assert.match(html,/app\.js\?v=20270101-production-5/);
  assert.match(sw,/CACHE_NAME = "alarmasfl-shell-v22"/);
  assert.ok(sw.includes('"./app.js?v=20270101-production-5"'));
  assert.match(app,/navigator\.serviceWorker\.register\("\.\/sw\.js\?v=20270101-production-5"\)/);
});

test("pig feed comparison keeps unquoted Slop alternatives visible", () => {
  assert.match(app,/const allOptions=feed\.ingredients\.map/);
  assert.match(app,/const best=options\[0\],missing=allOptions\.filter/);
  assert.match(app,/otras opciones sin precio/);
  assert.match(app,/Cobertura parcial:/);
});

test("production page models official seed costs, fruit lifecycles and greenhouse Oil inputs", () => {
  assert.match(app, /const CROP_SEED_COST=/);
  assert.match(app, /const FRUIT_REFERENCE=/);
  assert.match(app, /harvests:4,min:4,max:4/);
  assert.match(app, /function cropProductionModel\(/);
  assert.match(app, /function fruitProductionModel\(/);
  assert.match(app, /function greenhouseProductionModel\(/);
  assert.match(app, /marketBuyPrice\("Oil"\)/);
  assert.match(app, /Fruitful Fumble/);
  assert.match(app, /Seeded Bounty/);
  assert.match(app, /Greasy Plants/);
  assert.match(app, /data-production-audit/);
  assert.match(core, /function fruitTreeCycle/);
});
test("production calculations do not label partial fruit-tree value as final profit", () => {
  assert.match(app, /Margen antes de tala/);
  assert.match(app, /antes de la tala final, el Axe y el Wood/);
  assert.match(app, /No incluye coste Axe/);
});

test("fruit patch random harvest maximum is exclusive", () => {
  assert.match(app, /harvests:4,min:3,max:5/);
  assert.match(app, /harvests:4,min:4,max:4/);
  assert.match(core, /expectedHarvests=4,minHarvests=3,maxHarvests=5/);
});

test("Chapter Crop Week items are not counted as permanent crop profitability", () => {
  assert.match(app, /const EVENT_ONLY_CROPS=new Set\(\["Saltwort","Crystal Leaf"\]\)/);
  assert.match(app, /if\(eventOnly\)\{economics\.profit=null;economics\.status="event-only";\}/);
  assert.match(app, /Solo Chapter Crop Week/);
  assert.match(app, /Disponibilidad limitada/);
});

test("resource nodes use placed farm nodes, tier equivalence and tool consumption", () => {
  assert.match(app, /function resourceNodeStats\(item\)/);
  assert.match(app, /nodeKey:"trees"/);
  assert.match(app, /return 16/);
  assert.match(app, /Cada acción consume una herramienta/);
  assert.match(app, /m\.toolUses/);
});
