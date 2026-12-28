/* AlarmaSFL production effect engine: only explicit, scoped skill effects are applied. */
(function(root){
"use strict";
const GROUP={B:"basic",M:"medium",A:"advanced"};
function rank(farm,manual,name){const raw=farm?.bumpkin?.skills?.[name];const v=Number(raw?.level??raw?.rank??raw);if(Number.isFinite(v)&&v>0)return Math.floor(v);const m=Number(manual?.[name]);return Number.isFinite(m)&&m>0?Math.floor(m):0;}
function value(skill,r){if(!r)return null;const i=r-1;if(Array.isArray(skill.rankEffects))return skill.rankEffects[i]??null;const out={};for(const [k,a] of Object.entries(skill.rankFields||{}))if(Array.isArray(a))out[k]=a[i]??null;return Object.keys(out).length?out:null;}
function calculate(kind,item,catalog,farm,manual){
 const group=kind==="crop"?GROUP[item.group]:null,name=String(item.name||"");
 const active=(catalog?.skills||[]).map(skill=>({skill,rank:rank(farm,manual,skill.name)})).filter(x=>x.rank>0);
 const out={growthMultiplier:1,yieldBonus:0,expectedBonus:0,seedMultiplier:1,seedExtraPerCycle:0,expectedCoinsPerAction:0,toolCoinMultiplier:1,toolStockBonus:0,conditionalYieldBonus:null,recipeOverride:null,oilConsumptionMultiplier:1,machinePlots:10,machineQueueCapacity:5,oilCapacityHours:48,oilDrillWoolPerCraft:null,unlockedMachineSeeds:["Sunflower Seed","Potato Seed","Pumpkin Seed"],applied:[],pending:[]};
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
  for(const n of ["Chonky Scarecrow","Horror Mike","Laurie's Gains"])if(find(n))out.pending.push(n+": requiere conocer qué parcelas están dentro del AOE.");
  if(find("Instant Growth"))out.pending.push("Instant Growth: poder con cooldown; no se asume disponible en cada cosecha.");
 }else if(kind==="fruit"){
  yieldAdd("Fruitful Fumble","Rendimiento del huerto frutal.");growth("Catchup","Crecimiento del huerto frutal.");
  for(const [n,match] of [["Long Pickings",["Apple","Banana"]],["Short Pickings",["Blueberry","Orange"]]]){const x=find(n);if(!x)continue;const v=value(x.skill,x.rank)||{},factor=Number(v[match.includes(name)?"buff":"debuff"]);if(Number.isFinite(factor)&&factor>0){out.growthMultiplier*=factor;out.applied.push({name:n,rank:x.rank,value:factor,reason:match.includes(name)?"Fruta acelerada":"Penalización para otras frutas."});}}
  const z=find("Zesty Vibes");if(z){const v=value(z.skill,z.rank)||{},target=["Tomato","Lemon"].includes(name),amount=Number(v[target?"buff":"debuff"]);if(Number.isFinite(amount)){out.yieldBonus+=target?amount:-amount;out.applied.push({name:"Zesty Vibes",rank:z.rank,value:(target?"+":"−")+amount,reason:"Tomate/limón frente al resto de frutas."});}}
  if(find("Generous Orchard"))out.pending.push("Generous Orchard: probabilidad de +1; falta validar stacking estadístico con otros modificadores.");
 }else if(kind==="greenhouse"){
  yieldAdd("Glass Room","Rendimiento del invernadero.");growth("Rice and Shine","Crecimiento del invernadero.");
  const specific={Grape:"Vine Velocity",Rice:"Rice Rocket",Olive:"Olive Express"}[name];if(specific)growth(specific,"Crecimiento específico de "+name+".");
  const greedy=find("Greasy Plants");if(greedy){const v=value(greedy.skill,greedy.rank)||{},n=Number(v.yield);if(Number.isFinite(n)){out.yieldBonus+=n;out.applied.push({name:"Greasy Plants",rank:greedy.rank,value:n,reason:"Producción adicional."});}out.pending.push("Greasy Plants: Oil ×"+v.oilMultiplier+"; falta incluir el coste de petróleo en el margen.");}
  const gamble=find("Greenhouse Gamble");if(gamble){const n=value(gamble.skill,gamble.rank);if(typeof n==="number"){out.expectedBonus+=n/100;out.applied.push({name:"Greenhouse Gamble",rank:gamble.rank,value:n+"% → +"+n/100+" esperado",reason:"Promedio estadístico, no cosecha garantizada."});}}
  const seeded=find("Seeded Bounty");if(seeded){const n=value(seeded.skill,seeded.rank);if(typeof n==="number"){out.yieldBonus+=n;out.applied.push({name:"Seeded Bounty",rank:seeded.rank,value:n,reason:"Producción adicional con una semilla adicional por ciclo."});}out.seedExtraPerCycle=1;}
  const seedy=scalar("Seedy Business","Coste de semillas del invernadero.");if(seedy!==null)out.seedMultiplier*=seedy;
  if(find("Greenhouse Guru"))out.pending.push("Greenhouse Guru: poder de cosecha con cooldown; no se asume disponible en cada ciclo.");
 }else if(kind==="node"){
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
 out.effectiveGrowthSeconds=Number.isFinite(growthSeconds)&&growthSeconds>0
  ?Math.max(1,Math.ceil(growthSeconds*out.growthMultiplier-1e-9)):null;
 const baseYield=item.baseYieldPerHarvest===null?null:
  (Number.isFinite(Number(item.baseYieldPerHarvest))?Number(item.baseYieldPerHarvest):(kind==="node"?null:1));
 out.yieldPerHarvest=baseYield===null?null:Math.max(0,baseYield+out.yieldBonus+out.expectedBonus);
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
