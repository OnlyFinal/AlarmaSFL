/* AlarmaSFL production effect engine: only explicit, scoped skill effects are applied. */
(function(root){
"use strict";
const GROUP={B:"basic",M:"medium",A:"advanced"};
function rank(farm,manual,name){const raw=farm?.bumpkin?.skills?.[name];const v=Number(raw?.level??raw?.rank??raw);if(Number.isFinite(v)&&v>0)return Math.floor(v);const m=Number(manual?.[name]);return Number.isFinite(m)&&m>0?Math.floor(m):0;}
function value(skill,r){if(!r)return null;const i=r-1;if(Array.isArray(skill.rankEffects))return skill.rankEffects[i]??null;const out={};for(const [k,a] of Object.entries(skill.rankFields||{}))if(Array.isArray(a))out[k]=a[i]??null;return Object.keys(out).length?out:null;}
const values=v=>Array.isArray(v)?v:v&&typeof v==="object"?Object.values(v):[];
function equipped(farm,name){
 const current=Object.values(farm?.bumpkin?.equipped||{});
 const hands=values(farm?.farmHands?.bumpkins).flatMap(x=>Object.values(x?.equipped||{}));
 return current.includes(name)||hands.includes(name);
}
function placementReady(x,now){
 return !!x&&!!x.coordinates&&x.used!==true&&(Number(x.readyAt)||0)<=now;
}
function collectible(farm,name,now,farmOnly=false){
 const places=farmOnly?[farm?.collectibles]:[
  farm?.collectibles,farm?.home?.collectibles,farm?.interior?.ground?.collectibles,
  farm?.interior?.level_one?.collectibles,farm?.petHouse?.pets
 ];
 for(const location of places){
  const list=values(location?.[name]);
  const found=list.find(x=>placementReady(x,now));
  if(found)return found;
 }
 return null;
}
function farmCropPlots(farm){
 return values(farm?.crops).filter(plot=>{
  const x=Number(plot?.x??plot?.coordinates?.x),y=Number(plot?.y??plot?.coordinates?.y);
  return Number.isFinite(x)&&Number.isFinite(y);
 }).map((plot,index)=>({
  id:String(plot?.id??index),
  x:Number(plot.x??plot.coordinates.x),y:Number(plot.y??plot.coordinates.y),
  crop:plot.crop||null,fertiliser:plot.fertiliser||plot.fertilizer||null,
  beeSwarm:plot.beeSwarm||null
 }));
}
const HOUR_MS=60*60*1000,DAY_MS=24*HOUR_MS;
const BOOST_LIFETIMES={
 "Sparrow Shrine":7*DAY_MS,
 "Harvest Hourglass":9*HOUR_MS,
 "Super Totem":7*DAY_MS,
 "Time Warp Totem":4*HOUR_MS,
 "Legendary Shrine":DAY_MS
};
function collectibleLocations(farm){
 return [farm?.collectibles,farm?.home?.collectibles,farm?.interior?.ground?.collectibles,farm?.interior?.level_one?.collectibles];
}
function profileWindows(farm,name,speed,cooldownMs=null){
 const windows=[];
 for(const location of collectibleLocations(farm)){
  for(const placed of values(location?.[name])){
   const from=Number(placed?.createdAt);
   if(!Number.isFinite(from)||from<=0)continue;
   const lifetime=cooldownMs??BOOST_LIFETIMES[name];
   if(!Number.isFinite(lifetime)||lifetime<=0)continue;
   let to=from+lifetime+(Number(placed.extendedMs)||0);
   const removed=Number(placed.removedAt);
   if(Number.isFinite(removed)&&removed>0)to=Math.min(to,removed);
   if(to>from)windows.push({from,to,speed,name});
  }
 }
 for(const window of values(farm?.boostHistory?.[name])){
  const from=Number(window?.from),to=Number(window?.to);
  if(Number.isFinite(from)&&Number.isFinite(to)&&to>from)windows.push({from,to,speed,name});
 }
 return windows;
}
function mergeSameSpeedWindows(windows){
 const sorted=windows.filter(w=>Number.isFinite(w.from)&&Number.isFinite(w.to)&&w.to>w.from)
  .sort((a,b)=>a.from-b.from);
 const merged=[];
 for(const window of sorted){
  const previous=merged[merged.length-1];
  if(previous&&window.from<=previous.to){previous.to=Math.max(previous.to,window.to);}
  else merged.push({...window});
 }
 return merged;
}
function powerHourWindows(farm){
 const windows=profileWindows(farm,"Power hour",2);
 const active=farm?.buffs?.["Power hour"];
 const from=Number(active?.startedAt),duration=Number(active?.durationMS);
 if(Number.isFinite(from)&&from>0&&Number.isFinite(duration)&&duration>0){
  if(!windows.some(w=>w.from===from))windows.push({from,to:from+duration,speed:2,name:"Power hour"});
 }
 return mergeSameSpeedWindows(windows);
}
function sunshowerWindows(farm){
 const windows=[];
 for(const window of values(farm?.boostHistory?.Sunshower)){
  const from=Number(window?.from),to=Number(window?.to);
  if(Number.isFinite(from)&&Number.isFinite(to)&&to>from)windows.push({from,to,speed:2,name:"Sunshower"});
 }
 const live=Number(farm?.calendar?.sunshower?.startedAt);
 if(Number.isFinite(live)&&live>0&&!windows.some(w=>w.from===live)){
  const day=new Date(live),to=Date.UTC(day.getUTCFullYear(),day.getUTCMonth(),day.getUTCDate()+1);
  if(to>live)windows.push({from:live,to,speed:2,name:"Sunshower"});
 }
 return windows;
}
function guardianWindowsForSunshower(farm,sunWindows){
 const season=String(farm?.season?.season||"").toLowerCase();
 const guardian={spring:"Spring Guardian",summer:"Summer Guardian",autumn:"Autumn Guardian",winter:"Winter Guardian"}[season];
 if(!guardian)return [];
 const periods=[];
 for(const location of collectibleLocations(farm)){
  for(const placed of values(location?.[guardian])){
   if(!placed?.coordinates)continue;
   const from=Number(placed.placedAt)||0,removed=Number(placed.removedAt);
   periods.push({from,to:Number.isFinite(removed)&&removed>0?removed:Number.MAX_SAFE_INTEGER});
  }
 }
 for(const window of values(farm?.boostHistory?.[guardian])){
  const from=Number(window?.from),to=Number(window?.to);
  if(Number.isFinite(from)&&Number.isFinite(to)&&to>from)periods.push({from,to});
 }
 return sunWindows.flatMap(sun=>periods.map(period=>({
  from:Math.max(sun.from,period.from),to:Math.min(sun.to,period.to),speed:2,name:guardian+" · Sunshower"
 })).filter(w=>w.to>w.from));
}
function cropPlotWindows(farm,plot,now){
 const windows=[
  ...profileWindows(farm,"Sparrow Shrine",1.35),
  ...profileWindows(farm,"Harvest Hourglass",1.35),
  ...profileWindows(farm,"Super Totem",2),
  ...profileWindows(farm,"Time Warp Totem",2),
  ...powerHourWindows(farm),
  ...sunshowerWindows(farm)
 ];
 const sun=sunshowerWindows(farm);
 windows.push(...guardianWindowsForSunshower(farm,sun));
 const fertiliser=typeof plot?.fertiliser==="string"?{name:plot.fertiliser}:plot?.fertiliser;
 if(["Rapid Root","Sproutroot Surprise"].includes(fertiliser?.name)){
  const from=Number(fertiliser.fertilisedAt);
  if(Number.isFinite(from)&&from>0)windows.push({from,to:Number.MAX_SAFE_INTEGER,speed:2,name:fertiliser.name});
 }
 const totems=mergeSameSpeedWindows(windows.filter(w=>w.name==="Super Totem"||w.name==="Time Warp Totem"));
 return [
  ...windows.filter(w=>w.name!=="Super Totem"&&w.name!=="Time Warp Totem"),
  ...totems
 ];
}
function windowedReadyAt(startedAt,baseDurationMs,windows){
 let cursor=Number(startedAt),remaining=Number(baseDurationMs);
 if(!Number.isFinite(cursor)||!Number.isFinite(remaining)||remaining<0)return null;
 if(remaining===0)return cursor;
 let guard=0;
 while(remaining>0.01&&guard++<10000){
  let speed=1,next=Number.POSITIVE_INFINITY;
  for(const window of windows){
   if(window.from<=cursor&&cursor<window.to)speed*=window.speed;
   if(window.from>cursor&&window.from<next)next=window.from;
   if(window.to>cursor&&window.to<next)next=window.to;
  }
  if(!Number.isFinite(speed)||speed<=0)return null;
  if(!Number.isFinite(next))return cursor+remaining/speed;
  const wall=next-cursor;
  if(wall<=0){cursor=next+0.001;continue;}
  const work=wall*speed;
  if(work>=remaining)return cursor+remaining/speed;
  remaining-=work;cursor=next;
 }
 return guard>=10000?null:cursor;
}
function aoeDelta(plot,origin){return {dx:plot.x-Number(origin?.coordinates?.x),dy:plot.y-Number(origin?.coordinates?.y)};}
function aoeCooldownValue(farm,name,dx,dy){
 const n=Number(farm?.aoe?.[name]?.[dx]?.[dy]);
 return Number.isFinite(n)?n:0;
}
function canUseAoeYield(farm,name,origin,plot,cycleStartedAt){
 const delta=name==="Gnome"?{dx:0,dy:1}:aoeDelta(plot,origin);
 return aoeCooldownValue(farm,name,delta.dx,delta.dy)<=cycleStartedAt;
}
function canUseScarecrowTime(farm,plot,origin,startedAt){
 const delta=aoeDelta(plot,origin);
 return aoeCooldownValue(farm,"Basic Scarecrow",delta.dx,delta.dy)<=startedAt;
}
const AOE_RANKS=[
 {xLeft:3,xRight:3,depth:7},
 {xLeft:4,xRight:3,depth:8},
 {xLeft:4,xRight:4,depth:9}
];
function aoeRankExtent(rankValue){return rankValue>0?AOE_RANKS[Math.min(3,rankValue)-1]:{xLeft:1,xRight:1,depth:3};}
function cropInAoe(kind,origin,plot,rankValue=0){
 if(!origin||!origin.coordinates||!plot)return false;
 const x=Number(origin.coordinates.x),y=Number(origin.coordinates.y),px=plot.x,py=plot.y;
 if(![x,y,px,py].every(Number.isFinite))return false;
 if(["Basic Scarecrow","Scary Mike","Laurie the Chuckle Crow"].includes(kind)){
  const extent=aoeRankExtent(rankValue);
  return px>=x-extent.xLeft&&px<=x+extent.xRight&&py<=y-1&&py>=y-extent.depth;
 }
 if(kind==="Sir Goldensnout")return px>=x-1&&px<=x+2&&py>=y-2&&py<=y+1;
 if(kind==="Queen Cornelia")return px>=x-1&&px<=x+1&&py>=y-2&&py<=y+1;
 if(kind==="Gnome")return px===x&&py===y-1;
 return false;
}
function temporaryCollectibleActive(farm,name,now,cooldownMs){
 const places=[farm?.collectibles,farm?.home?.collectibles,farm?.interior?.ground?.collectibles,
  farm?.interior?.level_one?.collectibles,farm?.petHouse?.pets];
 const all=places.flatMap(location=>values(location?.[name]));
 const active=all.find(item=>placementReady(item,now)&&Number.isFinite(Number(item.createdAt))&&
  Number(item.createdAt)>0&&Number(item.createdAt)+cooldownMs+(Number(item.extendedMs)||0)>now);
 if(active)return {active:true,known:true};
 const placed=all.find(item=>placementReady(item,now));
 return {active:false,known:!placed||Number.isFinite(Number(placed.createdAt))&&Number(placed.createdAt)>0};
}
function budEntries(farm){
 const source=farm?.buds;
 if(Array.isArray(source))return source.map((bud,index)=>[String(bud?.id??index),bud]);
 if(source&&typeof source==="object")return Object.entries(source);
 return [];
}
function budAuraMultiplier(bud){
 return ({Basic:1.05,Green:1.2,Rare:2,Mythical:5})[bud?.aura]||1;
}
function bestCropBudYield(farm,crop,group){
 const candidates=budEntries(farm).filter(([,bud])=>!!bud?.coordinates);
 let best={id:null,value:0};
 for(const [id,bud] of candidates){
  let type=0,stem=0;
  if(group==="basic"&&bud.type==="Plaza")type=0.3;
  if(group==="medium"&&bud.type==="Castle")type=0.3;
  if(group==="advanced"&&bud.type==="Snow")type=0.3;
  if(bud.stem==="3 Leaf Clover")stem=0.5;
  else if(group==="basic"&&bud.stem==="Basic Leaf")stem=0.2;
  else if(crop==="Carrot"&&bud.stem==="Carrot Head")stem=0.3;
  else if(crop==="Sunflower"&&bud.stem==="Sunflower Hat")stem=0.5;
  const boost=Number((budAuraMultiplier(bud)*(type+stem)).toFixed(4));
  if(boost>best.value)best={id,value:boost};
 }
 return best;
}
function bestNodeBudYield(farm,resource){
 let best={id:null,value:0};
 for(const [id,bud] of budEntries(farm)){
  if(!bud?.coordinates)continue;
  let type=0,stem=0;
  if(resource==="Wood"){
   if(bud.type==="Woodlands")type=0.2;
   if(bud.stem==="Acorn Hat")stem=0.1;
   if(bud.stem==="Tree Hat")stem=0.2;
  }else if(["Stone","Iron","Gold"].includes(resource)){
   if(bud.type==="Cave")type=0.2;
   if(bud.stem==="Diamond Gem")stem=0.2;
   if(resource==="Stone"&&bud.stem==="Ruby Gem")stem=0.2;
   if(resource==="Iron"&&bud.stem==="Miner Hat")stem=0.2;
   if(resource==="Gold"&&bud.stem==="Gold Gem")stem=0.2;
  }
  const boost=Number((budAuraMultiplier(bud)*(type+stem)).toFixed(4));
  if(boost>best.value)best={id,value:boost};
 }
 return best;
}
function bestFruitBudYield(farm,name,kind){
 let best={id:null,value:0};
 for(const [id,bud] of budEntries(farm)){
  if(!bud?.coordinates)continue;
  let amount=0;
  if(kind==="fruit"||(kind==="greenhouse"&&name==="Grape")){
   if(bud.type==="Beach")amount+=0.2;
   if(bud.stem==="Banana"||bud.stem==="Apple Head")amount+=0.2;
  }else if(kind==="greenhouse"&&["Rice","Olive"].includes(name)){
   if(bud.stem==="3 Leaf Clover")amount+=0.5;
  }
  const boost=Number((budAuraMultiplier(bud)*amount).toFixed(4));
  if(boost>best.value)best={id,value:boost};
 }
 return best;
}
function bestCropBudSpeed(farm){
 let best={id:null,value:1};
 for(const [id,bud] of budEntries(farm)){
  if(!bud?.coordinates||bud.type!=="Saphiro")continue;
  const speed=Number((1-budAuraMultiplier(bud)*0.1).toFixed(4));
  if(speed<best.value)best={id,value:speed};
 }
 return best;
}
function factionQuiver(farm){
 const faction=String(farm?.faction?.name||"").toLowerCase();
 const names={bumpkins:"Bumpkin Quiver",goblins:"Goblin Quiver",sunflorians:"Sunflorian Quiver",nightshades:"Nightshade Quiver"};
 const wearable=names[faction];
 return wearable&&equipped(farm,wearable)?wearable:null;
}
function fruitfulBlendAmount(farm){
 const level=rank(farm,{}, "Fruitful Bounty");
 const multiplier=level>0?[2,3,4][Math.min(level,3)-1]:1;
 return 0.1*multiplier;
}
function fruitPatchWindows(farm,patch){
 const windows=[
  ...profileWindows(farm,"Super Totem",2),
  ...profileWindows(farm,"Time Warp Totem",2),
  ...profileWindows(farm,"Orchard Hourglass",1.35,8*HOUR_MS),
  ...profileWindows(farm,"Toucan Shrine",1.35,7*DAY_MS)
 ];
 const totems=mergeSameSpeedWindows(windows.filter(w=>w.name==="Super Totem"||w.name==="Time Warp Totem"));
 const fertiliser=typeof patch?.fertiliser==="string"?{name:patch.fertiliser}:patch?.fertiliser;
 if(fertiliser?.name==="Turbofruit Mix"){
  const from=Number(fertiliser.fertilisedAt);
  if(Number.isFinite(from)&&from>0)windows.push({from,to:Number.MAX_SAFE_INTEGER,speed:1.25,name:"Turbofruit Mix"});
 }
 return [...windows.filter(w=>w.name!=="Super Totem"&&w.name!=="Time Warp Totem"),...totems];
}
function greenhousePotWindows(farm,plant,pot){
 const windows=[
  ...profileWindows(farm,"Super Totem",2),
  ...profileWindows(farm,"Time Warp Totem",2),
  ...profileWindows(farm,"Tortoise Shrine",1.5,7*DAY_MS),
  ...profileWindows(farm,plant==="Grape"?"Orchard Hourglass":"Harvest Hourglass",1.35,plant==="Grape"?8*HOUR_MS:9*HOUR_MS)
 ];
 const totems=mergeSameSpeedWindows(windows.filter(w=>w.name==="Super Totem"||w.name==="Time Warp Totem"));
 const fertiliser=typeof pot?.fertiliser==="string"?{name:pot.fertiliser}:pot?.fertiliser;
 if(fertiliser?.name==="Greenhouse Glow"){
  const from=Number(fertiliser.fertilisedAt);
  if(Number.isFinite(from)&&from>0)windows.push({from,to:Number.MAX_SAFE_INTEGER,speed:1.25,name:"Greenhouse Glow"});
 }
 return [...windows.filter(w=>w.name!=="Super Totem"&&w.name!=="Time Warp Totem"),...totems];
}
function harvestWindowBonus(farm,at,includePowerHour=false){
 const legendary=profileWindows(farm,"Legendary Shrine",1,DAY_MS);
 const power=includePowerHour?powerHourWindows(farm):[];
 return (legendary.some(w=>w.from<=at&&at<w.to)?1:0)+(power.some(w=>w.from<=at&&at<w.to)?0.2:0);
}
function farmFruitPatches(farm,name){
 return values(farm?.fruitPatches).filter(patch=>{
  const fruit=patch?.fruit||patch?.plant;
  return !fruit?.name||String(fruit.name)===name;
 });
}
function farmGreenhousePots(farm,name){
 return values(farm?.greenhouse?.pots).filter(pot=>{
  const plant=pot?.plant||pot?.crop;
  return !plant?.name||String(plant.name)===name;
 });
}
function inventoryAmount(farm,name){
 const raw=farm?.inventory?.[name];
 const n=Number(raw?.amount??raw?.quantity??raw);
 return Number.isFinite(n)?n:0;
}
function calculate(kind,item,catalog,farm,manual){
 const group=kind==="crop"?GROUP[item.group]:null,name=String(item.name||"");
 const active=(catalog?.skills||[]).map(skill=>({skill,rank:rank(farm,manual,skill.name)})).filter(x=>x.rank>0);
 const out={growthMultiplier:1,yieldBonus:0,expectedBonus:0,seedMultiplier:1,seedExtraPerCycle:0,expectedCoinsPerAction:0,toolCoinMultiplier:1,toolStockBonus:0,conditionalYieldBonus:null,recipeOverride:null,oilConsumptionMultiplier:1,machinePlots:10,machineQueueCapacity:5,oilCapacityHours:48,oilDrillWoolPerCraft:null,unlockedMachineSeeds:["Sunflower Seed","Potato Seed","Pumpkin Seed"],cropYieldMultiplier:1,cropYieldAdditive:0,harvestsPerPlotPerDay:null,totalUnitsPerDay:null,totalSeedRequired:null,growthLabel:null,aoePlots:{},applied:[],pending:[]};
 const find=n=>active.find(x=>x.skill.name===n);
 const scalar=(n,reason)=>{const x=find(n);if(!x)return null;const v=value(x.skill,x.rank);if(typeof v!=="number"||!Number.isFinite(v))return null;out.applied.push({name:n,rank:x.rank,value:v,reason});return v;};
 const growth=(n,reason)=>{const v=scalar(n,reason);if(v!==null)out.growthMultiplier*=v;};
 const yieldAdd=(n,reason)=>{const v=scalar(n,reason);if(v!==null)out.yieldBonus+=v;};
 if(kind==="crop"){
  growth("Green Thumb","Crecimiento de cultivos de parcela.");
  if(group==="advanced")growth("Strong Roots","Crecimiento de cultivos avanzados.");
  if(group==="basic")yieldAdd("Young Farmer","Rendimiento de cultivos básicos.");
  if(group==="medium")yieldAdd("Experienced Farmer","Rendimiento de cultivos medios.");
  if(group==="advanced")yieldAdd("Old Farmer","Rendimiento de cultivos avanzados.");
  for(const n of ["Acre Farm","Hectare Farm"]){const x=find(n);if(!x)continue;const v=value(x.skill,x.rank)||{};const field=n==="Acre Farm"?(group==="advanced"?"buff":"debuff"):(group==="advanced"?"debuff":"buff");const amount=Number(v[field]);if(Number.isFinite(amount)&&amount>0){out.yieldBonus+=field==="buff"?amount:-amount;out.applied.push({name:n,rank:x.rank,value:(field==="buff"?"+":"−")+amount,reason:"Bonificación/penalización por grupo."});}}
  const now=Date.now(),farmPlots=farmCropPlots(farm),simulatedPlots=Math.max(1,Math.floor(Number(item.plots)||farmPlots.length||1));
  const add=(amount,label,reason)=>{if(!Number.isFinite(amount)||amount===0)return;out.cropYieldAdditive+=amount;out.applied.push({name:label,value:(amount>0?"+":"")+amount,reason});};
  const multiply=(factor,label,reason)=>{if(!Number.isFinite(factor)||factor<=0)return;out.cropYieldMultiplier*=factor;out.applied.push({name:label,value:"×"+factor,reason});};
  const built=n=>!!collectible(farm,n,now,false);
  const worn=n=>equipped(farm,n);
  const crop=name;
  if(inventoryAmount(farm,"Seed Specialist")>=1){out.growthMultiplier*=0.9;out.applied.push({name:"Seed Specialist",value:"×0.9",reason:"Reduce el crecimiento de cultivos por tener Seed Specialist en inventario."});}
  if(built("Scarecrow")||built("Kuebiko")||built("Nancy")){
   const selected=built("Kuebiko")?"Kuebiko":built("Scarecrow")?"Scarecrow":"Nancy";
   out.growthMultiplier*=0.85;
   out.applied.push({name:selected,value:"×0.85",reason:"Bonificación global de velocidad de cultivo; solo se aplica una vez."});
  }
  if(built("Lunar Calendar")){out.growthMultiplier*=0.9;out.applied.push({name:"Lunar Calendar",value:"×0.9",reason:"Reduce el crecimiento de cultivos y productos de invernadero."});}
  const seasonalCrops={
   spring:["Sunflower","Rhubarb","Carrot","Cabbage","Soybean","Corn","Wheat","Kale","Barley"],
   summer:["Sunflower","Potato","Zucchini","Pepper","Beetroot","Cauliflower","Eggplant","Radish","Wheat"],
   autumn:["Potato","Pumpkin","Carrot","Yam","Broccoli","Soybean","Wheat","Barley","Artichoke"],
   winter:["Potato","Cabbage","Beetroot","Cauliflower","Parsnip","Onion","Turnip","Wheat","Kale"]
  };
  const season=String(farm?.season?.season||"").toLowerCase();
  if(season==="summer"&&seasonalCrops.summer.includes(crop)&&worn("Solflare Aegis")){out.growthMultiplier*=0.5;out.applied.push({name:"Solflare Aegis",value:"×0.5",reason:"Reduce el crecimiento de cultivos de verano."});}
  if(season==="autumn"&&seasonalCrops.autumn.includes(crop)&&worn("Autumn's Embrace")){out.growthMultiplier*=0.5;out.applied.push({name:"Autumn's Embrace",value:"×0.5",reason:"Reduce el crecimiento de cultivos de otoño."});}
  if(season==="spring"&&seasonalCrops.spring.includes(crop)&&worn("Blossom Ward"))add(1,"Blossom Ward","Bonus de cosecha de cultivos de primavera.");
  if(season==="winter"&&seasonalCrops.winter.includes(crop)&&worn("Frozen Heart"))add(1,"Frozen Heart","Bonus de cosecha de cultivos de invierno.");
  const cropQuiver=factionQuiver(farm);if(cropQuiver)add(0.25,cropQuiver,"Bonus de cosecha del quiver de tu facción.");
  if(crop==="Parsnip"&&built("Mysterious Parsnip")){out.growthMultiplier*=0.5;out.applied.push({name:"Mysterious Parsnip",value:"×0.5",reason:"Reduce el tiempo de crecimiento de chirivía."});}
  if(crop==="Carrot"&&worn("Carrot Amulet")){out.growthMultiplier*=0.8;out.applied.push({name:"Carrot Amulet",value:"×0.8",reason:"Reduce el tiempo de crecimiento de zanahoria."});}
  if(crop==="Cabbage"&&built("Cabbage Girl")){out.growthMultiplier*=0.5;out.applied.push({name:"Cabbage Girl",value:"×0.5",reason:"Reduce el tiempo de crecimiento de repollo."});}
  if(crop==="Eggplant"&&built("Obie")){out.growthMultiplier*=0.75;out.applied.push({name:"Obie",value:"×0.75",reason:"Reduce el tiempo de crecimiento de berenjena."});}
  if(crop==="Corn"&&built("Kernaldo")){out.growthMultiplier*=0.75;out.applied.push({name:"Kernaldo",value:"×0.75",reason:"Reduce el tiempo de crecimiento de maíz."});}
  if(crop==="Pepper"&&worn("Red Pepper Onesie")){out.growthMultiplier*=0.75;out.applied.push({name:"Red Pepper Onesie",value:"×0.75",reason:"Reduce el tiempo de crecimiento de pimiento."});}
  if(crop==="Broccoli"&&worn("Broccoli Hat")){out.growthMultiplier*=0.5;out.applied.push({name:"Broccoli Hat",value:"×0.5",reason:"Reduce el tiempo de crecimiento de brócoli."});}
  if(crop==="Zucchini"&&built("Giant Zucchini")){out.growthMultiplier*=0.5;out.applied.push({name:"Giant Zucchini",value:"×0.5",reason:"Reduce el tiempo de crecimiento de calabacín."});}
  if(crop==="Turnip"&&built("Giant Turnip")){out.growthMultiplier*=0.5;out.applied.push({name:"Giant Turnip",value:"×0.5",reason:"Reduce el tiempo de crecimiento de nabo."});}
  if(worn("Duende Hat")){out.growthMultiplier*=0.9;out.applied.push({name:"Duende Hat",value:"×0.9",reason:"Reduce el tiempo de crecimiento de cultivos."});}
  if(worn("Green Amulet"))multiply(1.9,"Green Amulet","Valor esperado: 10% de probabilidad de multiplicar por 10 la cosecha.");
  if(crop==="Cauliflower"&&built("Golden Cauliflower"))multiply(2,"Golden Cauliflower","Multiplicador de cosecha de coliflor.");
  if(crop==="Carrot"&&built("Easter Bunny"))multiply(1.2,"Easter Bunny","Multiplicador de cosecha de zanahoria.");
  if(crop==="Pumpkin"&&built("Victoria Sisters"))multiply(1.2,"Victoria Sisters","Multiplicador de cosecha de calabaza.");
  if(crop==="Parsnip"&&worn("Parsnip"))multiply(1.2,"Parsnip wearable","Multiplicador de cosecha de chirivía.");
  if(crop==="Beetroot"&&worn("Beetroot Amulet"))multiply(1.2,"Beetroot Amulet","Multiplicador de cosecha de remolacha.");
  if(crop==="Sunflower"&&worn("Sunflower Amulet"))multiply(1.1,"Sunflower Amulet","Multiplicador de cosecha de girasol.");
  if(built("Scarecrow")||built("Kuebiko"))multiply(1.2,built("Kuebiko")?"Kuebiko":"Scarecrow","Multiplicador general de cosechas; no se acumulan entre sí.");
  if(inventoryAmount(farm,"Coder")>=1)multiply(1.2,"Coder","Multiplicador general por Coder en inventario.");
  const expectedDrop=(expected,name,reason)=>{if(!Number.isFinite(expected)||expected<=0)return;out.cropYieldAdditive+=expected;out.applied.push({name,value:"+"+expected.toFixed(3)+" esperado",reason});};
  if(crop==="Potato"&&built("Peeled Potato"))expectedDrop(0.2,"Peeled Potato","Valor esperado: 20% de probabilidad de +1 potato.");
  if(crop==="Potato"&&built("Potent Potato"))expectedDrop(10*(10/3)/100,"Potent Potato","Valor esperado: 10/3% de probabilidad de +10 potatoes.");
  if(crop==="Sunflower"&&built("Stellar Sunflower"))expectedDrop(10*(10/3)/100,"Stellar Sunflower","Valor esperado: 10/3% de probabilidad de +10 sunflowers.");
  if(crop==="Radish"&&built("Radical Radish"))expectedDrop(10*(10/3)/100,"Radical Radish","Valor esperado: 10/3% de probabilidad de +10 radishes.");
  if(crop==="Cabbage"){
   if(built("Cabbage Boy")){add(0.25,"Cabbage Boy","Cosecha adicional de repollo.");if(built("Cabbage Girl"))add(0.25,"Cabbage Girl","Bono adicional cuando Cabbage Boy también está construido.");}
   else if(built("Karkinos"))add(0.1,"Karkinos","Cosecha adicional de repollo.");
  }
  if(crop==="Carrot"&&built("Pablo The Bunny"))add(0.1,"Pablo The Bunny","Cosecha adicional de zanahoria.");
  if(crop==="Kale"&&built("Foliant"))add(0.2,"Foliant","Cosecha adicional de kale.");
  if(crop==="Eggplant"){if(built("Purple Trail"))add(0.2,"Purple Trail","Cosecha adicional de berenjena.");if(built("Maximus"))add(1,"Maximus","Cosecha adicional de berenjena.");if(worn("Eggplant Onesie"))add(0.1,"Eggplant Onesie","Cosecha adicional de berenjena.");}
  if(crop==="Artichoke"&&built("Giant Artichoke"))add(2,"Giant Artichoke","Cosecha adicional de alcachofa.");
  if(crop==="Yam"&&built("Giant Yam"))add(0.5,"Giant Yam","Cosecha adicional de ñame.");
  if(crop==="Soybean"&&worn("Tofu Mask"))add(0.1,"Tofu Mask","Cosecha adicional de soja.");
  if(crop==="Corn"){if(worn("Corn Onesie"))add(0.1,"Corn Onesie","Cosecha adicional de maíz.");if(worn("Corn Silk Hair"))add(2,"Corn Silk Hair","Cosecha adicional de maíz.");}
  if(crop==="Wheat"&&worn("Sickle"))add(2,"Sickle","Cosecha adicional de trigo.");
  if(crop==="Barley"&&built("Sheaf of Plenty"))add(2,"Sheaf of Plenty","Cosecha adicional de cebada.");
  if(crop==="Kale"&&built("Giant Kale"))add(2,"Giant Kale","Cosecha adicional de kale.");
  if(crop==="Onion"&&built("Giant Onion"))add(3,"Giant Onion","Cosecha adicional de cebolla.");
  if(crop==="Corn"&&built("Poppy"))add(0.1,"Poppy","Cosecha adicional de maíz.");
  if(crop==="Pumpkin"&&built("Freya Fox"))add(0.5,"Freya Fox","Cosecha adicional de calabaza.");
  if(crop==="Carrot"&&built("Lab Grown Carrot"))add(0.2,"Lab Grown Carrot","Cosecha adicional de zanahoria.");
  if(crop==="Pumpkin"&&built("Lab Grown Pumpkin"))add(0.3,"Lab Grown Pumpkin","Cosecha adicional de calabaza.");
  if(crop==="Radish"&&built("Lab Grown Radish"))add(0.4,"Lab Grown Radish","Cosecha adicional de rábano.");
  if(crop==="Soybean"&&built("Soybliss"))add(1,"Soybliss","Cosecha adicional de soja.");
  if(Number(item.growthSeconds)>=86400&&built("Hoot"))add(0.5,"Hoot","Bonus de cosecha para cultivos overnight.");
  if(worn("Infernal Pitchfork"))add(3,"Infernal Pitchfork","Cosecha adicional general.");
  const legendary=temporaryCollectibleActive(farm,"Legendary Shrine",now,24*60*60*1000);
  if(!legendary.known)out.pending.push("Legendary Shrine detectado, pero falta createdAt para verificar el periodo de 24 h; no se suma hasta poder fechar la ventana.");
  if(find("Instant Growth"))out.pending.push("Instant Growth: poder con cooldown; no se asume disponible en cada cosecha.");
  const budYield=bestCropBudYield(farm,crop,group);
  if(budYield.value>0)add(budYield.value,"Bud #"+budYield.id,"Se aplica únicamente el Bud colocado con el mayor bonus compatible; aura, tipo y tallo oficiales.");
  const budSpeed=bestCropBudSpeed(farm);
  if(budSpeed.value<1){out.growthMultiplier*=budSpeed.value;out.applied.push({name:"Bud #"+budSpeed.id+" · Saphiro",value:"×"+budSpeed.value,reason:"Mejor bonus de velocidad Saphiro entre los Buds colocados."});}
  if(budEntries(farm).length&&!budEntries(farm).some(([,bud])=>!!bud?.coordinates))out.pending.push("Hay Buds en inventario, pero ninguno aparece colocado con coordenadas; no se aplica bonus.");
  if(farmPlots.some(plot=>["Rapid Root","Sproutroot Surprise"].includes(typeof plot.fertiliser==="string"?plot.fertiliser:(plot.fertiliser?.name||plot.fertiliser?.type))))out.pending.push("Rapid Root / Sproutroot Surprise: se aplica el rendimiento de Sproutroot Surprise, pero falta reconstruir las ventanas de velocidad temporales de cada parcela.");
  const onFarm=n=>collectible(farm,n,now,true);
  const scarecrow=onFarm("Basic Scarecrow"),scaryMike=onFarm("Scary Mike"),laurie=onFarm("Laurie the Chuckle Crow");
  const cornelius=onFarm("Queen Cornelia"),goldensnout=onFarm("Sir Goldensnout"),gnome=onFarm("Gnome");
  const chonkyRank=rank(farm,manual,"Chonky Scarecrow"),horrorRank=rank(farm,manual,"Horror Mike"),laurieRank=rank(farm,manual,"Laurie's Gains");
  const cobalt=onFarm("Cobalt"),clementine=onFarm("Clementine");
  const gnomePattern=!!gnome&&!!cobalt&&!!clementine&&cobalt.coordinates.y===gnome.coordinates.y&&cobalt.coordinates.x+1===gnome.coordinates.x&&clementine.coordinates.y===gnome.coordinates.y&&clementine.coordinates.x-1===gnome.coordinates.x;
  const inside=(key,origin,plot,skillRank=0)=>cropInAoe(key,origin,plot,skillRank);
  const baseYield=Number(item.baseYieldPerHarvest??1)*out.cropYieldMultiplier+out.yieldBonus+out.expectedBonus+out.cropYieldAdditive;
  const positionsAvailable=farmPlots.length>0;
  if(positionsAvailable){
   const scale=simulatedPlots/farmPlots.length,horizon=now+DAY_MS;
   const legendaryWindows=profileWindows(farm,"Legendary Shrine",1,DAY_MS);
   const powerYieldWindows=powerHourWindows(farm);
   let totalCycles=0,totalUnits=0,totalNominalGrowth=0;
   let affectedBasicGrowth=0,affectedBasicYield=0,affectedScary=0,affectedLaurie=0,affectedGolden=0,affectedQueen=0,affectedGnome=0,windowedPlots=0,legendaryYieldHarvests=0,powerHourYieldHarvests=0;
   const inBasic=plot=>group==="basic"&&!!scarecrow&&inside("Basic Scarecrow",scarecrow,plot,chonkyRank);
   const firstHarvestExtraFor=(plot,canApplyFertiliser)=>{
    if(!canApplyFertiliser)return 0;
    const fertiliser=typeof plot.fertiliser==="string"?plot.fertiliser:(plot.fertiliser?.name||plot.fertiliser?.type||null);
    let extra=0;
    if(fertiliser==="Sprout Mix"||fertiliser==="Sproutroot Surprise"){
     extra+=0.2;
     if(built("Knowledge Crab"))extra+=0.2;
    }
    const swarmCount=Math.max(0,Number(plot.beeSwarm?.count)||0);
    if(swarmCount>0){
     const pollen=find("Pollen Power Up"),pollenValue=pollen?Number(value(pollen.skill,pollen.rank)):0;
     extra+=swarmCount*(0.2+(Number.isFinite(pollenValue)?pollenValue:0));
    }
    return extra;
   };
   const timedYieldAt=at=>{
    let extra=0;
    if(legendaryWindows.some(w=>w.from<=at&&at<w.to)){extra+=1;legendaryYieldHarvests++;}
    if(powerYieldWindows.some(w=>w.from<=at&&at<w.to)){extra+=0.2;powerHourYieldHarvests++;}
    return extra;
   };
   for(const plot of farmPlots){
    const currentCropMatches=!!plot.crop&&String(plot.crop.name||"")===crop;
    const currentCrop=currentCropMatches?plot.crop:null;
    const scarecrowArea=inBasic(plot);
    const basicTimeAvailable=!!scarecrowArea&&!(Number(currentCrop?.baseDurationMs)>0)
     &&canUseScarecrowTime(farm,plot,scarecrow,currentCrop?Number(currentCrop.plantedAt)||now:now);
    let initialDuration=currentCrop&&Number(currentCrop.baseDurationMs)>0
     ?Number(currentCrop.baseDurationMs):Number(item.growthSeconds)*1000*out.growthMultiplier;
    if(basicTimeAvailable){
     initialDuration*=chonkyRank>0?0.7:0.8;
    }
    let plotHasBasicAoe=basicTimeAvailable;
    const firstStart=currentCrop?Number(currentCrop.plantedAt)||now:now;
    const firstCycleStart=currentCrop?Number(currentCrop.cycleStartedAt)||firstStart:firstStart;
    const windows=cropPlotWindows(farm,{...plot,fertiliser:plot.crop&&!currentCropMatches?null:plot.fertiliser},now);
    const firstReadyRaw=windowedReadyAt(firstStart,initialDuration,windows);
    if(firstReadyRaw===null){out.pending.push("Una ventana temporal de crecimiento no pudo resolverse; ese ciclo de parcela queda pendiente.");continue;}
    let harvestAt=Math.max(now,firstReadyRaw),cycleStart=firstCycleStart,cycleIndex=0;
    let plotCycles=0,plotUnits=0;
    const nominalDuration=Math.max(1,Number(item.growthSeconds)*out.growthMultiplier*(basicTimeAvailable?(chonkyRank>0?0.7:0.8):1));
    totalNominalGrowth+=nominalDuration*scale;
    const noCropFertiliserWindows=windows.filter(w=>w.name!=="Rapid Root"&&w.name!=="Sproutroot Surprise");
    while(harvestAt<=horizon&&cycleIndex<20000){
     let yieldForPlot=baseYield;
     let lockedAmount=null;
     if(cycleIndex===0&&currentCrop){
      const knownAmount=Number(currentCrop.amount);
      if(Number.isFinite(knownAmount)&&knownAmount>0)lockedAmount=knownAmount;
     }
     if(lockedAmount!==null){
      yieldForPlot=lockedAmount;
     }else{
      if(group==="basic"&&scarecrowArea&&chonkyRank>0&&canUseAoeYield(farm,"Chonky Scarecrow",scarecrow,plot,cycleStart)){
       const bonus=chonkyRank===1?0:chonkyRank===2?0.05:0.1;
       if(bonus){yieldForPlot+=bonus;if(cycleIndex===0)affectedBasicYield++;}
      }
      if(group==="medium"&&scaryMike&&inside("Scary Mike",scaryMike,plot,horrorRank)&&canUseAoeYield(farm,"Scary Mike",scaryMike,plot,cycleStart)){
       const bonus=horrorRank>0?Math.round((0.2+[0.1,0.15,0.2][Math.min(horrorRank,3)-1])*100)/100:0.2;
       yieldForPlot+=bonus;if(cycleIndex===0)affectedScary++;
      }
      if(group==="advanced"&&laurie&&inside("Laurie the Chuckle Crow",laurie,plot,laurieRank)&&canUseAoeYield(farm,"Laurie the Chuckle Crow",laurie,plot,cycleStart)){
       const bonus=laurieRank>0?Math.round((0.2+[0.1,0.15,0.2][Math.min(laurieRank,3)-1])*100)/100:0.2;
       yieldForPlot+=bonus;if(cycleIndex===0)affectedLaurie++;
      }
      if(goldensnout&&inside("Sir Goldensnout",goldensnout,plot)&&canUseAoeYield(farm,"Sir Goldensnout",goldensnout,plot,cycleStart)){
       yieldForPlot+=0.5;if(cycleIndex===0)affectedGolden++;
      }
      if(cornelius&&crop==="Corn"&&inside("Queen Cornelia",cornelius,plot)&&canUseAoeYield(farm,"Queen Cornelia",cornelius,plot,cycleStart)){
       yieldForPlot+=1;if(cycleIndex===0)affectedQueen++;
      }
      if(gnomePattern&&group!=="basic"&&inside("Gnome",gnome,plot)&&canUseAoeYield(farm,"Gnome",gnome,plot,cycleStart)){
       yieldForPlot+=10;if(cycleIndex===0)affectedGnome++;
      }
     }
     const fertiliserApplies=!plot.crop||currentCropMatches;
     const oneOffExtra=cycleIndex===0?firstHarvestExtraFor({...plot,beeSwarm:currentCropMatches?plot.beeSwarm:null},fertiliserApplies):0;
     plotUnits+=yieldForPlot+oneOffExtra+timedYieldAt(harvestAt);
     plotCycles++;
     cycleIndex++;
     if(harvestAt>=horizon)break;
     const nextStart=harvestAt;
     const nextAoeTime=scarecrowArea&&canUseScarecrowTime(farm,plot,scarecrow,nextStart);
     let nextDuration=Number(item.growthSeconds)*1000*out.growthMultiplier;
     if(nextAoeTime){nextDuration*=chonkyRank>0?0.7:0.8;plotHasBasicAoe=true;}
     const nextReady=windowedReadyAt(nextStart,nextDuration,noCropFertiliserWindows);
     if(nextReady===null||nextReady<=nextStart)break;
     cycleStart=nextStart;
     harvestAt=nextReady;
    }
    if(plotHasBasicAoe)affectedBasicGrowth++;
    totalCycles+=plotCycles*scale;
    totalUnits+=plotUnits*scale;
    if(windows.some(w=>w.to>now&&w.from<horizon)||legendaryWindows.some(w=>w.to>now&&w.from<horizon))windowedPlots++;
   }
   out.harvestsPerPlotPerDay=totalCycles/simulatedPlots;
   out.totalUnitsPerDay=totalUnits;
   out.totalSeedRequired=totalCycles*(out.seedMultiplier)+totalCycles*out.seedExtraPerCycle;
   out.effectiveGrowthSeconds=Math.max(1,Math.ceil(totalNominalGrowth/simulatedPlots));
   const countApplied=(n,count,valueText,reason)=>{if(count>0)out.applied.push({name:n,value:valueText||count+" parcelas",reason});};
   countApplied("Basic Scarecrow",affectedBasicGrowth,""+affectedBasicGrowth+" parcelas con velocidad AOE","Reducción de crecimiento por posición y disponibilidad del AOE.");
   countApplied("Chonky Scarecrow",affectedBasicYield,""+affectedBasicYield+" parcelas con bonus","Rendimiento adicional por posición, cooldown y rango.");
   countApplied("Scary Mike",affectedScary,""+affectedScary+" parcelas","Bonus de rendimiento en parcelas medias dentro del AOE y cooldown.");
   countApplied("Laurie the Chuckle Crow",affectedLaurie,""+affectedLaurie+" parcelas","Bonus de rendimiento en parcelas avanzadas dentro del AOE y cooldown.");
   countApplied("Sir Goldensnout",affectedGolden,""+affectedGolden+" parcelas","+0.5 por parcela dentro del AOE y cooldown.");
   countApplied("Queen Cornelia",affectedQueen,""+affectedQueen+" parcelas","+1 maíz por parcela dentro del AOE y cooldown.");
   countApplied("Gnome + Cobalt + Clementine",affectedGnome,""+affectedGnome+" parcelas","+10 en parcelas medias/avanzadas cuando se cumple la formación y el cooldown.");
   if(legendaryYieldHarvests)out.applied.push({name:"Legendary Shrine",value:legendaryYieldHarvests+" cosechas",reason:"+1 únicamente en las cosechas que completan mientras la ventana de 24 h está activa."});
   if(powerHourYieldHarvests)out.applied.push({name:"Power Hour",value:powerHourYieldHarvests+" cosechas",reason:"+0.2 únicamente en cosechas completadas durante la hora activa."});
   if(windowedPlots)out.applied.push({name:"Ventanas temporales de crecimiento",value:windowedPlots+" parcelas",reason:"Se simulan las ventanas de Sparrow Shrine, Harvest Hourglass, Totems, Power Hour, Sunshower de calendario y fertilizante Rapid Root/Sproutroot Surprise."});
   out.growthLabel=affectedBasicGrowth?"Mixto · "+Math.round(affectedBasicGrowth/simulatedPlots*100)+"% con AOE":windowedPlots?"Ventanas temporales":"";
   out.aoePlots={basicGrowth:affectedBasicGrowth,basicYield:affectedBasicYield,medium:affectedScary,advanced:affectedLaurie,goldensnout:affectedGolden,queenCornelia:affectedQueen,gnome:affectedGnome};
  }else{
   out.harvestsPerPlotPerDay=null;
   out.totalUnitsPerDay=null;
   out.totalSeedRequired=null;
   if(chonkyRank||horrorRank||laurieRank||scarecrow||scaryMike||laurie||cornelius||goldensnout||gnome)out.pending.push("Hay efectos AOE configurados, pero faltan coordenadas de Crop Plot en el perfil; no se aplica ningún bono espacial.");
   if(farm?.buffs?.["Power hour"]||farm?.boostHistory?.["Power hour"]?.length)out.pending.push("Power Hour detectado, pero sin parcelas no se puede calcular cuántas cosechas completan durante la ventana.");
  }
 }else if(kind==="fruit"){
  yieldAdd("Fruitful Fumble","Rendimiento del huerto frutal.");growth("Catchup","Crecimiento del huerto frutal.");
  const addFruit=(amount,label,reason)=>{if(Number.isFinite(amount)&&amount!==0){out.yieldBonus+=amount;out.applied.push({name:label,value:(amount>0?"+":"")+amount,reason});}};
  const built=n=>!!collectible(farm,n,Date.now(),false),worn=n=>equipped(farm,n);
  if(find("Generous Orchard")){
   const chance=Number(value(find("Generous Orchard").skill,find("Generous Orchard").rank));
   if(Number.isFinite(chance)){out.expectedBonus+=chance/100;out.applied.push({name:"Generous Orchard",rank:find("Generous Orchard").rank,value:chance+"% → +"+(chance/100).toFixed(2)+" esperado",reason:"Promedio estadístico de la probabilidad de +1 por cosecha."});}
  }
  if(name==="Apple"&&built("Lady Bug"))addFruit(0.25,"Lady Bug","Cosecha adicional de manzana.");
  if(name==="Blueberry"&&built("Black Bearry"))addFruit(1,"Black Bearry","Cosecha adicional de arándano.");
  if(["Celestine","Lunara","Duskberry"].includes(name)&&worn("Moon Hair"))addFruit(0.5,"Moon Hair","Cosecha adicional de frutas de luna llena.");
  if(built("Macaw")){
   const loyal=find("Loyal Macaw");
   const bonus=loyal?Number(value(loyal.skill,loyal.rank)):0.1;
   addFruit(bonus,loyal?"Loyal Macaw":"Macaw","Bonus de rendimiento de Macaw; Loyal Macaw sustituye al +0.1 base.");
  }
  if(worn("Camel Onesie"))addFruit(0.1,"Camel Onesie","Bonus de cosecha para frutas del huerto.");
  if(["Apple","Orange","Blueberry","Banana"].includes(name)&&worn("Fruit Picker Apron"))addFruit(0.1,"Fruit Picker Apron","Bonus para manzana, naranja, arándano y banana.");
  const quiver=factionQuiver(farm);if(quiver)addFruit(0.25,quiver,"Bonus de cosecha del quiver de tu facción.");
  if(["Banana"].includes(name)&&worn("Banana Amulet"))addFruit(0.5,"Banana Amulet","Cosecha adicional de banana.");
  if(name==="Banana"&&built("Banana Chicken"))addFruit(0.1,"Banana Chicken","Cosecha adicional de banana.");
  if(name==="Lemon"){
   if(built("Lemon Shark"))addFruit(0.2,"Lemon Shark","Cosecha adicional de limón.");
   if(worn("Lemon Shield"))addFruit(1,"Lemon Shield","Cosecha adicional de limón.");
   if(built("Reveling Lemon"))addFruit(0.25,"Reveling Lemon","Cosecha adicional de limón.");
  }
  if(name==="Tomato"&&built("Tomato Bombard"))addFruit(1,"Tomato Bombard","Cosecha adicional de tomate.");
  const activeFruitFertilisers=farmFruitPatches(farm,name).filter(p=>{
   const f=typeof p.fertiliser==="string"?p.fertiliser:p.fertiliser?.name;
   return f==="Fruitful Blend"||f==="Turbofruit Mix";
  }).length;
  if(activeFruitFertilisers){
   const amount=fruitfulBlendAmount(farm);
   out.yieldBonus+=amount*activeFruitFertilisers/Math.max(1,farmFruitPatches(farm,name).length);
   out.applied.push({name:"Fruitful Blend / Turbofruit Mix",value:"+"+(amount*activeFruitFertilisers/Math.max(1,farmFruitPatches(farm,name).length)).toFixed(3)+" medio",reason:"Fruitful Blend +0.1 multiplicado por Fruitful Bounty, ponderado por las parcelas con compost activo."});
  }else if(!farmFruitPatches(farm,name).length){
   out.pending.push("Fruitful Blend/Turbofruit Mix: falta estado de fertilización de los Fruit Patches para aplicar su +0.1 y Fruitful Bounty.");
  }
  const fruitBud=bestFruitBudYield(farm,name,"fruit");
  if(fruitBud.value>0){out.yieldBonus+=fruitBud.value;out.applied.push({name:"Bud #"+fruitBud.id,value:"+"+fruitBud.value,reason:"Mejor bonus de Bud colocado compatible con fruta."});}
  const saphiro=bestCropBudSpeed(farm);
  if(saphiro.value<1){out.growthMultiplier*=saphiro.value;out.applied.push({name:"Bud #"+saphiro.id+" · Saphiro",value:"×"+saphiro.value,reason:"Velocidad Saphiro para frutas del huerto."});}
  for(const [n,match] of [["Long Pickings",["Apple","Banana"]],["Short Pickings",["Blueberry","Orange"]]]){const x=find(n);if(!x)continue;const v=value(x.skill,x.rank)||{},factor=Number(v[match.includes(name)?"buff":"debuff"]);if(Number.isFinite(factor)&&factor>0){out.growthMultiplier*=factor;out.applied.push({name:n,rank:x.rank,value:factor,reason:match.includes(name)?"Fruta acelerada":"Penalización para otras frutas."});}}
  const z=find("Zesty Vibes");if(z){const v=value(z.skill,z.rank)||{},target=["Tomato","Lemon"].includes(name),amount=Number(v[target?"buff":"debuff"]);if(Number.isFinite(amount)){out.yieldBonus+=target?amount:-amount;out.applied.push({name:"Zesty Vibes",rank:z.rank,value:(target?"+":"−")+amount,reason:"Tomate/limón frente al resto de frutas."});}}
  const fruitPatches=farmFruitPatches(farm,name),simulatedPatches=Math.max(1,Math.floor(Number(item.plots)||fruitPatches.length||1));
  if(fruitPatches.length){
   const scale=simulatedPatches/fruitPatches.length,horizon=Date.now()+DAY_MS,baseYield=1+out.yieldBonus+out.expectedBonus;
   const legendary=profileWindows(farm,"Legendary Shrine",1,DAY_MS);
   let totalCycles=0,totalUnits=0,totalDuration=0,legendaryHarvests=0;
   for(const patch of fruitPatches){
    const fruit=patch.fruit||patch.plant||null,started=Number(fruit?.harvestedAt??fruit?.plantedAt)||Date.now();
    const duration=Number(fruit?.baseDurationMs)>0?Number(fruit.baseDurationMs):Number(item.growthSeconds)*1000*out.growthMultiplier;
    const windows=fruitPatchWindows(farm,patch),ready=Number(fruit?.readyAt);
    let harvestAt=Number.isFinite(ready)&&ready>0?Math.max(Date.now(),ready):Math.max(Date.now(),windowedReadyAt(started,duration,windows)??Date.now());
    let cycles=0,units=0;
    while(harvestAt<=horizon&&cycles<5000){
     const timed=legendary.some(w=>w.from<=harvestAt&&harvestAt<w.to)?1:0;
     if(timed)legendaryHarvests++;
     units+=baseYield+timed;cycles++;
     if(harvestAt>=horizon)break;
     const next=windowedReadyAt(harvestAt,duration,windows);
     if(next===null||next<=harvestAt)break;
     harvestAt=next;
    }
    totalCycles+=cycles*scale;totalUnits+=units*scale;totalDuration+=duration*scale;
   }
   out.harvestsPerPlotPerDay=totalCycles/simulatedPatches;out.totalUnitsPerDay=totalUnits;
   out.totalSeedRequired=totalCycles/Math.max(1,Number(item.expectedHarvestsPerPlant)||4)*out.seedMultiplier;
   out.effectiveGrowthSeconds=totalCycles>0?Math.max(1,Math.ceil(DAY_MS/1000/out.harvestsPerPlotPerDay)):Math.ceil(totalDuration/simulatedPatches/1000);
   if(legendaryHarvests)out.applied.push({name:"Legendary Shrine",value:legendaryHarvests+" cosechas",reason:"+1 solo en las cosechas completadas mientras está activa."});
   out.applied.push({name:"Ventanas del huerto",value:fruitPatches.length+" parcelas del perfil",reason:"Se consideran Totems, Orchard Hourglass, Toucan Shrine y Turbofruit Mix en cada parcela."});
  }else{
   if(collectible(farm,"Legendary Shrine",Date.now(),false))out.pending.push("Legendary Shrine: falta fecha de cosecha para calcular qué frutos se completan dentro de su ventana de 24 h.");
  }
 }else if(kind==="greenhouse"){
  for(const [n,match] of [["Long Pickings",["Apple","Banana"]],["Short Pickings",["Blueberry","Orange"]]]){const x=find(n);if(!x)continue;const v=value(x.skill,x.rank)||{},factor=Number(v[match.includes(name)?"buff":"debuff"]);if(Number.isFinite(factor)&&factor>0){out.growthMultiplier*=factor;out.applied.push({name:n,rank:x.rank,value:factor,reason:match.includes(name)?"Fruta acelerada":"Penalización para otras frutas."});}}
  const z=find("Zesty Vibes");if(z){const v=value(z.skill,z.rank)||{},target=["Tomato","Lemon"].includes(name),amount=Number(v[target?"buff":"debuff"]);if(Number.isFinite(amount)){out.yieldBonus+=target?amount:-amount;out.applied.push({name:"Zesty Vibes",rank:z.rank,value:(target?"+":"−")+amount,reason:"Tomate/limón frente al resto de frutas."});}}
  const bud=bestFruitBudYield(farm,name,"fruit");
  if(bud.value>0){out.yieldBonus+=bud.value;out.applied.push({name:"Bud #"+bud.id,value:"+"+bud.value,reason:"Mejor bonus de Bud colocado compatible con fruta (Beach, Banana o Apple Head y aura)."});}
  if(find("Generous Orchard"))out.pending.push("Generous Orchard: probabilidad de +1; falta validar stacking estadístico con otros modificadores.");
 }else if(kind==="greenhouse"){
  yieldAdd("Glass Room","Rendimiento del invernadero.");growth("Rice and Shine","Crecimiento del invernadero.");
  const now=Date.now(),pots=farmGreenhousePots(farm,name);
  const built=n=>!!collectible(farm,n,now,false),worn=n=>equipped(farm,n);
  if(worn("Green Amulet")){out.cropYieldMultiplier*=1.9;out.applied.push({name:"Green Amulet",value:"×1.9 esperado",reason:"Valor esperado de 10% de probabilidad de multiplicar por 10 la cosecha."});}
  if(built("Scarecrow")||built("Kuebiko")){out.cropYieldMultiplier*=1.2;out.applied.push({name:built("Kuebiko")?"Kuebiko":"Scarecrow",value:"×1.2",reason:"Multiplicador global de producción; no se acumula entre ambos."});}
  if(inventoryAmount(farm,"Coder")>=1){out.cropYieldMultiplier*=1.2;out.applied.push({name:"Coder",value:"×1.2",reason:"Multiplicador general por Coder en inventario."});}
  if(name==="Rice"){
   if(worn("Non La Hat"))out.yieldBonus+=1;
   if(built("Rice Panda"))out.yieldBonus+=0.25;
   if(worn("Rice Shirt"))out.yieldBonus+=1;
   if(worn("Non La Hat"))out.applied.push({name:"Non La Hat",value:"+1",reason:"Cosecha adicional de Rice."});
   if(built("Rice Panda"))out.applied.push({name:"Rice Panda",value:"+0.25",reason:"Cosecha adicional de Rice."});
   if(worn("Rice Shirt"))out.applied.push({name:"Rice Shirt",value:"+1",reason:"Cosecha adicional de Rice."});
  }
  if(name==="Olive"){
   if(worn("Olive Royalty Shirt"))out.yieldBonus+=0.25;
   if(worn("Olive Shield"))out.yieldBonus+=1;
   if(worn("Olive Royalty Shirt"))out.applied.push({name:"Olive Royalty Shirt",value:"+0.25",reason:"Cosecha adicional de Olive."});
   if(worn("Olive Shield"))out.applied.push({name:"Olive Shield",value:"+1",reason:"Cosecha adicional de Olive."});
  }
  if(name==="Grape"){
   if(worn("Antique Dress")){out.expectedBonus+=1;out.applied.push({name:"Antique Dress",value:"+1 esperado",reason:"10% de probabilidad de +10 uvas por cosecha."});}
   if(built("Vinny"))out.yieldBonus+=0.25;
   if(built("Grape Granny"))out.yieldBonus+=1;
   if(worn("Grape Pants"))out.yieldBonus+=0.2;
   for(const [n,amount] of [["Vinny",0.25],["Grape Granny",1],["Grape Pants",0.2]])if((n==="Grape Pants"?worn(n):built(n)))out.applied.push({name:n,value:"+"+amount,reason:"Cosecha adicional de uva."});
  }
  if(built("Pharaoh Gnome")){out.yieldBonus+=2;out.applied.push({name:"Pharaoh Gnome",value:"+2",reason:"Cosecha adicional en el invernadero."});}
  const faction=factionQuiver(farm);if(faction){out.yieldBonus+=0.25;out.applied.push({name:faction,value:"+0.25",reason:"Bonus de cosecha del quiver de tu facción."});}
  const powerHour=farm?.buffs?.["Power hour"];
  if(["Rice","Olive"].includes(name)&&powerHour?.startedAt&&Number(powerHour.startedAt)+Number(powerHour.durationMS||0)>now){
   out.expectedBonus+=0.2;out.applied.push({name:"Power hour",value:"+0.2",reason:"Cosecha completada mientras Power Hour está activa."});
  }
  const specific={Grape:"Vine Velocity",Rice:"Rice Rocket",Olive:"Olive Express"}[name];if(specific)growth(specific,"Crecimiento específico de "+name+".");
  const greedy=find("Greasy Plants");if(greedy){const v=value(greedy.skill,greasy.rank)||{},n=Number(v.yield),oil=Number(v.oilMultiplier);if(Number.isFinite(n)){out.yieldBonus+=n;out.applied.push({name:"Greasy Plants",rank:greasy.rank,value:n,reason:"Producción adicional."});}if(Number.isFinite(oil)&&oil>0)out.oilConsumptionMultiplier=oil;out.pending.push("Greasy Plants: Oil ×"+v.oilMultiplier+" por cosecha; falta valorar el coste de petróleo según inventario y precio P2P.");}
  const gamble=find("Greenhouse Gamble");if(gamble){const n=value(gamble.skill,gamble.rank);if(typeof n==="number"){out.expectedBonus+=n/100;out.applied.push({name:"Greenhouse Gamble",rank:gamble.rank,value:n+"% → +"+n/100+" esperado",reason:"Promedio estadístico, no cosecha garantizada."});}}
  const seeded=find("Seeded Bounty");if(seeded){const n=value(seeded.skill,seeded.rank);if(typeof n==="number"){out.yieldBonus+=n;out.applied.push({name:"Seeded Bounty",rank:seeded.rank,value:n,reason:"Producción adicional con una semilla adicional por ciclo."});}out.seedExtraPerCycle=1;}
  const seedy=scalar("Seedy Business","Coste de semillas del invernadero.");if(seedy!==null)out.seedMultiplier*=seedy;
  const bud=bestFruitBudYield(farm,name,"greenhouse");
  if(bud.value>0){out.yieldBonus+=bud.value;out.applied.push({name:"Bud #"+bud.id,value:"+"+bud.value,reason:name==="Grape"?"Mejor bonus de Bud colocado compatible con fruta de invernadero.":"Mejor bonus de Bud colocado compatible con cultivo de invernadero."});}
  {
   const budSpeed=bestCropBudSpeed(farm);
   if(budSpeed.value<1){out.growthMultiplier*=budSpeed.value;out.applied.push({name:"Bud #"+budSpeed.id+" · Saphiro",value:"×"+budSpeed.value,reason:"Velocidad Saphiro para cultivos de invernadero."});}
  }
  const potsForProjection=farmGreenhousePots(farm,name),simulatedPots=Math.max(1,Math.floor(Number(item.pots)||potsForProjection.length||1));
  if(potsForProjection.length){
   const scale=simulatedPots/potsForProjection.length,horizon=now+DAY_MS,legendary=profileWindows(farm,"Legendary Shrine",1,DAY_MS),power=powerHourWindows(farm);
   let totalCycles=0,totalUnits=0,totalDuration=0,legendaryHarvests=0,goodieHarvests=0,powerHarvests=0;
   for(const pot of potsForProjection){
    const plant=pot.plant||pot.crop||null,started=Number(plant?.plantedAt)||now;
    const baseDuration=Number(plant?.baseDurationMs)>0?Number(plant.baseDurationMs):Number(item.growthSeconds)*1000*out.growthMultiplier;
    const windows=greenhousePotWindows(farm,name,pot),ready=Number(plant?.readyAt);
    let harvestAt=Number.isFinite(ready)&&ready>0?Math.max(now,ready):Math.max(now,windowedReadyAt(started,baseDuration,windows)??now);
    const fertiliser=typeof pot.fertiliser==="string"?pot.fertiliser:pot.fertiliser?.name;
    let cycles=0,units=0;
    while(harvestAt<=horizon&&cycles<5000){
     const timedLegendary=legendary.some(w=>w.from<=harvestAt&&harvestAt<w.to)?1:0;
     const timedPower=power.some(w=>w.from<=harvestAt&&harvestAt<w.to)&&["Rice","Olive"].includes(name)?0.2:0;
     const goodie=cycles===0&&fertiliser==="Greenhouse Goodie"?0.2:0;
     if(timedLegendary)legendaryHarvests++;
     if(timedPower)powerHarvests++;
     if(goodie)goodieHarvests++;
     units+=(Number(plant?.amount)>0?Number(plant.amount):baseYield)+timedLegendary+timedPower+goodie;
     cycles++;
     if(harvestAt>=horizon)break;
     const next=windowedReadyAt(harvestAt,baseDuration,windows);
     if(next===null||next<=harvestAt)break;
     harvestAt=next;
    }
    totalCycles+=cycles*scale;totalUnits+=units*scale;totalDuration+=baseDuration*scale;
   }
   out.harvestsPerPotPerDay=totalCycles/simulatedPots;out.totalUnitsPerDay=totalUnits;
   out.totalSeedRequired=totalCycles*(out.seedMultiplier+out.seedExtraPerCycle);
   out.effectiveGrowthSeconds=totalCycles>0?Math.max(1,Math.ceil(DAY_MS/1000/out.harvestsPerPotPerDay)):Math.ceil(totalDuration/simulatedPots/1000);
   if(legendaryHarvests)out.applied.push({name:"Legendary Shrine",value:legendaryHarvests+" cosechas",reason:"+1 en el invernadero solo durante la ventana activa de 24 h."});
   if(powerHarvests)out.applied.push({name:"Power Hour",value:powerHarvests+" cosechas",reason:"+0.2 para Rice/Olive cuando la cosecha ocurre durante la hora activa."});
   if(goodieHarvests)out.applied.push({name:"Greenhouse Goodie",value:goodieHarvests+" macetas",reason:"+0.2 en la primera cosecha de la planta fertilizada; no se repite."});
   out.applied.push({name:"Ventanas del invernadero",value:potsForProjection.length+" macetas",reason:"Se simulan Totems fusionados, Tortoise Shrine, Hourglass y Greenhouse Glow por maceta."});
  }else{
   out.pending.push("Greenhouse Goodie/Glow y ventanas de Tortoise Shrine/Totems: falta el estado de las macetas para calcular el efecto por cosecha.");
  }
  if(find("Greenhouse Guru"))out.pending.push("Greenhouse Guru: poder de cosecha con cooldown; no se asume disponible en cada ciclo.");
 }else if(kind==="node"){
  const nodeBud=bestNodeBudYield(farm,name);
  if(nodeBud.value>0){out.yieldBonus+=nodeBud.value;out.applied.push({name:"Bud #"+nodeBud.id,value:"+"+nodeBud.value,reason:"Mejor bonus de Bud colocado compatible con este nodo y su aura."});}
  const tool=String(item.tool||"");
  const fieldYield=(skillName,field,direction,reason)=>{
   const x=find(skillName);if(!x)return;
   const v=value(x.skill,x.rank),raw=Number(v?.[field]);
   if(!Number.isFinite(raw))return;
   const amount=raw*direction;out.yieldBonus+=amount;
   out.applied.push({name:skillName,rank:x.rank,value:(amount>=0?"+":"")+amount,reason});
  };
  const setStockBonus=(skillName,byTool)=>{
   const x=find(skillName);if(!x)return;
   const values=byTool[tool],amount=Array.isArray(values)?Number(values[x.rank-1]):null;
   if(!Number.isFinite(amount)||amount===0)return;
   out.toolStockBonus+=amount;
   out.applied.push({name:skillName,rank:x.rank,value:"+"+amount+" stock",reason:"Aumenta el stock diario de la herramienta; no reduce las herramientas consumidas por acción."});
  };
  if(name==="Wood"){
   growth("Tree Charge","Tiempo de recuperación de árboles.");
   const turnaround=scalar("Tree Turnaround","Probabilidad de crecimiento instantáneo del árbol.");
   if(turnaround!==null){
    const chance=Math.max(0,Math.min(100,turnaround));
    out.growthMultiplier*=1-chance/100;
    Object.assign(out.applied[out.applied.length-1],{value:chance+"% de instantáneo → "+chance+"% menos tiempo esperado",reason:"Valor esperado: las activaciones individuales son aleatorias."});
   }
   yieldAdd("Lumberjack's Extra","Madera adicional por tala.");
   const tough=scalar("Tough Tree","Probabilidad de triplicar la madera.");
   if(tough!==null){
    const chance=Math.max(0,Math.min(100,tough));
    const expected=2*chance/100;
    out.expectedBonus+=expected;
    Object.assign(out.applied[out.applied.length-1],{value:chance+"% × +2 = +"+expected.toFixed(3)+" madera esperada",reason:"Valor esperado; no garantiza el triple en una tala concreta."});
   }
   const money=scalar("Money Tree","Probabilidad de recompensa de Coins.");
   if(money!==null){
    const chance=Math.max(0,Math.min(100,money));
    out.expectedCoinsPerAction=200*chance/100;
    Object.assign(out.applied[out.applied.length-1],{value:chance+"% × 200 = "+out.expectedCoinsPerAction+" Coins esperadas",reason:"Recompensa aleatoria en Coins; no se convierte a FLOWER."});
   }
   const feller=scalar("Feller's Discount","Coste de Coins de las hachas.");
   if(feller!==null&&tool==="Axe")out.toolCoinMultiplier*=feller;
   setStockBonus("More Axes",{Axe:[50,100,150]});
  }else if(name==="Stone"){
   yieldAdd("Rock'N'Roll","Piedra adicional por extracción.");
   fieldYield("Rocky Favor","buff",1,"Bonificación de piedra de Rocky Favor.");
   fieldYield("Ferrous Favor","debuff",-1,"Penalización de piedra de Ferrous Favor.");
   growth("Speed Miner","Tiempo de recuperación de piedra.");
  }else if(name==="Iron"){
   yieldAdd("Iron Bumpkin","Hierro adicional por extracción.");
   fieldYield("Rocky Favor","debuff",-1,"Penalización de hierro de Rocky Favor.");
   fieldYield("Ferrous Favor","buff",1,"Bonificación de hierro de Ferrous Favor.");
   growth("Iron Hustle","Tiempo de recuperación de hierro.");
  }else if(name==="Gold"){
   yieldAdd("Golden Touch","Oro adicional por extracción.");
   growth("Midas Sprint","Tiempo de recuperación de oro.");
   growth("Midas Rush","Tiempo de recuperación de oro.");
  }else if(name==="Crimstone"){
   growth("Fireside Alchemist","Tiempo de recuperación de Crimstone.");
   const fire=scalar("Fire Kissed","Bonus de la quinta extracción consecutiva.");
   if(fire!==null){
    out.conditionalYieldBonus=fire;
    out.pending.push("Fire Kissed: +"+fire+" Crimstone solo en la quinta extracción consecutiva; no se incluye en el promedio diario porque el perfil no confirma la continuidad de la racha.");
   }
  }else if(name==="Oil"){
   growth("Oil Be Back","Tiempo de recarga de las reservas de petróleo.");
   const extraction=scalar("Oil Extraction","Petróleo adicional al recoger una reserva.");
   if(extraction!==null){
    out.conditionalYieldBonus=extraction;
    out.pending.push("Oil Extraction: +"+extraction+" Oil por recogida de reserva; no se proyecta el total diario porque el número y la carga de reservas no están confirmados.");
   }
   const wool=scalar("Oil Rig","Receta de fabricación del Oil Drill.");
   if(wool!==null){out.recipeOverride=[["Wood",20],["Iron",9],["Wool",wool]];out.oilDrillWoolPerCraft=wool;}
  }
  if(["Pickaxe","Stone Pickaxe","Iron Pickaxe","Gold Pickaxe"].includes(tool)){
   const frugal=scalar("Frugal Miner","Coste de Coins de los picos.");
   if(frugal!==null)out.toolCoinMultiplier*=frugal;
   setStockBonus("More Picks",{
    Pickaxe:[70,140,280],
    "Stone Pickaxe":[20,40,80],
    "Iron Pickaxe":[7,14,28],
    "Gold Pickaxe":[2,4,8]
   });
  }
 }else if(kind==="cropMachine"){
  let additionalOil=1,oilReduction=1;
  for(const n of ["Crop Processor Unit","Rapid Rig"]){
   const x=find(n);if(!x)continue;
   const v=value(x.skill,x.rank)||{};
   const growthValue=Number(v.growth),penalty=Number(v.oilPenalty);
   if(Number.isFinite(growthValue)){
    out.growthMultiplier*=growthValue;
    out.applied.push({name:n,rank:x.rank,value:"×"+growthValue,reason:"Velocidad de procesamiento de cada paquete."});
   }
   if(Number.isFinite(penalty)){
    additionalOil+=penalty;
    out.applied.push({name:n,rank:x.rank,value:"+"+(penalty*100)+"% Oil/h",reason:"Penalización de consumo por hora."});
   }
  }
  for(const [n,reason] of [["Oil Gadget","Reducción de consumo de petróleo."],["Efficiency Extension Module","Reducción adicional de consumo de petróleo."]]){
   const reduction=scalar(n,reason);
   if(reduction!==null)oilReduction-=reduction;
  }
  out.oilConsumptionMultiplier=additionalOil*oilReduction;
  const plots=scalar("Field Extension Module","Parcelas de la Crop Machine.");
  if(plots!==null)out.machinePlots=10+plots;
  const queue=scalar("Field Expansion Module","Tamaño de la cola de la Crop Machine.");
  if(queue!==null)out.machineQueueCapacity=5+queue;
  const tank=scalar("Leak-Proof Tank","Capacidad del tanque de petróleo.");
  if(tank!==null)out.oilCapacityHours=48*tank;
  const wool=scalar("Oil Rig","Lana necesaria para fabricar el Oil Drill.");
  if(wool!==null){out.oilDrillWoolPerCraft=wool;out.recipeOverride=[["Wood",20],["Iron",9],["Wool",wool]];}
  const extensions=[
   ["Crop Extension Module I",["Rhubarb Seed","Zucchini Seed"]],
   ["Crop Extension Module II",["Carrot Seed","Cabbage Seed"]],
   ["Crop Extension Module III",["Yam Seed","Broccoli Seed"]]
  ];
  for(const [n,seeds] of extensions)if(find(n)){
   out.unlockedMachineSeeds.push(...seeds);
   out.applied.push({name:n,rank:find(n).rank,value:"+"+seeds.join(", "),reason:"Semillas adicionales aceptadas por la máquina."});
  }
  if(find("Grease Lightning"))out.pending.push("Grease Lightning: recarga instantánea del pozo mediante habilidad con cooldown; no se cuenta como aceite disponible continuo.");
  if(find("Oil Extraction"))out.pending.push("Oil Extraction: aumenta el petróleo recogido de las reservas; falta el estado/cantidad de reservas para calcular el suministro diario.");
  out.pending.push("Groovy Gramophone y Tortoise Shrine: sus efectos dependen de colocación o ventanas temporales y no se incluyen sin validar el estado activo.");
 }
 const growthSeconds=Number(item.growthSeconds);
 if(out.effectiveGrowthSeconds===undefined||out.effectiveGrowthSeconds===null){
  out.effectiveGrowthSeconds=Number.isFinite(growthSeconds)&&growthSeconds>0
   ?Math.max(1,Math.ceil(growthSeconds*out.growthMultiplier-1e-9)):null;
 }
 const baseYield=item.baseYieldPerHarvest===null?null:
  (Number.isFinite(Number(item.baseYieldPerHarvest))?Number(item.baseYieldPerHarvest):(kind==="node"?null:1));
 if(kind==="crop"&&out.totalUnitsPerDay!==null){
  const totalCycles=out.harvestsPerPlotPerDay*Math.max(1,Math.floor(Number(item.plots)||1));
  out.yieldPerHarvest=totalCycles>0?out.totalUnitsPerDay/totalCycles:null;
 }else{
  const yieldValue=baseYield===null?null:kind==="crop"
   ?baseYield*out.cropYieldMultiplier+out.yieldBonus+out.expectedBonus+out.cropYieldAdditive
   :(baseYield+out.yieldBonus+out.expectedBonus)*out.cropYieldMultiplier+out.cropYieldAdditive;
  out.yieldPerHarvest=yieldValue===null?null:Math.max(0,yieldValue);
 }
 out.effectsLabel=out.applied.map(x=>x.name+" ("+x.value+")").join(", ");
 return out;
}
function profileAssets(farm){
 if(!farm)return {wearables:[],collectibles:[],buds:[],petNfts:[],pending:[]};
 const names=v=>Array.isArray(v)?v.map(x=>typeof x==="string"?x:x?.name||x?.id||"Objeto sin nombre"):v&&typeof v==="object"?Object.entries(v).flatMap(([k,x])=>Array.isArray(x)?x.map(y=>y?.name||k):typeof x==="string"?[x]:x&&typeof x==="object"?[x.name||k]:[]):[];
 const wearables=names(farm?.bumpkin?.equipped??farm?.bumpkin?.wearables??farm?.wearables??{});
 const collectibles=[];for(const [location,items] of [["Granja",farm?.collectibles],["Casa",farm?.home?.collectibles],["Interior suelo",farm?.interior?.ground?.collectibles],["Interior nivel 1",farm?.interior?.level_one?.collectibles]]){if(!items||typeof items!=="object")continue;for(const [name,list] of Object.entries(items))if(Array.isArray(list))list.forEach(x=>collectibles.push({name,location,ready:!!x?.coordinates&&!x?.used,used:x?.used===true}));}
 return {wearables,collectibles,buds:names(farm?.buds),petNfts:names(farm?.pets?.nfts),pending:["Los efectos de wearables, NFTs y Buds dependen de slots, nivel, colocación, temporada, parejas y condiciones; solo se aplican cuando existe una regla numérica validada.","Los boosts de animales se calculan por separado en el simulador de animales."]};
}
root.AlarmSFLProductionEffects={calculate,profileAssets};
})(typeof window!=="undefined"?window:globalThis);
