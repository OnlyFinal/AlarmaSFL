/* AlarmaSFL cooking calculator — parity layer for PrimerasCripto's cooking page. */
(function(root){
"use strict";
const esc=v=>String(v??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const fmt=v=>Number.isFinite(Number(v))?Number(v).toLocaleString("es-ES",{maximumFractionDigits:2}):"—";
const STATIONS=["Fire Pit","Kitchen","Bakery","Deli","Smoothie Shack"];
const BOOSTS=[
 {id:"oil",name:"Aceite de cocina · Fire Pit",group:"time",desc:"−20% de tiempo mientras el Fire Pit tenga aceite.",stations:["Fire Pit"],factor:.8},
 {id:"luna",name:"Luna's Hat",group:"time",desc:"×0.5 Cooking Time.",factor:.5},
 {id:"cleaver",name:"Master Chef's Cleaver",group:"time",desc:"×0.85 Cooking Time; 10% de probabilidad de +1 comida.",factor:.85,extra:.1},
 {id:"legendary",name:"Legendary Shrine",group:"time",desc:"×0.5 Cooking Time · 24 horas.",factor:.5},
 {id:"boar",name:"Boar Shrine",group:"time",desc:"×0.8 Cooking Time · 168 horas.",factor:.8},
 {id:"medallion",name:"Faction Medallion",group:"time",desc:"×0.75 Cooking Time.",factor:.75},
 {id:"super",name:"Super Totem",group:"time",desc:"×0.5 Cooking Time · 7 días.",factor:.5},
 {id:"warp",name:"Time Warp Totem",group:"time",desc:"×0.5 Cooking Time · 2 horas.",factor:.5},
 {id:"hourglass",name:"Gourmet Hourglass",group:"time",desc:"×0.5 Cooking Time · 4 horas.",factor:.5},
 {id:"gnome",name:"Desert Gnome",group:"time",desc:"×0.9 Cooking Time.",factor:.9},
 {id:"fastFeasts",name:"Fast Feasts",group:"rankTime",desc:"−10 / 15 / 20% en Fire Pit y Kitchen.",values:[.9,.85,.8],stations:["Fire Pit","Kitchen"]},
 {id:"swiftSizzle",name:"Swift Sizzle",group:"rankTime",desc:"−40 / 45 / 50% en Fire Pit con aceite.",values:[.6,.55,.5],stations:["Fire Pit"]},
 {id:"fiery",name:"Fiery Jackpot",group:"rankFood",desc:"+20 / 35 / 50% de probabilidad de +1 comida en Fire Pit.",values:[.2,.35,.5],stations:["Fire Pit"]},
 {id:"doubleNom",name:"Double Nom",group:"rankYield",desc:"+1 / 2 / 3 comida; requiere ×2 / ×3 / ×4 ingredientes.",values:[1,2,3],stations:["Fire Pit","Kitchen","Bakery","Deli","Smoothie Shack"]},
 {id:"munching",name:"Munching Mastery",group:"rankXP",desc:"+5 / 7.5 / 10% Bumpkin XP.",values:[1.05,1.075,1.1]},
 {id:"fishy",name:"Fishy Feast",group:"rankFishXP",desc:"+20 / 30 / 40% XP de comida de pescado.",values:[1.2,1.3,1.4]},
 {id:"factionPet",name:"Faction Pet",group:"rankXP",desc:"Bono de XP por racha de facción.",values:[1.1,1.2,1.3,1.5]},
 {id:"luminous",name:"Luminous Anglerfish Topper",group:"fishXP",desc:"+50% Bumpkin XP from Fish.",factor:1.5},
 {id:"shrimpy",name:"Skill Shrimpy",group:"fishXP",desc:"+20% Bumpkin XP from Fish.",factor:1.2},
 {id:"portBud",name:"Port Bud",group:"fishXP",desc:"+10% Bumpkin XP from Fish.",factor:1.1},
 {id:"grainGrinder",name:"Grain Grinder",group:"cakeXP",desc:"+20% Bumpkin XP from cakes.",factor:1.2},
 {id:"juicyBoost",name:"Juicy Boost",group:"rankJuiceXP",desc:"+10 / 20 / 30% XP en Smoothie Shack.",values:[1.1,1.2,1.3],stations:["Smoothie Shack"]},
 {id:"driveThroughDeli",name:"Drive-Through Deli",group:"rankDeliXP",desc:"+15 / 20 / 25% XP en Deli.",values:[1.15,1.2,1.25],stations:["Deli"]},
 {id:"buzzworthyTreats",name:"Buzzworthy Treats",group:"rankHoneyXP",desc:"+10 / 20 / 30% XP en recetas con miel.",values:[1.1,1.2,1.3]},
 {id:"golden",name:"Golden Spatula",group:"xp",desc:"+10% Bumpkin XP.",factor:1.1},
 {id:"blossom",name:"Blossombeard",group:"xp",desc:"+10% Bumpkin XP.",factor:1.1},
 {id:"pan",name:"Pan",group:"xp",desc:"+25% Bumpkin XP.",factor:1.25},
 {id:"observatory",name:"Observatory",group:"xp",desc:"+5% Bumpkin XP.",factor:1.05},
 {id:"vip",name:"VIP Access",group:"xp",desc:"+10% Bumpkin XP.",factor:1.1},
 {id:"truffle",name:"Giant Truffle",group:"truffleXP",desc:"+30% XP comida no pescado; +60% Deli y Smoothie Shack.",factor:1.3},
 {id:"swiss",name:"Swiss Whiskers",group:"cheeseXP",desc:"+500 XP en recetas de queso.",flat:500}
];
let active={};
function boostUI(){
 const checks=BOOSTS.filter(b=>!b.values).map(b=>'<label class="cook-boost"><input type="checkbox" data-cook-boost="'+b.id+'" '+(active[b.id]?"checked":"")+'><span><b>'+esc(b.name)+'</b><small>'+esc(b.desc)+'</small></span></label>').join("");
 const ranks=BOOSTS.filter(b=>b.values).map(b=>'<label class="cook-boost cook-rank"><span><b>'+esc(b.name)+'</b><small>'+esc(b.desc)+'</small></span><select data-cook-rank="'+b.id+'"><option value="0">No</option>'+b.values.map((v,i)=>'<option value="'+(i+1)+'" '+(Number(active[b.id])===i+1?"selected":"")+'>'+(b.id==="factionPet"?["+10%","+20%","+30%","+50%"][i]:b.id==="doubleNom"?"+"+(i+1)+" food":b.id==="munching"?["+5%","+7.5%","+10%"][i]:b.id==="fishy"?["+20%","+30%","+40%"][i]:b.id==="fastFeasts"?["−10%","−15%","−20%"][i]:b.id==="swiftSizzle"?["−40%","−45%","−50%"][i]:b.id==="fiery"?["+20%","+35%","+50%"][i]:"Nivel "+(i+1))+'</option>').join("")+'</select></label>').join("");
 return '<details class="cook-boosts" open><summary><b>Boosts</b><span>Configura los que quieras probar</span></summary><div class="cook-boost-grid">'+checks+ranks+'</div><p class="help">Los efectos temporales se simulan como activos durante toda la cocción, igual que en la referencia. Los resultados de probabilidad son promedios a largo plazo.</p></details>';
}
function multiplier(recipe){
 const station=recipe.building, ids=Object.keys(active).filter(id=>active[id]);
 let time=1,xp=1,extra=0,ingredient=1;
 for(const id of ids){
  const b=BOOSTS.find(x=>x.id===id);if(!b)continue;
  if(b.stations&&!b.stations.includes(station))continue;
  if(b.group==="time"){if(id!=="oil"||!active.swiftSizzle)time*=b.factor;}
  if(b.group==="rankTime")time*=b.values[Number(active[id])-1]||1;
  if(b.group==="oilSkill"&&active.oil)time*=b.values[Number(active[id])-1]||1;
  if(b.group==="rankCakeTime"&&/cake|tart/i.test(recipe.name))time*=b.values[Number(active[id])-1]||1;
  if(b.group==="rankXP")xp*=b.values[Number(active[id])-1]||1;
  if(b.group==="rankFishXP"&&/fish|anchovy|sardine|salmon|trout|tuna|marlin|cod|herring|mackerel|squid|octopus/i.test(recipe.name+" "+Object.keys(recipe.ingredients||{}).join(" ")))xp*=b.values[Number(active[id])-1]||1;
  if(b.group==="rankFood")extra+=b.values[Number(active[id])-1]||0;
  if(b.group==="rankYield"){extra+=Number(active[id]);ingredient=Math.max(ingredient,Number(active[id])+1);}
  if(b.group==="xp")xp*=b.factor;
  if(b.group==="fishXP"&&/fish|anchovy|sardine|salmon|trout|tuna|marlin|cod|herring|mackerel|squid|octopus/i.test(recipe.name+" "+Object.keys(recipe.ingredients||{}).join(" ")))xp*=b.factor;
  if(b.group==="cakeXP"&&/cake|tart/i.test(recipe.name))xp*=b.factor;
  if(b.group==="rankJuiceXP"&&station==="Smoothie Shack")xp*=b.values[Number(active[id])-1]||1;
  if(b.group==="rankDeliXP"&&station==="Deli")xp*=b.values[Number(active[id])-1]||1;
  if(b.group==="rankHoneyXP"&&Object.keys(recipe.ingredients||{}).some(n=>/honey/i.test(n)))xp*=b.values[Number(active[id])-1]||1;
  if(b.group==="fishXP"&&/fish|anchovy|sardine|salmon|trout|tuna|marlin|cod|herring|mackerel|squid|octopus/i.test(recipe.name+" "+Object.keys(recipe.ingredients||{}).join(" ")))xp*=b.factor;
  if(b.group==="truffleXP"){const fish=/fish|anchovy|sardine|salmon|trout|tuna|marlin|cod|herring|mackerel|squid|octopus/i.test(recipe.name+" "+Object.keys(recipe.ingredients||{}).join(" "));if(!fish)xp*=station==="Deli"||station==="Smoothie Shack"?1.6:1.3;}
  if(b.group==="cheeseXP"&&/cheese/i.test(recipe.name))extra+=0;
 }
 if(active.cleaver)extra+=.1;
 if(active.factionPet){} 
 if(active.swiss&&/cheese/i.test(recipe.name))xp+=500/(Number(recipe.experience)||1);
 return {time,xp,extra,ingredient};
}
function costFor(recipe,priceBuy,priceSale,fee){
 const ing=Object.entries(recipe.ingredients||{}),missing=ing.filter(([n])=>priceBuy(n)===null);
 const buy=missing.length?null:ing.reduce((sum,[n,q])=>sum+Number(q)*priceBuy(n),0);
 const oppMissing=ing.filter(([n])=>priceSale(n)===null);
 const opp=oppMissing.length?null:ing.reduce((sum,[n,q])=>sum+Number(q)*priceSale(n),0);
 const oilRequired=active.oil&&recipe.building==="Fire Pit"?(Number(recipe.cookingSeconds)||0)/86400:0;
 const oilUnitBuy=oilRequired?priceBuy("Oil"):0,oilUnitSale=oilRequired?priceSale("Oil"):0;
 const oilBuyCost=oilRequired?(oilUnitBuy===null?null:oilRequired*oilUnitBuy):0;
 const oilOppCost=oilRequired?(oilUnitSale===null?null:oilRequired*oilUnitSale):0;
 const sale=priceSale(recipe.name),net=sale!==null&&fee(recipe.name)!==null?sale*(1-fee(recipe.name)):null;
 return {buy,opp,sale,net,oilRequired,oilBuyCost,oilOppCost,missing:missing.map(x=>x[0]),oppMissing:oppMissing.map(x=>x[0])};
}
function setBoosts(value){active=value||{};}
function render(recipes){
 try{active=JSON.parse(localStorage.getItem("sfl_cooking_boosts")||"{}")}catch{active={}}
 const list=Object.values(recipes||{}).filter(r=>STATIONS.includes(r.building));
 const counts=Object.fromEntries(STATIONS.map(s=>[s,list.filter(r=>r.building===s).length]));
 const tabs=STATIONS.map(s=>'<button class="btn btn-soft cook-tab" data-cook-station="'+s+'">'+s+' <span>'+counts[s]+'</span></button>').join("");
 return '<section class="cook-page"><div class="cook-heading"><div><div class="eyebrow">SUNFLOWER LAND · COOKING</div><h2>Cocina</h2><p>Tiempo, XP, raciones y coste en FLOWER de cada receta. Sin boosts coincide con sfl.world; puedes probar skills, ropa y NFTs desde los controles.</p></div><div class="cook-level-link"><a href="#cook-level">Calculadora de nivel ↓</a></div></div>'+boostUI()+
 '<div class="cook-stations" role="tablist">'+tabs+'</div><div class="toolbar"><input id="cook-search" type="search" placeholder="Buscar receta o ingrediente…"><select id="cook-sort"><option value="xpHour">XP por hora</option><option value="cost">Coste por plato</option><option value="time">Tiempo</option><option value="name">Nombre</option></select></div>'+
 '<div id="cook-recipes" class="cook-recipe-grid"></div><div id="cook-selected" class="cook-selected"></div>'+
 '<section id="cook-level" class="card cook-level"><h3>Calculadora de nivel</h3><p>Calcula cuánto tardarías en alcanzar un objetivo de XP cocinando una receta de forma continua.</p><div class="grid grid-auto"><label class="field">XP actual<input id="cook-current-xp" type="number" min="0" value="0"></label><label class="field">XP objetivo<input id="cook-target-xp" type="number" min="0" value="1000"></label><label class="field">Horas al día cocinando<input id="cook-hours" type="number" min="0" max="24" step=".5" value="8"></label></div><div id="cook-level-result" class="cook-result"></div></section></section>';
}
let context={};
function bind(ctx){
 context=ctx||{};
 let station="Fire Pit",selected=null;
 const root=document.querySelector("#pageRoot");
 if(!root)return;
 const saved=(()=>{try{return JSON.parse(localStorage.getItem("sfl_cooking_boosts")||"{}")}catch{return {}}})();
 active=saved;
 const recipes=Object.values(context.recipes||window.ALARMASFL_COOKING_RECIPES||{});
 // Recipe objects are supplied by the application after its farm data load.
 const search=root.querySelector("#cook-search"),sort=root.querySelector("#cook-sort");
 function filtered(){
  const query=(search?.value||"").trim().toLowerCase();
  return recipes.filter(r=>r.building===station&&(!query||(r.name+" "+Object.keys(r.ingredients||{}).join(" ")).toLowerCase().includes(query)));
 }
 function draw(){
  const host=root.querySelector("#cook-recipes");if(!host)return;
  const rows=filtered().map(r=>{
   const m=multiplier(r),cost=costFor(r,context.marketBuyPrice||(()=>null),context.marketPrice||(()=>null),context.currentFee||(()=>null));
   const time=(Number(r.cookingSeconds)||0)*m.time, xp=(Number(r.experience)||0)*m.xp;
   const xpHour=time>0?xp*3600/time:null;
   return {r,m,cost,time,xp,xpHour};
  });
  rows.sort((a,b)=>sort?.value==="name"?a.r.name.localeCompare(b.r.name):sort?.value==="time"?a.time-b.time:sort?.value==="cost"?((a.cost.buy===null?Infinity:a.cost.buy*a.m.ingredient+(a.cost.oilBuyCost||0))-(b.cost.buy===null?Infinity:b.cost.buy*b.m.ingredient+(b.cost.oilBuyCost||0))):((b.xpHour??-1)-(a.xpHour??-1)));
  host.innerHTML=rows.map(x=>'<button class="cook-recipe '+(selected===x.r.name?"selected":"")+'" data-cook-recipe="'+esc(x.r.name)+'"><b>'+esc(x.r.name)+'</b><span>'+fmt(x.time/60)+' min · '+fmt(x.xp)+' XP</span><small>XP/h '+fmt(x.xpHour)+' · coste '+(x.cost.buy===null?"Pendiente":fmt(x.cost.buy*x.m.ingredient+(x.cost.oilBuyCost||0)))+' FLOWER</small></button>').join("")||'<p class="help">No hay recetas para este filtro.</p>';
  const chosen=rows.find(x=>x.r.name===selected)||rows[0];if(chosen){selected=chosen.r.name;drawSelected(chosen);}
 }
 function drawSelected(x){
  const host=root.querySelector("#cook-selected");if(!host)return;
  const ingredients=Object.entries(x.r.ingredients||{}).map(([n,q])=>'<li>'+esc(n)+' × '+fmt(Number(q)*x.m.ingredient)+'</li>').join("");
  const fee=context.currentFee?.(x.r.name),sale=x.cost.net;
  const gross=sale===null?null:sale/(1-(fee||0));
  const net=sale===null?null:sale;
  const servings=1+x.m.extra;
  const buyTotal=x.cost.buy!==null&&x.cost.oilBuyCost!==null?x.cost.buy*x.m.ingredient+x.cost.oilBuyCost:null;
  const oppTotal=x.cost.opp!==null&&x.cost.oilOppCost!==null?x.cost.opp*x.m.ingredient+x.cost.oilOppCost:null;
  const profit=buyTotal!==null&&net!==null?net*servings-buyTotal:null;
  host.innerHTML='<article class="card"><div class="cook-selected-head"><div><div class="eyebrow">'+esc(x.r.building)+'</div><h3>'+esc(x.r.name)+'</h3></div><div class="cook-xp">'+fmt(x.xp)+' XP</div></div><div class="grid grid-auto"><div class="metric"><span>Tiempo con boosts</span><b>'+fmt(x.time/60)+' min</b></div><div class="metric"><span>XP por hora</span><b>'+fmt(x.xpHour)+'</b></div><div class="metric"><span>Ingredientes</span><b>×'+fmt(x.m.ingredient)+'</b></div><div class="metric"><span>Raciones promedio</span><b>'+fmt(servings)+'</b></div><div class="metric"><span>Coste de compra</span><b>'+(buyTotal===null?"Pendiente":fmt(buyTotal)+" FLOWER · "+fmt(buyTotal/servings)+" / ración")+'</b></div><div class="metric"><span>Coste oportunidad</span><b>'+(oppTotal===null?"Pendiente":fmt(oppTotal)+" FLOWER")+'</b></div><div class="metric"><span>Venta neta P2P</span><b>'+(net===null?"Pendiente":fmt(net)+" FLOWER")+'</b></div><div class="metric"><span>Beneficio comprando</span><b>'+(profit===null?"Pendiente":fmt(profit)+" FLOWER")+'</b></div></div><p><b>Ingredientes por elaboración</b></p><ul class="cook-ingredients">'+ingredients+'</ul><p class="help">Las raciones extra por probabilidad son promedios; Double Nom multiplica ingredientes. El aceite, cuando está activado, se calcula como 1 Oil por día de tiempo base del Fire Pit y necesita cotización P2P verificable.</p></article>';
 }
 function updateLevel(){
  const current=Number(root.querySelector("#cook-current-xp")?.value)||0,target=Number(root.querySelector("#cook-target-xp")?.value)||0,hours=Number(root.querySelector("#cook-hours")?.value)||0;
  const chosen=recipes.find(r=>r.name===selected);const m=chosen?multiplier(chosen):null;
  const seconds=chosen?Number(chosen.cookingSeconds)||0:0,xp=chosen?(Number(chosen.experience)||0)*(m?.xp||1):0;
  const perDay=seconds>0?Math.floor(hours*3600/(seconds*(m?.time||1)))*xp:0;
  const days=perDay>0?Math.ceil(Math.max(0,target-current)/perDay):null;
  const host=root.querySelector("#cook-level-result");if(host)host.textContent=chosen?"Receta: "+chosen.name+" · XP/día: "+fmt(perDay)+" · Días estimados: "+(days===null?"—":days):"Selecciona una receta.";
 }
 root.querySelectorAll("[data-cook-boost]").forEach(n=>n.addEventListener("change",()=>{active[n.dataset.cookBoost]=n.checked;localStorage.setItem("sfl_cooking_boosts",JSON.stringify(active));draw();}));
 root.querySelectorAll("[data-cook-rank]").forEach(n=>n.addEventListener("change",()=>{active[n.dataset.cookRank]=Number(n.value);localStorage.setItem("sfl_cooking_boosts",JSON.stringify(active));draw();}));
 root.querySelectorAll("[data-cook-station]").forEach(n=>n.addEventListener("click",()=>{station=n.dataset.cookStation;root.querySelectorAll("[data-cook-station]").forEach(b=>b.classList.toggle("active",b===n));selected=null;draw();}));
 root.querySelectorAll("[data-cook-station]").forEach(n=>n.classList.toggle("active",n.dataset.cookStation===station));
 root.querySelector("#cook-recipes")?.addEventListener("click",e=>{const b=e.target.closest("[data-cook-recipe]");if(!b)return;selected=b.dataset.cookRecipe;draw();updateLevel();});
 search?.addEventListener("input",draw);sort?.addEventListener("change",draw);
 ["cook-current-xp","cook-target-xp","cook-hours"].forEach(id=>root.querySelector("#"+id)?.addEventListener("input",updateLevel));
 draw();updateLevel();
}
root.AlarmSFLCooking={render,bind,boosts:BOOSTS,setBoosts,effects:multiplier,costFor};
})(typeof window!=="undefined"?window:globalThis);
