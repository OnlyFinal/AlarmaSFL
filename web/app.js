/* AlarmaSFL web application.
 * Responsibilities: navigation, read-only API adapters, rendering and actions.
 * Pure financial/game calculations live in core.js and are covered by unit tests.
 */
"use strict";

const API = "https://alarmasfl.finalshadovv.workers.dev";
const CORE = window.AlarmSFLCore;
if (!CORE) throw new Error("No se ha cargado el motor de cálculos.");
const GAME_SKILLS = window.AlarmSFLSkills?.skills || [];
const GAME_BOOSTS = window.AlarmSFLBoosts?.items || [];

const $ = (selector, root=document) => root.querySelector(selector);
const $$ = (selector, root=document) => Array.from(root.querySelectorAll(selector));
const esc = value => String(value ?? "").replace(/[&<>"']/g, char => ({
  "&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"
}[char]));
const fmt = value => value === null || value === undefined || !Number.isFinite(Number(value))
  ? "—" : Number(value).toLocaleString("es-ES",{maximumFractionDigits:6});
const FLOWER_REFERENCE_METRIC = "resource floor per unit / latest completed sale in FLOWER";
const FLOWER_ICON_SRC = "./assets/flower-token.webp";
const flowerText = value => value === null || value === undefined || !Number.isFinite(Number(value))
  ? "Pendiente" : fmt(value)+" FLOWER";
const flower = value => value === null || value === undefined || !Number.isFinite(Number(value))
  ? "Pendiente"
  : '<span class="flower-currency"><img class="flower-token-icon" src="'+FLOWER_ICON_SRC+'" alt="" aria-hidden="true" loading="lazy" decoding="async">'+fmt(value)+'<span class="currency-code">FLOWER</span></span>';
const number = value => CORE?.number
 ? CORE.number(value)
 : value===null||value===undefined||String(value).trim()===""?null
 : Number.isFinite(Number(String(value).trim().replace(",",".")))?Number(String(value).trim().replace(",",".")):null;
const readLocal = (key,fallback=null) => {
 try { const value=localStorage.getItem(key);return value===null?fallback:value; }
 catch { return fallback; }
};
const writeLocal = (key,value) => {
 try { localStorage.setItem(key,String(value));return true; }
 catch(error) { console.warn("No se pudo guardar en almacenamiento local:",error);return false; }
};
const removeLocal = key => {
 try { localStorage.removeItem(key);return true; }
 catch(error) { console.warn("No se pudo borrar del almacenamiento local:",error);return false; }
};
const parseStored = (key,fallback) => {
 try { const result=JSON.parse(readLocal(key)); return result ?? fallback; }
 catch { return fallback; }
};
const store = (key,value) => writeLocal(key,JSON.stringify(value));
const debounce = (fn,delay=180) => { let timer; return (...args)=>{ clearTimeout(timer); timer=setTimeout(()=>fn(...args),delay); }; };

const NAV_GROUPS = [
 {title:"TU GRANJA",items:[
  ["overview","Resumen","Panel general","⌂"],
  ["guide","Guía BETA","Estado y próximos objetivos","✦"],
  ["map","Mapa","Tu isla y los objetos colocados","▦"],
  ["my-animals","Animales y mascotas","Lo que produce tu granja","🐾"],
  ["deliveries","Entregas","Pedidos activos de tu granja","⇄"],
  ["digging","Excavación","Tablero de pistas 10 × 10","⌖"],
  ["chapter","Capítulo","Tickets, recompensas y objetivos","◇"],
  ["production","Producción","Rendimiento y rentabilidad","♧"],
  ["aging-shed","Aging Shed","Cebos, fermentación y especias","◷"],
  ["factions","Facciones","Marks, rango y tienda de Eldric","⚑"],
  ["inventory","Inventario","Vender, conservar y fabricar","▤"],
  ["simulator","Simulador v1.1","Skills, NFTs y mejoras","◈"],
  ["skills","Skills","Planificador de puntos","⌘"]
 ]},
 {title:"EL JUEGO",items:[
  ["animals","Animales","Niveles, XP y alimentación","🐓","PRODUCCIÓN"],
  ["cooking","Cocina","Recetas, XP y tiempo","♨","PRODUCCIÓN"],
  ["crafting","Crafteo","Recetas y costes de materiales","⚒","PRODUCCIÓN"],
  ["fishing","Pesca","Cebos, peces y valor esperado","♧","PRODUCCIÓN"],
  ["flowers","Flores","Semillas, temporadas y cruces","✿","PRODUCCIÓN"],
  ["resource-nodes","Nodos de recursos","Producción y herramientas","⛏","PRODUCCIÓN"],
  ["auctions","Subastas","Calendario y resultados","⌁","MERCADO"],
  ["collectibles","Coleccionables","NFTs, boosts y precios","◆","MERCADO"],
  ["market","Mercado","Cotizaciones P2P e historial","▥","MERCADO"],
  ["shops","Tiendas","Stock y reposición","▣","MERCADO"],
  ["coin-converter","Conversor de monedas","FLOWER y Coins","⇌","MERCADO"],
  ["buildings","Edificios","Construcción y mejoras","⌂","PROGRESO"],
  ["bumpkin-level","Nivel Bumpkin","XP, niveles y ascensiones","↑","PROGRESO"],
  ["chests","Cofres","Probabilidades y valor esperado","▣","PROGRESO"],
  ["expansions","Expansiones","Materiales y coste de tierra","▧","PROGRESO"],
  ["statistics","Estadísticas","Datos y conteos del catálogo","∑","PROGRESO"],
  ["events","Eventos","Bonificaciones y novedades","✧","COMUNIDAD"],
  ["news","Novedades","Anuncios oficiales del juego","◉","COMUNIDAD"],
  ["npc-deliveries","Entregas de NPC","Pedidos reales de tu granja","⇢","COMUNIDAD"],
  ["pets","Mascotas","Mascotas detectadas y proyección","♡","COMUNIDAD"],
  ["pumpkin-pete-quests","Misiones de Pumpkin Pete","Preguntas y recompensas","?","COMUNIDAD"],
  ["videos","Vídeos","Guías y tutoriales","▷","COMUNIDAD"]
 ]},
 {title:"ALARMASFL",items:[
  ["alerts","Alarmas","Avisos de compra y venta","◷"],
  ["calculators","Calculadoras","Cálculos de compra y receta","％"],
  ["audit","Auditoría","Trazabilidad de cada cálculo","⌕"]
 ]}
];
const PAGE_META = Object.fromEntries(NAV_GROUPS.flatMap(group=>group.items.map(item=>[item[0],{title:item[1],description:item[2],icon:item[3],group:group.title,category:item[4]||null}])));
const RESOURCE_MATERIALS = [
 {name:"Wood",nodeKey:"trees",nodeName:"Tree",seconds:7200,yield:1.2,tool:"Axe",coins:20,recipe:[],stock:200,restock:50},
 {name:"Stone",nodeKey:"stones",nodeName:"Stone Rock",seconds:14400,yield:1.2,tool:"Pickaxe",coins:20,recipe:[["Wood",3]],stock:60,restock:15},
 {name:"Iron",nodeKey:"iron",nodeName:"Iron Rock",seconds:28800,yield:1.2,tool:"Stone Pickaxe",coins:20,recipe:[["Wood",3],["Stone",5]],stock:20,restock:5},
 {name:"Gold",nodeKey:"gold",nodeName:"Gold Rock",seconds:86400,yield:1.2,tool:"Iron Pickaxe",coins:80,recipe:[["Wood",3],["Iron",5]],stock:5,restock:1},
 {name:"Crimstone",nodeKey:"crimstones",nodeName:"Crimstone Rock",seconds:86400,yield:1.4,tool:"Gold Pickaxe",coins:100,recipe:[["Wood",3],["Gold",3]],stock:5,restock:0},
 {name:"Sunstone",nodeKey:"sunstones",nodeName:"Sunstone Rock",seconds:259200,yield:1,tool:"Gold Pickaxe",coins:100,recipe:[["Wood",3],["Gold",3]],stock:5,restock:0},
 {name:"Oil",nodeKey:"oilReserves",nodeName:"Oil Reserve",seconds:null,yield:null,tool:"Oil Drill",coins:100,recipe:[["Wood",20],["Iron",9],["Leather",10]],stock:5,restock:0}
];
const EVENT_ONLY_CROPS=new Set(["Saltwort","Crystal Leaf"]); // Chapter Crop Week, not permanent crops.
const CROPS = [
 ["Potato","B",300],["Pumpkin","B",1800],["Rhubarb","B",600],["Sunflower","B",60],["Zucchini","B",1800],
 ["Beetroot","M",14400],["Broccoli","M",7200],["Cabbage","M",7200],["Carrot","M",3600],["Cauliflower","M",28800],
 ["Pepper","M",14400],["Soybean","M",10800],["Yam","M",3600],["Parsnip","M",43200],["Saltwort","M",43200],
 ["Artichoke","A",129600],["Barley","A",172800],["Corn","A",72000],["Crystal Leaf","A",86400],
 ["Eggplant","A",57600],["Kale","A",129600],["Onion","A",72000],["Radish","A",86400],["Turnip","A",86400],["Wheat","A",86400]
];
const FRUITS=["Tomato","Lemon","Blueberry","Orange","Apple","Banana","Celestine","Lunara","Duskberry"];
// Official shop seed costs (FLOWER) and planting / regrowth times from the game data.
const CROP_SEED_COST={"Sunflower":0.01,"Potato":0.10,"Rhubarb":0.15,"Pumpkin":0.20,"Zucchini":0.20,
 "Carrot":0.50,"Yam":0.50,"Cabbage":1,"Broccoli":1,"Soybean":1.5,"Beetroot":2,"Pepper":2,
 "Cauliflower":3,"Parsnip":5,"Eggplant":6,"Corn":7,"Onion":7,"Radish":7,"Wheat":5,"Turnip":5,
 "Kale":7,"Artichoke":7,"Barley":10,"Saltwort":10,"Crystal Leaf":10};
const FRUIT_REFERENCE=[
 {name:"Tomato",seed:"Tomato Seed",seconds:7200,seedCost:5,harvests:4,min:3,max:5},
 {name:"Lemon",seed:"Lemon Seed",seconds:14400,seedCost:15,harvests:4,min:3,max:5},
 {name:"Blueberry",seed:"Blueberry Seed",seconds:21600,seedCost:30,harvests:4,min:3,max:5},
 {name:"Orange",seed:"Orange Seed",seconds:28800,seedCost:50,harvests:4,min:3,max:5},
 {name:"Apple",seed:"Apple Seed",seconds:43200,seedCost:70,harvests:4,min:3,max:5},
 {name:"Banana",seed:"Banana Plant",seconds:43200,seedCost:70,harvests:4,min:3,max:5},
 {name:"Celestine",seed:"Celestine Seed",seconds:21600,seedCost:300,harvests:4,min:4,max:4},
 {name:"Lunara",seed:"Lunara Seed",seconds:43200,seedCost:750,harvests:4,min:4,max:4},
 {name:"Duskberry",seed:"Duskberry Seed",seconds:86400,seedCost:1250,harvests:4,min:4,max:4}
];
const GREENHOUSE=[
 {name:"Grape",seed:"Grape Seed",seconds:43200,seedCost:160,oil:3},
 {name:"Rice",seed:"Rice Seed",seconds:115200,seedCost:240,oil:4},
 {name:"Olive",seed:"Olive Seed",seconds:158400,seedCost:320,oil:6}
];
const ANIMALS = [
 {name:"Gallina",key:"henHouse",building:"Hen House",unlock:6,coins:50,ration:1,feed:1.237,loopXP:320,stages:[{from:1,to:3,cost:.059,food:"Kernel Blend",xpFood:60},{from:4,to:6,cost:.109,food:"Hay",xpFood:60},{from:7,to:10,cost:.262,food:"NutriBarley",xpFood:60},{from:11,to:15,cost:.807,food:"Mixed Grain",xpFood:80}],xp:[60,60,120,120,120,180,180,180,180,240,240,240,240,240,320],produce:{Egg:[1,1,1,2,2,2,2,3,3,3,3,3,4,4,5],Feather:[0,0,1,1,1,1,1,1,2,2,2,2,2,2,3]}},
 {name:"Vaca",key:"barn",building:"Barn",unlock:14,coins:100,ration:5,feed:18.553,loopXP:960,stages:[{from:1,to:3,cost:.885,food:"Kernel Blend",xpFood:60},{from:4,to:6,cost:1.628,food:"Hay",xpFood:60},{from:7,to:10,cost:3.937,food:"NutriBarley",xpFood:60},{from:11,to:15,cost:12.104,food:"Mixed Grain",xpFood:80}],xp:[180,180,360,360,360,540,540,540,540,720,720,720,720,720,960],produce:{Milk:[1,1,1,2,2,2,2,3,3,3,3,3,3,3,4],Leather:[1,1,1,1,1,2,2,2,2,3,3,3,3,3,4]}},
 {name:"Oveja",key:"barn",building:"Barn",unlock:18,coins:120,ration:3,feed:7.421,loopXP:640,stages:[{from:1,to:3,cost:.354,food:"Kernel Blend",xpFood:60},{from:4,to:6,cost:.651,food:"Hay",xpFood:60},{from:7,to:10,cost:1.575,food:"NutriBarley",xpFood:60},{from:11,to:15,cost:4.841,food:"Mixed Grain",xpFood:80}],xp:[120,120,240,240,240,360,360,360,360,480,480,480,480,480,640],produce:{Wool:[1,1,1,2,2,2,2,3,3,3,3,3,3,3,4],"Merino Wool":[1,1,1,1,1,2,2,2,2,3,3,3,3,3,4]}},
 {name:"Cerdo",key:"pigpen",building:"Pigpen",unlock:30,coins:100,ration:1,feed:1.534,loopXP:960,stages:[{from:1,to:3,cost:.279,food:"Basic Slop",xpFood:60},{from:4,to:6,cost:.760,food:"Hearty Slop",xpFood:60},{from:7,to:10,cost:.289,food:"Rich Slop",xpFood:60},{from:11,to:15,cost:.206,food:"Gourmet Slop",xpFood:80}],xp:[180,180,360,360,360,540,540,540,540,720,720,720,720,720,960],produce:{Truffle:[1,1,1,2,2,2,2,3,3,3,3,3,3,3,4]}}
];
const BEETLES=[{name:"Green Beetle",xp:100},{name:"Blue Beetle",xp:200},{name:"Pink Beetle",xp:400},{name:"Amber Beetle",xp:800}];

const STANDARD_FEED_DATA=[
 {name:"Kernel Blend",xp:[60,10,10,10],cost:[.015,.074,.044],ingredients:[["Corn",1]]},
 {name:"Hay",xp:[10,60,20,20],cost:[.016,.078,.047],ingredients:[["Wheat",1]]},
 {name:"NutriBarley",xp:[20,20,60,30],cost:[.020,.101,.061],ingredients:[["Barley",1]]},
 {name:"Mixed Grain",xp:[30,30,30,80],cost:[.050,.252,.151],ingredients:[["Wheat",1],["Corn",1],["Barley",1]]},
 {name:"Omnifeed",xp:[60,60,60,80],cost:[.118,.589,.354],ingredients:[["Gem",1]]}
];
const PIG_FEED_DATA=[
 {name:"Basic Slop",xp:[60,10,10,10],ingredients:[["Sunflower",800],["Potato",150],["Rhubarb",100],["Pumpkin",60],["Zucchini",60],["Carrot",25],["Yam",25],["Cabbage",15],["Broccoli",15],["Soybean",9]]},
 {name:"Hearty Slop",xp:[10,60,20,20],ingredients:[["Beetroot",15],["Pepper",15],["Cauliflower",8],["Parsnip",5],["Tomato",20],["Lemon",4],["Blueberry",4]]},
 {name:"Rich Slop",xp:[20,20,60,30],ingredients:[["Eggplant",6],["Wheat",6],["Turnip",6],["Corn",5],["Onion",5],["Radish",5],["Kale",4],["Artichoke",4],["Barley",3],["Orange",3],["Apple",2],["Banana",2],["Anchovy",1],["Butterflyfish",1],["Blowfish",1],["Clownfish",1],["Sea Bass",1],["Sea Horse",1],["Horse Mackerel",1],["Halibut",1],["Squid",1],["Porgy",1],["Muskellunge",1],["Wild Mushroom",1],["Isopod",1],["Barnacle",1]]},
 {name:"Gourmet Slop",xp:[30,30,30,80],ingredients:[["Rice",1],["Olive",1],["Grape",1],["Celestine",1],["Lunara",1],["Duskberry",1],["Red Snapper",1],["Moray Eel",1],["Olive Flounder",1],["Napoleanfish",1],["Surgeonfish",1],["Angelfish",1],["Zebra Turkeyfish",1],["Ray",1],["Hammerhead shark",1],["Barred Knifejaw",1],["Walleye",1],["Rock Blackfish",1],["Tilapia",1],["Tuna",1],["Mahi Mahi",1],["Blue Marlin",1],["Oarfish",1],["Football fish",1],["Sunfish",1],["Coelacanth",1],["Parrotfish",1],["Whale Shark",1],["Saw Shark",1],["White Shark",1],["Cobia",1],["Trout",1],["Weakfish",1],["Magic Mushroom",1],["Blue Crab",1],["Lobster",1],["Hermit Crab",1],["Shrimp",1],["Mussel",1],["Oyster",1],["Anemone",1],["Sea Slug",1],["Sea Snail",1],["Garden Eel",1],["Sea Grapes",1],["Octopus",1],["Sea Urchin",1],["Horseshoe Crab",1]]}
];
const STANDARD_FOOD_INGREDIENTS={"Kernel Blend":[["Corn",1]],Hay:[["Wheat",1]],NutriBarley:[["Barley",1]],"Mixed Grain":[["Wheat",1],["Corn",1],["Barley",1]],Omnifeed:[["Gem",1]]};
const ANIMAL_REQUIRED_FOOD={"Gallina":1,"Vaca":5,"Oveja":3,"Cerdo":1};
const ANIMAL_SLEEP_MS=86400000;
const FEEDS=["Kernel Blend","Hay","NutriBarley","Mixed Grain","Omnifeed",...PIG_FEED_DATA.map(x=>x.name),...BEETLES.map(x=>x.name)];

const savedMarketCache=parseStored("sfl_market_cache",null);
const cachedMarketItems=Array.isArray(savedMarketCache?.items)?savedMarketCache.items:[];

const state={
 page:readLocal("sfl_web_page","overview"),
 farmId:readLocal("sfl_farm_id",""),
 farm:parseStored("sfl_farm_data",null),
 marketItems:cachedMarketItems,sequenceItems:[],marketMeta:savedMarketCache?.meta||null,marketLoadedAt:number(savedMarketCache?.savedAt),marketLoading:false,
 marketSource:readLocal("sfl_market_source","p2p"),
 priceFeed:parseStored("sfl_market_price_feed_cache",null),
 priceFeedUpdatedAt:number(readLocal("sfl_market_price_feed_updated",0))||0,
 priceWidgetItems:parseStored("sfl_price_widget_items",["Pepper","Blueberry"]),
 priceWidgetPeriod:readLocal("sfl_price_widget_period","24h"),
 sequencePriceHistory:parseStored("sfl_sequence_price_history",{}),
 marketLastRefreshAt:0,
 catalog:null,feeRate:number(readLocal("sfl_manual_fee"))===null?null:number(readLocal("sfl_manual_fee"))/100,
 feeMode:readLocal("sfl_fee_mode","manual"),
 clientId:readLocal("sfl_web_client_id",""),
 watch:new Set(parseStored("sfl_watch",[])),
 alarms:parseStored("sfl_web_alarms",[]),
 audit:parseStored("sfl_web_audit",[]),
 snapshots:parseStored("sfl_inventory_snapshots",[]),
 references:parseStored("sfl_reference_tables",{}),
 animalMode:readLocal("sfl_animal_mode","favorite"),
 currentHistory:null,
 digRows:number(readLocal("sfl_dig_rows",10))||10,
 digCols:number(readLocal("sfl_dig_cols",10))||10,
 digBoard:parseStored("sfl_dig_board",Array(100).fill("unknown")),
 communityResults:parseStored("sfl_community_results",{}),
 communityLoading:{},communityLastAttempt:{},
 isOnline:navigator.onLine
};
if(state.priceFeed?.reference_metric!==FLOWER_REFERENCE_METRIC)state.priceFeed=null;
if (state.page === "inicio" || !PAGE_META[state.page]) state.page = "overview";
if(!state.clientId){state.clientId=crypto.randomUUID();writeLocal("sfl_web_client_id",state.clientId);}

function pageLink(id,label,cls="btn"){return '<button type="button" class="'+cls+'" data-page="'+id+'">'+label+'</button>';}
function actionButton(label,action,cls="btn"){return '<button type="button" class="'+cls+'" data-action="'+action+'">'+label+'</button>';}
function field(label,id,placeholder="",value="",type="text"){return '<label class="field"><span>'+label+'</span><input id="'+id+'" type="'+type+'" placeholder="'+esc(placeholder)+'" value="'+esc(value)+'"></label>';}
function selectField(label,id,options,value=""){return '<label class="field"><span>'+label+'</span><select id="'+id+'">'+options.map(o=>'<option value="'+esc(o[0])+'" '+(String(value)===String(o[0])?"selected":"")+'>'+esc(o[1])+'</option>').join("")+'</select></label>';}
function card(title,body,subtitle=""){return '<article class="card"><div class="card-head"><div>'+(subtitle?'<div class="metric-label">'+subtitle+'</div>':'')+'<h2>'+title+'</h2></div></div>'+body+'</article>';}
function metric(label,value,note=""){return '<div class="metric-card"><div class="metric-label">'+label+'</div><div class="metric-value">'+value+'</div>'+(note?'<div class="metric-note">'+note+'</div>':'')+'</div>';}
function note(text,type=""){return '<div class="note '+(type==="green"?"note-green":type==="red"?"note-red":"")+'">'+text+'</div>';}
function emptyState(title,description,cta=""){return '<div class="empty-state"><strong>'+title+'</strong><span>'+description+'</span>'+(cta?'<div style="margin-top:14px">'+cta+'</div>':'')+'</div>';}
function table(headers,rows,empty="No hay datos disponibles todavía."){return '<div class="table-wrap"><table><thead><tr>'+headers.map(h=>'<th>'+h+'</th>').join("")+'</tr></thead><tbody>'+(rows.length?rows.map(r=>'<tr>'+r.map(v=>'<td>'+v+'</td>').join("")+'</tr>').join(""):'<tr><td colspan="'+headers.length+'" class="empty">'+empty+'</td></tr>')+'</tbody></table></div>';}
function tag(text,type=""){return '<span class="tag '+type+'">'+text+'</span>';}
function timestamp(value){if(value===null||value===undefined||value==="")return "Sin fecha";const numeric=number(value),date=numeric!==null?new Date(numeric*(Math.abs(numeric)<1e12?1000:1)):new Date(value);return Number.isNaN(date.getTime())?"Fecha desconocida":date.toLocaleString("es-ES");}
function showToast(message){const toast=$("#toast");toast.textContent=message;toast.classList.remove("hidden");clearTimeout(showToast.timer);showToast.timer=setTimeout(()=>toast.classList.add("hidden"),2800);}
function saveLocal(){
 store("sfl_web_alarms",state.alarms);store("sfl_web_audit",state.audit);store("sfl_sequence_price_history",state.sequencePriceHistory);store("sfl_price_widget_items",state.priceWidgetItems);writeLocal("sfl_price_widget_period",state.priceWidgetPeriod);writeLocal("sfl_market_source",state.marketSource);
 store("sfl_watch",[...state.watch]);store("sfl_reference_tables",state.references);
 store("sfl_inventory_snapshots",state.snapshots);
}
function addAudit(module,title,inputs,steps,result,warnings=[]){
 const plain=value=>String(value??"").replace(/<[^>]*>/g,"").trim();
 const record={id:crypto.randomUUID(),at:Date.now(),module,title,inputs:inputs.map(plain),steps:steps.map(plain),result:plain(result),warnings:warnings.map(plain),status:warnings.length?"INCOMPLETO":"OK"};
 state.audit.unshift(record);state.audit=state.audit.slice(0,300);saveLocal();renderAudit();
}
function setStatus(text,type=""){
 $("#statusText").textContent=text;$("#statusDot").className="status-dot"+(type?" "+type:"");
}
function farmObject(){return state.farm?.data?.farm||state.farm?.farm||state.farm?.data||state.farm;}
function farmInventory(){const farm=farmObject();return farm?.inventory&&typeof farm.inventory==="object"?farm.inventory:{};}
function getMarketItem(nameOrKey){
 const query=String(nameOrKey||"").toLowerCase();
 const byKey=state.marketItems.find(item=>String(item.key||"").toLowerCase()===query);
 if(byKey)return byKey;
 const matches=state.marketItems.filter(item=>String(item.name||"").toLowerCase()===query);
 if(matches.length===1)return matches[0];
 return matches.length>1&&matches.every(isResourceItem)?dedupeResourceItems(matches)[0]||null:null;
}
const RESOURCE_CATEGORY_LABELS={Cultivo:"Cultivos",Fruta:"Frutas",Invernadero:"Invernadero",Animal:"Productos animales",Material:"Materiales",Otro:"Otros recursos"};
const RESOURCE_CATEGORY_ORDER=["Cultivo","Fruta","Invernadero","Animal","Material","Otro"];
const RESOURCE_CATEGORY_OVERRIDES={"saltwort":"Cultivo","crystal leaf":"Cultivo"};
function isResourceItem(nameOrItem,itemOverride=null){
 const item=typeof nameOrItem==="object"&&nameOrItem?nameOrItem:itemOverride||null;
 const name=typeof nameOrItem==="string"?nameOrItem:String(item?.name||"");
 const key=name.trim().toLowerCase();
 const tradeResource=(state.catalog?.tradeResources||[]).some(value=>String(value).trim().toLowerCase()===key);
 const categoryEntry=Object.entries(state.catalog?.resourceCategories||{}).find(([candidate,meta])=>
  candidate.trim().toLowerCase()===key||String(meta?.officialName||"").trim().toLowerCase()===key
 );
 return tradeResource||!!categoryEntry;
}
function resourceCategoryForItem(itemOrName){
 const name=typeof itemOrName==="string"?itemOrName:String(itemOrName?.name||"");
 const key=name.trim().toLowerCase();
 if(!key||!isResourceItem(name))return null;
 if(RESOURCE_CATEGORY_OVERRIDES[key])return RESOURCE_CATEGORY_OVERRIDES[key];
 const match=Object.entries(state.catalog?.resourceCategories||{}).find(([catalogName,meta])=>
  catalogName.trim().toLowerCase()===key||String(meta?.officialName||"").trim().toLowerCase()===key
 );
 return match?.[1]?.category||"Otro";
}
function resourceInventoryId(name){
 const catalog=state.catalog||{},key=String(name||"").trim().toLowerCase();
 if(!key)return null;
 const metadata=Object.entries(catalog.resourceCategories||{}).find(([candidate,meta])=>
  candidate.trim().toLowerCase()===key||String(meta?.officialName||"").trim().toLowerCase()===key
 );
 if(metadata?.[1]?.inventoryId!==undefined&&metadata?.[1]?.inventoryId!==null)return metadata[1].inventoryId;
 const inventoryKey=Object.keys(catalog.inventory||{}).find(candidate=>candidate.trim().toLowerCase()===key);
 return inventoryKey===undefined?null:catalog.inventory[inventoryKey];
}
function resourceImageUrl(name){
 const id=resourceInventoryId(name),template=state.catalog?.imageTemplates?.erc1155||"https://sunflower-land.com/play/erc1155/images/{id}.webp";
 return id===null||id===undefined?"":template.replace("{id}",encodeURIComponent(String(id)));
}
function marketItemImageUrl(item){
 const name=String(item?.name||""),resourceUrl=resourceImageUrl(name);
 if(resourceUrl)return resourceUrl;
 if(typeof item?.imageUrl==="string"&&item.imageUrl.trim())return item.imageUrl.trim();
 const collection=String(item?.collection||"").toLowerCase();
 const id=String(item?.itemId||String(item?.key||"").split("-").pop()||"");
 const templates=state.catalog?.imageTemplates||{};
 const template=collection==="wearables"?templates.wearable:
  collection==="buds"?templates.bud:
  collection==="pets"?templates.pet:
  collection==="collectibles"?templates.erc1155:"";
 return template&&id?template.replace("{id}",encodeURIComponent(id)):"";
}
function resourceIdentityKey(item){
 if(!isResourceItem(item))return null;
 const name=String(item?.name||item||"").trim(),catalogId=resourceInventoryId(name);
 const itemId=Number(item?.itemId||String(item?.key||"").split("-").pop());
 const id=catalogId??(Number.isFinite(itemId)&&itemId>0?itemId:null);
 return id!==null?"resource-id:"+id:"resource-name:"+name.toLowerCase().replace(/[^a-z0-9]/g,"");
}
function dedupeResourceItems(items){
 const result=[],positions=new Map();
 for(const item of items||[]){
  const identity=resourceIdentityKey(item);
  if(!identity){result.push(item);continue;}
  if(!positions.has(identity)){positions.set(identity,result.length);result.push(item);continue;}
  const index=positions.get(identity),previous=result[index];
  const score=value=>(value.floorVerified===true?8:0)+(number(value.floor)>0?4:0)+(number(value.latest??value.referencePrice)>0?2:0)+(value.imageUrl?1:0)+(value.collection==="resources"?1:0);
  const preferred=score(item)>score(previous)?item:previous,fallback=preferred===item?previous:item;
  result[index]={...fallback,...preferred,
   floor:preferred.floorVerified===true?preferred.floor:fallback.floor,
   floorVerified:preferred.floorVerified===true||fallback.floorVerified===true,
   floorUpdatedAt:preferred.floorUpdatedAt??fallback.floorUpdatedAt,
   latestSaleAt:Math.max(number(preferred.latestSaleAt)||0,number(fallback.latestSaleAt)||0)||null,
   imageUrl:preferred.imageUrl||fallback.imageUrl};
 }
 return result;
}
function marketItemCell(itemOrName){
 const item=typeof itemOrName==="string"?{name:itemOrName}:(itemOrName||{}),name=String(item.name||"");
 const url=marketItemImageUrl(item),fallback=name.trim().slice(0,1).toUpperCase()||"?";
 return '<span class="market-item-cell"><span class="market-item-icon"><span class="market-item-fallback">'+esc(fallback)+'</span>'+
  (url?'<img src="'+esc(url)+'" alt="" loading="lazy" decoding="async" onerror="this.hidden=true">':"")+
  '</span><span class="market-item-name">'+esc(name)+'</span></span>';
}
function resourceFloorIsFresh(item,now=Date.now()){
 const updated=number(item?.floorUpdatedAt);
 return item?.floorCalculationVersion===2&&item?.floorVerified===true&&updated!==null&&updated>0&&now-updated*1000<=45*60*1000;
}
function marketPrice(nameOrKey){
 const item=getMarketItem(nameOrKey);
 if(!item)return null;
 const value=isResourceItem(item)?(resourceFloorIsFresh(item)?number(item.floor):null):number(item.latest??item.referencePrice);
 return value!==null&&value>0?value:null;
}
function marketFloor(nameOrKey){
 const item=getMarketItem(nameOrKey);
 return item?(isResourceItem(item)&&!resourceFloorIsFresh(item)?null:number(item.floor)):null;
}
function marketBuyPrice(nameOrKey){
 const item=getMarketItem(nameOrKey);
 return item?(isResourceItem(item)&&item.floorVerified!==true?null:number(item.floor)):null;
}
function hasActiveTradingShrine(farm,now=Date.now()){
 if(!farm)return false;
 const locations=[
  farm.collectibles,
  farm.home?.collectibles,
  farm.interior?.ground?.collectibles,
  farm.interior?.level_one?.collectibles
 ].filter(Boolean);
 const expiryMs=30*24*60*60*1000;
 return locations.some(location=>{
  const entries=location["Trading Shrine"];
  const placements=Array.isArray(entries)?entries:entries?[entries]:[];
  return placements.some(placement=>{
   const createdAt=number(placement?.createdAt),extendedMs=number(placement?.extendedMs)||0;
   return createdAt!==null&&now<createdAt+expiryMs+extendedMs;
  });
 });
}
function hasVipAccess(farm,now=Date.now()){
 const vip=farm?.vip||{};
 const expiresAt=number(vip.expiresAt),trialStartedAt=number(vip.trialStartedAt);
 const activeExpiry=expiresAt!==null&&expiresAt>now;
 const activeTrial=trialStartedAt!==null&&trialStartedAt>0&&trialStartedAt>now-7*24*60*60*1000;
 const lifetimeBanner=inventoryAmount(farm?.inventory?.["Lifetime Farmer Banner"])>0;
 return activeExpiry||activeTrial||lifetimeBanner;
}

function currentFee(name){
 const farm=farmObject();
 return CORE.marketplaceTax({
  resource:!!name&&isResourceItem(name),
  island:farm?.island?.type,
  vip:hasVipAccess(farm),
  tradingShrine:hasActiveTradingShrine(farm),
  override:state.feeRate
 });
}
function priceStatus(item){
 if(isResourceItem(item?.name,item)){
  if(item?.floorVerified!==true)return "Esperando floor unitario verificado";
  return number(item?.floor)>0?"Floor P2P activo":"Sin listing P2P";
 }
 return item?.latest!==null&&item?.latest!==undefined?"Venta completada":"Sin venta completada";
}
function categoryForItem(item){
 if(isResourceItem(item))return "Recurso · "+(RESOURCE_CATEGORY_LABELS[resourceCategoryForItem(item)||"Otro"]||"Otros recursos");
 return item.collection||item.category||"Sin clasificar";
}

async function api(path,options={}){
 const controller=new AbortController(),timer=setTimeout(()=>controller.abort(),15000);
 try{
  const response=await fetch(API+path,{...options,signal:controller.signal,headers:{Accept:"application/json",...(options.headers||{})}});
  const text=await response.text();let data;
  try{data=text?JSON.parse(text):{};}catch{throw new Error("El servidor devolvió una respuesta que no es JSON.");}
  if(!response.ok){const error=new Error(data.error||("HTTP "+response.status));error.status=data.upstream_status||response.status;error.details=data.details||data.upstream_message||data.upstream_error||null;throw error;}
  return data;
 }finally{clearTimeout(timer);}
}
async function loadCatalog(){
 try{
  const response=await fetch("./catalog.json",{cache:"no-cache"});
  if(!response.ok)throw new Error("HTTP "+response.status);
  state.catalog=await response.json();
  renderIfCurrent(["statistics","market"]);
  return true;
 }catch(error){console.warn("No se pudo cargar el catálogo oficial:",error);return false;}
}
function saveMarketCache(){
 const fields=["key","name","collection","itemId","floor","floorVerified","bestOffer","latest","latestSaleAt","low","high","volume","trades","quantity","listingCount","offerCount","referencePrice","imageUrl"];
 const snapshot={
  version:1,
  savedAt:Date.now(),
  meta:{captured_at:state.marketMeta?.captured_at??null,item_count:state.marketItems.length,market:"p2p"},
  items:state.marketItems.map(item=>Object.fromEntries(fields.filter(key=>item[key]!==undefined).map(key=>[key,item[key]])))
 };
 try{localStorage.setItem("sfl_market_cache",JSON.stringify(snapshot));state.marketLoadedAt=snapshot.savedAt;return true;}
 catch(error){console.warn("No se pudo guardar la copia local del mercado:",error);return false;}
}
async function loadMarket(){
 if(state.marketLoading)return;
 state.marketLoading=true;setStatus("Actualizando P2P…","warn");
 try{
  const [market,prices]=await Promise.all([api("/v1/marketplace/current?refresh=unit-floor-v3"),api("/v1/prices/current?refresh=unit-floor-v3").catch(()=>null)]);
  if(!Array.isArray(market.items))throw new Error("El Worker no devolvió el catálogo de mercado esperado.");
  state.marketItems=market.items.map(item=>({...item}));state.marketMeta=market;state.marketLoadedAt=Date.now();state.marketLastRefreshAt=Date.now();
  if(prices?.prices&&prices.reference_metric===FLOWER_REFERENCE_METRIC){
   state.priceFeed=prices;state.priceFeedUpdatedAt=Date.now();
   writeLocal("sfl_market_price_feed_cache",JSON.stringify(prices));writeLocal("sfl_market_price_feed_updated",state.priceFeedUpdatedAt);
   const byKey=prices.prices;
   state.marketItems=state.marketItems.map(item=>({...item,latest:item.latest??(isResourceItem(item)?null:byKey[item.name]??byKey[item.key]??null)}));
  }
  saveMarketCache();
  setStatus("P2P actualizado · "+state.marketItems.length+" objetos","ok");
  checkMarketAlarms("p2p");
  renderIfCurrent(["overview","market","inventory","production","resource-nodes","my-animals","animals","cooking","crafting","collectibles","shops","alerts"]);
 }catch(error){
  if(state.marketItems.length){
   const savedAt=state.marketMeta?.captured_at??state.marketLoadedAt;
   setStatus("P2P guardado · "+state.marketItems.length+" objetos · "+timestamp(savedAt),"warn");
   renderIfCurrent(["overview","market","inventory","production","resource-nodes","my-animals","animals","cooking","crafting","collectibles","shops","alerts"]);
   showToast("No se pudo conectar al servidor. Se conservan los últimos datos P2P guardados localmente.");
  }else{
   setStatus("Mercado no disponible · sin copia local","warn");
   showToast("No se pudo actualizar el mercado: "+error.message);
  }
  console.error("No se pudo actualizar el mercado:",error);
 }finally{state.marketLoading=false;}
}
async function loadSequencePrices(){
 const host=$("#marketMetaLine");if(host&&state.page==="market")host.innerHTML=tag("Consultando Sequence…","warn");
 try{
  const response=await fetch("https://sfl.world/api/v1/prices",{cache:"no-store"});
  if(!response.ok)throw new Error("Sequence HTTP "+response.status);
  const payload=await response.json();
  state.sequenceItems=sequenceItemsFromPayload(payload);
  if(!state.sequenceItems.length)throw new Error("La API no devolvió cotizaciones Sequence reconocibles.");
  state.marketLastRefreshAt=Date.now();
  ensurePriceWidgetDefaults();
  recordSequencePriceSnapshots();
  syncPriceWidgetControls();
  if($("#marketTable"))renderMarketFiltered();
  checkMarketAlarms("sequence");
  if($("#priceWidgetRows"))renderPriceWidget();
  if($("#priceLookupValue"))renderPriceLookup();
  if($("#alarmRows"))renderAlarms();
  setStatus("Sequence cargado · "+state.sequenceItems.length+" objetos","ok");
 }catch(error){
  if(host&&state.page==="market")host.innerHTML=tag("Sequence no disponible","warn")+" "+esc(error.message);
  showToast("Sequence no está disponible: "+error.message);
  console.warn("No se pudo actualizar Sequence:",error);
 }
}
function refreshSelectedMarket(){
 return state.marketSource==="sequence"?loadSequencePrices():loadMarket();
}
let marketRefreshTimer=null;
function startMarketAutoRefresh(){
 if(marketRefreshTimer!==null)return;
 marketRefreshTimer=window.setInterval(()=>{
  if(!navigator.onLine||document.visibilityState==="hidden")return;
  refreshSelectedMarket();
 },15*60*1000);
 document.addEventListener("visibilitychange",()=>{
  if(document.visibilityState==="visible"&&navigator.onLine&&Date.now()-(state.marketLastRefreshAt||0)>=15*60*1000)refreshSelectedMarket();
 });
}
function sequenceHistoryPoints(name,range){
 const cutoff=Date.now()-rangeDurationMs(range);
 const key=Object.keys(state.sequencePriceHistory||{}).find(value=>value.toLowerCase()===String(name).toLowerCase())||name;
 return (state.sequencePriceHistory[key]||[]).filter(point=>Number(point.t)>=cutoff&&Number.isFinite(Number(point.p)));
}
function checkMarketAlarms(market){
 let changed=false;
 state.alarms.forEach(alarm=>{
  if((alarm.market||"p2p")!==market||alarm.enabled===false)return;
  const price=currentMarketPrice(market,alarm.item);if(price===null)return;
  const reached=alarm.kind==="buy"?price<=Number(alarm.target):price>=Number(alarm.target);
  if(reached&&alarm.armed!==false){
   alarm.armed=false;alarm.lastTriggeredAt=Date.now();changed=true;
   notifyMarketAlarm(alarm,price);
  }else if(!reached&&alarm.armed===false){
   alarm.armed=true;changed=true;
  }
 });
 if(changed){saveLocal();if($("#alarmRows"))renderAlarms();}
}
function notifyMarketAlarm(alarm,price){
 const title=(alarm.kind==="buy"?"Comprar ":"Vender ")+alarm.item;
 const body="Precio actual: "+fmt(price)+" FLOWER · Objetivo: "+fmt(alarm.target);
 if("Notification" in window&&Notification.permission==="granted"){
  try{new Notification(title,{body,tag:"alarmasfl-"+alarm.id});return;}catch(error){console.warn("No se pudo mostrar notificación:",error);}
 }
 if(document.visibilityState==="visible")showToast(title+" · "+body);
}
async function requestMarketNotifications(){
 if(!("Notification" in window)){showToast("Este navegador no admite notificaciones.");return;}
 try{
  const permission=await Notification.requestPermission();
  showToast(permission==="granted"?"Notificaciones activadas.":"No se concedió permiso para notificaciones.");
 }catch(error){showToast("No se pudieron activar las notificaciones: "+error.message);}
}
async function connectFarm(idOverride){
 const id=String(idOverride??$("#farmId")?.value??state.farmId).trim();
 if(!id){showToast("Introduce tu Farm ID.");return;}
 setStatus("Consultando granja…","warn");
 const target=$("#farmMessage");if(target)target.textContent="Consultando el servidor de AlarmaSFL…";
 try{
  const response=await api("/v1/farm/"+encodeURIComponent(id));
  const data=response.data??response;
  if(!data||typeof data!=="object")throw new Error("La API devolvió una granja vacía.");
  state.farm=response;state.farmId=id;
  writeLocal("sfl_farm_id",id);store("sfl_farm_data",response);writeLocal("sfl_farm_saved_at",Date.now());
  setStatus("Granja conectada · #"+id,"ok");
  addAudit("Granja","Conexión de perfil",["Farm ID: "+id,"Fuente: "+(response.source||"Community API")],
    ["GET /v1/farm/{id}","Respuesta recibida desde el Worker; la clave de Community API permanece en el servidor."],
    "Perfil cargado. Campos disponibles: "+Object.keys(data.farm||data).join(", "),[]);
  if(target)target.textContent="Granja conectada correctamente.";
  render();
 }catch(error){
  if(id===state.farmId&&state.farm){
   setStatus("Granja guardada · sin actualización","warn");
   if(target)target.textContent="Se conserva el último perfil guardado en este dispositivo. Para refrescarlo hace falta conexión al servidor.";
   showToast("No se pudo actualizar la granja; se mantiene el perfil guardado localmente.");
   render();
   return;
  }
  setStatus("No se pudo conectar la granja","warn");
  if(target)target.textContent=error.message;
  showToast("Error al cargar la granja: "+error.message);
 }
}
function navRender(){
 const nav=$("#navigation");nav.innerHTML="";
 NAV_GROUPS.forEach(group=>{
  const details=document.createElement("details");details.className="nav-group";
  details.open=group.title===(PAGE_META[state.page]?.group)||group.title==="TU GRANJA"||group.title==="ALARMASFL";
  const makeItems=items=>'<div class="nav-items">'+items.map(item=>
   '<button type="button" class="nav-item" data-page="'+item[0]+'"><span class="nav-icon">'+item[3]+'</span><span>'+esc(item[1])+'</span></button>'
  ).join("")+'</div>';
  let content="";
  if(group.title==="EL JUEGO"){
   const categories=new Map();
   group.items.forEach(item=>{const key=item[4]||"OTROS";if(!categories.has(key))categories.set(key,[]);categories.get(key).push(item);});
   content=[...categories.entries()].map(([category,items])=>
    '<section class="nav-subgroup"><div class="nav-subgroup-title">'+esc(category)+'</div>'+makeItems(items)+'</section>'
   ).join("");
  }else content=makeItems(group.items);
  details.innerHTML='<summary>'+esc(group.title)+'</summary>'+content;
  nav.appendChild(details);
 });
 $$("#navigation [data-page]").forEach(button=>button.classList.toggle("active",button.dataset.page===state.page));
}
function navFilter(){
 const query=$("#navSearch").value.trim().toLowerCase();
 $$("#navigation .nav-group").forEach(group=>{
  let visible=0;
  $$(".nav-item",group).forEach(button=>{
   const item=PAGE_META[button.dataset.page],match=!query||(item.title+" "+item.description+" "+(item.category||"")).toLowerCase().includes(query);
   button.hidden=!match;if(match)visible++;
  });
  $$(".nav-subgroup",group).forEach(section=>{section.hidden=!$$(".nav-item",section).some(button=>!button.hidden);});
  group.hidden=visible===0;if(query&&visible)group.open=true;
 });
}
function render(){
 const meta=PAGE_META[state.page]||PAGE_META.overview;
 $("#breadcrumb").textContent=meta.group+(meta.category?" / "+meta.category:"")+" / ALARMASFL";
 $("#pageTitle").textContent=meta.title;
 $("#pageIntro").textContent=meta.description+". Las cifras del perfil se cargan automáticamente; los datos que no estén en la respuesta del juego quedan identificados como pendientes.";
 const root=$("#pageRoot");
 try{
  root.innerHTML=pageContent(state.page);
  $$("#navigation [data-page]").forEach(button=>button.classList.toggle("active",button.dataset.page===state.page));
  const activeNav=$$("#navigation [data-page]").find(button=>button.dataset.page===state.page);
  const activeGroup=activeNav?.closest(".nav-group");if(activeGroup)activeGroup.open=true;
  writeLocal("sfl_web_page",state.page);
  bindPage();
 }catch(error){
  console.error("No se pudo renderizar la página "+state.page,error);
  root.innerHTML='<article class="card page-error"><div class="metric-label">ERROR DE INTERFAZ</div><h2>'+esc(meta.title)+'</h2><p>Esta sección encontró un dato o control que todavía no puede procesar.</p><pre class="error-detail"></pre><button class="btn btn-soft" type="button" data-action="refresh-page">Volver a cargar la sección</button></article>';
  const detail=$(".error-detail",root);if(detail)detail.textContent=String(error?.message||error);
 }
}
function renderIfCurrent(ids){if(ids.includes(state.page))render();}
function pageContent(id){
 switch(id){
  case"overview":return overviewPage();
  case"guide":return guidePage();
  case"map":return mapPage();
  case"my-animals":return myAnimalsPage();
  case"deliveries":return deliveryPage(true);
  case"digging":return diggingPage();
  case"chapter":return chapterPage();
  case"production":return productionPage();
  case"aging-shed":return agingPage();
  case"factions":return factionPage();
  case"inventory":return inventoryPage();
  case"simulator":return simulatorPage();
  case"skills":return skillsPage();
  case"events":return eventsPage();
  case"animals":return animalsReferencePage();
  case"auctions":return auctionsPage();
  case"buildings":return buildingsPage();
  case"bumpkin-level":return bumpkinPage();
  case"chests":return chestsPage();
  case"coin-converter":return coinConverterPage();
  case"collectibles":return collectiblesPage();
  case"cooking":return recipePage("cooking");
  case"crafting":return recipePage("crafting");
  case"expansions":return expansionsPage();
  case"fishing":return fishingPage();
  case"flowers":return flowersPage();
  case"market":return marketPage();
  case"news":return newsPage();
  case"npc-deliveries":return deliveryPage(false);
  case"pets":return petsPage();
  case"pumpkin-pete-quests":return petePage();
  case"resource-nodes":return resourceNodesPage();
  case"shops":return shopsPage();
  case"statistics":return statisticsPage();
  case"videos":return referencesPage("videos");
  case"alerts":return alertsPage();
  case"calculators":return calculatorsPage();
  case"audit":return auditPage();
  default:return referencesPage(id);
 }
}
function overviewPage(){
 const farm=farmObject(),inventory=farmInventory(),inventoryCount=Object.keys(inventory).length;
 const inventoryValue=Object.entries(inventory).reduce((sum,[name,raw])=>{
  const qty=inventoryAmount(raw),price=marketPrice(name);return sum+(price!==null?qty*price:0);
 },0);
 const priced=Object.entries(inventory).filter(([name])=>marketPrice(name)!==null).length;
 const activeAlarms=state.alarms.filter(item=>item.enabled).length;
 const currentItems=state.marketItems.length;
 return '<section class="hero"><div class="hero-kicker">SUNFLOWER LAND · CENTRO DE CONTROL</div><h2>Tu granja, con los números claros.</h2><p>Compara producción, costes de reposición y valor real de mercado. Los precios de referencia son ventas P2P verificadas; el floor se mantiene separado.</p><div class="hero-actions">'+actionButton("Conectar mi granja","open-farm","btn")+' '+pageLink("market","Abrir mercado","btn")+' '+pageLink("simulator","Abrir simulador","btn")+'</div></section>'+
 '<div class="grid grid-auto">'+metric("Estado de granja",farm?"Conectada":"Sin conectar",state.farmId?"Farm ID #"+esc(state.farmId):"Se conecta con Farm ID, sin wallet ni firma")+
 metric("Objetos de mercado",fmt(currentItems),state.marketMeta?"Catálogo capturado: "+timestamp(state.marketMeta.captured_at):"Sin catálogo cargado")+
 metric("Inventario",farm?fmt(inventoryCount)+" tipos":"—",farm?priced+" con venta P2P verificada":"Conecta la granja para valorar")+
 metric("Valor inventario P2P",farm?flower(inventoryValue):"—","Suma parcial solo de objetos con precio")+
 '</div>'+
 card("Conectar granja",'<div class="toolbar">'+field("Farm ID","farmId","Número de granja",state.farmId)+actionButton("Conectar / actualizar","connect-farm","btn btn-primary")+'<span id="farmMessage" class="help"></span></div><div class="toolbar">'+field("Comisión manual (%)","manualFee","Vacío = detectar por isla/VIP",state.feeRate===null?"":fmt(state.feeRate*100))+actionButton("Guardar comisión","save-fee","btn btn-soft")+'<span class="help">Auto: isla y VIP cuando el perfil contiene ambos datos.</span></div><p class="help">Solo lectura. La clave de Community API se mantiene en el Worker del proyecto y no se solicita en este navegador.</p>')+
 '<div class="split">'+card("Mercado P2P",'<div class="list-row"><span>Última captura de catálogo</span><b>'+(state.marketMeta?timestamp(state.marketMeta.captured_at):"Sin datos")+'</b></div><div class="list-row"><span>Ventas por unidad verificadas</span><b>'+state.marketItems.filter(x=>number(x.latest??x.referencePrice)>0).length+'</b></div><div class="list-row"><span>Precio FLOWER / USD</span><b>'+(state.marketMeta?.flower_price_usd?fmt(state.marketMeta.flower_price_usd)+" USD":"—")+'</b></div><div class="page-actions">'+pageLink("market","Ver mercado","btn btn-soft")+'</div>')+
 card("Tu actividad",'<div class="list-row"><span>Alarmas activas</span><b>'+activeAlarms+'</b></div><div class="list-row"><span>Objetos seguidos</span><b>'+state.watch.size+'</b></div><div class="list-row"><span>Cálculos auditados</span><b>'+state.audit.length+'</b></div><div class="page-actions">'+pageLink("alerts","Gestionar alarmas","btn btn-soft")+' '+pageLink("audit","Abrir auditoría","btn")+'</div>')+'</div>'+
 card("Qué revisar ahora",'<div class="grid grid-auto">'+[
 ["Producción","Compara cosechas, frutas, invernadero y nodos.","production"],
 ["Entregas","Comprueba el coste P2P de los ingredientes antes de entregar.","deliveries"],
 ["Animales","Revisa alimento, XP y valor de los productos.","my-animals"],
 ["Inventario","Decide qué conservar, usar o vender.","inventory"]
 ].map(x=>'<div class="card"><div class="metric-label">HERRAMIENTA</div><h3>'+x[0]+'</h3><p class="muted small">'+x[1]+'</p>'+pageLink(x[2],"Abrir","btn btn-sm btn-soft")+'</div>').join("")+'</div>');
}
function inventoryAmount(value){
 if(typeof value==="number"||typeof value==="string")return number(value)||0;
 if(value&&typeof value==="object")return number(value.amount??value.quantity??value.value??value.count??value.balance)||0;
 return 0;
}
function guidePage(){
 const farm=farmObject(),progress=parseStored("sfl_guide_progress",{});
 return card("Etapa y objetivos de la granja","<p>Los datos detectados en el perfil se muestran como datos de granja. Los objetivos y prioridades se guardan localmente.</p>"+
 '<div class="grid grid-auto">'+field("Nivel Bumpkin","guideLevel","Nivel",farm?.bumpkin?.experience?.level??farm?.bumpkin?.level??progress.level??"")+field("Isla","guideIsland","Isla",farm?.island?.type??progress.island??"")+field("Reputación","guideReputation","Rango",progress.reputation??"")+field("Próxima expansión","guideExpansion","Destino",progress.expansion??"")+field("Objetivo personal","guideGoal","Qué quieres conseguir",progress.goal??"")+'</div>'+
 actionButton("Guardar progreso","save-guide","btn btn-primary"))+
 card("Checklist diaria",'<div id="guideChecklist"></div><p class="help">La lista es local a este navegador. Los requisitos de expansión no se estiman.</p>');
}
function collectPlaced(farm){
 const sourceKeys=["crops","trees","stones","iron","gold","crimstones","sunstones","oilReserves","fruitPatches","flowers","buildings","henHouse","barn","pigpen","beehives","greenhouse","fishingPonds"];
 const placed=[];
 sourceKeys.forEach(key=>{
  const data=farm?.[key];if(!data||typeof data!=="object")return;
  const entries=Array.isArray(data)?data.map((v,i)=>[String(i),v]):Object.entries(data);
  entries.forEach(([id,raw])=>{
   if(!raw||typeof raw!=="object")return;
   const obj=raw.item&&typeof raw.item==="object"?raw.item:raw;
   const position=obj.position||obj.coordinates||obj;
   const x=number(position.x??position.col??position.column),y=number(position.y??position.row);
   if(x===null||y===null)return;
   placed.push({id,name:obj.name||obj.type||key,x:Math.round(x),y:Math.round(y),group:key,raw:obj});
  });
 });
 return placed;
}
function mapPage(){
 const farm=farmObject();if(!farm)return card("Mapa de tu isla",emptyState("Conecta tu granja","El mapa necesita la respuesta de tu perfil. No se dibujan posiciones inventadas.",pageLink("overview","Conectar granja","btn btn-primary")));
 const placed=collectPlaced(farm);
 const groups=["crops","trees","stones","iron","gold","crimstones","sunstones","oilReserves","fruitPatches","flowers","buildings"];
 const summary=groups.map(key=>[key,Object.keys(farm[key]||{}).length]);
 if(!placed.length)return card("Mapa de tu isla",note("La respuesta de tu granja contiene estos grupos, pero todavía no se localizaron coordenadas x/y válidas para dibujar el mapa. Se muestran los conteos reales sin inventar posiciones." )+table(["Capa","Objetos en el perfil"],summary.map(x=>[esc(x[0]),fmt(x[1])]))+
 '<p class="help">Cuando el payload incluya coordenadas o posiciones, el mapa las representará sobre una cuadrícula.</p>');
 const xs=placed.map(x=>x.x),ys=placed.map(x=>x.y),minX=Math.min(...xs),maxX=Math.max(...xs),minY=Math.min(...ys),maxY=Math.max(...ys),width=maxX-minX+1,height=maxY-minY+1;
 if(width*height>1600)return card("Mapa de tu isla",note("La cuadrícula devuelta supera 1.600 celdas; se muestra un listado para mantener la interfaz fluida.")+table(["Objeto","Grupo","X","Y"],placed.map(x=>[esc(x.name),esc(x.group),x.x,x.y])));
 const cells=new Map(placed.map(x=>[x.x+","+x.y,x]));
 const html='<div class="board" style="grid-template-columns:repeat('+width+',minmax(0,1fr));max-width:100%">'+Array.from({length:width*height},(_,index)=>{
  const x=minX+index%width,y=minY+Math.floor(index/width),item=cells.get(x+","+y);
  return '<button class="board-cell" type="button" style="min-height:32px;font-size:10px" title="'+esc(item?item.name+" · "+item.group:"Vacío")+'" aria-label="'+esc(item?item.name:"Vacío")+'">'+(item?esc(String(item.name).slice(0,2)):"")+'</button>';
 }).join("")+'</div>';
 return card("Mapa de tu isla",'<div class="statline">'+tag(placed.length+" objetos colocados","good")+' '+tag(width+" × "+height+" celdas")+'</div>'+html+
 table(["Grupo","Elementos"],summary.map(x=>[esc(x[0]),fmt(x[1])]))+
 '<p class="help">Cada marca procede de las coordenadas presentes en la respuesta de la granja.</p>');
}
const ANIMAL_LEVEL_XP={
 Chicken:[0,60,120,240,360,480,660,840,1020,1200,1440,1680,1920,2160,2400,2720],
 Cow:[0,180,360,720,1080,1440,1980,2520,3060,3600,4320,5040,5760,6480,7200,8160],
 Sheep:[0,120,240,480,720,960,1320,1680,2040,2400,2880,3360,3840,4320,4800,5440],
 Pig:[0,180,360,720,1080,1440,1980,2520,3060,3600,4320,5040,5760,6480,7200,8160]
};
function animalLevelFromXP(type,rawXP){
 const xp=number(rawXP);if(xp===null)return {level:null,next:null};
 const thresholds=ANIMAL_LEVEL_XP[String(type||"")];
 if(!thresholds)return {level:null,next:null};
 let level=0;for(let i=1;i<thresholds.length;i++){if(xp>=thresholds[i])level=i;else break;}
 return {level,next:level>=15?null:Math.max(0,thresholds[level+1]-xp)};
}
function farmAnimalGroups(){
 const farm=farmObject();if(!farm)return [];
 const gameTypes={"Gallina":"Chicken","Vaca":"Cow","Oveja":"Sheep","Cerdo":"Pig"};
 return ANIMALS.map(animal=>{
  const building=farm?.[animal.key]||{};
  const source=building?.animals&&typeof building.animals==="object"?building.animals:{};
  const expected=gameTypes[animal.name];
  const entries=Object.entries(source).filter(([,raw])=>
   raw&&typeof raw==="object"&&String(raw.type||"").toLowerCase()===expected.toLowerCase()
  );
  return {animal,count:entries.length,entries,capacity:number(building.capacity??building.level??null),buildingLevel:number(building.level)};
 });
}
function animalMarketRevenue(animal){
 const names=Object.keys(animal.produce);
 const prices=Object.fromEntries(names.map(name=>[name,marketPrice(name)]));
 const fees=Object.fromEntries(names.map(name=>[name,currentFee(name)]));
 return CORE.productBasketValue(animal.produce,prices,fees);
}
function farmSkillRank(name){
 const raw=farmObject()?.bumpkin?.skills?.[name];
 return Math.max(0,Math.min(3,Math.trunc(number(raw?.level??raw)??0)));
}
function farmHasPlacedAnimalBoost(name){
 const farm=farmObject();if(!farm)return false;
 return [farm.collectibles,farm.home?.collectibles,farm.interior?.ground?.collectibles,farm.interior?.level_one?.collectibles].some(location=>{
  if(!location||typeof location!=="object")return false;
  const value=location[name];return Array.isArray(value)?value.length>0:!!value;
 });
}
function farmHasEquippedAnimalWearable(name){
 const equipped=farmObject()?.bumpkin?.equipped;
 return !!equipped&&typeof equipped==="object"&&Object.values(equipped).some(value=>String(value?.name??value)===name);
}
function animalSleepModel(animalName,feedBuff=null){
 let duration=ANIMAL_SLEEP_MS;const used=[];
 const apply=(label,factor)=>{duration*=factor;used.push(label+" ×"+factor);};
 if(animalName==="Gallina"){
  if(farmHasPlacedAnimalBoost("El Pollo Veloz")){duration-=7200000;used.push("El Pollo Veloz −2 h");}
  if(farmHasPlacedAnimalBoost("Speed Chicken"))apply("Speed Chicken",.9);
  if(farmHasPlacedAnimalBoost("Janitor Chicken"))apply("Janitor Chicken",.95);
  if(farmHasPlacedAnimalBoost("Flamingo Chicken"))apply("Flamingo Chicken",.975);
 }
 if(animalName==="Oveja"){
  if(farmHasEquippedAnimalWearable("Dream Scarf"))apply("Dream Scarf",.8);
  if(farmHasPlacedAnimalBoost("Farm Dog"))apply("Farm Dog",.75);
  if(farmHasPlacedAnimalBoost("Beetle Sheep"))apply("Beetle Sheep",.925);
 }
 if(animalName==="Vaca"){
  if(farmHasPlacedAnimalBoost("Mammoth"))apply("Mammoth",.75);
  if(farmHasPlacedAnimalBoost("Ascended Cow"))apply("Ascended Cow",.975);
 }
 if(inventoryAmount(farmInventory()["Wrangler"])>0)apply("Wrangler",.9);
 const restless=farmSkillRank("Restless Animals");
 if(restless)apply("Restless Animals",[.9,.85,.8][restless-1]);
 if(feedBuff==="Truffle Seasoning")apply("Truffle Seasoning",.5);
 return {baseMs:ANIMAL_SLEEP_MS,effectiveMs:Math.max(0,duration),used};
}
function animalSkillOutputModifier(animalName,product){
 const rank=name=>farmSkillRank(name);let flat=0,multiplier=1;const used=[];
 const add=(name,amount)=>{if(amount){flat+=amount;used.push(name+" "+(amount>0?"+":"")+fmt(amount));}};
 if(["Egg","Wool","Milk"].includes(product)){
  const r=rank("Abundant Harvest");if(r)add("Abundant Harvest",[.2,.35,.5][r-1]);
 }
 if(["Feather","Leather","Merino Wool"].includes(product)){
  const r=rank("Fine Fibers");if(r)add("Fine Fibers",[.1,.15,.2][r-1]);
  for(const skill of ["Featherweight","Merino Whisperer","Leathercraft Mastery"]){
   const level=rank(skill);if(!level)continue;
   const target=skill==="Featherweight"?"Feather":skill==="Merino Whisperer"?"Merino Wool":"Leather";
   const buff=skill==="Featherweight"?[.35,.45,.55]:skill==="Merino Whisperer"?[.35,.6,.9]:[.35,.6,.8];
   const value=product===target?buff[level-1]:-[.1,.15,.2][level-1];
   add(skill,value);
  }
 }
 if(product==="Truffle"){
  const r=rank("Truffle Yield");if(r){multiplier=1+[.1,.2,.3][r-1];used.push("Truffle Yield ×"+fmt(multiplier));}
 }
 return {flat,multiplier,used};
}
function animalFeedModifiers(animalName){
 let quantityMultiplier=1,xpMultiplier=1;const used=[];
 const multiply=(label,value)=>{quantityMultiplier*=value;used.push(label+" ×"+value);};
 if(animalName==="Gallina"){
  if(farmHasPlacedAnimalBoost("Fat Chicken"))multiply("Fat Chicken",.9);
  if(farmHasPlacedAnimalBoost("Cluckulator"))multiply("Cluckulator",.75);
 }
 if(animalName==="Vaca"&&farmHasPlacedAnimalBoost("Dr Cow"))multiply("Dr Cow",.95);
 if(animalName==="Oveja"&&farmHasPlacedAnimalBoost("Mermaid Sheep"))multiply("Mermaid Sheep",.95);
 if(["Vaca","Oveja"].includes(animalName)&&farmHasEquippedAnimalWearable("Infernal Bullwhip"))multiply("Infernal Bullwhip",.5);
 const efficient=farmSkillRank("Efficient Feeding");
 if(efficient)multiply("Efficient Feeding",[.95,.94,.925][efficient-1]);
 const dietSkills={"Clucky Grazing":"Gallina","Sheepwise Diet":"Oveja","Cow-Smart Nutrition":"Vaca","Swill Savvy":"Cerdo"};
 for(const [skill,target] of Object.entries(dietSkills)){
  const rank=farmSkillRank(skill);if(!rank)continue;
  multiply(skill,animalName===target?[.75,.65,.5][rank-1]:[1.5,1.55,1.65][rank-1]);
 }
 const chonky=farmSkillRank("Chonky Feed");
 if(chonky){
  const quantity=[1.5,1.75,2][chonky-1],xp=[2,2.5,3][chonky-1];
  multiply("Chonky Feed (cantidad)",quantity);xpMultiplier*=xp;used.push("Chonky Feed (XP) ×"+xp);
 }
 if(farmHasEquippedAnimalWearable("Pig Onesie")){xpMultiplier*=1.05;used.push("Pig Onesie (XP) ×1.05");}
 return {quantityMultiplier,xpMultiplier,used};
}
function animalBaseFoodInputs(feedName){
 return STANDARD_FOOD_INGREDIENTS[feedName]||[];
}
function animalIngredientCost(inputs){
 if(!inputs?.length)return {cost:null,missing:["receta no disponible"],details:[]};
 let cost=0;const details=[],missing=[];
 for(const [name,quantity] of inputs){const price=marketBuyPrice(name);if(price===null){missing.push(name);continue;}
  const total=price*quantity;cost+=total;details.push({name,quantity,price,total});}
 return {cost:missing.length?null:cost,missing,details};
}
function animalFeedCandidates(animal,stage,stageIndex,xpRequired){
 const candidates=[],modifiers=animalFeedModifiers(animal.name);
 const foodQty=(ANIMAL_REQUIRED_FOOD[animal.name]||1)*modifiers.quantityMultiplier;
 const data=animal.name==="Cerdo"?PIG_FEED_DATA:STANDARD_FEED_DATA;
 data.forEach(feed=>{
  const xpPerAction=(feed.xp[stageIndex]||0)*modifiers.xpMultiplier;if(xpPerAction<=0)return;
  let priced;
  if(animal.name==="Cerdo"){
   const allOptions=feed.ingredients.map(([name,quantity])=>({name,quantity,price:marketBuyPrice(name)}));
   const options=allOptions.filter(item=>item.price!==null).sort((a,b)=>a.price*a.quantity-b.price*b.quantity);
   const best=options[0],missing=allOptions.filter(item=>item.price===null).map(item=>item.name);
   priced=best?{cost:best.price*best.quantity,missing,details:[{name:best.name,quantity:best.quantity,price:best.price,total:best.price*best.quantity}]}:
    {cost:null,missing:feed.ingredients.map(([name])=>name),details:[]};
  }else priced=animalIngredientCost(feed.ingredients);
  const result=CORE.animalFeedPlan({xpRequired,foodQuantity:foodQty,feeds:[{name:feed.name,xpPerAction,unitCost:priced.cost,ingredients:priced.details,verified:priced.cost!==null}]}).plans[0];
  if(result)candidates.push({...result,kind:"food",missing:priced.missing,modifiers:modifiers.used,ingredients:priced.details.map(item=>({...item,quantity:item.quantity*result.totalUnits,total:item.total*result.totalUnits}))});
 });
 BEETLES.forEach(beetle=>{
  const price=marketBuyPrice(beetle.name);
  const result=CORE.animalFeedPlan({xpRequired,foodQuantity:1,feeds:[{name:beetle.name,xpPerAction:beetle.xp,unitCost:price,kind:"beetle",verified:price!==null}]}).plans[0];
  if(result)candidates.push({...result,kind:"beetle",missing:price===null?[beetle.name]:[],ingredients:price===null?[]:[{name:beetle.name,quantity:result.actions,price,total:result.totalCost}],modifiers:[]});
 });
 return candidates.sort((a,b)=>(a.totalCost??Infinity)-(b.totalCost??Infinity));
}
function animalFeedComparisonRows(){
 const rows=[];
 ANIMALS.forEach(animal=>animal.stages.forEach((stage,stageIndex)=>{
  const xpRequired=animal.xp.slice(stage.from-1,stage.to).reduce((sum,value)=>sum+value,0);
  const candidates=animalFeedCandidates(animal,stage,stageIndex,xpRequired);
  const favoriteReference=stage.cost/xpRequired*1000,best=candidates.find(item=>item.totalCost!==null);
  const candidateText=candidates.map(item=>{
   const cost=item.totalCost===null?"sin floor P2P verificado":flower(item.totalCost);
   const inputs=item.ingredients?.length?" · "+item.ingredients.map(v=>esc(v.name)+" ×"+fmt(v.quantity)+" @ "+flower(v.price)).join(", "):"";
   const missingText=item.missing?.length?" · otras opciones sin precio: "+item.missing.map(esc).join(", "):"";
   return "<b>"+esc(item.name)+"</b>: "+fmt(item.actions)+" acciones · "+cost+inputs+missingText+(item.modifiers?.length?" · "+esc(item.modifiers.join(", ")):"");
  });
  const missing=[...new Set(candidates.flatMap(x=>x.missing||[]))];
  rows.push([animal.name,stage.from+"→"+stage.to,fmt(xpRequired),esc(stage.food),flower(favoriteReference),
   candidateText.join("<br>")||"Datos de alimentación no disponibles",
   best?esc(best.name)+" · "+flower(best.costPer1000Xp)+" / 1.000 XP":"Pendiente",
   missing.length?tag("Cobertura parcial: "+missing.length+" entradas sin precio","warn"):tag("Todas las entradas cotizadas","good")]);
 }));
 return rows;
}
function animalPageContent(showFarm){
 const rows=ANIMALS.map(animal=>{
  let xpTotal=0,costTotal=0;
  const levelRows=animal.xp.map((xp,index)=>{
   xpTotal+=xp;
   const stage=animal.stages.find(s=>index+1>=s.from&&index+1<=s.to);
   const cost=stage?stage.cost/(stage.to-stage.from+1):null;costTotal+=cost||0;
   const output=Object.entries(animal.produce).map(([name,values])=>{
    const p=marketPrice(name);return values[index]===0?null:values[index]+" "+name+(p===null?"":" · "+flower(values[index]*p));
   }).filter(Boolean).join(" + ")||"—";
   return [index+1,fmt(xp),fmt(xpTotal),esc(stage?.food||"—"),flower(cost),esc(output)];
  });
  const production=animalMarketRevenue(animal);
  const animalRevenue=production.gross;
  const netRevenue=production.saleNet;
  const stageFeedTotal=animal.stages.reduce((sum,stage)=>sum+stage.cost,0);
  const feedCostConsistent=Math.abs(stageFeedTotal-animal.feed)<=0.0015;
  const feed=feedCostConsistent?animal.feed:null;
  const netBalance=netRevenue!==null&&feed!==null?netRevenue-feed:null;
  const feedAuditNote=feedCostConsistent?"Suma de etapas y total coinciden.":"Inconsistencia: total registrado "+fmt(animal.feed)+" vs suma de etapas "+fmt(stageFeedTotal)+" FLOWER."; 
  return card(animal.name+" · "+animal.building,
   '<div class="statline">'+tag("Desbloqueo nivel "+animal.unlock)+' '+tag("Compra "+animal.coins+" Coins")+' '+tag("Ración ×"+animal.ration)+'</div>'+
   '<p class="muted small">XP exacta por nivel. El coste histórico por tramo se conserva como referencia aproximada. La comparación inferior calcula aparte ingredientes y floors P2P actuales. Los productos por nivel parten de la producción base. El valor total suma todos los niveles 1–15; no compara solo el último nivel contra el coste completo.</p>'+
   table(["Nivel","XP del nivel","XP acumulada","Comida favorita","Coste aprox. FLOWER","Productos por nivel"],levelRows)+
   '<div class="grid grid-auto">'+metric("Coste feed 0→15",flower(feed),feedAuditNote)+
   metric("Valor bruto P2P niveles 1–15",flower(animalRevenue),production.missing.length?"Faltan cotizaciones: "+production.missing.join(", "):"Suma de todos los productos por nivel")+
   metric("Valor neto tras impuestos",flower(netRevenue),production.missingTax.length?"Falta impuesto de: "+production.missingTax.join(", "):"Impuesto aplicado por tipo de producto e isla")+
   metric("Balance total 1–15",flower(netBalance),feedCostConsistent?"Producción neta total − coste feed 0→15":"Pendiente por discrepancia en los costes de comida")+'</div>'+
   '<p class="help">Bucle en nivel 15: '+animal.loopXP+" XP por vuelta. El cálculo de rentabilidad no incluye construcción, Coins ni buffs aún no conectados.</p>"+
   '<button class="btn btn-sm btn-soft" data-audit-animal="'+esc(animal.name)+'">Auditar progresión</button>');
 }).join("");
 if(!showFarm)return card("Referencia de animales","<p>Consulta por nivel y compara alimentos, Slops y escarabajos. Los costes actuales se reconstruyen con ingredientes y floors P2P verificados. Los precios que falten quedan pendientes.</p>"+
 '<div class="toolbar">'+selectField("Comparación de alimentación","animalMode",[["favorite","Comida favorita"],["profitable","Comida más rentable"]],state.animalMode)+'</div>'+
 (state.animalMode==="profitable"?
  '<div class="note">Coste por 1.000 XP con ingredientes reales por acción y floors P2P verificados. Aplica Efficient Feeding, dietas por especie y Chonky Feed cuando aparecen en tu build. El cerdo usa las recetas oficiales de Slop. Los precios ausentes siguen pendientes.</div>'+
  table(["Animal","Etapa","XP etapa","Comida favorita","Coste favorita / 1.000 XP","Coste de otras comidas y escarabajos","Mejor entre datos disponibles","Cobertura"],animalFeedComparisonRows()):
  '<div class="note note-green">Mostrando los costes históricos por tramo. Cambia el selector para comparar alimentos y escarabajos con cotizaciones P2P actuales.</div>')+
 '<div class="statline">'+tag(FEEDS.length+" alimentos considerados")+' '+tag(ANIMALS.length+" animales")+' '+tag("Precio de compra = floor P2P")+'</div>')+rows;
 const groups=farmAnimalGroups();
 const farmRows=groups.map(({animal,count,entries})=>[animal.name,count,entries.map(([id,raw])=>esc(raw.name||raw.type||id)).join(", ")||"Sin animales leídos"]);
 return card("Tus animales y mascotas",state.farm?table(["Animal","Cantidad detectada","Identificación"],farmRows):emptyState("Conecta tu granja","El informe usa henHouse, barn y pigpen cuando esos grupos aparecen en el perfil.",pageLink("overview","Conectar granja","btn btn-primary")))+animalPageContent(false);
}
function animalNextClaimProjection(item){
 const def=ANIMALS.find(animal=>animal.name===({"Chicken":"Gallina","Cow":"Vaca","Sheep":"Oveja","Pig":"Cerdo"}[String(item.animal)]||item.animal));
 const level=number(item.level);if(!def||level===null||level<1||level>15)return [];
 const index=Math.trunc(level)-1;
 return Object.entries(def.produce).map(([name,values])=>{
  const base=values[index]||0,mod=animalSkillOutputModifier(def.name,name);
  const quantity=Math.max(0,base*mod.multiplier+mod.flat),price=marketPrice(name),fee=currentFee(name);
  const net=price!==null&&fee!==null?quantity*price*(1-fee):null;
  return {animal:item.id,animalName:def.name,level,product:name,quantity,price,fee,net,boosts:mod.used};
 }).filter(row=>row.quantity>0);
}
function animalRemainingLabel(awakeAt){
 const value=number(awakeAt);if(value===null)return "No disponible";
 const ms=Math.abs(value)<1e12?value*1000:value,remaining=ms-Date.now();
 if(remaining<=0)return "Listo para revisar";
 const hours=Math.floor(remaining/3600000),minutes=Math.floor((remaining%3600000)/60000);
 return hours>=24?Math.floor(hours/24)+" d "+(hours%24)+" h":hours+" h "+minutes+" min";
}
function beeHiveRows(farm){
 const raw=farm?.beehives||{},hives=raw.hives&&typeof raw.hives==="object"?raw.hives:raw;
 let harvestMultiplier=1,fullHiveBonus=0;
 if(farmHasEquippedAnimalWearable("Bee Suit"))harvestMultiplier+=.1;
 if(farmHasEquippedAnimalWearable("Honeycomb Shield"))harvestMultiplier+=1;
 const sweet=farmSkillRank("Sweet Bonus");if(sweet)harvestMultiplier+=[.1,.15,.2][sweet-1];
 if(farmHasPlacedAnimalBoost("King of Bears"))harvestMultiplier+=.25;
 if(farmHasPlacedAnimalBoost("Ruins Flower"))fullHiveBonus=.05;
 return Object.entries(hives||{}).filter(([,hive])=>hive&&typeof hive==="object").map(([id,hive])=>{
  const produced=number(hive.honey?.produced)??0;
  const progress=CORE.beeHiveProgress({producedMs:produced,harvestMultiplier,fullHiveBonus});
  return {id:String(id),produced,progress,flowers:Array.isArray(hive.flowers)?hive.flowers.length:0,swarm:!!hive.swarm,updatedAt:number(hive.honey?.updatedAt)};
 });
}
function myAnimalsPage(){
 const farm=farmObject();
 if(!farm)return card("Animales y mascotas",emptyState("Conecta tu granja","Esta página lee corrales, mascotas y colmenas expuestos por el perfil de Community API.",pageLink("overview","Conectar granja","btn btn-primary")));
 const groups=farmAnimalGroups();
 const roster=groups.flatMap(({animal,entries})=>entries.map(([id,raw])=>{
  const level=animalLevelFromXP(raw.type,raw.experience),sleep=animalSleepModel(animal.name,raw.feedBuff?.name);
  const awakeAt=number(raw.awakeAt);
  return {building:animal.building,animal:raw.type||animal.name,id:String(raw.id||id),xp:number(raw.experience),level:level.level,
   toNext:level.next,state:String(raw.state||"—"),awakeAt,remaining:awakeAt!==null?animalRemainingLabel(awakeAt):"No expuesto",
   sleepHours:sleep.effectiveMs/3600000,sleepBoosts:sleep.used,feedBuff:raw.feedBuff?.name||"—",
   feedBuffRemaining:raw.feedBuff?.harvestsRemaining??null,mud:raw.mud?.harvestsRemaining??null};
 }));
 const petsSource=farm?.petHouse?.pets||{};
 const pets=Object.entries(petsSource).filter(([,pet])=>pet&&typeof pet==="object").map(([id,pet])=>({
  id:String(pet.id||id),name:String(pet.type||pet.name||"Mascota"),xp:number(pet.experience),
  level:number(pet.level),energy:number(pet.energy),state:String(pet.state||"—")
 }));
 const hives=beeHiveRows(farm),total=roster.length,ready=roster.filter(item=>item.state==="ready").length,sick=roster.filter(item=>item.state==="sick").length;
 const claimRows=roster.flatMap(animalNextClaimProjection).map(row=>[
  esc(row.animalName+" #"+row.animal),fmt(row.level),esc(row.product),fmt(row.quantity),
  row.price===null?"Sin venta P2P":flower(row.price),
  row.net===null?"Pendiente":flower(row.net),
  esc(row.boosts.join(", ")||"Producción base")
 ]);
 const animalRows=roster.map(item=>[
  esc(item.building),esc(item.animal),esc(item.id),fmt(item.level),fmt(item.xp),fmt(item.toNext),
  tag(item.state,item.state==="ready"?"good":item.state==="sick"?"bad":""),
  esc(item.remaining),fmt(item.sleepHours)+" h"+(item.sleepBoosts.length?" · "+esc(item.sleepBoosts.join(", ")):" · base/boosts conocidos"),
  esc(item.feedBuff)+(item.feedBuffRemaining!==null?" · "+fmt(item.feedBuffRemaining)+" usos":"")+(item.mud!==null?" · barro "+fmt(item.mud):"")
 ]);
 const petRows=pets.map(pet=>[esc(pet.name),esc(pet.id),fmt(pet.xp),fmt(pet.level),fmt(pet.energy),esc(pet.state)]);
 const hiveRows=hives.map(hive=>[esc(hive.id),flower(hive.progress.baseHoney),fmt(hive.progress.progress*100)+"%",flower(hive.progress.estimatedHarvest),fmt(hive.flowers)+" flores",
  hive.swarm?tag("Enjambre activo","good"):"—",hive.updatedAt?timestamp(hive.updatedAt):"—"]);
 const activeSkills=["Restless Animals","Efficient Feeding","Abundant Harvest","Fine Fibers","Featherweight","Merino Whisperer","Leathercraft Mastery","Truffle Yield","Sweet Bonus","Hyper Bees","Flowery Abode"];
 const skillRows=activeSkills.map(name=>[esc(name),farmSkillRank(name)>0?tag("R"+farmSkillRank(name),"good"):"No detectada",
  esc(GAME_SKILLS.find(skill=>skill.name===name)?.upgrade?.effect?.kind||"Efecto especial")]);
 return card("Estado real de tus animales",'<div class="grid grid-auto">'+
  metric("Animales detectados",fmt(total),"Datos del perfil Community API")+
  metric("Listos para recoger",fmt(ready),"Estado «ready» recibido")+
  metric("Enfermos",fmt(sick),"Estado «sick» recibido")+
  metric("Mascotas",fmt(pets.length),"Ubicadas en petHouse.pets")+'</div>'+
  '<div class="statline">'+groups.map(group=>tag(group.animal.name+": "+group.count)).join(" ")+'</div>'+
  table(["Corral","Tipo","ID","Nivel","XP","XP al siguiente","Estado","Próximo despertar","Sueño teórico","Mejora activa"],animalRows,"No se han encontrado animales en los corrales del perfil.")+
  '<p class="help">Próximo despertar usa awakeAt cuando el perfil lo expone. El sueño teórico incluye solo efectos permanentes reconocibles; las ventanas temporales pueden modificar la hora efectiva.</p>')+
 card("Producción por próxima reclamación · nivel y skills actuales",
  table(["Animal","Nivel","Producto","Cantidad base + skills","Precio P2P / ud.","Venta neta aprox.","Skills aplicadas"],claimRows,"No hay animales con nivel/producción disponibles.")+
  '<p class="help">La proyección usa el nivel actual y los efectos de skills animales reconocibles. No incluye boosts de NFT/wearables de producción ni coste de comida; por tanto muestra el valor neto P2P de la reclamación, no el beneficio final.</p>')+
 card("Colmenas de tu granja · Honey",'<div class="grid grid-auto">'+
  metric("Colmenas detectadas",fmt(hives.length),"Perfil actual")+
  metric("Honey base equivalente",fmt(hives.reduce((sum,h)=>sum+h.progress.baseHoney,0)),"Normalizado a 24 h por colmena")+
  metric("Flores conectadas",fmt(hives.reduce((sum,h)=>sum+h.flowers,0)),"Asociadas a las colmenas")+
  '</div>'+table(["Colmena","Honey base equivalente","Progreso a 1 Honey","Cosecha estimada con boosts activos","Flores","Enjambre","Última actualización"],hiveRows,"No hay colmenas en el perfil actual.")+
  '<p class="help">Progreso = honey.produced ÷ 86.400.000 ms. La cosecha estimada incluye Bee Suit, Honeycomb Shield, Sweet Bonus, King of Bears y Ruins Flower si están activos. Hyper Bees/Flowery Abode y clima ya pueden influir en el progreso acumulado; no se aplican dos veces ni se predice una hora garantizada.</p>')+
 card("Skills de animales y abejas detectadas",table(["Skill","Rango","Tipo de efecto"],skillRows)+
  '<p class="help">Se leen rangos del perfil. Inventario no equivale a objeto activo: wearables, coleccionables colocados y efectos temporales se distinguen por su ubicación/estado.</p>')+
 card("Mascotas de tu granja",table(["Mascota","ID","XP","Nivel","Energía","Estado"],petRows,"No se han encontrado mascotas colocadas en petHouse.pets.")+
  '<p class="help">Se muestran las mascotas colocadas que el perfil expone; los campos ausentes permanecen pendientes.</p>')+
 card("Referencia y alimentación","<p>Consulta progresión completa, XP por nivel, costes por ingrediente y comparación de rentabilidad P2P.</p>"+pageLink("animals","Abrir referencia de animales","btn btn-soft")+
  pageLink("pets","Abrir herramienta de mascotas","btn btn-soft"));
}

function farmDeliveryOrders(){
 const farm=farmObject();
 const delivery=farm?.delivery||farm?.deliveries||farm?.orders||{};
 const raw=Array.isArray(delivery)?delivery:delivery?.orders||delivery?.activeOrders||[];
 return Array.isArray(raw)?raw.filter(order=>order&&typeof order==="object"):[];
}
function deliveryOrderValue(order){
 const required=Object.entries(order?.items||{}).map(([name,raw])=>({name,quantity:number(raw)})).filter(item=>item.quantity!==null&&item.quantity>0);
 const goods=required.filter(item=>!["coins","sfl"].includes(item.name.toLowerCase()));
 const valued=goods.map(item=>{
  const price=marketPrice(item.name),fee=currentFee(item.name);
  return {...item,price,fee,opportunity:price!==null&&fee!==null?item.quantity*price*(1-fee):null};
 });
 const complete=valued.every(item=>item.opportunity!==null);
 const cost=complete?valued.reduce((sum,item)=>sum+item.opportunity,0):null;
 const reward=order?.reward||{};
 const rewardItems=Object.entries(reward.items||{}).filter(([,qty])=>number(qty)>0).map(([name,qty])=>fmt(qty)+" "+name);
 const rewardParts=[];
 if(number(reward.sfl)!==null)rewardParts.push(flower(number(reward.sfl)));
 if(number(reward.coins)!==null)rewardParts.push(fmt(reward.coins)+" Coins");
 rewardParts.push(...rewardItems);
 const margin=number(reward.sfl)!==null&&cost!==null?number(reward.sfl)-cost:null;
 const now=Date.now(),readyAt=number(order.readyAt),completedAt=number(order.completedAt);
 const status=completedAt!==null?"Entregada":readyAt!==null&&readyAt>now?"En preparación":"Lista";
 return {required,valued,cost,margin,rewardText:rewardParts.join(" + ")||"Recompensa no expuesta",status,readyAt,createdAt:number(order.createdAt),completedAt};
}
function renderFarmOrders(){
 const farm=farmObject();if(!farm)return emptyState("Conecta tu granja","Los pedidos actuales se leen del campo delivery.orders de tu perfil.",pageLink("overview","Conectar granja","btn btn-primary"));
 const orders=farmDeliveryOrders();
 if(!orders.length)return emptyState("No hay pedidos en la respuesta actual","La Community API entregó el perfil, pero delivery.orders está vacío. No se sustituyen los pedidos reales por ejemplos.");
 const reports=orders.map(order=>({order,report:deliveryOrderValue(order)}));
 const ready=reports.filter(x=>x.report.status==="Lista").length;
 const completed=reports.filter(x=>x.report.status==="Entregada").length;
 const rows=reports.sort((a,b)=>(a.report.readyAt||0)-(b.report.readyAt||0)).map(({order,report})=>{
  const inputs=report.required.map(item=>fmt(item.quantity)+" "+item.name).join(" · ")||"Sin ingredientes";
  const costNote=report.cost===null?"Valor de ingredientes incompleto":flower(report.cost);
  return [esc(order.from||"NPC"),esc(inputs),esc(report.rewardText),costNote,flower(report.margin),
   tag(report.status,report.status==="Lista"?"good":report.status==="Entregada"?"":"warn"),
   esc(report.readyAt?timestamp(report.readyAt):"—")];
 });
 return '<div class="grid grid-auto">'+metric("Pedidos del perfil",fmt(orders.length),"Campo delivery.orders")+
  metric("Listos",fmt(ready),"readyAt alcanzado")+
  metric("Entregados",fmt(completed),"completedAt presente")+
  metric("Programados",fmt(orders.length-ready-completed),"Aún no disponibles")+'</div>'+
  table(["NPC","Ingredientes pedidos","Recompensa del perfil","Coste oportunidad P2P","Diferencia FLOWER","Estado","Disponibles"],rows)+
  '<p class="help">El coste oportunidad usa el precio de referencia P2P y la comisión de cada ingrediente. Coins y objetos se muestran en su unidad original; no se convierten a FLOWER sin una tasa confirmada.</p>';
}
function deliveryPage(farmDelivery){
 const title=farmDelivery?"Entregas actuales de tu granja":"Pedidos de NPC · tu granja";
 return card(title,"<p>Los pedidos se cargan automáticamente desde delivery.orders. Cada ingrediente se valora con la referencia P2P y su comisión individual; las recompensas siguen en su moneda original.</p>"+renderFarmOrders())+
 card("Evaluador de entrega manual",
  '<div class="toolbar">'+selectField("Tipo de recompensa","deliveryType",[["flower","FLOWER"],["coins","Coins"],["tickets","Tickets"],["items","Objetos"]])+field("NPC / pedido","deliveryName","Nombre")+
  field("Objeto requerido","deliveryItem","Ingrediente")+field("Cantidad requerida","deliveryQty","0")+field("FLOWER de recompensa","deliveryReward","0")+field("Unidades de recompensa (Coins/tickets)","deliveryOtherReward","0")+'</div>'+
  actionButton("Evaluar entrega","delivery-calc","btn btn-primary")+'<div id="deliveryResult"></div>');
}
function ensureDiggingBoard(){
 const rows=Math.max(1,Math.min(10,Math.trunc(number(state.digRows)||10)));
 const cols=Math.max(1,Math.min(10,Math.trunc(number(state.digCols)||10)));
 state.digRows=rows;state.digCols=cols;
 if(!Array.isArray(state.digBoard)||state.digBoard.length!==rows*cols)state.digBoard=Array(rows*cols).fill("unknown");
 return state.digBoard;
}
function diggingPage(){
 const board=ensureDiggingBoard(),rows=state.digRows,cols=state.digCols;
 const symbol={unknown:"?",crab:"🦀",sand:"▧",treasure:"💎",dug:"·"},letters="ABCDEFGHIJ";
 const cells=board.map((mark,index)=>{
  const row=Math.floor(index/cols)+1,col=index%cols,coord=(letters[col]||String(col+1))+row;
  return '<button type="button" class="board-cell dig-cell" data-cell="'+index+'" data-state="'+(mark||"unknown")+'" aria-label="'+coord+": "+(mark||"Desconocida")+'" title="'+coord+'">'+
   '<span class="dig-cell-coordinate">'+coord+'</span><span class="dig-cell-symbol">'+(symbol[mark]||"?")+'</span></button>';
 }).join("");
 return card("Solver de excavación · tablero interactivo",
  '<p>Marca las pistas que ya encontraste. El solver actualiza automáticamente las casillas deducidas con la regla ortogonal: cangrejo = al menos un tesoro en sus cuatro vecinas; arena = ningún tesoro en esas cuatro. Las diagonales no cuentan.</p>'+
  '<div class="toolbar dig-controls">'+
   '<label class="field"><span>Filas</span><input id="digRows" type="number" min="1" max="10" step="1" value="'+rows+'"></label>'+
   '<label class="field"><span>Columnas</span><input id="digCols" type="number" min="1" max="10" step="1" value="'+cols+'"></label>'+
   selectField("Marca seleccionada","digTool",[["crab","Cangrejo"],["sand","Arena"],["treasure","Tesoro hallado"],["dug","Cavada vacía"],["unknown","Borrar marca"]],"crab")+
   actionButton("Crear tablero","dig-resize","btn btn-soft")+
  '</div>'+
  '<div class="dig-legend">'+tag("Cangrejo · pista")+' '+tag("Arena · pista")+' '+tag("Tesoro confirmado","good")+' '+tag("Vacía / segura","good")+' '+tag("Tesoro obligado","warn")+'</div>'+
  '<div class="dig-board" id="digBoard" style="--dig-cols:'+cols+';grid-template-columns:repeat('+cols+',minmax(0,1fr))">'+cells+'</div>'+
  '<div class="page-actions">'+actionButton("Analizar restricciones","dig-solve","btn btn-primary")+actionButton("Limpiar tablero","dig-clear","btn btn-soft")+'</div>'+
  '<div id="digResult"><p class="help">Selecciona una marca y pulsa las casillas. Las deducciones se resaltan sin reiniciar el tablero.</p></div>');
}
function renderDiggingHints(){
 const board=ensureDiggingBoard(),result=CORE.solveDigging(state.digRows,state.digCols,board);
 const cells=$$("#digBoard [data-cell]");
 cells.forEach(cell=>{
  const index=Number(cell.dataset.cell);cell.dataset.hint="";
  if(result.status!=="ok")return;
  if(result.safe.includes(index))cell.dataset.hint="safe";
  else if(result.treasure.includes(index))cell.dataset.hint="treasure";
 });
 const host=$("#digResult");
 if(host){
  if(result.status==="contradiction")host.innerHTML=note("Hay pistas incompatibles: "+esc(result.message),"red");
  else host.innerHTML='<div class="statline">'+tag(result.safe.length+" casillas seguras","good")+tag(result.treasure.length+" tesoros obligados","warn")+tag(result.uncertain.length+" inciertas")+'</div><p class="help">Las casillas se recalculan automáticamente al cambiar una marca.</p>';
 }
 return result;
}
function chapterPage(){
 const farm=farmObject(),chapter=farm?.chapter||farm?.game?.chapter||{};
 return card("Capítulo y tickets","<p>El tracker separa tickets actuales, recompensas semanales, tareas y objetos de la tienda de Stella. Los rankings oficiales se consultan desde la Community API.</p>"+
 '<div class="grid grid-auto">'+field("Tickets actuales","chapterTickets","0",chapter.tickets??"")+field("Tickets semanales posibles","chapterWeekly","0",chapter.weeklyTickets??"")+field("Objetivo de tickets","chapterGoal","0")+field("Días restantes","chapterDays","0")+'</div>'+
 actionButton("Calcular faltante","chapter-calc","btn btn-primary")+'<div id="chapterResult"></div>')+
 card("Ranking de tickets",'<p class="muted small">Clasificación devuelta por Community API. Si la API no publica datos o la clave está limitada, se muestra el error en vez de inventar posiciones.</p>'+
 actionButton("Cargar ranking oficial","load-ticket-leaderboard","btn btn-soft")+'<div id="ticketLeaderboard"></div>')+
 card("Elementos de Stella","<div class=\"toolbar\">"+field("Artículo","chapterItem","Nombre")+field("Precio en tickets","chapterItemCost","0")+'</div>'+actionButton("Guardar objetivo","chapter-item","btn btn-soft")+'<div id="chapterItems"></div>');
}
function cropProductionModel(name,group,baseSeconds){
 let seconds=baseSeconds;const yieldParts=["Base ×1"],used=[];
 const applyTime=(skill,values,condition=true)=>{const rank=farmSkillRank(skill);if(rank&&condition){const factor=values[rank-1];seconds*=factor;used.push(skill+" ×"+factor);}};
 applyTime("Green Thumb",[.95,.94,.925]);
 applyTime("Strong Roots",[.9,.875,.85],group==="A");
 let output=1;
 const add=(skill,values,condition)=>{const rank=farmSkillRank(skill);if(rank&&condition){const value=values[rank-1];output+=value;used.push(skill+" +"+value);}};
 add("Young Farmer",[.1,.125,.15],group==="B");
 add("Experienced Farmer",[.1,.125,.15],group==="M");
 add("Old Farmer",[.1,.125,.15],group==="A");
 const acre=farmSkillRank("Acre Farm");if(acre){const buff=[1,1.4,1.8][acre-1],debuff=[.5,.6,.7][acre-1];if(group==="A"){output+=buff;used.push("Acre Farm +"+buff);}else{output-=debuff;used.push("Acre Farm −"+debuff);}}
 const hectare=farmSkillRank("Hectare Farm");if(hectare){const buff=[1,1.4,1.8][hectare-1],debuff=[.5,.6,.7][hectare-1];if(group==="A"){output-=debuff;used.push("Hectare Farm −"+debuff);}else{output+=buff;used.push("Hectare Farm +"+buff);}}
 return {seconds,output:Math.max(0,output),used};
}
function cropProductionReport(name,group,baseSeconds){
 const model=cropProductionModel(name,group,baseSeconds),price=marketPrice(name),fee=currentFee(name),eventOnly=EVENT_ONLY_CROPS.has(name);
 const economics=CORE.crop24h({growthSeconds:model.seconds,unitsPerHarvest:model.output,
  seedCostPerCycle:CROP_SEED_COST[name]??null,pricePerUnit:price,feeRate:fee});
 if(eventOnly){economics.profit=null;economics.status="event-only";}
 return {...model,price,fee,eventOnly,seedCost:CROP_SEED_COST[name]??null,economics};
}
function fruitProductionModel(item){
 let seconds=item.seconds,output=1;const used=[];
 const time=(skill,values)=>{const rank=farmSkillRank(skill);if(rank){seconds*=values[rank-1];used.push(skill+" ×"+values[rank-1]);}};
 time("Catchup",[.9,.85,.8]);
 const long=farmSkillRank("Long Pickings");if(long){const v=(["Apple","Banana"].includes(item.name)?[.75,.65,.55]:[1.1,1.125,1.15])[long-1];seconds*=v;used.push("Long Pickings ×"+v);}
 const short=farmSkillRank("Short Pickings");if(short){const v=(["Blueberry","Orange"].includes(item.name)?[.75,.65,.55]:[1.1,1.125,1.15])[short-1];seconds*=v;used.push("Short Pickings ×"+v);}
 if(farmHasEquippedAnimalWearable("Duende Hat")){seconds*=.9;used.push("Duende Hat ×0.9");}
 const add=(skill,values)=>{const rank=farmSkillRank(skill);if(rank){output+=values[rank-1];used.push(skill+" +"+values[rank-1]);}};
 add("Fruitful Fumble",[.1,.15,.2]);
 const zesty=farmSkillRank("Zesty Vibes");if(zesty){const v=item.name==="Tomato"||item.name==="Lemon"?[1,1.5,2][zesty-1]:[-.25,-.4,-.5][zesty-1];output+=v;used.push("Zesty Vibes "+(v>0?"+":"")+v);}
 if(farmHasPlacedAnimalBoost("Macaw")){const loyal=farmSkillRank("Loyal Macaw");const v=loyal?[.2,.25,.3][loyal-1]:.1;output+=v;used.push((loyal?"Loyal Macaw":"Macaw")+" +"+v);}
 if(["Celestine","Lunara","Duskberry"].includes(item.name)&&farmHasEquippedAnimalWearable("Moon Hair")){output+=.5;used.push("Moon Hair +0.5");}
 if(item.name==="Apple"&&farmHasPlacedAnimalBoost("Lady Bug")){output+=.25;used.push("Lady Bug +0.25");}
 if(item.name==="Blueberry"&&farmHasPlacedAnimalBoost("Black Bearry")){output+=1;used.push("Black Bearry +1");}
 if(item.name==="Tomato"&&farmHasPlacedAnimalBoost("Tomato Bombard")){output+=1;used.push("Tomato Bombard +1");}
 if(item.name==="Lemon"){
  if(farmHasPlacedAnimalBoost("Lemon Shark")){output+=.2;used.push("Lemon Shark +0.2");}
  if(farmHasEquippedAnimalWearable("Lemon Shield")){output+=1;used.push("Lemon Shield +1");}
  if(farmHasPlacedAnimalBoost("Reveling Lemon")){output+=.25;used.push("Reveling Lemon +0.25");}
 }
 if(item.name==="Banana"&&farmHasEquippedAnimalWearable("Banana Amulet")){output+=.5;used.push("Banana Amulet +0.5");}
 if(["Apple","Orange","Blueberry","Banana"].includes(item.name)&&farmHasEquippedAnimalWearable("Fruit Picker Apron")){output+=.1;used.push("Fruit Picker Apron +0.1");}
 return {seconds,output:Math.max(0,output),used};
}
function fruitProductionReport(item){
 const model=fruitProductionModel(item),price=marketPrice(item.name),fee=currentFee(item.name);
 const economics=CORE.fruitTreeCycle({growthSeconds:model.seconds,expectedHarvests:item.harvests,minHarvests:item.min,maxHarvests:item.max,
  unitsPerHarvest:model.output,pricePerUnit:price,feeRate:fee,seedCost:item.seedCost});
 return {...model,price,fee,economics};
}
function greenhouseProductionModel(item){
 let seconds=item.seconds,oil=item.oil,output=1;const used=[];
 const applyTime=(skill,values)=>{const rank=farmSkillRank(skill);if(rank){seconds*=values[rank-1];used.push(skill+" ×"+values[rank-1]);}};
 applyTime("Rice and Shine",[.95,.94,.925]);
 const specific={"Grape":"Vine Velocity","Rice":"Rice Rocket","Olive":"Olive Express"}[item.name];
 if(specific)applyTime(specific,[.9,.85,.8]);
 const seeded=farmSkillRank("Seeded Bounty"),greasy=farmSkillRank("Greasy Plants"),glass=farmSkillRank("Glass Room");
 if(glass){output+=[.1,.15,.2][glass-1];used.push("Glass Room +"+[.1,.15,.2][glass-1]);}
 if(seeded){output+=[.5,.75,1][seeded-1];used.push("Seeded Bounty +"+[.5,.75,1][seeded-1]);}
 if(greasy){output+=[1,1.5,2][greasy-1];used.push("Greasy Plants +"+[1,1.5,2][greasy-1]);oil*=[2,3,4][greasy-1];}
 if(farmSkillRank("Seeded Bounty"))used.push("2 semillas por plantación");
 if(farmSkillRank("Slick Saver")){const saved=[1,1.5,2][farmSkillRank("Slick Saver")-1];oil-=saved;used.push("Slick Saver −"+saved+" Oil");}
 if(item.name==="Rice"&&farmHasEquippedAnimalWearable("Rice Shirt")){oil*=.5;output+=1;used.push("Rice Shirt ×0.5 Oil, +1 Rice");}
 if(item.name==="Rice"&&farmHasEquippedAnimalWearable("Non La Hat")){output+=1;used.push("Non La Hat +1");}
 if(item.name==="Rice"&&farmHasPlacedAnimalBoost("Rice Panda")){output+=.25;used.push("Rice Panda +0.25");}
 if(item.name==="Olive"&&farmHasEquippedAnimalWearable("Olive Shield")){output+=1;used.push("Olive Shield +1");}
 if(item.name==="Olive"&&farmHasEquippedAnimalWearable("Olive Royalty Shirt")){output+=.25;used.push("Olive Royalty Shirt +0.25");}
 if(item.name==="Grape"&&farmHasPlacedAnimalBoost("Vinny")){output+=.25;used.push("Vinny +0.25");}
 if(item.name==="Grape"&&farmHasPlacedAnimalBoost("Grape Granny")){output+=1;used.push("Grape Granny +1");}
 if(item.name==="Grape"&&farmHasEquippedAnimalWearable("Grape Pants")){output+=.2;used.push("Grape Pants +0.2");}
 const seeds=1+(seeded?1:0);
 return {seconds,oil:Math.max(0,oil),seedCount:seeds,seedCost:item.seedCost*seeds,output:Math.max(0,output),used};
}
function greenhouseProductionReport(item){
 const model=greenhouseProductionModel(item),price=marketPrice(item.name),fee=currentFee(item.name),oilPrice=marketBuyPrice("Oil");
 const oilCost=oilPrice===null?null:model.oil*oilPrice;
 const totalCost=oilCost===null?null:model.seedCost+oilCost;
 const economics=CORE.crop24h({growthSeconds:model.seconds,unitsPerHarvest:model.output,
  seedCostPerCycle:totalCost,pricePerUnit:price,feeRate:fee});
 return {...model,price,fee,oilPrice,oilCost,economics};
}
function cropProductionRows(list){
 return list.map(([name,group,seconds])=>{const r=cropProductionReport(name,group,seconds),e=r.economics;
  return [marketItemCell(name),r.eventOnly?group+" · evento":group,fmt(r.seconds/3600)+" h",fmt(e.cycles),fmt(r.output),fmt(e.produced),
   flower(r.price),flower(e.saleNet),r.eventOnly?"Solo Chapter Crop Week":flower(e.seedTotal),
   r.eventOnly?"Disponibilidad limitada":flower(e.profit),
   '<button class="btn btn-sm btn-soft" data-production-audit="crop:'+esc(name)+'">Auditar</button>'];});
}
function fruitProductionRows(){
 return FRUIT_REFERENCE.map(item=>{const r=fruitProductionReport(item),e=r.economics;
  return [marketItemCell(item.name),fmt(r.seconds/3600)+" h",item.min+"–"+item.max+(item.min===item.max?"":" · "+fmt(item.harvests)+" esp."),
   fmt(e.expectedDurationSeconds/3600)+" h",fmt(r.output),fmt(e.production),flower(r.price),flower(e.saleNet),flower(item.seedCost),flower(e.marginBeforeTreeRemoval),
   '<button class="btn btn-sm btn-soft" data-production-audit="fruit:'+esc(item.name)+'">Auditar</button>'];});
}
function greenhouseProductionRows(){
 return GREENHOUSE.map(item=>{const r=greenhouseProductionReport(item),e=r.economics;
  return [marketItemCell(item.name),fmt(r.seconds/3600)+" h",fmt(e.cycles),fmt(r.output),fmt(e.produced),flower(r.price),flower(e.saleNet),
   fmt(item.seedCost)+" FLOWER · ×"+r.seedCount,fmt(r.oil)+" Oil"+(r.oilPrice===null?" · sin floor": " · "+flower(r.oilCost)),
   flower(e.profit),'<button class="btn btn-sm btn-soft" data-production-audit="greenhouse:'+esc(item.name)+'">Auditar</button>'];});
}
function productionPage(){
 const list=CROPS.map(([name,group,seconds])=>[name,group,seconds]);
 return card("Cultivos · producción por parcela / 24 h","<p>Base: 1 parcela, replantación inmediata y solo ciclos completos. Los precios de venta son floors P2P verificados y el neto aplica la comisión de tu isla/VIP. La semilla se valora con el precio oficial de tienda en FLOWER.</p>"+
  '<div class="toolbar">'+selectField("Grupo","cropGroup",[["","Todos"],["B","Básicos"],["M","Medios"],["A","Avanzados"]])+selectField("Ordenar","cropSort",[["name","Nombre"],["time","Tiempo"],["cycles","Cosechas/24h"],["profit","Margen 24h"]])+field("Buscar","cropSearch","Cultivo")+'</div>'+
  '<div id="cropTable">'+table(["Cultivo","Grupo","Tiempo con skills","Cosechas/24h","Ud./cosecha","Ud./24h","P2P/ud.","Venta neta/24h","Semillas/24h","Margen FLOWER/24h",""],cropProductionRows(list))+'</div>'+
  note("Se aplican solo Green Thumb, Strong Roots, Young/Experienced/Old Farmer, Acre Farm y Hectare Farm detectadas en tu perfil. Saltwort y Crystal Leaf son cultivos temporales de Chapter Crop Week: la tabla enseña su rendimiento potencial, pero no los cuenta como margen permanente. No incluye fertilizantes, clima, objetos por posición ni drops probabilísticos.") )+
 card("Fruit Patch · ciclo de vida del árbol","<p>Los árboles normales producen de 3 a 5 veces (4 cosechas esperadas porque randomInt(3, 6) excluye el máximo); Celestine, Lunara y Duskberry producen exactamente 4. El margen mostrado descuenta la semilla y la comisión de venta, pero se detiene antes de la tala final, el Axe y el Wood.</p>"+
  table(["Fruta","Tiempo entre cosechas","Cosechas por árbol","Duración esperada","Ud./cosecha","Ud. ciclo","P2P/ud.","Venta neta del árbol","Semilla FLOWER","Margen antes de tala",""],fruitProductionRows())+
  note("Las skills Catchup, Long Pickings, Short Pickings, Fruitful Fumble y Zesty Vibes se aplican cuando están activas. Se incorporan algunos boosts colocados/equipados detectables; los drops aleatorios se mantienen como advertencia.") )+
 card("Invernadero · coste de semillas y Oil","<p>Una maceta por cálculo, máximo 4 macetas. Cada ciclo consume semilla y Oil; Oil se valora solo con floor P2P verificado. El margen queda pendiente si no existe cotización del Oil o de la cosecha.</p>"+
  table(["Cultivo","Tiempo con skills","Ciclos/24h","Ud./cosecha","Ud./24h","P2P/ud.","Venta neta/24h","Semilla/ciclo","Oil/ciclo","Margen FLOWER/24h",""],greenhouseProductionRows())+
  note("Se aplican Glass Room, Seeded Bounty, Greasy Plants, Slick Saver, Rice and Shine y skills específicas de Rice/Olive/Grape, junto con Rice Shirt y varios boosts de rendimiento detectables. Se excluyen ventanas temporales, fertilizante, clima y resultados críticos.") )+
 card("Auditoría de producción",'<p>Los nodos y sus herramientas mantienen su cálculo independiente.</p>'+pageLink("resource-nodes","Abrir nodos de recursos","btn btn-soft"));
}
function recipePage(kind){
 const title=kind==="cooking"?"Cocina":"Crafteo";
 const desc=kind==="cooking"?"Tiempo, XP, raciones y coste completo de cada receta. Separa coste de compra de coste de oportunidad.":"Recetas de fabricación: ingredientes, cantidades, forma y posición cuando importe.";
 return card(title,desc+'<div class="toolbar">'+field("Receta / objeto","recipeName","Nombre")+field("Unidades de salida","recipeOutput","1","1","number")+field("Tiempo (minutos)","recipeTime","0","0","number")+field("XP","recipeXP","0","0","number")+field("Precio P2P por unidad","recipeSalePrice","Auto si aparece en el mercado")+'</div>'+
 '<label class="field" style="width:100%">Ingredientes y cantidades (una línea por ingrediente)<textarea id="recipeIngredients" placeholder="Pumpkin,130&#10;Wheat,10&#10;Egg,30"></textarea></label>'+
 (kind==="crafting"?'<label class="field" style="width:100%">Distribución / forma de crafteo<textarea id="recipeLayout" placeholder="Describe la posición exacta de cada ingrediente en la cuadrícula."></textarea></label>':'')+
 '<p class="help">Coste de compra = floor P2P. Coste de oportunidad = última venta completada. La herramienta mostrará ambos por separado; ingredientes sin cotización quedan pendientes.</p>'+
 actionButton("Calcular receta","recipe-calc","btn btn-primary")+'<div id="recipeResult"></div>'+
 actionButton("Guardar receta","recipe-save","btn btn-soft")+'<div id="recipeSaved"></div>');
}
function resourceNodeStats(item){
 const farm=farmObject();if(!farm)return null;
 const collection=farm[item.nodeKey],nodes=Array.isArray(collection)?collection:Object.values(collection||{});
 const placed=nodes.filter(node=>node&&typeof node==="object"&&node.x!==undefined&&node.y!==undefined);
 const multiplierFor=node=>{
  const explicit=number(node.multiplier);if(explicit!==null&&explicit>0)return explicit;
  const name=String(node.name||item.nodeName||"");
  if(/Sacred Tree|Reinforced Stone|Tempered Iron|Prime Gold/i.test(name))return 16;
  if(/Ancient Tree|Fused Stone|Refined Iron|Pure Gold/i.test(name))return 4;
  const tier=number(node.tier);return tier===3?16:tier===2?4:1;
 };
 return {placed:placed.length,equivalents:placed.reduce((sum,node)=>sum+multiplierFor(node),0),unplaced:Math.max(0,nodes.length-placed.length)};
}
function resourceNodeCalculation(item){
 const stats=resourceNodeStats(item);
 const costParts=item.recipe.map(([name,count])=>({name,count,price:marketBuyPrice(name)}));
 const recipeCost=item.recipe.length===0?0:costParts.every(x=>x.price!==null)?costParts.reduce((sum,x)=>sum+x.price*x.count,0):null;
 const p=marketPrice(item.name),fee=currentFee(item.name);
 const model=CORE.resourceNodeProjection({recoverySeconds:item.seconds,placedNodes:stats?.placed??null,
  baseNodeEquivalents:stats?.equivalents??null,expectedYieldPerBaseNode:item.yield,
  pricePerUnit:p,feeRate:fee,toolRecipeCostPerUse:recipeCost,toolCoinsPerUse:item.coins});
 return {stats,recipeCost,costParts,p,fee,model};
}
function resourceNodesPage(){
 const rows=RESOURCE_MATERIALS.map(item=>{
  const r=resourceNodeCalculation(item),m=r.model,stats=r.stats;
  const count=stats?stats.placed+" colocados · "+fmt(stats.equivalents)+" equivalentes":"Conecta la granja";
  return [marketItemCell(item),item.seconds?fmt(item.seconds/3600)+" h":"Pendiente",count,m.cycles===null?"Pendiente":fmt(m.cycles),
   m.produced===null?"Pendiente":fmt(m.produced),flower(r.p),flower(m.saleNet),m.toolUses===null?"Pendiente":fmt(m.toolUses),
   r.recipeCost===null?"Pendiente":flower(r.recipeCost),item.tool+" · "+item.coins+" Coins",item.stock+" · +"+item.restock+"/día"];
 });
 return card("Nodos, herramientas y costes","<p>La producción usa únicamente nodos colocados detectados en tu perfil. Los nodos fusionados equivalen a 4 nodos base y los de nivel 3 a 16. El rendimiento de Wood/Stone/Iron/Gold incluye solo el promedio del crítico Native (+20%); Crimstone usa 1,4 como media del bonus de racha de +2 cada quinta mina, sin boosts adicionales. Cada acción consume una herramienta. El coste de ingredientes se valora aparte en FLOWER y el precio de la herramienta en Coins: nunca se convierten monedas entre sí.</p>"+
 table(["Recurso","Recuperación base","Nodos detectados","Ciclos/24h","Producción esperada/24h","Floor P2P/ud.","Venta neta/24h","Herramientas/24h","Receta herramienta/uso","Herramienta + Coins","Stock / reposición"],rows)+
 note("Los nodos sin coordenadas no se cuentan como colocados. El margen FLOWER se calcula tras ingredientes de herramienta, pero antes de Coins; el coste de Coins se muestra separado. Boosts por skills, NFTs, AOE, eventos y clima no reconocidos no se suman. Oil permanece pendiente porque su ciclo/rendimiento depende del estado de la reserva y del Oil Drill.")+
 actionButton("Auditar toda la tabla","audit-nodes","btn btn-primary"));
}
function agingPage(){
 return card("Aging Shed · cebos y fermentación","<p>Compara producir el cebo o comprarlo en P2P. Añade también salidas esperadas (peces aged/prime, pickles, fertilizantes y especias) para calcular el coste real por unidad. Los boosts se activan como escenarios, no se aplican a tu granja automáticamente.</p>"+
 '<div class="grid grid-auto">'+field("Producto / receta","agingName","Nombre") +field("Cantidad obtenida","agingUnits","0")+field("Coste ingredientes P2P","agingCost","FLOWER")+field("Coste adicional (sal/aceite)","agingExtra","FLOWER")+field("Precio P2P por unidad","agingPrice","FLOWER")+field("Tiempo (horas)","agingHours","0")+'</div>'+
 actionButton("Calcular lote","aging-calc","btn btn-primary")+'<div id="agingResult"></div>'+
 '<p class="help">La tabla exacta de espacios de Aging Shed, lotes y variantes Prime necesita los datos completos de niveles y recetas. Los resultados incompletos no se sustituyen con valores supuestos.</p>');
}
function factionPage(){
 const farm=farmObject(),faction=farm?.faction||farm?.factions||{};
 return card("Marks, rango y tienda de Eldric","<p>Proyecta cuánto falta para cada recompensa al ritmo de marks que consigues. Los datos de perfil se rellenan cuando existen en la respuesta; las cifras no presentes son editables.</p>"+
 '<div class="grid grid-auto">'+field("Marks actuales","marksCurrent","0",faction.marks??"")+field("Marks por día","marksDaily","0")+field("Objetivo de marks","marksTarget","0")+field("Días de proyección","marksDays","7","7")+'</div>'+actionButton("Calcular proyección","faction-calc","btn btn-primary")+'<div id="factionResult"></div>')+
 card("Ranking oficial de facciones",'<p class="muted small">Datos globales proporcionados por Community API; el perfil local se mantiene separado.</p>'+
 actionButton("Cargar ranking de marks","load-marks-leaderboard","btn btn-soft")+'<div id="marksLeaderboard"></div>')+
 card("Simulador de compra en tienda","<div class=\"toolbar\">"+field("Artículo","factionItem","Nombre")+field("Precio en marks","factionItemCost","0")+'</div>'+actionButton("Guardar artículo","faction-save-item","btn btn-soft")+'<div id="factionItems"></div>');
}
function inventoryPage(){
 const farm=farmObject();if(!farm)return card("Inventario",emptyState("Necesitas conectar una granja","Las páginas P2P funcionan sin perfil, pero el inventario necesita el Farm ID.",pageLink("overview","Conectar granja","btn btn-primary")));
 const inv=farmInventory(),rows=Object.entries(inv).map(([name,value])=>{
  const qty=inventoryAmount(value),p=marketPrice(name),gross=p!==null?qty*p:null,net=CORE.inventoryValue(qty,p,currentFee(name));
  const replacement=number(state.references["replacement:"+name]);
  const decision=gross===null?"Sin precio":replacement!==null?(net!==null&&net>replacement*qty?"Comparar venta":"Conservar / usar"):"Definir coste propio";
  return [marketItemCell(name),fmt(qty),flower(p),fmt(marketFloor(name)),flower(gross),flower(net),replacement===null?"—":flower(replacement),decision];
 });
 return card("Valor y decisión de inventario","<p>Valor bruto = cantidad × última venta P2P. Valor neto descuenta comisión solo cuando se conoce la isla/VIP o se indica una comisión manual. Floor y mejor oferta no sustituyen la última venta.</p>"+
 '<div class="page-actions">'+actionButton("Guardar captura actual","inventory-snapshot","btn btn-primary")+actionButton("Comparar con captura anterior","inventory-compare","btn btn-soft")+'</div><div id="inventoryCompare"></div>'+
 table(["Objeto","Cantidad","Precio P2P de referencia","Floor","Valor bruto","Valor neto después de impuesto","Coste propio/unidad","Orientación"],rows));
}

const SIM_OPERATIONS=[
 ["crops","Cultivos"],["fruit-patch","Fruit Patch / Full Moon Fruit"],["trees","Árboles"],["fermentation","Fermentation"],
 ["spice-rack","Spice Rack"],["expansion","Expansiones"],["fishing","Pesca"],["animal-chicken","Animales · Gallinas"],
 ["animal-sheep","Animales · Ovejas"],["animal-cow","Animales · Vacas"],["beehive","Colmenas"],["aging-fish","Aging · Pescado"],
 ["salt-node","Nodos · Salt"],["animal-feed","Duración de alimento animal"],["rice-greenhouse","Invernadero · Rice"],
 ["greenhouse","Invernadero · general"],["mining","Minería"],["cooking","Cocina"],["bees-flowers","Abejas y flores"],
 ["machinery","Maquinaria"],["compost","Compost"],["cave","Cueva"],["potion-house","Potion House"]
];
const SIM_SCOPE_TREES={
 crops:["Crops"],"fruit-patch":["Fruit Patch","Crops"],trees:["Trees"],fermentation:["Aging"],"spice-rack":["Aging"],
 expansion:["Machinery"],fishing:["Fishing"],"animal-chicken":["Animals"],"animal-sheep":["Animals"],"animal-cow":["Animals"],
 beehive:["Bees & Flowers"],"aging-fish":["Aging"],"salt-node":["Mining","Cave"],"animal-feed":["Animals"],
 "rice-greenhouse":["Greenhouse"],greenhouse:["Greenhouse"],mining:["Mining"],cooking:["Cooking"],
 "bees-flowers":["Bees & Flowers"],machinery:["Machinery"],compost:["Compost"],cave:["Cave"],"potion-house":["Cooking"]
};
function currentSkillBuild(){
 const stored=parseStored("sfl_skill_build",null);
 if(stored&&typeof stored==="object"&&!Array.isArray(stored))return stored;
 const actual=farmObject()?.bumpkin?.skills,build={};
 if(actual&&typeof actual==="object")GAME_SKILLS.forEach(skill=>{const rank=number(actual[skill.name]);if(rank!==null&&rank>0)build[skill.name]=Math.floor(rank);});
 if(Object.keys(build).length)store("sfl_skill_build",build);
 return build;
}
function skillEffectAtRank(skill,rank){
 const effect=skill?.upgrade?.effect;if(!effect||rank<1)return null;
 const values={};Object.entries(effect).forEach(([key,value])=>{if(key!=="kind")values[key]=Array.isArray(value)?value[rank-1]??value[value.length-1]:value;});
 return {kind:effect.kind||"unknown",values};
}
function skillEffectText(skill,rank){
 const effect=skillEffectAtRank(skill,rank);
 if(!effect)return skill?.power?"Skill de poder; efecto no numérico por rango.":"Skill sin efecto de rango escalable.";
 return effect.kind+" · "+JSON.stringify(effect.values);
}
function skillTreeOptions(){return [...new Set(GAME_SKILLS.map(skill=>skill.tree).filter(Boolean))].map(tree=>[tree,tree]);}
function skillRowsHTML(tree){
 const build=currentSkillBuild();
 return GAME_SKILLS.filter(skill=>skill.tree===tree).map(skill=>{
  const rank=Math.max(0,Math.floor(number(build[skill.name])||0)),max=skill.upgrade?.maxLevel??1,req=skill.requirements||{};
  const itemReq=req.items&&Object.keys(req.items).length?" · Materiales: "+Object.entries(req.items).map(([name,qty])=>name+" × "+qty).join(", "):"";
  const options=Array.from({length:max+1},(_,i)=>'<option value="'+i+'" '+(rank===i?"selected":"")+'>'+(i===0?"No incluir":"Rango "+i)+'</option>').join("");
  return '<div class="list-row skill-build-row"><div class="two-line"><b>'+esc(skill.name)+'</b><span class="muted small">'+esc(skill.tree)+' · Tier '+fmt(req.tier||1)+' · '+fmt(req.points||0)+' punto(s) iniciales · Isla: '+esc(req.island||"—")+'</span><span class="muted small">'+esc(skillEffectText(skill,rank||1))+esc(itemReq)+'</span>'+(skill.disabled?tag("Deshabilitada","warn"):"")+'</div><select class="control" style="max-width:130px" data-skill-rank="'+esc(skill.name)+'" '+(skill.disabled?"disabled":"")+'>'+options+'</select></div>';
 }).join("")||emptyState("No hay skills en este árbol","Selecciona otro árbol.");
}
function skillReportHTML(report){
 const status=report.status==="valid"?tag("Build válido","good"):report.status==="invalid"?tag("Build inválido","warn"):tag("Revisar datos","warn");
 return '<div class="grid grid-auto"><div class="metric"><span class="metric-label">Puntos totales</span><b>'+fmt(report.totalSkillPoints)+'</b></div><div class="metric"><span class="metric-label">Puntos usados</span><b>'+fmt(report.pointsUsed)+'</b></div><div class="metric"><span class="metric-label">Puntos restantes</span><b>'+fmt(report.pointsRemaining)+'</b></div><div class="metric"><span class="metric-label">Skills seleccionadas</span><b>'+fmt(report.selected.length)+'</b></div></div><p>'+status+'</p>'+
  (report.errors.length?'<div class="note warn"><b>Errores</b><ul>'+report.errors.map(x=>'<li>'+esc(x)+'</li>').join("")+'</ul></div>':note("No se detectan conflictos de puntos ni de tiers.","green"))+
  (report.warnings.length?'<div class="note warn"><b>Revisar</b><ul>'+report.warnings.map(x=>'<li>'+esc(x)+'</li>').join("")+'</ul></div>':"")+
  '<details class="details"><summary>Desbloqueo de tiers por árbol</summary>'+table(["Árbol","Puntos invertidos","Umbral T2 / T3","Disponible"],report.treeStates.map(t=>[esc(t.tree),fmt(t.used),fmt(t.thresholds[2])+" / "+fmt(t.thresholds[3]),"Tier "+t.availableTier]))+'</details>';
}
function getCurrentSkillReport(){
 const level=number($("#skillLevel")?.value),asc=number($("#skillAscension")?.value)||0;
 return CORE.skillBuildReport({skills:GAME_SKILLS,build:currentSkillBuild(),totalSkillPoints:level===null?null:level+asc});
}
function renderSkillPlanner(){
 const tree=$("#skillTreeFilter")?.value||"Crops";
 if($("#skillRows"))$("#skillRows").innerHTML=skillRowsHTML(tree);
 const report=getCurrentSkillReport();
 if($("#skillsResult"))$("#skillsResult").innerHTML=skillReportHTML(report);
 return report;
}
function bindSkills(){
 renderSkillPlanner();
 $("#skillTreeFilter")?.addEventListener("change",renderSkillPlanner);
 ["skillLevel","skillAscension"].forEach(id=>$("#"+id)?.addEventListener("input",renderSkillPlanner));
 $("#skillRows")?.addEventListener("change",event=>{
  const target=event.target;if(!(target instanceof HTMLSelectElement)||!target.matches("[data-skill-rank]"))return;
  const build=currentSkillBuild(),rank=Math.max(0,Math.floor(number(target.value)||0)),name=target.dataset.skillRank;
  if(rank)build[name]=rank;else delete build[name];
  store("sfl_skill_build",build);renderSkillPlanner();
 });
}
function skillRoiModifier(skill,rank){
 const effect=skillEffectAtRank(skill,rank);if(!effect)return null;
 const value=number(effect.values?.ranks);if(value===null)return null;
 switch(effect.kind){
  case "growthMultiplier":return {kind:"timeMultiplier",value,label:skill.name+" R"+rank};
  case "additiveYield":return {kind:"extraUnitsPerEvent",value,label:skill.name+" R"+rank};
  case "yieldBonus":case "productionRate":return {kind:"productionFactor",value:1+value,label:skill.name+" R"+rank};
  case "multiplier":return value>0?{kind:"productionFactor",value,label:skill.name+" R"+rank}:null;
  case "timeReduction":return {kind:"timeMultiplier",value:1-value,label:skill.name+" R"+rank};
  case "costMultiplier":return {kind:"eligibleCostMultiplier",value,label:skill.name+" R"+rank};
  default:return null;
 }
}
function simSelectedSkills(scope){
 const trees=SIM_SCOPE_TREES[scope]||[],build=currentSkillBuild();
 return GAME_SKILLS.filter(skill=>trees.includes(skill.tree)&&(number(build[skill.name])||0)>0);
}
function renderSimulatorBoosts(){
 const scope=$("#simScope")?.value||"animal-chicken",selectedSkills=parseStored("sfl_sim_active_skills",[]),selectedNfts=parseStored("sfl_sim_active_nfts",[]),build=currentSkillBuild();
 const skillRows=simSelectedSkills(scope).map(skill=>{
  const rank=Math.floor(number(build[skill.name])||0),modifier=skillRoiModifier(skill,rank);
  return '<label class="check-row"><input type="checkbox" data-sim-skill="'+esc(skill.name)+'" '+(selectedSkills.includes(skill.name)?"checked":"")+' '+(!modifier?"disabled":"")+'><span><b>'+esc(skill.name)+' · R'+rank+'</b><small>'+esc(skillEffectText(skill,rank))+(modifier?" · Se aplica al rendimiento base del árbol.":" · Visible, pero este efecto no se monetiza en el ROI general.")+'</small></span></label>';
 }).join("")||'<p class="help">No hay skills del planificador asociadas a esta actividad. Añade skills en la pestaña Skills.</p>';
 const nftRows=GAME_BOOSTS.filter(item=>item.effects.some(effect=>(effect.scope===scope||effect.scopes?.includes(scope)))).map(item=>{
  const effects=item.effects.filter(effect=>effect.scope===scope),simulatable=effects.some(effect=>!!effect.simulation),owned=inventoryAmount(farmInventory()[item.name])>0;
  const equipped=Object.values(farmObject()?.bumpkin?.equipped||{}).some(value=>value===item.name),active=selectedNfts.includes(item.name);
  return '<label class="check-row"><input type="checkbox" data-sim-nft="'+esc(item.name)+'" '+(active?"checked":"")+' '+(!simulatable?"disabled":"")+'><span><b>'+esc(item.name)+'</b> '+(owned?tag("En inventario","good"):equipped?tag("Equipado","good"):tag("Verifica que esté activo","warn"))+
   effects.map(effect=>'<small>'+esc(effect.label)+(effect.simulation?" · Aplicable al escenario":" · No se convierte a FLOWER/día")+'</small>').join("")+'</span></label>';
 }).join("")||'<p class="help">No hay boosts NFT listados para esta actividad.</p>';
 if($("#simSkillBoosts"))$("#simSkillBoosts").innerHTML=skillRows;
 if($("#simNftBoosts"))$("#simNftBoosts").innerHTML=nftRows;
}
function bindSimulator(){renderSimulatorBoosts();$("#simScope")?.addEventListener("change",renderSimulatorBoosts);}
function simulatorPage(){
 return card("Simulador de mejoras, skills y NFTs","<p>Calcula el efecto económico de los boosts elegidos para una actividad concreta. Selecciona solo skills compradas/planificadas que correspondan a esa actividad y NFTs realmente equipados o colocados. La comisión P2P se aplica una sola vez sobre la venta bruta diaria.</p>"+
  '<div class="toolbar">'+selectField("Actividad","simScope",SIM_OPERATIONS,"animal-chicken")+'</div>'+
  '<div class="grid grid-auto">'+field("Venta bruta diaria SOLO del producto afectado (FLOWER)","simBaseGross","0")+field("Coste operativo base / día (FLOWER)","simBaseCost","0")+field("Parte del coste que el boost puede reducir / día","simEligibleCost","0")+field("Artículo vendido (para calcular el impuesto automático)","simSaleItem","Nombre exacto del artículo")+field("Comisión manual opcional (decimal)","simFee","Vacío = isla/VIP")+field("Eventos / cosechas / reels por día","simEvents","1","1")+field("Valor esperado P2P por unidad/reel adicional","simUnitPrice","0")+field("Diferencia de valor Prime Aged vs normal","simPremiumDelta","0")+field("Inversión P2P (FLOWER)","simCost","0")+field("Reventa recuperable (FLOWER)","simResale","0")+field("Horizonte de uso (días)","simDays","30","30")+'</div>'+
  '<p class="help">Para efectos por unidad indica ciclos/eventos diarios y precio P2P por unidad adicional. La venta bruta base debe ser solo del producto/efecto seleccionado, no de toda la granja. Los eventos/día deben corresponder a sus cosechas o ciclos. El impuesto se calcula automáticamente con artículo, isla, VIP y Trading Shrine; escribe una comisión manual solo para sustituirlo. Para recortes de coste, introduce solo el coste elegible (por ejemplo Salt u Oil).</p>'+
  card("Skills del árbol correspondiente",'<div id="simSkillBoosts"></div>')+
  card("NFTs y wearables con boost confirmado",'<div id="simNftBoosts"></div>')+
  actionButton("Calcular ROI con los boosts seleccionados","simulator-calc","btn btn-primary")+'<div id="simulatorResult"></div>'+
  note("Los efectos de XP, stock de semillas, duración de buffs o progreso de expansión se muestran en el catálogo, pero no se convierten automáticamente en FLOWER/día. No se inventa un precio NPC ni un valor sin cotización P2P."));
}
function skillsPage(){
 const farm=farmObject(),trees=skillTreeOptions(),profileLevel=number(farm?.bumpkin?.level??farm?.bumpkin?.experience?.level)??0,ascension=number(farm?.island?.ascensionLevel)??0;
 return card("Planificador oficial de Skills · 13 árboles","<p>Catálogo sincronizado con el árbol oficial del juego: requisitos, tiers, skills deshabilitadas y efectos por rango. Coste de mejora por rango: Tier 1 = 1 punto, Tier 2 = 3 puntos, Tier 3 = 6 puntos. Las mejoras exigen desbloquear el siguiente tier del árbol.</p>"+
  '<div class="grid grid-auto">'+field("Nivel Bumpkin total (puntos ganados)","skillLevel","Nivel",profileLevel)+field("Puntos adicionales por ascensión","skillAscension","0",ascension)+'</div>'+
  '<div class="toolbar">'+selectField("Árbol de skills","skillTreeFilter",trees,trees[0]?.[0]||"Crops")+'<span class="muted small">'+fmt(GAME_SKILLS.length)+' skills · '+fmt(trees.length)+' árboles</span></div>'+
  '<div id="skillRows"></div>'+actionButton("Validar build y puntos","skills-calc","btn btn-primary")+'<div id="skillsResult"></div>'+
  note("Si hay una granja conectada, se importan los rangos detectados en bumpkin.skills. El plan se guarda localmente y no modifica tu granja. Los requisitos de materiales e isla se muestran para revisión."));
}
function eventsPage(){return card("Eventos y bonificaciones","<p>Consulta anuncios y eventos temporales. Las bonificaciones se aplican al simulador solo cuando se introduce su efecto y vigencia confirmados.</p>"+actionButton("Actualizar anuncios","load-announcements","btn btn-primary")+'<div id="announcementRows"></div>');}
function auctionsPage(){return card("Calendario de subastas","<p>La Community API documenta el calendario de subastas y resultados. Si el Worker no los sirve todavía, la sección lo indica como fuente pendiente.</p>"+actionButton("Consultar calendario","load-auctions","btn btn-primary")+'<div id="auctionRows"></div>');}
function buildingsPage(){
 return card("Edificios, construcciones y mejoras","<p>Introduce los materiales y Coins requeridos para comparar la inversión con la cotización P2P de los ingredientes. No se convierte Coins a FLOWER sin tasa válida.</p>"+
 '<div class="grid grid-auto">'+field("Edificio","buildingName","Nombre")+field("Nivel objetivo","buildingLevel","Nivel")+field("Coins requeridos","buildingCoins","0")+field("Coste de tiempo (horas)","buildingHours","0")+'</div>'+
 '<label class="field" style="width:100%">Materiales y cantidades<textarea id="buildingMaterials" placeholder="Wood,150&#10;Stone,10&#10;Leather,10"></textarea></label>'+
 actionButton("Calcular coste P2P","building-calc","btn btn-primary")+'<div id="buildingResult"></div>');
}
function bumpkinPage(){
 return card("Nivel Bumpkin, experiencia y ascensión","<p>Calcula la experiencia restante con tus datos. La tabla de desbloqueos y el coste de cada ascensión deben estar sincronizados con la versión del juego; no se extrapolan niveles que la fuente no confirme.</p>"+
 '<div class="grid grid-auto">'+field("Nivel actual","bumpkinCurrent","0")+field("XP actual dentro del nivel","bumpkinXP","0")+field("Nivel objetivo","bumpkinTarget","0")+field("XP total objetivo","bumpkinTotalTarget","0")+field("XP ganada por día","bumpkinDaily","0")+'</div>'+
 actionButton("Calcular progreso","bumpkin-calc","btn btn-primary")+'<div id="bumpkinResult"></div>');
}
function chestsPage(){
 return card("Cofres y recompensas","<p>Introduce una tabla de premios de un cofre y sus probabilidades. Se calcula valor esperado y retorno frente al coste de llave. Si las probabilidades no suman 100%, el resultado se marca inválido.</p>"+
 '<div class="toolbar">'+field("Cofre","chestName","Nombre")+field("Coste de la llave FLOWER","chestCost","0")+'</div>'+
 '<label class="field" style="width:100%">Premios (una línea por premio: valor FLOWER, probabilidad %)<textarea id="chestOutcomes" placeholder="0.5,50&#10;1.2,30&#10;5,20"></textarea></label>'+
 actionButton("Calcular valor esperado","chest-calc","btn btn-primary")+'<div id="chestResult"></div>'+
 note("Las probabilidades de la página de referencia proceden del código del capítulo activo. No reutilizo probabilidades de capítulos anteriores como si siguieran vigentes."));
}
function coinConverterPage(){
 return card("Conversor FLOWER / Coins","<p>Usa la tasa de mercado cuando esté disponible o introduce una tasa manual que hayas verificado. La conversión se mantiene como conversión, nunca como precio de venta NPC.</p>"+
 '<div class="grid grid-auto">'+field("Cantidad FLOWER","coinFlower","0")+field("Coins por FLOWER","coinRate","320")+'</div>'+
 actionButton("Convertir FLOWER a Coins","coin-convert","btn btn-primary")+'<div id="coinResult"></div>'+
 '<div class="grid grid-auto">'+field("Cantidad Coins","coinAmount","0")+field("FLOWER por 1.000 Coins","coinReverseRate","")+'</div>'+actionButton("Convertir Coins a FLOWER","coin-reverse","btn btn-soft"));
}
function collectiblesPage(){
 const items=state.marketItems.filter(item=>["collectibles","wearables","buds","pets"].includes(String(item.collection).toLowerCase()));
 const rows=items.slice(0,300).map(item=>[marketItemCell(item),esc(item.collection),flower(number(item.latest??item.referencePrice)),fmt(item.floor),fmt(item.bestOffer),esc(priceStatus(item))]);
 const boostRows=GAME_BOOSTS.map(item=>[esc(item.name),esc(item.category==="wearable"?"Wearable":"Collectible"),fmt(inventoryAmount(farmInventory()[item.name])),item.effects.map(effect=>esc(effect.label)).join("<br>")]);
 return card("Coleccionables, wearables y NFTs","<p>Catálogo P2P disponible desde el Worker. El precio de venta verificada se separa de floor y mejor oferta. Los objetos sin venta completada no se usan para cálculos de rentabilidad.</p>"+
  '<div class="toolbar"><input id="collectibleSearch" class="control" placeholder="Buscar NFT o wearable…" style="max-width:250px">'+selectField("Tipo","collectibleType",[["","Todos"],["collectibles","Collectibles"],["wearables","Wearables"],["buds","Buds"],["pets","Pets"]])+'</div>'+
  '<div id="collectibleRows">'+table(["Objeto","Colección","Última venta P2P","Floor","Mejor oferta","Estado"],rows)+'</div>')+
  card("Boosts oficiales de NFTs y wearables",'<p>Catálogo de efectos documentados en la implementación de Ascension Age. Inventario detectado no significa automáticamente equipado o colocado: confirma la actividad antes de incluir un boost en el ROI.</p>'+
   table(["Objeto","Tipo","Inventario detectado","Efectos confirmados"],boostRows)+
   '<p class="help">Los efectos de XP, stock, duración o progreso se mantienen como informativos y no se convierten automáticamente en FLOWER/día.</p>');
}
function expansionsPage(){
 return card("Planificador de expansiones","<p>Calcula los materiales que faltan a partir del inventario de tu granja y valora la compra de lo que falta a precio P2P. Los requisitos dependen de isla, ruta y nivel: importa una tabla validada antes de considerar completa una expansión.</p>"+
 '<div class="grid grid-auto">'+field("Expansión / isla","expansionName","Destino")+field("Nivel Bumpkin requerido","expansionLevel","Nivel")+'</div>'+
 '<label class="field" style="width:100%">Materiales requeridos (una línea: nombre, cantidad)<textarea id="expansionMaterials" placeholder="Wood,150&#10;Stone,20&#10;Gold,5"></textarea></label>'+
 actionButton("Calcular faltantes","expansion-calc","btn btn-primary")+'<div id="expansionResult"></div>'+
 note("El simulador debe contar todos los movimientos entre islas, no solo el coste del destino. Las rutas de ascensión desde Swamp se excluyen mientras no exista fórmula validada."));
}
const FISHING_DATA=window.ALARMASFL_FISHING||{source:"ChuckFresco",sourceUrl:"https://chuckfresco.com/sfl/fishing",fishMarketUrl:"https://chuckfresco.com/sfl/fish-market",marineMarvelsUrl:"https://chuckfresco.com/sfl/marine-marvels",seasons:[],baits:[],fish:[],marineMarvels:[]};
function fishingPage(){
 return card("Pesca: coste de cebos y captura esperada","<p>Separa coste de cebo, chum y captura. Introduce la probabilidad observada de una captura; el valor neto descuenta el impuesto del pez si su nombre y comisión son conocidos.</p>"+
 '<div class="grid grid-auto">'+field("Cebo","fishBait","Nombre")+field("Pez obtenido","fishCatch","Nombre exacto")+field("Coste P2P del cebo (auto si existe)","fishBaitCost","Auto si está en mercado")+field("Coste del chum","fishChumCost","0")+field("Intentos","fishAttempts","0")+field("Probabilidad de captura (%)","fishChance","0")+field("Precio P2P del pez (auto si existe)","fishPrice","Auto si está en mercado")+'</div>'+
 actionButton("Calcular coste esperado","fishing-calc","btn btn-primary")+'<div id="fishingResult"></div>'+
 note("Esta calculadora conserva la probabilidad observada que introduzcas: no inventa tasas de captura ni las deduce del cebo.")+
 '<p class="help">Los precios se leen del mercado P2P cuando existen. Si un pez o cebo no tiene cotización verificable, el valor permanece pendiente.</p>')+
 card("Guía de peces · ChuckFresco","<p>Busca por especie, cebo u objeto que le gusta. Combina los filtros de temporada y cebo para encontrar las especies que puedes intentar capturar.</p>"+
 '<div class="grid grid-auto">'+
 field("Buscar pez, cebo u objeto que le gusta","fishGuideSearch","Ej. Tuna, Earthworm, Carrot")+
 selectField("Temporada","fishGuideSeason",[["","Todas"],...FISHING_DATA.seasons.map(item=>[item,item])])+
 selectField("Cebo aceptado","fishGuideBait",[["","Todos"],...FISHING_DATA.baits.map(item=>[item,item])])+
 '</div><div id="fishingGuideMeta" class="statline"></div><div id="fishingGuideRows"></div>'+
 '<p class="help">«Cebo de mercado» reproduce la asociación de la guía de ChuckFresco; no significa captura garantizada ni sustituye una receta del Fish Market.</p>')+
 card("Marine Marvels","<p>Las ocho especies especiales de la guía, ahora con sus sprites oficiales del juego.</p>"+
 '<div class="fish-marvel-grid">'+FISHING_DATA.marineMarvels.map(name=>'<div class="fish-marvel-card">'+fishingSpriteCell(name)+'<span class="fish-marvel-name">'+esc(name)+'</span></div>').join("")+'</div>'+
 (FISHING_DATA.additionalFish?.length?'<h4 class="fish-extra-heading">Otros peces especiales</h4><div class="fish-marvel-grid">'+FISHING_DATA.additionalFish.map(name=>'<div class="fish-marvel-card">'+fishingSpriteCell(name,true)+'<span class="fish-marvel-name">'+esc(name)+'</span></div>').join("")+'</div>':'')+
 '<div class="page-actions"><a class="btn btn-sm btn-soft" href="'+esc(FISHING_DATA.fishMarketUrl)+'" target="_blank" rel="noopener noreferrer">Fish Market · capturas garantizadas ↗</a> '+
 '<a class="btn btn-sm btn-soft" href="'+esc(FISHING_DATA.marineMarvelsUrl)+'" target="_blank" rel="noopener noreferrer">Marine Marvels · mapas y drops ↗</a></div>'+
 note("Las imágenes proceden de los sprites del juego; las recetas garantizadas y las probabilidades siguen pendientes de extraer de las páginas complementarias."))+
 card("Fuente","<p>Catálogo y asociaciones de pesca transcritos de <b>ChuckFresco</b>.</p>"+
 '<a class="btn btn-sm btn-soft" href="'+esc(FISHING_DATA.sourceUrl)+'" target="_blank" rel="noopener noreferrer">Abrir Fishing Guide original ↗</a>');
}
function bindFishingGuide(){
 const search=$("#fishGuideSearch"),season=$("#fishGuideSeason"),bait=$("#fishGuideBait");
 if(search)search.oninput=renderFishingGuide;
 if(season)season.onchange=renderFishingGuide;
 if(bait)bait.onchange=renderFishingGuide;
 renderFishingGuide();
}
function fishingSpriteCell(fishName,additional=false){
 const sprite=(additional?FISHING_DATA.additionalSprites:FISHING_DATA.sprites)?.[fishName];
 if(!sprite)return '<span class="fish-sprite-pending" title="Sprite pendiente de fuente">—</span>';
 const fallback=sprite.fallback?' data-fallback="'+esc(sprite.fallback)+'"':"";
 const onError="if(this.dataset.fallback){this.src=this.dataset.fallback;this.dataset.fallback='';}else{this.onerror=null;this.classList.add('fish-sprite-missing');this.alt='Sprite no disponible';}";
 return '<img class="fish-sprite" src="'+esc(sprite.url)+'"'+fallback+' alt="'+esc(fishName)+'" title="'+esc(fishName)+' · '+esc(sprite.source)+'" loading="lazy" decoding="async" referrerpolicy="no-referrer" onerror="'+onError+'">';
}
function renderFishingGuide(){
 const host=$("#fishingGuideRows");if(!host)return;
 const query=($("#fishGuideSearch")?.value||"").trim().toLocaleLowerCase("es");
 const season=$("#fishGuideSeason")?.value||"",bait=$("#fishGuideBait")?.value||"";
 const rows=FISHING_DATA.fish.filter(fish=>{
  const searchable=[fish.name,...fish.baits,...fish.likes,...fish.marketBaits].join(" ").toLocaleLowerCase("es");
  return (!query||searchable.includes(query))&&(!season||fish.seasons.includes(season))&&(!bait||fish.baits.includes(bait));
 });
 const meta=$("#fishingGuideMeta");
 const spriteCount=FISHING_DATA.fish.filter(fish=>FISHING_DATA.sprites?.[fish.name]).length;
 if(meta)meta.innerHTML=tag(rows.length+" de "+FISHING_DATA.fish.length+" peces")+" "+tag(spriteCount+" sprites")+" "+(season?tag(season):tag("Todas las temporadas"))+" "+(bait?tag(bait):tag("Todos los cebos"));
 host.innerHTML=table(["Sprite","Pez","Temporada","Cebos aceptados","Le gusta","Cebo de mercado"],rows.map(fish=>[
  fishingSpriteCell(fish.name),esc(fish.name),esc(fish.seasons.join(", ")),esc(fish.baits.join(", ")),esc(fish.likes.join(", ")),
  fish.marketBaits.length?esc(fish.marketBaits.join(", ")):"No indicado"
 ]),"No hay peces que coincidan con estos filtros.");
}
const FLOWER_DATA=window.ALARMASFL_FLOWERS||{flowers:[],seeds:{},giftBonuses:{}};
const FLOWER_IMAGE_ROOT="https://chuckfresco.com/assets/sunflower-land/flowers/";
const FLOWER_GAME_ASSETS="https://raw.githubusercontent.com/sunflower-land/sunflower-land/main/src/assets/flowers/";
function flowerSlug(name){return String(name||"").toLowerCase().replace(/[^a-z0-9]+/g,"-").replace(/^-|-$/g,"");}
function flowerUnderscore(name){return String(name||"").toLowerCase().replace(/[^a-z0-9]+/g,"_").replace(/^_|_$/g,"");}
function flowerIsKnown(name){return FLOWER_DATA.flowers.some(item=>item.name===name);}
function flowerImageHTML(name,kind="flower",className=""){
 const slug=flowerSlug(name),under=flowerUnderscore(name);
 let primary,fallback;
 if(kind==="flower"){
  primary=FLOWER_IMAGE_ROOT+slug+".png";
  const ext=/Carnation|Edelweiss|Gladiolus/.test(name)?".png":".webp";
  fallback=FLOWER_GAME_ASSETS+under+ext;
 }else if(kind==="seed"){
  primary=FLOWER_IMAGE_ROOT+slug+".png";
  fallback=FLOWER_GAME_ASSETS+under+".webp";
 }else if(["Sunflower","Beetroot","Cauliflower","Parsnip","Eggplant","Radish","Kale","Pepper","Artichoke","Rhubarb","Onion","Barley"].includes(name)){
  const cropSlug=slug;
  primary="https://sunflower-land.com/game-assets/crops/"+cropSlug+"/crop.png";
  fallback=primary;
 }else if(["Apple","Banana","Blueberry"].includes(name)){
  primary="https://raw.githubusercontent.com/sunflower-land/sunflower-land/main/src/assets/resources/"+slug+".png";
  fallback=primary;
 }else{
  primary=FLOWER_IMAGE_ROOT+slug+".png";
  fallback=FLOWER_GAME_ASSETS+under+".webp";
 }
 const fallbackAttr=esc(fallback);
 return '<img class="'+esc(className)+'" src="'+esc(primary)+'" data-fallback="'+fallbackAttr+'" alt="'+esc(name)+'" loading="lazy" decoding="async" onerror="if(this.dataset.fallback&&this.src!==this.dataset.fallback){this.src=this.dataset.fallback;this.dataset.fallback=\'\';}else{this.style.visibility=\'hidden\';}">';
}
function flowerBasePoints(item){
 if(["Prism Petal","Celestial Frostbloom","Primula Enigma"].includes(item.name))return 12;
 if(["Sunpetal Seed"].includes(item.seed))return 3;
 if(item.seed==="Bloom Seed")return item.name.includes("Daffodil")?7:5;
 if(item.seed==="Lily Seed")return item.name.includes("Lotus")?7:5;
 return 4;
}
function flowerColor(item){
 if(["Prism Petal","Celestial Frostbloom","Primula Enigma"].includes(item.name))return "Épica";
 return ["Red","Yellow","Purple","White","Blue"].find(color=>item.name.startsWith(color+" "))||"Otra";
}
function flowerFavorites(name){
 return Object.entries(FLOWER_DATA.giftBonuses).filter(([,items])=>Object.prototype.hasOwnProperty.call(items,name)).map(([npc,items])=>({npc,bonus:items[name]}));
}
function flowerUseGraph(){
 const usedBy=new Map(FLOWER_DATA.flowers.map(item=>[item.name,[]]));
 FLOWER_DATA.flowers.forEach(item=>item.ingredients.forEach(([ingredient])=>{
  if(usedBy.has(ingredient)&&ingredient!==item.name)usedBy.get(ingredient).push(item.name);
 }));
 return usedBy;
}
function flowerFarmState(){
 const farm=farmObject(),inventory=farmInventory(),flowers=farm?.flowers||{},discovered=flowers.discovered||{},activity=farm?.farmActivity||{};
 const skills=farm?.bumpkin?.skills||{},level=number(skills["Blossom Bonding"]?.level??skills["Blossom Bonding"]??0)||0;
 const blossomBonus=[0,2,3,4][Math.max(0,Math.min(3,Math.trunc(level)))];
 return {farm,inventory,discovered,activity,blossomBonus,
  qty:name=>inventoryAmount(inventory[name]),
  harvested:name=>number(activity[name+" Harvested"])||0,
  discoveredFlower:name=>Array.isArray(discovered[name])&&discovered[name].length>0
 };
}
function flowerGiftResult(flowerName,npc,state){
 const item=FLOWER_DATA.flowers.find(entry=>entry.name===flowerName);
 if(!item)return null;
 const base=flowerBasePoints(item),bonus=FLOWER_DATA.giftBonuses[npc]?.[flowerName]||0;
 return {base,bonus,skill:state.blossomBonus,total:base+bonus+state.blossomBonus};
}
function renderFlowerGiftResult(){
 const flowerName=$("#flowerGiftFlower")?.value||FLOWER_DATA.flowers[0]?.name;
 const npc=$("#flowerGiftNPC")?.value||"betty",state=flowerFarmState(),result=flowerGiftResult(flowerName,npc,state);
 const host=$("#flowerGiftResult");if(!host||!result)return;
 host.innerHTML='<div class="flower-gift-points">'+
  '<div><span>Puntos base</span><b>'+fmt(result.base)+'</b></div>'+
  '<div><span>Preferencia de '+esc(npc)+'</span><b>+'+fmt(result.bonus)+'</b></div>'+
  '<div><span>Blossom Bonding</span><b>+'+fmt(result.skill)+'</b></div>'+
  '<div class="flower-gift-total"><span>Total por regalo</span><b>'+fmt(result.total)+' pts</b></div></div>'+
  '<p class="help">'+(result.bonus>0?"Es una flor favorita de "+esc(npc)+".":"No aparece como flor favorita de "+esc(npc)+".")+
  (state.farm?" Tu skill Blossom Bonding se detecta en el perfil.":" Conecta la granja para aplicar tu skill real Blossom Bonding.")+'</p>';
}
function flowerRecipeIngredientHTML(name,amount,state){
 const isFlower=flowerIsKnown(name),kind=isFlower?"flower":"item",qty=state.qty(name);
 return '<div class="flower-ingredient">'+flowerImageHTML(name,kind,"flower-ingredient-img")+
  '<span class="flower-ingredient-name">'+esc(name)+'</span><b>×'+fmt(amount)+'</b>'+
  (state.farm?'<small class="'+(qty>=amount?"owned":"missing")+'">'+fmt(qty)+" en granja</small>":"")+'</div>';
}
function flowerCardHTML(item,usedBy,state){
 const favorites=flowerFavorites(item.name),used=usedBy.get(item.name)||[],seed=FLOWER_DATA.seeds[item.seed]||{};
 const points=flowerBasePoints(item),color=flowerColor(item),qty=state.qty(item.name),harvested=state.harvested(item.name);
 const discovered=state.discoveredFlower(item.name)||harvested>0;
 const recipeHTML=item.ingredients.map(([name,amount])=>flowerRecipeIngredientHTML(name,amount,state)).join("");
 const favHTML=favorites.length?favorites.map(({npc,bonus})=>'<div class="flower-fav-row"><span>'+esc(npc)+'</span><b>+'+fmt(bonus)+' pts</b><small>'+fmt(points+bonus)+' base+favorite</small></div>').join(""):'<p class="help">No hay una preferencia especial registrada. Se aplican los puntos base.</p>';
 const usesHTML=used.length?'<div class="flower-used-list">'+used.map(name=>'<span>'+flowerImageHTML(name,"flower","flower-mini-img")+esc(name)+'</span>').join("")+'</div>':'<p class="help">No aparece como ingrediente en otra receta de la lista comunitaria.</p>';
 return '<article class="flower-card" data-flower="'+esc(item.name)+'">'+
  '<header class="flower-card-head">'+flowerImageHTML(item.name,"flower","flower-main-img")+
   '<div class="flower-card-title"><b>'+esc(item.name)+'</b><span class="flower-color">'+esc(color)+'</span></div>'+
   '<div class="flower-base">'+fmt(points)+' <small>base points</small></div></header>'+
  '<div class="flower-seed-row">'+flowerImageHTML(item.seed,"seed","flower-seed-img")+
   '<div><b>'+esc(item.seed)+'</b><small>'+Math.round((seed.seconds||0)/86400)+' day'+(seed.seconds/86400===1?"":"s")+' to grow · '+(seed.seasons?.length===4?"All seasons":seed.seasons?.[0]||"Seasonal")+'</small></div>'+
   '<small>'+fmt(state.qty(item.seed))+' seeds</small></div>'+
  '<div class="flower-recipe-block"><div class="flower-recipe-caption">Plus one of these ingredients:</div><div class="flower-ingredients-list">'+recipeHTML+'</div></div>'+
  '<details class="flower-detail"><summary>Favorite of '+favorites.length+' Bumpkin'+(favorites.length===1?"":"s")+'</summary><div class="flower-favorites">'+favHTML+'</div></details>'+
  '<details class="flower-detail"><summary>Used in '+used.length+' other flower recipe'+(used.length===1?"":"s")+'</summary><div class="flower-used">'+usesHTML+'</div></details>'+
  '<footer class="flower-card-footer">'+(state.farm?'<span class="flower-inventory">Inventory: <b>'+fmt(qty)+'</b> · Harvested: '+fmt(harvested)+'</span>':'<span class="flower-inventory">Connect farm to check inventory</span>')+
  (state.farm?tag(discovered?"Discovered":"Not discovered",discovered?"good":""):"")+'</footer></article>';
}
function renderFlowerGroups(){
 const host=$("#flowerGroups");if(!host)return;
 const query=($("#flowerSearch")?.value||"").trim().toLowerCase(),seedFilter=$("#flowerSeedFilter")?.value||"",colorFilter=$("#flowerColorFilter")?.value||"",favoriteOnly=$("#flowerFavoriteOnly")?.checked||false,discoveredOnly=$("#flowerDiscoveredOnly")?.checked||false;
 const state=flowerFarmState(),usedBy=flowerUseGraph();
 const filtered=FLOWER_DATA.flowers.filter(item=>{
  const favorites=flowerFavorites(item.name),discovered=state.discoveredFlower(item.name)||state.harvested(item.name)>0;
  return (!query||(item.name+" "+item.seed+" "+item.ingredients.map(x=>x[0]).join(" ")).toLowerCase().includes(query))&&
   (!seedFilter||item.seed===seedFilter)&&(!colorFilter||flowerColor(item)===colorFilter)&&
   (!favoriteOnly||favorites.length>0)&&(!discoveredOnly||discovered);
 });
 $("#flowerResultCount").textContent=fmt(filtered.length)+" de "+fmt(FLOWER_DATA.flowers.length)+" flores";
 host.innerHTML=FLOWER_DATA.seedOrder.filter(seed=>!seedFilter||seedFilter===seed).map(seed=>{
  const items=filtered.filter(item=>item.seed===seed);if(!items.length)return "";
  const meta=FLOWER_DATA.seeds[seed],seasonLabel=meta.seasons.length===4?"All seasons":meta.seasons[0][0].toUpperCase()+meta.seasons[0].slice(1);
  return '<section class="flower-seed-section"><header class="flower-seed-heading">'+flowerImageHTML(seed,"seed","flower-seed-heading-img")+
   '<div><div class="flower-seed-overline">FLOWER BED · '+esc(seasonLabel.toUpperCase())+'</div><h2>'+esc(seed)+'</h2><p>'+Math.round(meta.seconds/86400)+' day'+(meta.seconds/86400===1?"":"s")+' to grow · '+fmt(meta.coins)+' Coins · Bumpkin level '+fmt(meta.level)+'</p></div>'+
   '<span class="flower-seed-count">'+fmt(items.length)+' flowers</span></header>'+
   '<div class="flower-card-grid">'+items.map(item=>flowerCardHTML(item,usedBy,state)).join("")+'</div></section>';
 }).join("")||emptyState("No hay flores con esos filtros","Cambia el texto de búsqueda o los filtros.");
}
function flowersPage(){
 const state=flowerFarmState(),discovered=FLOWER_DATA.flowers.filter(item=>state.discoveredFlower(item.name)||state.harvested(item.name)>0).length;
 const seedOptions=[["","All seeds"],...FLOWER_DATA.seedOrder.map(name=>[name,name])];
 const colorOptions=[["","All colors"],...["Red","Yellow","Purple","White","Blue","Épica"].map(name=>[name,name])];
 const npcOptions=Object.keys(FLOWER_DATA.giftBonuses).map(name=>[name,name]);
 const flowerOptions=FLOWER_DATA.flowers.map(item=>[item.name,item.name]);
 return '<section class="flower-page-hero"><div><div class="flower-eyebrow">SUNFLOWER LAND · FLOWERS & GIFTING</div><h2>Flower codex</h2><p>53 flowers, seed families, known crossbreeds and gift preferences. Flower seed prices, grow times and gift points come from game data; crossbreed outputs are community-reported.</p></div>'+
  '<div class="flower-overview-stats"><div><b>'+FLOWER_DATA.flowers.length+'</b><span>Flowers</span></div><div><b>'+FLOWER_DATA.seedOrder.length+'</b><span>Seeds</span></div><div><b>'+fmt(discovered)+'</b><span>Discovered</span></div></div></section>'+
  card("Browse flowers",'<div class="flower-filters">'+
   '<label class="field"><span>Search</span><input id="flowerSearch" type="search" placeholder="Flower, seed or ingredient…"></label>'+
   selectField("Seed","flowerSeedFilter",seedOptions)+selectField("Color","flowerColorFilter",colorOptions)+
   '<label class="flower-check"><input id="flowerFavoriteOnly" type="checkbox"><span>Favorites only</span></label>'+
   (state.farm?'<label class="flower-check"><input id="flowerDiscoveredOnly" type="checkbox"><span>My discovered flowers</span></label>':'')+
   '</div><div class="flower-result-line"><b id="flowerResultCount">'+FLOWER_DATA.flowers.length+' de '+FLOWER_DATA.flowers.length+' flores</b><span>Click a section to expand favorites and recipe uses.</span></div><div id="flowerGroups"></div>')+
  card("Flower gifting calculator",'<div class="flower-gift-controls">'+selectField("Flower","flowerGiftFlower",flowerOptions,"Red Pansy")+selectField("Bumpkin","flowerGiftNPC",npcOptions,"betty")+'</div><div id="flowerGiftResult"></div>'+
   '<p class="help">Total = flower base points + the Bumpkin favorite bonus + Blossom Bonding skill. The favorite bonus is not multiplied by market prices.</p>')+
  '<p class="flower-source-note">Crossbreed combinations are a community-maintained reference, not a complete official game endpoint. Seed details and gifting bonuses are read from the public game rules. Image files first load from ChuckFresco and fall back to the game artwork repository.</p>';
}
function bindFlowers(){
 renderFlowerGroups();renderFlowerGiftResult();
 ["flowerSearch","flowerSeedFilter","flowerColorFilter","flowerFavoriteOnly","flowerDiscoveredOnly"].forEach(id=>{
  const element=$("#"+id);if(!element)return;
  const event=element.type==="checkbox"||element.tagName==="SELECT"?"change":"input";
  element.addEventListener(event,debounce(renderFlowerGroups,80));
 });
 ["flowerGiftFlower","flowerGiftNPC"].forEach(id=>{const element=$("#"+id);if(element)element.addEventListener("change",renderFlowerGiftResult);});
}
function marketPage(){
 return card("Precios del widget · mercado de la app","<p>Equivalente web del widget Android: dos objetos vigilados, período de gráfica, variación, mínimo, máximo y líneas de objetivos. Plaza P2P y Sequence se mantienen separados.</p>"+
 '<div class="toolbar">'+
 selectField("Mercado","marketSource",[["p2p","Plaza (P2P)"],["sequence","Sequence"]],state.marketSource)+
 selectField("Espacio 1","priceWidgetItem1",priceWidgetOptionRows(),state.priceWidgetItems[0]||"Pepper")+
 selectField("Espacio 2","priceWidgetItem2",priceWidgetOptionRows(),state.priceWidgetItems[1]||"Blueberry")+
 selectField("Período","priceWidgetPeriod",[["1h","1 hora"],["6h","6 horas"],["24h","24 horas"],["7d","7 días"]],state.priceWidgetPeriod)+
 '</div><div class="page-actions">'+actionButton("Guardar configuración","save-market-widget","btn btn-primary")+' '+actionButton("Actualizar precios ahora","refresh-market","btn btn-soft")+'</div>'+
 '<div id="priceWidgetStatus" class="statline"></div><div id="priceWidgetRows" class="grid grid-auto"></div>')+
 card("Consultar precio actual","<p>Consulta la cotización actual de un objeto en el mercado seleccionado, separada del floor y de las ofertas de listado.</p>"+
 '<div class="toolbar">'+selectField("Objeto","priceLookupItem",priceWidgetOptionRows(state.marketSource),state.priceWidgetItems[0]||"Pepper")+'</div><div id="priceLookupValue" class="statline"></div>')+
 card("Mercado P2P y Sequence","<p>El precio de referencia P2P usa el floor de los listings para recursos comerciables y la última venta completada para los demás objetos. Floor, mejor oferta y venta completada permanecen separados. Sequence se muestra en una pestaña independiente y nunca sustituye las cotizaciones P2P.</p>"+
 '<div class="toolbar"><input id="marketSearch" class="control" style="max-width:260px" placeholder="Buscar objeto…">'+selectField("Categoría","marketGroup",[["","Todos los objetos"],["resource","Todos los recursos"],["resource-cultivo","Cultivos"],["resource-fruta","Frutas"],["resource-invernadero","Invernadero"],["resource-animal","Productos animales"],["resource-material","Materiales"],["resource-otro","Otros recursos"],["collectibles","Collectibles"],["wearables","Wearables"],["buds","Buds"],["pets","Pets"],["other","Otros artículos"]])+selectField("Ordenar","marketSort",[["name","Nombre"],["latest","Última venta / cotización"],["floor","Floor"],["volume","Volumen"]])+'</div>'+
 '<div id="marketCategoryFilters" class="market-category-filters"></div><div class="statline" id="marketMetaLine"></div><div id="marketTable">'+marketTableRows(state.marketItems)+'</div><div id="marketHistory"></div>')+
 card("Calculadora de rentabilidad · app Android","<p>Replica la calculadora original de la app: inversión, precio de compra, precio de venta, comisión fija del 12,5%, mínimo para no perder, resultado neto y ROI.</p>"+
 '<div class="grid grid-auto">'+field("Inversión total (FLOWER)","appTradeInvestment","Ej. 6.3")+field("Precio de compra por unidad","appTradeBuy","Ej. 0.0063")+field("Precio de venta por unidad","appTradeSell","Ej. 0.0069")+'</div>'+
 actionButton("Calcular rentabilidad","market-profit-calc","btn btn-primary")+'<div id="appTradeResult"></div>');
}
function newsPage(){return card("Novedades de Sunflower Land","<p>Utiliza anuncios de Discord publicados por el equipo del juego. La fuente debe devolver el dato y la fecha; no se crean noticias manuales como si fueran oficiales.</p>"+actionButton("Actualizar novedades","load-announcements","btn btn-primary")+'<div id="announcementRows"></div>');}
function petsPage(){
 const farm=farmObject(),source=farm?.petHouse?.pets||{},pets=Object.entries(source).filter(([,pet])=>pet&&typeof pet==="object");
 const rows=pets.map(([id,pet])=>[esc(pet.type||pet.name||"Mascota"),esc(String(pet.id||id)),fmt(pet.experience),fmt(pet.level),fmt(pet.energy),esc(pet.state||"—")]);
 return card("Mascotas de tu granja",farm?table(["Mascota","ID","XP","Nivel","Energía","Estado"],rows,"La granja no tiene mascotas colocadas en petHouse.pets.")+
  '<p class="help">La lista se alimenta del perfil Community API. Los campos que el juego no devuelve se dejan vacíos.</p>':emptyState("Conecta tu granja","Las mascotas se leen de petHouse.pets.",pageLink("overview","Conectar granja","btn btn-primary")))+
 card("Proyección de mascota",
  '<div class="grid grid-auto">'+field("Raza / mascota","petName","Nombre")+field("Nivel","petLevel","1")+field("Coste de comida por día FLOWER","petFoodCost","0")+field("Energía diaria","petEnergy","0")+field("XP diaria","petXP","0")+field("Días de proyección","petDays","1")+'</div>'+
  actionButton("Proyectar comida y nivel","pet-calc","btn btn-primary")+'<div id="petResult"></div>'+
  note("La proyección manual no sustituye los perks ni la tabla de energía de cada raza. Esos valores solo se aplicarán cuando estén presentes en el perfil o en un catálogo verificado."));
}
function petePage(){
 return card("Misiones de Pumpkin Pete","<p>Las misiones se reciben desde el bot oficial de Telegram vinculado a la cuenta. Puedes guardar preguntas y respuestas conocidas y evaluar el coste de los materiales con precios P2P.</p>"+
 '<div class="grid grid-auto">'+field("Pregunta / misión","peteQuestion","Pregunta")+field("Respuesta","peteAnswer","Respuesta")+field("Recompensa FLOWER","peteReward","0")+field("Coste de ingredientes P2P","peteCost","0")+'</div>'+
 actionButton("Evaluar misión","pete-calc","btn btn-primary")+'<div id="peteResult"></div>'+
 '<p class="help">Vincular Telegram es un paso externo al sitio. AlarmaSFL no solicita acceso a tus cuentas.</p>');
}
function shopsPage(){
 return card("Tiendas, stock y reposición","<p>El stock de herramientas es distinto al stock de materiales minados. Puedes proyectar reposición por día y calcular el máximo de compras disponibles en el periodo.</p>"+
 '<div class="grid grid-auto">'+field("Producto","shopName","Herramienta")+field("Stock actual","shopStock","0")+field("Reposición diaria","shopRestock","0")+field("Demanda diaria","shopDemand","0")+field("Días","shopDays","1")+'</div>'+
 actionButton("Proyectar stock","shop-calc","btn btn-primary")+'<div id="shopResult"></div>'+
 table(["Herramienta","Coins","Stock","Reposición/día"],RESOURCE_MATERIALS.map(x=>[x.tool,x.coins,x.stock,"+"+x.restock])));
}
function statisticsPage(){
 const catalog=state.catalog||{},entries=Object.entries(catalog.resourceCategories||{});
 const groups={};entries.forEach(([name,item])=>groups[item.category]=(groups[item.category]||0)+1);
 return card("Estadísticas y catálogo","<p>Esta página distingue el catálogo sincronizado de los objetos cotizados. Los conteos del catálogo no equivalen a stock en circulación.</p>"+
 '<div class="grid grid-auto">'+metric("Objetos en el informe P2P",fmt(state.marketItems.length),"Catálogo de mercado")+
 metric("Ventas verificadas",fmt(state.marketItems.filter(x=>number(x.latest??x.referencePrice)>0).length),"Última venta por unidad")+
 metric("Recursos clasificados",fmt(entries.length),"Catálogo oficial sincronizado")+
 metric("NFTs / wearables",fmt(state.marketItems.filter(x=>["collectibles","wearables","buds","pets"].includes(x.collection)).length),"Elementos del mercado")+'</div>'+
 table(["Categoría de recursos","Cantidad"],Object.entries(groups).map(([name,count])=>[esc(name),count]))+
 note("El número de listings no se presenta como suministro total de NFTs ni como inventario total del juego.")+
 actionButton("Consultar estadísticas globales","load-stats-leaderboard","btn btn-soft")+'<div id="statsLeaderboard"></div>');
}
function referencesPage(id){
 const title=PAGE_META[id]?.title||"Referencia";
 const rows=state.references[id]||[];
 return card(title,"<p>"+esc(PAGE_META[id]?.description||"Registros y calculadoras del juego.")+". Los registros manuales se mantienen separados de las cifras que vienen de una fuente oficial.</p>"+
 '<div class="toolbar">'+field("Elemento","refName","Nombre")+field("Dato / enlace / coste","refValue","Detalle") +actionButton("Guardar registro","reference-add","btn btn-primary")+'</div>'+
 '<p class="help">Puedes exportar e importar JSON para transferir tu tabla sin perder cantidades, probabilidades ni notas.</p>'+
 '<div id="referenceRows">'+referenceRows(id,rows)+'</div>'+
 '<div class="page-actions">'+actionButton("Exportar JSON","reference-export","btn btn-soft")+actionButton("Importar JSON","reference-import","btn")+'<input type="file" id="referenceFile" accept="application/json,.json" hidden></div>');
}
function referenceRows(id,rows){return table(["Elemento","Dato / detalle",""],rows.map((item,index)=>[esc(item.name),esc(item.value),'<button class="btn btn-sm btn-danger" data-ref-delete="'+index+'">Eliminar</button>']));}
function alertsPage(){
 return card("Alarmas de compra y venta","<p>Igual que en la app: cada límite es independiente, puedes activarlo o pausarlo, y se rearma cuando el precio vuelve a salir del objetivo. Las alarmas usan el precio actual del mercado seleccionado, no el floor cuando se trata de la cotización de referencia.</p>"+
 '<div class="toolbar">'+selectField("Mercado","alarmMarket",[["p2p","Plaza (P2P)"],["sequence","Sequence"]],state.marketSource)+
 selectField("Objeto","alarmItem",priceWidgetOptionRows(state.marketSource),state.priceWidgetItems[0]||"Pepper")+
 field("Comprar si precio ≤","alarmBuy","FLOWER")+field("Vender si precio ≥","alarmSell","FLOWER")+'</div>'+
 '<div class="page-actions">'+actionButton("Guardar alarma(s)","alarm-add","btn btn-primary")+' '+actionButton("Activar notificaciones","market-notifications","btn btn-soft")+'</div>'+
 '<div id="alarmRows"></div>'+
 note("En web, las alertas se comprueban mientras AlarmaSFL está abierto y conectado. Para avisar con la pestaña cerrada haría falta un servicio de notificaciones push del servidor; el navegador no ejecuta el chequeo periódico como WorkManager en Android."));
}
function calculatorsPage(){
 return card("Compra, venta y punto de equilibrio","<div class=\"grid grid-auto\">"+field("Objeto (si es un recurso)","calcItem","Nombre exacto")+field("Inversión FLOWER","calcInvestment","0")+field("Precio compra / unidad","calcBuy","0")+field("Precio venta / unidad","calcSell","0")+field("Override de impuesto (%)","calcFee","Vacío = automático",state.feeRate===null?"":fmt(state.feeRate*100))+'</div>'+
 '<p class="help">El impuesto automático es 10% para objetos normales. Los recursos comerciables usan el impuesto de su isla, con los efectos VIP y Trading Shrine. Escribe el nombre del recurso para aplicar la tasa correcta.</p>'+
 actionButton("Calcular compra y reventa","calc-buy-sell","btn btn-primary")+'<div id="calcResult"></div>')+
 card("Coste de una receta","<div class=\"grid grid-auto\">"+field("Producto","calcRecipeName","Nombre")+field("Unidades","calcRecipeUnits","0")+field("Coste total FLOWER","calcRecipeCost","0")+field("Venta P2P/unidad","calcRecipePrice","Auto si está en mercado")+'</div>'+
 actionButton("Calcular coste y beneficio","calc-recipe","btn btn-soft")+'<div id="recipeCalcResult"></div>');
}
function auditPage(){return card("Registro reproducible de cálculos","<p>Se guardan entradas, fuentes, fórmulas, valores intermedios, resultados y advertencias. Los cálculos incompletos no se convierten en resultados cero.</p>"+actionButton("Borrar historial","audit-clear","btn btn-danger")+'<div id="auditRows"></div>');}
function marketTableRows(items){
 const list=dedupeResourceItems(items||[]),sequence=state.marketSource==="sequence";
 if(sequence){
  return table(["Objeto","Categoría","Cotización Sequence","Precio listado","Fuente","Seguimiento","Historial"],list.map(item=>[
   marketItemCell(item),esc(isResourceItem(item)?categoryForItem(item):(item.category||item.collection||"Sequence")),flower(sequencePrice(item.name)),flower(item.floor??item.price),
   item.priceWarning?tag("Precio fuera de rango","warn"):tag("Sequence / externo"),tag("No sincronizado"),
   '<button class="btn btn-sm btn-soft" data-sequence-history="'+esc(item.name)+'">Ver gráfica</button>'
  ]));
 }
 return table(["Objeto","Tipo","Precio P2P de referencia","Última venta completada","Floor listado","Mejor oferta","Volumen","Seguimiento","Historial"],list.map(item=>{
  const tracked=state.watch.has(item.key);
  return [marketItemCell(item),esc(categoryForItem(item)),flower(marketPrice(item.name)),flower(item.latest??item.referencePrice),flower(marketFloor(item.name)),flower(item.bestOffer),fmt(item.volume),
   '<button class="btn btn-sm '+(tracked?"btn-soft":"")+'" data-watch="'+esc(item.key)+'">'+(tracked?"Siguiendo":"Seguir")+'</button>',
   '<button class="btn btn-sm btn-soft" data-history="'+esc(item.key)+'">Ver</button>'];
 }));
}
function auditNodeTable(){
 const entries=RESOURCE_MATERIALS.map(item=>{
  const r=resourceNodeCalculation(item),m=r.model;
  const details={cycles:m.cycles,quantity:m.produced,p:r.p,recipeCost:r.recipeCost,gross:m.gross,
   saleNet:m.saleNet,uses:m.toolUses,placed:r.stats?.placed??null,equivalents:r.stats?.equivalents??null,
   recipeTotal:m.recipeTotal,profitBeforeCoins:m.profitBeforeCoins,coinsTotal:m.coinsTotal,
   stock:item.stock,restock:item.restock,tool:item.tool,coins:item.coins};
  return {item,details,costParts:r.costParts};
 });
 auditNodeTable.data=entries;
 return entries;
}
function renderAudit(){
 const host=$("#auditRows");if(!host)return;
 host.innerHTML=state.audit.map(item=>
  '<details class="details"><summary>'+esc(new Date(item.at).toLocaleString("es-ES"))+' · '+esc(item.module)+' · '+esc(item.title)+' '+tag(item.status,item.status==="OK"?"good":"warn")+'</summary>'+
  '<h3>Entradas</h3>'+item.inputs.map(x=>'<div class="audit-step">'+esc(x)+'</div>').join("")+
  '<h3>Fórmulas y pasos</h3>'+item.steps.map(x=>'<div class="audit-step">'+esc(x)+'</div>').join("")+
  '<h3>Resultado</h3><p>'+esc(item.result)+'</p>'+
  (item.warnings.length?'<h3>Advertencias</h3><ul>'+item.warnings.map(x=>'<li>'+esc(x)+'</li>').join("")+'</ul>':"")+
  '</details>').join("")||emptyState("Todavía no hay auditorías","Cuando calcules producción, inventario o una receta, el detalle aparecerá aquí.");
}

function renderAlarms(){
 const host=$("#alarmRows");if(!host)return;
 const market=$("#alarmMarket")?.value||state.marketSource||"p2p";
 const visible=state.alarms.map((alarm,index)=>({alarm,index})).filter(({alarm})=>(alarm.market||"p2p")===market);
 host.innerHTML=visible.map(({alarm,index})=>{
  const p=currentMarketPrice(market,alarm.item);
  const reached=p!==null&&(alarm.kind==="buy"?p<=Number(alarm.target):p>=Number(alarm.target));
  const disabled=alarm.enabled===false;
  const status=disabled?"Pausada":reached?(alarm.armed===false?"Avisada":"Objetivo alcanzado"):p===null?"Sin cotización":"Activa";
  const badgeColor=disabled?"warn":reached?"good":p===null?"warn":"";
  return '<div class="list-row market-alarm-row"><div class="two-line"><b>'+esc(alarm.item)+'</b><span class="muted small">'+(alarm.kind==="buy"?"Comprar si ≤ ":"Vender si ≥ ")+fmt(alarm.target)+' FLOWER · '+(market==="p2p"?"Plaza (P2P)":"Sequence")+' · actual '+flower(p)+'</span></div><div class="market-alarm-actions"><label class="check-row"><input type="checkbox" data-alarm-toggle="'+index+'" '+(disabled?"":"checked")+'><span>Activa</span></label>'+tag(status,badgeColor)+' <button class="btn btn-sm btn-danger" data-alarm-delete="'+index+'">Eliminar</button></div></div>';
 }).join("")||'<p class="muted">No hay alarmas para este mercado.</p>';
 if($("#alarmMarket"))$("#alarmMarket").onchange=()=>{
  const selected=$("#alarmMarket").value==="sequence"?"sequence":"p2p";
  state.marketSource=selected;writeLocal("sfl_market_source",selected);
  ensurePriceWidgetDefaults();syncPriceWidgetControls();
  syncAlarmItemOptions(selected);
  if(selected==="sequence")loadSequencePrices().then(renderAlarms);
  else loadMarket().then(renderAlarms);
 };
 if(market==="sequence"&&!state.sequenceItems.length)loadSequencePrices().then(renderAlarms);
}
function bindPage(){
 if(state.page==="production")bindProduction();
 if(state.page==="market")bindMarket();
 if(state.page==="collectibles"){bindCollectibles();renderCollectibles();}
 if(state.page==="audit")renderAudit();
 if(state.page==="alerts")renderAlarms();
 if(state.page==="inventory")renderInventoryCompare();
 if(state.page==="guide")renderChecklist();
 if(state.page==="flowers")bindFlowers();
 if(state.page==="fishing")bindFishingGuide();
 if(state.page==="factions"){renderFactionItems();loadCommunityLeaderboard("marksLeaderboard","marksLeaderboard","ranking de marks");}
 if(state.page==="chapter"){renderChapterItems();loadCommunityLeaderboard("ticketLeaderboard","ticketLeaderboard","ranking de tickets");}
 if(state.page==="statistics")loadCommunityLeaderboard("statsLeaderboard","statsLeaderboard","estadísticas globales");
 if(state.page==="cooking"||state.page==="crafting")renderRecipeSaved();
 if(state.page==="skills")bindSkills();
  if(state.page==="simulator")bindSimulator();
 if(state.page==="animals"&&$("#animalMode")){
  $("#animalMode").value=state.animalMode;
  $("#animalMode").onchange=()=>{state.animalMode=$("#animalMode").value;writeLocal("sfl_animal_mode",state.animalMode);render();};
 }
 if(state.page==="events"||state.page==="news")loadAnnouncements(false);
 if(state.page==="auctions")loadAuctions();
}
function bindProduction(){
 const draw=()=>{
  const q=$("#cropSearch").value.toLowerCase(),g=$("#cropGroup").value,sort=$("#cropSort").value;
  const list=CROPS.map(item=>item).filter(item=>(!q||item[0].toLowerCase().includes(q))&&(!g||item[1]===g));
  list.sort((a,b)=>{
   if(sort==="time")return cropProductionModel(a[0],a[1],a[2]).seconds-cropProductionModel(b[0],b[1],b[2]).seconds;
   if(sort==="cycles")return CORE.cyclesPerDay(cropProductionModel(b[0],b[1],b[2]).seconds)-CORE.cyclesPerDay(cropProductionModel(a[0],a[1],a[2]).seconds);
   if(sort==="profit"){const pa=cropProductionReport(a[0],a[1],a[2]).economics.profit,pb=cropProductionReport(b[0],b[1],b[2]).economics.profit;return (pb??-Infinity)-(pa??-Infinity);}
   return a[0].localeCompare(b[0]);
  });
  $("#cropTable").innerHTML=table(["Cultivo","Grupo","Tiempo con skills","Cosechas/24h","Ud./cosecha","Ud./24h","P2P/ud.","Venta neta/24h","Semillas/24h","Margen FLOWER/24h",""],cropProductionRows(list));
 };
 $("#cropGroup").onchange=draw;$("#cropSort").onchange=draw;$("#cropSearch").oninput=draw;
}
function priceWidgetOptionRows(market=state.marketSource){
 const source=market==="sequence"?dedupeResourceItems(state.sequenceItems):dedupeResourceItems(state.marketItems.filter(item=>isResourceItem(item)));
 let names=market==="sequence"
  ? source.map(item=>item.name).filter(Boolean)
  : Object.keys(state.priceFeed?.prices||{});
 if(!names.length)names=source.map(item=>item.name).filter(Boolean);
 if(!names.length)names=["Pepper","Blueberry"];
 return [...new Set(names)].sort((a,b)=>a.localeCompare(b)).map(name=>[name,name]);
}
function syncAlarmItemOptions(market){
 const select=$("#alarmItem");if(!select)return;
 const current=select.value||state.priceWidgetItems[0]||"";
 const rows=priceWidgetOptionRows(market);
 select.innerHTML=rows.map(([value,label])=>'<option value="'+esc(value)+'" '+(value.toLowerCase()===current.toLowerCase()?"selected":"")+'>'+esc(label)+'</option>').join("");
 if(current&&!rows.some(([value])=>value.toLowerCase()===current.toLowerCase())){
  select.insertAdjacentHTML("beforeend",'<option value="'+esc(current)+'" selected>'+esc(current)+'</option>');
 }
}
function isPlausibleSequenceQuote(name,price){
 if(price===null||!Number.isFinite(price)||price<0)return false;
 const key=String(name||"").toLowerCase().replace(/[^a-z]/g,"");
 return key!=="pepper"||price<=1;
}
function sequencePrice(nameOrKey){
 const query=String(nameOrKey||"").toLocaleLowerCase("es");
 const item=state.sequenceItems.find(entry=>String(entry.name||"").toLocaleLowerCase("es")===query||String(entry.key||"").toLocaleLowerCase("es")===query);
 return item&&!item.priceWarning?number(item.latest):null;
}
function p2pVerifiedPrice(nameOrKey){
 if(state.priceFeed?.reference_metric!==FLOWER_REFERENCE_METRIC)return null;
 const item=getMarketItem(nameOrKey);
 if(item&&isResourceItem(item))return resourceFloorIsFresh(item)?number(item.floor):null;
 const prices=state.priceFeed?.prices||{},query=String(nameOrKey||"").toLocaleLowerCase("es");
 const key=Object.keys(prices).find(name=>name.toLocaleLowerCase("es")===query);
 return key===undefined?null:number(prices[key]);
}
function currentMarketPrice(market,nameOrKey){
 return market==="sequence"?sequencePrice(nameOrKey):p2pVerifiedPrice(nameOrKey);
}
function findSequenceNode(value,depth=0){
 if(depth>8||!value||typeof value!=="object")return null;
 if(!Array.isArray(value)){
  for(const [key,child] of Object.entries(value)){
   const normalized=key.toLowerCase().replace(/[^a-z]/g,"");
   if((normalized==="seq"||normalized==="sequence")&&child&&typeof child==="object")return child;
  }
  for(const child of Object.values(value)){const found=findSequenceNode(child,depth+1);if(found)return found;}
 }else for(const child of value){const found=findSequenceNode(child,depth+1);if(found)return found;}
 return null;
}
function sequenceNumber(value,depth=0){
 if(depth>4||value===null||value===undefined)return null;
 if(typeof value==="number")return Number.isFinite(value)?value:null;
 if(typeof value==="string")return number(value);
 if(typeof value==="object"){
  for(const key of ["price","floor","value","min","latest","last"]){
   const parsed=sequenceNumber(value[key],depth+1);
   if(parsed!==null)return parsed;
  }
 }
 return null;
}
function collectSequencePrices(value,out,depth=0){
 if(depth>8||value===null||value===undefined)return;
 if(Array.isArray(value)){
  value.forEach(child=>collectSequencePrices(child,out,depth+1));
  return;
 }
 if(typeof value!=="object")return;
 const suppliedName=String(value.name||value.item||value.symbol||value.crop||"").trim();
 const suppliedPrice=sequenceNumber(value);
 if(suppliedName&&suppliedPrice!==null){out[suppliedName]=suppliedPrice;return;}
 const reserved=new Set(["price","floor","value","min","max","updated","updatedat","timestamp","lastupdated","volume","trades","count","sequence","seq"]);
 Object.entries(value).forEach(([key,child])=>{
  const normalized=key.toLowerCase().replace(/[^a-z]/g,"");
  const price=sequenceNumber(child);
  if(price!==null&&!reserved.has(normalized))out[key]=price;
  else if(child&&typeof child==="object")collectSequencePrices(child,out,depth+1);
 });
}
function sequenceItemsFromPayload(payload){
 const root=payload?.data&&typeof payload.data==="object"?payload.data:payload;
 const market=findSequenceNode(root)||root?.seq||root?.sequence||root;
 const prices={};
 collectSequencePrices(market,prices);
 return dedupeResourceItems(Object.entries(prices).map(([name,rawLatest])=>{
  const parsed=number(rawLatest),valid=isPlausibleSequenceQuote(name,parsed);
  return {name,key:name,category:"Sequence",latest:valid?parsed:null,priceWarning:!valid,floor:null,bestOffer:null};
 }).filter(item=>item.name));
}
function recordSequencePriceSnapshots(){
 const now=Date.now(),history=state.sequencePriceHistory||{};
 (state.sequenceItems||[]).forEach(item=>{
  const name=String(item.name||"").trim(),price=number(item.latest);
  if(!name||price===null)return;
  const points=Array.isArray(history[name])?history[name]:[];
  const last=points[points.length-1];
  if(!last||Number(last.p)!==price||now-Number(last.t)>14*60*1000)points.push({t:now,p:price});
  while(points.length>3000)points.shift();
  history[name]=points;
 });
 state.sequencePriceHistory=history;
 store("sfl_sequence_price_history",history);
}
function ensurePriceWidgetDefaults(){
 const options=priceWidgetOptionRows().map(item=>item[0]);
 const selected=state.priceWidgetItems||["Pepper","Blueberry"];
 state.priceWidgetItems=[0,1].map(i=>{
  const wanted=selected[i]||options[i]||options[0]||"";
  return options.find(name=>name.toLowerCase()===wanted.toLowerCase())||options[i]||options[0]||wanted;
 });
}
function bindMarket(){
 const source=$("#marketSource");
 if(source){
  source.value=state.marketSource;
  source.onchange=()=>{
   state.marketSource=source.value==="sequence"?"sequence":"p2p";
   writeLocal("sfl_market_source",state.marketSource);
   ensurePriceWidgetDefaults();syncPriceWidgetControls();syncAlarmItemOptions(state.marketSource);
   renderMarketFiltered();renderPriceWidget();renderPriceLookup();
   if(state.marketSource==="sequence")loadSequencePrices();else loadMarket();
  };
 }
 $("#marketSearch").oninput=renderMarketFiltered;
 $("#marketGroup").onchange=renderMarketFiltered;
 $("#marketSort").onchange=renderMarketFiltered;
 syncPriceWidgetControls();
 syncAlarmItemOptions(state.marketSource);
 const lookup=$("#priceLookupItem");
 if(lookup){
  const rows=priceWidgetOptionRows(state.marketSource),wanted=state.priceWidgetItems[0]||rows[0]?.[0]||"";
  lookup.innerHTML=rows.map(([value,label])=>'<option value="'+esc(value)+'" '+(value.toLowerCase()===wanted.toLowerCase()?"selected":"")+'>'+esc(label)+'</option>').join("");
  lookup.onchange=renderPriceLookup;
 }
 ["priceWidgetItem1","priceWidgetItem2","priceWidgetPeriod"].forEach(id=>{
  const control=$("#"+id);if(control)control.onchange=()=>renderPriceWidget();
 });
 const categoryHost=$("#marketCategoryFilters");
 if(categoryHost)categoryHost.onclick=event=>{
  const button=event.target.closest("[data-market-category]");
  if(!button)return;
  const select=$("#marketGroup");
  if(select)select.value=button.dataset.marketCategory;
  renderMarketFiltered();
 };
 renderMarketFiltered();renderPriceWidget();renderPriceLookup();
 if(state.marketSource==="sequence"&&!state.sequenceItems.length)loadSequencePrices();
}
function syncPriceWidgetControls(){
 const rows=priceWidgetOptionRows();
 ["priceWidgetItem1","priceWidgetItem2"].forEach((id,index)=>{
  const select=$("#"+id);if(!select)return;
  const wanted=state.priceWidgetItems[index]||rows[index]?.[0]||"";
  select.innerHTML=rows.map(([value,label])=>'<option value="'+esc(value)+'" '+(value.toLowerCase()===String(wanted).toLowerCase()?"selected":"")+'>'+esc(label)+'</option>').join("");
  if(wanted&&!rows.some(([value])=>value.toLowerCase()===wanted.toLowerCase()))select.insertAdjacentHTML("beforeend",'<option value="'+esc(wanted)+'" selected>'+esc(wanted)+'</option>');
 });
 const period=$("#priceWidgetPeriod");if(period)period.value=state.priceWidgetPeriod||"24h";
}
function renderMarketCategoryFilters(source){
 const host=$("#marketCategoryFilters");if(!host)return;
 const resources=dedupeResourceItems((source||[]).filter(item=>isResourceItem(item)));
 const counts=Object.fromEntries(RESOURCE_CATEGORY_ORDER.map(category=>[category,resources.filter(item=>resourceCategoryForItem(item)===category).length]));
 const selected=$("#marketGroup")?.value||"";
 const buttons=[["resource","Todos los recursos",resources.length],...RESOURCE_CATEGORY_ORDER.map(category=>["resource-"+category.toLowerCase(),RESOURCE_CATEGORY_LABELS[category],counts[category]])];
 host.innerHTML='<div class="market-category-caption">Recursos por categoría</div>'+buttons.map(([key,label,count])=>
  '<button type="button" class="market-category-chip'+(selected===key?" active":"")+'" data-market-category="'+key+'">'+esc(label)+' <span>'+count+'</span></button>'
 ).join("");
}
function renderMarketFiltered(){
 const q=$("#marketSearch").value.trim().toLowerCase(),group=$("#marketGroup").value,sort=$("#marketSort").value;
 const source=dedupeResourceItems(state.marketSource==="sequence"?state.sequenceItems:state.marketItems);
 const items=source.filter(item=>{
  const type=String(item.collection||item.category||"").toLowerCase(),resource=isResourceItem(item);
  let belongs=group==="";
  if(group==="resource")belongs=resource;
  else if(group.startsWith("resource-"))belongs=resource&&("resource-"+(resourceCategoryForItem(item)||"Otro").toLowerCase())===group;
  else if(group==="other")belongs=!resource&&!["collectibles","wearables","buds","pets"].includes(type);
  else if(group)belongs=type===group;
  return belongs&&(!q||String(item.name).toLowerCase().includes(q)||String(item.key||"").toLowerCase().includes(q));
 });
 items.sort((a,b)=>sort==="latest"?(number(b.latest??b.price)||0)-(number(a.latest??a.price)||0):sort==="floor"?(number(b.floor)||0)-(number(a.floor)||0):sort==="volume"?(number(b.volume)||0)-(number(a.volume)||0):a.name.localeCompare(b.name));
 const selectedCategory=RESOURCE_CATEGORY_ORDER.find(category=>"resource-"+category.toLowerCase()===group);
 $("#marketMetaLine").innerHTML=tag(items.length+" objetos")+" "+(selectedCategory?tag(RESOURCE_CATEGORY_LABELS[selectedCategory])+" ":group==="resource"?tag("Todos los recursos")+" ":"")+tag(state.marketSource==="sequence"?"Cotizaciones Sequence":"Última venta P2P, floor y mejor oferta")+" "+(state.marketSource==="p2p"&&state.marketMeta?tag("Captura "+timestamp(state.marketMeta.captured_at)):"");
 renderMarketCategoryFilters(source);
 $("#marketTable").innerHTML=marketTableRows(items);
}
function rangeDurationMs(range){return ({"1h":3600000,"6h":21600000,"24h":86400000,"7d":604800000})[range]||86400000;}
function priceWidgetHistory(name,market,range){
 if(market==="sequence"){
  const cutoff=Date.now()-rangeDurationMs(range);
  return Promise.resolve((state.sequencePriceHistory[name]||[]).filter(point=>Number(point.t)>=cutoff&&Number.isFinite(Number(point.p))));
 }
 return api("/v1/prices/history?crop="+encodeURIComponent(name)+"&range="+encodeURIComponent(range))
  .then(data=>(data.points||[]).filter(point=>Number.isFinite(Number(point.t))&&Number.isFinite(Number(point.p))))
  .catch(error=>({error:error.message,points:[]}));
}
function chartTimeLabel(value,range){
 const numeric=Number(value),milliseconds=Math.abs(numeric)<1e12?numeric*1000:numeric,date=new Date(milliseconds);
 if(!Number.isFinite(numeric)||Number.isNaN(date.getTime()))return "—";
 return ["7d","30d","1y"].includes(range)
  ?date.toLocaleDateString("es-ES",{day:"2-digit",month:"2-digit"})
  :date.toLocaleTimeString("es-ES",{hour:"2-digit",minute:"2-digit"});
}
function priceWidgetChart(points,targets=[],range="24h"){
 let values=(points||[]).map(point=>({t:Number(point.t),p:Number(point.p)})).filter(point=>Number.isFinite(point.p));
 if(values.length<2)return '<div class="empty-state"><strong>Sin histórico suficiente</strong><span>El precio actual puede estar disponible, pero hacen falta al menos dos capturas para dibujar la gráfica.</span></div>';
 const hasTimes=values.every(point=>Number.isFinite(point.t));
 if(hasTimes)values.sort((a,b)=>a.t-b.t);
 const width=720,height=230,left=66,right=18,top=20,bottom=42,plotWidth=width-left-right,plotHeight=height-top-bottom;
 const rawMin=Math.min(...values.map(point=>point.p)),rawMax=Math.max(...values.map(point=>point.p));
 const rawSpan=rawMax-rawMin||Math.max(Math.abs(rawMax)*.04,0.000001),min=rawMin-rawSpan*.08,max=rawMax+rawSpan*.08,span=max-min;
 const firstTime=values[0].t,lastTime=values[values.length-1].t,timeSpan=lastTime-firstTime;
 const coords=values.map((point,index)=>{
  const x=hasTimes&&timeSpan>0?left+(point.t-firstTime)/timeSpan*plotWidth:left+index*plotWidth/(values.length-1);
  const y=top+(max-point.p)/span*plotHeight;
  return [x,y];
 });
 const polyline=coords.map(point=>point.map(value=>value.toFixed(2)).join(",")).join(" ");
 const areaPath="M "+coords[0][0].toFixed(2)+" "+(top+plotHeight)+" L "+coords.map(point=>point.map(value=>value.toFixed(2)).join(" ")).join(" L ")+" L "+coords[coords.length-1][0].toFixed(2)+" "+(top+plotHeight)+" Z";
 const grid=[0,.5,1].map(fraction=>{
  const y=top+fraction*plotHeight,value=max-fraction*span;
  return '<line class="chart-grid" x1="'+left+'" y1="'+y+'" x2="'+(width-right)+'" y2="'+y+'"/><text class="chart-axis" text-anchor="end" x="'+(left-8)+'" y="'+(y+4)+'">'+esc(fmt(value))+'</text>';
 }).join("");
 const targetLines=targets.filter(value=>Number.isFinite(value)&&value>=min&&value<=max).map(value=>{
  const y=top+(max-value)/span*plotHeight;
  return '<line class="chart-target" x1="'+left+'" y1="'+y+'" x2="'+(width-right)+'" y2="'+y+'"/><text class="chart-target-label" text-anchor="end" x="'+(width-right-4)+'" y="'+(y-5)+'">Objetivo '+esc(fmt(value))+'</text>';
 }).join("");
 const labelAt=index=>hasTimes?chartTimeLabel(values[index].t,range):(index===0?"Inicio":index===values.length-1?"Actual":"Medio");
 const middle=Math.floor((values.length-1)/2),last=values.length-1;
 const xLabels='<text text-anchor="start" x="'+left+'" y="'+(height-12)+'">'+esc(labelAt(0))+'</text><text text-anchor="middle" x="'+(left+plotWidth/2)+'" y="'+(height-12)+'">'+esc(labelAt(middle))+'</text><text text-anchor="end" x="'+(width-right)+'" y="'+(height-12)+'">'+esc(labelAt(last))+'</text>';
 const lastPoint=coords[last];
 return '<svg class="chart market-widget-chart" viewBox="0 0 '+width+' '+height+'" role="img" aria-label="Gráfica histórica de precios en FLOWER">'+
  '<path class="chart-area" d="'+areaPath+'"/>'+grid+targetLines+
  '<polyline class="chart-line" points="'+polyline+'"/>'+
  '<circle class="chart-point" cx="'+lastPoint[0]+'" cy="'+lastPoint[1]+'" r="4"/>'+xLabels+'</svg>';
}
function renderPriceLookup(){
 const host=$("#priceLookupValue");if(!host)return;
 const name=$("#priceLookupItem")?.value||"";
 const price=currentMarketPrice(state.marketSource,name);
 host.innerHTML=name
  ? '<div class="metric-card"><div class="metric-label">'+esc(state.marketSource==="p2p"?"PLAZA (P2P)":"SEQUENCE")+'</div><div class="metric-value">'+flower(price)+'</div><div class="metric-note">'+(price===null?"Sin precio verificado para este objeto":("Cotización actual de "+esc(name)))+'</div></div>'
  : '<p class="help">Selecciona un objeto.</p>';
}
async function renderPriceWidget(){
 const host=$("#priceWidgetRows");if(!host)return;
 const market=state.marketSource,range=$("#priceWidgetPeriod")?.value||state.priceWidgetPeriod||"24h";
 const names=[$("#priceWidgetItem1")?.value||state.priceWidgetItems[0],$("#priceWidgetItem2")?.value||state.priceWidgetItems[1]].filter(Boolean);
 host.innerHTML='<div class="loading">Cargando precios e histórico…</div>';
 const results=await Promise.all(names.map(async name=>{
  const price=currentMarketPrice(market,name);
  const historyResult=await priceWidgetHistory(name,market,range);
  const points=Array.isArray(historyResult)?historyResult:(historyResult.points||[]);
  const orderedPoints=[...points].sort((a,b)=>Number(a.t)-Number(b.t));
  const values=orderedPoints.map(point=>Number(point.p)).filter(Number.isFinite);
  const change=values.length>1&&values[0]!==0?(values[values.length-1]-values[0])/values[0]*100:null;
  const alarms=state.alarms.filter(alarm=>alarm.enabled!==false&&alarm.market===market&&alarm.item.toLowerCase()===name.toLowerCase());
  const targets=alarms.map(alarm=>Number(alarm.target)).filter(Number.isFinite);
  const rangeText=values.length?("Mín "+fmt(Math.min(...values))+" · Máx "+fmt(Math.max(...values))):"Sin historial";
  const changeText=change===null?"Δ --":"Δ "+(change>=0?"+":"")+change.toFixed(2)+"%";
  const trigger=alarms.some(alarm=>price!==null&&(alarm.kind==="buy"?price<=alarm.target:price>=alarm.target));
  return '<article class="card market-widget-card"><div class="card-head"><div><div class="metric-label">'+esc(market==="p2p"?"PLAZA (P2P)":"SEQUENCE")+'</div><h3>'+esc(name)+'</h3></div>'+tag(trigger?"Objetivo alcanzado":price===null?"Sin precio":"Actualizado",trigger?"good":price===null?"warn":"")+'</div>'+
   '<div class="market-widget-price">'+flower(price)+'</div><div class="market-widget-meta">'+esc(changeText)+' · '+esc(rangeText)+'</div>'+
   priceWidgetChart(orderedPoints,targets,range)+'<div class="help">'+(Array.isArray(historyResult)?points.length:(historyResult.error?esc(historyResult.error):points.length))+' capturas en '+esc(range)+'</div>'+
   (alarms.length?'<div class="help">Objetivos: '+alarms.map(alarm=>esc((alarm.kind==="buy"?"Compra ≤ ":"Venta ≥ ")+fmt(alarm.target))).join(" · ")+'</div>':"")+
   '</article>';
 }));
 host.innerHTML=results.join("")||'<p class="help">Selecciona al menos un objeto para vigilar.</p>';
 const status=$("#priceWidgetStatus");
 if(status)status.innerHTML=tag(market==="p2p"?"Última venta P2P verificada":"Cotización Sequence")+" "+tag("Actualizado "+(market==="p2p"&&state.priceFeed?.updated_at?timestamp(state.priceFeed.updated_at):timestamp(state.marketLastRefreshAt||Date.now())));
}
function bindCollectibles(){
 $("#collectibleSearch").oninput=renderCollectibles;
 $("#collectibleType").onchange=renderCollectibles;
}
function renderCollectibles(){
 const q=$("#collectibleSearch").value.toLowerCase(),type=$("#collectibleType").value;
 const items=state.marketItems.filter(item=>["collectibles","wearables","buds","pets"].includes(item.collection)&&(!type||item.collection===type)&&(!q||item.name.toLowerCase().includes(q)));
 $("#collectibleRows").innerHTML=table(["Objeto","Colección","Última venta","Floor","Mejor oferta","Estado"],items.map(x=>[marketItemCell(x),esc(x.collection),flower(x.latest),flower(x.floor),flower(x.bestOffer),esc(priceStatus(x))]));
}
function renderChecklist(){
 const host=$("#guideChecklist");if(!host)return;
 const defaults=[
  {name:"Revisar los pedidos y entregas de hoy",done:false},
  {name:"Recoger las cosechas que estén listas",done:false},
  {name:"Comprobar animales y alimentación",done:false},
  {name:"Revisar nodos y herramientas disponibles",done:false},
  {name:"Revisar capítulo, facción y subastas",done:false}
 ];
 const tasks=parseStored("sfl_guide_tasks",defaults);
 host.innerHTML=tasks.map((task,index)=>'<label class="check-row"><input type="checkbox" data-guide-task="'+index+'" '+(task.done?"checked":"")+'> <span>'+esc(task.name)+'</span></label>').join("");
}
function renderInventoryCompare(){
 const host=$("#inventoryCompare");if(!host)return;
 const old=state.snapshots[0]?.values;if(!old){host.innerHTML='<p class="help">No hay una captura anterior. Guarda una captura para comparar el próximo cambio.</p>';return;}
 const current=Object.fromEntries(Object.entries(farmInventory()).map(([name,value])=>[name,inventoryAmount(value)]));
 const names=[...new Set([...Object.keys(old),...Object.keys(current)])];
 host.innerHTML=table(["Objeto","Antes","Ahora","Cambio"],names.map(name=>[marketItemCell(name),fmt(old[name]||0),fmt(current[name]||0),fmt((current[name]||0)-(old[name]||0))]));
}
function renderFactionItems(){const saved=parseStored("sfl_faction_items",[]);$("#factionItems").innerHTML=saved.map(item=>'<div class="list-row">'+esc(item.name)+' · '+fmt(item.cost)+' marks</div>').join("")||'<p class="help">Sin artículos guardados.</p>';}
function renderChapterItems(){const saved=parseStored("sfl_chapter_items",[]);$("#chapterItems").innerHTML=saved.map(item=>'<div class="list-row">'+esc(item.name)+' · '+fmt(item.cost)+' tickets</div>').join("")||'<p class="help">Sin objetivos guardados.</p>';}
async function loadAnnouncements(showToastMessage=true){
 const host=$("#announcementRows");if(!host)return;
 host.innerHTML='<div class="loading">Consultando anuncios oficiales…</div>';
 try{
  const data=await api("/v1/community-data?type=discordAnnouncements");
  const announcements=data.announcements||data.posts||data.data||[];
  host.innerHTML=Array.isArray(announcements)&&announcements.length?announcements.map(item=>'<article class="details"><b>'+esc(item.title||item.author||"Anuncio")+'</b><p>'+esc(item.content||item.description||item.message||"")+'</p><span class="muted small">'+esc(item.createdAt||item.timestamp||"Fecha no disponible")+'</span></article>').join(""):emptyState("No hay anuncios","La API no devolvió anuncios en este momento.");
 }catch(error){host.innerHTML=note("El Worker todavía no expone el proxy de anuncios: "+esc(error.message));if(showToastMessage)showToast("Anuncios no disponibles.");}
}
async function loadAuctions(){
 const host=$("#auctionRows");if(!host)return;host.innerHTML='<div class="loading">Consultando subastas…</div>';
 try{
  const data=await api("/v1/community-data?type=auctions");
  const rows=data.auctions||data.data||data.items||[];
  host.innerHTML=Array.isArray(rows)&&rows.length?table(["Subasta","Inicio","Moneda","Cantidad","Coste"],rows.map(x=>[esc(x.name||x.item||x.id),esc(timestamp(x.startAt||x.startTime)),esc(x.currency||x.payment||"—"),fmt(x.supply||x.quantity),fmt(x.cost||x.price)])):emptyState("Sin subastas","La Community API no devolvió subastas.");
 }catch(error){host.innerHTML=note("No se pudo consultar el endpoint de subastas: "+esc(error.message));}
}
function normalizeLeaderboardRows(payload){
 let rows=payload?.leaderboard||payload?.rankings||payload?.entries||payload?.players||payload?.farms||payload?.results||payload?.items||payload?.data||payload;
 if(!Array.isArray(rows)&&rows&&typeof rows==="object"){
  const array=Object.values(rows).find(Array.isArray);
  if(array)rows=array;
  else{
   const entries=Object.entries(rows).filter(([,value])=>value&&typeof value==="object"&&!Array.isArray(value));
   if(entries.length)rows=entries.map(([key,value])=>({id:key,...value}));
  }
 }
 return Array.isArray(rows)?rows:[];
}
function renderCommunityLeaderboard(payload,targetId,title,cacheLabel="Actualizado"){
 const host=$("#"+targetId);if(!host)return;
 const rows=normalizeLeaderboardRows(payload);
 if(!rows.length){
  host.innerHTML=note("La respuesta de Community API no contiene filas de ranking. Se conserva el payload para diagnóstico.")+
   '<details class="details"><summary>Ver respuesta recibida</summary><pre class="api-debug">'+esc(JSON.stringify(payload,null,2))+'</pre></details>';
  return;
 }
 const keys=[...new Set(rows.slice(0,30).flatMap(row=>row&&typeof row==="object"?Object.keys(row):[]))].slice(0,9);
 const headers=keys.map(key=>({rank:"Puesto",position:"Puesto",username:"Jugador",name:"Nombre",farmId:"Farm ID",marks:"Marks",tickets:"Tickets",level:"Nivel",score:"Puntuación",points:"Puntos"}[key]||key));
 const body=rows.slice(0,100).map((row,index)=>!row||typeof row!=="object"?[fmt(index+1),esc(row)]:keys.map(key=>{
  const value=row[key];return value&&typeof value==="object"?esc(JSON.stringify(value)):esc(value??"—");
 }));
 host.innerHTML='<div class="statline">'+tag(rows.length+" registros","good")+' '+tag(cacheLabel)+'</div>'+
  table(headers,body,"La API no devolvió registros.")+
  '<p class="help">Se muestran hasta 100 registros en el orden devuelto por Community API.</p>';
}
async function loadCommunityLeaderboard(type,targetId,title,force=false){
 const host=$("#"+targetId);if(!host)return;
 const cached=state.communityResults[type]||parseStored("sfl_community_"+type,null);
 if(cached)renderCommunityLeaderboard(cached.payload||cached,targetId,title,"Última copia guardada");
 if(state.communityLoading[type])return;
 const now=Date.now(),last=number(state.communityLastAttempt[type])||0;
 if(now-last<6000)return;
 const freshFor=type==="statsLeaderboard"?10*60*1000:5*60*1000;
 if(!force&&cached&&now-(number(cached.savedAt)||0)<freshFor)return;
 state.communityLoading[type]=true;state.communityLastAttempt[type]=now;
 if(!cached)host.innerHTML='<div class="loading">Cargando '+esc(title)+' automáticamente desde Community API…</div>';
 try{
  const payload=await api("/v1/community-data?type="+encodeURIComponent(type));
  const saved={payload,savedAt:Date.now()};
  state.communityResults[type]=saved;store("sfl_community_"+type,saved);
  state.communityLoading[type]=false;
  renderCommunityLeaderboard(payload,targetId,title,"Community API · actualizado");
 }catch(error){
  state.communityLoading[type]=false;
  const detail=error.details?'<details class="details"><summary>Detalle de Community API (HTTP '+esc(error.status??"—")+')</summary><pre class="api-debug">'+esc(error.details)+'</pre></details>':"";
  if(cached){
   renderCommunityLeaderboard(cached.payload||cached,targetId,title,"Copia local · sin actualización");
   host.insertAdjacentHTML("afterbegin",note("No se pudo refrescar el ranking: "+esc(error.message)+". Se mantiene la última copia guardada.","warn")+detail);
  }else host.innerHTML=note("No se pudo cargar "+esc(title)+": "+esc(error.message),"red")+detail;
  console.error("Leaderboard "+type,error);
 }
}
async function showHistory(key){
 const host=$("#marketHistory");if(!host)return;
 host.innerHTML='<div class="loading">Cargando histórico…</div>';
 try{
  const item=getMarketItem(key);if(!item)throw new Error("Objeto de mercado desconocido.");
  const data=await api("/v1/marketplace/history?item="+encodeURIComponent(key)+"&metric=latest&range=24h");
  state.currentHistory=data;
  host.innerHTML=card("Historial P2P · "+esc(item.name),'<div class="toolbar">'+selectField("Métrica","historyMetric",[["latest","Última venta"],["floor","Floor"],["bestOffer","Mejor oferta"],["volume","Volumen"],["trades","Operaciones"]],"latest")+selectField("Periodo","historyRange",[["1h","1 hora"],["6h","6 horas"],["24h","24 horas"],["7d","7 días"],["30d","30 días"],["1y","1 año"]],"24h")+'</div><div id="historyChart"></div><p class="help">'+(data.points?.length||0)+' puntos históricos disponibles. Si todavía no existen capturas para este objeto, la gráfica se mantiene vacía.</p>');
  renderHistoryChart(data.points||[]);
  $("#historyMetric").onchange=reloadHistory;$("#historyRange").onchange=reloadHistory;$("#historyMetric").dataset.key=key;
 }catch(error){host.innerHTML=note("No se pudo cargar el historial: "+esc(error.message));}
}
async function reloadHistory(){
 const key=$("#historyMetric").dataset.key,metric=$("#historyMetric").value,range=$("#historyRange").value,host=$("#historyChart");
 host.innerHTML='<div class="loading">Actualizando gráfico…</div>';
 try{const data=await api("/v1/marketplace/history?item="+encodeURIComponent(key)+"&metric="+encodeURIComponent(metric)+"&range="+encodeURIComponent(range));renderHistoryChart(data.points||[]);}
 catch(error){host.innerHTML=note(esc(error.message));}
}
function renderHistoryChart(points){
 const host=$("#historyChart");if(!host)return;
 const valid=(points||[]).filter(point=>Number.isFinite(Number(point.p))&&Number.isFinite(Number(point.t)));
 host.innerHTML=priceWidgetChart(valid,[],$("#historyRange")?.value||"24h");
}
async function showSequenceHistory(name){
 const host=$("#marketHistory");if(!host)return;
 const rangeOptions=[["1h","1 hora"],["6h","6 horas"],["24h","24 horas"],["7d","7 días"]];
 host.innerHTML=card("Historial Sequence · "+esc(name),'<div class="toolbar">'+selectField("Período","sequenceHistoryRange",rangeOptions,"24h")+'</div><div id="sequenceHistoryChart"></div>');
 const draw=()=>{
  const range=$("#sequenceHistoryRange")?.value||"24h",points=sequenceHistoryPoints(name,range);
  $("#sequenceHistoryChart").innerHTML=priceWidgetChart(points,[],range)+'<p class="help">'+points.length+' capturas guardadas localmente en este dispositivo. Sequence se registra mientras la página está abierta.</p>';
 };
 $("#sequenceHistoryRange").onchange=draw;
 draw();
}

function renderReferenceIfCurrent(){if($("#referenceRows"))$("#referenceRows").innerHTML=referenceRows(state.page,state.references[state.page]||[]);}
function renderAuditNodeReport(){
 const entries=auditNodeTable();const inputs=[],steps=[],warnings=[];
 entries.forEach(({item,details,costParts})=>{
  inputs.push(item.name+": nodeKey="+item.nodeKey+"; recuperación="+item.seconds+"s; nodos colocados="+details.placed+"; equivalentes base="+details.equivalents);
  steps.push(item.name+": ciclos=floor(86400/recuperación)="+details.cycles+
   "; producción=ciclos × equivalentes base × yield esperado="+details.quantity+
   "; venta neta P2P="+details.saleNet+" FLOWER; usos de herramienta="+details.uses+
   "; receta/uso="+details.recipeCost+" FLOWER; coste receta 24h="+details.recipeTotal+
   "; margen antes de Coins="+details.profitBeforeCoins+" FLOWER; Coins/24h="+details.coinsTotal);
  if(details.placed===null)warnings.push(item.name+": no hay perfil conectado; nodos colocados desconocidos.");
  if(details.placed===0)warnings.push(item.name+": no hay nodos colocados detectables.");
  if(details.recipeCost===null)warnings.push(item.name+": faltan floors P2P de ingredientes: "+costParts.filter(x=>x.price===null).map(x=>x.name).join(", "));
  if(details.p===null)warnings.push(item.name+": falta floor P2P del producto.");
  if(details.saleNet===null)warnings.push(item.name+": falta precio o comisión aplicable.");
  if(item.seconds===null)warnings.push(item.name+": ciclo/rendimiento del Oil Drill depende de la reserva; no se proyecta.");
 });
 warnings.push("Cada tala/mina consume una herramienta; sus ingredientes se valoran en FLOWER y el precio de compra en Coins queda separado.");
 warnings.push("Wood/Stone/Iron/Gold incluyen únicamente +20% esperado de Native; Crimstone usa el promedio del bonus de racha. No se añaden skills, AOE, NFTs ni eventos.");
 addAudit("Nodos","Auditoría de recursos",inputs,steps,"Margen tras receta de herramienta y antes del coste de Coins, solo donde los datos están completos.",warnings);
 showToast("Auditoría de nodos guardada.");
}

function safeIngredientLines(text){
 return String(text||"").split(/\r?\n/).map(line=>line.trim()).filter(Boolean).map(line=>{
  const [name,quantity]=line.split(",").map(v=>v.trim());
  return {name,quantity:number(quantity)};
 });
}
function calcIngredientCost(lines){
 let buyTotal=0,opportunityTotal=0,missingBuy=[],missingOpportunity=[],missingOpportunityTax=[];
 lines.forEach(item=>{
  const buy=marketBuyPrice(item.name),sale=marketPrice(item.name),fee=currentFee(item.name);
  if(item.quantity===null||buy===null)missingBuy.push(item.name);
  else buyTotal+=item.quantity*buy;
  if(item.quantity===null||sale===null)missingOpportunity.push(item.name);
  else if(fee===null)missingOpportunityTax.push(item.name);
  else opportunityTotal+=item.quantity*sale*(1-fee);
 });
 return {
  buyTotal:missingBuy.length?null:buyTotal,
  opportunityTotal:missingOpportunity.length||missingOpportunityTax.length?null:opportunityTotal,
  missingBuy,missingOpportunity,missingOpportunityTax
 };
}
function pageActions(action){
 const value=id=>number($("#"+id)?.value),text=id=>$("#"+id)?.value||"";
 const display=id=>{const node=$("#"+id);return node;};
 if(action==="open-farm"){state.page="overview";render();$("#farmId").focus();return;}
 if(action==="connect-farm"){connectFarm();return;}
 if(action==="refresh-market"){refreshSelectedMarket();return;}
 if(action==="load-auctions"){loadAuctions();return;}
 if(action==="load-announcements"){loadAnnouncements(true);return;}
 if(action==="load-ticket-leaderboard"){loadCommunityLeaderboard("ticketLeaderboard","ticketLeaderboard","ranking de tickets",true);return;}
 if(action==="load-marks-leaderboard"){loadCommunityLeaderboard("marksLeaderboard","marksLeaderboard","ranking de facciones",true);return;}
 if(action==="load-stats-leaderboard"){loadCommunityLeaderboard("statsLeaderboard","statsLeaderboard","estadísticas globales",true);return;}
 if(action==="save-guide"){
  const progress={level:text("guideLevel"),island:text("guideIsland"),reputation:text("guideReputation"),expansion:text("guideExpansion"),goal:text("guideGoal")};
  store("sfl_guide_progress",progress);showToast("Progreso guardado en este navegador.");return;
 }
 if(action==="delivery-calc"){
  const item=text("deliveryItem"),qty=value("deliveryQty"),p=marketPrice(item),fee=currentFee(item),cost=p!==null&&qty!==null&&fee!==null?p*qty*(1-fee):null,rewardType=text("deliveryType"),reward=rewardType==="flower"?value("deliveryReward"):value("deliveryOtherReward");
  const profit=rewardType==="flower"&&reward!==null&&cost!==null?reward-cost:null;
  const host=display("deliveryResult");host.innerHTML='<div class="note">'+
   "Coste de oportunidad P2P: "+flower(cost)+" · Recompensa: "+fmt(reward)+" "+esc(rewardType.toUpperCase())+
   (profit!==null?" · Diferencia FLOWER: "+flower(profit):"")+'</div>';
  addAudit("Entregas",text("deliveryName")||item,[item,qty,p,rewardType,reward],["Coste de oportunidad neto = cantidad × precio P2P de referencia × (1 − impuesto) = "+fmt(cost),"Diferencia FLOWER solo se calcula cuando la recompensa también está en FLOWER = "+fmt(profit)],
   "Coste P2P "+flower(cost)+"; recompensa "+fmt(reward)+" "+rewardType.toUpperCase(),[...(p===null?["No hay precio P2P de referencia para el ingrediente."]:[]),...(fee===null?["Falta conocer el impuesto aplicable para calcular el valor neto de oportunidad."]:[]),...(rewardType!=="flower"?["Coins/tickets no convertidos a FLOWER."]:[])]);
 }
 if(action==="dig-resize"){
  const r=Math.trunc(value("digRows")),c=Math.trunc(value("digCols"));if(!(r>0&&c>0&&r<=10&&c<=10&&r*c<=100)){showToast("El tablero admite de 1 a 10 filas y columnas.");return;}
  state.digRows=r;state.digCols=c;state.digBoard=Array(r*c).fill("unknown");writeLocal("sfl_dig_rows",r);writeLocal("sfl_dig_cols",c);store("sfl_dig_board",state.digBoard);render();return;
 }
 if(action==="dig-solve"){
  const result=renderDiggingHints();
  $("#digResult").innerHTML=result.status==="invalid"?note(esc(result.message),"red"):
   (result.message?note(esc(result.message),"red"):"")+
   '<div class="statline">'+tag("Vecinos seguros vacíos: "+result.safe.length,"good")+tag("Tesoros ya hallados: "+result.knownTreasure.length)+tag("Tesoros forzados: "+result.treasure.length,"good")+tag("Inciertos: "+result.uncertain.length)+'</div>'+
   '<p><b>Casillas seguras para cavar:</b> '+(result.safe.map(i=>i+1).join(", ")||"Ninguna demostrada")+'</p>'+
   '<p><b>Tesoros ya encontrados:</b> '+(result.knownTreasure.map(i=>i+1).join(", ")||"Ninguno")+'</p>'+
   '<p><b>Tesoros que las pistas obligan a encontrar:</b> '+(result.treasure.map(i=>i+1).join(", ")||"Ninguno")+'</p>'+
   '<p><b>Casillas aún inciertas:</b> '+(result.uncertain.map(i=>i+1).join(", ")||"Ninguna")+'</p>'+
   '<p class="help">Las casillas seguras y los tesoros forzados son inferencias lógicas. Los tesoros ya hallados se muestran por separado y no cuentan como una nueva jugada.</p>';
  addAudit("Excavación","Solver "+value("digRows")+"×"+value("digCols"),(state.digBoard||[]).map((v,i)=>v!=="unknown"?"Casilla "+(i+1)+": "+v:null).filter(Boolean),
   ["Cada cangrejo impone al menos 1 tesoro entre sus vecinas ortogonales.","Cada arena impone 0 tesoros entre sus vecinas ortogonales.","La propagación fuerza una casilla vacía solo si una restricción lo demuestra."],
   "Seguras "+result.safe.map(i=>i+1).join(", ")+"; tesoros "+result.treasure.map(i=>i+1).join(", "),
   result.message?[result.message]:[]);
 }
 if(action==="dig-clear"){state.digBoard=Array(state.digRows*state.digCols).fill("unknown");store("sfl_dig_board",state.digBoard);render();return;}
 if(action==="refresh-page"){render();return;}
 if(action==="chapter-calc"){
  const current=value("chapterTickets"),goal=value("chapterGoal"),daily=value("chapterWeekly"),days=value("chapterDays");
  const projected=current!==null&&daily!==null&&days!==null?current+daily*days:null;
  const missing=goal!==null&&projected!==null?Math.max(0,goal-projected):null;
  $("#chapterResult").innerHTML=note("Tickets proyectados: "+fmt(projected)+" · Faltantes: "+fmt(missing));
  addAudit("Capítulo","Proyección de tickets",[current,daily,days,goal],["Proyección = tickets actuales + rendimiento semanal × días","Faltantes = máximo(0, objetivo − proyectado)"],"Proyección "+fmt(projected)+"; faltantes "+fmt(missing),projected===null?["Faltan datos para la proyección."]:[]);
 }
 if(action==="chapter-item"){
  const items=parseStored("sfl_chapter_items",[]);items.push({name:text("chapterItem"),cost:value("chapterItemCost")});store("sfl_chapter_items",items);renderChapterItems();
 }
 if(action==="faction-calc"){
  const current=value("marksCurrent"),daily=value("marksDaily"),goal=value("marksTarget"),days=value("marksDays"),projected=current!==null&&daily!==null&&days!==null?current+daily*days:null;
  const daysNeeded=CORE.estimateDays(current,goal,current!==null&&daily!==null&&days!==null?daily:null);
  $("#factionResult").innerHTML=note("Marks proyectados: "+fmt(projected)+" · Días al objetivo: "+fmt(daysNeeded));
  addAudit("Facciones","Proyección de marks",[current,daily,goal,days],["Marks proyectados = actuales + marks/día × días","Días al objetivo = (objetivo − marks actuales) / marks por día"],"Proyección "+fmt(projected)+"; días "+fmt(daysNeeded),daysNeeded===null?["Falta el ritmo diario o el objetivo."]:[]);
 }
 if(action==="faction-save-item"){const items=parseStored("sfl_faction_items",[]);items.push({name:text("factionItem"),cost:value("factionItemCost")});store("sfl_faction_items",items);renderFactionItems();}
 if(action==="aging-calc"){
  const quantity=value("agingUnits"),cost=value("agingCost"),extra=value("agingExtra")||0,price=value("agingPrice"),fee=currentFee(text("agingName")),gross=quantity!==null&&price!==null?quantity*price:null,saleNet=gross!==null&&fee!==null?gross*(1-fee):null,totalCost=cost!==null?cost+extra:null,profit=saleNet!==null&&totalCost!==null?saleNet-totalCost:null;
  $("#agingResult").innerHTML=note("Coste completo: "+flower(totalCost)+" · Venta bruta: "+flower(gross)+" · Venta neta tras impuesto: "+flower(saleNet)+" · Resultado: "+flower(profit));
  addAudit("Aging Shed",text("agingName"),[quantity,cost,extra,price,fee],["Coste completo = ingredientes + costes adicionales","Venta bruta = unidades × precio P2P de referencia","Venta neta = venta bruta × (1 − impuesto del objeto)","Resultado = venta neta − coste completo"],flower(profit),[...(cost===null?["Falta coste de fabricación."]:[]),...(price===null?["Falta precio P2P."]:[]),...(fee===null?["Falta impuesto de venta aplicable."]:[])]);
 }
 if(action==="simulator-calc"){
   const scope=text("simScope"),selectedSkills=parseStored("sfl_sim_active_skills",[]),selectedNfts=parseStored("sfl_sim_active_nfts",[]),build=currentSkillBuild(),treeNames=SIM_SCOPE_TREES[scope]||[];
   const skillEffects=selectedSkills.map(name=>{const skill=GAME_SKILLS.find(item=>item.name===name);return skill&&treeNames.includes(skill.tree)?skillRoiModifier(skill,Math.floor(number(build[name])||0)):null;}).filter(Boolean);
   const nftEffects=GAME_BOOSTS.filter(item=>selectedNfts.includes(item.name)).flatMap(item=>item.effects.filter(effect=>(effect.scope===scope||effect.scopes?.includes(scope))&&effect.simulation).map(effect=>({kind:effect.simulation.kind,value:effect.simulation.value,label:item.name+" · "+effect.label})));
   const saleItem=text("simSaleItem"),fee=value("simFee")??(saleItem?currentFee(saleItem):null);
   const report=CORE.projectBoostROI({baseGrossPerDay:value("simBaseGross"),baseCostPerDay:value("simBaseCost"),eligibleCostPerDay:value("simEligibleCost"),commission:fee,eventsPerDay:value("simEvents"),unitPrice:value("simUnitPrice"),premiumValueDelta:value("simPremiumDelta"),investment:value("simCost"),resale:value("simResale"),days:value("simDays"),skillEffects,nftEffects});
   if(report.status==="incomplete"){$("#simulatorResult").innerHTML=note(report.warnings.join(" "),"warn");return;}
   const warningList=report.warnings.length?'<div class="note warn"><b>Limitaciones</b><ul>'+report.warnings.map(x=>'<li>'+esc(x)+'</li>').join("")+'</ul></div>':"";
   $("#simulatorResult").innerHTML='<div class="grid grid-auto">'+
    '<div class="metric"><span class="metric-label">Beneficio base / día</span><b>'+flower(report.baseProfitPerDay)+'</b></div>'+
    '<div class="metric"><span class="metric-label">Beneficio con boosts / día</span><b>'+flower(report.boostedProfitPerDay)+'</b></div>'+
    '<div class="metric"><span class="metric-label">Incremento / día</span><b>'+flower(report.incrementalProfitPerDay)+'</b></div>'+
    '<div class="metric"><span class="metric-label">Recuperación</span><b>'+(report.paybackDays===null?"No recuperable":fmt(report.paybackDays)+" días")+'</b></div>'+
    '<div class="metric"><span class="metric-label">Resultado total a '+fmt(report.horizonDays)+' días</span><b>'+flower(report.horizonResult)+'</b></div>'+
    '<div class="metric"><span class="metric-label">Venta bruta ajustada / día</span><b>'+flower(report.boostedGrossPerDay)+'</b></div></div>'+
    note("Aplicados: "+(report.applied.length?report.applied.map(esc).join(", "):"ninguno")+". Costes ajustados: "+flower(report.boostedCostPerDay)+". Unidades/efectos adicionales: "+flower(report.extraOutputValuePerDay+report.premiumValuePerDay),report.status==="complete"?"green":"warn")+warningList;
   addAudit("Simulador","ROI por skills y NFTs",[scope,value("simBaseGross"),value("simBaseCost"),value("simEligibleCost"),fee,value("simEvents"),value("simUnitPrice"),value("simPremiumDelta"),value("simCost"),value("simResale"),value("simDays"),skillEffects,nftEffects],["Venta ajustada = venta base × factores de producción/tiempo + valor esperado de unidades adicionales","Venta neta = venta ajustada × (1 − comisión P2P)","Coste ajustado = coste base + reducción aplicada solo al coste elegible","Beneficio/día = venta neta − coste ajustado","Recuperación = inversión neta / incremento diario positivo","Resultado a N días = beneficio diario con boosts × días − inversión neta"],"Incremento "+flower(report.incrementalProfitPerDay)+"; payback "+fmt(report.paybackDays)+" días; resultado "+flower(report.horizonResult),report.warnings);
  }
  if(action==="skills-calc"){
   const report=renderSkillPlanner();
   addAudit("Skills","Validación de build oficial",[value("skillLevel"),value("skillAscension"),report.pointsUsed,report.pointsRemaining,report.selected.map(item=>item.name+" R"+item.rank)],["Puntos disponibles = nivel total + ascensión − coste inicial y mejoras de rango","Tier 2 requiere la mitad del coste de skills Tier 1 (redondeo superior); Tier 3 requiere todo el coste Tier 1 + 1","Mejoras de rango cuestan 1/3/6 puntos según tier y requieren el siguiente tier del árbol"],"Estado "+report.status+"; usados "+report.pointsUsed+"; restantes "+fmt(report.pointsRemaining),report.errors.concat(report.warnings));
  }
  if(action==="bumpkin-calc"){
  const current=value("bumpkinXP"),target=value("bumpkinTotalTarget"),daily=value("bumpkinDaily"),remaining=current!==null&&target!==null?Math.max(0,target-current):null,days=CORE.estimateDays(current,target,daily);
  $("#bumpkinResult").innerHTML=note("XP restante: "+fmt(remaining)+" · Días estimados: "+fmt(days));
  addAudit("Nivel Bumpkin","Proyección XP",[value("bumpkinCurrent"),current,target,daily],["XP restante = objetivo − XP actual","Días = XP restante / XP diaria"],"XP restante "+fmt(remaining)+" · días "+fmt(days),days===null?["Falta XP diaria positiva."]:[]);
 }
 if(action==="chest-calc"){
  const outcomes=text("chestOutcomes").split(/\r?\n/).filter(Boolean).map(line=>{const [v,p]=line.split(",");return {value:number(v),probability:number(p)};});
  const result=CORE.expectedValue(outcomes),cost=value("chestCost"),net=result.expected!==null&&cost!==null?result.expected-cost:null;
  $("#chestResult").innerHTML=note("Probabilidad total: "+fmt(result.sumProbability)+"% · Valor esperado: "+flower(result.expected)+" · Diferencia: "+flower(net),result.status==="complete"?"green":"red");
  addAudit("Cofres",text("chestName"),outcomes.map(x=>fmt(x.value)+" FLOWER · "+fmt(x.probability)+"%"),["Valor esperado = suma(valor × probabilidad)","Beneficio esperado = valor esperado − coste de llave"],"EV "+flower(result.expected)+" · neto "+flower(net),result.status==="complete"?[]:["La suma de probabilidades no es 100% o faltan valores."]);
 }
 if(action==="coin-convert"||action==="coin-reverse"){
  const amount=action==="coin-convert"?value("coinFlower"):value("coinAmount"),rate=action==="coin-convert"?value("coinRate"):value("coinReverseRate");
  const result=amount!==null&&rate!==null?(action==="coin-convert"?amount*rate:amount*rate/1000):null;
  $("#coinResult").textContent=action==="coin-convert"?fmt(result)+" Coins":flowerText(result);
 }
 if(action==="recipe-calc"||action==="cooking-calc"||action==="crafting-calc"){
  const name=text("recipeName"),units=value("recipeOutput"),time=value("recipeTime"),xp=value("recipeXP"),
    lines=safeIngredientLines(text("recipeIngredients")),cost=calcIngredientCost(lines),
    explicit=value("recipeSalePrice"),salePrice=explicit??marketPrice(name),fee=currentFee(name);
  const gross=units!==null&&salePrice!==null?units*salePrice:null;
  const saleNet=gross!==null&&fee!==null?gross*(1-fee):null;
  const profitBuy=saleNet!==null&&cost.buyTotal!==null?saleNet-cost.buyTotal:null;
  const profitOwn=saleNet!==null&&cost.opportunityTotal!==null?saleNet-cost.opportunityTotal:null;
  const layout=state.page==="crafting"?text("recipeLayout"):"";
  $("#recipeResult").innerHTML='<div class="grid grid-auto">'+
    metric("Coste de comprar ingredientes",flower(cost.buyTotal),cost.missingBuy.length?"Faltan: "+cost.missingBuy.join(", "):"Floor P2P")+
    metric("Coste oportunidad inventario",flower(cost.opportunityTotal),cost.missingOpportunity.length?"Faltan: "+cost.missingOpportunity.join(", "):"Última venta completada")+
    metric("Venta bruta",flower(gross),"Unidades × última venta del producto")+
    metric("Venta neta",flower(saleNet),fee===null?"Falta comisión":"Comisión aplicada")+
    metric("Beneficio comprando inputs",flower(profitBuy),"Venta neta − coste al floor")+
    metric("Beneficio usando inventario",flower(profitOwn),"Venta neta − valor de oportunidad")+
    metric("XP por hora",time>0&&xp!==null?fmt(xp/(time/60)):"Pendiente","XP indicada / duración")+'</div>'+
    (state.page==="crafting"?'<p class="help">Distribución: '+esc(layout||"No indicada")+'</p>':"");
  addAudit(state.page==="cooking"?"Cocina":"Crafteo",name,
    ["Unidades de salida: "+units,"Tiempo: "+time+" minutos","XP: "+xp,...lines.map(x=>x.name+" × "+x.quantity),"Distribución: "+(layout||"No aplica")],
    ["Coste de compra = suma(cantidad × floor P2P por ingrediente)","Coste de oportunidad = suma(cantidad × última venta P2P por ingrediente)","Venta bruta = unidades de salida × última venta P2P del producto","Venta neta = venta bruta × (1 − comisión), solo si se conoce","Beneficio comprando inputs = venta neta − coste al floor","Beneficio usando inventario = venta neta − valor de oportunidad","XP/h = XP / horas"],
    "Compra inputs: "+flower(cost.buyTotal)+" · Oportunidad inventario: "+flower(cost.opportunityTotal)+" · Venta bruta: "+flower(gross)+" · Venta neta: "+flower(saleNet)+" · Beneficio compra: "+flower(profitBuy)+" · Beneficio inventario: "+flower(profitOwn),
    [...cost.missingBuy.map(x=>"Falta floor P2P de "+x),...cost.missingOpportunity.map(x=>"Falta precio P2P de referencia de "+x),...cost.missingOpportunityTax.map(x=>"Falta impuesto de venta para valorar inventario propio: "+x),...(salePrice===null?["Falta precio P2P del producto de salida."]:[]),...(fee===null?["Impuesto de venta desconocido para el producto de salida."]:[])]);
 }
 if(action==="expansion-calc"||action==="building-calc"){
  const isExpansion=action==="expansion-calc",lines=safeIngredientLines(text(isExpansion?"expansionMaterials":"buildingMaterials"));
  const inv=farmInventory(),result=lines.map(item=>{
   const required=item.quantity,owned=inventoryAmount(inv[item.name]),missing=required!==null?Math.max(0,required-owned):null,p=marketBuyPrice(item.name);
   return {name:item.name,required,owned,missing,price:p,cost:missing!==null&&p!==null?missing*p:null};
  });
  const complete=result.every(x=>x.cost!==null),total=complete?result.reduce((sum,x)=>sum+x.cost,0):null;
  const host=$("#"+(isExpansion?"expansionResult":"buildingResult"));
  host.innerHTML=table(["Material","Requerido","En inventario","Falta","P2P/unidad","Coste compra"],result.map(x=>[esc(x.name),fmt(x.required),fmt(x.owned),fmt(x.missing),flower(x.price),flower(x.cost)]))+note("Coste de compra P2P de materiales faltantes: "+flower(total),complete?"green":"");
  addAudit(isExpansion?"Expansiones":"Edificios",text(isExpansion?"expansionName":"buildingName"),result.map(x=>x.name+": req "+x.required+"; tengo "+x.owned+"; falta "+x.missing+"; P2P "+x.price),["Faltante = máximo(0, requerido − inventario)","Coste de compra = faltante × floor P2P"],"Coste total de compra "+flower(total),result.filter(x=>x.cost===null).map(x=>"Falta precio P2P o cantidad para "+x.name));
 }
 if(action==="flower-calc"){
  const product=text("flowerProduct"),price=value("flowerPrice")??marketPrice(product),fee=currentFee(product);
  const report=CORE.crop24h({growthSeconds:value("flowerTime"),unitsPerHarvest:value("flowerUnits"),seedCostPerCycle:value("flowerSeedCost"),pricePerUnit:price,feeRate:fee});
  const out=report.profit===null?"Beneficio pendiente: falta un dato confirmado.":"Beneficio 24h "+flower(report.profit);
  $("#flowerResult").innerHTML=note("Ciclos completos: "+fmt(report.cycles)+" · Producción modelada: "+fmt(report.produced)+" · "+out,report.status==="complete"?"green":"");
  addAudit("Flores",text("flowerSeed"),[text("flowerSeed"),product,value("flowerTime"),value("flowerUnits"),value("flowerSeedCost"),price,fee],["Ciclos = floor(86400 / tiempo)","Producción = ciclos × unidades reales por cosecha","Venta neta = producción × P2P × (1 − comisión)","Beneficio = venta neta − ciclos × coste de semilla"],out,[...(currentFee()===null?["Falta comisión de venta conocida."]:[])]);
 }
 if(action==="fishing-calc"){
  const bait=text("fishBait"),fish=text("fishCatch").trim(),cost=value("fishBaitCost")??marketBuyPrice(bait),chum=value("fishChumCost")||0,attempts=value("fishAttempts"),chance=value("fishChance"),price=value("fishPrice")??(fish?marketPrice(fish):null),fee=fish?currentFee(fish):null;
  const spend=cost!==null&&attempts!==null?(cost+chum)*attempts:null,expected=attempts!==null&&chance!==null?attempts*chance/100:null,gross=expected!==null&&price!==null?expected*price:null,saleNet=gross!==null&&fee!==null?gross*(1-fee):null,profit=saleNet!==null&&spend!==null?saleNet-spend:null;
  $("#fishingResult").innerHTML=note("Cebo + chum: "+flower(spend)+" · Capturas esperadas: "+fmt(expected)+" · Venta bruta: "+flower(gross)+" · Venta neta: "+flower(saleNet)+" · Diferencia: "+flower(profit),profit!==null?"green":"");
  addAudit("Pesca",bait+" → "+(fish||"pez sin identificar"),[bait,fish,cost,chum,attempts,chance,price,fee],["Coste de cebo y chum = intentos × (coste unitario de cebo + coste de chum)","Capturas esperadas = intentos × probabilidad / 100","Venta bruta = capturas esperadas × precio P2P del pez","Venta neta = venta bruta × (1 − comisión individual del pez)","Beneficio esperado = venta neta − coste de cebos/chum"],flower(profit),[...(spend===null?["Faltan datos de coste de cebo o intentos."]:[]),...(expected===null?["Faltan intentos o probabilidad de captura."]:[]),...(price===null?["Falta precio P2P del pez."]:[]),...(!fish?["Identifica el pez para aplicar su comisión correcta."]:[]),...(fee===null?["Falta la comisión aplicable al pez."]:[])]);
 }
 if(action==="pet-calc"){
  const days=value("petDays"),cost=value("petFoodCost"),xp=value("petXP"),energy=value("petEnergy");
  const out="Comida "+flower(days!==null&&cost!==null?days*cost:null)+" · XP "+fmt(days!==null&&xp!==null?days*xp:null)+" · Energía "+fmt(days!==null&&energy!==null?days*energy:null);
  $("#petResult").innerHTML=note(out);addAudit("Mascotas",text("petName"),[text("petLevel"),days,cost,xp,energy],["Totales = ritmo diario × días"],out);
 }
 if(action==="pete-calc"){
  const reward=value("peteReward"),cost=value("peteCost"),net=reward!==null&&cost!==null?reward-cost:null;
  $("#peteResult").innerHTML=note("Recompensa FLOWER menos coste P2P: "+flower(net));
  addAudit("Pumpkin Pete",text("peteQuestion"),[text("peteAnswer"),reward,cost],["Resultado = recompensa FLOWER − coste P2P"],flower(net));
 }
 if(action==="shop-calc"){
  const stock=value("shopStock"),restock=value("shopRestock"),demand=value("shopDemand"),days=value("shopDays");
  const projected=stock!==null&&restock!==null&&demand!==null&&days!==null?Math.max(0,stock+(restock-demand)*days):null;
  $("#shopResult").innerHTML=note("Stock proyectado: "+fmt(projected));
  addAudit("Tiendas",text("shopName"),[stock,restock,demand,days],["Stock final = máximo(0, stock + (reposición − demanda) × días)"],fmt(projected));
 }
 if(action==="recipe-save"){
  const saved=parseStored("sfl_recipe_book",[]),entry={page:state.page,name:text("recipeName"),units:value("recipeOutput"),minutes:value("recipeTime"),xp:value("recipeXP"),salePrice:value("recipeSalePrice"),ingredients:text("recipeIngredients"),layout:text("recipeLayout"),savedAt:Date.now()};
  if(!entry.name||!entry.ingredients.trim()){showToast("Añade nombre e ingredientes antes de guardar.");return;}
  saved.unshift(entry);store("sfl_recipe_book",saved.slice(0,150));renderRecipeSaved();showToast("Receta guardada.");
 }
 if(action==="calc-buy-sell"){
  const feeInput=value("calcFee"),itemName=text("calcItem"),automaticFee=currentFee(itemName),feePercent=feeInput===null?(automaticFee===null?null:automaticFee*100):feeInput;
  const result=CORE.buySell({investment:value("calcInvestment"),buyPrice:value("calcBuy"),sellPrice:value("calcSell"),feePercent});
  $("#calcResult").innerHTML=note(result.status==="complete"?"Unidades: "+fmt(result.units)+" · Precio mínimo: "+flower(result.breakEvenPrice)+" · Venta neta: "+flower(result.saleNet)+" · Beneficio: "+flower(result.profit)+" · ROI: "+fmt(result.roi)+"%":esc(result.reason),"red");
  addAudit("Calculadoras","Compra y reventa",[value("calcInvestment"),value("calcBuy"),value("calcSell"),feePercent],["Unidades = inversión / precio de compra","Precio de equilibrio = compra / (1 − comisión)","Venta neta = unidades × venta × (1 − comisión)","Beneficio = venta neta − inversión"],result.status==="complete"?"Beneficio "+flower(result.profit)+"; ROI "+fmt(result.roi)+"%":result.reason,result.status==="complete"?[]:["Se requiere comisión de venta conocida."]);
 }
 if(action==="calc-recipe"){
  const name=text("calcRecipeName"),units=value("calcRecipeUnits"),cost=value("calcRecipeCost"),price=value("calcRecipePrice")??marketPrice(name),fee=currentFee(name);
  const result=CORE.recipeProfit({units,price,cost,feeRate:fee});
  $("#recipeCalcResult").innerHTML=note("Venta bruta: "+flower(result.gross)+" · Venta neta: "+flower(result.saleNet)+" · Coste: "+flower(cost)+" · Beneficio: "+flower(result.profit));
  addAudit("Calculadoras","Coste receta "+name,[units,price,cost,fee],["Venta bruta = unidades × última venta P2P","Venta neta = venta bruta × (1 − comisión)","Beneficio = venta neta − coste"],flower(result.profit),[...(fee===null?["Falta comisión conocida."]:[]),...(price===null?["Falta última venta P2P."]:[])]);
 }
 if(action==="save-fee"){
  const fee=value("manualFee");
  if(fee===null){state.feeRate=null;removeLocal("sfl_manual_fee");showToast("Se usará la comisión automática si el perfil aporta isla y VIP.");}
  else if(fee<0||fee>=100){showToast("La comisión debe ser 0 o mayor y menor que 100%.");return;}
  else{state.feeRate=fee/100;writeLocal("sfl_manual_fee",String(fee));showToast("Comisión manual guardada.");}
 }
 if(action==="simulator-calc")return;
 if(action==="save-guide")return;
 if(action==="audit-nodes")renderAuditNodeReport();
 if(action==="inventory-snapshot"){
  const inv=farmInventory(),values=Object.fromEntries(Object.entries(inv).map(([name,raw])=>[name,inventoryAmount(raw)]));
  if(!Object.keys(values).length){showToast("No hay inventario cargado.");return;}
  state.snapshots.unshift({at:Date.now(),values});state.snapshots=state.snapshots.slice(0,10);saveLocal();
  showToast("Captura de inventario guardada.");renderInventoryCompare();
 }
 if(action==="inventory-compare")renderInventoryCompare();
 if(action==="audit-clear"){if(confirm("¿Borrar todo el historial de auditoría?")){state.audit=[];saveLocal();renderAudit();}}
 if(action==="save-market-widget"){
  const first=text("priceWidgetItem1").trim(),second=text("priceWidgetItem2").trim(),period=text("priceWidgetPeriod");
  if(!first&&!second){showToast("Selecciona al menos un objeto para el widget.");return;}
  state.priceWidgetItems=[first||second,second||first];
  state.priceWidgetPeriod=["1h","6h","24h","7d"].includes(period)?period:"24h";
  saveLocal();renderPriceWidget();showToast("Configuración de precios guardada en este navegador.");
 }
 if(action==="market-profit-calc"){
  const investment=value("appTradeInvestment"),buy=value("appTradeBuy"),sell=value("appTradeSell");
  const result=CORE.buySell({investment,buyPrice:buy,sellPrice:sell,feePercent:12.5});
  const host=display("appTradeResult");
  if(!host)return;
  if(result.status!=="complete"){
   host.innerHTML=note("Introduce una inversión y un precio de compra válidos.","warn");
   return;
  }
  host.innerHTML='<div class="grid grid-auto">'+
   metric("Cantidad comprable",fmt(result.units)+" unidades")+
   metric("Precio mínimo para no perder",flower(result.breakEvenPrice),"Comisión de venta: 12,5%")+
   metric("Venta neta",flower(result.saleNet))+
   metric("Resultado",result.profit===null?"Pendiente":flower(result.profit),result.profit===null?"Introduce precio de venta":(result.profit>=0?"Beneficio":"Pérdida"))+
   metric("Rentabilidad",result.roi===null?"Pendiente":fmt(result.roi)+"%")+'</div>';
  addAudit("Mercado","Calculadora de rentabilidad Android",[investment,buy,sell,12.5],
   ["Cantidad = inversión / precio de compra = "+fmt(result.units),
    "Precio mínimo = precio de compra / (1 − 0,125) = "+fmt(result.breakEvenPrice),
    "Venta neta = cantidad × precio de venta × 0,875 = "+fmt(result.saleNet),
    "Resultado = venta neta − inversión = "+fmt(result.profit),
    "ROI = resultado / inversión × 100 = "+fmt(result.roi)+"%"],
   result.profit===null?"Cantidad "+fmt(result.units)+"; precio mínimo "+fmt(result.breakEvenPrice):"Resultado "+flower(result.profit)+"; ROI "+fmt(result.roi)+"%",
   result.profit===null?["Falta un precio de venta para calcular beneficio y rentabilidad."]:[]);
 }
 if(action==="market-notifications"){requestMarketNotifications();return;}
 if(action==="alarm-add"){
  const item=text("alarmItem").trim(),market=text("alarmMarket")||state.marketSource,buy=value("alarmBuy"),sell=value("alarmSell");
  if(!item||(!(buy>0)&&!(sell>0))){showToast("Indica un objeto y al menos un límite.");return;}
  if(buy>0)state.alarms.push({id:crypto.randomUUID(),item,market,kind:"buy",target:buy,enabled:true,armed:true});
  if(sell>0)state.alarms.push({id:crypto.randomUUID(),item,market,kind:"sell",target:sell,enabled:true,armed:true});
  saveLocal();renderAlarms();checkMarketAlarms(market);showToast("Alarma(s) guardada(s).");
 }
 if(action==="reference-add"){
  const name=text("refName").trim(),value=text("refValue").trim();if(!name)return;
  (state.references[state.page]??=[]).push({name,value});saveLocal();renderReferenceIfCurrent();
 }
 if(action==="reference-export"){
  const blob=new Blob([JSON.stringify(state.references[state.page]||[],null,2)],{type:"application/json"}),url=URL.createObjectURL(blob),a=document.createElement("a");
  a.href=url;a.download="alarmaSFL-"+state.page+".json";a.click();URL.revokeObjectURL(url);
 }
 if(action==="reference-import")$("#referenceFile").click();
 if(action==="boost-save"){
  const list=parseStored("sfl_boost_notes",[]);list.push({name:text("boostName"),effect:text("boostEffect")});store("sfl_boost_notes",list);renderBoostNotes();
 }
 if(action==="alarm-recheck"){renderAlarms();}
}
function renderRecipeSaved(){
 const host=$("#recipeSaved");if(!host)return;
 const rows=parseStored("sfl_recipe_book",[]).filter(item=>item.page===state.page);
 host.innerHTML=rows.map(item=>'<div class="list-row"><div><b>'+esc(item.name)+'</b><div class="muted small">'+esc(item.ingredients)+'</div></div><span>'+fmt(item.units)+' unidades</span></div>').join("")||'<p class="help">No hay recetas guardadas para esta sección.</p>';
}
function renderBoostNotes(){const host=$("#boostSaved");if(!host)return;const rows=parseStored("sfl_boost_notes",[]);host.innerHTML=rows.map(x=>'<div class="list-row">'+esc(x.name)+' · '+esc(x.effect)+'</div>').join("")||'<p class="help">No hay mejoras registradas.</p>';}


function auditCrop(name){
 const crop=CROPS.find(item=>item[0]===name);if(!crop)return;
 const report=cropProductionReport(name,crop[1],crop[2]),e=report.economics;
 addAudit("Producción · cultivos",name,
  ["Crecimiento con skills: "+report.seconds+" s","Ciclos completos: "+e.cycles,
   "Rendimiento estimado: "+report.output+" por cosecha","Floor P2P: "+report.price,
   "Comisión: "+report.fee,"Semilla oficial: "+report.seedCost+" FLOWER"],
  ["Crecimiento = tiempo base × modificadores de skills detectados",
   "Ciclos = floor(86.400 / crecimiento ajustado)",
   "Unidades = ciclos × rendimiento por cosecha",
   "Venta neta = unidades × floor P2P × (1 − comisión)",
   "Coste de semillas = ciclos × precio oficial de semilla",
   "Margen = venta neta − semillas"],
  "Unidades/24h: "+fmt(e.produced)+" · Venta neta: "+flower(e.saleNet)+" · Semillas: "+flower(e.seedTotal)+" · Margen: "+flower(e.profit),
  report.eventOnly?["Saltwort/Crystal Leaf solo se pueden cultivar durante Chapter Crop Week; el margen no se cuenta como producción operativa permanente.","No incluye fertilizantes, clima, boosts por posición/AOE ni drops probabilísticos."]:
   e.status==="complete"?["Proyección por 1 parcela; no incluye fertilizantes, clima, boosts de colocación/posición ni drops probabilísticos."]:
   ["Falta precio P2P, comisión o dato esencial; no se rellena como cero."]);
 showToast("Auditoría de cultivo guardada.");
}
function auditFruit(name){
 const item=FRUIT_REFERENCE.find(x=>x.name===name);if(!item)return;
 const r=fruitProductionReport(item),e=r.economics;
 addAudit("Producción · frutas",name,
  ["Tiempo entre cosechas: "+r.seconds+" s","Cosechas por árbol: "+item.min+"–"+item.max+" (esperado "+item.harvests+")",
   "Rendimiento por cosecha: "+r.output,"P2P: "+r.price,"Comisión: "+r.fee,"Semilla: "+item.seedCost+" FLOWER"],
  ["Duración esperada = tiempo ajustado × cosechas esperadas",
   "Frutos esperados = cosechas × rendimiento por cosecha",
   "Venta neta = frutos × P2P × (1 − comisión)",
   "Margen previo a tala = venta neta − semilla"],
  "Frutos esperados: "+fmt(e.production)+" · Venta neta: "+flower(e.saleNet)+" · Margen antes de tala: "+flower(e.marginBeforeTreeRemoval),
  ["Ciclo normal aleatorio 3–5 (máximo exclusivo del código original); Full Moon fijo en 4.","No incluye coste Axe, producción de Wood al talar, fertilizantes, clima ni drops probabilísticos."]);
 showToast("Auditoría de árbol frutal guardada.");
}
function auditGreenhouse(name){
 const item=GREENHOUSE.find(x=>x.name===name);if(!item)return;
 const r=greenhouseProductionReport(item),e=r.economics;
 addAudit("Producción · invernadero",name,
  ["Tiempo ajustado: "+r.seconds+" s","Rendimiento: "+r.output,"Semillas: "+r.seedCount+" × "+item.seedCost+" FLOWER",
   "Oil: "+r.oil+" por ciclo","Floor Oil: "+r.oilPrice,"Floor producto: "+r.price,"Comisión: "+r.fee],
  ["Ciclos/24h = floor(86.400 / tiempo ajustado)",
   "Coste semilla = cantidad de semillas × precio oficial",
   "Coste Oil = Oil/ciclo × floor P2P de Oil",
   "Unidades = ciclos × rendimiento",
   "Margen = venta neta − semillas − Oil"],
  "Unidades/24h: "+fmt(e.produced)+" · Semillas/24h: "+flower(e.cycles*r.seedCost)+" · Oil/ciclo: "+fmt(r.oil)+" · Margen: "+flower(e.profit),
  e.status==="complete"?["Proyección por 1 maceta, sin fertilizante, clima, ventanas temporales ni resultados aleatorios."]:
   ["Sin precio/fee/dato crítico, el margen permanece pendiente.","Máximo oficial: 4 macetas."]);
 showToast("Auditoría de invernadero guardada.");
}
function auditProduction(kind,name){
 if(kind==="fruit")return auditFruit(name);
 if(kind==="greenhouse")return auditGreenhouse(name);
 return auditCrop(name);
}
function auditAnimal(name){
 const animal=ANIMALS.find(item=>item.name===name);if(!animal)return;
 let xp=0,cost=0;const inputs=[],steps=[];
 animal.xp.forEach((required,index)=>{
  xp+=required;const stage=animal.stages.find(s=>index+1>=s.from&&index+1<=s.to),levelCost=stage.cost/(stage.to-stage.from+1);cost+=levelCost;
  inputs.push("Nivel "+(index+1)+": "+required+" XP; comida "+stage.food+"; coste aprox. "+flower(levelCost));
  steps.push("Nivel "+(index+1)+" · XP acumulada "+xp+" · coste acumulado "+flower(cost)+" · producción: "+Object.entries(animal.produce).map(([n,v])=>v[index]+" "+n).join(" + "));
 });
 const referenceTotal=animal.feed,stageTotal=animal.stages.reduce((sum,stage)=>sum+stage.cost,0);
 const warnings=["Los costes de alimento se distribuyeron uniformemente dentro del tramo de origen; no son costes originales confirmados por nivel.","El cálculo no incluye los costes Coins de construcción y compra del animal.","La comida más rentable requiere recetas/cantidades y precios P2P comparables para todos los alimentos, incluidos los escarabajos."];
 if(Math.abs(referenceTotal-stageTotal)>0.0015)warnings.push("Inconsistencia de referencia: coste total guardado "+fmt(referenceTotal)+" FLOWER, pero la suma de etapas es "+fmt(stageTotal)+" FLOWER. No se valida el balance económico.");
 addAudit("Animales",name+" · niveles 1–15",inputs,steps,"XP total "+xp+" · coste de etapas "+flower(stageTotal)+" · total de referencia "+flower(referenceTotal),warnings);
 showToast("Auditoría animal guardada.");
}
async function toggleWatch(key){
 const item=getMarketItem(key);if(!item)return;
 if(state.watch.has(key))state.watch.delete(key);else state.watch.add(key);
 store("sfl_watch",[...state.watch]);
 try{
  const items=[...state.watch].map(itemKey=>{
   const marketItem=getMarketItem(itemKey);if(!marketItem)return null;
   const collection=String(marketItem.collection||"").toLowerCase(),id=String(marketItem.itemId||itemKey.split("-").pop());
   if(!["collectibles","wearables","buds","pets"].includes(collection)||!/^\d{1,12}$/.test(id))return null;
   return {key:collection+"-"+id,collection,id};
  }).filter(Boolean);
  await api("/v1/watchlist",{method:"PUT",headers:{"Content-Type":"application/json"},body:JSON.stringify({client_id:state.clientId,items})});
 }catch(error){console.warn("No se pudo sincronizar watchlist:",error);showToast("Seguimiento local guardado; el servidor no pudo actualizar la lista prioritaria.");}
 if(state.page==="market")renderMarketFiltered();else render();
}






function renderBootError(error){
 const message=String(error?.message||error||"Error inesperado");
 console.error("AlarmaSFL no pudo iniciar:",error);
 const nav=$("#navigation");if(nav)nav.innerHTML="";
 const title=$("#pageTitle");if(title)title.textContent="No se pudo iniciar AlarmaSFL";
 const intro=$("#pageIntro");if(intro)intro.textContent="La aplicación encontró un error al arrancar. El detalle se muestra abajo para poder corregirlo.";
 const root=$("#pageRoot");
 if(root)root.innerHTML='<section class="card"><h2>Error de inicio</h2><p>La interfaz no pudo cargarse correctamente.</p><pre class="error-detail"></pre><button class="btn btn-primary" type="button" onclick="location.reload()">Volver a intentar</button></section>';
 const detail=$(".error-detail");if(detail)detail.textContent=message;
 const status=$("#statusText");if(status)status.textContent="Error de inicio";
 const dot=$("#statusDot");if(dot)dot.className="status-dot warn";
}

function openPage(id){
 if(!PAGE_META[id])return;
 state.page=id;render();
 const active=$$("#navigation [data-page]").find(button=>button.dataset.page===id);
 const group=active?.closest(".nav-group");if(group)group.open=true;
 if(active&&typeof active.scrollIntoView==="function")active.scrollIntoView({block:"nearest"});
}
function installGlobalEvents(){
 if(document.documentElement.dataset.alarmSflEvents==="bound")return;
 document.documentElement.dataset.alarmSflEvents="bound";
 document.addEventListener("click",event=>{
  const origin=event.target instanceof Element?event.target:event.target?.parentElement;
  if(!origin)return;
  const pageButton=origin.closest("[data-page]");
  if(pageButton){event.preventDefault();openPage(pageButton.dataset.page);return;}
  const actionButton=origin.closest("[data-action]");
  if(actionButton){
   event.preventDefault();
   try{
    const result=pageActions(actionButton.dataset.action);
    if(result&&typeof result.catch==="function")result.catch(error=>{console.error(error);showToast("La acción no pudo completarse: "+error.message);});
   }catch(error){console.error(error);showToast("La acción no pudo completarse: "+error.message);}
   return;
  }
  const cell=origin.closest("[data-cell]");
  if(cell){
   const index=Number(cell.dataset.cell),tool=$("#digTool")?.value||"unknown";
   if(Number.isInteger(index)&&index>=0){
    const rows=Number(state.digRows)||10,cols=Number(state.digCols)||10;
    if(index>=rows*cols)return;
    if(!Array.isArray(state.digBoard)||state.digBoard.length!==rows*cols)state.digBoard=Array(rows*cols).fill("unknown");
    const mark=["crab","sand","treasure","dug","unknown"].includes(tool)?tool:"unknown";
    state.digBoard[index]=mark;store("sfl_dig_board",state.digBoard);
    const symbols={unknown:"?",crab:"🦀",sand:"▧",treasure:"💎",dug:"·"};
    cell.dataset.state=mark;const symbol=cell.querySelector(".dig-cell-symbol");if(symbol)symbol.textContent=symbols[mark];else cell.textContent=symbols[mark];
    const letters="ABCDEFGHIJ",coord=(letters[index%cols]||String(index%cols+1))+(Math.floor(index/cols)+1);
    cell.setAttribute("aria-label",coord+": "+mark);renderDiggingHints();
   }
   return;
  }
  const animalAudit=origin.closest("[data-audit-animal]");
  if(animalAudit){auditAnimal(animalAudit.dataset.auditAnimal);return;}
  const productionAudit=origin.closest("[data-production-audit]");
  if(productionAudit){const [kind,name]=productionAudit.dataset.productionAudit.split(":");auditProduction(kind,name);return;}
  const cropAudit=origin.closest("[data-crop-audit]");
  if(cropAudit){auditCrop(cropAudit.dataset.cropAudit);return;}
  const watchButton=origin.closest("[data-watch]");
  if(watchButton){toggleWatch(watchButton.dataset.watch);return;}
  const historyButton=origin.closest("[data-history]");
  if(historyButton){showHistory(historyButton.dataset.history);return;}
  const sequenceHistoryButton=origin.closest("[data-sequence-history]");
  if(sequenceHistoryButton){showSequenceHistory(sequenceHistoryButton.dataset.sequenceHistory);return;}
  const alarmDelete=origin.closest("[data-alarm-delete]");
  if(alarmDelete){
   const index=Number(alarmDelete.dataset.alarmDelete);
   if(Number.isInteger(index)&&index>=0&&index<state.alarms.length){state.alarms.splice(index,1);saveLocal();renderAlarms();showToast("Alarma eliminada.");}
   return;
  }
  const refDelete=origin.closest("[data-ref-delete]");
  if(refDelete){
   const rows=state.references[state.page]||[],index=Number(refDelete.dataset.refDelete);
   if(Number.isInteger(index)&&index>=0&&index<rows.length){rows.splice(index,1);state.references[state.page]=rows;saveLocal();renderReferenceIfCurrent();showToast("Registro eliminado.");}
  }
 });
 document.addEventListener("change",async event=>{
  const target=event.target;
  if(target instanceof HTMLInputElement&&target.matches("[data-sim-nft]")){
   const list=parseStored("sfl_sim_active_nfts",[]),name=target.dataset.simNft;
   store("sfl_sim_active_nfts",target.checked?[...new Set([...list,name])]:list.filter(x=>x!==name));return;
  }
  if(target instanceof HTMLInputElement&&target.matches("[data-sim-skill]")){
   const list=parseStored("sfl_sim_active_skills",[]),name=target.dataset.simSkill;
   store("sfl_sim_active_skills",target.checked?[...new Set([...list,name])]:list.filter(x=>x!==name));return;
  }
  if(target instanceof HTMLInputElement&&target.matches("[data-alarm-toggle]")){
   const index=Number(target.dataset.alarmToggle),alarm=state.alarms[index];
   if(Number.isInteger(index)&&alarm){
    alarm.enabled=target.checked;
    if(target.checked)alarm.armed=true;
    saveLocal();renderAlarms();
    if(target.checked)checkMarketAlarms(alarm.market||"p2p");
    showToast(target.checked?"Alarma activada.":"Alarma pausada.");
   }
   return;
  }
  if(target instanceof Element&&target.matches("[data-guide-task]")){
   const defaults=[
    {name:"Revisar los pedidos y entregas de hoy",done:false},
    {name:"Recoger las cosechas que estén listas",done:false},
    {name:"Comprobar animales y alimentación",done:false},
    {name:"Revisar nodos y herramientas disponibles",done:false},
    {name:"Revisar capítulo, facción y subastas",done:false}
   ];
   const tasks=parseStored("sfl_guide_tasks",defaults),index=Number(target.dataset.guideTask);
   if(Number.isInteger(index)&&tasks[index]){tasks[index].done=target.checked;store("sfl_guide_tasks",tasks);}
  }
  if(target instanceof HTMLInputElement&&target.id==="referenceFile"&&target.files?.[0]){
   const file=target.files[0];
   try{
    const parsed=JSON.parse(await file.text());
    if(!Array.isArray(parsed))throw new Error("El archivo debe contener una lista JSON.");
    state.references[state.page]=parsed.filter(item=>item&&typeof item==="object").slice(0,1000).map(item=>({name:String(item.name??""),value:String(item.value??"")}));
    saveLocal();renderReferenceIfCurrent();showToast("Referencias importadas correctamente.");
   }catch(error){showToast("No se pudo importar el archivo: "+error.message);}
   finally{target.value="";}
  }
 });
}

async function init(){
 try{
  if(!CORE)throw new Error("No se ha cargado web/core.js; revisa que el archivo exista y se cargue antes de app.js.");
  installGlobalEvents();
  if("serviceWorker" in navigator && location.protocol==="https:")navigator.serviceWorker.register("./sw.js?v=20270101-production-6").catch(error=>console.warn("No se pudo activar el modo sin conexión:",error));
  navRender();
  const search=$("#navSearch");
  if(search)search.addEventListener("input",navFilter);
  const refresh=$("#refreshButton");
  if(refresh)refresh.addEventListener("click",()=>{refreshSelectedMarket();if(state.farmId)connectFarm(state.farmId);});
  window.addEventListener("online",()=>{state.isOnline=true;refreshSelectedMarket();});
  window.addEventListener("offline",()=>{state.isOnline=false;setStatus("Sin conexión","warn");});
  if(!Array.isArray(state.priceWidgetItems)||!state.priceWidgetItems.length)state.priceWidgetItems=["Pepper","Blueberry"];
  if(!["1h","6h","24h","7d"].includes(state.priceWidgetPeriod))state.priceWidgetPeriod="24h";
  render();
  setStatus("Cargando catálogo y mercado…","warn");
  await loadCatalog();
  await loadMarket();
  if(state.marketSource==="sequence")await loadSequencePrices();
  ensurePriceWidgetDefaults();
  startMarketAutoRefresh();
  if(state.farmId&&state.farm)await connectFarm(state.farmId);
  if(state.page==="alerts")renderAlarms();
 }catch(error){
  renderBootError(error);
 }
}
init();
