/* AlarmaSFL production effect engine: only explicit, scoped skill effects are applied. */
(function(root){
"use strict";
const GROUP={B:"basic",M:"medium",A:"advanced"};
function rank(farm,manual,name){const raw=farm?.bumpkin?.skills?.[name];const v=Number(raw?.level??raw?.rank??raw);if(Number.isFinite(v)&&v>0)return Math.floor(v);const m=Number(manual?.[name]);return Number.isFinite(m)&&m>0?Math.floor(m):0;}
function value(skill,r){if(!r)return null;const i=r-1;if(Array.isArray(skill.rankEffects))return skill.rankEffects[i]??null;const out={};for(const [k,a] of Object.entries(skill.rankFields||{}))if(Array.isArray(a))out[k]=a[i]??null;return Object.keys(out).length?out:null;}
function calculate(kind,item,catalog,farm,manual){
 const group=kind==="crop"?GROUP[item.group]:null,name=String(item.name||"");
 const active=(catalog?.skills||[]).map(skill=>({skill,rank:rank(farm,manual,skill.name)})).filter(x=>x.rank>0);
 const out={growthMultiplier:1,yieldBonus:0,expectedBonus:0,seedMultiplier:1,seedExtraPerCycle:0,applied:[],pending:[]};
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
 }
 out.effectiveGrowthSeconds=Math.max(1,Math.ceil(Number(item.growthSeconds)*out.growthMultiplier-1e-9));
 out.yieldPerHarvest=Math.max(0,Number(item.baseYieldPerHarvest??1)+out.yieldBonus+out.expectedBonus);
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
