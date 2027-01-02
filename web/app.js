/* AlarmaSFL web application.
 * Responsibilities: navigation, read-only API adapters, rendering and actions.
 * Pure financial/game calculations live in core.js and are covered by unit tests.
 */
"use strict";

const API = "https://alarmasfl.finalshadovv.workers.dev";
const CORE = window.AlarmSFLCore;
if (!CORE) throw new Error("No se ha cargado el motor de cálculos.");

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
  ["finance","Finanzas","Compras, ventas, cartera y evolución P2P","↗"],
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
 {name:"Wood",seconds:7200,yield:1.2,nodes:19,tool:"Axe",coins:20,recipe:[],stock:200,restock:50},
 {name:"Stone",seconds:14400,yield:2.2,nodes:17,tool:"Pickaxe",coins:20,recipe:[["Wood",3]],stock:60,restock:15},
 {name:"Iron",seconds:28800,yield:.5,nodes:10,tool:"Stone Pickaxe",coins:20,recipe:[["Wood",3],["Stone",5]],stock:20,restock:5},
 {name:"Gold",seconds:86400,yield:1,nodes:6,tool:"Iron Pickaxe",coins:80,recipe:[["Wood",3],["Iron",5]],stock:5,restock:1},
 {name:"Crimstone",seconds:86400,yield:1,nodes:2,tool:"Gold Pickaxe",coins:100,recipe:[["Wood",3],["Gold",3]],stock:5,restock:0},
 {name:"Sunstone",seconds:259200,yield:null,nodes:null,tool:"Gold Pickaxe",coins:100,recipe:[["Wood",3],["Gold",3]],stock:5,restock:0},
 {name:"Oil",seconds:72000,yield:null,nodes:null,tool:"Oil Drill",coins:100,recipe:[["Wood",20],["Iron",9],["Leather",10]],stock:5,restock:0}
];
const CROPS = [
 ["Potato","B",300],["Pumpkin","B",1800],["Rhubarb","B",600],["Sunflower","B",60],["Zucchini","B",1800],
 ["Beetroot","M",14400],["Broccoli","M",7200],["Cabbage","M",7200],["Carrot","M",3600],["Cauliflower","M",28800],
 ["Pepper","M",14400],["Soybean","M",10800],["Yam","M",3600],["Parsnip","M",43200],["Saltwort","M",43200],
 ["Artichoke","A",129600],["Barley","A",172800],["Corn","A",72000],["Crystal Leaf","A",86400],
 ["Eggplant","A",57600],["Kale","A",129600],["Onion","A",72000],["Radish","A",86400],["Turnip","A",86400],["Wheat","A",86400]
];
const FRUITS=["Tomato","Lemon","Blueberry","Orange","Apple","Banana","Celestine","Lunara","Duskberry"];
const GREENHOUSE=[{name:"Grape",seconds:null},{name:"Rice",seconds:115200},{name:"Olive",seconds:158400}];
const ANIMALS = [
 {name:"Gallina",key:"henHouse",building:"Hen House",unlock:6,coins:50,ration:1,feed:1.237,loopXP:320,stages:[{from:1,to:3,cost:.059,food:"Kernel Blend",xpFood:60},{from:4,to:6,cost:.109,food:"Hay",xpFood:60},{from:7,to:10,cost:.262,food:"NutriBarley",xpFood:60},{from:11,to:15,cost:.807,food:"Mixed Grain",xpFood:80}],xp:[60,60,120,120,120,180,180,180,180,240,240,240,240,240,320],produce:{Egg:[1,1,1,2,2,2,2,3,3,3,3,3,4,4,5],Feather:[0,0,1,1,1,1,1,1,2,2,2,2,2,2,3]}},
 {name:"Vaca",key:"barn",building:"Barn",unlock:14,coins:100,ration:5,feed:18.553,loopXP:960,stages:[{from:1,to:3,cost:.885,food:"Kernel Blend",xpFood:60},{from:4,to:6,cost:1.628,food:"Hay",xpFood:60},{from:7,to:10,cost:3.937,food:"NutriBarley",xpFood:60},{from:11,to:15,cost:12.104,food:"Mixed Grain",xpFood:80}],xp:[180,180,360,360,360,540,540,540,540,720,720,720,720,720,960],produce:{Milk:[1,1,1,2,2,2,2,3,3,3,3,3,3,3,4],Leather:[1,1,1,1,1,2,2,2,2,3,3,3,3,3,4]}},
 {name:"Oveja",key:"barn",building:"Barn",unlock:18,coins:120,ration:3,feed:7.421,loopXP:640,stages:[{from:1,to:3,cost:.354,food:"Kernel Blend",xpFood:60},{from:4,to:6,cost:.651,food:"Hay",xpFood:60},{from:7,to:10,cost:1.575,food:"NutriBarley",xpFood:60},{from:11,to:15,cost:4.841,food:"Mixed Grain",xpFood:80}],xp:[120,120,240,240,240,360,360,360,360,480,480,480,480,480,640],produce:{Wool:[1,1,1,2,2,2,2,3,3,3,3,3,3,3,4],"Merino Wool":[1,1,1,1,1,2,2,2,2,3,3,3,3,3,4]}},
 {name:"Cerdo",key:"pigpen",building:"Pigpen",unlock:30,coins:100,ration:1,feed:.779,loopXP:960,stages:[{from:1,to:3,cost:.279,food:"Basic Slop",xpFood:60},{from:4,to:6,cost:.760,food:"Hearty Slop",xpFood:60},{from:7,to:10,cost:.289,food:"Rich Slop",xpFood:60},{from:11,to:15,cost:.206,food:"Gourmet Slop",xpFood:80}],xp:[180,180,360,360,360,540,540,540,540,720,720,720,720,720,960],produce:{Truffle:[1,1,1,2,2,2,2,3,3,3,3,3,3,3,4]}}
];
const BEETLES=[{name:"Green Beetle",xp:100},{name:"Blue Beetle",xp:200},{name:"Pink Beetle",xp:400},{name:"Amber Beetle",xp:800}];

const STANDARD_FEED_DATA=[
 {name:"Kernel Blend",xp:[60,10,10],cost:[.015,.074,.044]},
 {name:"Hay",xp:[10,60,20],cost:[.016,.078,.047]},
 {name:"NutriBarley",xp:[20,20,60],cost:[.020,.101,.061]},
 {name:"Mixed Grain",xp:[30,30,30],cost:[.050,.252,.151]},
 {name:"Omnifeed",xp:[60,60,60],cost:[.118,.589,.354]}
];

const PIG_FEED_DATA=[
 {name:"Basic Slop",xp:[60,10,10,10],cost:0.023},
 {name:"Hearty Slop",xp:[10,60,20,20],cost:0.036},
 {name:"Rich Slop",xp:[20,20,60,30],cost:0.0074},
 {name:"Gourmet Slop",xp:[30,30,30,80],cost:0.0043}
];
const FEEDS=["Kernel Blend","Hay","NutriBarley","Mixed Grain","Omnifeed",...PIG_FEED_DATA.map(x=>x.name),...BEETLES.map(x=>x.name)];
let CRAFTING_DATA=null;
let BUILDINGS_DATA=null;
let PRODUCTION_DATA=null;
let AGING_SHED_DATA=null;
let EXPANSIONS_DATA=null;
let MAP_ITEMS=[];
let MAP_SELECTED=null;
let FLOWER_RULES_DATA=null;
let CHAPTER_CALENDAR_DATA=null;
let FACTION_ECONOMY_DATA=null;
let SHOP_CATALOG_DATA=null;
let CHEST_REWARDS_DATA=null;
let COLLECTIBLE_LIFECYCLE_DATA=null;

let AUCTION_DATA_CACHE=null;
let AUCTION_DATA_UPDATED_AT=null;
let AUCTION_DATA_PAYLOAD=null;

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
 financeTransactions:parseStored("sfl_finance_transactions",[]),
 financeSnapshots:parseStored("sfl_finance_snapshots",[]),
 profileTrades:parseStored("sfl_finance_profile_trades",[]),
 profileSnapshots:parseStored("sfl_finance_profile_snapshots",[]),
 marketplaceProfile:parseStored("sfl_marketplace_profile",null),
 marketplaceProfileUpdatedAt:number(readLocal("sfl_marketplace_profile_updated",0))||0,
 marketplaceProfileLoading:false,
 skillCatalog:null,
 petData:null,
 bumpkinData:null,
 bumpkinTotalXP:number(readLocal("sfl_bumpkin_total_xp",0))||0,
 bumpkinAscension:number(readLocal("sfl_bumpkin_ascension",0))||0,
 bumpkinTargetAscension:number(readLocal("sfl_bumpkin_target_ascension",0))||0,
 bumpkinTargetLevel:number(readLocal("sfl_bumpkin_target_level",80))||80,
 bumpkinDailyXP:number(readLocal("sfl_bumpkin_daily_xp",0))||0,
 petType:readLocal("sfl_pet_type","Dog"),
 petClass:readLocal("sfl_pet_class","common"),
 petCurrentXP:number(readLocal("sfl_pet_current_xp",0))||0,
 petTargetLevel:number(readLocal("sfl_pet_target_level",30))||30,
 petBoosts:parseStored("sfl_pet_boosts",{}),
 petFoods:parseStored("sfl_pet_foods",{}),
 petCostLimit:readLocal("sfl_pet_cost_limit",""),
 skillRanks:parseStored("sfl_skill_ranks",{}),
 skillSlots:parseStored("sfl_skill_slots",Array(5).fill(null)),
 skillView:readLocal("sfl_skill_view","plan"),
 skillCompareLeft:readLocal("sfl_skill_compare_left","current"),
 skillCompareRight:readLocal("sfl_skill_compare_right","slot:0"),
 skillTotalPoints:number(readLocal("sfl_skill_total_points",0))||0,
 skillShards:number(readLocal("sfl_skill_shards",0))||0,
 skillIsland:readLocal("sfl_skill_island","all"),
 skillTree:readLocal("sfl_skill_tree","all"),
 skillSearch:readLocal("sfl_skill_search",""),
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
function note(text,type=""){return '<div class="note '+(type==="green"?"note-green":type==="red"?"note-red":"")+'" '+(type==="red"?'role="alert"':'role="status" aria-live="polite"')+'>'+text+'</div>';}
function emptyState(title,description,cta=""){return '<div class="empty-state" role="status" aria-live="polite"><strong>'+title+'</strong><span>'+description+'</span>'+(cta?'<div style="margin-top:14px">'+cta+'</div>':'')+'</div>';}
function table(headers,rows,empty="No hay datos disponibles todavía."){return '<div class="table-wrap"><table><thead><tr>'+headers.map((h,index)=>'<th scope="col"><button type="button" class="table-sort" data-table-sort="'+index+'" aria-label="Ordenar por '+esc(String(h).replace(/<[^>]*>/g,""))+'">'+h+' <span class="table-sort-indicator" aria-hidden="true">↕</span></button></th>').join("")+'</tr></thead><tbody>'+(rows.length?rows.map(r=>'<tr>'+r.map(v=>'<td>'+v+'</td>').join("")+'</tr>').join(""):'<tr><td colspan="'+headers.length+'" class="empty">'+empty+'</td></tr>')+'</tbody></table></div>';}
function tag(text,type=""){return '<span class="tag '+type+'">'+text+'</span>';}
function timestamp(value){if(value===null||value===undefined||value==="")return "Sin fecha";const numeric=number(value),date=numeric!==null?new Date(numeric*(Math.abs(numeric)<1e12?1000:1)):new Date(value);return Number.isNaN(date.getTime())?"Fecha desconocida":date.toLocaleString("es-ES");}
function showToast(message){const toast=$("#toast");toast.textContent=message;toast.classList.remove("hidden");clearTimeout(showToast.timer);showToast.timer=setTimeout(()=>toast.classList.add("hidden"),2800);}
function saveLocal(){
 store("sfl_web_alarms",state.alarms);store("sfl_web_audit",state.audit);store("sfl_sequence_price_history",state.sequencePriceHistory);store("sfl_price_widget_items",state.priceWidgetItems);writeLocal("sfl_price_widget_period",state.priceWidgetPeriod);writeLocal("sfl_market_source",state.marketSource);
 store("sfl_watch",[...state.watch]);store("sfl_reference_tables",state.references);
 store("sfl_inventory_snapshots",state.snapshots);
 store("sfl_skill_ranks",state.skillRanks);store("sfl_skill_slots",state.skillSlots);writeLocal("sfl_skill_view",state.skillView);writeLocal("sfl_skill_compare_left",state.skillCompareLeft);writeLocal("sfl_skill_compare_right",state.skillCompareRight);writeLocal("sfl_skill_total_points",state.skillTotalPoints);writeLocal("sfl_skill_shards",state.skillShards);writeLocal("sfl_skill_island",state.skillIsland);writeLocal("sfl_skill_tree",state.skillTree);writeLocal("sfl_skill_search",state.skillSearch);
 store("sfl_finance_transactions",state.financeTransactions);store("sfl_finance_snapshots",state.financeSnapshots);store("sfl_finance_profile_trades",state.profileTrades);store("sfl_finance_profile_snapshots",state.profileSnapshots);store("sfl_marketplace_profile",state.marketplaceProfile);writeLocal("sfl_marketplace_profile_updated",state.marketplaceProfileUpdatedAt);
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
  renderIfCurrent(["statistics","market","overview"]);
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
  if(state.farm&&state.farmId)captureFinanceSnapshot();
  setStatus("P2P actualizado · "+state.marketItems.length+" objetos","ok");
  checkMarketAlarms("p2p");
  renderIfCurrent(["overview","market","inventory","finance","production","resource-nodes","my-animals","animals","cooking","crafting","collectibles","shops","alerts"]);
 }catch(error){
  if(state.marketItems.length){
   const savedAt=state.marketMeta?.captured_at??state.marketLoadedAt;
   setStatus("P2P guardado · "+state.marketItems.length+" objetos · "+timestamp(savedAt),"warn");
   renderIfCurrent(["overview","market","inventory","finance","production","resource-nodes","my-animals","animals","cooking","crafting","collectibles","shops","alerts"]);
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
  captureFinanceSnapshot();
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
// Official Sunflower Land art used by the farm navigation.
const SFL_GAME_ASSET_BASE="https://sunflower-land.com/game-assets";
const NAV_GAME_ICONS=Object.freeze({
 overview:SFL_GAME_ASSET_BASE+"/decorations/potted_sunflower.png",
 guide:SFL_GAME_ASSET_BASE+"/npcs/human_carry.gif",
 map:"https://raw.githubusercontent.com/sunflower-land/sunflower-land/c810ec176847d1505d903b5f5e0d91c0db943522/src/assets/sfts/treasure/treasure_map.webp",
 "my-animals":SFL_GAME_ASSET_BASE+"/animals/chickens/idle_chicken.gif",
 deliveries:SFL_GAME_ASSET_BASE+"/resources/animals/egg.png",
 digging:SFL_GAME_ASSET_BASE+"/tools/sand_shovel.png",
 chapter:SFL_GAME_ASSET_BASE+"/announcements/crab_chapter_banner.png",
 production:"https://raw.githubusercontent.com/sunflower-land/sunflower-land/c810ec176847d1505d903b5f5e0d91c0db943522/src/assets/buildings/salt/salt_node_stage_1.webp",
 "aging-shed":SFL_GAME_ASSET_BASE+"/buildings/aging_shed_1.webp",
 factions:SFL_GAME_ASSET_BASE+"/npcs/goblin_digger.gif",
 inventory:SFL_GAME_ASSET_BASE+"/buildings/icons/warehouse_icon.png",
 finance:SFL_GAME_ASSET_BASE+"/resources/diamond.png",
 simulator:SFL_GAME_ASSET_BASE+"/icons/upgrade_building.webp",
 skills:SFL_GAME_ASSET_BASE+"/skills/land/skill-tree-icon/trees.png"
});
function navIconMarkup(item){
 const src=NAV_GAME_ICONS[item[0]];
 if(!src)return '<span class="nav-icon nav-icon-text" aria-hidden="true">'+esc(item[3])+'</span>';
 return '<span class="nav-icon" aria-hidden="true"><img class="nav-icon-image" src="'+src+'" alt="" loading="lazy" decoding="async"><span class="nav-icon-fallback" hidden>'+esc(item[3])+'</span></span>';
}

function navRender(){
 const nav=$("#navigation");nav.innerHTML="";
 NAV_GROUPS.forEach(group=>{
  const details=document.createElement("details");details.className="nav-group";
  details.open=group.title===(PAGE_META[state.page]?.group)||group.title==="TU GRANJA"||group.title==="ALARMASFL";
  const makeItems=items=>'<div class="nav-items">'+items.map(item=>
   '<button type="button" class="nav-item" data-page="'+item[0]+'">'+navIconMarkup(item)+'<span>'+esc(item[1])+'</span></button>'
  ).join("")+'</div>';
  let content="";
  if(group.title==="EL JUEGO"){
   const categories=new Map();
   group.items.forEach(item=>{const key=item[4]||"OTROS";if(!categories.has(key))categories.set(key,[]);categories.get(key).push(item);});
   content=[...categories.entries()].map(([category,items])=>
    '<section class="nav-subgroup"><div class="nav-subgroup-title">'+esc(category)+'</div>'+makeItems(items)+'</section>'
   ).join("");
  }else content=makeItems(group.items);
  details.innerHTML='<summary><span class="nav-group-name">'+esc(group.title)+'</span><span class="nav-group-count">'+group.items.length+'</span></summary>'+content;
  nav.appendChild(details);
 });
 $$("#navigation .nav-icon-image").forEach(image=>{
  image.addEventListener("error",()=>{
   image.hidden=true;
   const fallback=image.nextElementSibling;
   if(fallback)fallback.hidden=false;
  },{once:true});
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
function bindMobileNavigation(){
 const sidebar=$(".sidebar"),toggle=$("#mobileNavToggle"),label=$("#mobileMenuLabel");
 if(!sidebar||!toggle)return;
 const isMobile=()=>window.matchMedia("(max-width: 860px)").matches;
 const close=(restoreFocus=false)=>{
  const wasOpen=sidebar.classList.contains("is-open");
  sidebar.classList.remove("is-open");
  toggle.setAttribute("aria-expanded","false");
  toggle.setAttribute("aria-label","Abrir navegación");
  if(label)label.textContent="Menú";
  if(restoreFocus&&wasOpen&&isMobile())toggle.focus({preventScroll:true});
 };
 toggle.addEventListener("click",()=>{
  const expanded=sidebar.classList.toggle("is-open");
  toggle.setAttribute("aria-expanded",String(expanded));
  toggle.setAttribute("aria-label",expanded?"Cerrar navegación":"Abrir navegación");
  if(label)label.textContent=expanded?"Cerrar":"Menú";
  if(expanded&&isMobile())$("#navSearch")?.focus();
 });
 document.addEventListener("keydown",event=>{
  if(event.key==="Escape"&&sidebar.classList.contains("is-open")){event.preventDefault();close(true);}
 });
 document.addEventListener("click",event=>{
  if(!isMobile()||!sidebar.classList.contains("is-open"))return;
  const target=event.target;
  if(target instanceof Node&&!sidebar.contains(target))close();
 });
 window.addEventListener("resize",()=>{if(!isMobile())close();});
}
function render(){
 const meta=PAGE_META[state.page]||PAGE_META.overview;
 $("#breadcrumb").textContent=meta.group+(meta.category?" / "+meta.category:"")+" / ALARMASFL";
 $("#pageTitle").textContent=meta.title;
 $("#pageTitleMark").textContent=meta.icon||"✿";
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
  root.innerHTML='<article class="card page-error" role="alert" aria-live="assertive"><div class="metric-label">ERROR DE INTERFAZ</div><h2>'+esc(meta.title)+'</h2><p>Esta sección encontró un dato o control que todavía no puede procesar.</p><pre class="error-detail"></pre><button class="btn btn-soft" type="button" data-action="refresh-page">Volver a cargar la sección</button></article>';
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
  case"finance":return financePage();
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
  case"videos":return videosPage();
  case"alerts":return alertsPage();
  case"calculators":return calculatorsPage();
  case"audit":return auditPage();
  default:return referencesPage(id);
 }
}
function farmBumpkinAvatarUrl(farm=farmObject()){
 const equipped=farm?.bumpkin?.equipped,catalog=state.catalog||{};
 const slots=Array.isArray(catalog.bumpkinSlots)?catalog.bumpkinSlots:[];
 const itemIds=catalog.bumpkinWearables||{},template=catalog.imageTemplates?.bumpkin;
 if(!equipped||typeof equipped!=="object"||!slots.length||!template)return "";
 const ids=slots.map(slot=>{
  const item=equipped[slot];
  if(item===null||item===undefined||item==="")return 0;
  const raw=Number(item),mapped=Number(itemIds[String(item)]);
  const id=Number.isInteger(raw)&&raw>0?raw:mapped;
  return Number.isInteger(id)&&id>0?id:0;
 });
 if(!ids.some(Boolean))return "";
 while(ids.length&&!ids[ids.length-1])ids.pop();
 return template.replace("{tokenUri}",ids.join("_"));
}
function overviewPlayerHero({farm,island,ascension,bumpkinLevel,totalXP,landCount,cap,catalogCount,activeAlarms}){
 const avatar=farmBumpkinAvatarUrl(farm);
 const farmerName=String(farm?.bumpkin?.name||farm?.username||farm?.name||"Tu Bumpkin").trim();
 let xpProgressHtml="";
 if(totalXP!==null&&state.bumpkinData){
  try{
   const progress=CORE.bumpkinProgress(state.bumpkinData,{experience:totalXP,ascension,targetAscension:ascension,targetLevel:ascension===0?150:50,dailyXP:0});
   const current=number(progress.currentExperienceProgress),required=number(progress.experienceToNextLevel);
   if(current!==null&&required!==null&&required>0){
    const percent=Math.max(0,Math.min(100,current/required*100));
    xpProgressHtml='<div class="overview-xp-progress"><div class="overview-xp-heading"><span>PROGRESO DEL NIVEL</span><strong>'+fmt(current)+' / '+fmt(required)+' XP</strong></div><div class="overview-xp-track" role="progressbar" aria-label="Progreso de experiencia del Bumpkin" aria-valuemin="0" aria-valuemax="100" aria-valuenow="'+Math.round(percent)+'"><span style="width:'+percent.toFixed(2)+'%"></span></div><small>'+Math.round(percent)+'% hacia el siguiente nivel</small></div>';
   }
  }catch(error){console.warn("No se pudo calcular la barra de XP del resumen:",error);}
 }
 const farmLabel=state.farmId?"FARM ID #"+state.farmId:"PERFIL CONECTADO";
 const islandText=island?expansionIslandLabel(island):"Isla pendiente";
 const avatarHtml=avatar
  ?'<img class="overview-bumpkin-img" src="'+esc(avatar)+'" alt="Tu personaje Bumpkin" loading="eager" decoding="async" onerror="this.hidden=true;this.closest(\'.overview-bumpkin-stage\')?.classList.add(\'avatar-unavailable\')">'
  :'<div class="overview-bumpkin-empty"><span class="overview-bumpkin-empty-icon">🌻</span><strong>Tu Bumpkin aparecerá aquí</strong><small>'+(farm?"El perfil no incluye prendas equipadas.":"Conecta tu granja para cargar tu personaje.")+'</small></div>';
 return '<section class="hero overview-hero overview-player-hero">'+
  '<div class="overview-hero-copy">'+
   '<div class="hero-kicker"><span class="hero-kicker-dot"></span>TU GRANJA · TU PERSONAJE</div>'+
   '<div class="overview-farm-id">'+esc(farmLabel)+'</div>'+
   '<h2>'+esc(farm?farmerName:"Tu aventura en Sunflower Land")+'</h2>'+
   '<p>'+(farm?"Este es tu Bumpkin y el estado actual de tu isla. Todo se carga desde el perfil conectado.":"Conecta tu Farm ID para mostrar tu Bumpkin real, su equipamiento y el progreso de tu granja.")+'</p>'+
   '<div class="overview-player-tags">'+
    '<span class="overview-player-tag"><span class="overview-tag-dot"></span>'+esc(islandText)+'</span>'+
    '<span class="overview-player-tag">Ascensión '+fmt(ascension)+'</span>'+
   '</div>'+
   '<div class="overview-player-stats">'+
    '<div class="overview-player-stat"><span>NIVEL BUMPKIN</span><strong>'+(bumpkinLevel===null?"—":fmt(bumpkinLevel))+'</strong><small>'+(totalXP===null?"XP pendiente":fmt(totalXP)+" XP")+'</small></div>'+
    '<div class="overview-player-stat"><span>TERRENOS</span><strong>'+(landCount===null?"—":fmt(landCount))+'</strong><small>'+(cap===null?"Límite pendiente":fmt(cap)+" disponibles")+'</small></div>'+
    '<div class="overview-player-stat"><span>MERCADO P2P</span><strong>'+fmt(catalogCount)+'</strong><small>'+fmt(activeAlarms)+" alarmas activas"+'</small></div>'+
   '</div>'+
   xpProgressHtml+
   '<div class="hero-actions">'+actionButton(farm?"Actualizar mi granja":"Conectar mi granja","open-farm","btn")+' '+pageLink("market","Abrir mercado","btn")+' '+pageLink("guide","Ver prioridades","btn")+'</div>'+
  '</div>'+
  '<div class="overview-hero-visual overview-bumpkin-visual">'+
   '<div class="overview-bumpkin-stage">'+
    '<div class="overview-bumpkin-aura"></div>'+
    '<div class="overview-bumpkin-ground"></div>'+
    avatarHtml+
    '<div class="overview-bumpkin-caption"><span>★</span> TU BUMPKIN <span>★</span></div>'+
   '</div>'+
   '<div class="hero-float-card hero-float-market"><span>CATÁLOGO P2P</span><strong>'+fmt(catalogCount)+'</strong><small>objetos disponibles</small></div>'+
   '<div class="hero-float-card hero-float-alerts"><span>ALARMAS ACTIVAS</span><strong>'+fmt(activeAlarms)+'</strong><small>límites configurados</small></div>'+
  '</div>'+
 '</section>';
}
function overviewPage(){
 const farm=farmObject(),inventory=farmInventory(),inventoryCount=Object.keys(inventory).length;
 const rows=Object.entries(inventory).map(([name,raw])=>{
  const quantity=inventoryAmount(raw),sale=marketPrice(name),fee=currentFee(name),floor=marketBuyPrice(name);
  return {name,quantity,sale,fee,floor,
   gross:sale!==null?quantity*sale:null,
   net:sale!==null&&fee!==null?quantity*sale*(1-fee):null};
 });
 const saleRows=rows.filter(row=>row.gross!==null),netRows=rows.filter(row=>row.net!==null),floorRows=rows.filter(row=>row.floor!==null);
 const grossValue=saleRows.reduce((sum,row)=>sum+row.gross,0),netValue=netRows.reduce((sum,row)=>sum+row.net,0);
 const replacement=floorRows.reduce((sum,row)=>sum+row.quantity*row.floor,0);
 const island=String(farm?.island?.type||""),ascension=Math.max(0,Math.floor(Number(farm?.island?.ascensionLevel)||0));
 const hasLand=!!farm&&Object.prototype.hasOwnProperty.call(inventory,"Basic Land");
 const landCount=hasLand?inventoryAmount(inventory["Basic Land"]):null;
 const cap=island&&EXPANSIONS_DATA?expansionCap(island):null;
 const totalXP=number(farm?.bumpkin?.experience);
 let bumpkinLevel=number(farm?.bumpkin?.experience?.level??farm?.bumpkin?.level);
 if(totalXP!==null&&state.bumpkinData){
  try{bumpkinLevel=CORE.bumpkinProgress(state.bumpkinData,{experience:totalXP,ascension,targetAscension:ascension,targetLevel:ascension===0?150:50,dailyXP:0}).level;}
  catch(error){console.warn("No se pudo calcular el nivel Bumpkin en el resumen:",error);}
 }
 const nextLand=landCount!==null&&cap!==null&&landCount<cap?landCount+1:null;
 const nextRequirement=nextLand!==null?expansionRequirement(island,nextLand,ascension):null;
 const nextRows=Object.entries(nextRequirement?.resources||{}).map(([name,quantity])=>{
  const owned=inventoryAmount(inventory[name]),missing=Math.max(0,quantity-owned),floor=marketBuyPrice(name);
  return {name,quantity,owned,missing,floor,cost:missing===0?0:floor!==null?missing*floor:null};
 });
 const nextKnown=nextRows.every(row=>row.cost!==null);
 const nextCost=nextKnown?nextRows.reduce((sum,row)=>sum+row.cost,0):null;
 const upcoming=BUILDINGS_DATA&&bumpkinLevel!==null
  ?BUILDINGS_DATA.buildings.filter(item=>item.bumpkinLevel!==null&&item.bumpkinLevel>bumpkinLevel)
   .sort((a,b)=>a.bumpkinLevel-b.bumpkinLevel||a.name.localeCompare(b.name)).slice(0,3)
  :[];
 const catalogCount=state.marketItems.length;
 const salesCount=state.marketItems.filter(item=>number(item.latest??item.referencePrice)>0).length;
 const floorCount=state.marketItems.filter(item=>number(item.floor??item.bestListing)>0).length;
 const activeAlarms=state.alarms.filter(item=>item.enabled).length;
 const profileCard=farm
  ?'<div class="grid grid-auto">'+
    metric("Isla",island?expansionIslandLabel(island):"No indicada","Ascensión "+ascension)+
    metric("Terrenos",landCount===null?"No disponible":fmt(landCount),cap===null?"Límite no disponible":fmt(cap)+" máximo")+
    metric("Nivel Bumpkin",bumpkinLevel===null?"No disponible":fmt(bumpkinLevel),totalXP===null?"XP total no disponible":"XP total "+fmt(totalXP))+
    metric("Próximo edificio",upcoming[0]?.name||"Pendiente",upcoming[0]?"Nivel "+upcoming[0].bumpkinLevel:"No hay nivel de perfil o catálogo")+
   '</div>'
  :'<div class="grid grid-auto">'+
    metric("Granja","Sin conectar","El mercado sigue disponible")+
    metric("Isla","Pendiente","Conecta el perfil para detectar la isla")+
    metric("Terrenos","Pendiente","Se leen desde Basic Land")+
    metric("Nivel Bumpkin","Pendiente","Se importa desde la granja")+
   '</div>';
 const nextCard=nextRequirement
  ?card("Siguiente hito detectado · terreno "+nextLand,
   '<div class="grid grid-auto">'+
    metric("Terreno objetivo",expansionIslandLabel(island)+" · #"+nextLand)+
    metric("Coins directos",fmt(nextRequirement.coins??0)+" Coins","No convertidos a FLOWER")+
    metric("Tiempo base",productionDuration(nextRequirement.seconds),"Antes de modificadores")+
    metric("Compra P2P faltante",flower(nextCost),nextKnown?"Inventario descontado":"Hay precios pendientes")+
   '</div>'+
   (nextRows.length?table(["Material","Requerido","En granja","Falta","Floor P2P","Coste faltante"],nextRows.map(row=>[
    marketItemCell(row.name),fmt(row.quantity),fmt(row.owned),fmt(row.missing),flower(row.floor),flower(row.cost)
   ])):"")+
   pageLink("expansions","Abrir ruta completa de expansión","btn btn-soft"))
  :farm&&landCount!==null&&cap!==null&&landCount>=cap
   ?card("Siguiente hito","Has alcanzado el límite de terrenos de esta isla. Revisa la transición de isla o ascensión.",pageLink("expansions","Ver transición","btn btn-soft"))
   :card("Siguiente hito","Faltan datos del perfil o del catálogo para determinar el próximo terreno.",pageLink("guide","Abrir Guía","btn btn-soft"));
 const inventoryCard=farm
  ?'<div class="grid grid-auto">'+
    metric("Tipos de objeto",fmt(inventoryCount),saleRows.length+" con última venta P2P")+
    metric("Valor bruto parcial",flower(grossValue),"Solo objetos con venta")+
    metric("Valor neto parcial",flower(netValue),netRows.length+" con comisión conocida")+
    metric("Reposición parcial",flower(replacement),floorRows.length+" con floor P2P")+
   '</div>'+
   note("Los totales son parciales: cada cifra incluye únicamente los objetos con precio y/o comisión verificados. No se interpreta un precio ausente como cero.",netRows.length===inventoryCount?"green":"warn")
  :note("Conecta la granja para valorar inventario. Un perfil desconectado no se considera una granja vacía.","warn");
 const marketCard='<div class="grid grid-auto">'+
   metric("Objetos de mercado",fmt(catalogCount),state.marketMeta?"Captura "+timestamp(state.marketMeta.captured_at):"Sin captura")+
   metric("Con última venta",fmt(salesCount),"Referencia P2P")+
   metric("Con floor",fmt(floorCount),"Listings de compra")+
   metric("FLOWER / USD",state.marketMeta?.flower_price_usd?fmt(state.marketMeta.flower_price_usd)+" USD":"Pendiente","Solo si la captura lo entrega")+
  '</div>';
 return overviewPlayerHero({farm,island,ascension,bumpkinLevel,totalXP,landCount,cap,catalogCount,activeAlarms})+
 card("Estado de la granja",profileCard)+
 nextCard+
 card("Cobertura del mercado P2P",marketCard+'<div class="page-actions">'+pageLink("market","Abrir mercado","btn btn-soft")+' '+pageLink("production","Ver producción","btn")+'</div>')+
 card("Inventario · valoración parcial",inventoryCard+'<div class="page-actions">'+pageLink("inventory","Abrir inventario","btn btn-soft")+'</div>')+
 card("Actividad de AlarmaSFL",'<div class="grid grid-auto">'+
  metric("Alarmas activas",fmt(activeAlarms),"Límites P2P/Sequence")+
  metric("Objetos seguidos",fmt(state.watch.size),"Lista de seguimiento")+
  metric("Cálculos auditados",fmt(state.audit.length),"Fórmulas y advertencias guardadas")+
  metric("Capturas locales",fmt(state.snapshots.length),"Inventario en este navegador")+
 '</div><div class="page-actions">'+pageLink("alerts","Gestionar alarmas","btn btn-soft")+' '+pageLink("audit","Abrir auditoría","btn")+'</div>')+
 card("Atajos por tarea",'<div class="grid grid-auto">'+[
  ["Producción","Cosechas, frutas, invernadero y nodos.","production"],
  ["Animales","Comida, XP, producción y coste.","my-animals"],
  ["Expansiones","Requisitos y recursos faltantes.","expansions"],
  ["Aging Shed","Aged fish, fermentación y especias.","aging-shed"],
  ["Nodos","Herramientas, stock y rentabilidad.","resource-nodes"],
  ["Finanzas","Historial P2P y valoración del inventario.","finance"]
 ].map(item=>'<div class="card"><div class="metric-label">HERRAMIENTA</div><h3>'+item[0]+'</h3><p class="muted small">'+item[1]+'</p>'+pageLink(item[2],"Abrir","btn btn-sm btn-soft")+'</div>').join("")+'</div>');
}
function inventoryReferenceKey(kind,name,farmId=state.farmId){
 return "inventory:"+String(farmId||"unassigned")+":"+kind+":"+String(name);
}
function inventoryReferenceValue(kind,name){
 const key=inventoryReferenceKey(kind,name),current=number(state.references[key]);
 if(current!==null)return current;
 // Migrate older pre-farm-scoped values into the farm currently connected once.
 const legacyKey=(kind==="replacement"?"replacement:":"appraisal:")+String(name),legacy=number(state.references[legacyKey]);
 if(legacy!==null&&String(state.farmId||"")){
  state.references[key]=legacy;delete state.references[legacyKey];saveLocal();
 }
 return legacy;
}
function inventoryAmount(value){
 if(typeof value==="number"||typeof value==="string")return number(value)??0;
 if(Array.isArray(value)){
  return value.reduce((sum,entry)=>{
   const amount=entry&&typeof entry==="object"
    ?number(entry.amount??entry.quantity??entry.count??entry.balance??entry.total??entry.stock)
    :number(entry);
   return amount===null?sum:sum+amount;
  },0);
 }
 if(value&&typeof value==="object"){
  for(const key of ["amount","quantity","count","balance","total","stock","owned","units"]){
   if(value[key]!==null&&value[key]!==undefined){
    const parsed=number(value[key]);if(parsed!==null)return parsed;
   }
  }
 }
 return 0;
}
function guideNormalizeIsland(value){
 const key=String(value||"").toLowerCase().replace(/[^a-z0-9]/g,"");
 const aliases={basic:"basic",basicisland:"basic",spring:"spring",petalparadise:"spring",petalparadiseisland:"spring",
  desert:"desert",desertisland:"desert",volcano:"volcano",volcanoisland:"volcano",
  swamp:"swamp",swampisland:"swamp",spooky:"spooky",spookyisland:"spooky",
  crystal:"crystal",crystalisland:"crystal",galaxy:"galaxy",galaxyisland:"galaxy",marble:"marble",marbleage:"marble",marbleisland:"marble"};
 return aliases[key]||null;
}
function guideExpansionProfileCount(farm){
 const inventory=farmInventory();
 if(Object.prototype.hasOwnProperty.call(inventory,"Basic Land"))return inventoryAmount(inventory["Basic Land"]);
 for(const candidate of [farm?.island?.expansionCount,farm?.island?.expansionsCount,farm?.island?.landCount,farm?.expansions?.count]){
  const parsed=number(candidate);if(parsed!==null&&parsed>=0)return parsed;
 }
 return null;
}
function guideExpansionDefaults(){
 const farm=farmObject(),progress=parseStored("sfl_guide_progress",{});
 const detected=guideExpansionProfileCount(farm),stored=number(readLocal("sfl_guide_expansion_count",null));
 const plannerCount=number(readLocal("sfl_expansion_current",null));
 return {farm,island:guideNormalizeIsland(farm?.island?.type||progress.island),count:stored??detected??plannerCount??null,
  ascension:Math.max(0,Math.floor(Number(farm?.island?.ascensionLevel??farm?.island?.ascension??state.bumpkinAscension)||0)),
  bumpkinLevel:number(farm?.bumpkin?.experience?.level??farm?.bumpkin?.level)};
}
function guideExpansionCostRows(resources,inventoryKnown){
 const inventory=farmInventory();
 return Object.entries(resources||{}).map(([name,required])=>{
  const owned=inventoryKnown?inventoryAmount(inventory[name]):null;
  const missing=owned===null?null:Math.max(0,required-owned),price=marketBuyPrice(name);
  const purchaseQty=missing===null?required:missing,cost=purchaseQty===0?0:price!==null?purchaseQty*price:null;
  return {name,required,owned,missing,price,cost};
 });
}
function renderGuideProgression(){
 const host=$("#guideExpansionProgress");if(!host)return;
 if(!EXPANSIONS_DATA){host.innerHTML=note("El catálogo oficial de expansiones no está disponible.");return;}
 const defaults=guideExpansionDefaults(),island=guideNormalizeIsland($("#guideIsland")?.value)||defaults.island;
 const current=Math.max(0,Math.floor(number($("#guideExpansionCount")?.value)??defaults.count??0));
 const ascension=expansionIsAscensionIsland(island)?Math.max(1,defaults.ascension):0;
 const cap=expansionCap(island),inventoryKnown=!!defaults.farm;
 if(!island){host.innerHTML=note("Conecta una granja o selecciona una isla válida en el campo «Isla».");return;}
 if(defaults.count===null&&number($("#guideExpansionCount")?.value)===null){
  host.innerHTML=note("El perfil no contiene un contador de terrenos verificable. Introduce el número actual para proyectar el siguiente paso; no se inventa un valor.","warn");return;
 }
 if(current<cap){
  const next=expansionRequirement(island,current+1,ascension);
  if(!next){host.innerHTML=note("No se encontró un requisito oficial para el siguiente terreno. Consulta el planificador completo.","warn");return;}
  const rows=guideExpansionCostRows(next.resources,inventoryKnown),complete=rows.every(row=>row.cost!==null);
  const p2p=complete?rows.reduce((sum,row)=>sum+row.cost,0):null;
  const level=next.bumpkinLevel?.level??null,levelOk=level===null||defaults.bumpkinLevel===null?null:defaults.bumpkinLevel>=level;
  host.innerHTML='<div class="grid grid-auto">'+
   metric("Siguiente terreno",fmt(next.expansion),expansionIslandLabel(island))+
   metric("Bumpkin requerido",level===null?"No indicado":"Nivel "+level,defaults.bumpkinLevel===null?"Nivel actual no recibido":"Actual: "+fmt(defaults.bumpkinLevel))+
   metric("Materiales faltantes P2P",flower(p2p),inventoryKnown?"Descuenta las existencias del perfil":"Estimación comprando todos")+
   metric("Coins",fmt(next.coins??0)+" Coins","Moneda separada")+
   metric("SFL",fmt(next.sfl??0)+" SFL","Moneda separada")+
   metric("Construcción",productionDuration(next.seconds),"Duración base publicada")+
  '</div>'+
  (levelOk===false?note("Tu Bumpkin está por debajo del nivel requerido para el siguiente terreno.","warn"):levelOk===true?note("El nivel Bumpkin detectado cumple el requisito.","green"):"")+
  table(["Material","Requerido","En granja","Falta","Floor P2P","Coste"],rows.map(row=>[
   marketItemCell(row.name),fmt(row.required),row.owned===null?"Desconocido":fmt(row.owned),
   row.missing===null?"Desconocido":fmt(row.missing),flower(row.price),flower(row.cost)
  ]))+
  note("Se muestra solo la próxima expansión. Para planificar varios terrenos consecutivos, descuentos y ruta completa, usa el planificador especializado.")+
  pageLink("expansions","Abrir planificador de expansiones","btn btn-soft");
  addAudit("Guía","Siguiente expansión · "+expansionIslandLabel(island)+" "+next.expansion,
   [island,current,ascension,defaults.bumpkinLevel,...rows.map(row=>row.name+": "+row.required+"; inventario "+row.owned+"; falta "+row.missing)],
   ["Siguiente expansión = contador actual + 1.","Requisitos consultados en el catálogo oficial versionado de expansiones.","Faltante = máximo(0, requerido − inventario conectado).","Coste P2P = faltante × floor P2P de AlarmaSFL.","Coins, SFL y tiempo se muestran en sus unidades originales."],
   "Materiales P2P "+flower(p2p)+" · Coins "+fmt(next.coins??0)+" · SFL "+fmt(next.sfl??0)+" · Tiempo "+productionDuration(next.seconds),
   [...(!inventoryKnown?["No hay perfil conectado: no se descuentan existencias."]:[]),...rows.filter(row=>row.cost===null).map(row=>"Falta floor P2P de "+row.name),...(levelOk===false?["Bumpkin por debajo del nivel requerido."]:[])]);
  return;
 }
 const upgrade=expansionUpgradeRequirements(island,ascension);
 if(!upgrade){host.innerHTML=note("La isla ya está en su máximo actual y no hay otra transición publicada.","warn");return;}
 const rows=guideExpansionCostRows(upgrade.items,inventoryKnown),complete=rows.every(row=>row.cost!==null);
 const p2p=complete?rows.reduce((sum,row)=>sum+row.cost,0):null;
 host.innerHTML='<div class="grid grid-auto">'+
  metric("Terrenos",fmt(current)+" / "+fmt(cap),"Límite actual alcanzado")+
  metric("Siguiente destino",expansionIslandLabel(upgrade.to),"Transición separada de las expansiones")+
  metric("Recursos P2P faltantes",flower(p2p),inventoryKnown?"Descuenta inventario":"Estimación de compra total")+
  metric("Coins",fmt(upgrade.coins??0)+" Coins","Se mantienen separados")+
  (upgrade.requiredBumpkinLevel?metric("Bumpkin requerido","Nivel "+upgrade.requiredBumpkinLevel,"Ascensión"):"")+
  (upgrade.targetAscension?metric("Ascensión objetivo",String(upgrade.targetAscension),"Coste dinámico ×1,4"):"")+
 '</div>'+
 table(["Recurso","Requerido","En granja","Falta","Floor P2P","Coste"],rows.map(row=>[
  marketItemCell(row.name),fmt(row.required),row.owned===null?"Desconocido":fmt(row.owned),
  row.missing===null?"Desconocido":fmt(row.missing),flower(row.price),flower(row.cost)
 ]))+
 note("Los costes de transición se consultan por separado; no se mezclan con los terrenos ni se convierten Coins a FLOWER.")+
 pageLink("expansions","Abrir planificador de expansiones","btn btn-soft");
 addAudit("Guía","Transición "+island+" → "+upgrade.to,[island,current,upgrade.requiredExpansions,upgrade.targetAscension,...rows.map(row=>row.name+": "+row.required)],
  ["El contador de terrenos debe alcanzar el límite oficial de la isla.","Los materiales se descuentan del inventario del perfil.","Los faltantes se valoran con floor P2P.","Coins y requisito de Bumpkin se mantienen separados."],
  "Recursos P2P "+flower(p2p)+" · Coins "+fmt(upgrade.coins??0),
  [...(!inventoryKnown?["No se puede descontar inventario sin perfil."]:[]),...(current<upgrade.requiredExpansions?["Aún no se alcanza el requisito de terrenos para la transición."]:[]),...rows.filter(row=>row.cost===null).map(row=>"Falta floor P2P de "+row.name)]);
}
function guidePage(){
 const farm=farmObject(),progress=parseStored("sfl_guide_progress",{});
 const defaults=guideExpansionDefaults();
 return card("Etapa y objetivos de la granja","<p>Los datos detectados en el perfil se muestran como datos de granja. Los objetivos y prioridades se guardan localmente.</p>"+
  '<div class="grid grid-auto">'+
   field("Nivel Bumpkin","guideLevel","Nivel",farm?.bumpkin?.experience?.level??farm?.bumpkin?.level??progress.level??"")+
   field("Isla","guideIsland","Isla",farm?.island?.type??progress.island??"")+
   field("Terrenos actuales","guideExpansionCount","Cantidad",defaults.count??"","number")+
   field("Reputación","guideReputation","Rango",progress.reputation??"")+
   field("Próxima expansión","guideExpansion","Destino",progress.expansion??"")+
   field("Objetivo personal","guideGoal","Qué quieres conseguir",progress.goal??"")+
  '</div>'+actionButton("Guardar progreso","save-guide","btn btn-primary"))+
 card("Siguiente objetivo automático",
  '<p>El objetivo se calcula con tu isla, el contador de terrenos y los requisitos oficiales cargados en AlarmaSFL. Los precios y existencias no recibidos quedan pendientes.</p>'+
  '<div id="guideExpansionProgress"></div>'+
  pageLink("expansions","Abrir planificador completo","btn btn-soft"))+
 card("Checklist diaria",'<div id="guideChecklist"></div><p class="help">La lista es local a este navegador; la progresión y los requisitos de expansión se calculan con los datos oficiales disponibles.</p>');
}
const MAP_GROUP_LABELS={
 crops:"Cultivos",trees:"Árboles",stones:"Piedra",iron:"Hierro",gold:"Oro",
 crimstones:"Crimstone",sunstones:"Sunstone",ascensionCrystals:"Cristales de ascensión",
 oilReserves:"Reservas de petróleo",fruitPatches:"Frutas",flowers:"Flores",beehives:"Colmenas",
 greenhouse:"Invernadero",buildings:"Edificios",collectibles:"Coleccionables en granja",
 homeCollectibles:"Coleccionables en casa",interiorGround:"Coleccionables · interior suelo",
 interiorLevelOne:"Coleccionables · interior nivel 1",buds:"Buds",petHousePets:"Mascotas colocadas",
 petNfts:"Mascotas NFT"
};
function collectPlaced(farm){
 const sources=[
  ["crops",farm?.crops],["trees",farm?.trees],["stones",farm?.stones],["iron",farm?.iron],
  ["gold",farm?.gold],["crimstones",farm?.crimstones],["sunstones",farm?.sunstones],
  ["ascensionCrystals",farm?.ascensionCrystals],["oilReserves",farm?.oilReserves],
  ["fruitPatches",farm?.fruitPatches],["flowers",farm?.flowers?.flowerBeds??farm?.flowers],
  ["beehives",farm?.beehives],["greenhouse",farm?.greenhouse?.pots],["buildings",farm?.buildings],
  ["collectibles",farm?.collectibles],["homeCollectibles",farm?.home?.collectibles],
  ["interiorGround",farm?.interior?.ground?.collectibles],
  ["interiorLevelOne",farm?.interior?.level_one?.collectibles],
  ["buds",farm?.buds],["petHousePets",farm?.petHouse?.pets],["petNfts",farm?.pets?.nfts]
 ];
 const placed=[];
 const positionOf=(raw,obj)=>{
  const candidates=[raw.coordinates,raw.position,obj.coordinates,obj.position,raw,obj];
  for(const position of candidates){
   if(!position||typeof position!=="object")continue;
   const x=number(position.x??position.col??position.column),y=number(position.y??position.row);
   if(x!==null&&y!==null)return {x:Math.round(x),y:Math.round(y)};
  }
  return null;
 };
 const visit=(group,id,raw,depth=0)=>{
  if(depth>5||raw===null||raw===undefined)return;
  if(Array.isArray(raw)){raw.forEach((item,index)=>visit(group,id+"."+index,item,depth+1));return;}
  if(typeof raw!=="object")return;
  const obj=raw.item&&typeof raw.item==="object"?raw.item:raw;
  const position=positionOf(raw,obj);
  if(position){
   const cropName=obj.crop?.name||obj.crop?.crop||obj.fruit?.name||obj.fruit?.fruit;
   const pathName=id.split(".")[0];
   const name=obj.name||obj.type||cropName||obj.itemName||
    (["buildings","collectibles","homeCollectibles","interiorGround","interiorLevelOne","buds","petHousePets","petNfts"].includes(group)?pathName:(MAP_GROUP_LABELS[group]||group));
   const details={
    amount:number(obj.amount??obj.crop?.amount??obj.fruit?.amount),
    plantedAt:number(obj.crop?.plantedAt??obj.fruit?.plantedAt),
    createdAt:number(obj.createdAt??raw.createdAt),
    readyAt:number(obj.readyAt??obj.crop?.readyAt??obj.fruit?.readyAt),
    removedAt:number(obj.removedAt??raw.removedAt),
    used:obj.used===true||raw.used===true,
    state:String(obj.state??raw.state??"")
   };
   const imageValue=obj.imageUrl??obj.image_url??obj.image??obj.iconUrl??obj.icon??obj.spriteUrl??obj.sprite;
   const isHttpUrl=value=>typeof value==="string"&&(value.startsWith("https://")||value.startsWith("http://"));
   const imageUrl=isHttpUrl(imageValue)?imageValue:imageValue&&typeof imageValue==="object"&&isHttpUrl(imageValue.url)?imageValue.url:null;
   placed.push({id:String(id),name:String(name),x:position.x,y:position.y,group,details,imageUrl,raw:obj});
   return;
  }
  const ignored=new Set(["item","crop","fruit","plant","wood","stone","oil","coordinates","position","fertiliser","fertilizer","boost","skills","inventory","queue"]);
  Object.entries(raw).forEach(([childKey,value])=>{
   if(ignored.has(childKey)||!value||typeof value!=="object")return;
   visit(group,id+"."+childKey,value,depth+1);
  });
 };
 sources.forEach(([group,data])=>{
  if(Array.isArray(data))data.forEach((item,index)=>visit(group,String(index),item));
  else if(data&&typeof data==="object")Object.entries(data).forEach(([id,item])=>visit(group,String(id),item));
 });
 return placed;
}
function mapCellKey(item){return item.x+","+item.y;}
function mapObjectSymbol(item){
 const group=item.group,name=item.name.toLocaleLowerCase("es");
 if(group==="crops")return "🌱";
 if(group==="trees")return "🌳";
 if(group==="stones"||group==="iron"||group==="gold"||group==="crimstones"||group==="sunstones"||group==="ascensionCrystals")return "🪨";
 if(group==="oilReserves")return "🛢️";
 if(group==="fruitPatches")return "🍎";
 if(group==="flowers"||group==="beehives")return group==="flowers"?"🌼":"🍯";
 if(group==="greenhouse")return "🪴";
 if(group==="buildings")return "🏠";
 if(group==="buds")return "🌿";
 if(group==="petHousePets"||group==="petNfts")return "🐾";
 if(name.includes("tree")||name.includes("árbol"))return "🌳";
 if(name.includes("rock")||name.includes("roca"))return "🪨";
 return "⭐";
}
function renderFarmMap(){
 const host=$("#farmMapGrid");if(!host)return;
 const layer=$("#mapLayer")?.value||"",query=($("#mapSearch")?.value||"").trim().toLocaleLowerCase("es");
 const items=MAP_ITEMS.filter(item=>(!layer||item.group===layer)&&(!query||item.name.toLocaleLowerCase("es").includes(query)||item.group.toLocaleLowerCase("es").includes(query)));
 const detail=$("#farmMapDetails");
 if(!MAP_ITEMS.length){
  host.innerHTML=emptyState("Tu isla todavía no tiene objetos con coordenadas","Cuando el perfil incluya posiciones x/y, aparecerán aquí sin inventar ubicaciones.");
  if(detail)detail.innerHTML="";
  return;
 }
 // Keep the complete island coordinate frame while filtering. This prevents
 // objects from jumping or the map shrinking when the user changes layers.
 const xs=MAP_ITEMS.map(x=>x.x),ys=MAP_ITEMS.map(x=>x.y),minX=Math.min(...xs),maxX=Math.max(...xs),minY=Math.min(...ys),maxY=Math.max(...ys),width=maxX-minX+1,height=maxY-minY+1;
 const grouped=new Map();
 items.forEach(item=>{const key=mapCellKey(item);if(!grouped.has(key))grouped.set(key,[]);grouped.get(key).push(item);});
 if(!items.length){
  host.innerHTML=emptyState("No hay objetos en este filtro","La isla conserva su tamaño y sus coordenadas. Prueba otra capa o elimina la búsqueda.");
  if(detail)detail.innerHTML="";
  return;
 }
 if(width*height>3600||width>90||height>90){
  host.innerHTML=note("El terreno ocupa "+width+" × "+height+" coordenadas. Para mantener el mapa fluido se muestra el listado de posiciones.")+
   table(["Objeto","Capa","X","Y"],items.map(item=>[esc(item.name),esc(MAP_GROUP_LABELS[item.group]||item.group),item.x,item.y]));
 }else{
  const html='<div class="map-viewport" role="region" aria-label="Mapa de la granja; desplázate para recorrer la isla"><div class="map-world" style="grid-template-columns:repeat('+width+',48px);grid-template-rows:repeat('+height+',48px)">'+
   Array.from({length:width*height},(_,index)=>{
    const x=minX+index%width,y=minY+Math.floor(index/width),key=x+","+y,cell=grouped.get(key)||[];
    const selected=MAP_SELECTED===key;
    const title=cell.map(item=>item.name+" ("+(MAP_GROUP_LABELS[item.group]||item.group)+")").join(" · ");
    const sprites=cell.slice(0,3).map(item=>'<span class="map-sprite" title="'+esc(item.name)+'">'+
      (item.imageUrl?'<img src="'+esc(item.imageUrl)+'" alt="" loading="lazy" decoding="async">':'<span aria-hidden="true">'+mapObjectSymbol(item)+'</span>')+
      '</span>').join("");
    const extra=cell.length>3?'<span class="map-stack-count">+'+(cell.length-3)+'</span>':"";
    return '<div class="map-ground-tile'+(cell.length?" occupied":"")+'"><button class="map-object'+(selected?" selected":"")+'" type="button" data-map-cell="'+key+'" title="'+esc(cell.length?title:"Coordenada "+key+" · terreno libre")+'" aria-label="'+esc(cell.length?title:"Terreno libre en "+key)+'">'+
      (cell.length?sprites:'<span class="map-empty-mark" aria-hidden="true"></span>')+extra+'</button></div>';
   }).join("")+'</div></div>';
  host.innerHTML='<div class="map-summary"><span>'+fmt(items.length)+' objetos</span><span>'+fmt(grouped.size)+' casillas ocupadas</span><span>'+width+' × '+height+' coordenadas</span></div>'+html;
 }
 if(!detail)return;
 const selected=MAP_SELECTED?grouped.get(MAP_SELECTED):null;
 detail.innerHTML=selected
  ?'<h4>Coordenada '+esc(MAP_SELECTED)+'</h4>'+table(["Objeto","Capa","ID","Cantidad","Listo a","Estado","Creado"],selected.map(item=>[
    esc(item.name),esc(MAP_GROUP_LABELS[item.group]||item.group),esc(item.id),item.details.amount===null?"—":fmt(item.details.amount),
    item.details.readyAt===null?"—":new Date(item.details.readyAt).toLocaleString("es-ES"),
    item.details.used?"Usado":esc(item.details.state||"Colocado"),
    item.details.createdAt===null?"—":new Date(item.details.createdAt).toLocaleString("es-ES")
   ]))
  :'<p class="help">Toca un objeto del mapa para ver su nombre, capa, coordenadas y estado.</p>';
}
function mapPage(){
 const farm=farmObject();
 if(!farm)return card("Mapa de tu isla",emptyState("Conecta tu granja","El mapa necesita el estado real de tu perfil. No dibuja objetos en posiciones inventadas.",pageLink("overview","Conectar granja","btn btn-primary")));
 MAP_ITEMS=collectPlaced(farm);MAP_SELECTED=null;
 const counts=[...new Set(MAP_ITEMS.map(item=>item.group))].map(group=>[group,MAP_ITEMS.filter(item=>item.group===group).length]);
 const layerOptions=[["","Todas las capas"],...counts.map(([group])=>[group,MAP_GROUP_LABELS[group]||group])];
 return card("Mapa de tu isla",
  '<p>Explora tu isla como en Sunflower Land. Los objetos se dibujan en sus coordenadas reales; toca uno para consultar su información y usa las capas para localizar cultivos, árboles, rocas, edificios y decoraciones.</p>'+
  '<div class="toolbar">'+selectField("Capa","mapLayer",layerOptions,"")+
   field("Buscar objeto","mapSearch","Nombre o tipo")+'</div>'+
  '<div id="farmMapGrid"></div><div id="farmMapDetails"></div>'+
  '<div class="map-summary">'+counts.map(([group,count])=>'<span>'+esc(MAP_GROUP_LABELS[group]||group)+": "+fmt(count)+"</span>").join("")+"</div>"+
  note(MAP_ITEMS.length?"No se dibujan posiciones que no vengan incluidas en el perfil. Si una capa tiene objetos sin coordenadas, se omiten del mapa y no se desplazan a una ubicación estimada.":"No se encontraron coordenadas x/y válidas en los grupos de objetos del perfil; se puede usar la vista de inventario para inspeccionar existencias."));
}
function bindMap(){
 const layer=$("#mapLayer"),search=$("#mapSearch"),grid=$("#farmMapGrid");
 if(layer)layer.addEventListener("change",()=>{MAP_SELECTED=null;renderFarmMap();});
 if(search)search.addEventListener("input",()=>{MAP_SELECTED=null;renderFarmMap();});
 if(grid)grid.addEventListener("click",event=>{
  const button=event.target.closest("[data-map-cell]");if(!button)return;
  MAP_SELECTED=button.getAttribute("data-map-cell");renderFarmMap();
 });
 renderFarmMap();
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
function farmHasActiveCollectible(name,farm=farmObject()){
 if(!farm)return false;
 const locations=[
  farm?.collectibles?.[name],farm?.home?.collectibles?.[name],
  farm?.interior?.ground?.collectibles?.[name],farm?.interior?.level_one?.collectibles?.[name]
 ];
 const placed=locations.flatMap(value=>Array.isArray(value)?value:[]);
 const now=Date.now();
 return placed.some(item=>item&&item.coordinates&&(number(item.readyAt??0)??0)<=now&&!item.used);
}
function animalBuildingCapacity(animal,building,farm){
 const level=number(building?.level);
 if(level===null||level<1)return {level,baseCapacity:null,capacity:null,capacityBonus:0,capacityBoosts:[]};
 const pigpenCapacity={1:3,2:6,3:9};
 const baseCapacity=animal.key==="pigpen"?(pigpenCapacity[level]??(10+(level-1)*5)):(10+(level-1)*5);
 const capacityBoosts=[];
 let capacityBonus=0;
 if(animal.key==="henHouse"&&farmHasActiveCollectible("Chicken Coop",farm)){
  capacityBonus=5*level;capacityBoosts.push("Chicken Coop +"+capacityBonus);
 }
 if(animal.key==="barn"&&farmHasActiveCollectible("Barn Blueprint",farm)){
  capacityBonus=5*level;capacityBoosts.push("Barn Blueprint +"+capacityBonus);
 }
 return {level,baseCapacity,capacityBonus,capacity:baseCapacity+capacityBonus,capacityBoosts};
}
function farmAnimalGroups(){
 const farm=farmObject();if(!farm)return [];
 const gameTypes={"Gallina":"Chicken","Vaca":"Cow","Oveja":"Sheep","Cerdo":"Pig"};
 return ANIMALS.map(animal=>{
  const building=farm?.[animal.key]||{},source=building?.animals&&typeof building.animals==="object"?building.animals:{};
  const expected=gameTypes[animal.name],records=Object.entries(source).filter(([,raw])=>raw&&typeof raw==="object");
  const entries=records.filter(([,raw])=>{
   const type=String(raw.type??raw.animalType??raw.animal??"").toLowerCase();
   if(type)return type===expected.toLowerCase();
   return animal.key==="henHouse"||animal.key==="pigpen";
  });
  const identified=entries.map(([id,raw])=>[id,raw.type?raw:{...raw,type:expected}]);
  const unclassifiedCount=animal.key==="barn"?records.filter(([,raw])=>!raw.type&&!raw.animalType&&!raw.animal).length:0;
  const capacity=animalBuildingCapacity(animal,building,farm);
  return {animal,count:identified.length,entries:identified,capacity:capacity.capacity,baseCapacity:capacity.baseCapacity,
   capacityBonus:capacity.capacityBonus,capacityBoosts:capacity.capacityBoosts,buildingLevel:capacity.level,unclassifiedCount};
 });
}
function farmAnimalBuildingSummary(groups){
 const byKey=new Map();
 for(const group of groups){
  const key=group.animal.key;
  if(!byKey.has(key))byKey.set(key,{key,building:group.animal.building,count:0,types:[],unclassifiedCount:0,
   level:group.buildingLevel,capacity:group.capacity,baseCapacity:group.baseCapacity,
   capacityBonus:group.capacityBonus,capacityBoosts:group.capacityBoosts});
  const row=byKey.get(key);
  row.count+=group.count;
  if(!row.types.includes(group.animal.name))row.types.push(group.animal.name);
  row.unclassifiedCount=Math.max(row.unclassifiedCount,group.unclassifiedCount||0);
 }
 return [...byKey.values()];
}
function farmPetRoster(farm=farmObject()){
 if(!farm)return {common:[],nfts:[],placements:{},placedCommon:0};
 const placementSource=farm?.petHouse?.pets||{},placements={};
 for(const [name,raw] of Object.entries(placementSource)){
  const placed=Array.isArray(raw)?raw.filter(item=>item&&item.coordinates&&(number(item.readyAt??0)??0)<=Date.now()&&!item.used):[];
  if(placed.length)placements[name]=placed.length;
 }
 const commonSource=farm?.pets?.common||{};
 const common=Object.entries(commonSource).filter(([,pet])=>pet&&typeof pet==="object"&&!Array.isArray(pet)).map(([key,pet])=>({
  id:String(pet.name||key),name:String(pet.name||key),xp:number(pet.experience),energy:number(pet.energy),
  pettedAt:number(pet.pettedAt),placedCount:placements[pet.name||key]||0,
  requestFoods:Array.isArray(pet.requests?.food)?pet.requests.food:[],
  foodFed:Array.isArray(pet.requests?.foodFed)?pet.requests.foodFed:[],
  fetches:pet.fetches&&typeof pet.fetches==="object"?pet.fetches:{}
 }));
 const nftsSource=farm?.pets?.nfts||{};
 const nfts=Object.entries(nftsSource).filter(([,pet])=>pet&&typeof pet==="object").map(([id,pet])=>({
  id:String(pet.id??id),name:String(pet.name||("Pet #"+id)),xp:number(pet.experience),energy:number(pet.energy),
  location:String(pet.location||"—"),placed:!!(pet.coordinates||pet.location),traits:pet.traits||null
 }));
 const knownNames=new Set(common.map(pet=>pet.name));
 for(const [name,count] of Object.entries(placements)){
  if(!knownNames.has(name))common.push({id:name,name,xp:null,energy:null,pettedAt:null,placedCount:count,requestFoods:[],foodFed:[],fetches:{},placementOnly:true});
 }
 return {common,nfts,placements,placedCommon:Object.values(placements).reduce((sum,value)=>sum+value,0)};
}
function animalMarketRevenue(animal){
 const names=Object.keys(animal.produce);
 const prices=Object.fromEntries(names.map(name=>[name,marketPrice(name)]));
 const fees=Object.fromEntries(names.map(name=>[name,currentFee(name)]));
 return CORE.productBasketValue(animal.produce,prices,fees);
}
function animalFeedQuote(name,fallbackCost){
 const floor=marketBuyPrice(name);
 return floor!==null?{price:floor,source:"Floor P2P actual"}:{price:number(fallbackCost),source:"Coste de referencia guardado"};
}
function animalNextFeedPlan(animal,raw){
 if(!animal||!raw)return {level:null,xpNeeded:null,stage:null,best:null,candidates:[]};
 const type=raw.type||({"Gallina":"Chicken","Vaca":"Cow","Oveja":"Sheep","Cerdo":"Pig"}[animal.name]);
 const progression=animalLevelFromXP(type,raw.experience);
 if(progression.level===null)return {level:null,xpNeeded:null,stage:null,best:null,candidates:[]};
 const loop=progression.level>=15;
 const nextLevel=loop?15:progression.level+1;
 const xpNeeded=loop?animal.loopXP:progression.next;
 const stageIndex=animal.stages.findIndex(stage=>nextLevel>=stage.from&&nextLevel<=stage.to);
 const stage=stageIndex>=0?animal.stages[stageIndex]:null;
 if(!stage||xpNeeded===null)return {level:progression.level,xpNeeded,stage,best:null,candidates:[],loop};
 const candidates=[];
 const add=(name,xpPerServing,fallbackCost,whole=false)=>{
  if(!(xpPerServing>0))return;
  const quote=animalFeedQuote(name,fallbackCost);
  if(quote.price===null)return;
  const servings=whole?Math.ceil(xpNeeded/xpPerServing):xpNeeded/xpPerServing;
  candidates.push({name,servings,total:servings*quote.price,source:quote.source,whole,favorite:name===stage.food});
 };
 const animalIndex=animal.name==="Gallina"?0:animal.name==="Vaca"?1:animal.name==="Oveja"?2:-1;
 if(animalIndex>=0){
  STANDARD_FEED_DATA.forEach(feed=>add(feed.name,feed.xp[animalIndex],feed.cost[animalIndex]));
 }else{
  PIG_FEED_DATA.forEach(feed=>add(feed.name,feed.xp[stageIndex],feed.cost));
 }
 BEETLES.forEach(beetle=>add(beetle.name,beetle.xp,null,true));
 const p2pCandidates=candidates.filter(candidate=>candidate.source==="Floor P2P actual");
 const bestPool=p2pCandidates.length?p2pCandidates:candidates;
 bestPool.sort((a,b)=>a.total-b.total);
 return {level:progression.level,xpNeeded,stage,best:bestPool[0]||null,candidates,loop,comparisonSource:p2pCandidates.length?"P2P":"Referencia"};
}
function animalFeedComparisonRows(){
 const beetles=BEETLES.map(beetle=>({name:beetle.name,xp:beetle.xp,price:marketBuyPrice(beetle.name)}));
 const rows=[];
 ANIMALS.forEach(animal=>{
  animal.stages.forEach((stage,stageIndex)=>{
   const xpRequired=animal.xp.slice(stage.from-1,stage.to).reduce((sum,value)=>sum+value,0);
   const favoriteQuote=animalFeedQuote(stage.food,null);
   const favoriteServings=xpRequired/(stage.xpFood||60);
   const favoriteTotal=favoriteQuote.price!==null?favoriteServings*favoriteQuote.price:stage.cost;
   const candidates=[{name:stage.food,per1k:xpRequired>0?favoriteTotal/xpRequired*1000:null,total:favoriteTotal,
    servings:favoriteServings,source:favoriteQuote.source}];
   const animalIndex=animal.name==="Gallina"?0:animal.name==="Vaca"?1:animal.name==="Oveja"?2:-1;
   let usedReferencePrices=favoriteQuote.source!=="Floor P2P actual";
   if(animalIndex>=0){
    STANDARD_FEED_DATA.forEach(feed=>{
     const xp=feed.xp[animalIndex],quote=animalFeedQuote(feed.name,feed.cost[animalIndex]);
     if(xp<=0||quote.price===null)return;
     const servings=xpRequired/xp,total=servings*quote.price;
     if(quote.source!=="Floor P2P actual")usedReferencePrices=true;
     candidates.push({name:feed.name,per1k:total/xpRequired*1000,total,servings,source:quote.source});
    });
   }
   if(animal.name==="Cerdo"){
    PIG_FEED_DATA.forEach(feed=>{
     if(feed.name===stage.food)return;
     const xp=feed.xp[stageIndex],quote=animalFeedQuote(feed.name,feed.cost);
     if(xp<=0||quote.price===null)return;
     const servings=xpRequired/xp,total=servings*quote.price;
     if(quote.source!=="Floor P2P actual")usedReferencePrices=true;
     candidates.push({name:feed.name,per1k:total/xpRequired*1000,total,servings,source:quote.source});
    });
   }
   // Beetles are consumed as whole items; standard feeds/slops retain fractional servings.
   beetles.forEach(beetle=>{
    if(beetle.price===null)return;
    const servings=Math.ceil(xpRequired/beetle.xp),total=servings*beetle.price;
    candidates.push({name:beetle.name,per1k:total/xpRequired*1000,total,servings,source:"Floor P2P por escarabajo"});
   });
   const available=candidates.filter(item=>item.per1k!==null);
   const p2pAvailable=available.filter(item=>String(item.source||"").toLowerCase().includes("p2p"));
   const ordered=(p2pAvailable.length?p2pAvailable:available).sort((x,y)=>x.per1k-y.per1k);
   const best=ordered[0]||null;
   const allBeetlesPriced=beetles.every(item=>item.price!==null);
   const foodCells=[
    ...STANDARD_FEED_DATA.filter(()=>animalIndex>=0).map(feed=>{
     const xp=feed.xp[animalIndex],quote=animalFeedQuote(feed.name,feed.cost[animalIndex]);
     if(quote.price===null)return esc(feed.name)+": sin precio";
     const servings=xpRequired/xp,total=servings*quote.price;
     return esc(feed.name)+": "+fmt(servings)+" raciones · "+flower(total)+" · "+tag(quote.source==="Floor P2P actual"?"P2P":"Referencia",quote.source==="Floor P2P actual"?"good":"warn");
    }),
    ...(animal.name==="Cerdo"?PIG_FEED_DATA.map(feed=>{
     const xp=feed.xp[stageIndex],quote=animalFeedQuote(feed.name,feed.cost);
     if(quote.price===null)return esc(feed.name)+": sin precio";
     const servings=xpRequired/xp,total=servings*quote.price;
     return esc(feed.name)+": "+fmt(servings)+" raciones · "+flower(total)+" · "+tag(quote.source==="Floor P2P actual"?"P2P":"Referencia",quote.source==="Floor P2P actual"?"good":"warn");
    }):[]),
    ...beetles.map(beetle=>beetle.price===null?esc(beetle.name)+": sin floor P2P":esc(beetle.name)+": "+fmt(Math.ceil(xpRequired/beetle.xp))+" unidades · "+flower(Math.ceil(xpRequired/beetle.xp)*beetle.price))
   ];
   rows.push([
    animal.name,stage.from+"→"+stage.to,fmt(xpRequired),esc(stage.food),flower(favoriteTotal/xpRequired*1000),
    foodCells.join("<br>"),
    best?esc(best.name)+" · "+flower(best.per1k):"Pendiente",
    allBeetlesPriced&&!usedReferencePrices?tag("P2P completo","good"):tag("P2P + referencia","warn")
   ]);
  });
 });
 return rows;
}
function animalPageContent(showFarm){
 const rows=ANIMALS.map(animal=>{
  let xpTotal=0,costTotal=0;
  const levelRows=animal.xp.map((xp,index)=>{
   xpTotal+=xp;
   const stage=animal.stages.find(s=>index+1>=s.from&&index+1<=s.to);
   const liveFeedPrice=stage?marketBuyPrice(stage.food):null;
   const cost=stage?(liveFeedPrice!==null?(xp/(stage.xpFood||60))*liveFeedPrice:stage.cost/(stage.to-stage.from+1)):null;costTotal+=cost||0;
   const costSource=stage?(liveFeedPrice!==null?tag("P2P","good"):tag("Ref.","warn")):"";
   const output=Object.entries(animal.produce).map(([name,values])=>{
    const p=marketPrice(name);return values[index]===0?null:values[index]+" "+name+(p===null?"":" · "+flower(values[index]*p));
   }).filter(Boolean).join(" + ")||"—";
   return [index+1,fmt(xp),fmt(xpTotal),esc(stage?.food||"—"),flower(cost),costSource,esc(output)];
  });
  const production=animalMarketRevenue(animal);
  const animalRevenue=production.gross;
  const netRevenue=production.saleNet;
  const stageFeedTotal=animal.stages.reduce((sum,stage)=>sum+stage.cost,0);
  const feedCostConsistent=Math.abs(stageFeedTotal-animal.feed)<=0.0015;
  const liveStageCosts=animal.stages.map(stage=>{
   const price=marketBuyPrice(stage.food);
   const xp=animal.xp.slice(stage.from-1,stage.to).reduce((sum,value)=>sum+value,0);
   return price!==null?(xp/(stage.xpFood||60))*price:null;
  });
  const allStagesLivePriced=liveStageCosts.every(value=>value!==null);
  const feed=allStagesLivePriced?liveStageCosts.reduce((sum,value)=>sum+value,0):(feedCostConsistent?animal.feed:null);
  const netBalance=netRevenue!==null&&feed!==null?netRevenue-feed:null;
  const feedAuditNote=allStagesLivePriced?"Calculado con floor P2P actual de cada comida favorita.":feedCostConsistent?"Referencia guardada; faltan floors P2P actuales de una o más comidas.":"Inconsistencia: total registrado "+fmt(animal.feed)+" vs suma de etapas "+fmt(stageFeedTotal)+" FLOWER."; 
  return '<div class="animal-reference-entry" data-animal-reference="'+esc(animal.name)+'">'+card(animal.name+" · "+animal.building,
   '<div class="statline">'+tag("Desbloqueo nivel "+animal.unlock)+' '+tag("Compra "+animal.coins+" Coins")+' '+tag("Ración ×"+animal.ration)+'</div>'+
   '<p class="muted small">XP exacta por nivel. El coste se calcula con el floor P2P actual de la comida favorita cuando existe; si no hay floor, se muestra el coste de referencia guardado, marcado como tal. Los productos se valoran con ventas P2P y sus impuestos, sin asumir boosts.</p>'+
   table(["Nivel","XP del nivel","XP acumulada","Comida favorita","Coste feed (P2P/ref.)","Fuente","Productos por nivel"],levelRows)+
   '<div class="grid grid-auto">'+metric("Coste feed 0→15",flower(feed),feedAuditNote)+
   metric("Valor bruto P2P niveles 1–15",flower(animalRevenue),production.missing.length?"Faltan cotizaciones: "+production.missing.join(", "):"Suma de todos los productos por nivel")+
   metric("Valor neto tras impuestos",flower(netRevenue),production.missingTax.length?"Falta impuesto de: "+production.missingTax.join(", "):"Impuesto aplicado por tipo de producto e isla")+
   metric("Balance total 1–15",flower(netBalance),allStagesLivePriced?"Producción neta total − coste feed P2P actual":feedCostConsistent?"Balance contra coste de referencia guardado; no es precio actual":"Pendiente por discrepancia en los costes de comida")+'</div>'+
   '<p class="help">Bucle en nivel 15: '+animal.loopXP+" XP por vuelta. El cálculo de rentabilidad no incluye construcción, Coins ni buffs aún no conectados.</p>"+
   '<button class="btn btn-sm btn-soft" data-audit-animal="'+esc(animal.name)+'">Auditar progresión</button>')+'</div>';
 }).join("");
 if(!showFarm)return card("Referencia de animales","<p>Consulta por nivel y compara el coste de la comida favorita con los escarabajos. Las raciones normales conservan cantidades fraccionarias y se valoran con floor P2P cuando existe; si no, se indica el coste de referencia guardado. Los escarabajos se consumen por unidades completas y usan el floor de compra P2P.</p>"+
 '<div class="toolbar">'+selectField("Comparación de alimentación","animalMode",[["favorite","Comida favorita"],["profitable","Comida más rentable"]],state.animalMode)+'</div>'+
 (state.animalMode==="profitable"?
  '<div class="note">Coste normalizado por 1.000 XP. La comida normal usa raciones fraccionarias; los escarabajos usan unidades completas. Se prefiere floor P2P actual para cada alimento y se marca cualquier fallback a un coste de referencia guardado.</div>'+
  table(["Animal","Etapa","XP etapa","Comida favorita","Coste favorita / 1.000 XP","Coste de otras comidas y escarabajos","Mejor entre datos disponibles","Cobertura"],animalFeedComparisonRows()):
  '<div class="note note-green">Mostrando alimentación favorita por tramo. Cambia el selector para comparar el coste por 1.000 XP contra los cuatro escarabajos.</div>')+
 '<div class="statline">'+tag(FEEDS.length+" alimentos considerados")+' '+tag(ANIMALS.length+" animales")+' '+tag("Precio de compra = floor P2P")+'</div>')+rows;
 const groups=farmAnimalGroups();
 const farmRows=groups.map(({animal,count,entries})=>[animal.name,count,entries.map(([id,raw])=>esc(raw.name||raw.type||id)).join(", ")||"Sin animales leídos"]);
 return card("Tus animales y mascotas",state.farm?table(["Animal","Cantidad detectada","Identificación"],farmRows):emptyState("Conecta tu granja","El informe usa henHouse, barn y pigpen cuando esos grupos aparecen en el perfil.",pageLink("overview","Conectar granja","btn btn-primary")))+animalPageContent(false);
}
function myAnimalsPage(){
 const farm=farmObject();
 if(!farm)return card("Animales y mascotas",emptyState("Conecta tu granja","Esta página lee henHouse.animals, barn.animals, pigpen.animals y el roster pets.common / pets.nfts.",pageLink("overview","Conectar granja","btn btn-primary")));
 const groups=farmAnimalGroups();
 const roster=groups.flatMap(({animal,entries})=>entries.map(([id,raw])=>{
  const level=animalLevelFromXP(raw.type||({"Gallina":"Chicken","Vaca":"Cow","Oveja":"Sheep","Cerdo":"Pig"}[animal.name]),raw.experience);
  return {building:animal.building,animal:animal.name,animalType:raw.type||({"Gallina":"Chicken","Vaca":"Cow","Oveja":"Sheep","Cerdo":"Pig"}[animal.name]),id:String(raw.id||id),
   xp:number(raw.experience),level:level.level,toNext:level.next,state:String(raw.state||"—"),
   awakeAt:number(raw.awakeAt),asleepAt:number(raw.asleepAt),loves:number(raw.lovesThisSleep),
   feedBuff:raw.feedBuff?.name||"—",feedBuffRemaining:raw.feedBuff?.harvestsRemaining??null,
   mud:raw.mud?.harvestsRemaining??null};
 }));
 const petData=farmPetRoster(farm);
 const total=roster.length,ready=roster.filter(item=>item.state==="ready").length,sick=roster.filter(item=>item.state==="sick").length;
 const buildingRows=farmAnimalBuildingSummary(groups).map(row=>[
  esc(row.building),row.types.map(esc).join(" / "),fmt(row.level),fmt(row.count),
  row.baseCapacity===null?"No disponible":fmt(row.baseCapacity),
  row.capacityBoosts.length?esc(row.capacityBoosts.join(", ")):"—",
  row.capacity===null?"No disponible":fmt(row.capacity),
  row.capacity===null?"—":fmt(Math.max(0,row.capacity-row.count)),
  row.capacity!==null&&row.count>row.capacity?tag("Excede capacidad","warn"):tag("Dentro del límite","good"),
  row.unclassifiedCount?fmt(row.unclassifiedCount)+" sin tipo":""
 ]);
 const animalRows=roster.map(item=>[
  esc(item.building),esc(item.animal),esc(item.id),fmt(item.level),fmt(item.xp),fmt(item.toNext),
  tag(item.state,item.state==="ready"?"good":item.state==="sick"?"bad":""),
  esc(item.awakeAt?timestamp(item.awakeAt):"—"),
  esc(item.feedBuff)+(item.feedBuffRemaining!==null?" · "+fmt(item.feedBuffRemaining)+" usos":"")+
   (item.mud!==null?" · barro "+fmt(item.mud):"")+
   (item.loves!==null?" · cariños "+fmt(item.loves):"")
 ]);
 const feedingRows=roster.map(item=>{
  const animal=ANIMALS.find(entry=>entry.name===item.animal);
  const plan=animalNextFeedPlan(animal,{type:item.animalType,experience:item.xp});
  if(plan.level===null)return [esc(item.animal),esc(item.id),"—","XP no disponible","Pendiente","—","—"];
  if(!plan.best)return [esc(item.animal),esc(item.id),fmt(plan.level),fmt(plan.xpNeeded),"Sin cotización P2P disponible","—",plan.loop?"Bucle de nivel 15":"Siguiente nivel"];
  const qty=fmt(plan.best.servings)+(plan.best.whole?" unidades":" raciones");
  return [esc(item.animal),esc(item.id),fmt(plan.level),fmt(plan.xpNeeded),esc(plan.best.name)+" · "+qty+" · "+flower(plan.best.total),
   tag(plan.best.source==="Floor P2P actual"?"Floor P2P":"Referencia",plan.best.source==="Floor P2P actual"?"good":"warn"),
   plan.loop?"Bucle de nivel 15":"Siguiente nivel"];
 });
 const commonRows=petData.common.map(pet=>[
  esc(pet.name),esc(pet.id),fmt(pet.xp),fmt(pet.energy),
  pet.placedCount?tag("Colocada ×"+pet.placedCount,"good"):tag("No colocada"),
  pet.requestFoods.length?esc(pet.requestFoods.join(", ")):"—",
  pet.foodFed.length?esc(pet.foodFed.join(", ")):"—",
  Object.keys(pet.fetches).length?esc(Object.entries(pet.fetches).map(([name,qty])=>name+": "+qty).join(" · ")):"—"
 ]);
 const nftRows=petData.nfts.map(pet=>[
  esc(pet.name),esc(pet.id),fmt(pet.xp),fmt(pet.energy),pet.placed?tag("Colocada","good"):tag("Sin ubicación"),
  esc(pet.location),esc(pet.traits?JSON.stringify(pet.traits):"—")
 ]);
 const petHouseLevel=number(farm?.petHouse?.level),petCaps={1:{common:3,nft:1},2:{common:5,nft:4},3:{common:7,nft:7}};
 const petCapacity=petCaps[petHouseLevel]||null;
 return card("Estado real de tus animales",
  '<div class="grid grid-auto">'+
   metric("Animales detectados",fmt(total),"Roster por tipo en los tres corrales")+
   metric("Listos para recoger",fmt(ready),"Estado «ready» del perfil")+
   metric("Enfermos",fmt(sick),"Estado «sick» del perfil")+
   metric("Mascotas comunes",fmt(petData.common.length),"pets.common")+
   metric("Mascotas NFT",fmt(petData.nfts.length),"pets.nfts")+
  '</div>'+
  table(["Edificio","Tipos","Nivel","Animales","Capacidad base","Bonus detectados","Capacidad total","Huecos","Estado","Sin tipo"],buildingRows,"No se recibieron edificios de animales.")+
  table(["Corral","Tipo","ID","Nivel","XP","XP al siguiente","Estado","Despierta","Mejora activa"],animalRows,"No se han encontrado animales en los corrales del perfil.")+
  table(["Animal","ID","Nivel actual","XP hasta el objetivo","Mejor alimento disponible","Fuente","Objetivo"],feedingRows,"No hay animales para planificar.")+
  note("La alimentación estima el coste para el siguiente nivel o la vuelta de nivel 15. Las comidas normales/slops conservan raciones fraccionarias; los escarabajos se compran y consumen en unidades completas. Se elige el mejor coste solo entre cotizaciones P2P disponibles; si no existe ninguna, se usa la referencia y se etiqueta. Nunca se mezcla P2P con referencia para escoger ganador. No se aplican aún boosts no verificados.")+
  note("Capacidad base oficial: Hen House/Barn = 10 + 5 × (nivel − 1); Pigpen = 3/6/9. Chicken Coop y Barn Blueprint añaden +5 por nivel cuando están colocados, listos y no usados. Solo se aplican esos bonus si el perfil incluye su colocación.") )+
 card("Mascotas de tu granja",
  '<div class="grid grid-auto">'+
   metric("Pet House",petHouseLevel===null?"Nivel no recibido":"Nivel "+petHouseLevel,
    petCapacity?"Capacidad común "+petCapacity.common+" · NFT "+petCapacity.nft:"Tabla de capacidad no disponible")+
   metric("Mascotas comunes colocadas",fmt(petData.placedCommon),"Pet House placements")+
   metric("Mascotas NFT ubicadas",fmt(petData.nfts.filter(pet=>pet.placed).length),"Coordenadas/location recibidas")+
  '</div>'+
  table(["Mascota común","ID/nombre","XP","Energía","Colocación","Comida solicitada","Comida entregada","Fetches"],commonRows,"No hay mascotas comunes en pets.common.")+
  table(["Mascota NFT","ID","XP","Energía","Ubicación","Location","Traits"],nftRows,"No hay mascotas NFT en pets.nfts.")+
  '<p class="help">Los metadatos de mascotas se leen de pets.common y pets.nfts. petHouse.pets solo registra las colocaciones (arrays de PlacedItem), por eso no se usa para inventar XP, nivel o energía.</p>')+
 card("Referencia y alimentación","<p>Consulta la progresión completa, XP por nivel y costes de comida. La tabla de referencia se mantiene separada de los datos vivos de tu granja.</p>"+pageLink("animals","Abrir referencia de animales","btn btn-soft")+
  pageLink("pets","Abrir herramienta de mascotas","btn btn-soft"));
}
function animalsReferencePage(){const reference=animalPageContent(false);return window.AlarmSFLAnimalSimulator?window.AlarmSFLAnimalSimulator.render(reference):reference;}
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
 return skillViewSwitch()+'<div class="grid grid-auto">'+metric("Pedidos del perfil",fmt(orders.length),"Campo delivery.orders")+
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
  '<p>Marca las pistas que ya encontraste. El solver actualiza automáticamente las casillas deducidas con la regla ortogonal: cangrejo = al menos un tesoro en sus cuatro vecinas; arena = ningún tesoro en esas cuatro. Las diagonales no cuentan. Las probabilidades se muestran solo para componentes conectados por pistas y no son tasas oficiales del juego.</p>'+
  '<div class="toolbar dig-controls">'+
   '<label class="field"><span>Filas</span><input id="digRows" type="number" min="1" max="10" step="1" value="'+rows+'"></label>'+
   '<label class="field"><span>Columnas</span><input id="digCols" type="number" min="1" max="10" step="1" value="'+cols+'"></label>'+
   selectField("Marca seleccionada","digTool",[["crab","Cangrejo"],["sand","Arena"],["treasure","Tesoro hallado"],["dug","Cavada vacía"],["unknown","Borrar marca"]],"crab")+
   actionButton("Crear tablero","dig-resize","btn btn-soft")+
  '</div>'+
  '<div class="dig-legend">'+tag("Cangrejo · pista")+' '+tag("Arena · pista")+' '+tag("Tesoro confirmado","good")+' '+tag("Vacía / segura","good")+' '+tag("Tesoro obligado","warn")+' '+tag("Menor probabilidad","good")+' '+tag("Mayor probabilidad","warn")+'</div>'+
  '<div class="dig-board" id="digBoard" style="--dig-cols:'+cols+';grid-template-columns:repeat('+cols+',minmax(0,1fr))">'+cells+'</div>'+
  '<div class="page-actions">'+actionButton("Analizar restricciones","dig-solve","btn btn-primary")+actionButton("Limpiar tablero","dig-clear","btn btn-soft")+'</div>'+
  '<div id="digResult"><p class="help">Selecciona una marca y pulsa las casillas. Las deducciones se resaltan sin reiniciar el tablero.</p></div>');
}
function renderDiggingHints(){
 const board=ensureDiggingBoard(),result=CORE.analyzeDigging(state.digRows,state.digCols,board);
 const cells=$$("#digBoard [data-cell]");
 cells.forEach(cell=>{
  const index=Number(cell.dataset.cell);cell.dataset.hint="";
  if(result.status!=="ok")return;
  if(result.safe.includes(index))cell.dataset.hint="safe";
  else if(result.treasure.includes(index))cell.dataset.hint="treasure";
  else if(result.probabilities?.[index]!==null&&result.probabilities?.[index]!==undefined&&result.probabilities[index]<=0.25)cell.dataset.hint="lowRisk";
  else if(result.probabilities?.[index]!==null&&result.probabilities?.[index]!==undefined&&result.probabilities[index]>=0.75)cell.dataset.hint="highRisk";
 });
 const host=$("#digResult");
 if(host){
  if(result.status==="contradiction")host.innerHTML=note("Hay pistas incompatibles: "+esc(result.message),"red");
  else{
   const likelihood=result.probabilities.map((probability,index)=>({probability,index}))
    .filter(item=>result.uncertain.includes(item.index)&&item.probability!==null)
    .sort((a,b)=>a.probability-b.probability||a.index-b.index);
   const percent=value=>Math.round(value*1000)/10+"%";
   const low=likelihood.filter(item=>item.probability>0&&item.probability<=0.25);
   const probabilityRows=likelihood.map(item=>[
    String.fromCharCode(65+(item.index%Math.max(1,state.digCols)))+(Math.floor(item.index/state.digCols)+1),
    item.index+1,percent(item.probability),item.probability<=0.25?"Menor riesgo":item.probability>=0.75?"Mayor riesgo":"Intermedia"
   ]);
   const unknown=result.uncertain.filter(index=>result.probabilities[index]===null);
   const statusText=result.probabilityStatus==="exact"?"Componentes analizados exactamente":
    result.probabilityStatus==="partial"?"Análisis parcial: algún componente superó el límite de búsqueda":
    "No se pudo calcular una probabilidad fiable";
   host.innerHTML='<div class="statline">'+tag(result.safe.length+" casillas seguras","good")+
    tag(result.treasure.length+" tesoros obligados","warn")+
    tag(result.uncertain.length+" inciertas")+
    tag(low.length+" con menor riesgo","good")+
    '</div>'+
    '<p><b>Casillas seguras:</b> '+(result.safe.map(index=>index+1).join(", ")||"Ninguna demostrada")+'</p>'+
    '<p><b>Tesoros obligados:</b> '+(result.treasure.map(index=>index+1).join(", ")||"Ninguno demostrado")+'</p>'+
    (likelihood.length?'<h4>Probabilidad lógica de tesoro</h4>'+table(["Coordenada","Casilla","Probabilidad","Lectura"],probabilityRows):"")+
    '<p class="help">'+statusText+'. '+fmt(result.components?.length||0)+' componente(s), '+fmt(result.exactComponents||0)+' exacto(s), '+fmt(result.limitedComponents||0)+' limitado(s).'+
    (unknown.length?" Quedan "+unknown.length+" casilla(s) sin porcentaje calculable.":"")+
    (result.unconstrained?.length?" "+result.unconstrained.length+" casilla(s) no están conectadas a ninguna pista.":"")+
    '</p>'+
    note((result.probabilityNote||"")+" La distribución uniforme es una convención matemática: no incorpora un número total de tesoros, la distribución del tablero ni probabilidades internas del juego. No tomes el porcentaje como garantía ni como tasa oficial.","warn");
  }
 }
 return result;
}
function chapterDateLabel(value){
 const date=announcementDate(value);return date?date.toLocaleDateString("es-ES",{year:"numeric",month:"long",day:"numeric",timeZone:"UTC"}):"No publicada";
}
function chapterCalendarSnapshot(){
 const chapters=CHAPTER_CALENDAR_DATA?.chapters||[],now=Date.now();
 const index=chapters.findIndex(item=>new Date(item.start).getTime()<=now&&new Date(item.end).getTime()>now);
 return {chapters,now,index,current:index>=0?chapters[index]:null,
  next:index>=0?chapters[index+1]||null:chapters.find(item=>new Date(item.start).getTime()>now)||null,
  previous:index>=0?chapters[index-1]||null:chapters.filter(item=>new Date(item.end).getTime()<=now).at(-1)||null};
}
function chapterCalendarCard(){
 if(!CHAPTER_CALENDAR_DATA)return card("Calendario oficial de capítulo",emptyState("Calendario no disponible","No se pudo cargar la cronología oficial de capítulos."));
 const {chapters,now,index,current,next,previous}=chapterCalendarSnapshot();
 const farm=farmObject(),inventory=farmInventory(),connected=!!farm;
 if(!current){
  return card("Calendario oficial de capítulo",
   '<div class="grid grid-auto">'+metric("Capítulos catalogados",fmt(chapters.length))+
    metric("Último capítulo",previous?esc(previous.name):"—",previous?chapterDateLabel(previous.end):"")+
    metric("Próximo capítulo",next?esc(next.name):"No publicado",next?chapterDateLabel(next.start):"")+'</div>'+
   table(["Capítulo","Inicio","Fin"],chapters.slice(-4).map(item=>[esc(item.name),chapterDateLabel(item.start),chapterDateLabel(item.end)])));
 }
 const remainingMs=Math.max(0,new Date(current.end).getTime()-now);
 const remainingDays=Math.ceil(remainingMs/86400000);
 const ticketCount=connected?inventoryAmount(inventory[current.ticket]):null;
 const raffleCount=connected&&current.raffleTicket?inventoryAmount(inventory[current.raffleTicket]):null;
 const mutants=Object.entries(current.mutants||{}).map(([type,value])=>type+": "+(Array.isArray(value)?value.join(", "):value));
 const timeline=chapters.slice(Math.max(0,index-2),Math.min(chapters.length,index+3));
 return card("Calendario oficial de capítulo",
  '<div class="grid grid-auto">'+
   metric("Capítulo actual",esc(current.name),chapterDateLabel(current.start)+" — "+chapterDateLabel(current.end))+
   metric("Tiempo restante",fmt(remainingDays)+" días",productionDuration(Math.floor(remainingMs/1000)))+
   metric("Ticket del capítulo",esc(current.ticket),connected?fmt(ticketCount)+" en inventario":"Conecta una granja para ver el saldo")+
   metric("Ticket de rifa",current.raffleTicket?esc(current.raffleTicket):"No tiene",current.raffleTicket?(connected?fmt(raffleCount)+" en inventario":"Saldo no disponible sin perfil"):"No se publica uno en este capítulo")+
   metric("Artefacto",esc(current.artefact),"Recompensa/coleccionable del capítulo")+
   metric("Marine Marvel",esc(current.marvelFish),"Pez especial asociado")+
  '</div>'+
  (current.tasksBegin?note("Inicio de tareas del capítulo: "+chapterDateLabel(current.tasksBegin)+". La lista de tareas y recompensas individuales no está publicada en este catálogo."):"")+
  (mutants.length?'<p><b>Mutantes y especiales</b></p><p>'+mutants.map(esc).join(" · ")+'</p>':"")+
  (next?note("Siguiente capítulo: "+next.name+" · comienza "+chapterDateLabel(next.start)+"."):note("No hay un capítulo siguiente publicado en el catálogo.","warn"))+
  table(["Capítulo","Inicio","Fin","Estado"],timeline.map(item=>{
   const start=new Date(item.start).getTime(),end=new Date(item.end).getTime();
   const status=start<=now&&end>now?"En curso":start>now?"Próximo":"Finalizado";
   return [esc(item.name),chapterDateLabel(item.start),chapterDateLabel(item.end),tag(status,status==="En curso"?"good":status==="Finalizado"?"warn":"")];
  }))+
  '<p class="help">Calendario y nombres de tickets obtenidos de las definiciones oficiales. El tracker manual de tickets y la tienda de Stella permanecen disponibles más abajo; esta tarjeta no inventa tareas ni artículos no publicados.</p>');
}
async function loadChapterCalendar(){
 if(CHAPTER_CALENDAR_DATA)return CHAPTER_CALENDAR_DATA;
 try{
  const response=await fetch("./data/chapter-calendar.json",{cache:"force-cache"});
  if(!response.ok)throw new Error("HTTP "+response.status);
  const data=await response.json();
  if(data.schema!=="alarmasfl-chapter-calendar-v1"||data.chapters?.length!==16||
   data.chapters.some((item,index)=>!item.name||!item.start||!item.end||(index&&new Date(item.start)<new Date(data.chapters[index-1].start))))
   throw new Error("Calendario de capítulos incompleto o desordenado.");
  CHAPTER_CALENDAR_DATA=data;return data;
 }catch(error){console.warn("No se pudo cargar el calendario oficial:",error);return null;}
}
function chapterPage(){
 const farm=farmObject(),chapter=farm?.chapter||farm?.game?.chapter||{};
 return chapterCalendarCard()+card("Capítulo y tickets","<p>El tracker separa tickets actuales, recompensas semanales, tareas y objetos de la tienda de Stella. Los rankings oficiales se consultan desde la Community API.</p>"+
 '<div class="grid grid-auto">'+field("Tickets actuales","chapterTickets","0",chapter.tickets??"")+field("Tickets semanales posibles","chapterWeekly","0",chapter.weeklyTickets??"")+field("Objetivo de tickets","chapterGoal","0")+field("Días restantes","chapterDays","0")+'</div>'+
 actionButton("Calcular faltante","chapter-calc","btn btn-primary")+'<div id="chapterResult"></div>')+
 card("Ranking de tickets",'<p class="muted small">Clasificación devuelta por Community API. Si la API no publica datos o la clave está limitada, se muestra el error en vez de inventar posiciones.</p>'+
 actionButton("Cargar ranking oficial","load-ticket-leaderboard","btn btn-soft")+'<div id="ticketLeaderboard"></div>')+
 card("Elementos de Stella","<div class=\"toolbar\">"+field("Artículo","chapterItem","Nombre")+field("Precio en tickets","chapterItemCost","0")+'</div>'+actionButton("Guardar objetivo","chapter-item","btn btn-soft")+'<div id="chapterItems"></div>');
}
function productionDuration(seconds){
 if(seconds===null||seconds===undefined)return "Pendiente";
 if(seconds<60)return seconds+" s";
 if(seconds%86400===0)return (seconds/86400)+" d";
 if(seconds%3600===0)return (seconds/3600)+" h";
 if(seconds%60===0)return (seconds/60)+" min";
 return (seconds/3600).toFixed(1)+" h";
}
function productionProfileCounts(){
 const farm=farmObject();
 const count=value=>!value||typeof value!=="object"?0:Array.isArray(value)?value.length:Object.keys(value).length;
 const crops=count(farm?.crops),fruitPatches=count(farm?.fruitPatches);
 const greenhousePots=count(farm?.greenhouse?.pots);
 const machines=Array.isArray(farm?.buildings?.["Crop Machine"])?farm.buildings["Crop Machine"]:
  Array.isArray(farm?.["Crop Machine"])?farm["Crop Machine"]:[];
 const machinePacks=machines.flatMap(machine=>Array.isArray(machine?.queue)?machine.queue:[]);
 return {connected:!!farm,crops,fruitPatches,greenhousePots,machines:machines.length,machinePacks,
  machineSeeds:machinePacks.reduce((sum,pack)=>sum+(number(pack?.seeds)||0),0)};
}
function productionEconomy(item,harvests,plots,seedRate){
 const units=harvests*plots*(number(item.baseYieldPerHarvest)??1);
 const sale=marketPrice(item.name),fee=currentFee(item.name);
 const gross=sale!==null?units*sale:null;
 const netRevenue=gross!==null&&fee!==null?gross*(1-fee):null;
 const seedRequired=Math.max(0,seedRate*plots);
 const profileAvailable=!!farmObject();
 const stock=profileAvailable?inventoryAmount(farmInventory()[item.seedName]):null;
 const seedFromStock=stock===null?null:Math.min(seedRequired,stock);
 const missingSeeds=seedFromStock===null?null:Math.max(0,seedRequired-seedFromStock);
 const seedFloor=marketBuyPrice(item.seedName);
 const seedCashCost=missingSeeds===null?null:missingSeeds===0?0:seedFloor!==null?missingSeeds*seedFloor:null;
 const seedReplacementCost=seedFloor!==null?seedRequired*seedFloor:null;
 const cashResult=netRevenue!==null&&seedCashCost!==null?netRevenue-seedCashCost:null;
 const economicMargin=netRevenue!==null&&seedReplacementCost!==null?netRevenue-seedReplacementCost:null;
 return {units,sale,fee,gross,netRevenue,seedRequired,stock,seedFromStock,missingSeeds,seedFloor,seedCashCost,seedReplacementCost,cashResult,economicMargin,profileAvailable};
}
function cropProductionRows(){
 const plots=Math.max(1,Math.floor(number($("#productionPlots")?.value)||1));
 const query=($("#cropSearch")?.value||"").trim().toLocaleLowerCase("es");
 const group=$("#cropGroup")?.value||"",sort=$("#cropSort")?.value||"name";
 const source=(PRODUCTION_DATA?.crops||[]).filter(item=>
  (!query||item.name.toLocaleLowerCase("es").includes(query))&&(!group||item.group===group));
 source.sort((a,b)=>sort==="time"?a.growthSeconds-b.growthSeconds:
  sort==="cycles"?b.harvestCyclesPerDay-a.harvestCyclesPerDay:a.name.localeCompare(b.name,"es"));
 return source.map(item=>{
  const cycles=CORE.cyclesPerDay(item.growthSeconds);
  const economics=productionEconomy(item,cycles,plots,cycles);
  return [marketItemCell(item.name),PRODUCTION_DATA.cropGroups[item.group]||item.group,
   productionDuration(item.growthSeconds),fmt(cycles),fmt(economics.units),
   flower(economics.sale),flower(economics.netRevenue),fmt(economics.seedRequired),
   fmt(economics.seedFromStock),flower(economics.seedCashCost),flower(economics.seedReplacementCost),
   flower(economics.cashResult),flower(economics.economicMargin),
   '<button class="btn btn-sm btn-soft" data-crop-audit="'+esc(item.name)+'">Auditar</button>'];
 });
}
function fruitProductionRows(){
 const plots=Math.max(1,Math.floor(number($("#productionFruitPatches")?.value)||1));
 return (PRODUCTION_DATA?.fruits||[]).map(item=>{
  const harvests=CORE.cyclesPerDay(item.growthSeconds);
  const expectedSeeds=harvests/item.expectedHarvestsPerPlant;
  const economics=productionEconomy(item,harvests,plots,expectedSeeds);
  return [marketItemCell(item.name),productionDuration(item.growthSeconds),fmt(harvests),fmt(item.minHarvestsPerPlant)+"–"+fmt(item.maxHarvestsPerPlant),
   fmt(economics.seedRequired),flower(economics.sale),flower(economics.netRevenue),
   fmt(economics.seedFromStock),flower(economics.seedCashCost),flower(economics.seedReplacementCost),
   flower(economics.cashResult),flower(economics.economicMargin)];
 });
}
function greenhouseProductionRows(){
 const pots=Math.max(1,Math.floor(number($("#productionGreenhousePots")?.value)||1));
 return (PRODUCTION_DATA?.greenhouse||[]).map(item=>{
  const cycles=CORE.cyclesPerDay(item.growthSeconds);
  const economics=productionEconomy(item,cycles,pots,cycles);
  return [marketItemCell(item.name),productionDuration(item.growthSeconds),fmt(cycles),fmt(economics.units),
   flower(economics.sale),flower(economics.netRevenue),fmt(economics.seedRequired),
   fmt(economics.seedFromStock),flower(economics.seedCashCost),flower(economics.seedReplacementCost),
   flower(economics.cashResult),flower(economics.economicMargin)];
 });
}
function cropMachineProductionCard(){
 const profile=productionProfileCounts();
 const packs=profile.machinePacks;
 const rows=packs.map(pack=>{
  const seeds=number(pack.seeds)||0,crop=String(pack.crop||"Desconocido"),known=(PRODUCTION_DATA?.crops||[]).find(item=>item.name===crop);
  const actual=number(pack.amount),base=actual!==null?actual:seeds*(known?.baseYieldPerHarvest||1);
  return [esc(crop),fmt(seeds),actual!==null?fmt(actual):fmt(base)+" base",pack.readyAt?new Date(Number(pack.readyAt)).toLocaleString("es-ES"):"Tiempo según cola"];
 });
 return card("Crop Machine · cola real del perfil",
  '<p>La máquina calcula el rendimiento de cada semilla usando las mismas reglas de cosecha del juego. La proyección no inventa su tiempo de proceso: muestra los paquetes presentes en el perfil y su rendimiento base antes de boosts cuando el perfil no entrega una cantidad calculada.</p>'+
  '<div class="grid grid-auto">'+metric("Máquinas detectadas",fmt(profile.machines))+
   metric("Paquetes en cola",fmt(packs.length))+
   metric("Semillas en cola",fmt(profile.machineSeeds))+
   metric("Rendimiento base",fmt(packs.reduce((sum,pack)=>sum+(number(pack.amount)??(number(pack.seeds)||0)),0)),"Antes de boosts no serializados en el perfil")+'</div>'+
  table(["Cultivo","Semillas","Rendimiento","Estado / listo"],rows)+
  (profile.connected?note("La cola se lee del perfil conectado. Los boosts, el combustible y el tiempo restante dependen del estado completo de la máquina."):"")+
  (!profile.connected?note("Conecta una granja para consultar la cola actual de la Crop Machine."):""));
}
function productionPage(){
 if(!PRODUCTION_DATA)return card("Producción",emptyState("Catálogo no disponible","No se pudo cargar el catálogo oficial de tiempos. No se estimarán cosechas con datos incompletos."));
 const counts=productionProfileCounts();
 const cropPlots=counts.crops||1,fruitPatches=counts.fruitPatches||1,greenhousePots=counts.greenhousePots||1;
 const cropRows=cropProductionRows(),fruitRows=fruitProductionRows(),greenRows=greenhouseProductionRows();
 return card("Producción · cultivos en ciclo continuo de 24 h",
  '<p>Se cuentan ciclos completos en 86.400 segundos y se supone replantación inmediata. Rendimiento base: 1 unidad por cosecha y parcela, antes de skills, NFTs, wearables, fertilizantes, buds, clima y eventos. Los ingresos usan última venta P2P neta de comisión; las semillas se valoran con el floor P2P propio. El resultado de caja descuenta solo las semillas que faltan comprar y requiere una granja conectada; el margen económico valora todas las semillas, incluidas las propias, a precio de reposición. Nunca se utilizan precios NPC.</p>'+
  '<div class="grid grid-auto">'+metric("Parcelas en perfil",counts.connected?fmt(counts.crops):"No conectada","El valor se propone como cantidad inicial")+
   metric("Ciclos/24 h del cultivo más rápido",fmt(Math.max(...PRODUCTION_DATA.crops.map(item=>item.harvestCyclesPerDay))))+
   metric("Cultivos catalogados",fmt(PRODUCTION_DATA.crops.length),"Tiempos y niveles oficiales")+
   metric("Precios","P2P AlarmaSFL","Última venta para salida · floor para semillas")+'</div>'+
  '<div class="toolbar">'+field("Parcelas a simular","productionPlots","1",String(cropPlots),"number")+
   selectField("Grupo","cropGroup",[["","Todos"],["B","Básicos"],["M","Medios"],["A","Avanzados"]])+
   selectField("Ordenar","cropSort",[["name","Nombre"],["time","Tiempo"],["cycles","Cosechas/24h"]])+
   field("Buscar","cropSearch","Cultivo")+'</div>'+
  '<div id="cropTable">'+table(["Cultivo","Grupo","Crecimiento","Cosechas/24h/parcela","Unidades/24h","Última venta P2P","Ingreso neto P2P","Semillas necesarias","Semillas propias usadas","Compra faltantes P2P","Reposición total P2P","Resultado de caja","Margen económico",""],cropRows)+'</div>'+
  note("Las semillas propias se descuentan del gasto inmediato solo cuando la granja está conectada. El margen económico siempre incluye el coste de reposición de todas las semillas; si falta el floor P2P, queda pendiente. No se sustituye ninguna cotización ausente por un precio NPC."))+
 card("Frutas y árboles · media de 4 cosechas por plantón",
  '<p>El juego asigna aleatoriamente entre 3 y 5 cosechas por plantón. Se utiliza una media de 4 únicamente para estimar cuántas semillas se consumirían; no garantiza cuatro cosechas en cada árbol. Cada cosecha posterior vuelve a pasar por el tiempo de crecimiento.</p>'+
  '<div class="toolbar">'+field("Fruit Patches a simular","productionFruitPatches","1",String(fruitPatches),"number")+'</div>'+
  '<div id="fruitProductionTable">'+table(["Fruta","Crecimiento/reposición","Cosechas/24h/parche","Cosechas por plantón","Plantones esperados","Última venta P2P","Ingreso neto P2P","Semillas propias usadas","Compra faltantes P2P","Reposición total P2P","Resultado de caja","Margen económico"],fruitRows)+'</div>'+
  note("Los plantones esperados son una media estadística. Los árboles individuales pueden dar 3, 4 o 5 cosechas; no se incluyen boosts de crecimiento ni rendimiento."))+
 card("Invernadero",
  '<p>Datos base sin skills ni mejoras: Grape, Rice y Olive. El rendimiento base es 1 unidad por cosecha/pot. Los efectos de mejoras del invernadero se incorporarán desde el perfil cuando podamos validar todos sus modificadores.</p>'+
  '<div class="toolbar">'+field("Pots a simular","productionGreenhousePots","1",String(greenhousePots),"number")+'</div>'+
  '<div id="greenhouseProductionTable">'+table(["Cultivo","Crecimiento","Cosechas/24h/pot","Unidades/24h","Última venta P2P","Ingreso neto P2P","Semillas necesarias","Semillas propias usadas","Compra faltantes P2P","Reposición total P2P","Resultado de caja","Margen económico"],greenRows)+'</div>')+
 cropMachineProductionCard()+
 card("Auditoría de producción",'<p>Todos los cultivos pueden auditarse desde su botón Auditar. La producción de nodos y herramientas se mantiene en su apartado específico.</p>'+pageLink("resource-nodes","Abrir nodos de recursos","btn btn-soft"));
}
async function loadProductionData(){
 if(PRODUCTION_DATA)return PRODUCTION_DATA;
 try{
  const response=await fetch("./data/production-catalog.json",{cache:"force-cache"});
  if(!response.ok)throw new Error("HTTP "+response.status);
  const data=await response.json();
  if(data.schema!=="alarmasfl-production-catalog-v1"||data.crops?.length!==25||data.fruits?.length!==9||data.greenhouse?.length!==3)
   throw new Error("Catálogo de producción incompleto.");
  if(data.crops.some(item=>!item.name||!Number.isFinite(item.growthSeconds)||item.baseYieldPerHarvest!==1))
   throw new Error("El catálogo de cultivos contiene datos incompletos.");
  PRODUCTION_DATA=data;return data;
 }catch(error){console.warn("No se pudo cargar el catálogo de producción:",error);return null;}
}

function recipeByName(name,kind=state.page){
 return kind==="crafting"?(CRAFTING_DATA?.recipes?.[name]||null):(state.petData?.recipes?.[name]||null);
}
function craftingLayoutHTML(layout){
 if(!Array.isArray(layout)||layout.length!==9)return note("La forma exacta de esta receta no está confirmada; se muestran solo sus ingredientes y cantidades.");
 return '<div class="craft-layout-grid" aria-label="Forma de crafteo de nueve casillas">'+layout.map((name,index)=>
  '<div class="craft-layout-cell"><span class="craft-slot">'+(index+1)+'</span><strong>'+esc(name||"Vacía")+'</strong></div>'
 ).join("")+'</div>';
}
function fillRecipeForm(recipe){
 if(!recipe)return false;
 const put=(id,value)=>{const node=$("#"+id);if(node)node.value=value;};
 put("recipeName",recipe.name||"");
 put("recipeOutput","1");
 put("recipeTime",recipe.cookingSeconds===null||recipe.cookingSeconds===undefined?"0":(Number(recipe.cookingSeconds)/60).toFixed(2));
 put("recipeXP",recipe.experience===null||recipe.experience===undefined?"0":String(recipe.experience));
 put("recipeIngredients",Object.entries(recipe.ingredients||{}).map(([name,qty])=>name+","+qty).join("\n"));
 put("recipeLayout",Array.isArray(recipe.layout)?recipe.layout.map((name,index)=>(index+1)+": "+(name||"Vacía")).join("\n"):"Forma no confirmada");
 const preview=$("#craftLayoutPreview");if(preview)preview.innerHTML=craftingLayoutHTML(recipe.layout);
 return true;
}
function renderCraftingCatalog(){
 const host=$("#craftingCatalog");if(!host)return;
 const query=($("#craftSearch")?.value||"").trim().toLocaleLowerCase("es");
 const category=$("#craftCategory")?.value||"";
 const recipes=Object.values(CRAFTING_DATA?.recipes||{}).filter(recipe=>{
  const haystack=[recipe.name,recipe.category,...Object.keys(recipe.ingredients||{})].join(" ").toLocaleLowerCase("es");
  return (!query||haystack.includes(query))&&(!category||recipe.category===category);
 }).sort((a,b)=>a.name.localeCompare(b.name,"es"));
 const rows=recipes.map(recipe=>{
  const ingredients=Object.entries(recipe.ingredients||{});
  const missing=ingredients.filter(([name])=>marketBuyPrice(name)===null).map(([name])=>name);
  const buyCost=!ingredients.length||missing.length?null:ingredients.reduce((sum,[name,qty])=>sum+Number(qty)*marketBuyPrice(name),0);
  const outputPrice=marketPrice(recipe.name),fee=currentFee(recipe.name);
  const outputNet=outputPrice!==null&&fee!==null?outputPrice*(1-fee):null;
  const margin=buyCost!==null&&outputNet!==null?outputNet-buyCost:null;
  const recipeShape=Array.isArray(recipe.layout)&&recipe.layout.length===9?"Forma conocida":"Forma pendiente";
  return [esc(recipe.name),esc(recipe.category),esc(ingredients.map(([name,qty])=>name+" ×"+qty).join(" · ")),
   flower(buyCost),flower(outputPrice),flower(margin),tag(recipeShape,Array.isArray(recipe.layout)?"positive":""),
   '<button class="btn btn-sm btn-soft" type="button" data-craft-load="'+esc(recipe.name)+'">Cargar</button>'];
 });
 host.innerHTML=table(["Objeto","Grupo","Ingredientes","Coste compra P2P","Última venta P2P","Margen estimado","Forma",""],rows,
  "No hay recetas que coincidan con el filtro.");
}
function recipePage(kind){
 const isCrafting=kind==="crafting",title=isCrafting?"Crafteo":"Cocina";
 const desc=isCrafting
  ?"Catálogo local de recetas de crafteo. La forma importa: cuando la fuente confirma las nueve casillas, se muestra la distribución. Los precios se consultan desde AlarmaSFL."
  :"Tiempo, XP, raciones y coste de cada receta. El catálogo oficial incluye Fire Pit, Kitchen, Bakery, Deli y Smoothie Shack.";
 const source=isCrafting?(CRAFTING_DATA?.recipes||{}):(state.petData?.recipes||{});
 const recipes=Object.values(source).filter(recipe=>isCrafting||["Fire Pit","Kitchen","Bakery","Deli","Smoothie Shack"].includes(recipe.building));
 const options=recipes.map(recipe=>[recipe.name,recipe.name+" · "+(recipe.building||recipe.category||"Estación no indicada")]);
 const controls=isCrafting
  ? '<div class="toolbar">'+field("Buscar objeto o ingrediente","craftSearch","Nombre del objeto o ingrediente")+
    selectField("Categoría","craftCategory",[["","Todas"],["Dolls","Dolls"],["Ingredients","Ingredients"],["Beds","Beds"]])+'</div>'+
    '<div id="craftingCatalog">'+table(["Objeto","Grupo","Ingredientes","Coste compra P2P","Última venta P2P","Margen estimado","Forma",""],[])+'</div>'+
    '<div id="craftLayoutPreview"></div>'
  : "";
 const timeFields=isCrafting?"":field("Tiempo (minutos)","recipeTime","0","0","number")+field("XP","recipeXP","0","0","number");
 return card(title,desc+
  (options.length?'<div class="toolbar">'+selectField(isCrafting?"Receta de crafteo":"Receta oficial","officialRecipe",options,"")+actionButton("Cargar receta","recipe-load-official","btn btn-soft")+'</div>':'<p class="help">'+(isCrafting?"No se pudo cargar el catálogo de crafteo.":"El catálogo oficial de recetas no está disponible; puedes introducir una receta manualmente.")+'</p>')+
  controls+
  '<div class="toolbar">'+field(isCrafting?"Objeto / resultado":"Receta / plato","recipeName","Nombre")+field("Unidades de salida","recipeOutput","1","1","number")+
  timeFields+field("Precio P2P por unidad de salida","recipeSalePrice","Automático si existe")+'</div>'+
  '<label class="field" style="width:100%">Ingredientes y cantidades (una línea por ingrediente)<textarea id="recipeIngredients" placeholder="Pumpkin,130&#10;Wheat,10&#10;Egg,30"></textarea></label>'+
  (isCrafting?'<label class="field" style="width:100%">Forma de crafteo<textarea id="recipeLayout" placeholder="La forma se rellena desde el catálogo."></textarea></label>':'')+
  '<p class="help">Coste de compra = floor P2P. Coste de oportunidad = última venta completada. No se usan precios NPC. Los ingredientes sin cotización quedan pendientes.</p>'+
  actionButton("Calcular "+(isCrafting?"crafteo":"receta"),"recipe-calc","btn btn-primary")+'<div id="recipeResult"></div>'+
  actionButton("Guardar "+(isCrafting?"receta":"plato"),"recipe-save","btn btn-soft")+'<div id="recipeSaved"></div>');
}
function nodeToolScenario(){
 const inventory=farmInventory(),logger=inventoryAmount(inventory.Logger)>=1;
 return {
  foremanBeaver:readLocal("sfl_node_foreman_beaver",false)===true,
  quarry:readLocal("sfl_node_quarry",false)===true,
  crimstoneSpikes:readLocal("sfl_node_crimstone_spikes",false)===true,
  logger,
  inventory
 };
}
function nodeToolUseFactor(item,scenario){
 if(item.name==="Wood")return scenario.foremanBeaver?0:scenario.logger?0.5:1;
 if(item.name==="Stone"&&scenario.quarry)return 0;
 if(item.name==="Crimstone"&&scenario.crimstoneSpikes)return 0;
 return 1;
}
function nodeEconomy(item){
 const cycles=CORE.cyclesPerDay(item.seconds);
 const quantity=item.yield!==null&&item.nodes!==null?cycles*item.yield*item.nodes:null;
 const attempts=cycles!==null&&item.nodes!==null?cycles*item.nodes:null;
 const scenario=nodeToolScenario(),factor=nodeToolUseFactor(item,scenario);
 const requiredTools=attempts!==null?attempts*factor:null;
 const inventoryKnown=!!farmObject();
 const ownedTools=inventoryKnown?inventoryAmount(scenario.inventory[item.tool]):null;
 const missingTools=requiredTools===null||ownedTools===null?null:Math.max(0,requiredTools-ownedTools);
 const recipeLines=item.recipe.map(([name,count])=>({name,quantity:missingTools===null?null:missingTools*count}));
 const fullRecipeLines=item.recipe.map(([name,count])=>({name,quantity:requiredTools===null?null:requiredTools*count}));
 const zeroCost={buyTotal:0,opportunityTotal:0,missingBuy:[],missingOpportunity:[],missingOpportunityTax:[]};
 const pendingCost={buyTotal:null,opportunityTotal:null,missingBuy:item.recipe.map(([name])=>name),missingOpportunity:item.recipe.map(([name])=>name),missingOpportunityTax:[]};
 const buy=item.recipe.length===0?zeroCost:missingTools===null?pendingCost:missingTools===0?zeroCost:calcIngredientCost(recipeLines);
 const full=item.recipe.length===0?zeroCost:requiredTools===null?pendingCost:requiredTools===0?zeroCost:calcIngredientCost(fullRecipeLines);
 const coins=missingTools===null?null:missingTools*item.coins;
 const fullCoins=requiredTools===null?null:requiredTools*item.coins;
 const price=marketPrice(item.name),fee=currentFee(item.name);
 const gross=quantity!==null&&price!==null?quantity*price:null;
 const net=gross!==null&&fee!==null?gross*(1-fee):null;
 const cashBeforeCoins=net!==null&&buy.buyTotal!==null?net-buy.buyTotal:null;
 const economicBeforeCoins=net!==null&&full.opportunityTotal!==null?net-full.opportunityTotal:null;
 return {cycles,quantity,attempts,requiredTools,ownedTools,missingTools,coins,fullCoins,
  recipeBuy:buy.buyTotal,recipeOpportunity:full.opportunityTotal,missingBuy:buy.missingBuy,
  missingOpportunity:full.missingOpportunity,missingOpportunityTax:full.missingOpportunityTax,
  price,fee,gross,net,cashBeforeCoins,economicBeforeCoins,scenario,factor};
}
function resourceNodeRows(){
 return RESOURCE_MATERIALS.map(item=>{
  const e=nodeEconomy(item);
  const recipe=item.recipe.length?item.recipe.map(([name,count])=>count+" "+name).join(" + "):"Sin materiales";
  return [marketItemCell(item.name),item.seconds?fmt(item.seconds/3600)+" h":"Pendiente",fmt(e.cycles),
   e.quantity===null?"Pendiente":fmt(e.quantity),flower(e.price),flower(e.gross),flower(e.net),
   e.requiredTools===null?"Pendiente":fmt(e.requiredTools),e.ownedTools===null?"No conectada":fmt(e.ownedTools),
   e.missingTools===null?"Pendiente":fmt(e.missingTools),flower(e.recipeBuy),
   e.coins===null?"Pendiente":fmt(e.coins)+" Coins",flower(e.cashBeforeCoins),
   flower(e.economicBeforeCoins),recipe,item.tool+" · "+item.coins+" Coins",
   item.stock+" · +"+item.restock+"/día"];
 });
}
function bindResourceNodes(){
 for(const [id,key] of [["nodeForemanBeaver","sfl_node_foreman_beaver"],["nodeQuarry","sfl_node_quarry"],["nodeCrimstoneSpikes","sfl_node_crimstone_spikes"]]){
  const node=$("#"+id);if(node)node.addEventListener("change",()=>{writeLocal(key,node.checked);render();});
 }
}
function resourceNodesPage(){
 const scenario=nodeToolScenario();
 const checkbox=(id,label,checked)=>'<label class="field"><span>'+esc(label)+'</span><input type="checkbox" id="'+id+'" '+(checked?"checked":"")+'></label>';
 return card("Nodos, herramientas y costes",
  '<p>Proyección base de 24 horas con herramientas consumidas por acción. La salida usa última venta P2P neta de comisión; los ingredientes de las herramientas usan floor P2P. Los Coins de tienda permanecen separados de FLOWER, por lo que el resultado FLOWER se muestra antes de Coins.</p>'+
  '<div class="toolbar">'+
   checkbox("nodeForemanBeaver","Foreman Beaver activo · Axe gratis",scenario.foremanBeaver)+
   checkbox("nodeQuarry","Quarry activo · Pickaxe gratis",scenario.quarry)+
   checkbox("nodeCrimstoneSpikes","Crimstone Spikes Hair activo · Gold Pickaxe gratis",scenario.crimstoneSpikes)+
   metric("Logger",scenario.logger?"Detectado en inventario":"No detectado","Reduce Axe consumida por chop a 0,5")+
  '</div>'+
  table(["Recurso","Tiempo","Ciclos/24h","Unidades/24h","Última venta P2P","Valor bruto/24h","Venta neta/24h","Herramientas usadas/24h","En inventario","Faltan","Materiales P2P para faltantes","Coins faltantes","Caja FLOWER antes de Coins","Margen FLOWER de reposición","Receta por herramienta","Herramienta","Stock/reposición"],resourceNodeRows())+
  note("Una acción consume una herramienta por nodo y ciclo, ajustada por multiplicador. Axe: Foreman Beaver = 0; Logger = 0,5. Stone/Pickaxe: Quarry = 0. Crimstone/Gold Pickaxe: Crimstone Spikes Hair = 0. Iron y Gold consumen el multiplicador del nodo. El gasto en Coins se informa aparte y no se convierte a FLOWER.")+
  note("El valor de salida usa última venta P2P, no floor. El coste de compra de materiales usa floor P2P. Si no hay granja conectada, el inventario de herramientas es desconocido y la compra inmediata queda pendiente.")+
  actionButton("Auditar toda la tabla","audit-nodes","btn btn-primary"));
}

function agingDurationLabel(seconds){
 if(seconds===null||seconds===undefined)return "Pendiente";
 if(seconds===0)return "Instantáneo";
 if(seconds%86400===0)return (seconds/86400)+" d";
 if(seconds%3600===0)return (seconds/3600)+" h";
 if(seconds%60===0)return (seconds/60)+" min";
 return fmt(seconds/60)+" min";
}
function agingQueueStats(queue,level){
 const capacity=Math.max(1,Math.min(6,Math.floor(Number(level)||1))),now=Date.now();
 const jobs=Array.isArray(queue)?queue:[];
 const ready=jobs.filter(job=>Number.isFinite(Number(job?.readyAt))&&Number(job.readyAt)<=now).length;
 const running=jobs.length-ready;
 return {capacity,occupied:jobs.length,ready,running,freeAfterCollect:Math.max(0,capacity-running)};
}
function agingQueuePanel(queue,kind){
 const now=Date.now(),jobs=Array.isArray(queue)?queue:[];
 if(!jobs.length)return '<p class="help">No hay trabajos en cola.</p>';
 const rows=jobs.map((job,index)=>{
  const name=kind==="aging"?(job.fish||"Pez sin identificar"):(job.recipe||"Receta sin identificar");
  const readyAt=Number(job.readyAt),remaining=Number.isFinite(readyAt)?Math.max(0,Math.ceil((readyAt-now)/1000)):null;
  const status=remaining===null?"Tiempo no disponible":remaining===0?"Listo para recoger":"En proceso";
  return [String(index+1),esc(name),status,agingDurationLabel(remaining),Number.isFinite(readyAt)?new Date(readyAt).toLocaleString("es-ES"):"—"];
 });
 return table(["Slot","Trabajo","Estado","Tiempo restante","Listo desde"],rows);
}
function agingQueueForecast(queue,level,batches,durationSeconds){
 const stats=agingQueueStats(queue,level),capacity=stats.capacity,now=Date.now();
 if(durationSeconds<=0)return {finishSeconds:0,firstStartSeconds:0,freeSlots:stats.freeAfterCollect,readyJobs:stats.ready,capacity,unknown:false};
 const jobs=Array.isArray(queue)?queue:[];
 const unknown=jobs.some(job=>!Number.isFinite(Number(job?.readyAt)));
 if(unknown)return {finishSeconds:null,firstStartSeconds:null,freeSlots:stats.freeAfterCollect,readyJobs:stats.ready,capacity,unknown:true};
 const available=Array(capacity).fill(0);
 const active=jobs.filter(job=>Number(job.readyAt)>now)
  .map(job=>Math.max(0,(Number(job.readyAt)-now)/1000)).sort((a,b)=>a-b);
 active.forEach((remaining,index)=>{
  const slot=index<capacity?index:available.indexOf(Math.min(...available));
  available[slot]=Math.max(available[slot],remaining);
 });
 let firstStart=Infinity;
 for(let i=0;i<Math.max(1,Math.floor(Number(batches)||1));i++){
  let slot=0;
  for(let j=1;j<available.length;j++)if(available[j]<available[slot])slot=j;
  firstStart=Math.min(firstStart,available[slot]);
  available[slot]+=durationSeconds;
 }
 return {finishSeconds:Math.max(...available),firstStartSeconds:Number.isFinite(firstStart)?firstStart:0,
  freeSlots:stats.freeAfterCollect,readyJobs:stats.ready,capacity,unknown:false};
}
function agingForecastLabel(forecast){
 if(forecast.finishSeconds===null)return "No se puede proyectar: falta un readyAt válido en la cola.";
 if(forecast.finishSeconds===0)return "Receta instantánea.";
 const start=forecast.firstStartSeconds>0?"Primera plaza en "+agingDurationLabel(forecast.firstStartSeconds):"Inicio inmediato en una plaza libre";
 return start+" · se supone recoger ahora los trabajos que ya están listos.";
}
function agingRankOptions(){return [[0,"Sin skill"],[1,"Rango 1"],[2,"Rango 2"],[3,"Rango 3"]];}
function agingShedLevel(){
 const farm=farmObject();return Math.max(1,Math.min(6,Math.floor(Number(farm?.agingShed?.level)||1)));
}
function agingRecipeByName(name,kind){
 const list=kind==="spice"?AGING_SHED_DATA?.spiceRack?.startable:
  AGING_SHED_DATA?.fermentation?.startable;
 return list?.find(recipe=>recipe.name===name)||null;
}
function agingRecipeOptions(kind){
 const list=kind==="spice"?AGING_SHED_DATA?.spiceRack?.startable:
  AGING_SHED_DATA?.fermentation?.startable;
 return (list||[]).map(recipe=>[recipe.name,recipe.name+" · "+agingDurationLabel(recipe.durationSeconds)]);
}
function agingBuildPage(){
 if(!AGING_SHED_DATA)return card("Aging Shed",emptyState("Catálogo no disponible","No se pudo cargar el catálogo oficial de añejamiento y recetas."));
 const farm=farmObject(),skills=farm?.bumpkin?.skills||{},level=agingShedLevel();
 const rank=(key,storage)=>Math.max(0,Math.min(3,Math.floor(Number(readLocal(storage,skills[key]||0))||0)));
 const sculpture=Number(readLocal("sfl_aging_salt_sculpture",farm?.sculptures?.["Salt Sculpture"]?.level||0))||0;
 const winged=readLocal("sfl_aging_winged_vase",false)===true;
 const trap=readLocal("sfl_aging_fish_trap",false)===true;
 const surfer=readLocal("sfl_aging_surfer_hair",false)===true;
 const astrolabe=readLocal("sfl_aging_astrolabe",false)===true;
 const bacalhau=rank("Bacalhau","sfl_aging_bacalhau");
 const refiner=rank("Refiner","sfl_aging_refiner");
 const agingQueue=farm?.agingShed?.racks?.aging||[];
 const fermentationQueue=farm?.agingShed?.racks?.fermentation||[];
 const spiceQueue=farm?.agingShed?.racks?.spice||[];
 const fishOptions=AGING_SHED_DATA.fish.map(f=>[f.name,f.name+" · "+f.baseXP+" XP base"]);
 const fermentationOptions=agingRecipeOptions("fermentation");
 const spiceOptions=agingRecipeOptions("spice");
 const recipeSummary=AGING_SHED_DATA.counts;
 const checkbox=(id,label,checked)=>'<label class="field"><span>'+esc(label)+'</span><input type="checkbox" id="'+id+'" '+(checked?"checked":"")+'></label>';
 return card("Aging Rack · añejamiento de peces",
  '<p>Calcula XP añejada, coste de peces y sal, duración, probabilidad de Prime Aged y resultado económico. Los efectos se pueden importar del perfil o modificar como escenario. Costes e ingresos usan únicamente el mercado P2P de AlarmaSFL.</p>'+
  '<div class="grid grid-auto">'+
   metric("Nivel Aging Shed",fmt(level),"Capacidad: "+level+" slots")+
   metric("Slots ocupados",fmt(agingQueueStats(agingQueue,level).occupied),"Aging Rack")+
   metric("Listos para recoger",fmt(agingQueueStats(agingQueue,level).ready),"Liberan espacio al recogerlos")+
   metric("Slots libres después de recoger",fmt(agingQueueStats(agingQueue,level).freeAfterCollect),"Capacidad menos trabajos en proceso")+
   metric("Peces catalogados",fmt(AGING_SHED_DATA.fish.length),"XP oficial del juego")+
   metric("Prime Aged base",fmt(AGING_SHED_DATA.formulas.primeAgedBaseChance*100)+"%","Antes de skills y coleccionables")+
  '</div><h4>Cola actual</h4>'+agingQueuePanel(agingQueue,"aging")+'<div class="toolbar">'+
   selectField("Pez","agingFish",fishOptions,"Anchovy")+
   field("Lotes","agingBatches","1","1","number")+
   selectField("Ager · rango","agingAger",agingRankOptions(),String(rank("Ager","sfl_aging_ager")))+
   selectField("Speedy Aging · rango","agingSpeed",agingRankOptions(),String(rank("Speedy Aging","sfl_aging_speed")))+
   selectField("Fish Smoking · rango","agingSmoking",agingRankOptions(),String(rank("Fish Smoking","sfl_aging_smoking")))+
   field("Salt Sculpture · nivel","agingSculpture","0",String(sculpture),"number")+
  '</div><div class="toolbar">'+
   checkbox("agingWingedVase","Winged Vase colocado",winged)+
   checkbox("agingFishTrap","Fish Trap activo",trap)+
   checkbox("agingSurferHair","Surfer Hair activo",surfer)+
  '</div>'+actionButton("Calcular añejamiento","aging-rack-calc","btn btn-primary")+'<div id="agingRackResult"></div>')+
 card("Fermentation Rack · recetas y cebos",
  '<p>Incluye encurtidos, extracción instantánea de sal, fermentación de cebos con pescado aged/prime, productos de invernadero y compost. Las recetas retiradas se mantienen en el catálogo histórico, pero no aparecen como iniciables.</p>'+
  '<div class="grid grid-auto">'+
   metric("Recetas iniciables",fmt(recipeSummary.fermentationStartable),"Incluye variantes aged y prime")+
   metric("Recetas históricas",fmt(recipeSummary.fermentationLegacy),"Solo para trabajos/inventario antiguo")+
   metric("Capacidad de slots",fmt(level),"Nivel de Aging Shed")+
   metric("Trabajos en proceso",fmt(agingQueueStats(fermentationQueue,level).running),"Fermentation Rack")+
   metric("Listos para recoger",fmt(agingQueueStats(fermentationQueue,level).ready),"Liberan espacio al recogerlos")+
   metric("Slots libres después de recoger",fmt(agingQueueStats(fermentationQueue,level).freeAfterCollect),"")+
  '</div><h4>Cola actual</h4>'+agingQueuePanel(fermentationQueue,"fermentation")+'<div class="toolbar">'+
   selectField("Receta","agingFermentationRecipe",fermentationOptions,fermentationOptions[0]?.[0])+
   field("Lotes","agingFermentationBatches","1","1","number")+
   selectField("Ager · rango","agingFermentationAger",agingRankOptions(),String(rank("Ager","sfl_aging_ager")))+
   selectField("Bacalhau · rango","agingBacalhau",agingRankOptions(),String(bacalhau))+
  '</div>'+checkbox("agingAstrolabe","Astrolabe colocado · probabilidad 15% de duplicar",astrolabe)+
  actionButton("Calcular receta P2P","aging-fermentation-calc","btn btn-primary")+'<div id="agingFermentationResult"></div>')+
 card("Spice Rack · sal y condimentos",
  '<p>Recetas iniciables oficiales. El simulador aplica Ager, Astrolabe y Salt Bottle Onesie como escenarios; el bonus de Refiner solo se aplica a Refined Salt.</p>'+
  '<div class="grid grid-auto">'+
   metric("Recetas iniciables",fmt(recipeSummary.spiceStartable),"Refined Salt, Salt Lick, Honey Treat, Truffle Seasoning")+
   metric("Recetas antiguas",fmt(recipeSummary.spiceLegacy),"Spice Base y Spiced Cheese no se pueden iniciar")+
   metric("Capacidad de slots",fmt(level),"Nivel de Aging Shed")+
   metric("Trabajos en proceso",fmt(agingQueueStats(spiceQueue,level).running),"Spice Rack")+
   metric("Listos para recoger",fmt(agingQueueStats(spiceQueue,level).ready),"Liberan espacio al recogerlos")+
   metric("Slots libres después de recoger",fmt(agingQueueStats(spiceQueue,level).freeAfterCollect),"")+
  '</div><h4>Cola actual</h4>'+agingQueuePanel(spiceQueue,"spice")+'<div class="toolbar">'+
   selectField("Receta","agingSpiceRecipe",spiceOptions,spiceOptions[0]?.[0])+
   field("Lotes","agingSpiceBatches","1","1","number")+
   selectField("Ager · rango","agingSpiceAger",agingRankOptions(),String(rank("Ager","sfl_aging_ager")))+
   selectField("Refiner · rango","agingSpiceRefiner",agingRankOptions(),String(refiner))+
  '</div>'+checkbox("agingSpiceAstrolabe","Astrolabe colocado",astrolabe)+
  checkbox("agingSaltBottle","Salt Bottle Onesie activo",readLocal("sfl_aging_salt_bottle",false)===true)+
  actionButton("Calcular receta P2P","aging-spice-calc","btn btn-primary")+'<div id="agingSpiceResult"></div>')+
 card("Catálogo de peces para Aging Rack",
  '<p>XP base y XP obtenida tras añejamiento normal o Prime Aged. El tiempo y el coste de sal son valores base; los escenarios de skills y coleccionables se calculan en el panel de arriba.</p>'+
  table(["Pez","Tier","XP base","XP Aged","XP Prime Aged","Sal base","Tiempo base"],AGING_SHED_DATA.fish.map(f=>[
   marketItemCell(f.name),f.tier,fmt(f.baseXP),fmt(f.agedXP),fmt(f.primeAgedXP),fmt(f.salt),agingDurationLabel(f.timeSeconds)
  ])));
}
function agingPage(){return agingBuildPage();}
async function loadAgingShedData(){
 if(AGING_SHED_DATA)return AGING_SHED_DATA;
 try{
  const response=await fetch("./data/aging-shed.json",{cache:"force-cache"});
  if(!response.ok)throw new Error("HTTP "+response.status);
  const data=await response.json();
  if(data.schema!=="alarmasfl-aging-shed-v1"||data.fish?.length!==38||
    data.fermentation?.startable?.length!==171||data.fermentation?.legacy?.length!==108||
    data.spiceRack?.startable?.length!==4||data.spiceRack?.legacy?.length!==2)
    throw new Error("Catálogo Aging Shed incompleto.");
  AGING_SHED_DATA=data;return data;
 }catch(error){console.warn("No se pudo cargar el catálogo Aging Shed:",error);return null;}
}
function agingOutputQuote(outputs){
 let gross=0,net=0,missingPrice=[],missingFee=[];
 for(const [name,qty] of Object.entries(outputs)){
  const price=marketPrice(name),fee=currentFee(name);
  if(price===null)missingPrice.push(name);else gross+=qty*price;
  if(price===null)continue;
  if(fee===null)missingFee.push(name);else net+=qty*price*(1-fee);
 }
 return {gross:missingPrice.length?null:gross,net:missingPrice.length||missingFee.length?null:net,missingPrice,missingFee};
}
function agingScenario(rankId,speedId,smokingId){
 const ager=Math.max(0,Math.min(3,Math.floor(number($("#"+rankId)?.value)||0)));
 const speed=Math.max(0,Math.min(3,Math.floor(number($("#"+speedId)?.value)||0)));
 const smoking=Math.max(0,Math.min(3,Math.floor(number($("#"+smokingId)?.value)||0)));
 return {ager,speed,smoking};
}
function bindAgingShed(){
 const checks=[
 ["agingWingedVase","sfl_aging_winged_vase"],["agingFishTrap","sfl_aging_fish_trap"],
 ["agingSurferHair","sfl_aging_surfer_hair"],["agingAstrolabe","sfl_aging_astrolabe"],
 ["agingSpiceAstrolabe","sfl_aging_astrolabe"],["agingSaltBottle","sfl_aging_salt_bottle"]
 ];
 for(const [id,key] of checks){const node=$("#"+id);if(node)node.addEventListener("change",()=>writeLocal(key,node.checked));}
 for(const [id,key] of [["agingSculpture","sfl_aging_salt_sculpture"]]){
  const node=$("#"+id);if(node)node.addEventListener("change",()=>writeLocal(key,node.value));
 }
 for(const [id,key] of [["agingAger","sfl_aging_ager"],["agingFermentationAger","sfl_aging_ager"],["agingSpiceAger","sfl_aging_ager"],
 ["agingSpeed","sfl_aging_speed"],["agingSmoking","sfl_aging_smoking"],["agingBacalhau","sfl_aging_bacalhau"],
 ["agingSpiceRefiner","sfl_aging_refiner"]]){
  const node=$("#"+id);if(node)node.addEventListener("change",()=>writeLocal(key,node.value));
 }
}

function factionWeekKey(date=new Date()){
 const source=FACTION_ECONOMY_DATA.competition.startDate,start=new Date(source+"T00:00:00Z");
 const day=Math.floor((Date.UTC(date.getUTCFullYear(),date.getUTCMonth(),date.getUTCDate())-start.getTime())/86400000);
 const offset=Math.floor(day/7);
 return {weekNumber:offset+1,start:new Date(start.getTime()+offset*7*86400000).toISOString().slice(0,10)};
}
function factionCurrentMarks(){
 const inventory=farmInventory();
 const fromInventory=Object.prototype.hasOwnProperty.call(inventory,"Mark")?inventoryAmount(inventory.Mark):null;
 const faction=farmObject()?.faction||{};
 return fromInventory??number(faction.marks??faction.currentMarks??faction.balance);
}
function factionWeeklyPrize(rank,bonus){
 const table=FACTION_ECONOMY_DATA?.competition?.weeklyPrizeTables?.[bonus?"bonus":"standard"];
 return table?.[String(rank)]||null;
}
function factionShopOptions(faction,type,search){
 const query=String(search||"").trim().toLowerCase();
 return (FACTION_ECONOMY_DATA?.shopItems||[]).filter(item=>
  (!faction||!item.faction||item.faction===faction)&&(!type||item.type===type)&&(!query||item.name.toLowerCase().includes(query)));
}
function factionPage(){
 if(!FACTION_ECONOMY_DATA)return card("Facciones",emptyState("Catálogo no disponible","No se pudo cargar la tienda y la tabla de recompensas oficiales."));
 const farm=farmObject(),week=factionWeekKey(),bonus=FACTION_ECONOMY_DATA.competition.bonusWeeks.includes(week.start);
 const marks=factionCurrentMarks(),faction=String(farm?.faction?.name??farm?.faction?.faction??farm?.factions?.active??"");
 const items=FACTION_ECONOMY_DATA.shopItems;
 const shopItems=items.filter(item=>!item.faction||!faction||item.faction===faction);
 const defaultItem=shopItems[0],rank=Math.max(1,Math.min(100,Math.floor(number(readLocal("sfl_faction_rank",1))||1)));
 const prize=factionWeeklyPrize(rank,bonus);
 const rewardText=prize?[
  prize.coins?fmt(prize.coins)+" Coins":null,
  prize.sfl?fmt(prize.sfl)+" SFL":null,
  ...Object.entries(prize.items||{}).map(([name,qty])=>fmt(qty)+" "+name)
 ].filter(Boolean).join(" + "):"Sin premio catalogado";
 return card("Facciones · marks y competición",
  '<p>La competición usa semanas UTC de siete días desde el calendario oficial. La tienda de Eldric se paga con Marks. Los premios se muestran por moneda y artículo, sin convertirlos a FLOWER.</p>'+
  '<div class="grid grid-auto">'+
   metric("Facción del perfil",faction?esc(faction):"No detectada","No se supone una facción")+
   metric("Marks actuales",marks===null?"No disponibles":fmt(marks),farm?"Inventario del perfil":"Saldo manual disponible")+
   metric("Semana",String(week.weekNumber),week.start+" · "+(bonus?"Semana bonus":"Semana normal"))+
   metric("Artículos",fmt(items.length),"Catálogo oficial de Eldric")+
  '</div>'+
  '<div class="toolbar">'+
   field("Marks actuales (manual si el perfil no los da)","marksCurrent","0",marks===null?"":String(marks),"number")+
   field("Marks por día","marksDaily","0",String(readLocal("sfl_faction_marks_daily",0)),"number")+
   field("Objetivo de Marks","marksTarget","0",String(readLocal("sfl_faction_marks_target",0)),"number")+
   field("Días de proyección","marksDays","7","7","number")+
   field("Puesto semanal","factionRank","1",String(rank),"number")+
  '</div>'+
  actionButton("Calcular proyección","faction-calc","btn btn-primary")+'<div id="factionResult"></div>')+
 card("Premio semanal por posición",
  '<div class="grid grid-auto">'+
   metric("Tipo de semana",bonus?"Bonus":"Normal",week.start)+
   metric("Puesto seleccionado",fmt(rank))+
   metric("Premio oficial",rewardText,"Coins, SFL y artículos separados")+
  '</div>'+
  '<p class="help">La tabla oficial cubre posiciones 1–100 y cambia en semanas bonus. No convierte Coins a FLOWER ni asigna precio a Keys.</p>'+
  table(["Puesto","Coins","SFL","Artículos"],[1,2,3,4,5,6,7,8,9,10,11,15,25,26,50,51,100].map(pos=>{
   const p=factionWeeklyPrize(pos,bonus);
   return [pos,fmt(p?.coins??0),fmt(p?.sfl??0),Object.entries(p?.items||{}).map(([name,qty])=>fmt(qty)+" "+name).join(" · ")];
  })))+
 card("Tienda de Eldric · catálogo oficial",
  '<div class="toolbar">'+
   selectField("Categoría","factionShopType",[["","Todas"],["collectible","Collectibles"],["wearable","Wearables"],["food","Comida"],["keys","Keys"]],"")+
   field("Buscar artículo","factionShopSearch","Nombre del artículo")+
  '</div>'+
  '<div id="factionShopRows">'+table(["Artículo","Tipo","Facción","Precio","Requisito","Límite"],shopItems.map(item=>[
   marketItemCell(item.name),item.type,item.faction||"General",fmt(item.price)+" Marks",item.requires||"—",item.limit===null?"Sin límite":fmt(item.limit)
  ]))+'</div>'+
  '<div class="toolbar">'+
   selectField("Artículo a planificar","factionShopItem",shopItems.map(item=>[item.name,item.name+" · "+fmt(item.price)+" Marks"]),defaultItem?.name)+
   field("Cantidad","factionShopQuantity","1","1","number")+
  '</div>'+
  actionButton("Calcular coste en Marks","faction-shop-calc","btn btn-primary")+'<div id="factionShopResult"></div>'+
  '<p class="help">Los requisitos adicionales se muestran como condiciones. La tienda no se filtra por una facción que el perfil no permita identificar.</p>')+
 card("Ranking global de Marks",
  '<p class="muted small">Los datos globales proceden de Community API y permanecen separados del saldo local y la tabla de recompensas.</p>'+
  actionButton("Cargar ranking de marks","load-marks-leaderboard","btn btn-soft")+'<div id="marksLeaderboard"></div>')+
 card("Registro manual de artículos",
  '<div class="toolbar">'+field("Artículo","factionItem","Nombre")+field("Precio en Marks","factionItemCost","0")+'</div>'+
  actionButton("Guardar artículo","faction-save-item","btn btn-soft")+'<div id="factionItems"></div>');
}
async function loadFactionEconomyData(){
 if(FACTION_ECONOMY_DATA)return FACTION_ECONOMY_DATA;
 try{
  const response=await fetch("./data/faction-economy.json",{cache:"force-cache"});
  if(!response.ok)throw new Error("HTTP "+response.status);
  const data=await response.json();
  if(data.schema!=="alarmasfl-faction-economy-v1"||data.shopItems?.length!==85||
   data.competition?.bonusWeeks?.length!==28||Object.keys(data.competition.weeklyPrizeTables?.standard||{}).length!==100||
   Object.keys(data.competition.weeklyPrizeTables?.bonus||{}).length!==100)
   throw new Error("Faction economy catalog incomplete.");
  FACTION_ECONOMY_DATA=data;return data;
 }catch(error){console.warn("No se pudo cargar la economía de facciones:",error);return null;}
}
function bindFactionEconomy(){
 for(const [id,key] of [["marksDaily","sfl_faction_marks_daily"],["marksTarget","sfl_faction_marks_target"],["factionRank","sfl_faction_rank"]]){
  const node=$("#"+id);if(node)node.addEventListener("change",()=>writeLocal(key,node.value));
 }
 for(const id of ["factionShopType","factionShopSearch"]){
  const node=$("#"+id);if(node)node.addEventListener(id==="factionShopSearch"?"input":"change",renderFactionShopRows);
 }
}
function renderFactionShopRows(){
 const host=$("#factionShopRows");if(!host||!FACTION_ECONOMY_DATA)return;
 const farm=farmObject(),faction=String(farm?.faction?.name??farm?.faction?.faction??farm?.factions?.active??"");
 const rows=factionShopOptions(faction,$("#factionShopType")?.value,$("#factionShopSearch")?.value);
 host.innerHTML=table(["Artículo","Tipo","Facción","Precio","Requisito","Límite"],rows.map(item=>[
  marketItemCell(item.name),item.type,item.faction||"General",fmt(item.price)+" Marks",item.requires||"—",item.limit===null?"Sin límite":fmt(item.limit)
 ]));
}

function inventoryCategoryLabel(name){
 const resourceCategory=resourceCategoryForItem(name);
 if(resourceCategory)return RESOURCE_CATEGORY_LABELS[resourceCategory]||"Otros recursos";
 const item=getMarketItem(name);
 return String(item?.collection||item?.category||"Otros objetos");
}
function inventoryPage(){
 const farm=farmObject();if(!farm)return card("Inventario",emptyState("Necesitas conectar una granja","Las páginas P2P funcionan sin perfil, pero el inventario necesita el Farm ID.",pageLink("overview","Conectar granja","btn btn-primary")));
 const inv=farmInventory();
 const items=Object.entries(inv).map(([name,raw])=>{
  const quantity=inventoryAmount(raw),unitPrice=marketPrice(name),feeRate=currentFee(name);
  const grossValue=unitPrice!==null?quantity*unitPrice:null,netValue=CORE.inventoryValue(quantity,unitPrice,feeRate);
  const replacement=inventoryReferenceValue("replacement",name),appraisal=inventoryReferenceValue("appraisal",name);
  const manualValue=appraisal!==null?quantity*appraisal:null,category=inventoryCategoryLabel(name);
  const decision=grossValue===null?(appraisal!==null?"Valor manual, sin venta P2P":"Sin cotización"):
   netValue===null?"Comisión desconocida":replacement===null?"Definir coste propio":netValue>replacement*quantity?"Comparar venta":"Conservar / usar";
  return {name,quantity,unitPrice,feeRate,grossValue,netValue,replacement,appraisal,manualValue,category,decision};
 });
 const priced=items.filter(item=>item.grossValue!==null),netPriced=items.filter(item=>item.netValue!==null),manuallyValued=items.filter(item=>item.manualValue!==null);
 const grossTotal=priced.reduce((sum,item)=>sum+item.grossValue,0),netTotal=netPriced.reduce((sum,item)=>sum+item.netValue,0);
 const manualTotal=manuallyValued.reduce((sum,item)=>sum+item.manualValue,0);
 const categoryNames=[...new Set(items.map(item=>item.category))].sort((a,b)=>a.localeCompare(b,"es"));
 const categoryOptions=[["all","Todas las categorías"],...categoryNames.map(category=>[category,category])];
 const rows=items.map(item=>{
  const costInput='<input class="inventory-cost-input" type="number" min="0" step="any" inputmode="decimal" data-inventory-cost="'+esc(item.name)+'" aria-label="Coste propio por unidad de '+esc(item.name)+'" placeholder="Sin definir" value="'+(item.replacement===null?"":String(item.replacement))+'">';
  const appraisalInput='<input class="inventory-appraisal-input" type="number" min="0" step="any" inputmode="decimal" data-inventory-appraisal="'+esc(item.name)+'" aria-label="Valor manual por unidad de '+esc(item.name)+'" placeholder="Sin valorar" value="'+(item.appraisal===null?"":String(item.appraisal))+'">';
  return [marketItemCell(item.name),esc(item.category),fmt(item.quantity),item.unitPrice===null?"Sin cotización":flower(item.unitPrice),
   item.unitPrice===null?"—":(marketFloor(item.name)===null?"—":fmt(marketFloor(item.name))),
   item.grossValue===null?"Sin cotización":flower(item.grossValue),item.netValue===null?"Pendiente":flower(item.netValue),
   costInput,appraisalInput,item.manualValue===null?"—":flower(item.manualValue),esc(item.decision)];
 });
 const coverage=items.length?priced.length+"/"+items.length:"0/0",netCoverage=items.length?netPriced.length+"/"+items.length:"0/0";
 const manualCoverage=items.length?manuallyValued.length+"/"+items.length:"0/0";
 const savedForFarm=state.snapshots.filter(snapshot=>String(snapshot?.farmId||"")===String(state.farmId||"")&&snapshot?.values&&typeof snapshot.values==="object").length;
 return card("Valor y decisión de inventario",
  '<p>El valor bruto usa la última venta P2P disponible; el valor neto descuenta la comisión solo cuando la isla, VIP y mejoras necesarias están verificadas. Los costes propios y las valoraciones manuales son datos que introduces tú: nunca se presentan como precios NPC ni como ventas confirmadas.</p>'+
  '<div class="grid grid-auto inventory-metrics">'+metric("Objetos registrados",fmt(items.length),"Perfil conectado")+
   metric("Valor bruto P2P conocido",flower(grossTotal),coverage+" con cotización P2P")+
   metric("Valor neto P2P conocido",flower(netTotal),netCoverage+" con comisión calculable")+
   metric("Valoración manual declarada",flower(manualTotal),manualCoverage+" objetos valorados por ti")+
   metric("Capturas de esta granja",fmt(savedForFarm),"Guardadas en este navegador")+'</div>'+
  '<div class="grid grid-auto inventory-controls">'+field("Buscar objeto","inventorySearch","Nombre del recurso o artículo","")+
   selectField("Categoría","inventoryCategory",categoryOptions,"all")+'</div>'+
  '<div class="page-actions">'+actionButton("Guardar captura actual","inventory-snapshot","btn btn-primary")+
   actionButton("Comparar con la última captura","inventory-compare","btn btn-soft")+
   actionButton("Exportar respaldo","inventory-export","btn btn-soft")+
   actionButton("Importar respaldo","inventory-import","btn")+
   '<input type="file" id="inventoryBackupFile" accept="application/json,.json" hidden></div>'+
  '<div id="inventoryCompare"></div><div id="inventoryHistory"></div><div id="inventoryTable">'+table(["Objeto","Categoría","Cantidad","Precio P2P","Floor","Valor bruto","Valor neto","Coste propio/unidad","Valor manual/unidad","Total manual","Orientación"],rows)+'</div>'+
  '<p class="help">La valoración manual es orientativa y no se suma al valor bruto/neto P2P. El respaldo exporta costes, valoraciones y capturas; las capturas solo se importan cuando coinciden con el Farm ID activo.</p>');
}

function financeDateKey(value=Date.now()){
 const d=new Date(value);if(Number.isNaN(d.getTime()))return new Date().toISOString().slice(0,10);
 return d.getFullYear()+"-"+String(d.getMonth()+1).padStart(2,"0")+"-"+String(d.getDate()).padStart(2,"0");
}
function captureFinanceSnapshot(){
 const farm=farmObject();if(!farm||!state.farmId)return null;
 const items=Object.entries(farmInventory()).map(([name,raw])=>{
  const quantity=inventoryAmount(raw),unitPrice=marketPrice(name),feeRate=currentFee(name);
  const grossValue=unitPrice!==null?quantity*unitPrice:null;
  const netValue=grossValue!==null&&feeRate!==null?grossValue*(1-feeRate):null;
  return {name,quantity,unitPrice,feeRate,grossValue,netValue};
 }).filter(x=>x.quantity>0);
 const priced=items.filter(x=>x.grossValue!==null),netPriced=items.filter(x=>x.netValue!==null);
 const snapshot={id:state.farmId+":"+Date.now(),farmId:state.farmId,date:financeDateKey(),capturedAt:Date.now(),
  grossPartial:priced.reduce((s,x)=>s+x.grossValue,0),netPartial:netPriced.reduce((s,x)=>s+x.netValue,0),
  itemCount:items.length,pricedCount:priced.length,netPricedCount:netPriced.length,
  grossComplete:priced.length===items.length,netComplete:netPriced.length===items.length,items};
 state.financeSnapshots.push(snapshot);state.financeSnapshots=state.financeSnapshots.slice(-1000);
 store("sfl_finance_snapshots",state.financeSnapshots);return snapshot;
}


function normalizeMarketplaceProfile(data){return CORE.normalizeMarketplaceProfile(data,state.farmId);}

async function loadMarketplaceProfile(force=false){
 if(!state.farmId){showToast("Conecta primero tu granja para consultar su perfil de mercado.");return;}
 if(state.marketplaceProfileLoading)return;
 if(!force&&state.marketplaceProfile&&Date.now()-state.marketplaceProfileUpdatedAt<5*60*1000){renderIfCurrent(["finance"]);return;}
 state.marketplaceProfileLoading=true;
 const host=$("#financeMarketProfile");if(host)host.innerHTML='<p class="loading">Consultando historial, actividad y contrapartes…</p>';
 try{
  const data=await api("/v1/community-data?type=marketplaceProfile&farmId="+encodeURIComponent(state.farmId));
  const profile=normalizeMarketplaceProfile(data);
  if(profile.farmId!==String(state.farmId))throw new Error("El perfil recibido no coincide con el Farm ID conectado.");
  state.marketplaceProfile=data;state.marketplaceProfileUpdatedAt=Date.now();
  const merged=new Map(state.profileTrades.map(tx=>[tx.id,tx]));
  profile.trades.forEach(tx=>merged.set(tx.id,tx));
  state.profileTrades=[...merged.values()].sort((a,b)=>Number(a.at||0)-Number(b.at||0)).slice(-10000);
  const snapshot={
   id:state.farmId+":"+state.marketplaceProfileUpdatedAt,
   farmId:String(state.farmId),capturedAt:state.marketplaceProfileUpdatedAt,
   date:financeDateKey(state.marketplaceProfileUpdatedAt),
   username:String(profile.username||""),
   level:number(profile.level),ascension:number(profile.ascension),
   totalTrades:profile.totalTrades,profit:profile.profit,
   weeklyFlowerSpent:profile.weeklyFlowerSpent,
   weeklyFlowerEarned:profile.weeklyFlowerEarned,
   friendsCount:profile.friends.length,listingsCount:profile.listings.length,offersCount:profile.offers.length
  };
  const last=state.profileSnapshots[state.profileSnapshots.length-1];
  if(!last||last.farmId!==snapshot.farmId||snapshot.capturedAt-Number(last.capturedAt||0)>=10*60*1000)state.profileSnapshots.push(snapshot);
  state.profileSnapshots=state.profileSnapshots.slice(-1000);
  store("sfl_marketplace_profile",data);
  writeLocal("sfl_marketplace_profile_updated",state.marketplaceProfileUpdatedAt);
  store("sfl_finance_profile_trades",state.profileTrades);
  store("sfl_finance_profile_snapshots",state.profileSnapshots);
  addAudit("Finanzas","Sincronización del perfil P2P",["Farm ID: "+state.farmId],
   ["GET /v1/community-data?type=marketplaceProfile&farmId={id}","Proxy del Worker propio de AlarmaSFL; la clave Community API permanece en el servidor."],
   "Perfil de mercado recibido: "+profile.trades.length+" operaciones históricas, "+profile.friends.length+" contrapartes.",[]);
  setStatus("Perfil de mercado actualizado","ok");showToast("Historial de mercado sincronizado.");renderIfCurrent(["finance"]);
 }catch(error){
  setStatus("Perfil P2P sin actualizar","warn");
  showToast("No se pudo sincronizar el perfil P2P: "+error.message);
  if(host)host.innerHTML=note("Se conserva la última respuesta local, si existía. Error: "+esc(error.message),"red");
 }finally{state.marketplaceProfileLoading=false;}
}
function marketplaceProfilePanel(){
 const rawData=state.marketplaceProfile;
 if(!rawData){
  return card("Actividad de mercado de tu granja",
   '<p>La Community API oficial puede proporcionar estadísticas de mercado, últimas ventas, ofertas abiertas y contrapartes.</p>'+
   '<p class="help">La consulta pasa por el Worker propio de AlarmaSFL; la clave permanece en el servidor.</p>'+
   (state.farmId?actionButton("Sincronizar actividad P2P","load-marketplace-profile","btn btn-primary"):emptyState("Conecta una granja","Después podrás consultar su perfil de mercado."))+
   '<div id="financeMarketProfile"></div>');
 }
 let profile;
 try{profile=normalizeMarketplaceProfile(rawData);}catch(error){return card("Actividad de mercado",note(esc(error.message),"red"));}
 const fmtMaybe=value=>value===null||value===undefined?"—":fmt(value);
 const flowerMaybe=value=>value===null||value===undefined?"—":flower(value);
 const friendRows=profile.friends.slice().sort((a,b)=>Number(b.trades||0)-Number(a.trades||0)).slice(0,50).map(friend=>[
  esc(friend.username||"Jugador "+friend.id),fmt(friend.trades),esc(String(friend.id||"—"))
 ]);
 const listings=profile.listings.slice(0,100).map(listing=>[
  esc(listing.listedBy?.username||"—"),esc(listing.type||"—"),fmt(listing.quantity),
  flowerMaybe(listing.sfl),esc(timestamp(listing.listedAt))
 ]);
 const offers=profile.offers.slice(0,100).map(offer=>[
  esc(offer.offeredBy?.username||"—"),esc(offer.type||"—"),fmt(offer.quantity),
  flowerMaybe(offer.sfl),esc(timestamp(offer.offeredAt))
 ]);
 const sales=profile.trades.slice().sort((a,b)=>Number(b.at||0)-Number(a.at||0));
 const saleRows=sales.slice(0,150).map(tx=>[
  esc(tx.date||"—"),tx.type==="sell"?"Venta":tx.type==="buy"?"Compra":"Actividad",
  esc(tx.item),fmtMaybe(tx.quantity),flowerMaybe(tx.unitPrice),
  flowerMaybe(tx.total),esc(tx.counterparty||"—"),esc(tx.source||"—")
 ]);
 const snaps=state.profileSnapshots.filter(x=>x.farmId===String(state.farmId)).slice().sort((a,b)=>Number(b.capturedAt)-Number(a.capturedAt));
 const snapRows=snaps.slice(0,100).map(s=>[
  esc(timestamp(s.capturedAt)),esc(s.username||"—"),fmtMaybe(s.totalTrades),
  flowerMaybe(s.profit),flowerMaybe(s.weeklyFlowerSpent),flowerMaybe(s.weeklyFlowerEarned)
 ]);
 const raw=JSON.stringify(rawData,null,2);
 return card("Actividad de mercado de tu granja",
  '<div class="grid grid-auto">'+
   metric("Total de operaciones",fmtMaybe(profile.totalTrades),"Contador de toda la vida de la granja")+
   metric("Profit informado",flowerMaybe(profile.profit),"Valor que informa el perfil oficial")+
   metric("FLOWER gastado · 7 días",flowerMaybe(profile.weeklyFlowerSpent),"Dato oficial del perfil")+
   metric("FLOWER ganado · 7 días",flowerMaybe(profile.weeklyFlowerEarned),"Dato oficial del perfil")+
   metric("Contrapartes",fmt(profile.friends.length),"Socios de trading")+
   metric("Ofertas / anuncios",fmt(profile.offers.length)+" / "+fmt(profile.listings.length),"Actividad abierta actual")+
  '</div>'+
  '<p class="help">'+esc(profile.username||"Granja "+profile.farmId)+' · Nivel '+esc(String(profile.level??"—"))+
   ' · Ascensión '+esc(String(profile.ascension??"—"))+' · Actualizado '+esc(timestamp(state.marketplaceProfileUpdatedAt))+'</p>'+
  actionButton("Actualizar actividad P2P","load-marketplace-profile","btn btn-soft")+
  '<div id="financeMarketProfile">'+
   card("Historial de operaciones completadas",table(["Fecha","Tipo","Objeto","Cantidad","FLOWER/u","Total FLOWER","Contraparte","Origen"],saleRows,"La API no devolvió ventas en el historial."))+
   card("Contrapartes principales",table(["Jugador","Operaciones","Farm ID"],friendRows,"El perfil no informó contrapartes."))+
   card("Anuncios abiertos",table(["Vendedor","Tipo","Cantidad","FLOWER","Fecha"],listings,"No hay anuncios abiertos."))+
   card("Ofertas abiertas",table(["Jugador","Tipo","Cantidad","FLOWER","Fecha"],offers,"No hay ofertas abiertas."))+
   card("Historial guardado por AlarmaSFL",'<p>Se conserva una instantánea del perfil en cada sincronización (con un intervalo mínimo de 10 minutos), para mantener evolución aunque la API actualice solo el estado reciente.</p>'+
    table(["Captura","Granja","Operaciones","Profit","Gastado 7d","Ganado 7d"],snapRows,"Todavía no hay capturas guardadas."))+
   '<details class="details"><summary>Respuesta íntegra recibida de la Community API</summary><pre class="api-debug">'+esc(raw.slice(0,30000))+(raw.length>30000?"\n… respuesta recortada a 30.000 caracteres":"")+'</pre></details>'+
  '</div>');
}

function financePage(){
 const farmId=String(state.farmId||"");
 const official=state.profileTrades.filter(x=>!farmId||String(x.farmId)===farmId);
 const manual=state.financeTransactions.filter(x=>!x.farmId||!farmId||String(x.farmId)===farmId);
 const txs=[...official,...manual].sort((a,b)=>String(b.date).localeCompare(String(a.date))||Number(b.at)-Number(a.at));
 // Only manual entries carry a user-entered commission. Official API totals stay as reported.
 const buys=manual.filter(x=>x.type==="buy"),sales=manual.filter(x=>x.type==="sell");
 const spent=buys.reduce((s,x)=>s+Number(x.total||0),0);
 const known=sales.filter(x=>x.feeRate!==null&&x.feeRate!==undefined);
 const netSales=known.reduce((s,x)=>s+Number(x.total||0)*(1-Number(x.feeRate)),0);
 const missingFees=sales.length-known.length,realized=missingFees?null:netSales-spent;
 const snaps=state.financeSnapshots.filter(x=>!farmId||x.farmId===farmId).sort((a,b)=>Number(b.capturedAt)-Number(a.capturedAt));
 const last=snaps[0],prev=snaps[1],delta=last&&prev&&last.netComplete&&prev.netComplete?last.netPartial-prev.netPartial:null;
 const profileData=state.marketplaceProfile?normalizeMarketplaceProfile(state.marketplaceProfile):null;
 const days=new Map();
 txs.forEach(tx=>{
  const day=String(tx.date||financeDateKey(tx.at)),r=days.get(day)||{day,buy:0,sell:0,unknown:0,count:0};
  const total=Number(tx.total||0);
  if(tx.type==="buy")r.buy+=total;
  else if(tx.type==="sell")r.sell+=total;
  else r.unknown++;
  r.count++;days.set(day,r);
 });
 const dayRows=[...days.values()].sort((a,b)=>b.day.localeCompare(a.day)).slice(0,90).map(r=>[
  esc(r.day),fmt(r.count),flower(r.buy),flower(r.sell),fmt(r.unknown),r.unknown?"Incluye actividad sin dirección confirmada":flower(r.sell-r.buy)
 ]);
 const people=new Map();
 txs.filter(x=>x.counterparty&&x.counterparty!=="—").forEach(tx=>{
  const r=people.get(tx.counterparty)||{name:tx.counterparty,buy:0,sell:0,count:0};
  if(tx.type==="buy")r.buy+=Number(tx.total||0);else if(tx.type==="sell")r.sell+=Number(tx.total||0);
  r.count++;people.set(tx.counterparty,r);
 });
 const peopleRows=[...people.values()].sort((a,b)=>(b.buy+b.sell)-(a.buy+a.sell)).slice(0,30).map(r=>[
  esc(r.name),fmt(r.count),flower(r.buy),flower(r.sell),flower(r.buy+r.sell)
 ]);
 const txRows=txs.slice(0,200).map(tx=>{
  const p=marketPrice(tx.item),change=p!==null&&number(tx.unitPrice)!==null?p-Number(tx.unitPrice):null,total=Number(tx.total||0);
  const flow=tx.type==="buy"?flower(-total):tx.type==="sell"?
   (tx.source==="manual"?(tx.feeRate===null||tx.feeRate===undefined?flower(total)+" bruto":flower(total*(1-Number(tx.feeRate)))):flower(total)+" · API"):
   flower(total);
  const origin=tx.source==="manual"?"Manual":"Community API";
  return [esc(tx.date||"—"),tx.type==="buy"?"Compra":tx.type==="sell"?"Venta":"Actividad",esc(tx.item),fmt(tx.quantity),number(tx.unitPrice)===null?"—":flower(tx.unitPrice),flow,
   esc(tx.counterparty||"—"),origin,change===null?"—":(change>=0?"+":"")+flower(change)+"/u",
   tx.source==="manual"?'<button class="btn btn-sm btn-danger" type="button" data-finance-delete="'+esc(tx.id)+'">Eliminar</button>':"—"];
 });
 const snapRows=snaps.slice(0,60).map(s=>[
  esc(s.date+" "+new Date(s.capturedAt).toLocaleTimeString("es-ES")),fmt(s.itemCount),fmt(s.pricedCount)+"/"+fmt(s.itemCount),
  s.grossComplete?flower(s.grossPartial):flower(s.grossPartial)+" · parcial",
  s.netComplete?flower(s.netPartial):flower(s.netPartial)+" · parcial"
 ]);
 return '<div class="grid grid-auto">'+
  metric("Operaciones registradas por API",fmt(official.length),"Historial de operaciones completadas")+
  metric("FLOWER ganado · 7 días",profileData&&profileData.weeklyFlowerEarned!==null?flower(profileData.weeklyFlowerEarned):"—","Contador oficial del perfil")+
  metric("FLOWER gastado · 7 días",profileData&&profileData.weeklyFlowerSpent!==null?flower(profileData.weeklyFlowerSpent):"—","Contador oficial del perfil")+
  metric("Profit informado",profileData&&profileData.profit!==null?flower(profileData.profit):"—","Contador oficial de la granja")+
  metric("Balance del libro manual",realized===null?"Pendiente":flower(realized),"Solo compras/ventas introducidas manualmente")+
  metric("Valor de inventario",last?(last.netComplete?flower(last.netPartial):flower(last.netPartial)+" · parcial"):"—",last?last.netPricedCount+"/"+last.itemCount+" tipos valorados":"Conecta granja y mercado")+
 '</div>'+
 (delta===null?"":'<div class="note">Variación de la valoración neta del inventario frente a la captura anterior: <b>'+(delta>=0?"+":"")+flower(delta)+'</b>. No equivale a beneficio realizado.</div>')+
 card("Registrar operación P2P",
  '<p>El perfil oficial aporta estadísticas y las operaciones que expone la Community API. Este libro manual sirve para registrar transacciones que no aparezcan en el historial recibido. Los balances manuales no mezclan cifras oficiales con comisiones desconocidas.</p>'+
  '<div class="grid grid-auto">'+selectField("Tipo","financeType",[["buy","Compra"],["sell","Venta"]],"buy")+
   field("Objeto","financeItem","Nombre")+field("Cantidad","financeQty","0","1","number")+
   field("Precio unitario FLOWER","financeUnitPrice","0","","number")+field("Contraparte (opcional)","financeCounterparty","Jugador")+
   field("Fecha","financeDate","",financeDateKey(),"date")+field("Comisión de venta (%)","financeFee","Vacío = detectar por granja","","number")+
   field("Nota (opcional)","financeNote","Detalle")+'</div><div class="page-actions">'+
   actionButton("Guardar operación","finance-add","btn btn-primary")+actionButton("Exportar","finance-export","btn btn-soft")+
   actionButton("Importar","finance-import","btn")+'<input type="file" id="financeFile" accept="application/json,.json" hidden></div>')+
 card("Historial de operaciones",table(["Fecha","Tipo","Objeto","Cantidad","Precio/u","FLOWER","Contraparte","Fuente","Cambio vs hoy",""],txRows,"Sincroniza el perfil P2P o registra una operación."))+
 card("Resumen diario",table(["Día","Operaciones","Compras","Ventas","Actividad sin dirección","Balance de volumen"],dayRows,"No hay movimientos registrados."))+
 card("Contrapartes",table(["Jugador","Operaciones","Compras","Ventas","Volumen bruto"],peopleRows,"El perfil P2P aún no tiene contrapartes."))+
 card("Historial de cartera",'<p>Se guarda una valoración local de inventario por cada actualización disponible. Los totales parciales excluyen objetos sin precio o comisión verificable.</p>'+
  table(["Captura","Tipos","Precios","Valor bruto","Valor neto"],snapRows,"Conecta una granja y actualiza los precios para generar la primera captura."))+
 note("Las cifras semanales, el profit y el número de trades vienen directamente del perfil oficial. Las instantáneas propias se conservan entre visitas; las operaciones manuales siguen separadas de las oficiales.")+
 marketplaceProfilePanel();
}

function simulatorFarmSkillRank(skill){
 const raw=farmObject()?.bumpkin?.skills?.[skill.name];
 const parsed=number(raw?.level??raw?.rank??raw);
 const fallback=number(state.skillRanks?.[skill.name]);
 return Math.max(0,Math.min(Number(skill.maxLevel||3),Math.floor(parsed??fallback??0)));
}
function simulatorRankEffect(skill,rank){
 if(rank<=0)return null;
 const idx=rank-1;
 if(Array.isArray(skill.rankEffects))return skill.rankEffects[idx]??null;
 if(skill.rankFields&&typeof skill.rankFields==="object"){
  const fields={};
  for(const [key,values] of Object.entries(skill.rankFields)){
   if(Array.isArray(values))fields[key]=values[idx]??null;
  }
  return Object.keys(fields).length?fields:null;
 }
 return null;
}
function simulatorProfileSkills(tree){
 const catalog=state.skillCatalog;
 if(!catalog?.skills)return [];
 return catalog.skills.filter(skill=>tree==="all"||skill.tree===tree).map(skill=>{
  const rank=simulatorFarmSkillRank(skill);
  return {...skill,profileRank:rank,profileEffect:simulatorRankEffect(skill,rank)};
 }).filter(skill=>skill.profileRank>0);
}
function simulatorEffectGroups(skills){
 const groups={};
 for(const skill of skills){
  const kind=skill.effectKind||"unknown";
  (groups[kind]||(groups[kind]=[])).push(skill);
 }
 return Object.entries(groups).map(([kind,rows])=>({
  kind,count:rows.length,names:rows.map(skill=>skill.name),values:rows.map(skill=>skill.profileEffect)
 }));
}
function simulatorSkillEffectText(skill){
 const value=skill.profileEffect;
 if(value===null||value===undefined)return "Sin valor numérico por rango";
 if(typeof value==="object")return Object.entries(value).map(([key,v])=>key+": "+String(v)).join(" · ");
 return String(value);
}
function simulatorProfileSkillPanel(){
 const catalog=state.skillCatalog,farm=farmObject();
 if(!catalog)return card("Skills activas del perfil",note("El catálogo oficial de Skills no está disponible."));
 const tree=String(readLocal("sfl_sim_skill_tree","all"));
 const selected=simulatorProfileSkills(tree),groups=simulatorEffectGroups(selected);
 const detected=selected.length;
 const profileSkills=farm?.bumpkin?.skills||{};
 const manual=selected.filter(skill=>profileSkills[skill.name]===undefined&&number(state.skillRanks?.[skill.name])>0).length;
 const rows=selected.map(skill=>[
  esc(skill.name),esc(skill.tree),fmt(skill.profileRank)+"/"+fmt(skill.maxLevel),
  esc(skill.effectKind||"Sin tipo"),esc(simulatorSkillEffectText(skill)),
  esc(skill.description||"—"),esc(skill.debuff||"—"),
  skill.disabled?tag("Deshabilitada","warn"):skill.power?tag("Power/cooldown"):tag("Activa")
 ]);
 const summaries=groups.map(group=>[
  esc(group.kind),fmt(group.count),esc(group.names.join(", ")),
  esc(group.values.map(value=>typeof value==="object"?JSON.stringify(value):String(value)).join(" · "))
 ]);
 const options=[["all","Todos los árboles"],...(catalog.categories||[]).map(name=>[name,skillTreeName(name)])];
 return card("Skills y efectos detectados del perfil",
  '<p>Se leen los rangos actuales del perfil (bumpkin.skills). Los valores de rankEffects/rankFields proceden del catálogo oficial. Se agrupan por tipo de efecto, pero no se combinan entre categorías ni se convierten en un único multiplicador cuando el alcance depende de cultivos, edificios, objetos colocados o cooldowns.</p>'+
  '<div class="toolbar">'+selectField("Árbol de Skills","simSkillTree",options,tree)+'</div>'+
  '<div class="grid grid-auto">'+
   metric("Skills con rango",fmt(detected),"Árbol seleccionado")+
   metric("Tipos de efecto",fmt(groups.length),"Agrupaciones detectadas")+
   metric("Rangos de build local",fmt(manual),"Respaldo si el perfil no los expone")+
  '</div>'+
  (summaries.length?table(["Tipo de efecto","Skills","Nombres","Valores por rango"],summaries):note("No se han detectado Skills activas para este árbol."))+
  (rows.length?table(["Skill","Árbol","Rango","EffectKind","Valor del rango","Descripción oficial","Debuff","Estado"],rows):"")+
  '<p class="help">Los efectos especiales (AOE, dropChance, yieldWithDebuff, cooldown, requisitos y condiciones contextuales) se muestran como referencia, no se aplican automáticamente al ROI hasta modelar sus condiciones. Los valores numéricos no representan stacking universal.</p>');
}
function bindSimulatorSkills(){
 const select=$("#simSkillTree");
 if(select)select.addEventListener("change",()=>{writeLocal("sfl_sim_skill_tree",select.value);render();});
}
function simulatorPage(){
  const autoFee=currentFee(null),savedFee=number(readLocal("sfl_sim_fee_percent",null));
  const feePercent=savedFee===null?(autoFee===null?10:autoFee*100):savedFee;
  return card("Simulador ROI · NFTs, skills y mejoras","<p>Calcula cuánto FLOWER adicional produce una mejora, descuenta la comisión de venta y estima cuándo recuperas la inversión. Introduce el multiplicador final validado: no se suman boosts incompatibles ni efectos contextuales automáticamente.</p>"+
  '<div class="grid grid-auto">'+field("Producción base bruta / día","simBase","FLOWER antes de la mejora",readLocal("sfl_sim_base","0"),"number")+field("Multiplicador actual","simCurrent","1",readLocal("sfl_sim_current","1"),"number")+field("Multiplicador con mejora","simNext","1",readLocal("sfl_sim_next","1"),"number")+field("Compra P2P (FLOWER)","simCost","0",readLocal("sfl_sim_cost","0"),"number")+field("Reventa P2P bruta (FLOWER)","simResale","0",readLocal("sfl_sim_resale","0"),"number")+field("Uso previsto (días)","simDays","30",readLocal("sfl_sim_days","30"),"number")+field("Comisión P2P (%)","simFee","10",String(feePercent),"number")+'</div>'+
  '<p class="help">Comisión sugerida según el perfil actual: '+(autoFee===null?"no disponible":fmt(autoFee*100)+"%")+'. Puedes editarla para el tipo de objeto; se aplica a la producción incremental vendida y al valor de reventa.</p>'+
  actionButton("Calcular ROI real","simulator-calc","btn btn-primary")+'<div id="simulatorResult"></div>'+
  card("Efectos que puedes registrar",'<div class="toolbar">'+field("NFT / wearable / skill / edificio","boostName","Nombre") +field("Efecto validado","boostEffect","p. ej. +10%")+'</div>'+actionButton("Guardar efecto","boost-save","btn btn-soft")+'<div id="boostSaved"></div>')+
  simulatorProfileSkillPanel());
}
async function loadSkillCatalog(){
 if(state.skillCatalog)return state.skillCatalog;
 try{
  const response=await fetch("./data/bumpkin-skills.json",{cache:"force-cache"});
  if(!response.ok)throw new Error("No se pudo cargar el catálogo oficial de skills (HTTP "+response.status+").");
  const catalog=await response.json();
  if(catalog.schema!=="alarmasfl-official-bumpkin-skills-v1"||!Array.isArray(catalog.skills)||catalog.skills.length<100)throw new Error("El catálogo de skills no superó la validación.");
  state.skillCatalog=catalog;
  return catalog;
 }catch(error){console.warn("Catálogo de skills no disponible:",error);return null;}
}
function skillTreeName(name){
 const map={"Crops":"Cultivos","Fruit Patch":"Parcela de frutas","Trees":"Árboles","Fishing":"Pesca","Animals":"Animales","Greenhouse":"Invernadero","Mining":"Minería","Cooking":"Cocina","Bees & Flowers":"Abejas y flores","Machinery":"Maquinaria","Compost":"Compost","Aging":"Aging Shed","Cave":"Cueva"};
 return map[name]||name;
}
function skillIslandName(name){
 return ({all:"Todas las islas",basic:"Granja básica",spring:"Isla de primavera",desert:"Desierto"})[name]||name;
}
function skillPlanStatus(){
 return CORE.skillPlanSummary(state.skillCatalog,state.skillRanks,state.skillTotalPoints,state.skillShards);
}
function skillViewSwitch(){
 const view=state.skillView==="compare"?"compare":"plan";
 return '<div class="skill-view-switch" role="group" aria-label="Vista del planificador de skills">'+
  '<button type="button" class="btn '+(view==="plan"?"btn-primary":"btn-soft")+'" data-skill-view="plan" aria-pressed="'+(view==="plan")+'">Planificador</button>'+
  '<button type="button" class="btn '+(view==="compare"?"btn-primary":"btn-soft")+'" data-skill-view="compare" aria-pressed="'+(view==="compare")+'">Comparar builds</button>'+
 '</div>';
}
function skillComparePage(catalog){
 const slots=Array.isArray(state.skillSlots)?state.skillSlots:Array(5).fill(null);
 const saved=slots.map((slot,index)=>slot?{
  value:"slot:"+index,label:String(slot.name||"Ranura "+(index+1))+" · Ranura "+(index+1),
  ranks:slot.ranks&&typeof slot.ranks==="object"?slot.ranks:{},
  totalPoints:number(slot.totalPoints)??0,shards:number(slot.shards)??0
 }:null).filter(Boolean);
 const sources=[{value:"current",label:"Build actual",ranks:state.skillRanks,totalPoints:state.skillTotalPoints,shards:state.skillShards},...saved];
 const byId=new Map(sources.map(source=>[source.value,source]));
 let leftId=byId.has(state.skillCompareLeft)?state.skillCompareLeft:"current";
 let rightId=byId.has(state.skillCompareRight)&&state.skillCompareRight!==leftId?state.skillCompareRight:(sources.find(source=>source.value!==leftId)?.value||"current");
 if(leftId===rightId)leftId="current";
 state.skillCompareLeft=leftId;state.skillCompareRight=rightId;
 writeLocal("sfl_skill_compare_left",leftId);writeLocal("sfl_skill_compare_right",rightId);
 const left=byId.get(leftId)||sources[0],right=byId.get(rightId)||sources[1]||sources[0];
 const summaryA=CORE.skillPlanSummary(catalog,left.ranks,left.totalPoints,left.shards);
 const summaryB=CORE.skillPlanSummary(catalog,right.ranks,right.totalPoints,right.shards);
 const island=state.skillIsland,tree=state.skillTree,search=String(state.skillSearch||"").toLowerCase();
 const differenceRows=catalog.skills.filter(skill=>(island==="all"||skill.island===island)&&(tree==="all"||skill.tree===tree)&&
  (!search||(skill.name+" "+skill.description+" "+skill.debuff).toLowerCase().includes(search))).map(skill=>{
   const rankA=Math.max(0,Math.min(Number(skill.maxLevel||1),Math.floor(number(left.ranks?.[skill.name])??0)));
   const rankB=Math.max(0,Math.min(Number(skill.maxLevel||1),Math.floor(number(right.ranks?.[skill.name])??0)));
   if(rankA===rankB)return null;
   const delta=rankB-rankA;
   return [esc(skill.name),esc(skillTreeName(skill.tree)),rankA+"/"+skill.maxLevel,rankB+"/"+skill.maxLevel,
    '<span class="skill-rank-delta '+(delta>0?"rank-increase":"rank-decrease")+'">'+(delta>0?"+":"")+delta+'</span>',
    esc(skill.description||"Descripción pendiente.")];
  }).filter(Boolean);
 const buildCard=(label,source,summary)=>{
  const points=summary.totalPoints===null?fmt(summary.usedPoints)+" puntos usados · presupuesto sin indicar":fmt(summary.usedPoints)+" / "+fmt(summary.totalPoints)+" puntos";
  const shards=summary.availableShards===null?fmt(summary.usedShards)+" Shards usados · saldo sin indicar":fmt(summary.usedShards)+" / "+fmt(summary.usedShards+summary.availableShards)+" Shards";
  const status=summary.errors.length?tag("Revisar build","warn"):tag("Sin conflictos detectados","good");
  return '<article class="skill-compare-build"><div class="metric-label">'+label+'</div><h3>'+esc(source.label)+'</h3>'+status+
   '<div class="skill-compare-build-stats"><span><strong>'+fmt(summary.selected.length)+'</strong> skills</span><span><strong>'+fmt(summary.usedPoints)+'</strong> puntos usados</span><span><strong>'+fmt(summary.usedShards)+'</strong> Shards usados</span></div>'+
   '<p class="help">'+points+' · '+shards+'</p>'+
   (summary.errors.length?'<ul class="skill-compare-errors">'+summary.errors.map(error=>'<li>'+esc(error)+'</li>').join("")+'</ul>':'')+
  '</article>';
 };
 const filters='<div class="grid grid-auto">'+selectField("Isla","skillIsland",[['all','Todas las islas'],['basic','Granja básica'],['spring','Isla de primavera'],['desert','Desierto']],state.skillIsland)+
  selectField("Árbol","skillTree",[['all','Todos los árboles'],...catalog.categories.map(name=>[name,skillTreeName(name)])],state.skillTree)+
  field("Buscar skill","skillSearch","Nombre o efecto",state.skillSearch)+'</div>';
 return skillViewSwitch()+
  card("Elegir builds para comparar",
   '<div class="skill-compare-selectors">'+
    selectField("Build A","skillCompareLeft",sources.map(source=>[source.value,source.label]),leftId)+
    '<span class="skill-compare-versus" aria-hidden="true">VS</span>'+
    selectField("Build B","skillCompareRight",sources.map(source=>[source.value,source.label]),rightId)+
   '</div>'+
   '<p class="help">Compara la build actual con cualquiera de tus cinco ranuras guardadas. Los cálculos respetan los puntos por tier, los rangos y los Ascension Shards.</p>'+
   filters)+
  '<div class="skill-compare-grid">'+buildCard("BUILD A",left,summaryA)+buildCard("BUILD B",right,summaryB)+'</div>'+
  '<div class="grid grid-auto">'+
   metric("Skills diferentes",fmt(differenceRows.length),"Cambios entre A y B")+
   metric("Diferencia de puntos",((summaryB.usedPoints-summaryA.usedPoints)>0?"+":"")+fmt(summaryB.usedPoints-summaryA.usedPoints),"B menos A")+
   metric("Diferencia de Shards",((summaryB.usedShards-summaryA.usedShards)>0?"+":"")+fmt(summaryB.usedShards-summaryA.usedShards),"B menos A")+
  '</div>'+
  card("Cambios de rangos",
   table(["Skill","Árbol","Build A","Build B","Δ rango","Efecto"],differenceRows,"Las dos builds tienen los mismos rangos para los filtros seleccionados.")+
   '<p class="help">Una diferencia positiva significa que Build B tiene un rango mayor; una negativa significa que Build B tiene un rango menor. Esta comparación no aplica cambios a tu granja ni al juego.</p>');
}
function skillsPage(){
 const catalog=state.skillCatalog;
 if(!catalog)return card("Planificador de Skills",emptyState("Catálogo no disponible","No se pudo cargar el árbol oficial. Recarga la página cuando tengas conexión."));
 const farm=farmObject(),profileLevel=number(farm?.bumpkin?.experience?.level??farm?.bumpkin?.level);
 if(state.skillTotalPoints===0&&profileLevel!==null&&profileLevel>0){state.skillTotalPoints=Math.floor(profileLevel);writeLocal("sfl_skill_total_points",state.skillTotalPoints);}
 const island=state.skillIsland,tree=state.skillTree,search=state.skillSearch.toLowerCase();
 const visible=catalog.skills.filter(skill=>(island==="all"||skill.island===island)&&(tree==="all"||skill.tree===tree)&&
  (!search||(skill.name+" "+skill.description+" "+skill.debuff).toLowerCase().includes(search)));
 const plan=skillPlanStatus();
 if(state.skillView==="compare")return skillComparePage(catalog);
 const groups=catalog.categories.filter(name=>tree==="all"||name===tree).map(name=>{
  const rows=visible.filter(skill=>skill.tree===name);
  if(!rows.length)return "";
  const unlocked=plan.unlockedTiers[name]||1,spent=plan.treeSpent[name]||0,threshold=catalog.treeTierThresholds[name]||{};
  return '<section class="card skill-tree-section"><div class="card-head"><div><h2>'+esc(skillTreeName(name))+'</h2><div class="metric-note">Puntos base: '+fmt(spent)+' · Tier disponible: '+unlocked+' · Tier 2: '+fmt(threshold[2])+' · Tier 3: '+fmt(threshold[3])+'</div></div></div>'+
   '<div class="skill-grid">'+rows.map(skill=>{
    const rank=Math.max(0,Math.min(Number(skill.maxLevel||1),Math.floor(number(state.skillRanks[skill.name])??0)));
    const tier=Number(skill.tier),rankPoints=rank?Number(skill.points||0)+Math.max(0,rank-1)*Number(catalog.upgradePointsByTier[tier]||0):0;
    const rankShards=rank>1?(rank-1)*Number(catalog.upgradeShardsByTier[tier]||0):0;
    const canUnlock=unlocked>=tier,canNext=rank>0&&rank<Number(skill.maxLevel||1)&&unlocked>=Math.min(3,tier+rank);
    const req=skill.requiredItems&&skill.requiredItems.length?" · Requisitos adicionales": "";
    const effects=Array.isArray(skill.rankEffects)?'Efectos por rango: '+skill.rankEffects.map(x=>typeof x==="object"?JSON.stringify(x):String(x)).join(" / "):"";
    return '<article class="skill-card '+(rank?"skill-selected":"")+'"><div class="skill-card-top"><div><strong>'+esc(skill.name)+'</strong><div class="skill-meta">Tier '+tier+' · '+esc(skillIslandName(skill.island))+' · '+fmt(skill.points)+' puntos iniciales'+req+'</div></div><span class="tag">'+rank+'/'+skill.maxLevel+'</span></div>'+
     '<p>'+esc(skill.description||"Descripción oficial pendiente de traducción.")+'</p>'+
     (skill.debuff?'<p class="skill-debuff">'+esc(skill.debuff)+'</p>':"")+
     '<div class="skill-ranks">'+Array.from({length:Number(skill.maxLevel||1)+1},(_,r)=>'<button type="button" class="btn btn-sm '+(r===rank?"btn-primary":"btn-soft")+'" data-skill-rank="'+esc(skill.name)+'" data-rank="'+r+'">'+r+'</button>').join("")+'</div>'+
     '<div class="skill-foot"><span>'+fmt(rankPoints)+' puntos · '+fmt(rankShards)+' Shards</span><span>'+(skill.disabled?"Temporalmente deshabilitada":!canUnlock&&rank===0?"Requiere Tier "+tier:rank>0&&rank<skill.maxLevel&&!canNext?"Siguiente rango bloqueado":"")+'</span></div>'+
     (effects?'<details><summary>Detalles técnicos</summary><small>'+esc(effects)+'</small></details>':"")+
    '</article>';
   }).join("")+'</div></section>';
 }).join("");
 const slotButtons=state.skillSlots.map((slot,index)=>{
  const name=slot?.name||"Ranura "+(index+1);
  return '<div class="skill-slot"><span>'+esc(name)+'</span>'+(slot?'<button type="button" class="btn btn-sm btn-soft" data-skill-slot-load="'+index+'">Cargar</button>':'')+
   '<button type="button" class="btn btn-sm btn-soft" data-skill-slot-save="'+index+'">Guardar</button></div>';
 }).join("");
 return skillViewSwitch()+'<div class="grid grid-auto">'+
  metric("Skills seleccionadas",fmt(plan.selected.length),"De 168 skills oficiales")+
  metric("Puntos utilizados",fmt(plan.usedPoints),plan.totalPoints===null?"Presupuesto no indicado":fmt(plan.totalPoints)+" disponibles")+
  metric("Puntos restantes",plan.availablePoints===null?"—":fmt(plan.availablePoints),"Costes iniciales y mejoras incluidos")+
  metric("Ascension Shards",fmt(plan.usedShards),plan.availableShards===null?"Indica tu saldo para validar":fmt(plan.availableShards)+" disponibles")+
  '</div>'+
 card("Presupuesto y guardado",
  '<div class="grid grid-auto">'+field("Puntos totales disponibles","skillTotalPoints","Ej. nivel total Bumpkin",String(state.skillTotalPoints),"number")+
  field("Ascension Shards disponibles","skillShards","0",String(state.skillShards),"number")+
  selectField("Isla","skillIsland",[['all','Todas las islas'],['basic','Granja básica'],['spring','Isla de primavera'],['desert','Desierto']],state.skillIsland)+
  selectField("Árbol","skillTree",[['all','Todos los árboles'],...catalog.categories.map(name=>[name,skillTreeName(name)])],state.skillTree)+
  field("Buscar skill","skillSearch","Nombre o efecto",state.skillSearch)+'</div>'+
  '<div class="page-actions">'+actionButton("Guardar presupuesto","skill-save-inputs","btn btn-primary")+
  actionButton("Importar skills de mi granja","skill-import-farm","btn")+
  actionButton("Limpiar build","skill-reset","btn btn-danger")+
  actionButton("Exportar build","skill-export","btn btn-soft")+
  actionButton("Importar build","skill-import","btn")+
  '<input id="skillFile" type="file" accept="application/json,.json" hidden></div>'+
  '<div class="skill-slots">'+slotButtons+'</div>'+
  '<p class="help">Datos obtenidos del árbol oficial de habilidades de Sunflower Land y de su diccionario de traducciones al español. La página no envía cambios al juego: solo planifica y guarda builds en este dispositivo.</p>'+
  note("Reglas oficiales: el primer rango cuesta los puntos de requisito; cada mejora posterior cuesta "+catalog.upgradePointsByTier[1]+"/"+catalog.upgradePointsByTier[2]+"/"+catalog.upgradePointsByTier[3]+" puntos según Tier y "+catalog.upgradeShardsByTier[1]+"/"+catalog.upgradeShardsByTier[2]+"/"+catalog.upgradeShardsByTier[3]+" Shards. Los desbloqueos de Tier se calculan por árbol con la tabla oficial.")+
  (plan.valid?note("Build válido con el presupuesto indicado.","green"):note(plan.errors.map(esc).join("<br>"),"red")))+
  (groups||emptyState("No hay skills","Cambia los filtros de isla, árbol o búsqueda."));
}
function setSkillRank(name,rank){
 const skill=state.skillCatalog?.skills?.find(item=>item.name===name);if(!skill)return;
 const valueRank=Math.max(0,Math.min(Number(skill.maxLevel||1),Math.floor(Number(rank)||0)));
 const next={...state.skillRanks};if(valueRank===0)delete next[name];else next[name]=valueRank;
 // Drop skills and ranks that become inaccessible after removing Tier 1/2 investments.
 let changed=true;
 while(changed){
  changed=false;
  const summary=CORE.skillPlanSummary(state.skillCatalog,next,state.skillTotalPoints,state.skillShards);
  for(const chosen of summary.selected){
   const unlocked=summary.unlockedTiers[chosen.tree]||1;
   const required=chosen.rank>1?Math.min(3,chosen.tier+chosen.rank-1):chosen.tier;
   if(unlocked<required){delete next[chosen.name];changed=true;}
  }
 }
 state.skillRanks=next;store("sfl_skill_ranks",state.skillRanks);render();
}


function eventsPage(){return card("Eventos y bonificaciones","<p>Consulta anuncios y eventos temporales. Las bonificaciones se aplican al simulador solo cuando se introduce su efecto y vigencia confirmados.</p>"+actionButton("Actualizar anuncios","load-announcements","btn btn-primary")+'<div id="announcementRows"></div>');}
function auctionsPage(){
 return card("Subastas · lotes y calendario",
  '<p>Consulta lotes de Community API. Los registros se separan en próximos, en curso y finalizados usando fechas y estados explícitos. Los lotes sin fecha final no se presentan como activos confirmados.</p>'+
  '<div class="toolbar">'+
   selectField("Estado","auctionStatusFilter",[["","Todos"],["active","En curso"],["upcoming","Próximas"],["finished","Finalizadas"],["unknown","Sin fecha confirmada"]],"")+
   field("Buscar lote, objeto o vendedor","auctionSearch","Buscar")+
   actionButton("Actualizar subastas","load-auctions","btn btn-primary")+
  '</div>'+
  '<div id="auctionRows">'+emptyState("Subastas no cargadas","Pulsa «Actualizar subastas» para consultar Community API.")+'</div>');
}
function buildingDurationLabel(seconds){
 if(seconds===null||seconds===undefined)return "Pendiente";
 if(seconds===0)return "Al instante";
 if(seconds%86400===0)return (seconds/86400)+" d";
 if(seconds%3600===0)return (seconds/3600)+" h";
 if(seconds%60===0)return (seconds/60)+" min";
 return seconds+" s";
}
function buildingRecord(name){return BUILDINGS_DATA?.buildings?.find(item=>item.name===name)||null;}
function selectedBuildingRequirements(){
 const name=$("#buildingName")?.value||BUILDINGS_DATA?.buildings?.[0]?.name;
 const building=buildingRecord(name);
 if(!building)return null;
 const from=Math.max(0,Math.min(building.maxLevel,Math.floor(number($("#buildingCurrentLevel")?.value)??0)));
 const to=Math.max(0,Math.min(building.maxLevel,Math.floor(number($("#buildingTargetLevel")?.value)??1)));
 const route=$("#buildingRoute")?.value||"Petal Paradise";
 const steps=building.steps.filter(step=>step.level>from&&step.level<=to);
 return {building,from,to,route,steps};
}
function renderBuildingLevelDetails(){
 const host=$("#buildingLevelDetails");if(!host||!BUILDINGS_DATA)return;
 const selected=selectedBuildingRequirements();if(!selected)return;
 const {building,from,to,route,steps}=selected;
 const routeSeconds=building.name==="Cave"?(building.routeBuildSeconds?.[route]??null):null;
 const totalCoin=steps.every(step=>Number.isFinite(step.coins))?steps.reduce((sum,step)=>sum+step.coins,0):null;
 const materials={};for(const step of steps)for(const [name,qty] of Object.entries(step.materials||{}))materials[name]=(materials[name]||0)+qty;
 const stepRows=steps.map(step=>{
  const materialsText=Object.entries(step.materials||{}).map(([name,qty])=>qty+" "+name).join(" · ")||"Sin materiales";
  const t=step.level===1&&building.name==="Cave"?routeSeconds:step.timeSeconds;
  return ["Nivel "+step.level,fmt(step.coins)+" Coins",esc(materialsText),buildingDurationLabel(t)];
 });
 const times=steps.map(step=>step.level===1&&building.name==="Cave"?routeSeconds:step.timeSeconds);
 const duration=times.every(x=>x!==null&&x!==undefined)?times.reduce((sum,x)=>sum+x,0):null;
 const routeField=building.name==="Cave"?'<div class="metric-note">Ruta seleccionada: '+esc(route)+' · '+buildingDurationLabel(routeSeconds)+'</div>':"";
 host.innerHTML=
  '<div class="grid grid-auto">'+
   metric("Nivel seleccionado",from+" → "+to,building.maxLevel+" niveles máximos")+
   metric("Bumpkin requerido",building.bumpkinLevel===null?"No indicado":"Nivel "+building.bumpkinLevel,building.route?"Ruta: "+building.route:"")+
   metric("Coins de los niveles",totalCoin===null?"Pendiente":fmt(totalCoin)+" Coins","Se mantiene separado de FLOWER")+
   metric("Tiempo acumulado",buildingDurationLabel(duration),duration===null?"El tiempo de algunas mejoras no está publicado": "Solo tiempos documentados")+
  '</div>'+routeField+
  table(["Paso","Coins","Materiales requeridos","Tiempo publicado"],stepRows)+
  (from===to?note("Elige un nivel objetivo superior al nivel actual para calcular los materiales pendientes."):"");
}
function buildingsPage(){
 if(!BUILDINGS_DATA)return card("Edificios y producción estacional",emptyState("Catálogo no disponible","No se pudo cargar el catálogo local de edificios. El resto de AlarmaSFL sigue disponible."));
 const selected=readLocal("sfl_building_selected","Aging Shed");
 const options=BUILDINGS_DATA.buildings.map(item=>[item.name,item.name+" · "+(item.bumpkinLevel===null?"Nivel no indicado":"Bumpkin "+item.bumpkinLevel)]);
 const building=buildingRecord(selected)||BUILDINGS_DATA.buildings[0];
 const current=Number(readLocal("sfl_building_current",0)),target=Number(readLocal("sfl_building_target",1));
 const currentOptions=Array.from({length:building.maxLevel+1},(_,i)=>[String(i),i===0?"No construido":"Nivel "+i]);
 const targetOptions=Array.from({length:building.maxLevel},(_,i)=>[String(i+1),"Nivel "+(i+1)]);
 const routeOptions=Object.keys(BUILDINGS_DATA.buildings.find(x=>x.name==="Cave")?.routeBuildSeconds||{}).map(name=>[name,name]);
 const composterOptions=BUILDINGS_DATA.composters.map(item=>[item.name,item.name]);
 const seasons=[["Spring","Primavera"],["Summer","Verano"],["Autumn","Otoño"],["Winter","Invierno"]];
 return card("Planificador de edificios",
  '<p>Catálogo de construcción y mejoras. Los materiales se valoran con el floor P2P de AlarmaSFL y se descuentan del inventario detectado. Los Coins se muestran aparte: no se convierten a FLOWER sin una tasa comprobada.</p>'+
  '<div class="toolbar">'+selectField("Edificio","buildingName",options,building.name)+
   selectField("Nivel actual","buildingCurrentLevel",currentOptions,String(Math.min(building.maxLevel,current)))+
   selectField("Nivel objetivo","buildingTargetLevel",targetOptions,String(Math.min(building.maxLevel,Math.max(1,target))))+
   (building.name==="Cave"?selectField("Ruta de la cueva","buildingRoute",routeOptions,readLocal("sfl_building_route","Petal Paradise")):"")+'</div>'+
  '<div id="buildingLevelDetails"></div>'+
  actionButton("Calcular materiales que faltan","building-plan-calc","btn btn-primary")+'<div id="buildingResult"></div>')+
 card("Compostadores por estación",
  '<p>Calcula el coste de una tanda, el coste por unidad de abono y el posible resultado P2P. Los gusanos se muestran como requisito secundario; no se inventa su valor si no hay cotización.</p>'+
  '<div class="toolbar">'+selectField("Compostador","composterName",composterOptions,"Compost Bin")+
   selectField("Estación","composterSeason",seasons,"Spring")+field("Tandas","composterBatches","1","1","number")+'</div>'+
  '<div id="composterPreview"></div>'+
  actionButton("Calcular coste y rendimiento","composter-calc","btn btn-primary")+'<div id="composterResult"></div>')+
 card("Pozo de Lava · Obsidian y Sunstone",
  '<p>Recetas estacionales oficiales. Una tanda de Obsidian tarda 72 horas. Lava Swimwear reduce a la mitad los ingredientes de Obsidian; la receta de Sunstone representa el canje de 3 Obsidian por 1 Sunstone. Los costes se valoran únicamente con P2P propio.</p>'+
  '<div class="toolbar">'+selectField("Estación","lavaSeason",seasons,"Spring")+
   selectField("Resultado","lavaProduct",[["Obsidian","1 Obsidian"],["Sunstone","1 Sunstone"]],"Obsidian")+
   field("Tandas","lavaBatches","1","1","number")+
   '<label class="field"><span>Lava Swimwear (solo Obsidian)</span><input id="lavaSwimwear" type="checkbox"></label></div>'+
  '<div id="lavaPreview"></div>'+
  actionButton("Calcular tanda(s)","lava-calc","btn btn-primary")+'<div id="lavaResult"></div>');
}
function renderComposterPreview(){
 const host=$("#composterPreview");if(!host||!BUILDINGS_DATA)return;
 const composter=BUILDINGS_DATA.composters.find(x=>x.name===$("#composterName")?.value)||BUILDINGS_DATA.composters[0];
 const season=$("#composterSeason")?.value||"Spring",inputs=composter.recipes[season]||{};
 const rows=Object.entries(inputs).map(([name,qty])=>[esc(name),fmt(qty),flower(marketBuyPrice(name)),flower(marketPrice(name))]);
 host.innerHTML='<div class="grid grid-auto">'+metric("Producción por tanda",fmt(composter.outputUnits)+" "+esc(composter.output))+
  metric("Duración",buildingDurationLabel(composter.durationSeconds),"Una tanda")+
  metric("Gusano","1 "+esc(composter.worm),"No se incluye su coste si no hay receta/cotización")+
  metric("Nivel Bumpkin","Nivel "+composter.bumpkinLevel,"Desbloqueo indicado en la referencia")+'</div>'+
  table(["Ingrediente","Cantidad","Compra P2P/unidad","Última venta P2P/unidad"],rows);
}
function renderLavaPreview(){
 const host=$("#lavaPreview");if(!host||!BUILDINGS_DATA)return;
 const season=$("#lavaSeason")?.value||"Spring",product=$("#lavaProduct")?.value||"Obsidian",entry=BUILDINGS_DATA.lavaWell.seasons[season];
 const swimwear=product==="Obsidian"&&$("#lavaSwimwear")?.checked;
 const inputs=product==="Sunstone"?entry.sunstoneIngredients:(swimwear?entry.swimwearIngredients:entry.ingredients);
 const rows=Object.entries(inputs||{}).map(([name,qty])=>[esc(name),fmt(qty),flower(marketBuyPrice(name)),flower(marketPrice(name))]);
 host.innerHTML='<div class="grid grid-auto">'+metric("Resultado por tanda","1 "+product,product==="Obsidian"?"72 h de proceso":"Canje equivalente a 3 Obsidian")+
  metric("Lava Swimwear",swimwear?"Aplicado":"No aplicado",product==="Sunstone"?"No modifica la receta de Sunstone":"Reduce a la mitad los insumos de Obsidian")+
  metric("Ubicación",BUILDINGS_DATA.lavaWell.location,"")+'</div>'+
  table(["Ingrediente","Cantidad/tanda","Compra P2P/unidad","Última venta P2P/unidad"],rows);
}
function bindBuildings(){
 const building=$("#buildingName");
 if(building)building.addEventListener("change",()=>{
  writeLocal("sfl_building_selected",building.value);
  const item=buildingRecord(building.value);if(item){writeLocal("sfl_building_current","0");writeLocal("sfl_building_target",String(Math.min(1,item.maxLevel)));}
  render();
 });
 for(const id of ["buildingCurrentLevel","buildingTargetLevel","buildingRoute"]){
  const node=$("#"+id);if(node)node.addEventListener("change",()=>{
   writeLocal(id==="buildingCurrentLevel"?"sfl_building_current":id==="buildingTargetLevel"?"sfl_building_target":"sfl_building_route",node.value);
   renderBuildingLevelDetails();
  });
 }
 for(const id of ["composterName","composterSeason"]){const node=$("#"+id);if(node)node.addEventListener("change",renderComposterPreview);}
 for(const id of ["lavaSeason","lavaProduct","lavaSwimwear"]){const node=$("#"+id);if(node)node.addEventListener("change",renderLavaPreview);}
 renderBuildingLevelDetails();renderComposterPreview();renderLavaPreview();
}
async function loadBuildingsData(){
 if(BUILDINGS_DATA)return BUILDINGS_DATA;
 try{
  const response=await fetch("./data/buildings-economy.json",{cache:"force-cache"});
  if(!response.ok)throw new Error("HTTP "+response.status);
  const data=await response.json();
  if(data.schema!=="alarmasfl-buildings-economy-v1"||!Array.isArray(data.buildings)||data.buildings.length!==21||
    !Array.isArray(data.composters)||data.composters.length!==3||Object.keys(data.lavaWell?.seasons||{}).length!==4)
    throw new Error("Catálogo de edificios incompleto o no válido.");
  for(const building of data.buildings){
   if(!building.name||!Array.isArray(building.steps)||building.steps.length!==building.maxLevel)
    throw new Error("Requisitos incompletos: "+(building.name||"edificio desconocido"));
  }
  BUILDINGS_DATA=data;return data;
 }catch(error){console.warn("No se pudo cargar el catálogo de edificios:",error);return null;}
}

async function loadBumpkinData(){
 if(state.bumpkinData)return state.bumpkinData;
 try{
  const response=await fetch("./data/bumpkin-progression.json",{cache:"force-cache"});
  if(!response.ok)throw new Error("HTTP "+response.status);
  const data=await response.json();
  if(data.schema!=="alarmasfl-official-bumpkin-progression-v1"||Object.keys(data.levels||{}).length!==200)throw new Error("Tabla oficial de niveles no válida.");
  state.bumpkinData=data;return data;
 }catch(error){console.warn("No se pudo cargar progresión Bumpkin:",error);return null;}
}
function syncBumpkinFromFarm(force=false){
 const farm=farmObject();if(!farm)return false;
 const xp=number(farm.bumpkin?.experience),asc=number(farm.island?.ascensionLevel??farm.ascensionLevel);
 if(xp===null)return false;
 if(force||!state.bumpkinTotalXP){state.bumpkinTotalXP=xp;writeLocal("sfl_bumpkin_total_xp",xp);}
 if(asc!==null&&(force||!state.bumpkinAscension)){state.bumpkinAscension=Math.max(0,asc);writeLocal("sfl_bumpkin_ascension",state.bumpkinAscension);}
 return true;
}
function bumpkinTargetOptions(){
 const asc=state.bumpkinAscension||0;
 return asc===0?Array.from({length:150},(_,i)=>i+1):Array.from({length:50},(_,i)=>i+1);
}
function bumpkinPage(){
 const data=state.bumpkinData;
 if(!data)return card("Nivel Bumpkin, experiencia y ascensión",emptyState("Progresión no disponible","No se pudo cargar la tabla oficial; el resto de AlarmaSFL sigue disponible."));
 syncBumpkinFromFarm(false);
 const plan=CORE.bumpkinProgress(data,{experience:state.bumpkinTotalXP,ascension:state.bumpkinAscension,targetAscension:state.bumpkinTargetAscension,targetLevel:state.bumpkinTargetLevel,dailyXP:state.bumpkinDailyXP});
 const levels=state.bumpkinAscension===0?150:50;
 const targetOptions=Array.from({length:levels},(_,i)=>[String(i+1),"Nivel "+(i+1)]);
 const targetAscOptions=Array.from({length:Math.max(4,state.bumpkinAscension+3)},(_,i)=>[String(i),"Ascensión "+i]);
 return card("Nivel Bumpkin, experiencia y ascensión",
  '<p>Progresión oficial del juego: tabla de XP de niveles 1–150 y bandas de ascensión de 50 niveles. La granja puede rellenar la experiencia y ascensión actuales; no se envían cambios al juego.</p>'+
  '<div class="page-actions">'+actionButton("Importar datos de mi granja","bumpkin-import-farm","btn btn-soft")+
   '<span class="help">Fuente: tabla oficial de LEVEL_EXPERIENCE y reglas de ascensión.</span></div>'+
  '<div class="grid grid-auto">'+
   field("Experiencia total acumulada","bumpkinTotalXP","0",String(state.bumpkinTotalXP),"number")+
   selectField("Ascensión actual","bumpkinAscension",targetAscOptions,String(state.bumpkinAscension))+
   selectField("Ascensión objetivo","bumpkinTargetAscension",targetAscOptions,String(state.bumpkinTargetAscension))+
   selectField("Nivel objetivo","bumpkinTargetLevel",targetOptions,String(state.bumpkinTargetLevel))+
   field("XP ganada por día","bumpkinDailyXP","Ej. 25000",String(state.bumpkinDailyXP),"number")+
  '</div>'+
  '<div class="grid grid-auto">'+
   metric("Nivel actual",fmt(plan.level),"Ascensión "+plan.ascension+" · nivel total "+fmt(plan.totalLevel))+
   metric("Progreso del nivel",fmt(plan.currentExperienceProgress)+" / "+fmt(plan.experienceToNextLevel),"XP de la banda actual")+
   metric("XP para siguiente nivel",fmt(plan.nextLevelXP),plan.readyToAscend?"Listo para ascender": "Progreso oficial")+
   metric("Estado de ascensión",plan.readyToAscend?"Listo para ascender":"En progreso",plan.readyToAscend?"Has completado la banda de XP":"")+
   metric("XP para objetivo",fmt(plan.remainingXP), "Objetivo: A"+plan.targetAscension+" · Nivel "+plan.targetLevel)+
   metric("Tiempo estimado",plan.daysToTarget===null?"—":fmt(plan.daysToTarget)+" días","Con la XP diaria indicada")+
  '</div>'+
  actionButton("Calcular progreso","bumpkin-calc","btn btn-primary")+
  '<div id="bumpkinResult"></div>'+
  card("Umbrales de XP de la granja básica",
   table(["Nivel","XP total requerida","XP desde el nivel anterior"],Object.entries(data.levels).filter(([level])=>Number(level)<=150).map(([level,xp])=>[
    level,fmt(xp),Number(level)===1?"—":fmt(Number(xp)-Number(data.levels[Number(level)-1]))
   ])))+
  note("Desde la ascensión 1, cada banda contiene 50 niveles. El coste de cada banda crece ×1,45 y se redondea al múltiplo de 5.000.000 XP; los 49 saltos siguen la ponderación oficial 1 + 0,03 × nivel.")
 );
}
function chestSelectedPool(){
 if(!CHEST_REWARDS_DATA)return null;
 const selected=$("#chestPool")?.value||readLocal("sfl_chest_pool","pool:Basic Chest");
 if(selected.startsWith("box:")){
  const name=selected.slice(4),rewards=CHEST_REWARDS_DATA.rewardBoxes[name];
  return rewards?{name,category:"RewardBox",rewards}:null;
 }
 if(selected.startsWith("pool:")){
  const name=selected.slice(5),rewards=CHEST_REWARDS_DATA.miningChests[name];
  return rewards?{name,category:"Cofre / evento",rewards}:null;
 }
 return null;
}
function chestActiveRewards(pool,vipMode){
 const rows=pool?.rewards||[];
 if(!rows.some(row=>row.vip===true))return rows;
 return rows.filter(row=>vipMode==="verified_vip"?row.vip===true:row.vip!==true);
}
function chestRewardText(row){
 const parts=[];
 if(row.coins)parts.push(fmt(row.coins)+" Coins");
 if(row.flower)parts.push(flower(row.flower));
 if(row.vipDays)parts.push(fmt(row.vipDays)+" días VIP");
 for(const [name,qty] of Object.entries(row.items||{}))parts.push(fmt(qty)+" "+name);
 for(const [name,qty] of Object.entries(row.wearables||{}))parts.push(fmt(qty)+" wearable "+name);
 return parts.join(" · ")||"Sin detalle";
}
function chestExpectedValue(pool,rows,openCount,entryCost){
 const totalWeight=rows.reduce((sum,row)=>sum+Number(row.weighting||0),0);
 const expectedItems={},expectedWearables={};
 let expectedCoins=0,expectedFlower=0,expectedVipDays=0,expectedGem=0;
 if(totalWeight<=0)return null;
 for(const row of rows){
  const probability=row.weighting/totalWeight;
  expectedCoins+=(row.coins||0)*probability;
  expectedFlower+=(row.flower||0)*probability;
  expectedVipDays+=(row.vipDays||0)*probability;
  for(const [name,qty] of Object.entries(row.items||{})){
   expectedItems[name]=(expectedItems[name]||0)+qty*probability;
   if(name==="Gem")expectedGem+=qty*probability;
  }
  for(const [name,qty] of Object.entries(row.wearables||{}))
   expectedWearables[name]=(expectedWearables[name]||0)+qty*probability;
 }
 let expectedP2P=0;const missingQuotes=[],breakdown=[];
 for(const [kind,items] of [["item",expectedItems],["wearable",expectedWearables]]){
  for(const [name,expected] of Object.entries(items)){
   const price=marketPrice(name),fee=currentFee(name);
   const value=price!==null&&fee!==null?expected*price*(1-fee):null;
   if(value===null)missingQuotes.push(name);else expectedP2P+=value;
   breakdown.push({name,kind,expected,price,fee,expectedValue:value});
  }
 }
 const knownFlowerPerOpen=expectedFlower+expectedP2P;
 const totalKnownFlower=knownFlowerPerOpen*openCount;
 const entryTotal=entryCost===null?null:entryCost*openCount;
 const net=entryTotal===null?null:totalKnownFlower-entryTotal;
 return {totalWeight,expectedCoins,expectedFlower,expectedVipDays,expectedGem,expectedP2P,
  knownFlowerPerOpen,totalKnownFlower,entryTotal,net,
  roi:entryTotal!==null&&entryTotal>0?net/entryTotal*100:null,missingQuotes,breakdown,
  outcomes:rows.map(row=>({row,probability:row.weighting/totalWeight})).sort((a,b)=>b.probability-a.probability)};
}
function chestPoolOptions(){
 if(!CHEST_REWARDS_DATA)return [];
 return [
  ...Object.keys(CHEST_REWARDS_DATA.miningChests).map(name=>["pool:"+name,name+" · Cofre/evento"]),
  ...Object.keys(CHEST_REWARDS_DATA.rewardBoxes).map(name=>["box:"+name,name+" · RewardBox"])
 ];
}
function renderChestExpected(){
 const pool=chestSelectedPool(),host=$("#chestResult");
 if(!host)return;
 if(!pool){host.innerHTML=note("Selecciona un cofre o una caja del catálogo oficial.","warn");return;}
 const vipMode=$("#chestVipMode")?.value||"normal";
 const rows=chestActiveRewards(pool,vipMode);
 if(!rows.length){host.innerHTML=note("Este modo de acceso no tiene premios en el pool seleccionado.","warn");return;}
 const openCount=Math.max(1,Math.floor(number($("#chestOpenCount")?.value)||1));
 const entryCost=number($("#chestCost")?.value);
 const result=chestExpectedValue(pool,rows,openCount,entryCost);
 const itemRows=result.breakdown.slice().sort((a,b)=>b.expected-a.expected).map(item=>[
  marketItemCell(item.name),item.kind,fmt(item.expected*openCount),
  item.price===null?"Sin venta":flower(item.price),
  item.fee===null?"Sin comisión":fmt(item.fee*100)+"%",
  item.expectedValue===null?"Pendiente":flower(item.expectedValue*openCount)
 ]);
 const outcomeRows=result.outcomes.slice(0,80).map(({row,probability})=>[
  esc(chestRewardText(row)),fmt(row.weighting),fmt(probability*100)+"%",
  row.coins?fmt(row.coins)+" Coins":"—",row.flower?flower(row.flower):"—"
 ]);
 host.innerHTML='<div class="grid grid-auto">'+
  metric("Peso total del pool",fmt(result.totalWeight),"Después de filtro VIP")+
  metric("Resultados posibles",fmt(rows.length),"Pool ponderado")+
  metric("FLOWER esperado",flower(result.expectedFlower*openCount),"Recompensa directa")+
  metric("Coins esperadas",fmt(result.expectedCoins*openCount)+" Coins","Sin conversión")+
  metric("Gems esperadas",fmt(result.expectedGem*openCount),"Cantidad de Gem")+
  metric("Valor P2P neto conocido",flower(result.expectedP2P*openCount),"Solo premios con precio y comisión")+
  metric("Valor FLOWER conocido",flower(result.totalKnownFlower),"FLOWER directo + P2P neto")+
  metric("Coste de entrada",result.entryTotal===null?"No indicado":flower(result.entryTotal),"Coste opcional por apertura")+
  metric("Resultado neto conocido",result.net===null?"Pendiente":flower(result.net),
   result.roi===null?"Indica coste de entrada":fmt(result.roi)+"% ROI conocido")+
 '</div>'+
 (itemRows.length?table(["Premio","Tipo","Unidades esperadas","Última venta","Comisión","Valor neto esperado"],itemRows):note("Este pool no entrega objetos cotizables; solo monedas/FLOWER."))+
 table(["Resultado posible","Peso oficial","Probabilidad","Coins","FLOWER"],outcomeRows)+
 note(result.missingQuotes.length?"EV P2P parcial: faltan precio o comisión para "+result.missingQuotes.join(", ")+". Esos premios se mantienen en la probabilidad, pero no se valorizan.":"Todas las recompensas de objetos de este pool tienen precio y comisión P2P.",result.missingQuotes.length?"warn":"green")+
 note(pool.name==="Pet Egg"?"Pet Egg tiene un filtro dinámico: excluye categorías de mascotas que ya posees. La tabla refleja el pool base, por lo que puede variar con tu inventario.":
  pool.name==="Weekly Mega Box"?"Weekly Mega Box separa las recompensas VIP, que requieren acceso VIP completo y cuenta verificada. Se ha aplicado el modo seleccionado.":
  pool.name==="Basic Farming Pack"?"La fuente mantiene un TODO para no filtrar las semillas fuera de temporada; el cálculo refleja el pool oficial actual.":"");
 addAudit("Cofres",pool.name+" · "+vipMode,[pool.name,vipMode,openCount,entryCost,result.totalWeight,...rows.map(row=>JSON.stringify(row))],
  ["Probabilidad = peso de cada premio / suma de los pesos activos.",
   "Unidades esperadas = probabilidad × cantidad por premio.",
   "Valor P2P neto = unidades esperadas × última venta × (1 − comisión).",
   "FLOWER directo y Coins/Gems/VIP se mantienen en unidades separadas.",
   "Resultado neto conocido = FLOWER directo + P2P conocido − coste de entrada."],
  "FLOWER directo "+flower(result.expectedFlower*openCount)+" · P2P "+flower(result.expectedP2P*openCount)+
  " · Coins "+fmt(result.expectedCoins*openCount)+" · Gems "+fmt(result.expectedGem*openCount)+" · Neto "+flower(result.net),
  [...result.missingQuotes.map(name=>"Falta precio o comisión P2P de "+name),
   ...(entryCost===null?["Coste de entrada no indicado; no se calcula beneficio neto."]:[]),
   ...(pool.name==="Pet Egg"?["El resultado real depende de las categorías de mascotas que ya posees."]:[])]);
}
async function loadChestRewardsData(){
 if(CHEST_REWARDS_DATA)return CHEST_REWARDS_DATA;
 try{
  const response=await fetch("./data/chest-rewards.json",{cache:"force-cache"});
  if(!response.ok)throw new Error("HTTP "+response.status);
  const data=await response.json();
  if(data.schema!=="alarmasfl-chest-rewards-v1"||
   Object.keys(data.miningChests||{}).length!==11||Object.keys(data.rewardBoxes||{}).length!==19||
   Object.values(data.miningChests).some(rows=>!Array.isArray(rows)||!rows.length)||
   Object.values(data.rewardBoxes).some(rows=>!Array.isArray(rows)||!rows.length))
   throw new Error("Chest rewards catalog incomplete.");
  CHEST_REWARDS_DATA=data;return data;
 }catch(error){console.warn("No se pudo cargar el catálogo oficial de cofres:",error);return null;}
}
function bindChests(){
 for(const [id,key] of [["chestPool","sfl_chest_pool"],["chestVipMode","sfl_chest_vip_mode"],
  ["chestOpenCount","sfl_chest_open_count"],["chestCost","sfl_chest_cost"]]){
  const node=$("#"+id);if(node)node.addEventListener("change",()=>writeLocal(key,node.value));
 }
}
function chestOfficialPage(){
 if(!CHEST_REWARDS_DATA)return card("Cofres y recompensas",emptyState("Catálogo no disponible","No se pudo cargar el catálogo oficial de cofres."));
 const options=chestPoolOptions(),selected=String(readLocal("sfl_chest_pool","pool:Basic Chest"));
 const vipMode=String(readLocal("sfl_chest_vip_mode","normal")),chapter=CHEST_REWARDS_DATA.currentChapter;
 return card("Cofres y cajas · probabilidades oficiales",
  '<p>Los resultados se calculan con las ponderaciones del código oficial. La probabilidad es el peso del premio dividido por el peso total del pool activo. El valor P2P solo incluye premios con última venta y comisión conocidas; Coins, Gems, FLOWER y VIP permanecen separados.</p>'+
  '<div class="toolbar">'+
   selectField("Cofre / caja","chestPool",options,options.some(x=>x[0]===selected)?selected:options[0]?.[0])+
   selectField("Acceso de cuenta","chestVipMode",[["normal","Sin VIP completo verificado"],["verified_vip","VIP completo verificado"]],vipMode)+
   field("Aperturas simuladas","chestOpenCount","1",String(readLocal("sfl_chest_open_count",1)),"number")+
   field("Coste de entrada por apertura (FLOWER, opcional)","chestCost","Solo si aplica",String(readLocal("sfl_chest_cost","")),"number")+
  '</div>'+
  '<div class="grid grid-auto">'+
   metric("Pools de cofres/eventos",fmt(Object.keys(CHEST_REWARDS_DATA.miningChests).length),"Cofres, regalos, rachas y eventos")+
   metric("RewardBoxes",fmt(Object.keys(CHEST_REWARDS_DATA.rewardBoxes).length),"Clases oficiales")+
   metric("Capítulo actual",esc(chapter.name),chapterDateLabel(chapter.start)+" – "+chapterDateLabel(chapter.end))+
   metric("Ratio BB/Gem","1 Gem = "+fmt(CHEST_REWARDS_DATA.bbToGemRatio)+" BB","Cantidad oficial, no precio")+
  '</div>'+
  actionButton("Calcular valor esperado","chest-calc","btn btn-primary")+'<div id="chestResult"></div>'+
  '<p class="help">RewardBoxes consumen una caja del inventario, no una llave universal. El coste de entrada es opcional para modelar una llave o coste equivalente cuando corresponda. Pet Egg filtra por mascotas ya poseídas; Weekly Mega Box requiere VIP completo y cuenta verificada para su pool VIP.</p>');
}
function chestsPage(){
 return chestOfficialPage();
}

function coinConverterPage(){
 const savedRate=number(readLocal("sfl_coin_rate",null)),savedAt=number(readLocal("sfl_coin_rate_saved_at",null));
 return card("Conversor FLOWER / Coins","<p>Introduce una tasa Coins por 1 FLOWER que hayas verificado y úsala en ambos sentidos. AlarmaSFL no inventa una cotización ni mezcla el cambio con precios NPC o P2P.</p>"+
  '<div class="grid grid-auto">'+field("Cantidad FLOWER","coinFlower","0")+field("Coins por 1 FLOWER (tasa verificada)","coinRate","Introduce la tasa",savedRate===null?"":String(savedRate),"number")+'</div>'+
  '<div class="page-actions">'+actionButton("Convertir FLOWER a Coins","coin-convert","btn btn-primary")+'</div>'+
  '<div class="grid grid-auto">'+field("Cantidad Coins","coinAmount","0")+'</div>'+
  '<div class="page-actions">'+actionButton("Convertir Coins a FLOWER","coin-reverse","btn btn-soft")+'</div>'+
  '<div id="coinResult"></div>'+
  note(savedAt?"Tasa guardada localmente: "+esc(String(savedRate))+" Coins/FLOWER · "+esc(timestamp(savedAt)):"Todavía no hay tasa guardada. La conversión queda desactivada hasta que introduzcas una tasa verificada."));
}
function collectibleProfilePlacements(farm=farmObject()){
 if(!farm)return [];
 const locations=[
  ["Granja",farm?.collectibles],
  ["Casa",farm?.home?.collectibles],
  ["Interior · suelo",farm?.interior?.ground?.collectibles],
  ["Interior · nivel 1",farm?.interior?.level_one?.collectibles]
 ];
 const rows=[],now=Date.now(),inventory=farmInventory();
 for(const [location,items] of locations){
  if(!items||typeof items!=="object")continue;
  for(const [name,placedList] of Object.entries(items)){
   if(!Array.isArray(placedList))continue;
   placedList.forEach((placed,index)=>{
    if(!placed||typeof placed!=="object")return;
    const coordinates=placed.coordinates||null;
    const readyAt=number(placed.readyAt),createdAt=number(placed.createdAt);
    const extendedMs=number(placed.extendedMs)||0;
    const cooldownMs=COLLECTIBLE_LIFECYCLE_DATA?.cooldownsMs?.[name]??null;
    const expiryAt=cooldownMs!==null&&createdAt!==null?createdAt+cooldownMs+extendedMs:null;
    const used=placed.used===true,hasCoordinates=!!coordinates;
    const ready=hasCoordinates&&!used&&(readyAt===null||readyAt<=now);
    const status=used?"Usado":!hasCoordinates?"Sin coordenadas":readyAt!==null&&readyAt>now?"En preparación":"Colocado y listo";
    let coords="—";
    if(Array.isArray(coordinates))coords=coordinates.join(", ");
    else if(coordinates&&typeof coordinates==="object"){
     const parts=[coordinates.x,coordinates.y,coordinates.layer].filter(x=>x!==null&&x!==undefined);
     if(parts.length)coords=parts.join(", ");
    }else if(coordinates!==null)coords=String(coordinates);
    const market=marketPrice(name),fee=currentFee(name);
    rows.push({name,location,index,id:placed.id??null,coordinates:coords,readyAt,createdAt,used,ready,status,
     cooldownMs,expiryAt,inventory:inventoryAmount(inventory[name]),marketPrice:market,fee,
     netValue:market!==null&&fee!==null?market*(1-fee):null});
   });
  }
 }
 return rows;
}
function collectibleExpiryLabel(row){
 if(row.cooldownMs===null||row.expiryAt===null)return "No aplica / no publicado";
 const remaining=row.expiryAt-Date.now();
 return remaining>0?"Expira "+timestamp(row.expiryAt)+" · "+productionDuration(Math.ceil(remaining/1000)):
  "Fecha de cooldown superada";
}
function renderCollectiblePlacements(){
 const host=$("#collectiblePlacements");if(!host)return;
 const farm=farmObject();
 if(!farm){host.innerHTML=emptyState("Conecta tu granja","Para mostrar colocaciones se necesita el perfil real.");return;}
 const rows=collectibleProfilePlacements(farm);
 const placed=rows.filter(row=>!!row.coordinates&&row.coordinates!=="—").length;
 const ready=rows.filter(row=>row.ready).length;
 const temporary=rows.filter(row=>row.cooldownMs!==null).length;
 const tableRows=rows.map(row=>[
  marketItemCell(row.name),esc(row.location),esc(row.coordinates),
  tag(row.status,row.ready?"good":row.used?"warn":""),
  esc(row.readyAt?timestamp(row.readyAt):"—"),esc(collectibleExpiryLabel(row)),
  fmt(row.inventory),flower(row.marketPrice),flower(row.netValue)
 ]);
 host.innerHTML='<div class="grid grid-auto">'+
  metric("Instancias detectadas",fmt(rows.length),"Farm, Home e Interiors")+
  metric("Con coordenadas",fmt(placed),"Colocaciones registradas")+
  metric("Listas/activas",fmt(ready),"readyAt alcanzado y no usadas")+
  metric("Con cooldown conocido",fmt(temporary),"25 reglas oficiales")+
 '</div>'+
 (rows.length?table(["Coleccionable","Ubicación","Coordenadas","Estado","Ready at","Cooldown / vencimiento","En inventario","Última venta","Venta neta"],tableRows):
  emptyState("Sin coleccionables colocados","No hay instancias en las ubicaciones del perfil."))+
 '<p class="help">El estado «Colocado y listo» sigue la regla oficial: coordenadas presentes, readyAt alcanzado y used=false. El vencimiento se calcula solo para los temporales con cooldown publicado: createdAt + cooldown + extendedMs. El efecto numérico exacto de muchos coleccionables depende de skills, capítulos, parejas colocadas y ventanas; aquí no se infiere solo por el nombre.</p>';
}
async function loadCollectibleLifecycle(){
 if(COLLECTIBLE_LIFECYCLE_DATA)return COLLECTIBLE_LIFECYCLE_DATA;
 try{
  const response=await fetch("./data/collectible-lifecycle.json",{cache:"force-cache"});
  if(!response.ok)throw new Error("HTTP "+response.status);
  const data=await response.json();
  if(data.schema!=="alarmasfl-collectible-lifecycle-v1"||Object.keys(data.cooldownsMs||{}).length!==25||
   data.locations?.length!==4)throw new Error("Collectible lifecycle catalog incomplete.");
  COLLECTIBLE_LIFECYCLE_DATA=data;return data;
 }catch(error){console.warn("No se pudo cargar el catálogo de cooldowns:",error);return null;}
}
function collectiblesPage(){
 const items=state.marketItems.filter(item=>["collectibles","wearables","buds","pets"].includes(String(item.collection).toLowerCase()));
 const rows=items.slice(0,300).map(item=>[marketItemCell(item),esc(item.collection),flower(number(item.latest??item.referencePrice)),fmt(item.floor),fmt(item.bestOffer),esc(priceStatus(item))]);
 return card("Coleccionables, wearables y NFTs","<p>Catálogo P2P disponible desde el Worker. El precio de venta verificada se separa de floor y mejor oferta. Los objetos sin venta completada no se usan para cálculos de rentabilidad.</p>"+
  '<div class="toolbar"><input id="collectibleSearch" class="control" placeholder="Buscar NFT o wearable…" style="max-width:250px">'+selectField("Tipo","collectibleType",[["","Todos"],["collectibles","Collectibles"],["wearables","Wearables"],["buds","Buds"],["pets","Pets"]])+'</div>'+
  '<div id="collectibleRows">'+table(["Objeto","Colección","Última venta P2P","Floor","Mejor oferta","Estado"],rows)+'</div>')+
 card("Coleccionables colocados en tu granja",
  '<p>Lee instancias reales en Farm, Home e Interiors. Distingue colocaciones listas, en preparación y usadas; añade cooldown/expiración solo para los boosters temporales definidos por el juego.</p>'+
  '<div id="collectiblePlacements"></div>');
}
const EXPANSION_ISLANDS=[
 ["basic","Basic Island"],["spring","Petal Paradise"],["desert","Desert Island"],["volcano","Volcano Island"],
 ["swamp","Swamp Island"],["spooky","Spooky Island"],["crystal","Crystal Island"],["galaxy","Galaxy Island"],["marble","Marble Age"]
];
function expansionIsAscensionIsland(island){return ["swamp","spooky","crystal","galaxy","marble"].includes(island);}
function expansionIslandLabel(island){return EXPANSION_ISLANDS.find(x=>x[0]===island)?.[1]||island;}
function expansionCap(island){return EXPANSIONS_DATA?.islandCaps?.[island]??42;}
function expansionDefaultState(){
 const farm=farmObject(),island=farm?.island?.type||"basic",ascension=Number(farm?.island?.ascensionLevel)||0;
 const countRaw=inventoryAmount(farmInventory()["Basic Land"]);
 const count=Number.isFinite(countRaw)&&countRaw>0?countRaw:3;
 return {island,ascension:expansionIsAscensionIsland(island)?Math.max(1,ascension):0,count};
}
function expansionRequirement(island,expansion,ascension){
 if(expansionIsAscensionIsland(island)){
  if(ascension<1||expansion<31||expansion>42)return null;
  const e=expansion-30,formula=EXPANSIONS_DATA.ascension;
  const scale=Math.pow(formula.costGrowth,ascension-1);
  const resource=(curve)=>Math.floor((curve.start+(curve.end-curve.start)*Math.pow((e-1)/11,formula.costCurveExponent))*scale+0.5);
  const coins=Math.ceil((formula.curves.coins.start+(formula.curves.coins.end-formula.curves.coins.start)*Math.pow((e-1)/11,formula.costCurveExponent))*scale/10)*10;
  return {island,expansion,resources:{
   Crimstone:resource(formula.curves.Crimstone),Oil:resource(formula.curves.Oil),Obsidian:resource(formula.curves.Obsidian)
  },coins,sfl:null,seconds:e*formula.secondsPerLocalExpansion,
  bumpkinLevel:{ascension,level:formula.levelGates[e-1]},active:true,dynamic:true};
 }
 const row=EXPANSIONS_DATA?.staticRows?.find(x=>x.island===island&&x.expansion===expansion);
 return row?.active?row:null;
}
function expansionApplyModifiers(requirement,mods){
 const resources={...requirement.resources};
 const original={...requirement.resources};
 if(mods.grinx){
  for(const [name,value] of Object.entries(resources))if(name!=="Gem")resources[name]=value*0.5;
 }else if(mods.duende){
  for(const [name,value] of Object.entries(resources))if(name!=="Gem")resources[name]=value*0.9;
 }
 if(!mods.grinx){
  if(mods.brick&&resources.Crimstone!==undefined)resources.Crimstone*=0.75;
  if(mods.stick&&resources.Oil!==undefined)resources.Oil*=0.75;
  if(mods.hercules&&resources.Obsidian!==undefined)resources.Obsidian*=0.75;
 }
 let coins=requirement.coins??0;
 if(mods.brick&&coins)coins*=0.95;
 if(mods.vipCoins&&coins){const discount=Math.max(EXPANSIONS_DATA.modifiers.vipCoinDiscount.fixed,Math.floor(coins*EXPANSIONS_DATA.modifiers.vipCoinDiscount.percent));coins=Math.max(0,coins-discount);}
 let seconds=requirement.seconds;
 if(mods.ascensionMonument)seconds*=0.8;
 if(mods.duende)seconds*=0.9;
 if(mods.stick)seconds*=0.9;
 if(mods.vipTime)seconds=Math.round(seconds*0.9);
 return {...requirement,resources,coins,seconds,rawResources:original};
}
function expansionScenario(){
 return {
  grinx:$("#expansionGrinx")?.checked===true,
  duende:$("#expansionDuende")?.checked===true,
  brick:$("#expansionBrick")?.checked===true,
  stick:$("#expansionStick")?.checked===true,
  hercules:$("#expansionHercules")?.checked===true,
  ascensionMonument:$("#expansionAscensionMonument")?.checked===true,
  vipCoins:$("#expansionVipCoins")?.checked===true,
  vipTime:$("#expansionVipTime")?.checked===true
 };
}
function expansionControls(){
 const farm=farmObject(),defaults=expansionDefaultState();
 const island=String(readLocal("sfl_expansion_island",defaults.island));
 const ascension=Number(readLocal("sfl_expansion_ascension",defaults.ascension));
 const current=Number(readLocal("sfl_expansion_current",defaults.count));
 const target=Number(readLocal("sfl_expansion_target",Math.min(expansionCap(island),current+1)));
 const select=options=>options.map(([value,label])=>[value,label]);
 const checkbox=(id,label,storage)=>'<label class="field"><span>'+esc(label)+'</span><input type="checkbox" id="'+id+'" '+(readLocal(storage,false)===true?"checked":"")+'></label>';
 const islandOptions=select(EXPANSION_ISLANDS);
 const ascensionOptions=Array.from({length:20},(_,i)=>[String(i+1),"Ascensión "+(i+1)]);
 return card("Planificador de expansiones · requisitos oficiales",
  '<p>Selecciona una isla y el número de terreno actual y objetivo. La ruta suma todos los pasos intermedios. Los requisitos base proceden del código oficial de Sunflower Land; los descuentos se simulan como escenario. Los materiales se valoran con el floor P2P de AlarmaSFL. Coins, SFL y Gem permanecen separados: no se inventan conversiones.</p>'+
  '<div class="toolbar">'+
   selectField("Isla","expansionIsland",islandOptions,island)+
   (expansionIsAscensionIsland(island)?selectField("Ascensión","expansionAscension",ascensionOptions,String(Math.max(1,ascension))):"")+
   field("Terrenos actuales","expansionCurrent","Basic Land actual",String(current),"number")+
   field("Terreno objetivo","expansionTarget","Último Basic Land",String(target),"number")+
  '</div>'+
  '<div class="grid grid-auto">'+
   metric("Límite de la isla",fmt(expansionCap(island)),expansionIsAscensionIsland(island)?"12 expansiones por banda de ascensión":"Límite oficial de expansión")+
   metric("Perfil",farm?"Conectado":"No conectado",farm?"Inventario disponible para descontar":"La compra estimada no descuenta inventario")+
   metric("Requisitos",fmt(EXPANSIONS_DATA.staticRows.filter(x=>x.island===island&&x.active).length+(expansionIsAscensionIsland(island)?12:0)),"Filas activas del catálogo")+
  '</div>'+
  '<h3>Descuentos y mejoras (escenario)</h3>'+
  '<div class="toolbar">'+
   checkbox("expansionGrinx","Grinx’s Hammer · mitad de recursos salvo Gem","sfl_expansion_grinx")+
   checkbox("expansionDuende","Duende Monument · −10% recursos y −10% tiempo","sfl_expansion_duende")+
   checkbox("expansionBrick","Brick House · −25% Crimstone y −5% Coins","sfl_expansion_brick")+
   checkbox("expansionStick","Stick House · −25% Oil y −10% tiempo","sfl_expansion_stick")+
   checkbox("expansionHercules","Hercules Beetle Hat · −25% Obsidian","sfl_expansion_hercules")+
   checkbox("expansionAscensionMonument","Ascension Monument · −20% tiempo","sfl_expansion_ascension_monument")+
   checkbox("expansionVipCoins","VIP · descuento mayor entre 500 Coins y 20%","sfl_expansion_vip_coins")+
   checkbox("expansionVipTime","VIP · −10% tiempo (ventana Ascension Age)","sfl_expansion_vip_time")+
  '</div>'+
  actionButton("Calcular ruta completa","expansion-plan-calc","btn btn-primary")+
  '<div id="expansionPlanResult"></div>')+
 card("Transición a la siguiente isla / ascensión",
  '<p>El upgrade de isla es independiente de la compra de terrenos. Se comprueban expansiones necesarias, materiales, Coins y nivel de ascensión. No se mezclan los costes del terreno con los de la transición.</p>'+
  '<div id="expansionUpgradePreview"></div>'+
  actionButton("Calcular coste del siguiente upgrade","expansion-upgrade-calc","btn btn-primary")+
  '<div id="expansionUpgradeResult"></div>');
}
function expansionsPage(){
 if(!EXPANSIONS_DATA)return card("Planificador de expansiones",emptyState("Catálogo no disponible","No se pudo cargar la tabla oficial de requisitos."));
 return expansionControls();
}
function expansionUpgradeRequirements(island,ascension){
 const data=EXPANSIONS_DATA.islandUpgrades.find(row=>row.from===island);
 if(!data)return null;
 if(!data.dynamicAscensionCost)return {...data,targetAscension:null};
 const nextAscension=Math.max(1,ascension+1),formula=EXPANSIONS_DATA.ascensionUpgradeCost;
 const scale=Math.pow(formula.multiplier,nextAscension-1);
 const items=Object.fromEntries(Object.entries(formula.baseItems).map(([name,qty])=>[name,Math.floor(qty*scale+1e-9)]));
 return {...data,items,coins:Math.floor(formula.baseCoins*scale+1e-9),targetAscension:nextAscension,
  requiredBumpkinLevel:ascension===0?formula.firstAscensionBumpkinLevel:formula.subsequentAscensionBandLevel};
}
function expansionUpgradePreview(){
 const host=$("#expansionUpgradePreview");if(!host||!EXPANSIONS_DATA)return;
 const island=$("#expansionIsland")?.value||"basic",ascension=expansionIsAscensionIsland(island)?Math.max(1,Math.floor(number($("#expansionAscension")?.value)||1)):0;
 const current=Math.max(0,Math.floor(number($("#expansionCurrent")?.value)||0));
 const data=expansionUpgradeRequirements(island,ascension);
 if(!data){host.innerHTML=note("No hay un upgrade posterior registrado para esta isla.","warn");return;}
 const items=Object.entries(data.items||{});
 host.innerHTML='<div class="grid grid-auto">'+
  metric("Siguiente isla",expansionIslandLabel(data.to),"Desde "+expansionIslandLabel(island))+
  metric("Terrenos requeridos",fmt(data.requiredExpansions),"Tienes "+fmt(current))+
  metric("Recursos de upgrade",fmt(items.length),"Items requeridos")+
  metric("Coins",fmt(data.coins??0)+" Coins","Sin descuento VIP en esta transición")+
  (data.targetAscension?metric("Ascensión al entrar",String(data.targetAscension),"Coste dinámico ×1.4^(ascensión−1)"):"")+
 '</div>'+
 (data.requiredBumpkinLevel?note("Requisito adicional: Bumpkin nivel "+data.requiredBumpkinLevel+
   (ascension===0?" para la primera ascensión.":" de la banda actual para volver a ascender."),"warn"):"")+
 (items.length?table(["Recurso de transición","Cantidad"],items.map(([name,qty])=>[marketItemCell(name),fmt(qty)])):"<p>No requiere recursos adicionales para la transición.</p>");
}
function expansionUpgradeCalculate(){
 const island=$("#expansionIsland")?.value||"basic",ascension=expansionIsAscensionIsland(island)?Math.max(1,Math.floor(number($("#expansionAscension")?.value)||1)):0;
 const current=Math.max(0,Math.floor(number($("#expansionCurrent")?.value)||0));
 const data=expansionUpgradeRequirements(island,ascension),host=$("#expansionUpgradeResult");
 if(!data){host.innerHTML=note("No hay un upgrade posterior registrado.","warn");return;}
 const inventory=farmInventory(),known=!!farmObject();
 const rows=Object.entries(data.items||{}).map(([name,required])=>{
  const owned=known?inventoryAmount(inventory[name]):null;
  const missing=owned===null?null:Math.max(0,required-owned),price=marketBuyPrice(name);
  const purchase=missing===null?required:missing;
  const cost=purchase===0?0:price!==null?purchase*price:null;
  return {name,required,owned,missing,price,cost};
 });
 const complete=rows.every(row=>row.cost!==null),total=complete?rows.reduce((sum,row)=>sum+row.cost,0):null;
 const expansionsMissing=Math.max(0,data.requiredExpansions-current);
 host.innerHTML='<div class="grid grid-auto">'+
  metric("Terrenos aún por completar",fmt(expansionsMissing),current>=data.requiredExpansions?"Requisito de expansión cubierto":"Faltan expansiones")+
  metric("Compra P2P de recursos",flower(total),known?"Descuenta el inventario":"Compra estimada de toda la cesta")+
  metric("Coins de upgrade",fmt(data.coins??0)+" Coins","Se cobran por separado")+
  (data.targetAscension?metric("Ascensión objetivo",String(data.targetAscension),"Nivel requerido: "+data.requiredBumpkinLevel):"")+
 '</div>'+
 table(["Recurso","Requerido","En granja","Falta","Floor P2P","Coste"],rows.map(row=>[
  marketItemCell(row.name),fmt(row.required),row.owned===null?"Desconocido":fmt(row.owned),
  row.missing===null?"Desconocido":fmt(row.missing),flower(row.price),flower(row.cost)
 ]))+
 note("Las transiciones no aplican los descuentos de expansión ni descuento VIP de Coins. La condición de nivel de ascensión se comprueba por separado; Coins no se convierten a FLOWER.",complete&&current>=data.requiredExpansions?"green":"warn");
 addAudit("Expansiones","Upgrade "+island+" → "+data.to,
  [island,data.to,current,data.requiredExpansions,data.targetAscension,...rows.map(x=>x.name+": "+x.required),data.coins??0],
  ["Comparar Basic Land actual con el mínimo requerido.","Faltante de recursos = máximo(0, requerido − inventario conectado).","Coste de compra = faltante × floor P2P.","Ascension upgrade = floor(base × 1.4^(ascensión objetivo−1)).","Coins se cobran aparte; no se convierten a FLOWER."],
  "Recursos P2P "+flower(total)+" · Coins "+fmt(data.coins??0)+" · Terrenos pendientes "+fmt(expansionsMissing),
  [...(!known?["No hay granja conectada: las existencias de materiales son desconocidas."]:[]),...(current<data.requiredExpansions?["Primero hay que completar las expansiones requeridas."]:[]),...rows.filter(x=>x.cost===null).map(x=>"Falta floor P2P de "+x.name),...(data.requiredBumpkinLevel?["Verificar nivel de Bumpkin de ascensión "+data.requiredBumpkinLevel+"."]:[])]);
}
function expansionCalculate(){
 const island=$("#expansionIsland")?.value||"basic";
 const ascension=expansionIsAscensionIsland(island)?Math.max(1,Math.floor(number($("#expansionAscension")?.value)||1)):0;
 const current=Math.max(0,Math.floor(number($("#expansionCurrent")?.value)||0));
 const target=Math.floor(number($("#expansionTarget")?.value)||0);
 const cap=expansionCap(island),mods=expansionScenario(),farm=farmObject(),inventory=farmInventory(),inventoryKnown=!!farm;
 const host=$("#expansionPlanResult");
 if(target<=current||target>cap||target<1){
  host.innerHTML=note("El objetivo debe ser mayor que los terrenos actuales y no superar el límite oficial de "+cap+".","warn");return;
 }
 const steps=[];
 for(let expansion=current+1;expansion<=target;expansion++){
  const base=expansionRequirement(island,expansion,ascension);
  if(!base){host.innerHTML=note("No hay requisitos publicados para "+expansionIslandLabel(island)+" · expansión "+expansion+". La ruta se detiene ahí; no se sustituyen datos faltantes por estimaciones.","warn");return;}
  steps.push(expansionApplyModifiers(base,mods));
 }
 const required={};for(const step of steps)for(const [name,qty] of Object.entries(step.resources||{}))required[name]=(required[name]||0)+qty;
 const resourceRows=Object.entries(required).sort((a,b)=>a[0].localeCompare(b[0])).map(([name,qty])=>{
  const owned=inventoryKnown?inventoryAmount(inventory[name]):null;
  const missing=owned===null?null:Math.max(0,qty-owned);
  const price=marketBuyPrice(name);
  const purchaseQty=missing===null?qty:missing;
  const cost=purchaseQty===0?0:price!==null?purchaseQty*price:null;
  return {name,required:qty,owned,missing,price,cost,purchaseQty};
 });
 const p2pComplete=resourceRows.every(row=>row.cost!==null);
 const p2pTotal=p2pComplete?resourceRows.reduce((sum,row)=>sum+row.cost,0):null;
 const coins=steps.reduce((sum,step)=>sum+(step.coins??0),0);
 const sfl=steps.reduce((sum,step)=>sum+(step.sfl??0),0);
 const seconds=steps.reduce((sum,step)=>sum+step.seconds,0);
 const maxLevel=Math.max(...steps.map(step=>step.bumpkinLevel?.level||0));
 const reqAscension=Math.max(...steps.map(step=>step.bumpkinLevel?.ascension||0));
 const ownLevel=Number(farm?.bumpkin?.level??farm?.bumpkin?.experience?.level??NaN);
 const status=Number.isFinite(ownLevel)?(ownLevel>=maxLevel?"Requisito de nivel cubierto":"Requiere Bumpkin "+maxLevel):"Nivel actual no disponible";
 const stepRows=steps.map(step=>[
  fmt(step.expansion),step.dynamic?"Ascensión "+ascension:"Tabla oficial",
  Object.entries(step.resources).map(([name,qty])=>fmt(qty)+" "+name).join(" · ")||"Ninguno",
  fmt(step.coins??0)+" Coins",fmt(step.sfl??0)+" SFL",productionDuration(step.seconds),
  (step.bumpkinLevel?.ascension||0)>0?"Ascensión "+step.bumpkinLevel.ascension+" · nivel "+step.bumpkinLevel.level:"Bumpkin "+step.bumpkinLevel.level
 ]);
 const modifierNames=[
  mods.grinx?"Grinx’s Hammer":null,mods.duende?"Duende Monument":null,mods.brick?"Brick House":null,
  mods.stick?"Stick House":null,mods.hercules?"Hercules Beetle Hat":null,
  mods.ascensionMonument?"Ascension Monument":null,mods.vipCoins?"VIP Coins":null,mods.vipTime?"VIP tiempo":null
 ].filter(Boolean);
 host.innerHTML=
  '<div class="grid grid-auto">'+
   metric("Pasos",fmt(steps.length),expansionIslandLabel(island)+" · "+current+" → "+target)+
   metric("Compra P2P de materiales",flower(p2pTotal),inventoryKnown?"Descuenta el inventario actual":"Estimación comprando todos los materiales")+
   metric("Coins necesarios",fmt(coins)+" Coins","No se convierten a FLOWER")+
   metric("SFL necesario",fmt(sfl)+" SFL","No se convierte a FLOWER")+
   metric("Tiempo acumulado",productionDuration(seconds),"Suma de todos los pasos con escenario aplicado")+
   metric("Bumpkin requerido máximo",String(maxLevel),"Ascensión requerida: "+reqAscension)+
  '</div>'+
  '<p>'+tag(status,status==="Requisito de nivel cubierto"?"good":"warn")+' · Modificadores: '+(modifierNames.join(", ")||"Ninguno")+'</p>'+
  table(["Terreno","Fuente","Recursos requeridos","Coins","SFL","Tiempo","Desbloqueo"],stepRows)+
  table(["Material","Total requerido","En granja","Falta","Floor P2P","Coste de compra"],resourceRows.map(row=>[
   marketItemCell(row.name),fmt(row.required),row.owned===null?"Desconocido":fmt(row.owned),
   row.missing===null?"Desconocido":fmt(row.missing),flower(row.price),flower(row.cost)
  ]))+
  note("Los Coins y SFL son costes directos del juego y se muestran en sus monedas. Gem puede no tener cotización P2P; en ese caso el coste FLOWER queda pendiente. El coste de caja descuenta inventario solo cuando el perfil está conectado. Los costes de transición entre islas y las recompensas/refunds históricos no forman parte de esta ruta.")+
  note("La tabla básica conserva expansiones antiguas solo como legado; el planificador respeta los límites activos actuales. Las cinco islas de ascensión comparten la fórmula dinámica 31–42.",p2pComplete?"green":"");
 addAudit("Expansiones",expansionIslandLabel(island)+" · "+current+" → "+target,
  [island,ascension,current,target,...modifierNames],
  ["Se consultan los requisitos oficiales de cada expansión consecutiva.","Los requisitos de recursos se suman tras aplicar descuentos de los modificadores elegidos.","Faltante = máximo(0, total requerido − inventario conectado). Sin perfil, el inventario queda desconocido.","Coste P2P = material faltante × floor P2P de AlarmaSFL.","Coins y SFL se suman por separado; no se convierten a FLOWER.","Tiempo total = suma de segundos de construcción por paso.","Ascensión: fórmula con curva 1.3, crecimiento por ascensión y redondeos oficiales."],
  "Materiales P2P "+flower(p2pTotal)+" · Coins "+fmt(coins)+" · SFL "+fmt(sfl)+" · Tiempo "+productionDuration(seconds),
  [...resourceRows.filter(x=>x.cost===null).map(x=>"Falta floor P2P para "+x.name),...(!inventoryKnown?["No hay granja conectada: no se pueden descontar existencias."]:[]),...(Number.isFinite(ownLevel)&&ownLevel<maxLevel?["Nivel Bumpkin actual por debajo del máximo requerido."]:[])]
 );
}
async function loadExpansionsData(){
 if(EXPANSIONS_DATA)return EXPANSIONS_DATA;
 try{
  const response=await fetch("./data/expansion-requirements.json",{cache:"force-cache"});
  if(!response.ok)throw new Error("HTTP "+response.status);
  const data=await response.json();
  if(data.schema!=="alarmasfl-expansion-requirements-v1"||data.staticRows?.length!==82||
   data.staticRows.filter(x=>x.active).length!==64||Object.keys(data.islandCaps||{}).length!==4||
   data.islandUpgrades?.length!==9||!data.ascensionUpgradeCost?.baseItems)
    throw new Error("Tabla de expansiones incompleta.");
  EXPANSIONS_DATA=data;return data;
 }catch(error){console.warn("No se pudo cargar el catálogo de expansiones:",error);return null;}
}
function bindExpansions(){
 const ids=[
  ["expansionGrinx","sfl_expansion_grinx"],["expansionDuende","sfl_expansion_duende"],
  ["expansionBrick","sfl_expansion_brick"],["expansionStick","sfl_expansion_stick"],
  ["expansionHercules","sfl_expansion_hercules"],["expansionAscensionMonument","sfl_expansion_ascension_monument"],
  ["expansionVipCoins","sfl_expansion_vip_coins"],["expansionVipTime","sfl_expansion_vip_time"]
 ];
 for(const [id,key] of ids){const node=$("#"+id);if(node)node.addEventListener("change",()=>writeLocal(key,node.checked));}
 for(const [id,key] of [["expansionIsland","sfl_expansion_island"],["expansionAscension","sfl_expansion_ascension"],["expansionCurrent","sfl_expansion_current"],["expansionTarget","sfl_expansion_target"]]){
  const node=$("#"+id);if(node)node.addEventListener("change",()=>writeLocal(key,node.value));
 }
 expansionUpgradePreview();
 const island=$("#expansionIsland"),current=$("#expansionCurrent"),target=$("#expansionTarget"),asc=$("#expansionAscension");
 if(island)island.addEventListener("change",()=>{
  const next=island.value,defaults=expansionDefaultState();
  if(current){const count=next===defaults.island?defaults.count:(next==="basic"?3:next==="spring"?4:next==="desert"?4:next==="volcano"?5:30);current.value=String(count);writeLocal("sfl_expansion_current",String(count));}
  if(target){const count=Number(current?.value)||0,cap=expansionCap(next);target.value=String(Math.min(cap,count+1));writeLocal("sfl_expansion_target",target.value);}
  if(asc){asc.value=String(Math.max(1,defaults.ascension||1));writeLocal("sfl_expansion_ascension",asc.value);}
  writeLocal("sfl_expansion_island",next);
  render();
 });
}

const FISHING_DATA=window.ALARMASFL_FISHING||{source:"ChuckFresco",sourceUrl:"https://chuckfresco.com/sfl/fishing",fishMarketUrl:"https://chuckfresco.com/sfl/fish-market",marineMarvelsUrl:"https://chuckfresco.com/sfl/marine-marvels",seasons:[],baits:[],fish:[],marineMarvels:[]};
const CRUSTACEANS_DATA=window.ALARMASFL_CRUSTACEANS||null;
const FISH_PROCESSING_DATA=CRUSTACEANS_DATA?.processing||null;
const FISH_MAP_PIECE_DATA=CRUSTACEANS_DATA?.mapPieceTriggers||null;
const FISH_CHUM_AMOUNTS={...(CRUSTACEANS_DATA?.chumAmounts||{}),...(CRUSTACEANS_DATA?.crustaceanChumAmounts||{})};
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
 note("Las imágenes proceden de los sprites del juego; los drops de mapas de Marine Marvels son una mecánica distinta de la captura normal."))+
 guaranteedBaitReferenceCard()+fishProcessingReferenceCard()+fishMapPieceReferenceCard()+fishChumReferenceCard()+crustaceansReferenceCard()+
 card("Fuentes","<p>Guía base: ChuckFresco. Cebos garantizados: código oficial de Sunflower Land. Trampas y crustáceos: guía SFL Farmhand con fecha de actualización visible.</p>"+
 '<div class="page-actions"><a class="btn btn-sm btn-soft" href="'+esc(FISHING_DATA.sourceUrl)+'" target="_blank" rel="noopener noreferrer">Fishing Guide · ChuckFresco ↗</a> <a class="btn btn-sm btn-soft" href="https://github.com/sunflower-land/sunflower-land/blob/main/src/features/game/types/fishing.ts" target="_blank" rel="noopener noreferrer">Reglas oficiales de pesca ↗</a> <a class="btn btn-sm btn-soft" href="'+esc(CRUSTACEANS_DATA?.sourceUrl||"https://sflfarmhand.com/guias/crustaceos")+'" target="_blank" rel="noopener noreferrer">Guía de crustáceos ↗</a></div>');
}
const GUARANTEED_CATCH_BY_BAIT={
 "Fish Flake":["Anchovy","Butterflyfish","Halibut","Blowfish","Porgy","Clownfish","Sea Bass","Sea Horse","Muskellunge","Horse Mackerel","Squid","Moray Eel","Olive Flounder","Tilapia","Napoleanfish","Surgeonfish","Zebra Turkeyfish","Walleye","Angelfish","Ray"],
 "Fish Stick":["Rock Blackfish","Hammerhead shark","Tuna","Mahi Mahi","Blue Marlin","Weakfish","Oarfish","Football fish","Sunfish","Cobia"],
 "Fish Oil":["Barred Knifejaw","Trout","Coelacanth","Saw Shark"],
 "Crab Stick":["Barred Knifejaw","Whale Shark","White Shark","Parrotfish"]
};
function guaranteedBaitReferenceCard(){
 const rows=Object.entries(GUARANTEED_CATCH_BY_BAIT).map(([bait,fish])=>[esc(bait),fmt(fish.length),esc(fish.join(", "))]);
 return card("Cebos de captura garantizada · reglas oficiales",
  '<p>La tabla del juego indica qué especies garantiza cada cebo procesado. El cebo requiere materiales: esta lista no significa que fabricarlo sea gratis.</p>'+
  table(["Cebo","Peces","Capturas garantizadas"],rows)+
  note("Fish Flake, Fish Stick, Fish Oil y Crab Stick son cebos garantizados según las reglas del juego. Las probabilidades de drops de mapas son una mecánica distinta."));
}
function crustaceanTrapMaterialCost(trap){
 const lines=Object.entries(trap.ingredients||{}).map(([name,qty])=>({name,qty,price:marketBuyPrice(name)}));
 const known=lines.every(line=>line.price!==null);
 return {known,total:known?lines.reduce((sum,line)=>sum+line.qty*line.price,0):null};
}
function crustaceanOptionCost(option){
 const lines=Object.entries(option.ingredients||{});
 if(!lines.length)return {label:"Sin chum",cost:0,complete:true};
 const priced=lines.map(([name,qty])=>({name,qty,price:marketBuyPrice(name)}));
 const complete=priced.every(row=>row.price!==null);
 return {label:priced.map(row=>row.qty+" "+row.name).join(" + "),cost:complete?priced.reduce((sum,row)=>sum+row.qty*row.price,0):null,complete};
}
function fishProcessingReferenceCard(){
 const data=FISH_PROCESSING_DATA;
 if(!data)return card("Fish Market: procesado de peces",note("Las recetas oficiales no están cargadas.","warn"));
 return card("Fish Market · recetas y rentabilidad estacional",
  '<p>Las recetas cambian según la estación y cada tanda produce una unidad. Se separan el coste de comprar ingredientes al floor P2P, su coste de oportunidad con ventas completadas y el ingreso neto posible del producto procesado. El tiempo es acumulado para una sola cola, sin suponer slots paralelos ni boosts.</p>'+
  '<div class="grid grid-auto">'+
   selectField("Producto procesado","fishProcessingProduct",Object.keys(data.recipes).map(name=>[name,name]),"Fish Flake")+
   selectField("Estación","fishProcessingSeason",[["spring","Primavera"],["summer","Verano"],["autumn","Otoño"],["winter","Invierno"]],"spring")+
   field("Tandas","fishProcessingBatches","1","1","number")+
  '</div><div class="page-actions">'+actionButton("Calcular receta y rentabilidad","fish-processing-calc","btn btn-primary")+'</div>'+
  '<div id="fishProcessingResult"></div>'+
  '<p class="help">Fuente oficial: <a href="https://github.com/sunflower-land/sunflower-land/blob/'+esc(CRUSTACEANS_DATA.officialSourceCommit)+'/src/features/game/types/fishProcessing.ts" target="_blank" rel="noopener noreferrer">fishProcessing.ts</a>. Precios ausentes o comisiones desconocidas quedan pendientes.</p>');
}
function p2pLastSalePrice(name){
 const item=getMarketItem(name),price=number(item?.latest);
 return price!==null&&price>0?price:null;
}
function calculateFishProcessing(){
 const host=$("#fishProcessingResult");if(!host)return;
 const product=$("#fishProcessingProduct")?.value,season=$("#fishProcessingSeason")?.value;
 const batches=Math.max(1,Math.min(10000,Math.floor(number($("#fishProcessingBatches")?.value)||1)));
 const recipe=FISH_PROCESSING_DATA?.recipes?.[product],duration=FISH_PROCESSING_DATA?.timeSeconds?.[product];
 if(!recipe||!recipe.seasons?.[season]||!Number.isFinite(Number(duration))){host.innerHTML=note("Selecciona un producto y una estación válidos.","warn");return;}
 const ingredients={...recipe.base,...recipe.seasons[season]};
 const rows=Object.entries(ingredients).map(([name,quantity])=>{
  const required=quantity*batches,floor=marketBuyPrice(name),lastSale=p2pLastSalePrice(name),fee=currentFee(name);
  const opportunity=lastSale!==null&&fee!==null?lastSale*(1-fee):null;
  return {name,perBatch:quantity,required,floor,lastSale,opportunity,
   buyCost:floor!==null?floor*required:null,
   opportunityCost:opportunity!==null?opportunity*required:null};
 });
 const buyComplete=rows.every(row=>row.buyCost!==null),opportunityComplete=rows.every(row=>row.opportunityCost!==null);
 const buyCost=buyComplete?rows.reduce((sum,row)=>sum+row.buyCost,0):null;
 const opportunityCost=opportunityComplete?rows.reduce((sum,row)=>sum+row.opportunityCost,0):null;
 const outputSale=p2pLastSalePrice(product),outputFee=currentFee(product);
 const revenue=outputSale!==null&&outputFee!==null?outputSale*batches*(1-outputFee):null;
 const profitBuy=revenue!==null&&buyCost!==null?revenue-buyCost:null;
 const profitOwn=revenue!==null&&opportunityCost!==null?revenue-opportunityCost:null;
 const warnings=[
  ...rows.filter(row=>row.floor===null).map(row=>"Sin floor P2P de "+row.name),
  ...rows.filter(row=>row.opportunityCost===null).map(row=>"Sin venta completada o comisión para valorar "+row.name),
  ...(revenue===null?["Sin última venta completada o comisión verificable para "+product]:[])
 ];
 host.innerHTML='<div class="grid grid-auto">'+
  metric("Tandas",fmt(batches),product+" · "+({spring:"Primavera",summer:"Verano",autumn:"Otoño",winter:"Invierno"}[season]))+
  metric("Tiempo base total",productionDuration(Number(duration)*batches),"Una cola, sin boosts")+
  metric("Compra de ingredientes",flower(buyCost),buyComplete?"Floor P2P de todos los insumos":"Faltan cotizaciones")+
  metric("Coste de oportunidad",flower(opportunityCost),opportunityComplete?"Última venta neta de comisión":"Faltan ventas/comisiones")+
  metric("Venta neta del producto",flower(revenue),outputSale===null?"Sin venta completada":outputFee===null?"Comisión pendiente":"Última venta menos comisión")+
  metric("Beneficio comprando insumos",flower(profitBuy))+
  metric("Beneficio usando inventario",flower(profitOwn))+'</div>'+
  table(["Ingrediente","Por tanda","Total","Floor P2P/unidad","Compra total","Última venta","Oportunidad neta total"],rows.map(row=>[
   marketItemCell(row.name),fmt(row.perBatch),fmt(row.required),flower(row.floor),flower(row.buyCost),flower(row.lastSale),flower(row.opportunityCost)
  ]))+
  note("No incluye coste de edificio, combustible, herramientas ni multiplicadores. "+(warnings.length?"Pendiente: "+warnings.join("; "):"Todos los precios y tasas necesarios están disponibles."),warnings.length?"warn":"green");
 addAudit("Pesca","Procesado · "+product+" · "+season,[batches,...rows.map(row=>row.name+" × "+row.required),outputSale,outputFee],
  ["Receta oficial = ingredientes base + ingredientes de estación.","Compra = cantidad requerida × floor P2P.","Oportunidad = cantidad requerida × última venta completada × (1 − comisión).","Ingreso neto = tandas × última venta completada del producto × (1 − comisión).","Beneficio = ingreso neto − coste de compra u oportunidad.","Tiempo = segundos oficiales por tanda × número de tandas."],
  "Compra "+flower(buyCost)+" · Oportunidad "+flower(opportunityCost)+" · Venta neta "+flower(revenue)+" · Beneficio compra "+flower(profitBuy),
  warnings);
}
function fishMapPieceReferenceCard(){
 const data=FISH_MAP_PIECE_DATA;
 if(!data)return card("Piezas de mapas · Marine Marvels",note("Las probabilidades oficiales no están cargadas.","warn"));
 return card("Piezas de mapas · probabilidades por capítulo",
  '<p>Probabilidad de obtener una pieza de Marine Marvel al capturar cada especie. Combina las probabilidades base con las reglas específicas del capítulo seleccionado. No es la probabilidad de capturar el pez ni la de completar el mapa.</p>'+
  '<div class="grid grid-auto">'+selectField("Capítulo","fishMapPieceChapter",[["base","Base"],...Object.keys(data.chapters).map(name=>[name,name])],"base")+'</div>'+
  '<div id="fishMapPieceMeta" class="statline"></div><div id="fishMapPieceRows"></div>'+
  '<p class="help">Fuente oficial: <a href="https://github.com/sunflower-land/sunflower-land/blob/'+esc(CRUSTACEANS_DATA.officialSourceCommit)+'/src/features/game/types/fishing.ts" target="_blank" rel="noopener noreferrer">fishing.ts · getMapPieceFishTriggers()</a>. Las reglas del capítulo sustituyen a la regla base del mismo pez.</p>');
}
function renderFishMapPieceTriggers(){
 const host=$("#fishMapPieceRows");if(!host)return;
 const selected=$("#fishMapPieceChapter")?.value||"base",data=FISH_MAP_PIECE_DATA;
 const merged=new Map((data?.base||[]).map(row=>[row.fish,row]));
 for(const row of data?.chapters?.[selected]||[])merged.set(row.fish,row);
 const rows=[...merged.values()].sort((a,b)=>a.fish.localeCompare(b.fish,"es"));
 host.innerHTML=table(["Pez capturado","Marine Marvel","Probabilidad de pieza"],rows.map(row=>[
  marketItemCell(row.fish),esc(row.marvel),(row.odds*100).toLocaleString("es-ES",{maximumFractionDigits:3})+"%"
 ]),"No hay reglas de mapas documentadas para este capítulo.");
 const meta=$("#fishMapPieceMeta");if(meta)meta.textContent=rows.length+" peces con probabilidad documentada · "+(selected==="base"?"valores base":"capítulo "+selected);
}
function fishChumReferenceCard(){
 return card("Chum · cantidades oficiales y coste P2P",
  '<p>Cantidad de material necesaria para crear una unidad de chum. Incluye cebos de pesca y chum para trampas de crustáceos. El coste usa floor P2P unitario verificado; las cotizaciones ausentes quedan pendientes.</p>'+
  '<div class="grid grid-auto">'+field("Buscar chum","fishChumSearch","Ej. Crab, Gold, Carrot")+'</div>'+
  '<div id="fishChumMeta" class="statline"></div><div id="fishChumRows"></div>'+
  '<p class="help">Fuente oficial: <a href="https://github.com/sunflower-land/sunflower-land/blob/'+esc(CRUSTACEANS_DATA.officialSourceCommit)+'/src/features/game/types/fishing.ts" target="_blank" rel="noopener noreferrer">fishing.ts</a> y <a href="https://github.com/sunflower-land/sunflower-land/blob/'+esc(CRUSTACEANS_DATA.officialSourceCommit)+'/src/features/game/types/crustaceans.ts" target="_blank" rel="noopener noreferrer">crustaceans.ts</a>.</p>');
}
function renderFishChumRows(){
 const host=$("#fishChumRows");if(!host)return;
 const q=String($("#fishChumSearch")?.value||"").trim().toLocaleLowerCase("es");
 const rows=Object.entries(FISH_CHUM_AMOUNTS).filter(([name])=>!q||name.toLocaleLowerCase("es").includes(q)).sort((a,b)=>a[0].localeCompare(b[0],"es"));
 host.innerHTML=table(["Material de chum","Cantidad","Floor P2P/unidad","Coste por chum"],rows.map(([name,amount])=>{
  const price=marketBuyPrice(name);
  return [marketItemCell(name),fmt(amount),flower(price),flower(price!==null?price*amount:null)];
 }),"No hay materiales que coincidan.");
 const meta=$("#fishChumMeta");if(meta)meta.textContent=rows.length+" de "+Object.keys(FISH_CHUM_AMOUNTS).length+" materiales de chum.";
}
function crustaceansReferenceCard(){
 const data=CRUSTACEANS_DATA;
 if(!data)return card("Crab Pot y Mariner Pot",note("Catálogo de crustáceos no disponible en esta versión.","warn"));
 const trapMetrics=data.traps.map(trap=>{
  const cost=crustaceanTrapMaterialCost(trap);
  return metric(esc(trap.name),fmt(trap.priceCoins)+" Coins",
   "Nivel "+trap.level+" · "+trap.durationHours+" h · stock "+trap.stock+" · materiales "+Object.entries(trap.ingredients).map(([name,qty])=>qty+" "+name).join(" + ")+
   " · coste P2P "+(cost.known?flower(cost.total):"pendiente"));
 }).join("");
 return card("Crab Pot, Mariner Pot y 16 crustáceos",
  '<p>El chum determina el crustáceo. La Crab Pot produce uno cada 4 h y la Mariner Pot uno cada 8 h, antes de aplicar potenciadores. Coins y materiales FLOWER se mantienen en unidades separadas.</p>'+
  '<div class="grid grid-auto">'+trapMetrics+'</div>'+
  '<div class="grid grid-auto">'+field("Buscar crustáceo o chum","crustaceanSearch","Nombre de especie o ingrediente")+selectField("Trampa","crustaceanTrap",[["all","Ambas trampas"],...data.traps.map(trap=>[trap.name,trap.name])],"all")+'</div>'+
  '<div id="crustaceanMeta" class="statline"></div><div id="crustaceanRows"></div>'+
  '<p class="help">Datos de referencia actualizados el '+esc(data.updatedAt)+'. Los materiales sin cotización P2P permanecen pendientes; el precio Coins de la trampa no se convierte a FLOWER.</p>');
}
function renderCrustaceans(){
 const host=$("#crustaceanRows");if(!host)return;
 const query=String($("#crustaceanSearch")?.value||"").trim().toLocaleLowerCase("es"),trap=$("#crustaceanTrap")?.value||"all";
 const data=CRUSTACEANS_DATA,rows=(data?.entries||[]).filter(entry=>
  (trap==="all"||entry.trap===trap)&&(!query||[entry.name,entry.trap,...entry.chums.flatMap(option=>Object.keys(option.ingredients||{})),...entry.usedIn].join(" ").toLocaleLowerCase("es").includes(query)));
 const byTrap=new Map((data?.traps||[]).map(item=>[item.name,item]));
 const chumText=entry=>entry.chums.map(option=>{
  const result=crustaceanOptionCost(option);
  return result.label+(result.cost===null?" · precio pendiente":result.cost===0?" · sin coste de chum":" · "+flower(result.cost));
 }).join(" / ");
 host.innerHTML=table(["Crustáceo","Trampa","Chum posible","Tiempo base","Usos conocidos"],rows.map(entry=>[
  marketItemCell(entry.name),esc(entry.trap),esc(chumText(entry)),fmt(byTrap.get(entry.trap)?.durationHours||0)+" h",
  entry.usedIn.length?esc(entry.usedIn.join(", ")):"Sin uso de cebo registrado"
 ]),"No hay crustáceos que coincidan con la búsqueda.");
 const meta=$("#crustaceanMeta");if(meta)meta.textContent=rows.length+" de "+(data?.entries?.length||0)+" especies · el coste no incluye Coins ni fabricación de trampas.";
}
function bindCrustaceans(){
 $("#crustaceanSearch")?.addEventListener("input",renderCrustaceans);
 $("#crustaceanTrap")?.addEventListener("change",renderCrustaceans);
 $("#fishMapPieceChapter")?.addEventListener("change",renderFishMapPieceTriggers);
 $("#fishChumSearch")?.addEventListener("input",renderFishChumRows);
 renderCrustaceans();renderFishMapPieceTriggers();renderFishChumRows();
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
function flowerPlanRankOptions(){return [[0,"Sin skill"],[1,"Rango 1"],[2,"Rango 2"],[3,"Rango 3"]];}
function flowerPlanFarmRank(name){
 const skills=farmObject()?.bumpkin?.skills||{};
 const raw=skills[name];
 return Math.max(0,Math.min(3,Math.floor(Number(raw?.level??raw?.rank??raw)||0)));
}
function flowerPlanSeason(){
 const selected=$("#flowerPlanSeason")?.value;
 return selected||String(farmObject()?.season?.season||readLocal("sfl_flower_plan_season","spring")).toLowerCase();
}
function flowerPlanSeed(){
 const name=$("#flowerPlanSeed")?.value||readLocal("sfl_flower_plan_seed","Sunpetal Seed");
 return FLOWER_RULES_DATA?.seeds?.find(seed=>seed.name===name)||FLOWER_RULES_DATA?.seeds?.[0]||null;
}
function flowerPlanDiscovery(seedName,crossbreed,state){
 return FLOWER_RULES_DATA.flowers.find(item=>item.seed===seedName&&
  Array.isArray(state.discovered[item.name])&&state.discovered[item.name].includes(crossbreed))||null;
}
function flowerPlanResult(){
 const seed=flowerPlanSeed();if(!seed)return null;
 const season=flowerPlanSeason();
 const crossbreed=$("#flowerPlanCrossbreed")?.value||readLocal("sfl_flower_plan_crossbreed",Object.keys(seed.crossbreedAmounts)[0]||"");
 if(!Object.prototype.hasOwnProperty.call(seed.crossbreedAmounts,crossbreed))return null;
 const farmState=flowerFarmState(),batches=Math.max(1,Math.floor(Number($("#flowerPlanBatches")?.value)||1));
 const rank=(id,key,name)=>Math.max(0,Math.min(3,Math.floor(Number($("#"+id)?.value??readLocal(key,flowerPlanFarmRank(name)))||0)));
 const blooming=rank("flowerPlanBlooming","sfl_flower_blooming_rank","Blooming Boost");
 const power=rank("flowerPlanPower","sfl_flower_power_rank","Flower Power");
 const abode=rank("flowerPlanAbode","sfl_flower_abode_rank","Flowery Abode");
 const crown=$("#flowerPlanCrown")?.checked===true;
 const fox=$("#flowerPlanFox")?.checked===true;
 const blossom=$("#flowerPlanBlossom")?.checked===true;
 const moth=$("#flowerPlanMoth")?.checked===true;
 const legendary=$("#flowerPlanLegendary")?.checked===true;
 const boosts=FLOWER_RULES_DATA.boosts;
 let growthSeconds=seed.plantSeconds;
 growthSeconds*=crown?boosts.growth.flowerCrown:1;
 growthSeconds*=fox?boosts.growth.flowerFox:1;
 growthSeconds*=boosts.growth.bloomingBoost[blooming];
 growthSeconds*=boosts.growth.flowerPower[power];
 growthSeconds*=boosts.growth.floweryAbode[abode];
 if(blossom)growthSeconds/=boosts.windowedGrowth.blossomHourglass;
 if(moth)growthSeconds/=boosts.windowedGrowth.mothShrine;
 const seasonal=(FLOWER_RULES_DATA.seasons[season]||[]).includes(seed.name);
 const crossbreedQty=seed.crossbreedAmounts[crossbreed]*batches;
 const seedQty=batches,inventoryKnown=!!farmState.farm;
 const owned=inventoryKnown?farmState.qty(crossbreed):null;
 const missing=owned===null?null:Math.max(0,crossbreedQty-owned);
 const floor=marketBuyPrice(crossbreed);
 const cashCost=missing===null?(floor!==null?crossbreedQty*floor:null):missing===0?0:floor!==null?missing*floor:null;
 const last=marketPrice(crossbreed),crossFee=currentFee(crossbreed);
 const opportunityCost=last!==null&&crossFee!==null?crossbreedQty*last*(1-crossFee):null;
 const flower=flowerPlanDiscovery(seed.name,crossbreed,farmState);
 const outputQty=batches*(1+(legendary?boosts.guaranteedHarvest.legendaryShrine:0));
 const outputPrice=flower?marketPrice(flower.name):null;
 const outputFee=flower?currentFee(flower.name):null;
 const revenue=flower&&outputPrice!==null&&outputFee!==null?outputQty*outputPrice*(1-outputFee):null;
 const cashProfit=revenue!==null&&cashCost!==null?revenue-cashCost:null;
 const opportunityProfit=revenue!==null&&opportunityCost!==null?revenue-opportunityCost:null;
 return {seed,season,crossbreed,batches,seedQty,crossbreedQty,seasonal,growthSeconds,blooming,power,abode,crown,fox,blossom,moth,legendary,
  inventoryKnown,owned,missing,floor,cashCost,last,crossFee,opportunityCost,flower,outputQty,outputPrice,outputFee,revenue,cashProfit,opportunityProfit};
}
function flowerPlanCheckbox(id,label,key){
 return '<label class="field"><span>'+esc(label)+'</span><input type="checkbox" id="'+id+'" '+(readLocal(key,false)===true?"checked":"")+'></label>';
}
function renderFlowerPlanPreview(){
 const host=$("#flowerPlanPreview");if(!host||!FLOWER_RULES_DATA)return;
 const result=flowerPlanResult();if(!result)return;
 host.innerHTML='<div class="grid grid-auto">'+
  metric("Semilla",esc(result.seed.name),"Bumpkin "+result.seed.bumpkinLevel.level+" · "+productionDuration(result.seed.plantSeconds))+
  metric("Cruce por flor",fmt(result.seed.crossbreedAmounts[result.crossbreed])+" "+esc(result.crossbreed),"Recurso requerido por Flower Bed")+
  metric("Disponibilidad estacional",result.seasonal?"Disponible":"No disponible",result.season)+
  metric("Crecimiento modelado",productionDuration(result.growthSeconds),"Boosts seleccionados")+
  metric("Flor de salida",result.flower?esc(result.flower.name):"No identificada",result.flower?"Coincide con tu historial de descubrimientos":"El juego la mantiene dirty hasta cosechar")+
  metric("Cruces totales",fmt(result.crossbreedQty),fmt(result.seedQty)+" semilla(s) consumidas")+
  '</div>'+
  note("El resultado floral se determina por tu historial de descubrimientos conectado. Sin esa información no se inventa un nombre. El precio de la semilla en tienda se paga en Coins y no se mezcla con FLOWER.",result.seasonal?"green":"warn");
}
function flowerPlannerPageCard(){
 if(!FLOWER_RULES_DATA)return "";
 const state=flowerFarmState(),seed=flowerPlanSeed()||FLOWER_RULES_DATA.seeds[0];
 const season=flowerPlanSeason(),crossbreed=String(readLocal("sfl_flower_plan_crossbreed",Object.keys(seed.crossbreedAmounts)[0]||""));
 const seedOptions=FLOWER_RULES_DATA.seeds.map(item=>[item.name,item.name+" · "+productionDuration(item.plantSeconds)]);
 const crossbreedOptions=Object.entries(seed.crossbreedAmounts).sort((a,b)=>a[0].localeCompare(b[0])).map(([name,qty])=>[name,name+" · "+qty+" requeridos"]);
 const seasonOptions=[["spring","Primavera"],["summer","Verano"],["autumn","Otoño"],["winter","Invierno"]];
 const rankOptions=flowerPlanRankOptions();
 return card("Plan de plantación y cruce · reglas oficiales",
  '<p>La plantación consume una semilla y una cantidad fija del recurso de cruce. El nombre de la flor depende de tus descubrimientos: no existe una ruleta genética universal. Los recursos y las flores se valoran con el P2P propio de AlarmaSFL; la semilla de tienda en Coins se mantiene fuera del cálculo FLOWER.</p>'+
  '<div class="toolbar">'+
   selectField("Semilla","flowerPlanSeed",seedOptions,seed.name)+
   selectField("Recurso de cruce","flowerPlanCrossbreed",crossbreedOptions,crossbreedOptions.some(x=>x[0]===crossbreed)?crossbreed:crossbreedOptions[0]?.[0])+
   selectField("Temporada","flowerPlanSeason",seasonOptions,season)+
   field("Lotes / Flower Beds","flowerPlanBatches","1",String(readLocal("sfl_flower_plan_batches",1)),"number")+
  '</div>'+
  '<div class="toolbar">'+
   selectField("Blooming Boost","flowerPlanBlooming",rankOptions,String(readLocal("sfl_flower_blooming_rank",flowerPlanFarmRank("Blooming Boost"))))+
   selectField("Flower Power","flowerPlanPower",rankOptions,String(readLocal("sfl_flower_power_rank",flowerPlanFarmRank("Flower Power"))))+
   selectField("Flowery Abode","flowerPlanAbode",rankOptions,String(readLocal("sfl_flower_abode_rank",flowerPlanFarmRank("Flowery Abode"))))+
  '</div>'+
  '<div class="toolbar">'+
   flowerPlanCheckbox("flowerPlanCrown","Flower Crown · ×0,5 tiempo","sfl_flower_plan_crown")+
   flowerPlanCheckbox("flowerPlanFox","Flower Fox · ×0,9 tiempo","sfl_flower_plan_fox")+
   flowerPlanCheckbox("flowerPlanBlossom","Blossom Hourglass · ×1,35 velocidad completa","sfl_flower_plan_blossom")+
   flowerPlanCheckbox("flowerPlanMoth","Moth Shrine · ×1,35 velocidad completa","sfl_flower_plan_moth")+
   flowerPlanCheckbox("flowerPlanLegendary","Legendary Shrine · +1 flor garantizada","sfl_flower_plan_legendary")+
  '</div>'+
  '<div id="flowerPlanPreview"></div>'+
  actionButton("Calcular coste y resultado P2P","flower-plan-calc","btn btn-primary")+
  '<div id="flowerPlanResult"></div>'+
  '<p class="help">Blossom Hourglass y Moth Shrine aceleran solo durante las ventanas que se solapan con el crecimiento; marcarlos supone cobertura completa y es un escenario máximo. No se incluyen bonos aleatorios de Humming Bird, Butterfly, Desert Rose, Chicory, Salt Crystal Flower ni Petalled Perk porque dependen de critical hits cuyas probabilidades no se están suponiendo.</p>');
}
async function loadFlowerRulesData(){
 if(FLOWER_RULES_DATA)return FLOWER_RULES_DATA;
 try{
  const response=await fetch("./data/flower-breeding.json",{cache:"force-cache"});
  if(!response.ok)throw new Error("HTTP "+response.status);
  const data=await response.json();
  if(data.schema!=="alarmasfl-flower-breeding-v1"||data.seeds?.length!==7||data.flowers?.length!==53||
    Object.keys(data.seasons||{}).length!==4)
   throw new Error("Catálogo oficial de flores incompleto.");
  FLOWER_RULES_DATA=data;return data;
 }catch(error){console.warn("No se pudo cargar el catálogo oficial de flores:",error);return null;}
}
function calculateFlowerPlan(){
 const result=flowerPlanResult(),host=$("#flowerPlanResult");
 if(!host)return;
 if(!result){host.innerHTML=note("Selecciona una semilla y un recurso de cruce válidos.","warn");return;}
 const buyQty=result.missing===null?result.crossbreedQty:result.missing;
 const buyCost=buyQty===0?0:result.floor!==null?buyQty*result.floor:null;
 const cashProfit=result.revenue!==null&&buyCost!==null?result.revenue-buyCost:null;
 const rows=[
  ["Semilla de flor",result.seed.name,fmt(result.seedQty)+" unidad(es) · Coins de tienda excluidos"],
  ["Recurso de cruce",result.crossbreed,fmt(result.crossbreedQty)+" unidad(es)"]
 ];
 host.innerHTML='<div class="grid grid-auto">'+
  metric("Flores esperadas",fmt(result.outputQty),result.flower?esc(result.flower.name):"Nombre no descubierto")+
  metric("Tiempo de crecimiento",productionDuration(result.growthSeconds),result.seasonal?"Disponible en la temporada":"Fuera de temporada")+
  metric("Floor P2P del cruce",flower(result.floor),"Compra de recursos faltantes")+
  metric("Coste de caja P2P",flower(buyCost),result.inventoryKnown?"Descuenta inventario real":"Inventario desconocido")+
  metric("Coste de oportunidad",flower(result.opportunityCost),"Última venta del cruce neta de comisión")+
  metric("Venta neta estimada",flower(result.revenue),result.flower?"Última venta P2P neta de comisión":"Pendiente: flor sin identificar")+
  metric("Resultado de caja",flower(cashProfit),"No incluye semilla en Coins")+
  metric("Margen de oportunidad",flower(result.opportunityProfit),"No incluye semilla de tienda en Coins")+
 '</div>'+
 table(["Entrada","Tipo","Cantidad / valoración"],rows)+
 note(result.seasonal?"La semilla está disponible para plantar en la temporada elegida.":"La semilla no está disponible en la temporada seleccionada.",result.seasonal?"green":"warn")+
 note("Se consume 1 semilla por Flower Bed; el recurso de cruce usa la cantidad oficial por semilla. Legendary Shrine añade +1 flor garantizada. La flor de salida solo se valora si está descubierta y hay cotización P2P y comisión.",result.flower?"green":"warn");
 addAudit("Flores","Cruce "+result.seed.name+" × "+result.crossbreed,
  [result.seed.name,result.crossbreed,result.season,result.batches,result.seedQty,result.crossbreedQty,result.owned,result.floor,result.last,result.crossFee,
   result.flower?.name||"No identificada",result.outputQty,result.outputPrice,result.outputFee,result.growthSeconds,result.blooming,result.power,result.abode,result.crown,result.fox,result.blossom,result.moth,result.legendary],
  ["Semillas requeridas = lotes × 1 por Flower Bed.","Recurso de cruce = lotes × cantidad oficial de la semilla.","Nombre de flor = primera flor de esa semilla cuyo historial de descubrimientos contiene el cruce; si no existe, queda dirty hasta cosechar.","Tiempo = tiempo base × Flower Crown × Flower Fox × Blooming Boost × Flower Power × Flowery Abode; las ventanas temporales se estiman con cobertura completa.","Compra de caja = recursos faltantes × floor P2P.","Coste de oportunidad = total del cruce × última venta P2P neta de comisión.","Venta neta = flores × última venta P2P × (1 − comisión).","El coste de semilla en Coins y las bonificaciones aleatorias de cosecha quedan fuera."],
  "Cruce "+flower(result.floor)+" · Venta "+flower(result.revenue)+" · Caja "+flower(cashProfit),
  [...(!result.seasonal?["La semilla no está disponible en esta temporada."]:[]),...(!result.inventoryKnown?["No hay granja conectada: no se descuentan existencias del cruce."]:[]),
   ...(!result.flower?["La combinación no está en tus descubrimientos; no se inventa la flor de salida."]:[]),
   ...(result.floor===null?["Falta floor P2P del recurso de cruce."]:[]),
   ...(result.revenue===null?["Falta flor identificada, última venta P2P o comisión."]:[])]);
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
  flowerPlannerPageCard()+
  card("Flower gifting calculator",'<div class="flower-gift-controls">'+selectField("Flower","flowerGiftFlower",flowerOptions,"Red Pansy")+selectField("Bumpkin","flowerGiftNPC",npcOptions,"betty")+'</div><div id="flowerGiftResult"></div>'+
   '<p class="help">Total = flower base points + the Bumpkin favorite bonus + Blossom Bonding skill. The favorite bonus is not multiplied by market prices.</p>')+
  '<p class="flower-source-note">Crossbreed combinations are a community-maintained reference, not a complete official game endpoint. Seed details and gifting bonuses are read from the public game rules. Image files first load from ChuckFresco and fall back to the game artwork repository.</p>';
}
function bindFlowers(){
 renderFlowerGroups();renderFlowerGiftResult();renderFlowerPlanPreview();
 const seedNode=$("#flowerPlanSeed");
 if(seedNode)seedNode.addEventListener("change",()=>{
  const selected=FLOWER_RULES_DATA.seeds.find(item=>item.name===seedNode.value);
  writeLocal("sfl_flower_plan_seed",seedNode.value);
  if(selected)writeLocal("sfl_flower_plan_crossbreed",Object.keys(selected.crossbreedAmounts)[0]||"");
  render();
 });
 for(const [id,key] of [
  ["flowerPlanCrossbreed","sfl_flower_plan_crossbreed"],["flowerPlanSeason","sfl_flower_plan_season"],
  ["flowerPlanBatches","sfl_flower_plan_batches"],["flowerPlanBlooming","sfl_flower_blooming_rank"],
  ["flowerPlanPower","sfl_flower_power_rank"],["flowerPlanAbode","sfl_flower_abode_rank"],
  ["flowerPlanCrown","sfl_flower_plan_crown"],["flowerPlanFox","sfl_flower_plan_fox"],
  ["flowerPlanBlossom","sfl_flower_plan_blossom"],["flowerPlanMoth","sfl_flower_plan_moth"],
  ["flowerPlanLegendary","sfl_flower_plan_legendary"]
 ]){
  const element=$("#"+id);if(element)element.addEventListener("change",()=>{
   writeLocal(key,element.type==="checkbox"?element.checked:element.value);
   renderFlowerPlanPreview();
  });
 }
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
 card("Calculadora de rentabilidad · app Android","<p>Calcula inversión, compra, venta, punto de equilibrio, comisión aplicable al objeto, resultado neto y ROI. Si es un recurso, escribe su nombre para resolver la tasa según isla, VIP y mejoras del perfil.</p>"+
 '<div class="grid grid-auto">'+field("Objeto / recurso","appTradeItem","Nombre exacto o clase de objeto")+field("Inversión total (FLOWER)","appTradeInvestment","Ej. 6.3")+field("Precio de compra por unidad","appTradeBuy","Ej. 0.0063")+field("Precio de venta por unidad","appTradeSell","Ej. 0.0069")+'</div>'+
 actionButton("Calcular rentabilidad","market-profit-calc","btn btn-primary")+'<div id="appTradeResult"></div>');
}
function newsPage(){return card("Novedades de Sunflower Land","<p>Utiliza anuncios de Discord publicados por el equipo del juego. La fuente debe devolver el dato y la fecha; no se crean noticias manuales como si fueran oficiales.</p>"+actionButton("Actualizar novedades","load-announcements","btn btn-primary")+'<div id="announcementRows"></div>');}

async function loadCraftingData(){
 if(CRAFTING_DATA)return CRAFTING_DATA;
 try{
  const response=await fetch("./data/crafting-recipes.json",{cache:"force-cache"});
  if(!response.ok)throw new Error("HTTP "+response.status);
  const data=await response.json();
  const recipes=data?.recipes||{};
  if(data.schema!=="alarmasfl-crafting-recipes-v1"||Object.keys(recipes).length!==48)throw new Error("Catálogo de crafteo incompleto o no válido.");
  for(const recipe of Object.values(recipes)){
   if(!recipe.name||!recipe.category||!recipe.ingredients||typeof recipe.ingredients!=="object")throw new Error("Receta incompleta: "+(recipe.name||"sin nombre"));
   if(recipe.layout!==null&&(!Array.isArray(recipe.layout)||recipe.layout.length!==9))throw new Error("Forma de crafteo no válida: "+recipe.name);
  }
  CRAFTING_DATA=data;return data;
 }catch(error){console.warn("No se pudo cargar el catálogo de crafteo:",error);return null;}
}
async function loadPetData(){
 if(state.petData)return state.petData;
 try{
  const response=await fetch("./data/pets-and-recipes.json",{cache:"force-cache"});
  if(!response.ok)throw new Error("HTTP "+response.status);
  const data=await response.json();
  if(data.schema!=="alarmasfl-official-pet-and-recipe-data-v1"||!data.foodXP||!data.petTypes)throw new Error("Catálogo de mascotas no válido");
  state.petData=data;return data;
 }catch(error){console.warn("No se pudo cargar el catálogo de mascotas:",error);return null;}
}
function petPriceMap(){
 const data=state.petData;if(!data)return {};
 const names=new Set(Object.keys(data.resources||{}));
 for(const recipe of Object.values(data.recipes||{}))for(const ingredient of Object.keys(recipe.ingredients||{}))names.add(ingredient);
 const out={};for(const name of names)out[name]=marketPrice(name);
 return out;
}
function petCurrentLevel(){
 return CORE.petLevelFromXP(state.petCurrentXP);
}
function petPlanNow(){
 return CORE.petPlan(state.petData,{
  petType:state.petType,isNFT:state.petClass==="nft",level:petCurrentLevel(),currentXP:state.petCurrentXP,targetLevel:state.petTargetLevel,
  selectedFoods:state.petFoods,prices:petPriceMap(),boosts:state.petBoosts
 });
}
function petFarmList(){
 const farm=farmObject(),catalog=state.petData?.petTypes||{};
 if(!farm)return [];
 const roster=farmPetRoster(farm),rows=[];
 const resolveType=(name,traits,explicit)=>{
  const preferred=String(traits?.type||explicit||"");
  if(preferred&&catalog[preferred])return preferred;
  const match=Object.entries(catalog).find(([type,meta])=>(meta.commonNames||[]).includes(name)||type===name);
  return match?.[0]||"";
 };
 for(const pet of roster.common){
  const type=resolveType(pet.name,null,null);
  if(!type||!catalog[type]||catalog[type].nft)continue;
  const xp=number(pet.xp);
  rows.push({id:String(pet.id),name:pet.name,type,nft:false,experience:xp??0,
   energy:number(pet.energy)??0,level:CORE.petLevelFromXP(xp??0),placedCount:pet.placedCount||0,pet});
 }
 for(const pet of roster.nfts){
  const type=resolveType(pet.name,pet.traits,null);
  if(!type||!catalog[type]||!catalog[type].nft)continue;
  const xp=number(pet.xp);
  rows.push({id:String(pet.id),name:pet.name,type,nft:true,experience:xp??0,
   energy:number(pet.energy)??0,level:CORE.petLevelFromXP(xp??0),placedCount:pet.placed?1:0,pet});
 }
 return rows;
}
function petRecipeCost(recipe,prices){
 const rows=Object.entries(recipe?.ingredients||{});if(!rows.length)return {cost:null,missing:[]};
 const missing=rows.filter(([name])=>number(prices[name])===null).map(([name])=>name);
 return {cost:missing.length?null:rows.reduce((sum,[name,qty])=>sum+Number(qty)*Number(prices[name]),0),missing};
}
function petShrineRows(){
 const data=state.petData,prices=petPriceMap();
 return data.shrines.map(shrine=>{
  const rows=Object.entries(shrine.ingredients),missing=rows.filter(([name])=>number(prices[name])===null);
  const cost=missing.length?null:rows.reduce((sum,[name,qty])=>sum+qty*Number(prices[name]),0);
  return [esc(shrine.name),esc(shrine.effect),esc(rows.map(([name,qty])=>qty+" "+name).join(", ")),
   shrine.durationHours+" h",cost===null?"Datos P2P incompletos":flower(cost),cost===null?"—":flower(cost/(shrine.durationHours/24)),
   '<span class="tag '+(missing.length?"":"positive")+'">'+(missing.length?"Faltan "+missing.length+" precios":"Calculado")+'</span>'];
 });
}
function petsPage(){
 const data=state.petData;
 if(!data)return card("Mascotas y buscadores",emptyState("Catálogo pendiente","No se pudo cargar el catálogo oficial de mascotas y recetas. Los demás módulos siguen disponibles."));
 const farmPets=petFarmList(),plan=petPlanNow(),prices=petPriceMap();
 const petType=data.petTypes[state.petType]||data.petTypes.Dog;
 const typeOptions=Object.entries(data.petTypes).map(([name,type])=>[name,name+((type.commonNames||[]).length&&type.nft?" · Común/NFT":type.nft?" · NFT":" · Común")]);
 const petClassOptions=[...((petType.commonNames||[]).length?[["common","Común"]]:[]),...(petType.nft?[["nft","NFT"]]:[])];
 if(!petClassOptions.some(([v])=>v===state.petClass)){state.petClass=petClassOptions[0]?.[0]||"common";writeLocal("sfl_pet_class",state.petClass);}
 const currentLevel=plan.level;
 const petXpToNext=CORE.petXPForLevel(currentLevel+1)-state.petCurrentXP;
 const selectedRows=plan.foodRows.map(food=>{
  const cost=food.cost===null?"Sin cotización de ingredientes":flower(food.cost);
  const efficiency=food.cost!==null&&food.energy>0?flower(food.cost/food.energy)+"/energía":"—";
  const checked=state.petFoods[food.name]!==false?"checked":"";
  const missing=food.missingIngredients.length?"Faltan: "+food.missingIngredients.join(", "):"";
  return '<tr><td><label class="pet-food-check"><input type="checkbox" data-pet-food="'+esc(food.name)+'" data-pet-tier="'+food.tier+'" '+checked+'><span>'+esc(food.name)+'</span></label></td><td>'+food.baseXP+'</td><td>'+fmt(food.xp)+'</td><td>'+fmt(food.energy)+'</td><td>'+esc(food.building||"—")+'</td><td>'+cost+'</td><td>'+efficiency+'</td><td>'+esc(missing)+'</td></tr>';
 }).join("");
 const tierCards=["easy","medium","hard"].map(tier=>{
  const t=plan.tiers[tier];
  const label={easy:"Fácil",medium:"Media",hard:"Difícil"}[tier];
  return metric(label,t.requestCount+" petición(es) al día",t.selectedCount+" comidas activas · "+(t.averageXP?fmt(t.averageXP)+" XP media":"sin selección"));
 }).join("");
 const fetchRows=plan.fetches.map(item=>{
  const cost=item.costPerSearch===null?"—":flower(item.costPerSearch);
  const value=item.marketValue===null?"No vendible / sin cotización":flower(item.marketValue);
  const profit=item.profit===null?"—":(item.profit>=0?"+":"")+flower(item.profit);
  return [esc(item.resource),fmt(item.levelRequired),fmt(item.energy),fmt(item.amount),cost,value,profit];
 });
 const petRows=farmPets.map(pet=>[
  esc(pet.name),esc(pet.type),pet.nft?"NFT":"Común",fmt(pet.level),fmt(pet.experience),fmt(pet.energy),
  pet.placedCount?tag("Colocada ×"+pet.placedCount,"good"):tag("No colocada"),
  '<button class="btn btn-sm btn-soft" data-pet-import="'+esc(pet.type)+'" data-pet-nft="'+(pet.nft?"1":"0")+'" data-pet-xp="'+pet.experience+'" data-pet-id="'+esc(pet.id)+'">Usar mascota</button>'
 ]);
 const requestCounts=plan.requests.easy+" fácil · "+plan.requests.medium+" media · "+plan.requests.hard+" difícil";
 const estimatedCost=plan.costKnown?(plan.freeFeeding?flower(0):flower(plan.dailyCost)):"Parcial · faltan precios";
 const days=plan.daysToTarget===null?"—":fmt(Math.ceil(plan.daysToTarget))+" días";
 const boostLabels=[
  ["walrusOnesie","Walrus Onesie (+5 energía)"],["houndShrine","Hound Shrine (+100 XP por comida)"],
  ["petBowls","Pet Bowls (+10 XP por comida)"],["beastShoes","Beast Shoes (+100 media / +250 difícil)"],
  ["pawAura","Paw Aura (alimentación gratis)"],["vipPawPrints","VIP durante Paw Prints (+5 energía)"]
 ];
 const boostHTML=boostLabels.map(([key,label])=>'<label class="pet-boost"><input type="checkbox" data-pet-boost="'+key+'" '+(state.petBoosts[key]?"checked":"")+'><span>'+label+'</span></label>').join("");
 const categories=Object.entries(petType.fetches||{}).length;
 const resourceInfo=petType.categories.map((cat,index)=>cat+" (desbloqueo "+(index===0?3:index===1?7:25)+")").join(" · ");
 const foodLimit=field("Límite de coste por energía","petCostLimit","Ej. 0.0005",state.petCostLimit);
 return card("Proyección de mascota y coste de alimentación",
  '<p>Usa el XP total de la mascota y elige su especie. AlarmaSFL aplica los umbrales oficiales de alimentación diaria, energía y XP, incluyendo los boosts marcados. El coste de comida se calcula con las recetas oficiales y los precios P2P disponibles para cada ingrediente.</p>'+
  '<div class="grid grid-auto">'+
   selectField("Tipo de mascota","petType",typeOptions,state.petType)+
   selectField("Clase","petClass",petClassOptions,state.petClass)+
   field("XP total actual","petCurrentXP","0",String(state.petCurrentXP),"number")+
   field("Nivel objetivo","petTargetLevel","30",String(state.petTargetLevel),"number")+
   metric("Nivel calculado",fmt(currentLevel),"Siguiente nivel en "+fmt(petXpToNext)+" XP")+
  '</div>'+
  '<div class="pet-boosts">'+boostHTML+
   selectField("Aura NFT","petAura",[['none','Sin aura'],['common','Common Aura ×1.5'],['rare','Rare Aura ×2'],['mythic','Mythic Aura ×3']],state.petBoosts.aura||"none")+
   selectField("Bib NFT","petBib",[['baby','Baby Bib (+0 XP)'],['collar','Collar (+5 XP)'],['gold','Gold Necklace (+10 XP)']],state.petBoosts.bib||"baby")+
  '</div>'+
  '<div class="grid grid-auto">'+
   metric("XP diario estimado",fmt(plan.dailyXP),"Promedio de las comidas seleccionadas")+
   metric("Energía diaria",fmt(plan.dailyEnergy),"Incluye nivel, aura y Walrus Onesie")+
   metric("Coste diario",estimatedCost,plan.freeFeeding?"Paw Aura activo":plan.unpricedFoodCount+" comidas sin precio completo")+
   metric("Coste por energía",plan.costPerEnergy===null?"—":fmt(plan.costPerEnergy),"FLOWER por punto de energía")+
   metric("Tiempo al nivel objetivo",days,"Restan "+fmt(plan.xpRemaining)+" XP")+
   metric("Peticiones diarias",requestCounts,petType.nft?"NFT":"Mascota común")+
  '</div>'+
  '<div class="grid grid-auto">'+tierCards+'</div>'+
  '<div class="page-actions">'+actionButton("Todas las comidas","pet-food-all","btn btn-soft")+
   actionButton("Ninguna comida","pet-food-none","btn btn-soft")+
   actionButton("Aplicar límite de coste","pet-food-filter","btn btn-soft")+
   actionButton("Exportar configuración","pet-export","btn")+
   actionButton("Importar configuración","pet-import","btn")+
   '<input id="petFile" type="file" accept="application/json,.json" hidden></div>'+
  foodLimit+
  card("Comidas por dificultad",'<p>Las mascotas piden una comida al azar de cada grupo desbloqueado. NFT: por debajo del nivel 30 pide 1/1/1; del 30 al 199, 1/2/1; desde el 200, 1/2/2. Mascotas comunes: 1 fácil y 1 media hasta el nivel 9; desde el 10 añaden una difícil.</p>'+
   '<div class="table-wrap"><table><thead><tr><th>Comida</th><th>XP base</th><th>XP con boosts</th><th>Energía</th><th>Estación</th><th>Coste ingredientes</th><th>FLOWER/energía</th><th>Precios pendientes</th></tr></thead><tbody>'+selectedRows+'</tbody></table></div>')+
  card("Recursos que puede buscar",'<p>Los recursos se desbloquean por nivel y categoría de mascota. La cantidad incluye los perks de nivel 15, 18, 50, 60, 100 y 150. El Acorn no tiene precio P2P; Fossil Shell entrega un recurso aleatorio.</p>'+
   table(["Recurso","Nivel","Energía","Cantidad estimada","Coste por búsqueda","Valor P2P","Margen estimado"],fetchRows,"No hay recursos desbloqueados para este nivel."))+
  card("Mascotas detectadas en tu granja",table(["Mascota","Tipo","Clase","Nivel","XP","Energía","Colocación",""],petRows,"El perfil no incluye mascotas colocadas o el formato aún no se ha reconocido.")+
   (farmPets.length?"":'<p class="help">Puedes seleccionar especie y XP manualmente. No se modifica la granja.</p>'))+
  card("Razas, categorías y recursos",
   table(["Tipo","Mascotas","Categorías","Recursos de búsqueda"],Object.entries(data.petTypes).map(([name,type])=>[
    esc(name+(type.nft?" · NFT":" · común")),esc((type.commonNames||[]).join(", ")+(type.nft?" · NFT disponible":"")),esc(type.categories.join(", ")),esc(type.fetches.map(x=>x[0]+" (nivel "+x[1]+")").join(" · "))
   ])))+
  card("Niveles y perks de mascota",table(["Nivel","XP total","Perk"],data.levels.map(x=>[fmt(x.level),fmt(x.xp),esc(x.perk)])))+
  card("Santuarios y coste de activación",
   '<p>El coste usa los precios P2P de sus materiales. Acorn no es comerciable, por lo que algunos santuarios quedan parciales y se deben valorar con el coste de energía de búsqueda.</p>'+
   table(["Santuario","Efecto","Materiales","Duración","Coste conocido","Coste/día","Estado"],petShrineRows()))+
  note("El huevo de mascota cuesta 150.000 Coins. La proyección muestra una media diaria porque los pedidos de comida son aleatorios. No incluye XP social, negligencia, siestas ni efectos temporales que no se hayan activado en los controles. Las ventas de Acorn y Fossil Shell no se calculan porque no son objetos vendibles.")
 );
}

function petePage(){
 return card("Misiones de Pumpkin Pete","<p>Guarda preguntas reales que te envía el bot para crear tu propio archivo buscable. La base pública de PrimerasCripto contiene 45 preguntas; el bot oficial sigue siendo la fuente de la misión diaria.</p>"+
 '<div class="grid grid-auto">'+field("Pregunta / misión","peteQuestion","Texto o título de la misión")+field("Respuesta / opción recomendada","peteAnswer","Opción exacta")+field("Recompensa FLOWER","peteReward","0")+field("Coste P2P (FLOWER)","peteCost","0")+'</div>'+
 '<div class="page-actions">'+actionButton("Guardar en mi archivo","pete-save","btn btn-primary")+' '+actionButton("Evaluar misión","pete-calc","btn btn-soft")+' '+actionButton("Exportar archivo","pete-export","btn btn-soft")+' '+actionButton("Importar archivo","pete-import","btn")+'<input id="peteArchiveFile" type="file" accept="application/json,.json" hidden></div>'+
 '<div id="peteResult"></div><div class="grid grid-auto">'+field("Buscar pregunta o respuesta","peteSearch","Escribe palabras clave")+'</div><div id="peteArchiveRows"></div>'+
 '<div class="page-actions"><a class="btn btn-sm btn-soft" href="https://primerascripto.com/es/sunflower-land/misiones-pumpkin-pete/" target="_blank" rel="noopener noreferrer">Consultar las 45 misiones publicadas ↗</a> <a class="btn btn-sm btn-soft" href="https://t.me/pumpkin_pete_bot" target="_blank" rel="noopener noreferrer">Abrir bot oficial ↗</a></div>'+
 '<p class="help">AlarmaSFL no se conecta a tu Telegram ni lee mensajes privados. El archivo local contiene solo las preguntas que tú guardes.</p>');
}
function renderPeteArchive(){
 const host=$("#peteArchiveRows");if(!host)return;
 const all=parseStored("sfl_pete_archive",[]),query=String($("#peteSearch")?.value||"").trim().toLocaleLowerCase("es");
 const rows=all.map((item,index)=>({item,index})).filter(({item})=>!query||[item.question,item.answer,item.reward].join(" ").toLocaleLowerCase("es").includes(query));
 host.innerHTML=table(["Pregunta","Respuesta guardada","Recompensa FLOWER",""],rows.map(({item,index})=>[
  esc(item.question),esc(item.answer),esc(item.reward||"—"),'<button class="btn btn-sm btn-danger" data-pete-delete="'+index+'">Eliminar</button>'
 ]),"No hay preguntas guardadas que coincidan.");
}
function bindPeteArchive(){const search=$("#peteSearch");search?.addEventListener("input",renderPeteArchive);renderPeteArchive();}
function videosPage(){
 return card("Biblioteca de vídeos","<p>Catálogo local de enlaces útiles, ordenados por tema. Accede también al directorio público de tutoriales de PrimerasCripto y guarda aquí tus referencias.</p>"+
  '<div class="page-actions"><a class="btn btn-sm btn-soft" href="https://primerascripto.com/es/sunflower-land/videos/" target="_blank" rel="noopener noreferrer">Abrir biblioteca de vídeos de PrimerasCripto ↗</a></div>'+
  '<div class="grid grid-auto">'+field("Título","videoTitle","Nombre del vídeo")+field("Tema","videoTopic","Ej. pesca, animales, habilidades")+field("Enlace HTTPS","videoUrl","https://...")+'</div>'+
  '<div class="page-actions">'+actionButton("Guardar vídeo","video-add","btn btn-primary")+'</div>'+
  '<div class="grid grid-auto">'+field("Buscar en mis vídeos","videoSearch","Título o tema")+'</div><div id="videoArchiveRows"></div>'+
  '<p class="help">Los enlaces añadidos por ti se guardan en este navegador, no se publican ni se sincronizan automáticamente.</p>');
}
function renderVideoArchive(){
 const host=$("#videoArchiveRows");if(!host)return;
 const all=parseStored("sfl_video_library",[]),query=String($("#videoSearch")?.value||"").trim().toLocaleLowerCase("es");
 const rows=all.map((item,index)=>({item,index})).filter(({item})=>!query||[item.title,item.topic,item.url].join(" ").toLocaleLowerCase("es").includes(query));
 host.innerHTML=table(["Vídeo","Tema","Enlace",""],rows.map(({item,index})=>[
  esc(item.title),esc(item.topic||"General"),'<a href="'+esc(item.url)+'" target="_blank" rel="noopener noreferrer">Ver vídeo ↗</a>',
  '<button class="btn btn-sm btn-danger" data-video-delete="'+index+'">Eliminar</button>'
 ]),"Aún no has guardado vídeos.");
}
function bindVideosArchive(){const search=$("#videoSearch");search?.addEventListener("input",renderVideoArchive);renderVideoArchive();}
function shopCatalogItem(name){
 return SHOP_CATALOG_DATA?.items?.find(item=>item.name===name)||null;
}
function shopLiveStock(item){
 const farm=farmObject();if(!farm||!farm.stock||!Object.prototype.hasOwnProperty.call(farm.stock,item.name))return null;
 return number(farm.stock[item.name]);
}
function shopIngredientSet(item){
 const base={...(item.ingredients||{})};
 if(item.name==="Oil Drill"){
  const raw=farmObject()?.bumpkin?.skills?.["Oil Rig"];
  const rank=Math.max(0,Math.min(3,Math.floor(number(raw)||0)));
  if(rank>0){
   const match=item.ingredientVariants?.oilRigRanks?.find(row=>row.level===rank);
   if(match)return {...match.ingredients};
  }
 }
 return base;
}
function shopFilterItems(){
 const category=$("#shopCategory")?.value||"";
 const query=String($("#shopSearch")?.value||"").trim().toLowerCase();
 return (SHOP_CATALOG_DATA?.items||[]).filter(item=>
  (!category||item.category===category)&&(!query||item.name.toLowerCase().includes(query)));
}
function renderShopCatalog(){
 const host=$("#shopCatalogRows");if(!host||!SHOP_CATALOG_DATA)return;
 const rows=shopFilterItems().map(item=>{
  const stock=shopLiveStock(item),daily=SHOP_CATALOG_DATA.dailyRestockReference[item.name];
  const ingredients=Object.entries(shopIngredientSet(item)).map(([name,qty])=>fmt(qty)+" "+name).join(" + ")||"Sin materiales";
  const restock=item.restock?item.restock.npc+" · "+item.restock.gemCost+" Gems":"No aplica";
  return [marketItemCell(item.name),item.category,fmt(item.price)+" Coins",esc(ingredients),
   item.baseStock===null?"No publicado":fmt(item.baseStock),
   stock===null?"No disponible":fmt(stock),
   daily===undefined?"—":"+"+fmt(daily)+"/día",esc(restock),
   item.disabled?tag("Deshabilitado","warn"):""];
 });
 host.innerHTML=table(["Artículo","Categoría","Precio","Materiales","Stock base","Stock actual","Reposición diaria","Recarga NPC","Estado"],rows);
 const count=shopFilterItems().length;
 const summary=$("#shopFilterCount");if(summary)summary.textContent=count+" artículos";
}
function shopPurchaseQuote(item,quantity){
 const qty=Math.max(1,Math.floor(number(quantity)||1)),farm=farmObject();
 const stock=shopLiveStock(item),coinBalance=farm?number(farm.coins):null;
 const coinCost=(item.price??0)*qty,ingredients=shopIngredientSet(item),inventory=farm?farmInventory():{};
 const materialRows=Object.entries(ingredients).map(([name,amount])=>{
  const required=amount*qty,owned=farm?inventoryAmount(inventory[name]):null;
  const missing=owned===null?null:Math.max(0,required-owned),floor=marketBuyPrice(name);
  const opportunity=marketPrice(name),fee=currentFee(name);
  const cashCost=missing===0?0:missing!==null&&floor!==null?missing*floor:null;
  const opportunityCost=opportunity!==null&&fee!==null?required*opportunity*(1-fee):null;
  return {name,required,owned,missing,floor,cashCost,opportunityCost};
 });
 const materialsComplete=materialRows.every(row=>row.cashCost!==null);
 const materialCash=materialsComplete?materialRows.reduce((sum,row)=>sum+row.cashCost,0):null;
 const opportunityComplete=materialRows.every(row=>row.opportunityCost!==null);
 const materialOpportunity=opportunityComplete?materialRows.reduce((sum,row)=>sum+row.opportunityCost,0):null;
 const maxByCoins=coinBalance===null?null:item.price>0?Math.floor(coinBalance/item.price):Infinity;
 const maxByStock=stock===null?null:Math.max(0,Math.floor(stock));
 const maxByMaterials=materialRows.length&&materialRows.every(row=>row.owned!==null)?
  Math.min(...materialRows.map(row=>row.required>0?Math.floor((row.owned/row.required)*qty):Infinity)):materialRows.length?null:Infinity;
 const maxPurchasable=[maxByCoins,maxByStock,maxByMaterials].every(value=>value!==null)?Math.min(maxByCoins,maxByStock,maxByMaterials):null;
 return {quantity:qty,farm,stock,coinBalance,coinCost,coinMissing:coinBalance===null?null:Math.max(0,coinCost-coinBalance),
  materialRows,materialCash,materialOpportunity,maxPurchasable};
}
function shopsPage(){
 if(!SHOP_CATALOG_DATA)return card("Tiendas, stock y reposición",emptyState("Catálogo no disponible","No se pudo cargar el catálogo oficial de tiendas."));
 const farm=farmObject(),items=SHOP_CATALOG_DATA.items;
 const categories=[["","Todas"],["crop","Semillas de cultivos"],["fruit","Semillas de frutas"],["flower","Semillas de flores"],
  ["greenhouse_crop","Semillas de invernadero"],["greenhouse_fruit","Frutas de invernadero"],
  ["workbench_tool","Herramientas Workbench"],["treasure_tool","Herramientas de tesoro"]];
 const selected=String(readLocal("sfl_shop_item","Axe")),selectedItem=shopCatalogItem(selected)||items.find(x=>x.name==="Axe")||items[0];
 const options=items.map(item=>[item.name,item.name+" · "+fmt(item.price)+" Coins"]);
 const restockRows=SHOP_CATALOG_DATA.restockRules.map(rule=>[esc(rule.npc),esc(rule.category),fmt(rule.gemCost)+" Gems",esc(rule.scope)]);
 const liveCount=farm?items.filter(item=>shopLiveStock(item)!==null).length:0;
 return card("Tiendas · catálogo oficial, stock y compras",
  '<p>El stock base del juego no es necesariamente tu stock actual: edificios y habilidades pueden modificarlo. La pantalla prioriza el stock de tu perfil conectado; el stock base solo sirve como referencia. Los precios de semillas y herramientas están en Coins, los materiales de herramientas se valoran con floor P2P y las recargas NPC se pagan con Gems.</p>'+
  '<div class="grid grid-auto">'+metric("Artículos catalogados",fmt(items.length),"44 semillas · 11 Workbench · 2 tesoro")+
   metric("Stock actual disponible",farm?fmt(liveCount)+" / "+fmt(items.length):"No conectado","Artículos con cantidad recibida")+
   metric("Categorías",fmt(categories.length-1),"Semillas, herramientas y tesoro")+
   metric("Herramientas con reposición diaria",fmt(Object.keys(SHOP_CATALOG_DATA.dailyRestockReference).length),"Referencia separada de Gems")+
  '</div>'+
  '<div class="toolbar">'+selectField("Categoría","shopCategory",categories,"")+
   field("Buscar artículo","shopSearch","Semilla o herramienta")+
   '<span id="shopFilterCount" class="help">'+fmt(items.length)+" artículos</span>"+
  '</div><div id="shopCatalogRows"></div>')+
 card("Calculadora de compra",
  '<p>Calcula precio en Coins, materiales, disponibilidad en stock y máximo comprable. Los materiales se valoran aparte; no se convierten Coins a FLOWER.</p>'+
  '<div class="toolbar">'+selectField("Artículo","shopItem",options,selectedItem.name)+field("Cantidad","shopQuantity","1",String(readLocal("sfl_shop_quantity",1)),"number")+'</div>'+
  '<div id="shopPurchasePreview"></div>'+actionButton("Calcular compra","shop-calc","btn btn-primary")+'<div id="shopResult"></div>')+
 card("Coste de recarga de los NPC",
  '<p>Estas recargas no son reposiciones diarias automáticas: restablecen la categoría indicada pagando Gems.</p>'+
  table(["NPC","Catálogo","Coste","Alcance"],restockRows)+
  note("El botón genérico shops.restocked cobra 1 × BB_TO_GEM_RATIO Gem y reinicia el stock general a INITIAL_STOCK, conservando excepciones de semillas especiales. La cantidad exacta en Gems depende del ratio BB_TO_GEM_RATIO.")+
  table(["Herramienta","Reposición diaria de referencia"],Object.entries(SHOP_CATALOG_DATA.dailyRestockReference).map(([name,qty])=>[esc(name),"+"+fmt(qty)+"/día"]))+
  '<p class="help">Stock base y precio se extraen del código oficial. Las cantidades diarias se mantienen solo para las cinco herramientas de minado con reposición conocida; no se extrapolan a semillas, Rod ni herramientas de tesoro.</p>');
}
async function loadShopCatalog(){
 if(SHOP_CATALOG_DATA)return SHOP_CATALOG_DATA;
 try{
  const response=await fetch("./data/shop-catalog.json",{cache:"force-cache"});
  if(!response.ok)throw new Error("HTTP "+response.status);
  const data=await response.json();
  if(data.schema!=="alarmasfl-shop-catalog-v1"||data.items?.length!==57||
   data.items.filter(x=>["crop","fruit","flower","greenhouse_crop","greenhouse_fruit"].includes(x.category)).length!==44||
   data.items.filter(x=>x.category==="workbench_tool").length!==11||
   data.items.filter(x=>x.category==="treasure_tool").length!==2)
   throw new Error("Shop catalog incomplete.");
  SHOP_CATALOG_DATA=data;return data;
 }catch(error){console.warn("No se pudo cargar el catálogo de tiendas:",error);return null;}
}
function bindShops(){
 const category=$("#shopCategory"),search=$("#shopSearch"),item=$("#shopItem"),qty=$("#shopQuantity");
 if(category)category.addEventListener("change",renderShopCatalog);
 if(search)search.addEventListener("input",renderShopCatalog);
 if(item)item.addEventListener("change",()=>writeLocal("sfl_shop_item",item.value));
 if(qty)qty.addEventListener("change",()=>writeLocal("sfl_shop_quantity",qty.value));
 renderShopCatalog();
}
function calculateShopPurchase(){
 const item=shopCatalogItem($("#shopItem")?.value||readLocal("sfl_shop_item","Axe")),host=$("#shopResult");
 if(!host)return;
 if(!item){host.innerHTML=note("Selecciona un artículo oficial del catálogo.","warn");return;}
 const quote=shopPurchaseQuote(item,$("#shopQuantity")?.value||readLocal("sfl_shop_quantity",1));
 const rows=quote.materialRows.map(row=>[
  marketItemCell(row.name),fmt(row.required),row.owned===null?"Desconocido":fmt(row.owned),
  row.missing===null?"Desconocido":fmt(row.missing),flower(row.floor),flower(row.cashCost),flower(row.opportunityCost)
 ]);
 host.innerHTML='<div class="grid grid-auto">'+
  metric("Precio unitario",fmt(item.price)+" Coins",item.category)+
  metric("Coste Coins",fmt(quote.coinCost)+" Coins","Saldo actual: "+(quote.coinBalance===null?"No disponible":fmt(quote.coinBalance)))+
  metric("Materiales a comprar",flower(quote.materialCash),"Solo faltantes a comprar")+
  metric("Coste de oportunidad",flower(quote.materialOpportunity),"Materiales a última venta neta")+
  metric("Stock actual",quote.stock===null?"No disponible":fmt(quote.stock),"Stock base "+(item.baseStock===null?"no publicado":fmt(item.baseStock)))+
  metric("Máximo comprable",quote.maxPurchasable===null?"Desconocido":fmt(quote.maxPurchasable),"Limitado por Coins, stock e ingredientes conocidos")+
 '</div>'+
 (rows.length?table(["Material","Necesario","Inventario","Falta","Floor P2P","Compra P2P","Oportunidad neta"],rows):note("No requiere materiales adicionales; solo Coins."))+
 note(item.disabled?"Este artículo aparece deshabilitado en el código oficial y no se considera disponible.":"La calculadora no realiza compras; solo estima coste y restricciones.",item.disabled?"warn":"")+
 note(item.restock?"Recarga de categoría: "+item.restock.npc+" por "+item.restock.gemCost+" Gems.":"Sin regla de recarga NPC en este catálogo.");
 addAudit("Tiendas","Compra · "+item.name,[item.name,item.category,item.price,quote.quantity,quote.coinBalance,quote.coinCost,quote.stock,item.baseStock,
  ...quote.materialRows.map(row=>row.name+": "+row.required+"; tengo "+row.owned+"; falta "+row.missing)],
  ["Coins = precio oficial × cantidad.","Materiales = receta oficial de la herramienta × cantidad.","Faltantes = máximo(0, requerido − inventario real).",
   "Compra P2P de materiales = faltantes × floor P2P.","Coste de oportunidad = materiales totales × última venta neta de comisión.",
   "Máximo comprable = mínimo entre stock, Coins e ingredientes conocidos."],
  "Coins "+fmt(quote.coinCost)+" · Materiales P2P "+flower(quote.materialCash)+" · Máximo "+fmt(quote.maxPurchasable),
  [...(quote.stock===null?["No hay stock actual de este artículo en el perfil."]:[]),
   ...(quote.coinBalance===null?["No hay saldo Coins recibido en el perfil."]:[]),
   ...quote.materialRows.filter(row=>row.floor===null).map(row=>"Falta floor P2P de "+row.name),
   ...quote.materialRows.filter(row=>row.owned===null).map(row=>"Inventario desconocido de "+row.name),
   ...(item.disabled?["Artículo deshabilitado por el juego."]:[])]);
}


function statisticsPage(){
 const market=Array.isArray(state.marketItems)?state.marketItems:[];
 const sequence=Array.isArray(state.sequenceItems)?state.sequenceItems:[];
 const inventoryKnown=!!farmObject(),inventory=inventoryKnown?farmInventory():{};
 const itemName=item=>String(item?.name??item?.item??item?.tokenName??item?.title??"");
 const named=market.map(item=>({item,name:itemName(item)})).filter(x=>x.name);
 const floorCount=named.filter(x=>marketBuyPrice(x.name)!==null).length;
 const saleCount=named.filter(x=>marketPrice(x.name)!==null).length;
 const bothCount=named.filter(x=>marketBuyPrice(x.name)!==null&&marketPrice(x.name)!==null).length;
 const categoryCounts={};
 for(const x of named){const category=String(x.item?.category??x.item?.type??"Sin categoría");categoryCounts[category]=(categoryCounts[category]||0)+1;}
 const inventoryRows=Object.entries(inventory).map(([name,raw])=>{
  const quantity=inventoryAmount(raw),price=marketPrice(name),fee=currentFee(name);
  const gross=price!==null?quantity*price:null;
  const net=CORE.inventoryValue(quantity,price,fee);
  return {name,quantity,price,fee,gross,net};
 }).sort((a,b)=>(b.net??b.gross??-1)-(a.net??a.gross??-1));
 const grossValues=inventoryRows.filter(x=>x.gross!==null);
 const netValues=inventoryRows.filter(x=>x.net!==null);
 const grossTotal=grossValues.reduce((sum,x)=>sum+x.gross,0);
 const netTotal=netValues.reduce((sum,x)=>sum+x.net,0);
 const missingPrices=inventoryRows.filter(x=>x.price===null).length;
 const missingFees=inventoryRows.filter(x=>x.price!==null&&x.net===null).length;
 const marketUpdated=state.marketMeta?.updatedAt??state.marketMeta?.fetchedAt??state.marketMeta?.lastUpdated??null;
 const catalogs=[
  ["Cultivos",PRODUCTION_DATA?.crops?.length??0],
  ["Frutas",PRODUCTION_DATA?.fruits?.length??0],
  ["Invernadero",PRODUCTION_DATA?.greenhouse?.length??0],
  ["Edificios",BUILDINGS_DATA?.buildings?.length??0],
  ["Recetas de crafteo",CRAFTING_DATA?.recipeCount??Object.keys(CRAFTING_DATA?.recipes||{}).length],
  ["Capítulos",CHAPTER_CALENDAR_DATA?.chapters?.length??0],
  ["Artículos de Eldric",FACTION_ECONOMY_DATA?.shopItems?.length??0],
  ["Flores",FLOWER_RULES_DATA?.flowers?.length??0],
  ["Semillas de flores",FLOWER_RULES_DATA?.seeds?.length??0]
 ];
 const categoryRows=Object.entries(categoryCounts).sort((a,b)=>b[1]-a[1]).map(([name,count])=>[esc(name),fmt(count)]);
 const inventoryTable=inventoryRows.slice(0,40).map(x=>[
  marketItemCell(x.name),fmt(x.quantity),flower(x.price),flower(x.gross),flower(x.net),
  x.price===null?"Sin cotización":x.net===null?"Falta comisión":"Completo"
 ]);
 return card("Estadísticas · mercado e inventario",
  '<p>Resumen calculado con el mercado P2P y el perfil conectado. Los valores son parciales cuando faltan cotizaciones o comisiones; nunca se sustituyen con precios NPC.</p>'+
  '<div class="grid grid-auto">'+
   metric("Objetos del mercado",fmt(named.length),"Sequence: "+fmt(sequence.length))+
   metric("Con floor de compra",fmt(floorCount),fmt(named.length?floorCount/named.length*100:0)+"% de cobertura")+
   metric("Con última venta",fmt(saleCount),fmt(named.length?saleCount/named.length*100:0)+"% de cobertura")+
   metric("Con compra y venta",fmt(bothCount),"Ambas cotizaciones disponibles")+
   metric("Inventario",inventoryKnown?fmt(inventoryRows.length)+" tipos":"No conectado",inventoryKnown?"Perfil conectado":"Conecta granja para valorar")+
   metric("Valor bruto inventario",inventoryKnown?flower(grossTotal):"Pendiente",fmt(grossValues.length)+" tipos con precio")+
   metric("Valor neto inventario",inventoryKnown?flower(netTotal):"Pendiente",fmt(netValues.length)+" tipos con precio y comisión")+
   metric("Pendientes",fmt(missingPrices+missingFees),fmt(missingPrices)+" sin precio · "+fmt(missingFees)+" sin comisión")+
  '</div>'+
  '<p class="help">Última actualización del mercado: '+esc(marketUpdated?announcementDateLabel(marketUpdated):"No expuesta por el estado del mercado")+'</p>')+
 card("Cobertura de catálogo",
  table(["Catálogo","Elementos cargados"],catalogs.map(([name,count])=>[esc(name),fmt(count)]))+
  note("El recuento indica datos cargados en esta sesión, no la cantidad total de objetos que existen en el juego.")+
  pageLink("market","Abrir mercado P2P","btn btn-soft"))+
 card("Mercado por categoría",
  table(["Categoría","Anuncios / objetos"],categoryRows))+
 card("Inventario · valoración por objeto",
  '<p class="help">Se muestran hasta 40 objetos, ordenados por valor neto disponible. La valoración neta descuenta la comisión del perfil cuando está disponible.</p>'+
  table(["Objeto","Cantidad","Floor P2P","Valor bruto","Valor neto","Estado"],inventoryTable)+
  pageLink("inventory","Abrir inventario completo","btn btn-soft"));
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
function calculationResult(title,value,items=[],status="complete"){
 const tone=status==="complete"?"result-good":status==="pending"?"result-pending":"result-neutral";
 return '<section class="calculation-result '+tone+'" role="status" aria-live="polite"><div class="calculation-result-main"><span>'+esc(title)+'</span><strong>'+esc(value)+'</strong></div>'+
  (items.length?'<div class="calculation-result-details">'+items.map(([label,amount])=>'<div><span>'+esc(label)+'</span><b>'+esc(amount)+'</b></div>').join('')+'</div>':'')+'</section>';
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
  const e=nodeEconomy(item);
  const costParts=item.recipe.map(([name,count])=>({name,count,price:marketBuyPrice(name)}));
  const details={
   cycles:e.cycles,quantity:e.quantity,p:e.price,gross:e.gross,net:e.net,
   uses:e.requiredTools,ownedTools:e.ownedTools,missingTools:e.missingTools,
   recipeCost:e.recipeBuy,recipeOpportunity:e.recipeOpportunity,coins:e.coins,
   stock:item.stock,restock:item.restock,tool:item.tool,scenario:e.scenario,factor:e.factor,
   cashBeforeCoins:e.cashBeforeCoins,economicBeforeCoins:e.economicBeforeCoins
  };
  return {item,details,costParts};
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
function bindRecipes(){
 const select=$("#officialRecipe");
 if(select)select.addEventListener("change",()=>{const recipe=recipeByName(select.value);if(recipe)fillRecipeForm(recipe);});
 const search=$("#craftSearch"),category=$("#craftCategory");
 if(search)search.addEventListener("input",renderCraftingCatalog);
 if(category)category.addEventListener("change",renderCraftingCatalog);
 const catalog=$("#craftingCatalog");
 if(catalog)catalog.addEventListener("click",event=>{
  const button=event.target.closest("[data-craft-load]");if(!button)return;
  const name=button.getAttribute("data-craft-load"),recipe=recipeByName(name,"crafting");
  if(!fillRecipeForm(recipe))return;
  if(select)select.value=name;
  showToast("Receta cargada: "+name);
 });
 if(state.page==="crafting")renderCraftingCatalog();
}
function bindPage(){
 if(state.page==="map")bindMap();
 if(state.page==="pets")bindPets();
 if(state.page==="buildings")bindBuildings();
 if(state.page==="aging-shed")bindAgingShed();
 if(state.page==="resource-nodes")bindResourceNodes();
 if(state.page==="expansions")bindExpansions();
 if(state.page==="skills")bindSkills();
 if(state.page==="simulator")bindSimulatorSkills();
 if(state.page==="production")bindProduction();
 if(state.page==="market")bindMarket();
 if(state.page==="collectibles"){bindCollectibles();renderCollectibles();}
 if(state.page==="audit")renderAudit();
 if(state.page==="alerts")renderAlarms();
 if(state.page==="inventory"){bindInventoryPage();renderInventoryCompare();renderInventoryHistory();}
 if(state.page==="guide"){renderChecklist();renderGuideProgression();$("#guideExpansionCount")?.addEventListener("input",renderGuideProgression);$("#guideIsland")?.addEventListener("change",renderGuideProgression);}
 if(state.page==="factions")bindFactionEconomy();
 if(state.page==="shops")bindShops();
 if(state.page==="chests")bindChests();
 if(state.page==="auctions")bindAuctionsAdvanced();
 if(state.page==="flowers")bindFlowers();
 if(state.page==="fishing"){bindFishingGuide();bindCrustaceans();}
 if(state.page==="pumpkin-pete-quests")bindPeteArchive();
 if(state.page==="videos")bindVideosArchive();
 if(state.page==="factions"){renderFactionItems();loadCommunityLeaderboard("marksLeaderboard","marksLeaderboard","ranking de marks");}
 if(state.page==="chapter"){renderChapterItems();loadCommunityLeaderboard("ticketLeaderboard","ticketLeaderboard","ranking de tickets");}
 if(state.page==="statistics")loadCommunityLeaderboard("statsLeaderboard","statsLeaderboard","estadísticas globales");
 if(state.page==="cooking"||state.page==="crafting"){bindRecipes();renderRecipeSaved();}
 if(state.page==="simulator")renderBoostNotes();
 if(state.page==="animals"&&$("#animalMode")){
  $("#animalMode").value=state.animalMode;
  $("#animalMode").onchange=()=>{state.animalMode=$("#animalMode").value;writeLocal("sfl_animal_mode",state.animalMode);render();};
 }
 if(state.page==="events"||state.page==="news")loadAnnouncements(false);
 if(state.page==="auctions")loadAuctions();
}

function bindInventoryPage(){
 const search=$("#inventorySearch"),category=$("#inventoryCategory");
 const filterRows=()=>{
  const query=String(search?.value||"").trim().toLocaleLowerCase("es"),selected=category?.value||"all";
  $$("#inventoryTable tbody tr").forEach(row=>{
   const rowCategory=String(row.querySelector("td:nth-child(2)")?.textContent||"").trim();
   const matchesText=!query||row.textContent.toLocaleLowerCase("es").includes(query);
   row.hidden=!(matchesText&&(selected==="all"||rowCategory===selected));
  });
 };
 search?.addEventListener("input",filterRows);category?.addEventListener("change",filterRows);
 const bindNumeric=(selector,kind,label,dataKey)=>{
  for(const input of $$("#inventoryTable "+selector)){
   input.addEventListener("change",()=>{
    const item=input.dataset[dataKey];if(!item)return;
    const raw=input.value.trim(),key=inventoryReferenceKey(kind,item);
    if(raw===""){
     delete state.references[key];addAudit("Inventario",label+" eliminado",[item],["Se eliminó el dato manual por unidad; no se sustituyó por un precio de mercado."],"Dato manual sin definir.",[]);
     render();showToast(label+" eliminado.");return;
    }
    const amount=number(raw);
    if(amount===null||amount<0){const previous=number(state.references[key]);input.value=previous===null?"":String(previous);showToast("El valor debe ser un número igual o mayor que cero.");return;}
    state.references[key]=amount;
    addAudit("Inventario",label+" actualizado",[item,amount],["Dato introducido manualmente por unidad.","No se usa como precio NPC ni como cotización P2P."],"Guardado localmente.",[]);
    render();showToast(label+" guardado.");
   });
  }
 };
 bindNumeric("[data-inventory-cost]","replacement","Coste propio","inventoryCost");
 bindNumeric("[data-inventory-appraisal]","appraisal","Valoración manual","inventoryAppraisal");
 filterRows();
}


function bindPets(){
 const bindValue=(id,handler)=>{const node=$("#"+id);if(node)node.addEventListener("change",()=>{handler(node.value);render();});};
 bindValue("petType",v=>{state.petType=v;writeLocal("sfl_pet_type",v);const meta=state.petData.petTypes[v];state.petClass=(meta.commonNames||[]).length?"common":"nft";writeLocal("sfl_pet_class",state.petClass);});
 bindValue("petClass",v=>{state.petClass=v;writeLocal("sfl_pet_class",v);});
 bindValue("petCurrentXP",v=>{state.petCurrentXP=Math.max(0,Math.floor(number(v)||0));writeLocal("sfl_pet_current_xp",state.petCurrentXP);});
 bindValue("petTargetLevel",v=>{state.petTargetLevel=Math.max(1,Math.floor(number(v)||1));writeLocal("sfl_pet_target_level",state.petTargetLevel);});
 bindValue("petCostLimit",v=>{state.petCostLimit=v;writeLocal("sfl_pet_cost_limit",v);});
 for(const input of $$("#pageRoot [data-pet-food]"))input.addEventListener("change",()=>{state.petFoods[input.dataset.petFood]=input.checked;store("sfl_pet_foods",state.petFoods);render();});
 for(const input of $$("#pageRoot [data-pet-boost]"))input.addEventListener("change",()=>{state.petBoosts={...state.petBoosts,[input.dataset.petBoost]:input.checked};store("sfl_pet_boosts",state.petBoosts);render();});
 for(const id of ["petAura","petBib"]){const input=$("#"+id);if(input)input.addEventListener("change",()=>{state.petBoosts={...state.petBoosts,[id==="petAura"?"aura":"bib"]:input.value};store("sfl_pet_boosts",state.petBoosts);render();});}
}

function bindSkills(){
 const total=$("#skillTotalPoints"),shards=$("#skillShards"),island=$("#skillIsland"),tree=$("#skillTree"),search=$("#skillSearch");
 const compareLeft=$("#skillCompareLeft"),compareRight=$("#skillCompareRight");
 if(compareLeft)compareLeft.addEventListener("change",()=>{state.skillCompareLeft=compareLeft.value;writeLocal("sfl_skill_compare_left",state.skillCompareLeft);render();});
 if(compareRight)compareRight.addEventListener("change",()=>{state.skillCompareRight=compareRight.value;writeLocal("sfl_skill_compare_right",state.skillCompareRight);render();});
 if(total)total.addEventListener("change",()=>{state.skillTotalPoints=Math.max(0,Math.floor(number(total.value)||0));writeLocal("sfl_skill_total_points",state.skillTotalPoints);render();});
 if(shards)shards.addEventListener("change",()=>{state.skillShards=Math.max(0,Math.floor(number(shards.value)||0));writeLocal("sfl_skill_shards",state.skillShards);render();});
 if(island)island.addEventListener("change",()=>{state.skillIsland=island.value;writeLocal("sfl_skill_island",state.skillIsland);render();});
 if(tree)tree.addEventListener("change",()=>{state.skillTree=tree.value;writeLocal("sfl_skill_tree",state.skillTree);render();});
 if(search)search.addEventListener("change",()=>{state.skillSearch=search.value;writeLocal("sfl_skill_search",state.skillSearch);render();});
}

function bindProduction(){
 const draw=()=>{
  $("#cropTable").innerHTML=table(["Cultivo","Grupo","Crecimiento","Cosechas/24h/parcela","Unidades/24h","Última venta P2P","Ingreso neto P2P","Semillas necesarias","Semillas propias usadas","Compra faltantes P2P","Reposición total P2P","Resultado de caja","Margen económico",""],cropProductionRows());
  $("#fruitProductionTable").innerHTML=table(["Fruta","Crecimiento/reposición","Cosechas/24h/parche","Cosechas por plantón","Plantones esperados","Última venta P2P","Ingreso neto P2P","Semillas propias usadas","Compra faltantes P2P","Reposición total P2P","Resultado de caja","Margen económico"],fruitProductionRows());
  $("#greenhouseProductionTable").innerHTML=table(["Cultivo","Crecimiento","Cosechas/24h/pot","Unidades/24h","Última venta P2P","Ingreso neto P2P","Semillas necesarias","Semillas propias usadas","Compra faltantes P2P","Reposición total P2P","Resultado de caja","Margen económico"],greenhouseProductionRows());
 };
 for(const id of ["cropGroup","cropSort"]){const node=$("#"+id);if(node)node.addEventListener("change",draw);}
 const search=$("#cropSearch");if(search)search.addEventListener("input",draw);
 for(const id of ["productionPlots","productionFruitPatches","productionGreenhousePots"]){
  const node=$("#"+id);if(node)node.addEventListener("input",draw);
 }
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
 renderCollectibles();renderCollectiblePlacements();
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
function renderInventoryCompare(options={}){
 const host=$("#inventoryCompare");if(!host)return;
 const farmId=String(state.farmId||"");
 const snapshots=state.snapshots.filter(snapshot=>String(snapshot?.farmId||"")===farmId&&snapshot?.values&&typeof snapshot.values==="object");
 const baseline=snapshots[options.previous?1:0];
 if(!baseline){
  host.innerHTML=options.previous
   ?'<p class="help">Primera captura guardada. Guarda otra después de cambiar el inventario para ver las diferencias.</p>'
   :'<p class="help">No hay una captura válida para esta granja. Guarda una captura para comparar cantidades; las capturas de otros Farm ID no se mezclan.</p>';
  return;
 }
 const current=Object.fromEntries(Object.entries(farmInventory()).map(([name,value])=>[name,inventoryAmount(value)]));
 const names=[...new Set([...Object.keys(baseline.values),...Object.keys(current)])].sort((a,b)=>a.localeCompare(b,"es"));
 const timestamp=Number(baseline.at);
 const dateLabel=Number.isFinite(timestamp)&&timestamp>0?new Date(timestamp).toLocaleString("es-ES"):"fecha no registrada";
 host.innerHTML='<p class="help">Inventario actual frente a la captura del '+esc(dateLabel)+'. Solo se compara con el Farm ID conectado.</p>'+
  table(["Objeto","Captura anterior","Ahora","Cambio"],names.map(name=>{
   const before=number(baseline.values[name])??0,after=number(current[name])??0,delta=after-before;
   return [marketItemCell(name),fmt(before),fmt(after),(delta>0?"+":"")+fmt(delta)];
  }));
}

function renderInventoryHistory(){
 const host=$("#inventoryHistory");if(!host)return;
 const farmId=String(state.farmId||"");
 const snapshots=state.snapshots
  .filter(snapshot=>String(snapshot?.farmId||"")===farmId&&snapshot?.values&&typeof snapshot.values==="object")
  .sort((a,b)=>Number(b.at||0)-Number(a.at||0)).slice(0,10);
 if(!snapshots.length){
  host.innerHTML='<p class="help">Todavía no hay capturas históricas de esta granja.</p>';
  return;
 }
 host.innerHTML='<section class="details"><h3>Historial de inventario · '+esc(farmId)+'</h3>'+
  '<p class="help">Solo se muestran capturas del Farm ID conectado. Cada fecha conserva las cantidades registradas en ese momento.</p>'+
  snapshots.map((snapshot,index)=>{
   const at=Number(snapshot.at),date=Number.isFinite(at)&&at>0?new Date(at).toLocaleString("es-ES"):"Fecha desconocida";
   const entries=Object.entries(snapshot.values).sort(([a],[b])=>a.localeCompare(b,"es"));
   const total=entries.reduce((sum,[,quantity])=>sum+(number(quantity)||0),0);
   return '<details class="inventory-history-entry"><summary>'+esc(date)+' · '+fmt(entries.length)+' objetos · '+fmt(total)+' unidades</summary>'+
    '<p class="help">Farm ID: '+esc(snapshot.farmId)+' · Captura '+(index+1)+'</p>'+
    table(["Objeto","Cantidad capturada"],entries.map(([name,quantity])=>[marketItemCell(name),fmt(number(quantity)||0)]))+
    '</details>';
  }).join("")+'</section>';
}

function renderFactionItems(){const saved=parseStored("sfl_faction_items",[]);$("#factionItems").innerHTML=saved.map(item=>'<div class="list-row">'+esc(item.name)+' · '+fmt(item.cost)+' marks</div>').join("")||'<p class="help">Sin artículos guardados.</p>';}
function renderChapterItems(){const saved=parseStored("sfl_chapter_items",[]);$("#chapterItems").innerHTML=saved.map(item=>'<div class="list-row">'+esc(item.name)+' · '+fmt(item.cost)+' tickets</div>').join("")||'<p class="help">Sin objetivos guardados.</p>';}
function announcementDate(value){
 if(value===null||value===undefined||value==="")return null;
 const date=typeof value==="number"?new Date(value<1e12?value*1000:value):new Date(value);
 return Number.isFinite(date.getTime())?date:null;
}
function announcementPublishedAt(item){
 return announcementDate(item?.publishedAt??item?.createdAt??item?.timestamp??item?.created_at??item?.date);
}
function announcementEndAt(item){
 return announcementDate(item?.endsAt??item?.endAt??item?.endDate??item?.expiresAt??item?.expiry??item?.validUntil);
}
function announcementStatus(item,now=Date.now()){
 const starts=announcementDate(item?.startsAt??item?.startAt??item?.startDate);
 const ends=announcementEndAt(item);
 if(ends!==null&&ends.getTime()<now)return "Finalizado";
 if(starts!==null&&starts.getTime()>now)return "Programado";
 if(ends!==null&&ends.getTime()>=now)return "Vigente";
 return "Fin no publicada";
}
function announcementSourceUrl(item){
 const candidates=[item?.url,item?.link,item?.discordUrl,item?.sourceUrl,item?.permalink,
  ...(Array.isArray(item?.attachments)?item.attachments.map(x=>x?.url):[])];
 return candidates.find(value=>typeof value==="string"&&/^https?:\/\//i.test(value))||null;
}
function announcementDateLabel(date){
 return date?date.toLocaleString("es-ES",{year:"numeric",month:"short",day:"2-digit",hour:"2-digit",minute:"2-digit"}):"Fecha no publicada";
}
function renderAnnouncements(payload){
 const host=$("#announcementRows");if(!host)return;
 const raw=payload?.announcements||payload?.posts||payload?.items||payload?.results||payload?.data||[];
 const items=Array.isArray(raw)?raw:[];
 const normalized=items.map((item,index)=>({item,index,published:announcementPublishedAt(item),end:announcementEndAt(item),status:announcementStatus(item)}))
  .sort((a,b)=>(b.published?.getTime()??-Infinity)-(a.published?.getTime()??-Infinity)||a.index-b.index);
 if(!normalized.length){host.innerHTML=emptyState("No hay anuncios","La API no devolvió anuncios en este momento.");return;}
 const active=normalized.filter(x=>x.status==="Vigente").length,scheduled=normalized.filter(x=>x.status==="Programado").length,expired=normalized.filter(x=>x.status==="Finalizado").length;
 host.innerHTML='<div class="grid grid-auto">'+
  metric("Anuncios recibidos",fmt(normalized.length),"Community API · Discord")+
  metric("Vigentes",fmt(active),"Solo con fecha fin recibida")+
  metric("Programados",fmt(scheduled),"Fecha de inicio futura")+
  metric("Finalizados",fmt(expired),"Fecha fin pasada")+
 '</div>'+
 normalized.map(({item,published,end,status})=>{
  const title=item?.title||item?.name||item?.author||"Anuncio";
  const body=item?.content||item?.description||item?.message||item?.text||"";
  const source=announcementSourceUrl(item);
  return '<article class="details">'+
   '<div class="toolbar" style="justify-content:space-between"><b>'+esc(title)+'</b>'+
   tag(status,status==="Vigente"?"good":status==="Finalizado"?"warn":"")+'</div>'+
   (body?'<p>'+esc(body)+'</p>':"")+
   '<span class="muted small">Publicado: '+esc(announcementDateLabel(published))+
   ' · Fin: '+esc(announcementDateLabel(end))+'</span>'+
   (source?'<p><a href="'+esc(source)+'" target="_blank" rel="noopener noreferrer">Abrir anuncio original</a></p>':"")+
  '</article>';
 }).join("");
}
async function loadAnnouncements(showToastMessage=true){
 const host=$("#announcementRows");if(!host)return;
 host.innerHTML='<div class="loading">Consultando anuncios oficiales…</div>';
 try{
  const data=await api("/v1/community-data?type=discordAnnouncements");
  renderAnnouncements(data);
 }catch(error){host.innerHTML=note("El Worker todavía no expone el proxy de anuncios: "+esc(error.message));if(showToastMessage)showToast("Anuncios no disponibles.");}
}
function auctionExtractRows(data){
 const candidates=[
  data?.auctions,data?.lots,data?.auctionLots,data?.items,data?.results,
  data?.data?.auctions,data?.data?.lots,data?.data?.items,data?.data?.results,
  data?.data,data?.results?.items
 ];
 const array=candidates.find(Array.isArray);
 if(array)return array.filter(item=>item&&typeof item==="object").map((item,index)=>({...item,__auctionIndex:index}));
 const object=data?.auctions||data?.lots||data?.data?.auctions||data?.data?.lots||data?.data||data;
 if(object&&typeof object==="object"){
  const entries=Object.entries(object).filter(([,value])=>value&&typeof value==="object"&&!Array.isArray(value));
  if(entries.length)return entries.map(([key,value],index)=>({id:value.id??key,...value,__auctionIndex:index}));
 }
 return [];
}
function auctionStartDate(item){
 return announcementDate(item?.startAt??item?.startTime??item?.startsAt??item?.startDate??
  item?.start_date??item?.starts_at??item?.start??item?.auctionStart??item?.auction_start??item?.date);
}
function auctionEndDate(item){
 return announcementDate(item?.endAt??item?.endTime??item?.endsAt??item?.endDate??
  item?.end_date??item?.ends_at??item?.end??item?.auctionEnd??item?.auction_end??item?.expiresAt??item?.expiry);
}
function auctionRecordStatus(item,now=Date.now()){
 const start=auctionStartDate(item),end=auctionEndDate(item);
 if(end&&end.getTime()<now)return "Finalizada";
 if(start&&start.getTime()>now)return "Próxima";
 if(start&&start.getTime()<=now&&!end)return "Fin no publicada";
 if(start&&start.getTime()<=now&&end&&end.getTime()>=now)return "En curso";
 const explicit=String(item?.status??item?.state??"").trim().toLowerCase();
 if(["finished","complete","completed","ended","closed","finalized","finalizada"].includes(explicit))return "Finalizada";
 if(["upcoming","scheduled","pending","programada","próxima"].includes(explicit))return "Próxima";
 if(["active","running","open","live","en curso"].includes(explicit)&&start&&end)return "En curso";
 return "Estado no confirmado";
}
function auctionStatusFilterKey(status){
 return status==="En curso"?"active":
  status==="Próxima"?"upcoming":
  status==="Finalizada"?"finished":"unknown";
}
function auctionValue(item,keys){
 for(const key of keys){
  const path=key.split(".");
  let value=item;
  for(const part of path)value=value?.[part];
  if(value!==null&&value!==undefined&&value!=="")return value;
 }
 return null;
}
function auctionDisplayName(item){
 const value=auctionValue(item,["name","item.name","itemName","item","collectible.name","nft.name","title","id"]);
 return typeof value==="object"?value.name??value.id??"Lote sin nombre":value??"Lote sin nombre";
}
function auctionSource(item){
 return announcementSourceUrl(item)||auctionValue(item,["source.url","sourceUrl","permalink","url","link"]);
}
function auctionDateText(date){
 return date?date.toLocaleString("es-ES",{year:"numeric",month:"short",day:"2-digit",hour:"2-digit",minute:"2-digit"}):"No publicada";
}
function renderAuctionsAdvanced(){
 const host=$("#auctionRows");if(!host)return;
 const rows=Array.isArray(AUCTION_DATA_CACHE)?AUCTION_DATA_CACHE:[];
 const filter=$("#auctionStatusFilter")?.value||"";
 const query=String($("#auctionSearch")?.value||"").trim().toLowerCase();
 const normalized=rows.map((item,index)=>({
  item,index,start:auctionStartDate(item),end:auctionEndDate(item),status:auctionRecordStatus(item)
 })).sort((a,b)=>(a.start?.getTime()??Infinity)-(b.start?.getTime()??Infinity)||a.index-b.index);
 const filtered=normalized.filter(entry=>{
  if(filter&&auctionStatusFilterKey(entry.status)!==filter)return false;
  if(!query)return true;
  const item=entry.item;
  const haystack=[
   auctionDisplayName(item),auctionValue(item,["seller.name","seller.username","seller","owner.name","owner","username"]),
   auctionValue(item,["winner.name","winner.username","winner","buyer.name","buyer","bidder"]),
   auctionValue(item,["currency","payment","paymentToken","status","state","id"])
  ].filter(value=>value!==null).join(" ").toLowerCase();
  return haystack.includes(query);
 });
 const count=status=>normalized.filter(entry=>entry.status===status).length;
 const updated=AUCTION_DATA_UPDATED_AT?new Date(AUCTION_DATA_UPDATED_AT).toLocaleString("es-ES"):"No actualizada";
 if(!normalized.length){
  host.innerHTML=emptyState("Sin subastas","Community API no devolvió lotes.")+
   (AUCTION_DATA_PAYLOAD?'<details class="details"><summary>Ver respuesta de Community API</summary><pre class="api-debug">'+esc(JSON.stringify(AUCTION_DATA_PAYLOAD,null,2))+'</pre></details>':"");
  return;
 }
 const tableRows=filtered.map(({item,start,end,status})=>{
  const currency=auctionValue(item,["currency","payment","paymentToken","token"])??"—";
  const price=auctionValue(item,["cost","price","startingPrice","currentPrice","highestBid","amount"]);
  const quantity=auctionValue(item,["supply","quantity","amountAvailable","units"]);
  const seller=auctionValue(item,["seller.name","seller.username","seller","owner.name","owner","username"]);
  const winner=auctionValue(item,["winner.name","winner.username","winner","buyer.name","buyer","bidder"]);
  const source=auctionSource(item);
  return [
   esc(auctionDisplayName(item)),tag(status,status==="En curso"?"good":status==="Finalizada"?"warn":""),
   esc(auctionDateText(start)),esc(auctionDateText(end)),esc(currency),
   price===null?"—":esc(fmt(price)),quantity===null?"—":esc(fmt(quantity)),
   seller===null?"—":esc(typeof seller==="object"?seller.name??seller.username??JSON.stringify(seller):seller),
   winner===null?"—":esc(typeof winner==="object"?winner.name??winner.username??JSON.stringify(winner):winner),
   source?'<a href="'+esc(source)+'" target="_blank" rel="noopener noreferrer">Fuente</a>':"—"
  ];
 });
 host.innerHTML='<div class="grid grid-auto">'+
  metric("Lotes recibidos",fmt(normalized.length),"Actualizado: "+updated)+
  metric("En curso",fmt(count("En curso")),"Inicio y fin confirmados")+
  metric("Próximas",fmt(count("Próxima")),"Fecha de inicio futura")+
  metric("Finalizadas",fmt(count("Finalizada")),"Fecha final pasada")+
  metric("Sin fin/estado confirmado",fmt(normalized.length-count("En curso")-count("Próxima")-count("Finalizada")),"No se consideran activas por defecto")+
 '</div>'+
 (filtered.length?table(["Lote","Estado","Inicio","Fin","Moneda","Precio/puja","Cantidad","Vendedor","Ganador","Fuente"],tableRows):
  emptyState("Sin coincidencias","No hay lotes que coincidan con el filtro o la búsqueda."))+
 '<p class="help">Se muestran '+fmt(filtered.length)+" de "+fmt(normalized.length)+' lotes. La fecha de cierre solo se muestra cuando la API la proporciona; sin inicio y fin confirmados un lote no se etiqueta como «En curso».</p>';
}
function bindAuctionsAdvanced(){
 const filter=$("#auctionStatusFilter"),search=$("#auctionSearch");
 if(filter)filter.addEventListener("change",renderAuctionsAdvanced);
 if(search)search.addEventListener("input",renderAuctionsAdvanced);
 if(AUCTION_DATA_CACHE)renderAuctionsAdvanced();
}
async function loadAuctions(){
 const host=$("#auctionRows");if(!host)return;
 host.innerHTML=note("Cargando lotes de subasta…");
 try{
  const data=await api("/v1/community-data?type=auctions");
  AUCTION_DATA_PAYLOAD=data;
  AUCTION_DATA_CACHE=auctionExtractRows(data);
  AUCTION_DATA_UPDATED_AT=Date.now();
  renderAuctionsAdvanced();
  showToast("Subastas actualizadas: "+AUCTION_DATA_CACHE.length+" lotes.");
 }catch(error){
  host.innerHTML=emptyState("No se pudieron cargar las subastas",esc(error?.message||"Error de Community API")+
   " El resto de AlarmaSFL sigue disponible.");
 }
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
 const entries=auditNodeTable(),inputs=[],steps=[],warnings=[];
 entries.forEach(({item,details,costParts})=>{
  inputs.push(item.name+": tiempo "+item.seconds+"s; nodos "+item.nodes+"; rendimiento "+item.yield+
   "; herramienta "+item.tool+"; multiplicador de uso "+details.factor);
  steps.push(item.name+": ciclos = floor(86400 / tiempo) = "+details.cycles+
   "; acciones = ciclos × nodos = "+details.uses+
   "; unidades = ciclos × nodos × rendimiento = "+details.quantity+
   "; venta bruta = unidades × última venta P2P = "+details.gross+
   "; venta neta = venta bruta × (1 − comisión) = "+details.net+
   "; herramientas propias = "+details.ownedTools+
   "; herramientas a comprar = "+details.missingTools+
   "; materiales de herramienta a floor P2P = "+details.recipeCost+
   "; Coins de tienda = "+details.coins+
   "; caja FLOWER antes de Coins = "+details.cashBeforeCoins+
   "; margen de reposición antes de Coins = "+details.economicBeforeCoins);
  if(details.quantity===null)warnings.push(item.name+": falta rendimiento validado por nodo.");
  if(details.recipeCost===null)warnings.push(item.name+": faltan precios P2P de materiales de herramienta: "+costParts.filter(x=>x.price===null).map(x=>x.name).join(", "));
  if(details.missingTools===null)warnings.push(item.name+": inventario de herramientas desconocido; no hay granja conectada.");
  if(details.net===null)warnings.push(item.name+": falta última venta P2P o comisión de salida.");
 });
 warnings.push("Coins se mantienen en su moneda; no se convierten a FLOWER.");
 warnings.push("Los escenarios Foreman Beaver, Quarry y Crimstone Spikes se muestran como casillas manuales; Logger se detecta en inventario.");
 addAudit("Nodos","Auditoría de recursos",inputs,steps,"Caja y margen FLOWER antes de Coins; no hay conversión supuesta de Coins.",warnings);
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
  store("sfl_guide_progress",progress);
  if(value("guideExpansionCount")!==null)writeLocal("sfl_guide_expansion_count",String(Math.max(0,Math.floor(value("guideExpansionCount")))));showToast("Progreso guardado en este navegador.");return;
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
 if(action==="load-marketplace-profile"){loadMarketplaceProfile(true);return;}
 if(action.startsWith("skill-rank:")){const name=action.slice("skill-rank:".length);setSkillRank(name,Number(action.split(":")[2]));return;}
 if(action==="pet-food-all"||action==="pet-food-none"){
  const enabled=action==="pet-food-all";for(const group of Object.values(state.petData.foodXP))for(const name of Object.keys(group))state.petFoods[name]=enabled;
  store("sfl_pet_foods",state.petFoods);render();return;
 }
 if(action==="pet-food-filter"){
  const limit=number(text("petCostLimit"));if(limit===null||limit<0){showToast("Introduce un coste máximo válido por energía.");return;}
  for(const food of petPlanNow().foodRows)if(food.costPerEnergy!==null&&food.costPerEnergy>limit)state.petFoods[food.name]=false;
  store("sfl_pet_foods",state.petFoods);render();showToast("Se filtraron las comidas por coste/energía.");return;
 }
 if(action==="pet-export"){
  const payload={schema:"alarmasfl-pet-plan-v1",exportedAt:new Date().toISOString(),petType:state.petType,petClass:state.petClass,currentXP:state.petCurrentXP,targetLevel:state.petTargetLevel,boosts:state.petBoosts,selectedFoods:state.petFoods};
  const blob=new Blob([JSON.stringify(payload,null,2)],{type:"application/json"}),url=URL.createObjectURL(blob),a=document.createElement("a");a.href=url;a.download="AlarmaSFL-mascotas.json";a.click();URL.revokeObjectURL(url);return;
 }
 if(action==="pet-import"){$("#petFile")?.click();return;}
 if(action==="finance-add"){
  const type=text("financeType"),item=text("financeItem").trim(),quantity=value("financeQty"),unitPrice=value("financeUnitPrice"),date=text("financeDate")||financeDateKey(),counterparty=text("financeCounterparty").trim(),noteText=text("financeNote").trim();
  if(!["buy","sell"].includes(type)||!item||quantity===null||quantity<=0||unitPrice===null||unitPrice<0){showToast("Completa tipo, objeto, cantidad positiva y precio unitario válido.");return;}
  let feeRate=null;if(type==="sell"){const feeText=text("financeFee").trim();if(feeText!==""){const fee=number(feeText);if(fee===null||fee<0||fee>=100){showToast("La comisión debe estar entre 0 y menos de 100 %.");return;}feeRate=fee/100;}else feeRate=currentFee(item);}
  const tx={id:crypto.randomUUID(),farmId:state.farmId||"",type,item,quantity,unitPrice,total:quantity*unitPrice,feeRate,counterparty,date,at:Date.now(),note:noteText,source:"manual"};
  state.financeTransactions.unshift(tx);state.financeTransactions=state.financeTransactions.slice(0,5000);saveLocal();
  const net=type==="sell"&&feeRate!==null?tx.total*(1-feeRate):type==="buy"?-tx.total:null;
  addAudit("Finanzas",type==="buy"?"Compra registrada":"Venta registrada",[item,quantity,unitPrice,date,counterparty],["Total bruto = cantidad × precio unitario = "+fmt(tx.total),type==="sell"?"Ingreso neto = total × (1 − comisión) = "+fmt(net):"Gasto = −"+fmt(tx.total)],type==="sell"?(net===null?"Venta bruta registrada":"Ingreso neto "+flower(net)):"Gasto "+flower(tx.total),type==="sell"&&feeRate===null?["Comisión desconocida; el ingreso neto queda pendiente."]:[]);
  render();showToast("Operación guardada en Finanzas.");return;
 }
 if(action==="finance-export"){
  const payload={schema:"alarmasfl-finance-v1",exportedAt:new Date().toISOString(),transactions:state.financeTransactions,snapshots:state.financeSnapshots};
  const blob=new Blob([JSON.stringify(payload,null,2)],{type:"application/json"}),url=URL.createObjectURL(blob),a=document.createElement("a");a.href=url;a.download="AlarmaSFL-finanzas.json";a.click();URL.revokeObjectURL(url);return;
 }
 if(action==="finance-import"){$("#financeFile")?.click();return;}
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
  const current=factionCurrentMarks()??value("marksCurrent"),daily=value("marksDaily"),goal=value("marksTarget"),days=value("marksDays"),projected=current!==null&&daily!==null&&days!==null?current+daily*days:null;
  const daysNeeded=CORE.estimateDays(current,goal,daily);
  const currentWeek=factionWeekKey(),isBonus=FACTION_ECONOMY_DATA?.competition?.bonusWeeks?.includes(currentWeek.start)===true;
  const rank=Math.max(1,Math.min(100,Math.floor(value("factionRank")||1))),reward=factionWeeklyPrize(rank,isBonus);
  $("#factionResult").innerHTML='<div class="grid grid-auto">'+metric("Marks actuales",current===null?"No disponibles":fmt(current),"Inventario Mark o saldo del perfil")+
   metric("Marks proyectados",fmt(projected),fmt(days)+" días")+
   metric("Días al objetivo",fmt(daysNeeded),goal!==null?"Objetivo "+fmt(goal):"Indica un objetivo")+
   metric("Premio del puesto",reward?Object.entries(reward.items||{}).map(([n,q])=>fmt(q)+" "+n).join(" · "):"—",fmt(reward?.coins??0)+" Coins · "+fmt(reward?.sfl??0)+" SFL")+'</div>';
  writeLocal("sfl_faction_marks_daily",String(daily??0));writeLocal("sfl_faction_marks_target",String(goal??0));writeLocal("sfl_faction_rank",String(rank));
  addAudit("Facciones","Proyección de marks",[current,daily,goal,days,rank,isBonus,currentWeek.start],[
   "Marks proyectados = actuales + marks/día × días.",
   "Días al objetivo = (objetivo − marks actuales) / marks/día.",
   "Premio semanal de posición = catálogo oficial de semana normal o bonus.",
   "Coins, SFL y artículos Mark/Keys permanecen separados; no se convierten a FLOWER."
  ],"Proyección "+fmt(projected)+"; días "+fmt(daysNeeded)+"; premio "+JSON.stringify(reward),daysNeeded===null?["Falta el ritmo diario o el objetivo."]:[]);
 }
 if(action==="faction-save-item"){const items=parseStored("sfl_faction_items",[]);items.push({name:text("factionItem"),cost:value("factionItemCost")});store("sfl_faction_items",items);renderFactionItems();}
 if(action==="faction-shop-calc"){
  const name=text("factionShopItem"),quantity=Math.max(1,Math.floor(value("factionShopQuantity")||1));
  const item=FACTION_ECONOMY_DATA?.shopItems?.find(x=>x.name===name);
  if(!item){showToast("Selecciona un artículo oficial de Eldric.");return;}
  const total=item.price*quantity,current=factionCurrentMarks(),missing=current===null?null:Math.max(0,total-current),daily=value("marksDaily")??number(readLocal("sfl_faction_marks_daily",0));
  const days=daily>0&&missing!==null?Math.ceil(missing/daily):null;
  $("#factionShopResult").innerHTML='<div class="grid grid-auto">'+
   metric("Precio unitario",fmt(item.price)+" Marks",item.type+" · "+(item.faction||"General"))+
   metric("Cantidad",fmt(quantity))+
   metric("Coste total",fmt(total)+" Marks")+
   metric("Marks actuales",current===null?"No disponibles":fmt(current),"Inventario o perfil")+
   metric("Marks que faltan",missing===null?"Pendiente":fmt(missing),"Después de descontar saldo")+
   metric("Días para conseguirlo",days===null?"Pendiente":fmt(days),daily>0?"A "+fmt(daily)+" Marks/día":"Indica Marks/día")+
  '</div>'+
  note(item.requires?"Requisito adicional: "+item.requires+". El simulador no asume que ya lo tengas.": "No se publica requisito adicional en el catálogo.",item.requires?"warn":"");
  addAudit("Facciones","Compra tienda · "+name,[name,item.faction,item.type,item.price,quantity,total,current,daily],
   ["Coste total = precio oficial en Marks × cantidad.","Marks faltantes = máximo(0, coste − saldo actual).","Días = techo(Marks faltantes / Marks por día).","No se convierten Marks a FLOWER."],
   "Coste "+fmt(total)+" Marks · faltan "+fmt(missing)+" · días "+fmt(days),
   [...(current===null?["Saldo de Marks no disponible."]:[]),...(daily===null||daily<=0?["No se ha indicado un ritmo diario positivo."]:[]),...(item.requires?["Revisar requisito de "+item.requires+"."]:[])]);
 }
 if(action==="aging-rack-calc"){
  const fish=AGING_SHED_DATA?.fish?.find(item=>item.name===text("agingFish"));
  if(!fish){showToast("Selecciona un pez válido.");return;}
  const batches=Math.max(1,Math.floor(value("agingBatches")||1)),{ager,speed,smoking}=agingScenario("agingAger","agingSpeed","agingSmoking");
  const sculpture=Math.max(0,Math.min(5,Math.floor(value("agingSculpture")||0)));
  const winged=$("#agingWingedVase")?.checked===true,trap=$("#agingFishTrap")?.checked===true,surfer=$("#agingSurferHair")?.checked===true;
  const agerMultiplier=AGING_SHED_DATA.formulas.modifiers.agerInputOutput[ager];
  const saltBase=fish.salt*agerMultiplier*(surfer?0.5:1),fishInput=batches*agerMultiplier,saltInput=batches*saltBase;
  const primeChance=AGING_SHED_DATA.formulas.primeAgedBaseChance*AGING_SHED_DATA.formulas.modifiers.fishSmokingPrimeChanceMultiplier[smoking]+(sculpture>=2?0.04:0)+(winged?0.14:0);
  const agedOutput=batches*agerMultiplier*(1-primeChance),primeOutput=batches*agerMultiplier*primeChance;
  const outputs={["Aged "+fish.name]:agedOutput,["Prime Aged "+fish.name]:primeOutput};
  const lines=[{name:fish.name,quantity:fishInput},{name:"Salt",quantity:saltInput}],cost=calcIngredientCost(lines),quotes=agingOutputQuote(outputs);
  const duration=fish.timeSeconds*AGING_SHED_DATA.formulas.modifiers.speedyAgingTime[speed]*(sculpture>=5?0.95:1)*(trap?0.8:1);
  const slots=agingShedLevel(),forecast=agingQueueForecast(farmObject()?.agingShed?.racks?.aging||[],slots,batches,duration),totalTime=forecast.finishSeconds;
  const buyProfit=quotes.net!==null&&cost.buyTotal!==null?quotes.net-cost.buyTotal:null;
  const ownProfit=quotes.net!==null&&cost.opportunityTotal!==null?quotes.net-cost.opportunityTotal:null;
  const host=$("#agingRackResult");
  host.innerHTML='<div class="grid grid-auto">'+
   metric("XP Aged",fmt(fish.agedXP),"Por pez, antes de Ager")+
   metric("XP Prime Aged",fmt(fish.primeAgedXP),"Por pez, antes de Ager")+
   metric("Probabilidad Prime",fmt(primeChance*100)+"%","10% base × Fish Smoking + bonos")+
   metric("Tiempo por lote",agingDurationLabel(duration),"Después de Speedy Aging, Sculpture y Fish Trap")+
   metric("Tiempo estimado total",agingDurationLabel(totalTime),agingForecastLabel(forecast))+
   metric("Coste compra P2P",flower(cost.buyTotal),"Pez + sal con Ager/Surfer Hair")+
   metric("Coste oportunidad",flower(cost.opportunityTotal),"Pez y sal valorados a última venta neta")+
   metric("Venta neta esperada",flower(quotes.net),"Mezcla esperada Aged / Prime Aged")+
   metric("Beneficio comprando",flower(buyProfit))+
   metric("Margen con inventario",flower(ownProfit))+
  '</div>'+table(["Ingrediente","Cantidad por lote","Compra P2P/unidad","Última venta P2P/unidad"],lines.map(x=>[
   esc(x.name),fmt(x.quantity/batches),flower(marketBuyPrice(x.name)),flower(marketPrice(x.name))
  ]))+table(["Salida esperada","Unidades esperadas","Última venta P2P/unidad","Comisión","Ingreso neto"],Object.entries(outputs).map(([name,qty])=>[
   esc(name),fmt(qty),flower(marketPrice(name)),fmt(currentFee(name)===null?null:currentFee(name)*100)+"%",flower(marketPrice(name)!==null&&currentFee(name)!==null?qty*marketPrice(name)*(1-currentFee(name)):null)
  ]))+
  note("El resultado usa esperanza matemática de Prime Aged; una ejecución real produce un resultado discreto. Ager multiplica peces/sal de entrada y la salida. Surfer Hair reduce sal a la mitad. La ETA considera la cola actual y supone recoger inmediatamente los trabajos que ya estén listos. Los precios ausentes o impuestos desconocidos dejan el beneficio pendiente.",buyProfit!==null?"green":"");
  addAudit("Aging Shed","Aging Rack · "+fish.name,[
   "Lotes: "+batches,"XP base: "+fish.baseXP,"Aged XP: "+fish.agedXP,"Prime XP: "+fish.primeAgedXP,
   "Ager: "+ager,"Speedy Aging: "+speed,"Fish Smoking: "+smoking,"Salt Sculpture: "+sculpture,"Winged Vase: "+winged,"Fish Trap: "+trap,"Surfer Hair: "+surfer,
   ...lines.map(x=>x.name+": "+x.quantity),"Salida Aged esperada: "+agedOutput,"Salida Prime esperada: "+primeOutput,"Cola actual: "+JSON.stringify((farmObject()?.agingShed?.racks?.aging||[]).map(job=>({fish:job.fish,readyAt:job.readyAt}))),"Fin estimado desde ahora: "+totalTime
  ],[
   "XP Aged = baseXP × 3 si baseXP ≤200; ×4 si ≤330; ×5 en otro caso.",
   "XP Prime Aged = floor(XP Aged × 1.3).",
   "Sal base = round(XP Aged / 50). Entrada = sal base × lotes × Ager; Surfer Hair ×0.5.",
   "Peces de entrada = lotes × Ager.",
   "P(Prime) = 10% × Fish Smoking +4 puntos con Salt Sculpture nivel 2+ +14 puntos con Winged Vase.",
   "Salida esperada = lotes × Ager × probabilidad de cada variante.",
   "Tiempo = fórmula base × Speedy Aging × 0.95 si Salt Sculpture nivel 5 × 0.8 si Fish Trap.",
   "Coste compra/oportunidad = calc de pez y sal con precios P2P propios.",
   "Beneficio = salida neta esperada − coste de entrada."
  ],"Compra "+flower(cost.buyTotal)+" · Oportunidad "+flower(cost.opportunityTotal)+" · Venta neta "+flower(quotes.net)+" · Beneficio "+flower(buyProfit),
  [...cost.missingBuy.map(x=>"Falta floor P2P: "+x),...cost.missingOpportunity.map(x=>"Falta última venta P2P: "+x),...cost.missingOpportunityTax.map(x=>"Falta comisión de: "+x),...quotes.missingPrice.map(x=>"Falta precio de salida P2P: "+x),...quotes.missingFee.map(x=>"Falta comisión de salida: "+x)]);
  return;
 }
 if(action==="aging-fermentation-calc"||action==="aging-spice-calc"){
  const kind=action==="aging-spice-calc"?"spice":"fermentation";
  const recipe=agingRecipeByName(text(kind==="spice"?"agingSpiceRecipe":"agingFermentationRecipe"),kind);
  if(!recipe){showToast("Selecciona una receta disponible.");return;}
  const batches=Math.max(1,Math.floor(value(kind==="spice"?"agingSpiceBatches":"agingFermentationBatches")||1));
  const ager=Math.max(0,Math.min(3,Math.floor(value(kind==="spice"?"agingSpiceAger":"agingFermentationAger")||0)));
  const astrolabe=$("#"+(kind==="spice"?"agingSpiceAstrolabe":"agingAstrolabe"))?.checked===true;
  const bacalhau=kind==="fermentation"?Math.max(0,Math.min(3,Math.floor(value("agingBacalhau")||0))):0;
  const refiner=kind==="spice"?Math.max(0,Math.min(3,Math.floor(value("agingSpiceRefiner")||0))):0;
  const saltBottle=kind==="spice"&&$("#agingSaltBottle")?.checked===true;
  const agerMultiplier=AGING_SHED_DATA.formulas.modifiers.agerInputOutput[ager];
  const ingredients=Object.entries(recipe.ingredients).map(([name,qty])=>({name,quantity:qty*batches*agerMultiplier}));
  const cost=calcIngredientCost(ingredients);
  const astrolabeMultiplier=astrolabe?AGING_SHED_DATA.formulas.modifiers.astrolabeExpectedOutputMultiplier:1;
  const rawOutputs={};
  for(const [name,qty] of Object.entries(recipe.outputs)){
   let expected=qty*batches*agerMultiplier*astrolabeMultiplier;
   if(kind==="fermentation"&&["Capsule Bait","Umbrella Bait","Crimson Baitfish"].includes(name))expected+=batches*bacalhau;
   if(kind==="fermentation"&&name==="Refined Salt")expected+=batches*AGING_SHED_DATA.formulas.modifiers.refinerExpectedRefinedSaltBonus[refiner];
   if(kind==="spice"&&saltBottle)expected+=batches*AGING_SHED_DATA.formulas.modifiers.saltBottleOnesieSpiceOutputBonus;
   rawOutputs[name]=expected;
  }
  const quotes=agingOutputQuote(rawOutputs);
  const profitBuy=quotes.net!==null&&cost.buyTotal!==null?quotes.net-cost.buyTotal:null;
  const profitOwn=quotes.net!==null&&cost.opportunityTotal!==null?quotes.net-cost.opportunityTotal:null;
  const slots=agingShedLevel(),duration=recipe.durationSeconds,queue=farmObject()?.agingShed?.racks?.[kind]||[],forecast=agingQueueForecast(queue,slots,batches,duration);
  const totalTime=forecast.finishSeconds;
  const host=$("#"+(kind==="spice"?"agingSpiceResult":"agingFermentationResult"));
  host.innerHTML='<div class="grid grid-auto">'+
   metric("Receta",esc(recipe.name))+
   metric("Lotes",fmt(batches))+
   metric("Tiempo por lote",agingDurationLabel(duration))+
   metric("Tiempo estimado total",agingDurationLabel(totalTime),agingForecastLabel(forecast))+
   metric("Ager", "Rango "+ager,"Coste entrada ×"+agerMultiplier+" y salida ×"+agerMultiplier)+
   metric("Coste compra P2P",flower(cost.buyTotal),"Ingredientes × lotes × Ager")+
   metric("Coste oportunidad",flower(cost.opportunityTotal),"Última venta neta de comisión de ingredientes")+
   metric("Venta neta esperada",flower(quotes.net),"Salida ajustada por boosts")+
   metric("Beneficio comprando",flower(profitBuy))+
   metric("Margen con inventario",flower(profitOwn))+
  '</div>'+table(["Ingrediente","Cantidad requerida","Floor P2P/unidad","Última venta P2P/unidad"],ingredients.map(x=>[
   esc(x.name),fmt(x.quantity),flower(marketBuyPrice(x.name)),flower(marketPrice(x.name))
  ]))+table(["Salida","Cantidad esperada","Última venta P2P/unidad","Comisión","Ingreso neto"],Object.entries(rawOutputs).map(([name,qty])=>[
   esc(name),fmt(qty),flower(marketPrice(name)),currentFee(name)===null?"Pendiente":fmt(currentFee(name)*100)+"%",
   marketPrice(name)!==null&&currentFee(name)!==null?flower(qty*marketPrice(name)*(1-currentFee(name))):"Pendiente"
  ]))+
  note("Astrolabe se valora como esperanza matemática de 15% de duplicación. Bacalhau suma +1/+2/+3 por tanda de cebo; Refiner solo afecta a Refined Salt del Spice Rack; Salt Bottle Onesie suma +1 por tanda en Spice Rack. La ETA considera la cola actual y supone recoger trabajos listos ahora. Las salidas aleatorias pueden diferir en el juego.",profitBuy!==null?"green":"");
  addAudit("Aging Shed",kind==="spice"?"Spice Rack · "+recipe.name:"Fermentation Rack · "+recipe.name,[
   ...ingredients.map(x=>x.name+": "+x.quantity),...Object.entries(rawOutputs).map(([name,qty])=>name+": "+qty),
   "Ager: "+ager,"Astrolabe: "+astrolabe,"Bacalhau: "+bacalhau,"Refiner: "+refiner,"Salt Bottle Onesie: "+saltBottle
  ],[
   "Cada ingrediente = cantidad de receta × lotes × multiplicador Ager.",
   "Output base = cantidad de receta × lotes × Ager.",
   "Astrolabe: esperanza de salida ×1.15 (15% de probabilidad de duplicar).",
   "Bacalhau: +rango por tanda solo a Capsule Bait, Umbrella Bait o Crimson Baitfish.",
   "Refiner: bonus esperado 0.15/0.25/0.35 por tanda solo a Refined Salt.",
   "Salt Bottle Onesie: +1 por tanda en Spice Rack.",
   "Coste compra = floor P2P × ingredientes.",
   "Coste de oportunidad = última venta P2P neta de comisión × ingredientes.",
   "Beneficio = ingreso neto esperado de salida − coste de entrada.","ETA = asignar cada nuevo lote al slot que se libera primero, considerando los readyAt de la cola actual."
  ],"Compra "+flower(cost.buyTotal)+" · Oportunidad "+flower(cost.opportunityTotal)+" · Venta neta "+flower(quotes.net)+" · Beneficio "+flower(profitBuy),
  [...cost.missingBuy.map(x=>"Falta floor P2P: "+x),...cost.missingOpportunity.map(x=>"Falta última venta: "+x),...cost.missingOpportunityTax.map(x=>"Falta comisión de ingrediente: "+x),...quotes.missingPrice.map(x=>"Falta venta P2P de salida: "+x),...quotes.missingFee.map(x=>"Falta comisión de salida: "+x)]);
  return;
 }
 if(action==="aging-calc"){
  const quantity=value("agingUnits"),cost=value("agingCost"),extra=value("agingExtra")||0,price=value("agingPrice"),fee=currentFee(text("agingName")),gross=quantity!==null&&price!==null?quantity*price:null,saleNet=gross!==null&&fee!==null?gross*(1-fee):null,totalCost=cost!==null?cost+extra:null,profit=saleNet!==null&&totalCost!==null?saleNet-totalCost:null;
  $("#agingResult").innerHTML=note("Coste completo: "+flower(totalCost)+" · Venta bruta: "+flower(gross)+" · Venta neta tras impuesto: "+flower(saleNet)+" · Resultado: "+flower(profit));
  addAudit("Aging Shed",text("agingName"),[quantity,cost,extra,price,fee],["Coste completo = ingredientes + costes adicionales","Venta bruta = unidades × precio P2P de referencia","Venta neta = venta bruta × (1 − impuesto del objeto)","Resultado = venta neta − coste completo"],flower(profit),[...(cost===null?["Falta coste de fabricación."]:[]),...(price===null?["Falta precio P2P."]:[]),...(fee===null?["Falta impuesto de venta aplicable."]:[])]);
 }
 if(action==="simulator-calc"){
  const base=value("simBase"),current=value("simCurrent"),next=value("simNext"),cost=value("simCost"),resale=value("simResale"),days=value("simDays"),feePercent=value("simFee");
  const result=CORE.upgradeROI({baseDaily:base,currentMultiplier:current,nextMultiplier:next,purchaseCost:cost,resaleValue:resale,days,feeRate:feePercent===null?null:feePercent/100});
  if(result.status!=="complete"){$("#simulatorResult").innerHTML=note("No se pudo calcular: "+esc(result.reason),"red");return;}
  ["simBase","simCurrent","simNext","simCost","simResale","simDays","simFee"].forEach(id=>writeLocal("sfl_sim_"+({simBase:"base",simCurrent:"current",simNext:"next",simCost:"cost",simResale:"resale",simDays:"days",simFee:"fee_percent"}[id]),text(id)));
  const payback=result.paybackDays===null?"No recuperable con este incremento":fmt(result.paybackDays)+" días";
  $("#simulatorResult").innerHTML=calculationResult("Recuperación de la inversión",payback,[
   ["Producción actual bruta/día",flower(result.currentGrossDaily)],["Producción nueva bruta/día",flower(result.nextGrossDaily)],
   ["Incremento bruto/día",flower(result.grossDailyIncrement)],["Incremento neto/día tras comisión",flower(result.netDailyIncrement)],
   ["Reventa neta tras comisión",flower(result.netResaleValue)],["Inversión neta",flower(result.netInvestment)],
   ["Ganancia incremental neta en "+fmt(days)+" días",flower(result.periodIncrement)],["Resultado del periodo tras inversión",flower(result.periodNetProfit)],
   ["ROI del periodo",result.roi===null?"—":fmt(result.roi)+"%"]
  ],result.paybackDays===null?"pending":"complete");
  addAudit("Simulador","ROI neto de mejora",[base,current,next,cost,resale,days,feePercent],[
   "Producción bruta = base diaria × multiplicador.",
   "Incremento neto diario = (producción nueva − actual) × (1 − comisión P2P).",
   "Reventa neta = valor bruto de reventa × (1 − comisión P2P).",
   "Inversión neta = compra P2P − reventa neta.",
   "Recuperación = inversión neta / incremento neto diario.",
   "ROI del periodo = (incremento neto acumulado − inversión neta) / inversión neta × 100."
  ],"Recuperación "+payback+" · ROI "+fmt(result.roi)+"%",result.netDailyIncrement<=0?["El incremento neto diario debe ser mayor que cero para recuperar la inversión."]:[]);
 }
 
 if(action==="skill-save-inputs"){state.skillTotalPoints=Math.max(0,Math.floor(value("skillTotalPoints")||0));state.skillShards=Math.max(0,Math.floor(value("skillShards")||0));saveLocal();render();showToast("Presupuesto de skills guardado.");return;}
 if(action==="skill-reset"){if(confirm("¿Borrar la build actual de skills?")){state.skillRanks={};saveLocal();render();}return;}
 if(action==="skill-export"){const payload={schema:"alarmasfl-skill-build-v1",exportedAt:new Date().toISOString(),totalPoints:state.skillTotalPoints,shards:state.skillShards,ranks:state.skillRanks};const blob=new Blob([JSON.stringify(payload,null,2)],{type:"application/json"}),url=URL.createObjectURL(blob),a=document.createElement("a");a.href=url;a.download="AlarmaSFL-skills.json";a.click();URL.revokeObjectURL(url);return;}
 if(action==="skill-import"){$("#skillFile")?.click();return;}
 if(action==="skill-import-farm"){const skills=farmObject()?.bumpkin?.skills;if(!skills||typeof skills!=="object"){showToast("Conecta primero tu granja. El perfil no contiene skills.");return;}const next={};for(const [name,rank] of Object.entries(skills)){if(state.skillCatalog.skills.some(item=>item.name===name)){const valueRank=Math.max(0,Math.floor(Number(rank)||0));if(valueRank)next[name]=valueRank;}}state.skillRanks=next;saveLocal();render();showToast("Skills importadas desde el perfil: "+Object.keys(next).length+".");return;}
 if(action==="skills-calc"){
  const level=value("skillLevel"),asc=value("skillAscension")||0,spent=value("skillSpent")||0,tree=value("skillTreePoints")||0;
  const total=level!==null?level+asc:null,remaining=total!==null?total-spent:null;
  $("#skillsResult").innerHTML=note("Puntos totales previstos: "+fmt(total)+" · Disponibles: "+fmt(remaining)+" · En el árbol seleccionado: "+fmt(tree));
  addAudit("Skills","Presupuesto de puntos",[level,asc,spent,tree],["Puntos totales = nivel + ascensión (cuando cada nivel concede 1 punto)","Disponibles = total − gastados"],"Disponibles "+fmt(remaining),remaining!==null&&remaining<0?["Los puntos gastados superan el presupuesto indicado."]:[]);
 }
 if(action==="bumpkin-import-farm"){if(!syncBumpkinFromFarm(true)){showToast("No se encontró la experiencia de tu Bumpkin en el perfil.");return;}render();showToast("XP y ascensión importadas de tu granja.");return;}
 if(action==="bumpkin-calc"){
  state.bumpkinTotalXP=Math.max(0,number(text("bumpkinTotalXP"))||0);state.bumpkinAscension=Math.max(0,Math.floor(number(text("bumpkinAscension"))||0));state.bumpkinTargetAscension=Math.max(0,Math.floor(number(text("bumpkinTargetAscension"))||0));state.bumpkinTargetLevel=Math.max(1,Math.floor(number(text("bumpkinTargetLevel"))||1));state.bumpkinDailyXP=Math.max(0,number(text("bumpkinDailyXP"))||0);
  writeLocal("sfl_bumpkin_total_xp",state.bumpkinTotalXP);writeLocal("sfl_bumpkin_ascension",state.bumpkinAscension);writeLocal("sfl_bumpkin_target_ascension",state.bumpkinTargetAscension);writeLocal("sfl_bumpkin_target_level",state.bumpkinTargetLevel);writeLocal("sfl_bumpkin_daily_xp",state.bumpkinDailyXP);
  const result=CORE.bumpkinProgress(state.bumpkinData,{experience:state.bumpkinTotalXP,ascension:state.bumpkinAscension,targetAscension:state.bumpkinTargetAscension,targetLevel:state.bumpkinTargetLevel,dailyXP:state.bumpkinDailyXP});
  addAudit("Nivel Bumpkin","Proyección oficial",[result.experience,result.ascension,result.targetAscension,result.targetLevel,result.dailyXP],["Nivel y progreso calculados con LEVEL_EXPERIENCE y bandas oficiales de ascensión.","XP restante = max(0, XP objetivo − XP acumulada).","Días = XP restante / XP diaria."],"Nivel "+result.level+" · A"+result.ascension+" · XP restante "+fmt(result.remainingXP),result.daysToTarget===null?["Introduce una XP diaria positiva para estimar los días."]:[]);
  render();return;
 }
 if(action==="chest-calc"){renderChestExpected();return;}
 if(action==="coin-convert"||action==="coin-reverse"){
  const amount=action==="coin-convert"?value("coinFlower"):value("coinAmount"),rate=value("coinRate"),host=$("#coinResult");
  if(rate===null||rate<=0){host.innerHTML=note("Introduce una tasa Coins por FLOWER mayor que cero y verificada. No se aplicó ninguna tasa supuesta.","warn");return;}
  if(amount===null||amount<0){host.innerHTML=note("Introduce una cantidad igual o mayor que cero.","warn");return;}
  writeLocal("sfl_coin_rate",String(rate));writeLocal("sfl_coin_rate_saved_at",String(Date.now()));
  const result=action==="coin-convert"?amount*rate:amount/rate;
  host.innerHTML=note(action==="coin-convert"?fmt(amount)+" FLOWER × "+fmt(rate)+" = "+fmt(result)+" Coins":fmt(amount)+" Coins ÷ "+fmt(rate)+" = "+flowerText(result),"green");
  addAudit("Conversor","Cambio FLOWER / Coins",[amount,rate,action],["Tasa manual introducida por el usuario.","FLOWER → Coins = cantidad × tasa.","Coins → FLOWER = cantidad ÷ tasa."],String(result),[]);
 }
 if(action==="recipe-calc"||action==="cooking-calc"||action==="crafting-calc"){
  const name=text("recipeName"),units=value("recipeOutput"),time=value("recipeTime"),xp=value("recipeXP"),
    lines=safeIngredientLines(text("recipeIngredients")),
    selectedCraft=state.page==="crafting"?recipeByName(name,"crafting"):null,
    cost=selectedCraft&&Object.keys(selectedCraft.ingredients||{}).length===0
      ?{buyTotal:null,opportunityTotal:null,missingBuy:["Ingredientes no publicados"],missingOpportunity:["Ingredientes no publicados"],missingOpportunityTax:[]}
      :calcIngredientCost(lines),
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
 if(action==="building-plan-calc"){
  const selected=selectedBuildingRequirements();
  if(!selected){showToast("Selecciona un edificio.");return;}
  const {building,from,to,route,steps}=selected;
  if(to<=from){showToast("El nivel objetivo debe ser superior al nivel actual.");return;}
  const coinKnown=steps.every(step=>Number.isFinite(step.coins));
  const coinTotal=coinKnown?steps.reduce((sum,step)=>sum+step.coins,0):null;
  const required={};for(const step of steps)for(const [name,qty] of Object.entries(step.materials||{}))required[name]=(required[name]||0)+qty;
  const inv=farmInventory();
  const rows=Object.entries(required).map(([name,qty])=>{
   const owned=inventoryAmount(inv[name]),missing=Math.max(0,qty-owned),price=marketBuyPrice(name);
   const cost=missing===0?0:price!==null?missing*price:null;
   return {name,qty,owned,missing,price,cost};
  });
  const complete=rows.every(row=>row.cost!==null),buyTotal=complete?rows.reduce((sum,row)=>sum+row.cost,0):null;
  const timeParts=steps.map(step=>step.level===1&&building.name==="Cave"?(building.routeBuildSeconds?.[route]??null):step.timeSeconds);
  const timeTotal=timeParts.every(part=>part!==null&&part!==undefined)?timeParts.reduce((sum,part)=>sum+part,0):null;
  $("#buildingResult").innerHTML='<div class="grid grid-auto">'+
   metric("Coins requeridos",coinTotal===null?"Pendiente":fmt(coinTotal)+" Coins","Sin conversión a FLOWER")+
   metric("Compra P2P de faltantes",flower(buyTotal),rows.some(row=>row.cost===null)?"Falta alguna cotización P2P":"Solo materiales que faltan")+
   metric("Tiempo publicado",buildingDurationLabel(timeTotal),timeTotal===null?"La referencia no da el tiempo de todas las mejoras":"")+
   metric("Ruta",esc(building.name==="Cave"?route:(building.route||"No aplica")),"")+'</div>'+
   table(["Material","Total requerido","En granja","Falta comprar","Floor P2P/unidad","Coste faltante"],rows.map(row=>[
    esc(row.name),fmt(row.qty),fmt(row.owned),fmt(row.missing),flower(row.price),row.cost===null?"Pendiente":flower(row.cost)
   ]))+
   note("Coins: "+(coinTotal===null?"pendiente":fmt(coinTotal))+" · Materiales comprables: "+flower(buyTotal)+". Los precios son floor P2P; no se utilizan precios NPC.",complete?"green":"");
  addAudit("Edificios",building.name+" · "+from+" → "+to,
   [building.name,from,to,route,...rows.map(row=>row.name+": "+row.qty+" requerido, "+row.owned+" en granja, "+row.missing+" faltante, floor "+row.price),coinTotal,timeTotal],
   ["Se suman únicamente los pasos entre nivel actual y objetivo.","Faltante = máximo(0, material requerido − material en granja).","Coste P2P de compra = faltante × floor P2P.","Coins se suman y se mantienen en su propia moneda; no se convierten.","Tiempo total solo se informa si cada paso tiene duración documentada."],
   "Coins "+(coinTotal===null?"pendiente":fmt(coinTotal))+" · Materiales "+flower(buyTotal)+" · Tiempo "+buildingDurationLabel(timeTotal),
   [...rows.filter(row=>row.cost===null).map(row=>"Falta precio P2P para "+row.name),...(timeTotal===null?["La duración de todas las mejoras no está publicada."]:[]),
    ...(building.bumpkinLevel!==null?["Requisito Bumpkin: nivel "+building.bumpkinLevel+"; confirma el nivel actual de la granja."]:[])]);
  return;
 }
 if(action==="composter-calc"){
  const name=text("composterName"),composter=BUILDINGS_DATA?.composters?.find(item=>item.name===name);
  if(!composter){showToast("Selecciona un compostador válido.");return;}
  const season=text("composterSeason"),batches=Math.max(1,Math.floor(value("composterBatches")||1)),inputs=composter.recipes[season]||{};
  const lines=Object.entries(inputs).map(([name,quantity])=>({name,quantity:quantity*batches}));
  const cost=calcIngredientCost(lines),outputUnits=composter.outputUnits*batches,outputPrice=marketPrice(composter.output),fee=currentFee(composter.output);
  const revenue=outputPrice!==null&&fee!==null?outputUnits*outputPrice*(1-fee):null;
  const profitBuy=revenue!==null&&cost.buyTotal!==null?revenue-cost.buyTotal:null;
  const profitOwn=revenue!==null&&cost.opportunityTotal!==null?revenue-cost.opportunityTotal:null;
  $("#composterResult").innerHTML='<div class="grid grid-auto">'+metric("Tandas",fmt(batches))+
   metric("Producción",fmt(outputUnits)+" "+esc(composter.output))+
   metric("Coste de compra P2P",flower(cost.buyTotal),cost.missingBuy.length?"Faltan: "+cost.missingBuy.join(", "):"")+
   metric("Coste de oportunidad",flower(cost.opportunityTotal),"Valor neto del inventario, si hay cotización y comisión")+
   metric("Venta neta estimada",flower(revenue),fee===null?"Falta comisión o venta P2P":"")+
   metric("Resultado comprando inputs",flower(profitBuy))+
   metric("Resultado usando inventario",flower(profitOwn))+'</div>'+
   note("Incluye "+batches+" gusano(s) "+esc(composter.worm)+" como requisito no valorado. Un lote tarda "+buildingDurationLabel(composter.durationSeconds)+"; se excluye el valor de los gusanos mientras no exista una cotización/receta verificable.",profitBuy!==null?"green":"");
  addAudit("Compostadores",name+" · "+season,[batches,...lines.map(item=>item.name+" × "+item.quantity),outputUnits,outputPrice,fee],
   ["Coste P2P de compra = suma de cantidades × floor P2P.","Coste de oportunidad = suma de cantidades × última venta P2P neta de comisión.","Venta neta = unidades obtenidas × última venta del producto × (1 − comisión).","Resultado = venta neta − coste de inputs."],
   "Compra "+flower(cost.buyTotal)+" · Oportunidad "+flower(cost.opportunityTotal)+" · Venta neta "+flower(revenue)+" · Beneficio compra "+flower(profitBuy),
   [...cost.missingBuy.map(item=>"Falta floor P2P de "+item),...cost.missingOpportunity.map(item=>"Falta precio de venta P2P de "+item),...cost.missingOpportunityTax.map(item=>"Falta comisión para valorar "+item),...(fee===null?["Falta cotización/comisión del abono producido."]:[])]);
  return;
 }
 if(action==="lava-calc"){
  const season=text("lavaSeason"),product=text("lavaProduct"),batches=Math.max(1,Math.floor(value("lavaBatches")||1));
  const seasonData=BUILDINGS_DATA?.lavaWell?.seasons?.[season];
  if(!seasonData||!["Obsidian","Sunstone"].includes(product)){showToast("Selecciona una estación y resultado válidos.");return;}
  const useSwimwear=product==="Obsidian"&&$("#lavaSwimwear")?.checked;
  const recipe=product==="Sunstone"?seasonData.sunstoneIngredients:(useSwimwear?seasonData.swimwearIngredients:seasonData.ingredients);
  const lines=Object.entries(recipe).map(([name,quantity])=>({name,quantity:quantity*batches}));
  const cost=calcIngredientCost(lines),outputPrice=marketPrice(product),fee=currentFee(product);
  const revenue=outputPrice!==null&&fee!==null?batches*outputPrice*(1-fee):null;
  const profitBuy=revenue!==null&&cost.buyTotal!==null?revenue-cost.buyTotal:null;
  const profitOwn=revenue!==null&&cost.opportunityTotal!==null?revenue-cost.opportunityTotal:null;
  $("#lavaResult").innerHTML='<div class="grid grid-auto">'+metric("Resultado",fmt(batches)+" "+product,product==="Obsidian"?"72 h por tanda":"Canje equivalente a 3 Obsidian")+
   metric("Coste compra P2P",flower(cost.buyTotal))+
   metric("Coste oportunidad",flower(cost.opportunityTotal))+
   metric("Venta neta estimada",flower(revenue),fee===null?"Falta cotización o comisión P2P":"")+
   metric("Resultado comprando",flower(profitBuy))+
   metric("Resultado con inventario",flower(profitOwn))+'</div>'+
   note(product==="Sunstone"?"La receta equivale al lote de Sunstone publicado (3 Obsidian por 1 Sunstone); no se aplica Lava Swimwear a ese canje.":"Lava Swimwear: "+(useSwimwear?"aplicado":"no aplicado")+".",profitBuy!==null?"green":"");
  addAudit("Pozo de Lava",product+" · "+season,[batches,useSwimwear,...lines.map(item=>item.name+" × "+item.quantity),outputPrice,fee],
   ["Se toma la receta de la estación seleccionada.","El accesorio Lava Swimwear divide por dos los insumos solo para Obsidian.","Coste de compra = suma(cantidad × floor P2P).","Coste de oportunidad = suma(cantidad × última venta neta de comisión).","Venta neta = producción × última venta del resultado × (1 − comisión)."],
   "Coste compra "+flower(cost.buyTotal)+" · Venta neta "+flower(revenue)+" · Resultado "+flower(profitBuy),
   [...cost.missingBuy.map(item=>"Falta floor P2P de "+item),...cost.missingOpportunity.map(item=>"Falta venta P2P de "+item),...cost.missingOpportunityTax.map(item=>"Falta comisión para "+item),...(revenue===null?["No existe cotización y comisión verificable del producto de salida."]:[])]);
  return;
 }
 if(action==="expansion-plan-calc"){expansionCalculate();return;}
 if(action==="expansion-upgrade-calc"){expansionUpgradeCalculate();return;}
 if(action==="expansion-calc"){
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
 if(action==="flower-plan-calc"){calculateFlowerPlan();return;}
 if(action==="flower-calc"){
  const product=text("flowerProduct"),price=value("flowerPrice")??marketPrice(product),fee=currentFee(product);
  const report=CORE.crop24h({growthSeconds:value("flowerTime"),unitsPerHarvest:value("flowerUnits"),seedCostPerCycle:value("flowerSeedCost"),pricePerUnit:price,feeRate:fee});
  const out=report.profit===null?"Beneficio pendiente: falta un dato confirmado.":"Beneficio 24h "+flower(report.profit);
  $("#flowerResult").innerHTML=note("Ciclos completos: "+fmt(report.cycles)+" · Producción modelada: "+fmt(report.produced)+" · "+out,report.status==="complete"?"green":"");
  addAudit("Flores",text("flowerSeed"),[text("flowerSeed"),product,value("flowerTime"),value("flowerUnits"),value("flowerSeedCost"),price,fee],["Ciclos = floor(86400 / tiempo)","Producción = ciclos × unidades reales por cosecha","Venta neta = producción × P2P × (1 − comisión)","Beneficio = venta neta − ciclos × coste de semilla"],out,[...(currentFee()===null?["Falta comisión de venta conocida."]:[])]);
 }
 if(action==="fish-processing-calc"){calculateFishProcessing();return;}
 if(action==="fishing-calc"){
  const bait=text("fishBait"),fish=text("fishCatch").trim(),cost=value("fishBaitCost")??marketBuyPrice(bait),chum=value("fishChumCost")||0,attempts=value("fishAttempts"),chance=value("fishChance"),price=value("fishPrice")??(fish?marketPrice(fish):null),fee=fish?currentFee(fish):null;
  const spend=cost!==null&&attempts!==null?(cost+chum)*attempts:null,expected=attempts!==null&&chance!==null?attempts*chance/100:null,gross=expected!==null&&price!==null?expected*price:null,saleNet=gross!==null&&fee!==null?gross*(1-fee):null,profit=saleNet!==null&&spend!==null?saleNet-spend:null;
  $("#fishingResult").innerHTML=note("Cebo + chum: "+flower(spend)+" · Capturas esperadas: "+fmt(expected)+" · Venta bruta: "+flower(gross)+" · Venta neta: "+flower(saleNet)+" · Diferencia: "+flower(profit),profit!==null?"green":"");
  addAudit("Pesca",bait+" → "+(fish||"pez sin identificar"),[bait,fish,cost,chum,attempts,chance,price,fee],["Coste de cebo y chum = intentos × (coste unitario de cebo + coste de chum)","Capturas esperadas = intentos × probabilidad / 100","Venta bruta = capturas esperadas × precio P2P del pez","Venta neta = venta bruta × (1 − comisión individual del pez)","Beneficio esperado = venta neta − coste de cebos/chum"],flower(profit),[...(spend===null?["Faltan datos de coste de cebo o intentos."]:[]),...(expected===null?["Faltan intentos o probabilidad de captura."]:[]),...(price===null?["Falta precio P2P del pez."]:[]),...(!fish?["Identifica el pez para aplicar su comisión correcta."]:[]),...(fee===null?["Falta la comisión aplicable al pez."]:[])]);
 }
 if(action==="pet-calc"){
  const plan=petPlanNow();
  const result=["XP diario medio: "+fmt(plan.dailyXP),"Energía diaria: "+fmt(plan.dailyEnergy),"Coste diario: "+(plan.costKnown?flower(plan.dailyCost):"parcial, faltan precios"),"Peticiones: "+JSON.stringify(plan.requests),"Días estimados al objetivo: "+(plan.daysToTarget===null?"—":fmt(plan.daysToTarget))];
  addAudit("Mascotas","Plan de alimentación",[state.petType,state.petClass,state.petCurrentXP,state.petTargetLevel],result,"Proyección actualizada.",plan.costKnown?[]:["Faltan precios P2P para algunos ingredientes."]);
  showToast(result.join(" · "));
 }
 if(action==="pete-calc"){
  const reward=value("peteReward"),cost=value("peteCost"),net=reward!==null&&cost!==null?reward-cost:null;
  $("#peteResult").innerHTML=note("Recompensa FLOWER menos coste P2P: "+flower(net));
  addAudit("Pumpkin Pete",text("peteQuestion"),[text("peteAnswer"),reward,cost],["Resultado = recompensa FLOWER − coste P2P"],flower(net));
 }
 if(action==="shop-calc"){calculateShopPurchase();return;}
 if(action==="recipe-load-official"){
  const name=text("officialRecipe"),recipe=recipeByName(name);
  if(!recipe||!fillRecipeForm(recipe)){showToast("Selecciona una receta disponible.");return;}
  showToast("Receta cargada; revisa ingredientes y forma antes de calcular.");return;
 }
 if(action==="recipe-save"){
  const saved=parseStored("sfl_recipe_book",[]),entry={page:state.page,name:text("recipeName"),units:value("recipeOutput"),minutes:value("recipeTime"),xp:value("recipeXP"),salePrice:value("recipeSalePrice"),ingredients:text("recipeIngredients"),layout:text("recipeLayout"),savedAt:Date.now()};
  if(!entry.name||!entry.ingredients.trim()){showToast("Añade nombre e ingredientes antes de guardar.");return;}
  saved.unshift(entry);store("sfl_recipe_book",saved.slice(0,150));renderRecipeSaved();showToast("Receta guardada.");
 }
 if(action==="calc-buy-sell"){
  const feeInput=value("calcFee"),itemName=text("calcItem"),automaticFee=currentFee(itemName),feePercent=feeInput===null?(automaticFee===null?null:automaticFee*100):feeInput;
  const result=CORE.buySell({investment:value("calcInvestment"),buyPrice:value("calcBuy"),sellPrice:value("calcSell"),feePercent});
  $("#calcResult").innerHTML=result.status==="complete"?calculationResult("Beneficio estimado",result.profit===null?"Sin precio de venta":flower(result.profit),[["Unidades comprables",fmt(result.units)],["Precio de equilibrio/u",flower(result.breakEvenPrice)],["Venta neta",flower(result.saleNet)],["ROI",result.roi===null?"—":fmt(result.roi)+"%"]],result.profit===null?"pending":"complete"):calculationResult("Cálculo pendiente",result.reason,[],"pending");
  addAudit("Calculadoras","Compra y reventa",[value("calcInvestment"),value("calcBuy"),value("calcSell"),feePercent],["Unidades = inversión / precio de compra","Precio de equilibrio = compra / (1 − comisión)","Venta neta = unidades × venta × (1 − comisión)","Beneficio = venta neta − inversión"],result.status==="complete"?"Beneficio "+flower(result.profit)+"; ROI "+fmt(result.roi)+"%":result.reason,result.status==="complete"?[]:["Se requiere comisión de venta conocida."]);
 }
 if(action==="calc-recipe"){
  const name=text("calcRecipeName"),units=value("calcRecipeUnits"),cost=value("calcRecipeCost"),price=value("calcRecipePrice")??marketPrice(name),fee=currentFee(name);
  const result=CORE.recipeProfit({units,price,cost,feeRate:fee});
  $("#recipeCalcResult").innerHTML=calculationResult("Beneficio neto",result.profit===null?"Pendiente":flower(result.profit),[["Venta bruta",flower(result.gross)],["Venta neta tras comisión",flower(result.saleNet)],["Coste total",flower(result.cost)],["Comisión aplicada",fee===null?"No disponible":fmt(fee*100)+"%"]],result.profit===null?"pending":"complete");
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
 if(action==="inventory-export"){
  const farmId=String(state.farmId||""),costs={},appraisals={};
  const costPrefix="inventory:"+farmId+":replacement:",appraisalPrefix="inventory:"+farmId+":appraisal:";
  for(const [key,raw] of Object.entries(state.references||{})){
   if(key.startsWith(costPrefix)){const n=number(raw);if(n!==null&&n>=0)costs[key.slice(costPrefix.length)]=n;}
   if(key.startsWith(appraisalPrefix)){const n=number(raw);if(n!==null&&n>=0)appraisals[key.slice(appraisalPrefix.length)]=n;}
  }
  const payload={schema:"alarmasfl-inventory-backup-v1",farmId,exportedAt:Date.now(),unitCosts:costs,manualValues:appraisals,
   snapshots:state.snapshots.filter(x=>String(x?.farmId||"")===farmId&&x.values&&typeof x.values==="object")};
  const blob=new Blob([JSON.stringify(payload,null,2)],{type:"application/json"}),url=URL.createObjectURL(blob),link=document.createElement("a");
  link.href=url;link.download="alarmasfl-inventory-"+(farmId||"sin-granja")+".json";link.click();URL.revokeObjectURL(url);
  showToast("Respaldo de inventario exportado.");return;
 }
 if(action==="inventory-import"){$("#inventoryBackupFile")?.click();return;}
 if(action==="pete-save"){
  const question=text("peteQuestion").trim(),answer=text("peteAnswer").trim(),reward=text("peteReward").trim(),cost=value("peteCost");
  if(!question||!answer){showToast("Escribe la pregunta y su respuesta antes de guardar.");return;}
  const archive=parseStored("sfl_pete_archive",[]);archive.unshift({id:crypto.randomUUID(),question,answer,reward,cost,at:Date.now()});
  store("sfl_pete_archive",archive.slice(0,500));renderPeteArchive();showToast("Pregunta guardada en tu archivo local.");return;
 }
 if(action==="pete-export"){
  const blob=new Blob([JSON.stringify({schema:"alarmasfl-pete-archive-v1",entries:parseStored("sfl_pete_archive",[])},null,2)],{type:"application/json"}),url=URL.createObjectURL(blob),link=document.createElement("a");
  link.href=url;link.download="alarmaSFL-pumpkin-pete.json";link.click();URL.revokeObjectURL(url);showToast("Archivo de Pumpkin Pete exportado.");return;
 }
 if(action==="pete-import"){$("#peteArchiveFile")?.click();return;}
 if(action==="video-add"){
  const title=text("videoTitle").trim(),url=text("videoUrl").trim(),topic=text("videoTopic").trim()||"General";
  if(!title||!/^https:\/\//i.test(url)){showToast("Escribe un título y un enlace HTTPS válido.");return;}
  const entries=parseStored("sfl_video_library",[]);entries.unshift({title,url,topic,addedAt:Date.now()});
  store("sfl_video_library",entries.slice(0,300));renderVideoArchive();showToast("Vídeo añadido.");return;
 }
 if(action==="inventory-snapshot"){
  const inv=farmInventory(),values=Object.fromEntries(Object.entries(inv).map(([name,raw])=>[name,inventoryAmount(raw)]));
  if(!Object.keys(values).length){showToast("No hay inventario cargado.");return;}
  state.snapshots.unshift({at:Date.now(),farmId:String(state.farmId||""),values});state.snapshots=state.snapshots.slice(0,50);saveLocal();
  showToast("Captura de inventario guardada.");renderInventoryCompare({previous:true});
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
  const item=text("appTradeItem").trim(),fee=currentFee(item||null),feePercent=fee===null?null:fee*100;
  const result=CORE.buySell({investment,buyPrice:buy,sellPrice:sell,feePercent});
  const host=display("appTradeResult");
  if(!host)return;
  if(result.status!=="complete"){
   host.innerHTML=note("Introduce una inversión y un precio de compra válidos.","warn");
   return;
  }
  if(result.status!=="complete"&&fee===null){
   host.innerHTML=note("No se puede calcular el neto: falta una comisión verificable para el perfil y objeto indicados. Conecta una granja con isla conocida o selecciona un objeto estándar.","warn");
   addAudit("Mercado","Calculadora de rentabilidad Android",[item,investment,buy,sell],["Comisión consultada mediante currentFee()."],"Resultado pendiente.",["No hay comisión aplicable verificable."]);
   return;
  }
  host.innerHTML='<div class="grid grid-auto">'+
   metric("Cantidad comprable",fmt(result.units)+" unidades")+
   metric("Comisión aplicable",fmt(feePercent)+"%","Perfil/isla/VIP/Trading Shrine o regla estándar")+
   metric("Precio mínimo para no perder",flower(result.breakEvenPrice))+
   metric("Venta neta",flower(result.saleNet))+
   metric("Resultado",result.profit===null?"Pendiente":flower(result.profit),result.profit===null?"Introduce precio de venta":(result.profit>=0?"Beneficio":"Pérdida"))+
   metric("Rentabilidad",result.roi===null?"Pendiente":fmt(result.roi)+"%")+'</div>';
  addAudit("Mercado","Calculadora de rentabilidad Android",[item,investment,buy,sell,feePercent],
   ["Cantidad = inversión / precio de compra = "+fmt(result.units),
    "Comisión aplicada = "+fmt(feePercent)+"% para "+(item||"objeto estándar")+".",
    "Precio mínimo = compra / (1 − comisión) = "+fmt(result.breakEvenPrice),
    "Venta neta = cantidad × venta × (1 − comisión) = "+fmt(result.saleNet),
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
 if(action==="alarm-recheck"){refreshSelectedMarket();renderAlarms();return;}
}
function renderRecipeSaved(){
 const host=$("#recipeSaved");if(!host)return;
 const rows=parseStored("sfl_recipe_book",[]).filter(item=>item.page===state.page);
 host.innerHTML=rows.map(item=>'<div class="list-row"><div><b>'+esc(item.name)+'</b><div class="muted small">'+esc(item.ingredients)+'</div></div><span>'+fmt(item.units)+' unidades</span></div>').join("")||'<p class="help">No hay recetas guardadas para esta sección.</p>';
}
function renderBoostNotes(){const host=$("#boostSaved");if(!host)return;const rows=parseStored("sfl_boost_notes",[]);host.innerHTML=rows.map(x=>'<div class="list-row">'+esc(x.name)+' · '+esc(x.effect)+'</div>').join("")||'<p class="help">No hay mejoras registradas.</p>';}


function auditCrop(name){
 const crop=PRODUCTION_DATA?.crops?.find(item=>item.name===name);if(!crop)return;
 const cycles=CORE.cyclesPerDay(crop.growthSeconds);
 const economics=productionEconomy(crop,cycles,1,cycles);
 const inputs=[
  "Cultivo: "+name,
  "Tiempo de crecimiento: "+crop.growthSeconds+" segundos",
  "Ciclos completos: "+cycles,
  "Rendimiento base: "+crop.baseYieldPerHarvest+" por cosecha",
  "Última venta P2P: "+economics.sale,
  "Comisión aplicada: "+economics.fee,
  "Semilla: "+crop.seedName,
  "Floor P2P de semilla: "+economics.seedFloor,
  "Semillas necesarias: "+economics.seedRequired,
  "Semillas propias disponibles/usadas: "+economics.stock+" / "+economics.seedFromStock
 ];
 const steps=[
  "Ciclos completos = floor(86400 / "+crop.growthSeconds+") = "+cycles,
  "Unidades base = ciclos × parcelas × rendimiento base = "+economics.units,
  "Ingreso neto = unidades × última venta P2P × (1 − comisión) = "+economics.netRevenue,
  "Semillas requeridas = ciclos × parcelas = "+economics.seedRequired,
  "Compra de faltantes = máximo(0, semillas requeridas − semillas propias) × floor P2P",
  "Reposición económica = todas las semillas requeridas × floor P2P = "+economics.seedReplacementCost,
  "Resultado de caja = ingreso neto − compra inmediata de faltantes = "+economics.cashResult,
  "Margen económico = ingreso neto − coste total de reposición = "+economics.economicMargin
 ];
 const warnings=[
  "Rendimiento base sin skills, NFTs, wearables, fertilizantes, buds, clima, eventos ni modificadores aleatorios.",
  "Se supone replantación inmediata y solo se cuentan ciclos completos dentro de 24 horas.",
  "No se usan precios NPC."
 ];
 if(economics.sale===null)warnings.push("No existe última venta P2P utilizable para el cultivo.");
 if(economics.fee===null)warnings.push("No se pudo determinar la comisión de venta.");
 if(economics.seedFloor===null)warnings.push("No hay floor P2P verificado para la semilla; reposición y margen económico quedan pendientes.");
 if(!economics.profileAvailable)warnings.push("No hay granja conectada: inventario de semillas desconocido y resultado de caja pendiente.");
 addAudit("Producción",name,inputs,steps,
  "Unidades/24h: "+fmt(economics.units)+" · Ingreso neto: "+flower(economics.netRevenue)+" · Caja: "+flower(economics.cashResult)+" · Margen económico: "+flower(economics.economicMargin),
  warnings);
 showToast("Auditoría de producción guardada.");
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
 if(window.matchMedia("(max-width: 860px)").matches){
  const sidebar=$(".sidebar"),toggle=$("#mobileNavToggle");
  sidebar?.classList.remove("is-open");
  toggle?.setAttribute("aria-expanded","false");
  toggle?.setAttribute("aria-label","Abrir navegación");
  const label=$("#mobileMenuLabel");if(label)label.textContent="Menú";
  $("#pageTitle")?.focus({preventScroll:true});
 }
}
function installGlobalEvents(){
 if(document.documentElement.dataset.alarmSflEvents==="bound")return;
 document.documentElement.dataset.alarmSflEvents="bound";
 document.addEventListener("click",event=>{
  const origin=event.target instanceof Element?event.target:event.target?.parentElement;
  if(!origin)return;
  const peteDelete=origin.closest("[data-pete-delete]");
  if(peteDelete){const entries=parseStored("sfl_pete_archive",[]),index=Number(peteDelete.dataset.peteDelete);if(Number.isInteger(index)&&entries[index]){entries.splice(index,1);store("sfl_pete_archive",entries);renderPeteArchive();}return;}
  const videoDelete=origin.closest("[data-video-delete]");
  if(videoDelete){const entries=parseStored("sfl_video_library",[]),index=Number(videoDelete.dataset.videoDelete);if(Number.isInteger(index)&&entries[index]){entries.splice(index,1);store("sfl_video_library",entries);renderVideoArchive();}return;}
  const sortButton=origin.closest("[data-table-sort]");
  if(sortButton){
   const wrapper=sortButton.closest(".table-wrap"),tableElement=wrapper?.querySelector("table"),body=tableElement?.tBodies?.[0];
   if(!body)return;
   const column=Number(sortButton.dataset.tableSort);if(!Number.isInteger(column)||column<0)return;
   const nextDirection=wrapper.dataset.sortColumn===String(column)&&wrapper.dataset.sortDirection==="asc"?"desc":"asc";
   const rows=Array.from(body.rows).filter(row=>!row.querySelector(".empty"));
   const value=row=>row.cells[column]?.innerText.trim()??"";
   const numeric=value=>{const cleaned=value.replace(/\s/g,"").replace(/FLOWER|%/gi,"").replace(/\.(?=\d{3}(?:\D|$))/g,"").replace(",",".").replace(/[^\d+\-.]/g,"");return cleaned&&Number.isFinite(Number(cleaned))?Number(cleaned):null;};
   rows.sort((left,right)=>{const a=value(left),b=value(right),na=numeric(a),nb=numeric(b);const compare=na!==null&&nb!==null?na-nb:a.localeCompare(b,"es",{numeric:true,sensitivity:"base"});return nextDirection==="asc"?compare:-compare;});
   rows.forEach(row=>body.appendChild(row));wrapper.dataset.sortColumn=String(column);wrapper.dataset.sortDirection=nextDirection;
   wrapper.querySelectorAll("[data-table-sort]").forEach(button=>{const active=button===sortButton;button.setAttribute("aria-sort",active?(nextDirection==="asc"?"ascending":"descending"):"none");const indicator=button.querySelector(".table-sort-indicator");if(indicator)indicator.textContent=active?(nextDirection==="asc"?"↑":"↓"):"↕";});
   return;
  }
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
  const cropAudit=origin.closest("[data-crop-audit]");
  if(cropAudit){auditCrop(cropAudit.dataset.cropAudit);return;}
  const watchButton=origin.closest("[data-watch]");
  if(watchButton){toggleWatch(watchButton.dataset.watch);return;}
  const historyButton=origin.closest("[data-history]");
  if(historyButton){showHistory(historyButton.dataset.history);return;}
  const sequenceHistoryButton=origin.closest("[data-sequence-history]");
  if(sequenceHistoryButton){showSequenceHistory(sequenceHistoryButton.dataset.sequenceHistory);return;}
  const petSelect=origin.closest("[data-pet-import]");
  if(petSelect){state.petType=petSelect.dataset.petImport;state.petClass=petSelect.dataset.petNft==="1"?"nft":"common";state.petCurrentXP=Math.max(0,Number(petSelect.dataset.petXp)||0);writeLocal("sfl_pet_type",state.petType);writeLocal("sfl_pet_class",state.petClass);writeLocal("sfl_pet_current_xp",state.petCurrentXP);render();showToast("Mascota cargada en el planificador.");return;}
  const skillViewButton=origin.closest("[data-skill-view]");
   if(skillViewButton){const view=skillViewButton.dataset.skillView;if(["plan","compare"].includes(view)){state.skillView=view;writeLocal("sfl_skill_view",view);render();}return;}
   const skillRankButton=origin.closest("[data-skill-rank]");
  if(skillRankButton){setSkillRank(skillRankButton.dataset.skillRank,Number(skillRankButton.dataset.rank));return;}
  const skillSlotLoad=origin.closest("[data-skill-slot-load]");
  if(skillSlotLoad){const index=Number(skillSlotLoad.dataset.skillSlotLoad),slot=state.skillSlots[index];if(slot){state.skillView="plan";writeLocal("sfl_skill_view","plan");state.skillRanks={...slot.ranks};state.skillTotalPoints=Number(slot.totalPoints)||0;state.skillShards=Number(slot.shards)||0;writeLocal("sfl_skill_total_points",state.skillTotalPoints);writeLocal("sfl_skill_shards",state.skillShards);saveLocal();render();showToast("Build cargada desde ranura "+(index+1)+".");}return;}
  const skillSlotSave=origin.closest("[data-skill-slot-save]");
  if(skillSlotSave){const index=Number(skillSlotSave.dataset.skillSlotSave),existing=state.skillSlots[index];if(existing&&!confirm("¿Sobrescribir la build \""+existing.name+"\"?"))return;const name=prompt("Nombre para esta build:",existing?.name||"Build "+(index+1));if(name){state.skillSlots[index]={name:name.trim(),ranks:{...state.skillRanks},totalPoints:state.skillTotalPoints,shards:state.skillShards};saveLocal();render();showToast("Build guardada en ranura "+(index+1)+".");}return;}
  const financeDelete=origin.closest("[data-finance-delete]");
  if(financeDelete){const id=financeDelete.dataset.financeDelete,index=state.financeTransactions.findIndex(x=>x.id===id);if(index>=0){state.financeTransactions.splice(index,1);saveLocal();render();showToast("Operación eliminada.");}return;}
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
  if(target instanceof HTMLInputElement&&target.id==="petFile"&&target.files?.[0]){
   try{const parsed=JSON.parse(await target.files[0].text());if(parsed?.schema!=="alarmasfl-pet-plan-v1"||!state.petData?.petTypes?.[parsed.petType])throw new Error("Archivo de mascotas no válido.");
    state.petType=parsed.petType;state.petClass=parsed.petClass==="nft"?"nft":"common";state.petCurrentXP=Math.max(0,Number(parsed.currentXP)||0);state.petTargetLevel=Math.max(1,Number(parsed.targetLevel)||30);
    state.petBoosts=parsed.boosts&&typeof parsed.boosts==="object"?parsed.boosts:{};state.petFoods=parsed.selectedFoods&&typeof parsed.selectedFoods==="object"?parsed.selectedFoods:{};
    writeLocal("sfl_pet_type",state.petType);writeLocal("sfl_pet_class",state.petClass);writeLocal("sfl_pet_current_xp",state.petCurrentXP);writeLocal("sfl_pet_target_level",state.petTargetLevel);store("sfl_pet_boosts",state.petBoosts);store("sfl_pet_foods",state.petFoods);render();showToast("Configuración de mascota importada.");
   }catch(error){showToast("No se pudo importar: "+error.message);}finally{target.value="";}return;
  }
  if(target instanceof HTMLInputElement&&target.id==="skillFile"&&target.files?.[0]){try{const parsed=JSON.parse(await target.files[0].text());if(parsed?.schema!=="alarmasfl-skill-build-v1"||!parsed.ranks||typeof parsed.ranks!=="object")throw new Error("Archivo de build no válido.");const valid={};for(const [name,rank] of Object.entries(parsed.ranks)){const skill=state.skillCatalog.skills.find(item=>item.name===name);if(skill){const r=Math.max(0,Math.min(skill.maxLevel,Math.floor(Number(rank)||0)));if(r)valid[name]=r;}}state.skillRanks=valid;if(Number.isFinite(Number(parsed.totalPoints)))state.skillTotalPoints=Math.max(0,Number(parsed.totalPoints));if(Number.isFinite(Number(parsed.shards)))state.skillShards=Math.max(0,Number(parsed.shards));saveLocal();showToast("Build importada: "+Object.keys(valid).length+" skills.");render();}catch(error){showToast("No se pudo importar: "+error.message);}finally{target.value="";}return;}
  if(target instanceof HTMLInputElement&&target.id==="financeFile"&&target.files?.[0]){
   const file=target.files[0];
   try{
    const parsed=JSON.parse(await file.text());
    if(parsed?.schema!=="alarmasfl-finance-v1"||!Array.isArray(parsed.transactions)||!Array.isArray(parsed.snapshots))throw new Error("Archivo de Finanzas no válido.");
    const txs=parsed.transactions.filter(x=>x&&typeof x==="object"&&["buy","sell"].includes(x.type)&&typeof x.item==="string"&&number(x.quantity)>0&&number(x.unitPrice)>=0&&typeof x.date==="string").slice(0,5000);
    const snaps=parsed.snapshots.filter(x=>x&&typeof x==="object"&&typeof x.date==="string"&&typeof x.farmId==="string"&&Array.isArray(x.items)).slice(0,1000);
    const txMap=new Map([...state.financeTransactions,...txs].map(x=>[String(x.id||crypto.randomUUID()),x]));
    const snapMap=new Map([...state.financeSnapshots,...snaps].map(x=>[String(x.id||x.farmId+":"+x.capturedAt),x]));
    state.financeTransactions=[...txMap.values()].slice(-5000);state.financeSnapshots=[...snapMap.values()].slice(-1000);saveLocal();
    showToast("Finanzas importadas: "+txs.length+" operaciones y "+snaps.length+" capturas.");if(state.page==="finance")render();
   }catch(error){showToast("No se pudo importar Finanzas: "+error.message);}
   finally{target.value="";}
  }
  if(target instanceof HTMLInputElement&&target.id==="inventoryBackupFile"&&target.files?.[0]){
   try{
    const payload=JSON.parse(await target.files[0].text());
    if(payload?.schema!=="alarmasfl-inventory-backup-v1"||!payload.unitCosts||typeof payload.unitCosts!=="object"||!payload.manualValues||typeof payload.manualValues!=="object")throw new Error("Respaldo de inventario no válido.");
    const sameFarm=String(payload.farmId||"")===String(state.farmId||"");
    if(!sameFarm)throw new Error("El respaldo pertenece a otro Farm ID; no se importó ningún dato.");
    for(const [name,raw] of Object.entries(payload.unitCosts)){const n=number(raw);if(name&&n!==null&&n>=0)state.references[inventoryReferenceKey("replacement",name)]=n;}
    for(const [name,raw] of Object.entries(payload.manualValues)){const n=number(raw);if(name&&n!==null&&n>=0)state.references[inventoryReferenceKey("appraisal",name)]=n;}
    let imported=0;
    if(Array.isArray(payload.snapshots)){
     const valid=payload.snapshots.filter(x=>x&&String(x.farmId||"")===String(state.farmId||"")&&x.values&&typeof x.values==="object"&&Number.isFinite(Number(x.at)));
     const merged=new Map([...state.snapshots,...valid].map(x=>[String(x.id||x.farmId+":"+x.at),x]));
     state.snapshots=[...merged.values()].sort((a,b)=>Number(b.at)-Number(a.at)).slice(0,50);imported=valid.length;
    }
    saveLocal();addAudit("Inventario","Respaldo importado",[payload.farmId,Object.keys(payload.unitCosts).length,Object.keys(payload.manualValues).length,imported],["Se validaron valores manuales no negativos.","Las capturas se aceptan únicamente para el Farm ID activo."],"Costes y valoraciones importados; capturas "+imported+".",sameFarm?[]:["Capturas de otro Farm ID omitidas."]);
    render();showToast("Respaldo de inventario importado para esta granja.");
   }catch(error){showToast("No se pudo importar el respaldo: "+error.message);}finally{target.value="";}return;
  }
  if(target instanceof HTMLInputElement&&target.id==="peteArchiveFile"&&target.files?.[0]){
   try{const payload=JSON.parse(await target.files[0].text());if(payload?.schema!=="alarmasfl-pete-archive-v1"||!Array.isArray(payload.entries))throw new Error("Archivo de misiones no válido.");
    const clean=payload.entries.filter(x=>x&&typeof x.question==="string"&&typeof x.answer==="string").slice(0,500);
    const existing=parseStored("sfl_pete_archive",[]),merged=new Map([...existing,...clean].map(x=>[String(x.id||x.question+"|"+x.answer),x]));
    store("sfl_pete_archive",[...merged.values()].slice(0,500));renderPeteArchive();showToast("Archivo de misiones importado.");
   }catch(error){showToast("No se pudo importar el archivo: "+error.message);}finally{target.value="";}return;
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
  if("serviceWorker" in navigator && location.protocol==="https:")navigator.serviceWorker.register("./sw.js?v=20270102-skills-compare-1").catch(error=>console.warn("No se pudo activar el modo sin conexión:",error));
  navRender();
  bindMobileNavigation();
  await loadCatalog();
  await loadSkillCatalog();
  await loadPetData();
  await loadCraftingData();
  await loadBuildingsData();
  await loadProductionData();
  await loadAgingShedData();
  await loadExpansionsData();
  await loadFlowerRulesData();
  await loadChapterCalendar();
  await loadFactionEconomyData();
  await loadShopCatalog();
  await loadChestRewardsData();
  await loadCollectibleLifecycle();
  await loadBumpkinData();
  const search=$("#navSearch");
  if(search)search.addEventListener("input",navFilter);
  const refresh=$("#refreshButton");
  if(refresh)refresh.addEventListener("click",()=>{refreshSelectedMarket();if(state.farmId)connectFarm(state.farmId);});
  window.addEventListener("online",()=>{state.isOnline=true;refreshSelectedMarket();});
  window.addEventListener("offline",()=>{state.isOnline=false;setStatus("Sin conexión","warn");});
  if(!Array.isArray(state.priceWidgetItems)||!state.priceWidgetItems.length)state.priceWidgetItems=["Pepper","Blueberry"];
  if(!["1h","6h","24h","7d"].includes(state.priceWidgetPeriod))state.priceWidgetPeriod="24h";
  render();
  setStatus("Cargando mercado…","warn");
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
