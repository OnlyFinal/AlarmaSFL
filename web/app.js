/* AlarmaSFL Web — port funcional de módulos Android */
const COMMUNITY='https://api.sunflower-land.com';
const SEQUENCE='https://sfl.world/api/v1/prices';
const apiHeaders=()=>{const key=sessionStorage.getItem('sfl_community_key');return key?{'x-api-key':key}:{};};
const $=s=>document.querySelector(s), esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const num=v=>{const n=Number(String(v??'').replace(',','.'));return Number.isFinite(n)?n:null}, fmt=v=>v==null||!Number.isFinite(v)?'—':v.toLocaleString('es-ES',{maximumFractionDigits:6}), money=v=>v==null?'—':fmt(v)+' FLOWER';
const state={page:'inicio',market:'p2p',items:[],farm:null,fee:null,alarms:JSON.parse(localStorage.sfl_alarms||'[]'),audit:JSON.parse(localStorage.sfl_audit||'[]'),watch:new Set(JSON.parse(localStorage.sfl_watch||'[]')),snapshot:JSON.parse(localStorage.sfl_snapshot||'null'),boosts:JSON.parse(localStorage.sfl_boosts||'[]'),animalFeedMode:'favorite'};
const crops=[['Potato','B',300],['Pumpkin','B',1800],['Rhubarb','B',600],['Sunflower','B',60],['Zucchini','B',1800],['Beetroot','M',14400],['Broccoli','M',7200],['Cabbage','M',7200],['Carrot','M',3600],['Cauliflower','M',28800],['Pepper','M',14400],['Soybean','M',10800],['Yam','M',3600],['Parsnip','M',43200],['Saltwort','M',43200],['Artichoke','A',129600],['Barley','A',172800],['Corn','A',72000],['Crystal Leaf','A',86400],['Eggplant','A',57600],['Kale','A',129600],['Onion','A',72000],['Radish','A',86400],['Turnip','A',86400],['Wheat','A',86400]];
const materials=[['Wood',7200,1.2,19,'Axe',20,[],200,50],['Stone',14400,2.2,17,'Pickaxe',20,[['Wood',3]],60,15],['Iron',28800,.5,10,'Stone Pickaxe',20,[['Wood',3],['Stone',5]],20,5],['Gold',86400,1,6,'Iron Pickaxe',80,[['Wood',3],['Iron',5]],5,1],['Crimstone',86400,1,2,'Gold Pickaxe',100,[['Wood',3],['Gold',3]],5,0],['Sunstone',259200,null,null,'Gold Pickaxe',100,[['Wood',3],['Gold',3]],5,0],['Oil',72000,null,null,'Oil Drill',100,[['Wood',20],['Iron',9],['Leather',10]],5,0]];
const animalData=[
{name:'Gallina',building:'Hen House',level:6,coins:50,ration:1,feed:1.237,output:1.270,items:'Egg ×5 + Feather ×3',xp:320,stages:[['0→3',240,240,'Kernel Blend · 60 XP',.059,'Egg ×1; nivel 2 añade Feather ×1'],['3→6',420,660,'Hay · 60 XP',.109,'Egg ×2 + Feather ×1'],['6→10',780,1440,'NutriBarley · 60 XP',.262,'Egg ×2–3 + Feather ×1–2'],['10→15',1280,2720,'Mixed Grain · 80 XP',.807,'Egg ×3–5 + Feather ×2–3']]},
{name:'Vaca',building:'Barn',level:14,coins:100,ration:5,feed:18.553,output:4.487,items:'Milk ×4 + Leather ×4',xp:960,stages:[['0→3',720,720,'Kernel Blend · 60 XP',.885,'Milk ×1 + Leather ×1'],['3→6',1260,1980,'Hay · 60 XP',1.628,'Milk ×2 + Leather ×2'],['6→10',2340,4320,'NutriBarley · 60 XP',3.937,'Milk ×3 + Leather ×3'],['10→15',3840,8160,'Mixed Grain · 80 XP',12.104,'Milk ×4 + Leather ×4']]},
{name:'Oveja',building:'Barn',level:18,coins:120,ration:3,feed:7.421,output:1.689,items:'Wool ×4 + Merino Wool ×4',xp:640,stages:[['0→3',480,480,'Kernel Blend · 60 XP',.354,'Wool ×1 + Merino Wool ×1'],['3→6',840,1320,'Hay · 60 XP',.651,'Wool ×2 + Merino Wool ×1'],['6→10',1560,2880,'NutriBarley · 60 XP',1.575,'Wool ×3 + Merino Wool ×3'],['10→15',2560,5440,'Mixed Grain · 80 XP',4.841,'Wool ×4 + Merino Wool ×4']]},
{name:'Cerdo',building:'Pigpen',level:30,coins:100,ration:1,feed:.779,output:1.823,items:'Truffle ×4',xp:960,stages:[['0→3',720,720,'Basic Slop · 60 XP',.279,'Truffle ×1'],['3→6',1260,1980,'Hearty Slop · 60 XP',.760,'Truffle ×2'],['6→10',2340,4320,'Rich Slop · 60 XP',.289,'Truffle ×3'],['10→15',3840,8160,'Gourmet Slop · 80 XP',.206,'Truffle ×4']]}
];
const pages=[['inicio','Inicio'],['mercado','Mercado'],['granja','Granja'],['alarmas','Alarmas'],['cultivos','Cultivos'],['animales','Animales'],['materiales','Materiales'],['calculadoras','Calculadoras'],['depuracion','Depuración'],['mas','Más módulos'],['widget','Widget'],['taller','Taller']];
function price(name){const x=state.items.find(i=>String(i.name).toLowerCase()===name.toLowerCase()||String(i.key).toLowerCase()===name.toLowerCase());return num(x?.latest??x?.floor??x?.referencePrice)}
function feeRate(){return state.fee}
function audit(module,title,inputs,steps,result,warnings=[]){const rec={at:new Date().toISOString(),module,title,inputs,steps,result,warnings,status:warnings.length?'INCOMPLETO':'OK'};state.audit.unshift(rec);state.audit=state.audit.slice(0,250);localStorage.sfl_audit=JSON.stringify(state.audit);renderAudit()}
function table(headers,rows){return '<div class="table-wrap"><table><thead><tr>'+headers.map(h=>'<th>'+h+'</th>').join('')+'</tr></thead><tbody>'+rows.map(r=>'<tr>'+r.map(v=>'<td>'+v+'</td>').join('')+'</tr>').join('')+'</tbody></table></div>'}
function card(title,body){return '<article class="card"><h2>'+title+'</h2>'+body+'</article>'}
function field(label,id,placeholder='',value=''){return '<label class="field">'+label+'<input id="'+id+'" placeholder="'+placeholder+'" value="'+esc(value)+'"></label>'}
function btn(label,action,cls='action'){return '<button class="'+cls+'" data-action="'+action+'">'+label+'</button>'}
function render(){
 $('#title').textContent=pages.find(p=>p[0]===state.page)?.[1]||'Inicio';
 document.querySelectorAll('.section').forEach(x=>x.remove());
 const main=$('.main');let host=document.createElement('section');host.className='section active';host.id='activePage';host.innerHTML=content();main.insertBefore(host,main.querySelector('footer'));
 document.querySelectorAll('#nav button').forEach(b=>{b.classList.toggle('active',b.dataset.page===state.page)});
 bind();
}
function content(){
 switch(state.page){
 case'inicio':return '<div class="grid">'+[['Granja',state.farm?'Conectada':'Sin conectar'],['Objetos P2P',state.items.length],['Alarmas',state.alarms.length],['Auditorías',state.audit.length]].map(x=>'<div class="card"><div class="metric-label">'+x[0]+'</div><div class="metric">'+x[1]+'</div></div>').join('')+'</div>'+card('Estado del mercado','<p id="marketStatus">Consultando API…</p>'+btn('Actualizar mercado','refresh'))+card('Tu granja','<p>'+(state.farm?'Perfil cargado.':'Conecta tu Farm ID para cargar inventario, mapa y comisión.')+'</p>'+field('Farm ID','farmId','ID numérico',localStorage.sfl_farm_id||'')+btn('Conectar granja','farm'))+card('Accesos rápidos',pages.slice(1).map(p=>btn(p[1],'go:'+p[0],'pill')).join(' '));
 case'mercado':return card('Mercado P2P y Sequence','<div class="toolbar"><select id="marketSource"><option value="p2p">Plaza (P2P)</option><option value="seq">Sequence</option></select><input id="marketSearch" placeholder="Buscar objeto…"><select id="marketCat"><option value="">Todas las categorías</option>'+['Cultivo','Fruta','Invernadero','Animal','Material','Otro','NFT','Sin clasificar'].map(x=>'<option>'+x+'</option>').join('')+'</select></div><p id="marketMeta"></p><div id="marketRows"></div>');
 case'granja':return card('Perfil de granja','<p id="farmStatus">'+(state.farm?'Perfil conectado':'Consulta directa a la Community API oficial. Requiere tu clave personal.')+'</p>'+field('Farm ID','farmId','ID numérico',localStorage.sfl_farm_id||'')+field('Community API key','communityKey','sfl.…',sessionStorage.getItem('sfl_community_key')||'')+'<p class="muted">La clave se guarda solo en esta pestaña del navegador y se envía directamente a api.sunflower-land.com. No la compartas ni la publiques.</p>'+btn('Conectar / actualizar','farm')+'<div id="farmDetails"></div>');
 case'alarmas':return card('Alarmas de compra y venta','<div class="toolbar"><select id="alarmMarket"><option value="p2p">Plaza P2P</option><option value="seq">Sequence</option></select><select id="alarmItem">'+['Pepper','Blueberry',...state.items.map(x=>x.name)].filter((x,i,a)=>a.indexOf(x)===i).map(x=>'<option>'+esc(x)+'</option>').join('')+'</select>'+field('Precio de compra (opcional)','buyPrice','0.020')+field('Precio de venta (opcional)','sellPrice','0.030')+btn('Guardar alarma(s)','addAlarm')+'</div><div id="alarmRows"></div>');
 case'cultivos':return card('Cultivos · rentabilidad en ciclo continuo de 24 h','<p>Se supone replantación inmediata al cosechar. Los beneficios solo se muestran cuando estén confirmados el rendimiento por cosecha, el coste de semilla y el precio P2P.</p><div class="toolbar"><select id="cropGroup"><option value="">Todos los grupos</option><option>B</option><option>M</option><option>A</option></select></div><div id="cropRows"></div>');
 case'materiales':return card('Materiales, herramientas y costes','<p>Se separan Coins, receta de herramienta, producción estimada y cotización P2P. Los rendimientos no validados permanecen pendientes.</p><div id="materialRows"></div>');
 case'animales':return card('Animales · alimentación y progresión','<p>Datos de referencia de progresión 0→15. Los escarabajos también son comida; el coste real P2P se calcula solo cuando hay precio disponible.</p><div id="animalRows"></div>');
 case'calculadoras':return card('Compra y reventa','<div class="grid">'+field('Inversión total (FLOWER)','invest','6.3')+field('Precio de compra/unidad','buyUnit','0.0063')+field('Precio de venta/unidad','sellUnit','0.0069')+'</div>'+btn('Calcular','flipCalc')+'<div id="calcResult" class="note">Introduce los valores.</div>')+card('Calculadora de receta','<div class="grid">'+field('Producto','recipeProduct','Nombre exacto')+field('Unidades','recipeUnits','Cantidad')+field('Coste ingredientes (FLOWER)','recipeCost','Coste total')+'</div>'+btn('Calcular receta','recipeCalc')+'<div id="recipeResult"></div>');
 case'depuracion':return card('Auditoría de cálculos','<p>Se guardan entradas, pasos, sustituciones, resultados y advertencias. Historial local de este navegador.</p>'+btn('Borrar historial','clearAudit','pill')+'<div id="auditRows"></div>');
 case'mas':return card('Módulos adicionales','<p>Las herramientas de la app que no tienen aún datos suficientes se muestran sin inventar resultados.</p>'+pages.slice(9).map(p=>btn(p[1],'go:'+p[0],'pill')).join(' '));
 case'widget':return card('Widget de seguimiento','<p>El widget Android no puede instalarse en el navegador. Aquí puedes configurar los objetos seguidos y consultar su historial disponible en el Worker.</p>'+btn('Ir al mercado','go:mercado')+'<div id="watchRows"></div>');
 case'taller':return card('Taller de granja','<div class="toolbar"><button class="pill" data-tab="map">Mapa</button><button class="pill" data-tab="inventory">Inventario</button><button class="pill" data-tab="progress">Progreso</button><button class="pill" data-tab="lab">Laboratorio</button></div><div id="workshopBody"></div>');
 }
}
function bind(){
 if(state.page==='mercado'){ $('#marketSource').value=state.market; $('#marketSource').onchange=e=>{state.market=e.target.value;loadMarket()};$('#marketSearch').oninput=renderMarketRows;$('#marketCat').onchange=renderMarketRows;renderMarketRows();}
 if(state.page==='alarmas')renderAlarms();
 if(state.page==='cultivos'){$('#cropGroup').onchange=renderCrops;$('#cropSort').onchange=renderCrops;renderCrops();}
 if(state.page==='materiales')renderMaterials();
 if(state.page==='animales')renderAnimals();
 if(state.page==='depuracion')renderAudit();
 if(state.page==='widget')renderWatch();
 if(state.page==='taller')renderWorkshop('map');
 if(state.page==='granja'&&state.farm)renderFarmDetails();
}
async function loadMarket(){
 const el=$('#marketStatus')||$('#marketMeta');if(el)el.textContent='Consultando cotizaciones…';
 try{if(state.market==='seq'){const r=await fetch(SEQUENCE,{cache:'no-store'});if(!r.ok)throw Error('Sequence HTTP '+r.status);const d=await r.json();const obj=d.data||d.prices||d;state.items=Array.isArray(obj)?obj:Object.entries(obj).map(([name,v])=>typeof v==='object'?{name,...v}:{name,latest:v});}else{throw Error('La API oficial no ofrece un listado público completo de precios P2P en un solo endpoint. Para consultar cotizaciones individuales se necesita Community API key y el identificador del objeto.');}if(el)el.textContent='Fuente directa: '+(state.market==='seq'?'sfl.world':'Community API')+' · '+state.items.length+' objetos';renderMarketRows();}catch(e){if(el)el.textContent='Consulta directa: '+e.message;}
}
function renderMarketRows(){const host=$('#marketRows');if(!host)return;const q=($('#marketSearch')?.value||'').toLowerCase(),cat=$('#marketCat')?.value||'';const rows=state.items.filter(x=>(!q||String(x.name).toLowerCase().includes(q))&&(!cat||x.category===cat));$('#marketMeta').textContent=rows.length+' objetos · P2P/Sequence';host.innerHTML=table(['Objeto','Categoría','Floor','Mejor oferta','Último','Seguimiento'],rows.map(x=>[esc(x.name),esc(x.category||'—'),fmt(x.floor),fmt(x.bestOffer),fmt(x.latest),'<button class="pill" data-watch="'+esc(x.key||x.name)+'">'+(state.watch.has(x.key||x.name)?'Quitar':'Seguir')+'</button>']));host.querySelectorAll('[data-watch]').forEach(b=>b.onclick=()=>{let k=b.dataset.watch;state.watch.has(k)?state.watch.delete(k):state.watch.add(k);localStorage.sfl_watch=JSON.stringify([...state.watch]);renderMarketRows()});}
function renderCrops(){
 let list=crops.filter(c=>!$('#cropGroup').value||c[1]===$('#cropGroup').value).sort((a,b)=>a[0].localeCompare(b[0]));
 $('#cropRows').innerHTML=table(['Cultivo','Grupo','Tiempo','Beneficio/24h','Beneficio/h','Ganancia bruta por recolección','Auditar'],list.map(c=>[
  esc(c[0]),c[1],c[2]+' s','Pendiente','Pendiente','Pendiente',
  '<button class="pill" data-crop="'+esc(c[0])+'">Ver fórmula</button>'
 ]));
 $('#cropRows').querySelectorAll('[data-crop]').forEach(b=>b.onclick=()=>{
  let c=crops.find(x=>x[0]===b.dataset.crop),cycles=Math.floor(86400/c[2]),p=price(c[0]);
  audit('Cultivos',c[0],
   ['Tiempo de crecimiento: '+c[2]+' s','Ventana de cálculo: 86400 s','Precio P2P/unidad: '+(p==null?'no disponible':fmt(p)+' FLOWER'),'Unidades obtenidas por cosecha: no confirmadas','Coste de semilla por ciclo: no confirmado'],
   [
    'Cosechas completas/24h = floor(86400 / '+c[2]+') = '+cycles,
    'Ganancia bruta por recolección = unidades reales por cosecha × precio P2P/unidad.',
    'Beneficio/24h = cosechas completas × (ganancia bruta por recolección − coste de semilla por ciclo).',
    'Beneficio/h = beneficio/24h ÷ 24.',
    'Se asume replantación inmediata tras cada cosecha; solo se cuentan ciclos completos.'
   ],
   'Beneficio/24h: pendiente · Beneficio/h: pendiente · Ganancia bruta/recolección: pendiente',
   [
    'Falta confirmar las unidades reales obtenidas por cosecha.',
    'Falta el coste P2P de la semilla por ciclo.',
    ...(p==null?['No hay precio P2P disponible para este cultivo.']:[])
   ]
  );
  alert('Auditoría guardada. Los beneficios quedan pendientes hasta disponer de rendimiento por cosecha y coste de semilla.');
 });
}
function renderMaterials(){
 const fullCost=m=>{
  const inputs=m[6];
  if(!inputs.length)return 0;
  const values=inputs.map(([name,q])=>{const p=price(name);return p==null?null:p*q});
  return values.some(v=>v==null)?null:values.reduce((x,y)=>x+y,0);
 };
 const rows=materials.map(m=>{
  const [n,sec,mul,nodes,tool,coins,inputs,stock,restock]=m;
  const cycles=sec?Math.floor(86400/sec):null;
  const qty=cycles!=null&&mul!=null&&nodes!=null?cycles*mul*nodes:null;
  const p=price(n),cost=fullCost(m);
  const unitNet=p!=null&&state.fee!=null?p*(1-state.fee):null;
  const stockGain=unitNet!=null&&cost!=null?(unitNet-cost)*stock:null;
  const dailyGain=qty!=null&&unitNet!=null&&cost!=null?(unitNet-cost)*qty:null;
  return [n,sec?sec+' s':'Pendiente',cycles??'—',qty??'Pendiente',money(p),money(cost),stockGain==null?'Pendiente':money(stockGain),dailyGain==null?'Pendiente':money(dailyGain),tool+' · '+coins+' Coins',stock+' · +'+restock,'<button class="pill" data-mat="'+n+'">Auditar</button>'];
 });
 $('#materialRows').innerHTML=table(['Material','Tiempo','Ciclos/24h','Unidades/24h','P2P/unidad','Coste completo/nodo (FLOWER)','Ganancia stock tienda (FLOWER)','Ganancia/24h (FLOWER)','Herramienta','Stock tienda',''],rows);
 $('#materialRows').querySelectorAll('[data-mat]').forEach(btn=>btn.onclick=()=>{
  const m=materials.find(x=>x[0]===btn.dataset.mat),cycles=m[1]?Math.floor(86400/m[1]):null;
  const qty=cycles!=null&&m[2]!=null&&m[3]!=null?cycles*m[2]*m[3]:null;
  const p=price(m[0]),cost=fullCost(m),unitNet=p!=null&&state.fee!=null?p*(1-state.fee):null;
  const stockGain=unitNet!=null&&cost!=null?(unitNet-cost)*m[7]:null;
  const dailyGain=qty!=null&&unitNet!=null&&cost!=null?(unitNet-cost)*qty:null;
  const warnings=[];
  if(p==null)warnings.push('Precio P2P no disponible.');
  if(cost==null)warnings.push('Falta al menos un precio P2P de los ingredientes del coste completo del nodo.');
  if(qty==null)warnings.push('Rendimiento de nodos/unidades por ciclo pendiente; no se calcula ganancia diaria.');
  audit('Materiales',m[0],['Tiempo por ciclo: '+m[1]+' s','Stock tienda: '+m[7],'Reposición: '+m[8]+'/día','Precio P2P unidad: '+p,'Coste completo por nodo (FLOWER): '+cost],['Ciclos completos/24h = floor(86400 / '+m[1]+') = '+cycles,'Unidades/24h = ciclos × rendimiento por ciclo × nodos = '+qty,'Ganancia neta/unidad = precio P2P × (1 − comisión) − coste completo del nodo = '+(unitNet==null||cost==null?'pendiente':unitNet-cost),'Ganancia stock tienda = ganancia neta/unidad × stock = '+stockGain,'Ganancia/24h = ganancia neta/unidad × unidades/24h = '+dailyGain], 'Stock tienda: '+(stockGain==null?'pendiente':money(stockGain))+' · Ganancia/24h: '+(dailyGain==null?'pendiente':money(dailyGain)),warnings);
  alert('Auditoría guardada.');
 });
}
function renderAnimals(){
 const modeLabel=state.animalFeedMode==='favorite'?'Comida favorita':'Comida más rentable';
 $('#animalRows').innerHTML=animalData.map(a=>{
  let levelRows=[],xpTotal=0,costTotal=0;
  a.stages.forEach(st=>{
   const [range,xp,stageCum,food,stageCost,production]=st;
   const match=range.match(/^(\\d+)→(\\d+)$/),from=Number(match[1]),to=Number(match[2]),count=to-from;
   const xpEach=xp/count,costEach=stageCost/count;
   for(let level=from+1;level<=to;level++){
    xpTotal+=xpEach;costTotal+=costEach;
    levelRows.push([String(level),fmt(xpEach),fmt(xpTotal),esc(food),money(costEach),esc(production)]);
   }
  });
  const balance=a.output-a.feed;
  const summary='<p>Comida 0→15: <b>'+money(a.feed)+'</b> · Producción de referencia: <b>'+money(a.output)+'</b> · Balance: <b>'+money(balance)+'</b></p>';
  const chooser='<label class="field">Criterio de alimentación<select data-feed-mode="'+esc(a.name)+'"><option value="favorite" '+(state.animalFeedMode==='favorite'?'selected':'')+'>Comida favorita</option><option value="profitable" '+(state.animalFeedMode==='profitable'?'selected':'')+'>Comida más rentable</option></select></label>';
  const note=state.animalFeedMode==='favorite'
   ?'<p class="muted">Se muestran las comidas favoritas de cada tramo. XP y coste se distribuyen uniformemente dentro del tramo para representar cada nivel; la producción conserva el rango de referencia del tramo.</p>'
   :'<p class="muted">La comparación de rentabilidad queda pendiente de las recetas y cantidades por ración de cada alimento y de sus precios P2P. No se elige un alimento ganador sin esos datos.</p>';
  const rows=levelRows.map(r=>[...r.slice(0,3),state.animalFeedMode==='favorite'?r[3]:'Pendiente de comparar P2P',r[4],r[5]]);
  return card(a.name+' · '+a.building,'<p>Desbloqueo nivel '+a.level+' · Compra '+a.coins+' Coins · Ración ×'+a.ration+'</p>'+summary+'<p>'+esc(a.items)+' · Bucle nivel 15: '+a.xp+' XP</p>'+chooser+note+table(['Nivel','XP del nivel','XP acumulada','Alimentación','Coste FLOWER','Producción de referencia'],rows)+'<p><b>Balance de referencia 0→15:</b> '+(balance>=0?'ganancia ':'pérdida ')+money(Math.abs(balance))+'</p><button class="pill" data-animal="'+esc(a.name)+'">Auditar progresión completa</button>');
 }).join('');
 $('#animalRows').querySelectorAll('[data-feed-mode]').forEach(x=>x.onchange=()=>{state.animalFeedMode=x.value;renderAnimals()});
 $('#animalRows').querySelectorAll('[data-animal]').forEach(b=>b.onclick=()=>{
  const a=animalData.find(x=>x.name===b.dataset.animal),steps=[],inputs=[];
  let level=0,totalXp=0,totalCost=0;
  a.stages.forEach(st=>{
   const [range,xp,stageCum,food,stageCost,production]=st;
   const match=range.match(/^(\\d+)→(\\d+)$/),from=Number(match[1]),to=Number(match[2]),count=to-from;
   for(let n=from+1;n<=to;n++){
    level++;const xpEach=xp/count,costEach=stageCost/count;totalXp+=xpEach;totalCost+=costEach;
    inputs.push('Nivel '+n+': '+food+'; '+fmt(xpEach)+' XP; '+money(costEach));
    steps.push('Nivel '+n+' · XP acumulada '+fmt(totalXp)+' · coste acumulado '+money(totalCost)+' · producción de referencia del tramo '+production);
   }
  });
  audit('Animales',a.name+' · niveles 1–15 · '+modeLabel,inputs,steps,'Comida 0→15: '+money(totalCost)+' · Producción de referencia: '+money(a.output)+' · Balance: '+money(a.output-totalCost),['XP y coste por nivel prorrateados uniformemente dentro de cada tramo original.','La producción se conoce por tramo, no por nivel individual.','La opción de comida más rentable requiere recetas/cantidades de ración y precios P2P de todos los alimentos.']);
  alert('Auditoría de los 15 niveles guardada.');
 });
}
function renderAlarms(){let m=$('#alarmMarket').value;$('#alarmRows').innerHTML=state.alarms.filter(a=>a.market===m).map(a=>'<div class="card"><label><input type="checkbox" data-toggle="'+a.id+'" '+(a.enabled?'checked':'')+'> '+esc(a.item)+' · '+(a.kind==='buy'?'Compra ≤':'Venta ≥')+' '+fmt(a.target)+'</label> <button class="pill" data-del="'+a.id+'">Eliminar</button></div>').join('')||'<p>No hay alarmas para este mercado.</p>';$('#alarmMarket').onchange=renderAlarms;$('#alarmRows').querySelectorAll('[data-toggle]').forEach(x=>x.onchange=()=>{let a=state.alarms.find(y=>y.id===x.dataset.toggle);a.enabled=x.checked;saveAlarms()});$('#alarmRows').querySelectorAll('[data-del]').forEach(x=>x.onclick=()=>{state.alarms=state.alarms.filter(y=>y.id!==x.dataset.del);saveAlarms();renderAlarms()});}
function saveAlarms(){localStorage.sfl_alarms=JSON.stringify(state.alarms)}
function renderAudit(){let h=$('#auditRows');if(!h)return;h.innerHTML=state.audit.map((a,i)=>'<details class="card"><summary>'+esc(a.at)+' · '+esc(a.module)+' · '+esc(a.title)+' · '+a.status+'</summary><p><b>Entradas</b><br>'+a.inputs.map(esc).join('<br>')+'</p><p><b>Pasos</b><br>'+a.steps.map(esc).join('<br>')+'</p><p><b>Resultado</b><br>'+esc(a.result)+'</p><p><b>Advertencias</b><br>'+a.warnings.map(esc).join('<br>')+'</p></details>').join('')||'<p>Sin registros.</p>'}
async function connectFarm(){const id=$('#farmId').value.trim(),key=$('#communityKey')?.value.trim()||sessionStorage.getItem('sfl_community_key')||'';if(!id){alert('Introduce tu Farm ID.');return}if(!key.startsWith('sfl.')){alert('Introduce tu Community API key (empieza por sfl.).');return}sessionStorage.setItem('sfl_community_key',key);$('#farmStatus').textContent='Consultando directamente la Community API oficial…';try{let r=await fetch(COMMUNITY+'/community/farms/'+encodeURIComponent(id),{headers:{'x-api-key':key,Accept:'application/json'},cache:'no-store'});if(!r.ok)throw Error('Community API HTTP '+r.status);let d=await r.json(),f=d.farm||d;if(!Object.keys(f).length)throw Error('Respuesta sin datos de granja');state.farm=d;localStorage.sfl_farm_id=id;let island=f.island?.type,base={basic:1,spring:.55,desert:.25,volcano:.15,swamp:.15,spooky:.15,crystal:.15,galaxy:.15,marble:.15}[island];let vip=(Number(f.vip?.expiresAt)||0)>Date.now();state.fee=base==null?null:Math.max(0,(vip?base*.5:base));$('#farmStatus').textContent='Granja conectada · '+(f.username||'#'+id);renderFarmDetails();audit('Granja','Conexión de perfil',['Farm ID: '+id],['GET /v1/farm/'+id,'Isla: '+island,'VIP activo: '+vip],'Perfil cargado; comisión estimada '+(state.fee==null?'pendiente':fmt(state.fee*100)+'%'),state.fee==null?['No se pudo determinar la isla y la comisión.']:[]);}catch(e){$('#farmStatus').textContent='Error: '+e.message}}
function renderFarmDetails(){let f=state.farm?.farm||state.farm;if(!f)return;let inv=f.inventory||{},entries=Object.entries(inv).map(([n,v])=>[n,typeof v==='object'?(v.amount??v.quantity??v.value??0):v]);$('#farmDetails').innerHTML='<p>Isla: '+esc(f.island?.type||'—')+' · Estación: '+esc(f.season?.name||f.season||'—')+' · Comisión estimada: '+(state.fee==null?'—':fmt(state.fee*100)+'%')+'</p>'+table(['Inventario','Cantidad','P2P unitario','Valor bruto'],entries.map(([n,q])=>[esc(n),fmt(Number(q)),money(price(n)),money(price(n)==null?null:Number(q)*price(n))]));}
function renderWorkshop(tab){let h=$('#workshopBody');if(!h)return;let f=state.farm?.farm||state.farm;h.innerHTML=tab==='map'?card('Estado de isla',f?'Perfil conectado · '+esc(f.island?.type||'isla sin identificar')+' · '+esc(f.season?.name||f.season||'estación sin dato'):'Conecta tu granja para mostrar sus capas.')+card('Capas','<p>Cultivos, frutas, flores, árboles, piedra, hierro, oro, crimstone, sunstone, petróleo, colmenas y trampas.</p><p>El perfil solo permite dibujar posiciones si incluye coordenadas fiables.</p>'):tab==='inventory'?card('Inventario P2P','<p>Valoración con precios P2P. Sin precio o comisión, el valor neto queda pendiente.</p>'+btn('Guardar foto de inventario','snapshot')+'<div id="inventoryCompare"></div>'):tab==='progress'?card('Facción y capítulo','<div class="grid">'+field('Marks actuales','marksNow','0')+field('Marks/día','marksDay','0')+field('Días','marksDays','7')+field('Objetivo','marksGoal','0')+field('Tickets actuales','ticketsNow','0')+field('Tickets/semana','ticketsWeek','0')+field('Puntos del pase','passPoints','0')+'</div>'+btn('Calcular proyección','progressCalc')+'<div id="progressResult"></div>'):card('Laboratorio de escenarios','<p>Escenarios aislados de la granja original. Los multiplicadores desconocidos no se presuponen.</p><div class="grid">'+field('Ganancia base/24h','baseProfit','0')+field('Multiplicador total','boostMultiplier','1.0')+field('Coste mejora','boostCost','0')+'</div>'+btn('Calcular escenario','scenarioCalc')+'<div id="scenarioResult"></div>'+card('Nodos T1/T2/T3','4 T1 → 1 T2 (+0,5/cosecha); 4 T2 → 1 T3 (+2,5/cosecha), según la referencia.')+card('Aging Shed','Introduce espacios, horas por tanda y probabilidad/valor de resultado cuando tengas datos confirmados.')+card('Restock con gemas','Las gemas se mantienen separadas de FLOWER.'));h.querySelectorAll('[data-action]').forEach(b=>b.onclick=()=>actions(b.dataset.action));h.querySelectorAll('[data-tab]').forEach(b=>b.onclick=()=>renderWorkshop(b.dataset.tab));if(tab==='inventory'&&f){let inv=f.inventory||{},now=Object.fromEntries(Object.entries(inv).map(([n,v])=>[n,Number(typeof v==='object'?(v.amount??v.quantity??v.value):v)||0]));let old=state.snapshot;if(old){$('#inventoryCompare').innerHTML=table(['Objeto','Antes','Ahora','Cambio'],[...new Set([...Object.keys(old),...Object.keys(now)])].map(n=>[esc(n),fmt(old[n]||0),fmt(now[n]||0),fmt((now[n]||0)-(old[n]||0))]));}}}
function actions(a){if(a==='farm')connectFarm();if(a==='refresh')loadMarket();if(a==='flipCalc'){let invest=num($('#invest').value),buy=num($('#buyUnit').value),sell=num($('#sellUnit').value);if(!(invest>0&&buy>0)){alert('Introduce inversión y precio de compra válidos.');return}if(state.fee==null){$('#calcResult').textContent='Conecta la granja para aplicar la comisión real.';return}let qty=invest/buy,min=buy/(1-state.fee),gross=sell>0?qty*sell:null,net=gross==null?null:gross*(1-state.fee),profit=net==null?null:net-invest;let steps=['Comisión: '+fmt(state.fee*100)+'%','Cantidad = inversión / compra = '+fmt(invest)+' / '+fmt(buy)+' = '+fmt(qty),'Precio mínimo = compra / (1 − comisión) = '+fmt(min),...(gross==null?[]:['Venta bruta = '+fmt(gross),'Venta neta = '+fmt(net),'Beneficio = '+fmt(profit),'ROI = '+fmt(profit/invest*100)+'%'])];$('#calcResult').textContent=steps.join('\n');audit('Calculadoras','Compra y reventa',['Inversión '+invest,'Compra '+buy,'Venta '+sell,'Comisión '+state.fee],steps, 'Cantidad '+fmt(qty)+' · Precio mínimo '+fmt(min)+' · Beneficio '+money(profit));}
if(a==='addAlarm'){let market=$('#alarmMarket').value,item=$('#alarmItem').value,buy=num($('#buyPrice').value),sell=num($('#sellPrice').value);if(!(buy>0||sell>0)){alert('Indica al menos un precio objetivo.');return}for(let [kind,target] of [['buy',buy],['sell',sell]])if(target>0)state.alarms.push({id:crypto.randomUUID(),market,item,kind,target,enabled:true});saveAlarms();renderAlarms();}
if(a==='recipeCalc'){let n=$('#recipeProduct').value,units=num($('#recipeUnits').value),cost=num($('#recipeCost').value),p=price(n),net=p!=null&&state.fee!=null&&units!=null?units*p*(1-state.fee):null,profit=net!=null&&cost!=null?net-cost:null;$('#recipeResult').textContent='P2P/unidad '+fmt(p)+' · Venta neta '+money(net)+' · Coste '+money(cost)+' · Resultado '+money(profit);audit('Inventario','Receta manual '+n,['Unidades '+units,'Precio P2P '+p,'Coste '+cost],['Venta neta = unidades × P2P × (1 − comisión) = '+fmt(net),'Resultado = venta neta − coste = '+fmt(profit)],'Resultado '+money(profit),[...(p==null?['Sin precio P2P']:[]),...(cost==null?['Falta coste']:[]),...(state.fee==null?['Falta comisión de granja']:[])]);}
if(a==='clearAudit'){if(confirm('¿Borrar el historial de auditoría?')){state.audit=[];localStorage.sfl_audit='[]';renderAudit()}}
if(a==='snapshot'){let f=state.farm?.farm||state.farm;if(!f)return;let inv=f.inventory||{};state.snapshot=Object.fromEntries(Object.entries(inv).map(([n,v])=>[n,Number(typeof v==='object'?(v.amount??v.quantity??v.value):v)||0]));localStorage.sfl_snapshot=JSON.stringify(state.snapshot);alert('Foto de inventario guardada en este navegador.');renderWorkshop('inventory')}
if(a==='progressCalc'){let n=num($('#marksNow').value)||0,d=num($('#marksDay').value)||0,days=num($('#marksDays').value)||0,g=num($('#marksGoal').value)||0,t=(num($('#ticketsNow').value)||0)+(num($('#ticketsWeek').value)||0),p=num($('#passPoints').value)||0,est=n+d*days;$('#progressResult').textContent='Marks proyectados = '+fmt(n)+' + '+fmt(d)+' × '+fmt(days)+' = '+fmt(est)+(g?' · '+(est>=g?'Objetivo alcanzable':'Faltan '+fmt(g-est)):'')+' · Tickets '+fmt(t)+' · Puntos del pase '+fmt(p);audit('Progreso','Proyección de marks',[n,d,days,g].join(' · '),['Marks = actuales + marks/día × días = '+fmt(est)],'Marks '+fmt(est)+'; tickets '+fmt(t)+'; pase '+fmt(p));}
if(a==='scenarioCalc'){let base=num($('#baseProfit').value),mult=num($('#boostMultiplier').value),cost=num($('#boostCost').value)||0,after=base!=null&&mult!=null?base*mult-cost:null;$('#scenarioResult').textContent='Resultado escenario = base × multiplicador − coste = '+fmt(base)+' × '+fmt(mult)+' − '+fmt(cost)+' = '+money(after);audit('Laboratorio','Escenario de mejoras',['Base '+base,'Multiplicador '+mult,'Coste '+cost],['Resultado = base × multiplicador − coste = '+fmt(after)],money(after),base==null||mult==null?['Faltan entradas']:[]);}
}
document.addEventListener('click',e=>{let b=e.target.closest('[data-action]');if(b)actions(b.dataset.action);let go=e.target.closest('[data-page]');if(go){state.page=go.dataset.page;render()}let tab=e.target.closest('[data-tab]');if(tab)renderWorkshop(tab.dataset.tab)});
async function init(){$('#status').textContent='Fuentes directas configuradas · Community API / sfl.world';await loadMarket();let id=localStorage.sfl_farm_id;if(id){state.page='inicio';render();$('#farmId').value=id;connectFarm();}render();}
init();

/* ===== Catálogo completo de secciones y segunda capa funcional ===== */
const EXTRA_GROUPS=[
 {title:'TU GRANJA',items:[
  ['resumen','Resumen','Valor de granja, actividad y accesos rápidos',true],
  ['guia','Guía BETA','Progreso y próximos objetivos',true],
  ['mapa','Mapa','Capas y distribución de la isla',true],
  ['mis-animales','Animales y mascotas','Alimentación, XP y producción',true],
  ['entregas','Entregas','Pedidos de tu granja y coste de oportunidad',true],
  ['excavacion','Excavación','Solver de pistas del desierto y la cueva',true],
  ['capitulo','Capítulo','Tickets y progreso',true],
  ['produccion','Producción','Cosechas y rentabilidad continua en 24 h',true],
  ['aging','Aging Shed','Cebos, fermentación y especias',true],
  ['facciones','Facciones','Marks, rango y tienda de Eldric',true],
  ['inventario','Inventario','Valoración P2P y cambios de inventario',true],
  ['simulador','Simulador','Skills, NFTs, ropa y mejoras',true],
  ['skills','Skills','Planificador de habilidades',true]
 ]},
 {title:'EL JUEGO',items:[
  ['eventos','Eventos','Eventos y bonificaciones activas',false],['animales','Animales','Comida, coste y producción',false],
  ['cocina','Cocina','Recetas, tiempo, XP y costes',false],['cofres','Cofres','Probabilidades y valor esperado',false],
  ['coleccionables','Coleccionables','NFTs, boosts y precios P2P',false],['conversor','Conversor de monedas','Conversión de unidades',false],
  ['crafteo','Crafteo','Recetas e ingredientes por casilla',false],['edificios','Edificios','Costes, requisitos y mejoras',false],
  ['npc','Entregas de NPCs','Pedidos y recompensas',false],['estadisticas','Estadísticas','Catálogo y cantidades',false],
  ['expansiones','Expansiones','Requisitos y costes de tierra',false],['flores','Flores','Semillas, temporadas y cruces',false],
  ['mascotas','Mascotas','Comida, energía y XP',false],['mercado','Mercado','Precios P2P e historial',false],
  ['pumpkin','Misiones de Pumpkin Pete','Pedidos y progreso',false],['bumpkin','Nivel Bumpkin','XP, niveles y skills',false],
  ['nodos','Nodos de recursos','Herramientas, stock y rendimiento',false],['novedades','Novedades','Cambios del juego',false],
  ['pesca','Pesca','Peces, cebos, temporadas y boosts',false],['subastas','Subastas','Calendario y seguimiento',false],
  ['tiendas','Tiendas','Stock y reposición',false],['videos','Vídeos','Guías y tutoriales',false]
 ]},
 {title:'HERRAMIENTAS ALARMASFL',items:[
  ['alarmas','Alarmas','Límites de compra y venta',false],['calculadoras','Calculadoras','Compra, reventa y recetas',false],['depuracion','Auditoría','Entradas, fórmulas y resultados',false]
 ]}
];
const EXTRA_PAGE_INFO=Object.fromEntries(EXTRA_GROUPS.flatMap(g=>g.items).map(p=>[p[0],p]));
const EXTRA_DATA_KEY='sfl_reference_sections_v1';
const EXTRA_SECTIONS=getLocalExtra(EXTRA_DATA_KEY,{});
function getLocalExtra(k,f){try{return JSON.parse(localStorage.getItem(k))??f}catch{return f}}
function setLocalExtra(){localStorage.setItem(EXTRA_DATA_KEY,JSON.stringify(EXTRA_SECTIONS))}
function extraEscape(v){return String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]))}
function extraStyles(){
 if(document.getElementById('sfl-extra-style'))return;
 const css=[
 '.side{overflow-y:auto}.nav{display:block}.nav-group{margin:10px 0}.nav-group summary{padding:8px 10px;color:var(--gold);font-size:10px;font-weight:800;letter-spacing:.1em;cursor:pointer;list-style:none}.nav-group summary::-webkit-details-marker{display:none}.nav-group button{display:block;width:100%;text-align:left;padding:8px 10px;font-size:13px}.nav-group button.active{background:#2d4431;color:#fff;border-left:3px solid var(--green)}',
 '.nav-search{width:100%;margin:4px 0 10px}.main{max-width:1600px}.top{position:sticky;top:0;z-index:5;padding:10px 0;background:var(--bg)}.page-intro{color:var(--muted);max-width:950px;margin:0 0 16px}.grid.auto{grid-template-columns:repeat(auto-fit,minmax(180px,1fr))}',
 '.field{display:inline-flex;flex-direction:column;gap:5px;margin:4px 8px 4px 0;color:var(--muted);font-size:12px}.field input,.field select{min-width:150px}.two-col{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:14px}.page-actions{display:flex;flex-wrap:wrap;gap:8px;margin:12px 0}.status-chip{display:inline-block;border:1px solid var(--line);border-radius:18px;padding:3px 9px;font-size:11px;color:var(--muted)}',
 '.board{display:grid;gap:5px;max-width:560px;margin:12px 0}.board button{min-width:0;min-height:44px;padding:4px;background:var(--panel2);border:1px solid var(--line);border-radius:6px;color:var(--text)}.board [data-state=crab]{background:#604938}.board [data-state=sand]{background:#6b603e}.board [data-state=treasure]{background:#8a7139}.board [data-state=dug]{background:#254b34}',
 '.pending{border-left:2px solid var(--gold);padding-left:10px;color:var(--muted)}.muted.small{font-size:11px}.nav-group[hidden]{display:none}@media(max-width:900px){.side{max-height:45vh;position:relative}.nav-group{display:inline-block;vertical-align:top;width:49%}.top{position:static}.two-col{grid-template-columns:1fr}}@media(max-width:480px){.nav-group{width:100%}.field{width:100%}.field input,.field select{width:100%}}'
 ].join('');
 const st=document.createElement('style');st.id='sfl-extra-style';st.textContent=css;document.head.appendChild(st);
}
function extraNav(){
 const nav=document.getElementById('nav');if(!nav)return;
 nav.innerHTML='<input class="nav-search" id="extraNavSearch" placeholder="Buscar sección…">';
 EXTRA_GROUPS.forEach((g,i)=>{
  const d=document.createElement('details');d.className='nav-group';d.open=i<2;
  d.innerHTML='<summary>'+g.title+'</summary>'+g.items.map(p=>'<button type="button" data-page="'+p[0]+'">'+p[1]+'</button>').join('');
  nav.appendChild(d);
 });
 const search=document.getElementById('extraNavSearch');
 search.addEventListener('input',()=>{
  const q=search.value.trim().toLowerCase();
  document.querySelectorAll('.nav-group').forEach(g=>{
   let count=0;g.querySelectorAll('button[data-page]').forEach(b=>{
    const p=EXTRA_PAGE_INFO[b.dataset.page],show=!q||(p[1]+' '+p[2]).toLowerCase().includes(q);b.hidden=!show;if(show)count++;
   });g.hidden=count===0;if(q&&count)g.open=true;
  });
 });
}
function extraCard(title,body,meta=''){return '<article class="card">'+(meta?'<div class="metric-label">'+meta+'</div>':'')+'<h2>'+title+'</h2>'+body+'</article>'}
function extraField(label,id,placeholder='',value=''){return '<label class="field">'+label+'<input id="'+id+'" placeholder="'+placeholder+'" value="'+extraEscape(value)+'"></label>'}
function extraBtn(label,action,cls='action'){return '<button type="button" class="'+cls+'" data-extra-action="'+action+'">'+label+'</button>'}
function extraTable(headers,rows){return '<div class="table-wrap"><table><thead><tr>'+headers.map(h=>'<th>'+h+'</th>').join('')+'</tr></thead><tbody>'+(rows.length?rows.map(r=>'<tr>'+r.map(v=>'<td>'+v+'</td>').join('')+'</tr>').join(''):'<tr><td colspan="'+headers.length+'" class="muted">Sin datos.</td></tr>')+'</tbody></table></div>'}
function extraIntro(id){const p=EXTRA_PAGE_INFO[id];return '<p class="page-intro">'+extraEscape(p?p[2]:'Herramienta Sunflower Land')+'. Los datos no confirmados aparecen como pendientes; no se sustituyen por valores NPC.</p>'}
function extraGeneric(id){
 const descriptions={
 eventos:'Calendario, modificadores y eventos temporales del juego. Añade anuncios confirmados y consulta su vigencia.',
 cocina:'Recetas por edificio, cantidades, tiempos, XP y coste completo de ingredientes. Los boosts se aplican por separado.',
 cofres:'Calcula coste esperado y retorno con probabilidades verificadas de cada recompensa.',
 coleccionables:'Compara precio de compra P2P, boost diario y tiempo de recuperación.',
 conversor:'Conversor de cantidades. No se mezcla la conversión de monedas con precios de venta NPC.',
 crafteo:'Guarda la receta, la cantidad de cada ingrediente y su posición cuando la forma importa.',
 edificios:'Requisitos, coste de construcción y mejoras de cada edificio.',
 npc:'Registra los pedidos de NPC; valora el coste de oportunidad usando P2P, nunca el precio de venta NPC.',
 estadisticas:'Explora conteos del catálogo importado, agrupados por tipo y categoría.',
 expansiones:'Planifica requisitos por expansión y separa FLOWER, Coins y materiales.',
 flores:'Guarda semillas, estación, duración y reglas de cruce.',
 mascotas:'Registra comida, energía, XP y boosts de cada mascota.',
 pumpkin:'Registra misiones, objetos requeridos y estado de progreso.',
 bumpkin:'Calcula progreso con XP actual y XP diaria; tablas de XP por nivel pendientes de importar.',
 novedades:'Bitácora manual de cambios de juego y enlaces a anuncios oficiales.',
 pesca:'Registra especies, temporada, cebo, boosts, XP y coste de intentos.',
 subastas:'Calendario local y recordatorios de subastas.',
 tiendas:'Stock actual y reposición por día para herramientas y materiales.',
 videos:'Guarda enlaces de tutoriales y su tema.'
 };
 const rows=EXTRA_SECTIONS[id]||[];
 return extraCard(EXTRA_PAGE_INFO[id]?.[1]||'Módulo', '<p>'+extraEscape(descriptions[id]||'Registros y herramienta de referencia del juego.')+'</p>'+
 '<div class="toolbar">'+extraField('Elemento','entryName','Nombre del objeto')+extraField('Dato / detalle','entryValue','Cantidad, receta, efecto o nota')+extraBtn('Guardar registro','entryAdd')+
 '<input id="entrySearch" placeholder="Filtrar registros…"></div>'+
 '<p class="muted small">Los datos capturados aquí son locales y manuales. No se consideran valores oficiales ni entran en cálculos P2P hasta verificarlos.</p>'+
 '<div id="entryRows">'+extraTable(['Elemento','Dato / detalle',''],rows.map((x,i)=>[extraEscape(x.name),extraEscape(x.value),'<button class="pill" data-entry-delete="'+i+'">Eliminar</button>']))+'</div>'+
 '<div class="page-actions">'+extraBtn('Exportar JSON','entryExport','pill')+extraBtn('Importar JSON','entryImport','pill')+'<input id="entryFile" type="file" accept="application/json,.json" hidden></div>');
}
function extraDigging(){
 const rows=Number(state.digRows)||5,cols=Number(state.digCols)||5,board=state.digBoard||Array(rows*cols).fill('unknown');
 const mark={unknown:'?',crab:'🦀',sand:'🟨',treasure:'💎',dug:'·'};
 return extraCard('Solver de excavación','<p>Regla confirmada: una casilla de cangrejo tiene al menos un tesoro entre sus cuatro vecinas ortogonales; una casilla de arena no tiene ningún tesoro entre esas cuatro. Las diagonales no cuentan.</p>'+
 extraField('Filas','digRows','5',rows)+extraField('Columnas','digCols','5',cols)+
 '<label class="field">Marcar como<select id="digTool"><option value="crab">Cangrejo</option><option value="sand">Arena</option><option value="treasure">Tesoro hallado</option><option value="dug">Cavada vacía</option><option value="unknown">Desconocida</option></select></label>'+
 extraBtn('Crear tablero','digResize','pill')+'<div class="board" id="extraDigBoard" style="grid-template-columns:repeat('+cols+',minmax(0,1fr))">'+Array(rows*cols).fill(0).map((_,i)=>'<button type="button" data-dig="'+i+'" data-state="'+(board[i]||'unknown')+'">'+mark[board[i]||'unknown']+'</button>').join('')+'</div>'+
 '<div class="page-actions">'+extraBtn('Analizar pistas','digSolve')+extraBtn('Limpiar','digClear','pill')+'</div><div id="digResult"></div>');
}
function extraContent(id){
 switch(id){
 case'resumen':
  return '<div class="grid auto">'+[['Estado de granja',state.farm?'Conectada':'Sin conectar'],['Objetos de mercado',state.items.length],['Alarmas activas',state.alarms.filter(x=>x.enabled).length],['Auditorías',state.audit.length]].map(x=>'<div class="card"><div class="metric-label">'+x[0]+'</div><div class="metric">'+x[1]+'</div></div>').join('')+'</div>'+
  extraCard('Conectar granja','<p>Solo lectura. No se conecta ninguna wallet.</p>'+extraField('Farm ID','farmId','ID de granja',localStorage.getItem('sfl_farm_id')||'')+extraField('Community API key','communityKey','sfl.…',sessionStorage.getItem('sfl_community_key')||'')+extraField('Comisión P2P (%)','feePercent','Manual, solo si la conoces',state.fee==null?'':fmt(state.fee*100))+extraBtn('Conectar granja','farm')+' <span id="farmMessage" class="muted"></span>')+
  extraCard('Accesos rápidos',['mercado','produccion','mis-animales','nodos','excavacion','simulador'].map(k=>extraBtn(EXTRA_PAGE_INFO[k][1],'go:'+k,'pill')).join(' '));
 case'mapa':
  const f=state.farm?.farm||state.farm;
  return extraCard('Mapa de la isla',f?'<p>Isla: '+extraEscape(f.island?.type||'sin dato')+' · Estación: '+extraEscape(f.season?.name||f.season||'sin dato')+'</p><div class="note">No se dibujan objetos con coordenadas inventadas. Campos recibidos: '+Object.keys(f).map(extraEscape).join(', ')+'</div>':'Conecta la granja para consultar sus datos. La distribución solo se dibujará si la API aporta posiciones fiables.');
 case'guia':
  return extraCard('Tu progreso','<p>Introduce tus objetivos y conserva una lista de tareas. Los requisitos automáticos se activarán al disponer de tablas verificadas.</p>'+extraField('Nivel Bumpkin','guideLevel','Nivel')+extraField('Isla actual','guideIsland','Isla')+extraField('Próxima expansión','guideExpansion','Meta')+extraField('Objetivo principal','guideGoal','Objetivo')+extraBtn('Guardar progreso','saveGuide')+'<div id="guideChecklist"></div>');
 case'mis-animales':case'animales':
  return extraCard(id==='mis-animales'?'Animales de tu granja':'Animales · alimentación, coste y producción','<p>Comida reconocida: Kernel Blend, Hay, NutriBarley, Mixed Grain, Slops y escarabajos. Se conservan los datos de progresión aportados; XP y coste se distribuyen por nivel solo como aproximación dentro de cada tramo.</p><label class="field">Comparar<select id="animalFeedMode"><option value="favorite">Comida favorita</option><option value="profitable">Comida más rentable</option></select></label><div id="animalRows"></div>');
 case'produccion':
  return extraCard('Cultivos · 24 horas continuas','<p>Replantación inmediata al cosechar. Los ciclos cuentan solo cosechas completas en 86 400 segundos. No se calcula beneficio sin rendimiento por cosecha y coste de semilla.</p><div class="toolbar"><select id="cropGroup"><option value="">Todos los grupos</option><option>B</option><option>M</option><option>A</option></select><select id="cropSort"><option value="name">Nombre</option><option value="time">Tiempo</option><option value="cycles">Ciclos/24h</option></select><input id="cropSearch" placeholder="Buscar cultivo…"></div><div id="cropRows"></div>');
 case'nodos':
  return extraCard('Nodos y herramientas','<p>Separa valor bruto P2P de coste de receta. El coste de herramienta no se resta por unidad: falta confirmar usos/durabilidad por herramienta.</p><div id="materialRows"></div>');
 case'mercado':
  return extraCard('Mercado','<div class="toolbar"><select id="marketSource"><option value="p2p">Plaza P2P</option><option value="seq">Sequence</option></select><input id="marketSearch" placeholder="Buscar objeto…"><select id="marketCat"><option value="">Todas las categorías</option><option>Recurso</option><option>Coleccionable</option><option>Wearable</option><option>Otro</option></select><button class="action" id="marketRefresh">Actualizar</button></div><p id="marketMeta" class="muted"></p><div id="marketRows"></div>');
 case'inventario':
  return extraCard('Inventario de la granja','<p>Valoración con P2P únicamente. Sin precio disponible, el valor queda pendiente.</p>'+extraBtn('Guardar foto de inventario','snapshot')+'<div id="farmDetails"></div><div id="inventoryCompare"></div>');
 case'excavacion':return extraDigging();
 case'entregas':case'npc':
  return extraCard(id==='entregas'?'Entregas de tu granja':'Pedidos de NPCs','<p>Introduce cantidades y recompensa del pedido. El coste de oportunidad se calcula con cotización P2P si está cargada; no se usan precios NPC como precios de mercado.</p>'+extraField('NPC / pedido','deliveryName','Nombre')+extraField('Objeto','deliveryItem','Nombre exacto')+extraField('Cantidad','deliveryQty','0')+extraField('Recompensa indicada','deliveryReward','Texto del juego')+extraBtn('Evaluar pedido','deliveryCalc')+'<div id="deliveryResult"></div>');
 case'capitulo':
  return extraCard('Seguimiento del capítulo',extraField('Tickets actuales','chapterNow','0')+extraField('Tickets por día','chapterDaily','0')+extraField('Días restantes','chapterDays','0')+extraField('Objetivo','chapterGoal','0')+extraBtn('Proyectar','chapterCalc')+'<div id="chapterResult"></div>');
 case'aging':
  return extraCard('Aging Shed',extraField('Producto','agingProduct','Cebo / pickle / fertilizante')+extraField('Unidades','agingQty','0')+extraField('Coste fabricación FLOWER','agingCost','0')+extraField('Precio P2P/unidad','agingPrice','0')+extraBtn('Calcular lote','agingCalc')+'<div id="agingResult"></div>');
 case'facciones':
  return extraCard('Facciones · marks',extraField('Facción','factionName','Nombre')+extraField('Marks actuales','marksNow','0')+extraField('Marks/día','marksDay','0')+extraField('Objetivo','marksGoal','0')+extraField('Días','marksDays','7')+extraBtn('Calcular progreso','factionCalc')+'<div id="factionResult"></div>');
 case'simulador':case'skills':
  return extraCard(id==='skills'?'Planificador de skills':'Simulador de mejoras',extraField('FLOWER base/día','simBase','0')+extraField('Multiplicador total confirmado','simMultiplier','1')+extraField('Coste de mejora FLOWER','simCost','0')+extraBtn('Calcular ROI','simCalc')+'<div id="simResult"></div>');
 case'alarmas':
  return extraCard('Alarmas de compra y venta','<div class="toolbar"><select id="alarmMarket"><option value="p2p">Plaza P2P</option><option value="seq">Sequence</option></select>'+extraField('Objeto','alarmItem','Pepper')+extraField('Comprar por debajo','buyPrice','FLOWER')+extraField('Vender por encima','sellPrice','FLOWER')+extraBtn('Guardar alarma(s)','addAlarm')+'</div><div id="alarmRows"></div>');
 case'depuracion':
  return extraCard('Auditoría de cálculos','<p>Entradas, fórmulas, valores intermedios, resultados y advertencias.</p>'+extraBtn('Borrar historial','clearAudit','pill')+'<div id="auditRows"></div>');
 case'calculadoras':
  return extraCard('Compra y reventa',extraField('Inversión FLOWER','invest','0')+extraField('Compra/unidad','buyUnit','0')+extraField('Venta/unidad','sellUnit','0')+extraField('Comisión (%)','calcFee','0')+extraBtn('Calcular','flipCalc')+'<div id="calcResult"></div>')+
   extraCard('Coste y venta de receta',extraField('Producto','recipeProduct','Nombre')+extraField('Unidades','recipeUnits','0')+extraField('Coste total','recipeCost','FLOWER')+extraBtn('Calcular receta','recipeCalc')+'<div id="recipeResult"></div>');
 default:return extraGeneric(id);
 }
}
function render(){
 extraStyles();extraNav();
 if(state.page==='inicio')state.page='resumen';
 const main=document.querySelector('.main');
 document.querySelectorAll('.main > .section').forEach(n=>n.remove());
 const host=document.createElement('section');host.id='activePage';host.className='section active';
 host.innerHTML=extraIntro(state.page)+extraContent(state.page);
 main.insertBefore(host,main.querySelector('footer'));
 document.getElementById('title').textContent=EXTRA_PAGE_INFO[state.page]?.[1]||'AlarmaSFL';
 document.querySelectorAll('#nav button[data-page]').forEach(b=>b.classList.toggle('active',b.dataset.page===state.page));
 document.getElementById('status').textContent=state.farm?'Granja conectada · solo lectura':'Herramientas de referencia · sin granja conectada';
 bind();
}
function bind(){
 if(state.page==='produccion'){renderCrops();$('#cropGroup').onchange=renderCrops;$('#cropSort').onchange=renderCrops;$('#cropSearch').oninput=renderCrops;}
 if(state.page==='nodos')renderMaterials();
 if(state.page==='mis-animales'||state.page==='animales'){renderAnimals();$('#animalFeedMode').value=state.animalFeedMode||'favorite';$('#animalFeedMode').onchange=e=>{state.animalFeedMode=e.target.value;render();};}
 if(state.page==='mercado'){state.market=$('#marketSource').value;$('#marketSource').onchange=e=>{state.market=e.target.value;loadMarket();};$('#marketSearch').oninput=renderMarketRows;$('#marketCat').onchange=renderMarketRows;$('#marketRefresh').onclick=loadMarket;loadMarket();}
 if(state.page==='inventario'&&state.farm)renderFarmDetails();
 if(state.page==='alarmas')renderAlarms();
 if(state.page==='depuracion')renderAudit();
 if(state.page==='guia'){const tasks=getLocalExtra('sfl_guide_tasks',[]);$('#guideChecklist').innerHTML=(tasks.length?tasks:['Revisar entregas','Comprobar cultivos','Revisar animales','Revisar nodos','Revisar capítulo']).map((x,i)=>'<label style="display:block;padding:6px"><input type="checkbox" data-task="'+i+'" '+(x.done?'checked':'')+'> '+extraEscape(x.name||x)+'</label>').join('');}
}
function renderMaterials(){
 const costOfRecipe=m=>{if(!m[6].length)return 0;const parts=m[6].map(([name,q])=>{const p=price(name);return p===null?null:p*q;});return parts.some(x=>x===null)?null:parts.reduce((a,b)=>a+b,0);};
 const rows=materials.map(m=>{
  const [name,sec,yieldPerNode,nodes,tool,coins,recipe,stock,restock]=m;
  const cycles=Math.floor(86400/sec),qty=yieldPerNode!==null&&nodes!==null?cycles*yieldPerNode*nodes:null,p=price(name),gross=p!==null&&qty!==null?p*qty:null,cost=costOfRecipe(m);
  return [esc(name),fmt(sec/3600)+' h',cycles,qty===null?'Pendiente':fmt(qty),money(p),money(gross),money(cost),recipe.length?recipe.map(x=>x[1]+' '+x[0]).join(' + '):'Sin receta',esc(tool)+' · '+coins+' Coins',stock+' · +'+restock+'/día'];
 });
 $('#materialRows').innerHTML=table(['Material','Tiempo','Ciclos/24h','Producción/24h','P2P/unidad','Valor bruto/24h','Coste receta declarado','Ingredientes','Herramienta / Coins','Stock / reposición'],rows);
}
function renderCrops(){
 const q=($('#cropSearch')?.value||'').toLowerCase(),g=$('#cropGroup')?.value||'',sort=$('#cropSort')?.value||'name';
 const list=crops.filter(c=>(!q||c[0].toLowerCase().includes(q))&&(!g||c[1]===g));
 list.sort((a,b)=>sort==='time'?a[2]-b[2]:sort==='cycles'?Math.floor(86400/b[2])-Math.floor(86400/a[2]):a[0].localeCompare(b[0]));
 $('#cropRows').innerHTML=table(['Cultivo','Grupo','Tiempo','Cosechas completas/24h','Tiempo sobrante','P2P/unidad','Beneficio/24h','Auditoría'],list.map(c=>{
  const cycles=Math.floor(86400/c[2]),p=price(c[0]);
  return [esc(c[0]),c[1],c[2]+' s',cycles,(86400% c[2])+' s',money(p),'Pendiente','<button class="pill" data-crop="'+esc(c[0])+'">Ver pasos</button>'];
 }));
}
function extraAudit(module,title,inputs,steps,result,warnings=[]){const rec={at:new Date().toISOString(),module,title,inputs,steps,result,warnings,status:warnings.length?'INCOMPLETO':'OK'};state.audit.unshift(rec);state.audit=state.audit.slice(0,250);localStorage.sfl_audit=JSON.stringify(state.audit);renderAudit();}
function extraDigSolve(){
 const r=Number($('#digRows').value),c=Number($('#digCols').value),board=state.digBoard||[];
 if(!(r>0&&c>0&&r*c<=100))return 'Dimensiones incorrectas.';
 const adj=i=>{const y=Math.floor(i/c),x=i%c,a=[];if(y)a.push(i-c);if(y<r-1)a.push(i+c);if(x)a.push(i-1);if(x<c-1)a.push(i+1);return a;};
 const forbidden=new Set(),crabs=[],treasures=new Set(),conflicts=[];
 for(let i=0;i<r*c;i++){if(board[i]==='sand')adj(i).forEach(j=>forbidden.add(j));if(board[i]==='crab')crabs.push(i);if(board[i]==='treasure')treasures.add(i);}
 const candidates=new Set();
 crabs.forEach(i=>{const ns=adj(i);if(ns.some(j=>treasures.has(j)))return;const allowed=ns.filter(j=>!forbidden.has(j)&&board[j]!=='dug'&&board[j]!=='sand');if(!allowed.length)conflicts.push('La pista cangrejo '+(i+1)+' no tiene vecino posible.');allowed.forEach(j=>candidates.add(j));});
 const out=[...candidates].filter(i=>!treasures.has(i)).map(i=>i+1);
 extraAudit('Excavación','Solver '+r+'×'+c,['Cangrejos: '+crabs.map(i=>i+1).join(', '),'Arena: '+board.map((v,i)=>v==='sand'?i+1:null).filter(Boolean).join(', '),'Tesoros: '+[...treasures].map(i=>i+1).join(', ')],['Una pista de arena prohíbe tesoros en sus cuatro vecinas ortogonales.','Una pista de cangrejo exige al menos un tesoro en sus cuatro vecinas ortogonales.','Se listan candidatas locales, sin asignar probabilidades no demostradas.'],'Candidatas posibles: '+out.join(', '),conflicts);
 return '<p><b>Casillas candidatas:</b> '+(out.join(', ')||'Ninguna')+'</p><p><b>Casillas excluidas por arena:</b> '+([...forbidden].map(i=>i+1).join(', ')||'Ninguna')+'</p>'+(conflicts.length?'<p class="pending">'+conflicts.join('<br>')+'</p>':'')+'<p class="muted">Esto es una reducción lógica local, no una probabilidad exacta ni una búsqueda global de todas las configuraciones.</p>';
}
function extraActions(a){
 if(a.startsWith('go:')){state.page=a.slice(3);render();return;}
 if(a==='farm')connectFarm();
 if(a==='refresh')loadMarket();
 if(a==='digResize'){const r=Number($('#digRows').value),c=Number($('#digCols').value);if(!(r>0&&c>0&&r*c<=100)){alert('Máximo 100 casillas.');return;}state.digRows=r;state.digCols=c;state.digBoard=Array(r*c).fill('unknown');render();return;}
 if(a==='digSolve'){$('#digResult').innerHTML=extraDigSolve();}
 if(a==='digClear'){state.digBoard=Array((Number($('#digRows').value)||5)*(Number($('#digCols').value)||5)).fill('unknown');render();return;}
 if(a==='entryAdd'){const name=$('#entryName').value.trim(),value=$('#entryValue').value.trim();if(!name)return;(EXTRA_SECTIONS[state.page]??=[]).push({name,value});setLocalExtra();render();}
 if(a==='entryExport'){const blob=new Blob([JSON.stringify(EXTRA_SECTIONS[state.page]||[],null,2)],{type:'application/json'}),url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download='alarmaSFL-'+state.page+'.json';a.click();URL.revokeObjectURL(url);}
 if(a==='entryImport')$('#entryFile').click();
 if(a==='saveGuide'){setLocalExtra();$('#guideChecklist').insertAdjacentHTML('afterbegin','<p class="muted">Datos guardados localmente.</p>');}
 if(a==='deliveryCalc'){const item=$('#deliveryItem').value,qty=num($('#deliveryQty').value),p=price(item),cost=p!==null&&qty!==null?p*qty:null;const out='Coste de oportunidad P2P: '+money(cost)+' · Recompensa indicada: '+esc($('#deliveryReward').value);$('#deliveryResult').textContent=out;extraAudit('Entregas',$('#deliveryName').value,[item,qty,p],['Coste de oportunidad = cantidad × precio P2P/unidad = '+fmt(cost)],out,p===null?['Falta precio P2P.']:[]);}
 if(a==='chapterCalc'||a==='factionCalc'){const ids=a==='chapterCalc'?['chapterNow','chapterDaily','chapterDays','chapterGoal']:['marksNow','marksDay','marksDays','marksGoal'];const [now,daily,days,goal]=ids.map(id=>num($('#'+id).value)||0),projected=now+daily*days;const out='Proyección: '+fmt(projected)+' · Faltan: '+fmt(Math.max(0,goal-projected));$('#'+(a==='chapterCalc'?'chapterResult':'factionResult')).textContent=out;extraAudit(a==='chapterCalc'?'Capítulo':'Facciones','Proyección',[now,daily,days,goal],['Actual + ritmo diario × días = '+fmt(projected)],out);}
 if(a==='agingCalc'){const q=num($('#agingQty').value),cost=num($('#agingCost').value),p=num($('#agingPrice').value),gross=q!==null&&p!==null?q*p:null,net=gross!==null&&cost!==null?gross-cost:null;const out='Venta bruta P2P: '+money(gross)+' · Coste fabricación: '+money(cost)+' · Diferencia: '+money(net);$('#agingResult').textContent=out;extraAudit('Aging Shed','Lote',[q,cost,p],['Venta bruta = unidades × precio P2P','Diferencia = venta bruta − coste fabricación'],out,[p===null?'Falta precio P2P.':'',cost===null?'Falta coste.':''].filter(Boolean));}
 if(a==='simCalc'){const base=num($('#simBase').value),mult=num($('#simMultiplier').value),cost=num($('#simCost').value)||0,after=base!==null&&mult!==null?base*mult:null,delta=after!==null&&base!==null?after-base:null,pay=delta>0?cost/delta:null;const out='Producción ajustada: '+money(after)+' · Incremento/día: '+money(delta)+' · Recuperación: '+(pay===null?'No calculable':fmt(pay)+' días');$('#simResult').textContent=out;extraAudit('Simulador','ROI',[base,mult,cost],['Producción ajustada = base × multiplicador','Incremento = ajustada − base','Recuperación = coste / incremento'],out);}
 if(a==='flipCalc'){const invest=num($('#invest').value),buy=num($('#buyUnit').value),sell=num($('#sellUnit').value),fee=num($('#calcFee').value);if(!(invest>0&&buy>0&&fee!==null&&fee>=0&&fee<100)){alert('Revisa inversión, compra y comisión.');return;}const qty=invest/buy,min=buy/(1-fee/100),net=sell!==null?sell*qty*(1-fee/100):null,profit=net!==null?net-invest:null;const out='Cantidad: '+fmt(qty)+' · Precio mínimo: '+fmt(min)+' · Venta neta: '+money(net)+' · Beneficio: '+money(profit);$('#calcResult').textContent=out;extraAudit('Calculadoras','Compra/reventa',[invest,buy,sell,fee],['Unidades = inversión / precio compra','Precio mínimo = compra / (1 − fee)','Venta neta = unidades × venta × (1 − fee)','Beneficio = venta neta − inversión'],out);}
 if(a==='recipeCalc'){const product=$('#recipeProduct').value,units=num($('#recipeUnits').value),cost=num($('#recipeCost').value),p=price(product),gross=units!==null&&p!==null?units*p:null,profit=gross!==null&&cost!==null?gross-cost:null;const out='Venta P2P bruta: '+money(gross)+' · Coste receta: '+money(cost)+' · Diferencia: '+money(profit);$('#recipeResult').textContent=out;extraAudit('Crafteo','Receta '+product,[units,cost,p],['Venta bruta = unidades × P2P','Diferencia = venta bruta − coste'],out,[p===null?'Falta precio P2P.':'',cost===null?'Falta coste de ingredientes.':''].filter(Boolean));}
 if(a==='addAlarm'){const item=$('#alarmItem').value.trim(),market=$('#alarmMarket').value,buy=num($('#buyPrice').value),sell=num($('#sellPrice').value);if(!item||(!(buy>0)&&!(sell>0))){alert('Indica objeto y un límite.');return;}[['buy',buy],['sell',sell]].forEach(([kind,target])=>{if(target>0)state.alarms.push({id:crypto.randomUUID(),item,market,kind,target,enabled:true});});localStorage.sfl_alarms=JSON.stringify(state.alarms);renderAlarms();}
 if(a==='snapshot'){let f=state.farm?.farm||state.farm;if(!f)return;let inv=f.inventory||{};state.snapshot=Object.fromEntries(Object.entries(inv).map(([n,v])=>[n,Number(typeof v==='object'?(v.amount??v.quantity??v.value):v)||0]));localStorage.sfl_snapshot=JSON.stringify(state.snapshot);alert('Captura guardada.');}
 if(a==='clearAudit'){if(confirm('¿Borrar el historial de auditoría?')){state.audit=[];localStorage.sfl_audit='[]';renderAudit();}}
}
document.addEventListener('click',e=>{
 const b=e.target.closest('[data-extra-action]');if(b){extraActions(b.dataset.extraAction);return;}
 const del=e.target.closest('[data-entry-delete]');if(del){const arr=EXTRA_SECTIONS[state.page]||[];arr.splice(Number(del.dataset.entryDelete),1);EXTRA_SECTIONS[state.page]=arr;setLocalExtra();render();}
 const dig=e.target.closest('[data-dig]');if(dig){const n=Number(dig.dataset.dig),tool=$('#digTool').value;state.digBoard=state.digBoard||Array(25).fill('unknown');state.digBoard[n]=tool;dig.dataset.state=tool;dig.textContent=({unknown:'?',crab:'🦀',sand:'🟨',treasure:'💎',dug:'·'})[tool];}
 const crop=e.target.closest('[data-crop]');if(crop){const c=crops.find(x=>x[0]===crop.dataset.crop),cycles=Math.floor(86400/c[2]),p=price(c[0]);audit('Producción',c[0],['Tiempo '+c[2]+' s','Ventana 86400 s','P2P/unidad '+p],['Cosechas completas = floor(86400 / tiempo) = '+cycles,'Unidades/día = cosechas × rendimiento por cosecha','Beneficio = ingresos P2P − coste semillas'],'Cosechas '+cycles+' · beneficio pendiente',['Faltan unidades/cosecha y coste de semilla.']);alert('Auditoría guardada; el beneficio queda pendiente por falta de rendimiento y coste verificados.');}
});
document.addEventListener('change',e=>{
 if(e.target.id==='entryFile'&&e.target.files?.[0]){const rd=new FileReader();rd.onload=()=>{try{const data=JSON.parse(rd.result);if(!Array.isArray(data))throw new Error('Se esperaba un array JSON.');EXTRA_SECTIONS[state.page]=data;setLocalExtra();render();}catch(err){alert('No se pudo importar: '+err.message);}};rd.readAsText(e.target.files[0]);}
});
/* Sustituye la navegación parcial anterior y arranca con la estructura nueva. */
state.page=state.page==='inicio'?'resumen':state.page;
render();


/* Correcciones de conexión y controles de las secciones nuevas. */
async function connectFarm(){
 const id=$('#farmId')?.value.trim()||localStorage.getItem('sfl_farm_id')||'';
 const key=$('#communityKey')?.value.trim()||sessionStorage.getItem('sfl_community_key')||'';
 const feeInput=num($('#feePercent')?.value);
 const message=$('#farmMessage')||$('#farmStatus')||$('#status');
 if(!id){if(message)message.textContent='Falta el Farm ID.';return;}
 if(!key.startsWith('sfl.')){if(message)message.textContent='Introduce una Community API key con formato sfl.…';return;}
 sessionStorage.setItem('sfl_community_key',key);
 state.fee=feeInput!==null&&feeInput>=0&&feeInput<100?feeInput/100:null;
 if(state.fee===null)localStorage.removeItem('sfl_fee_percent');else localStorage.setItem('sfl_fee_percent',String(feeInput));
 if(message)message.textContent='Consultando la Community API oficial…';
 try{
  const response=await fetch(COMMUNITY+'/community/farms/'+encodeURIComponent(id),{headers:{'x-api-key':key,Accept:'application/json'},cache:'no-store'});
  if(!response.ok)throw new Error('Community API HTTP '+response.status);
  const data=await response.json(),farm=data.farm||data;
  if(!farm||!Object.keys(farm).length)throw new Error('La respuesta no contiene datos de granja.');
  state.farm=data;localStorage.setItem('sfl_farm_id',id);localStorage.setItem('sfl_farm_data',JSON.stringify(data));
  if(message)message.textContent='Granja conectada · '+(farm.username||('#'+id));
  extraAudit('Granja','Conexión de perfil',['Farm ID '+id,'Comisión manual '+(state.fee===null?'no indicada':fmt(state.fee*100)+'%')],['GET '+COMMUNITY+'/community/farms/{id}','Respuesta HTTP '+response.status,'Se conservaron los campos devueltos por la API.'],'Campos disponibles: '+Object.keys(farm).join(', '),[]);
  if($('#farmDetails'))renderFarmDetails();
  if(state.page==='resumen')render();
 }catch(error){if(message)message.textContent='No se pudo conectar: '+error.message+'. Comprueba ID, clave y acceso desde el navegador.';}
}
document.addEventListener('input',e=>{
 if(e.target.id==='entrySearch'){
  const q=e.target.value.toLowerCase(),list=EXTRA_SECTIONS[state.page]||[];
  $('#entryRows').innerHTML=extraTable(['Elemento','Dato / detalle',''],list.filter(x=>(x.name+' '+x.value).toLowerCase().includes(q)).map((x,i)=>[extraEscape(x.name),extraEscape(x.value),'<button class="pill" data-entry-delete="'+i+'">Eliminar</button>']));
 }
});


/* Calculadoras específicas para las páginas de referencia. */
function extraGeneric(id){
 const common=(title,desc,fields,action,button='Calcular')=>extraCard(title,'<p>'+desc+'</p>'+fields.join('')+'<button type="button" class="action" data-special-action="'+action+'">'+button+'</button><div id="specialResult"></div>');
 const manual=(title,desc)=>extraCard(title,'<p>'+desc+'</p><div class="toolbar">'+extraField('Elemento','entryName','Nombre')+extraField('Dato / detalle','entryValue','Valor, enlace, efecto o requisito')+extraBtn('Guardar registro','entryAdd')+'<input id="entrySearch" placeholder="Buscar en los registros…"></div><div id="entryRows">'+extraTable(['Elemento','Dato / detalle',''],(EXTRA_SECTIONS[id]||[]).map((x,i)=>[extraEscape(x.name),extraEscape(x.value),'<button class="pill" data-entry-delete="'+i+'">Eliminar</button>']))+'</div><div class="page-actions">'+extraBtn('Exportar JSON','entryExport','pill')+extraBtn('Importar JSON','entryImport','pill')+'<input id="entryFile" type="file" accept="application/json,.json" hidden></div>');
 switch(id){
  case'cocina':return common('Calculadora de recetas de cocina','Coste total de ingredientes, cantidad obtenida, venta P2P y tiempo de cocción.',[extraField('Receta','spName','Nombre'),extraField('Raciones obtenidas','spUnits','0'),extraField('Coste ingredientes FLOWER','spCost','0'),extraField('Precio P2P por ración','spPrice','0'),extraField('Tiempo de cocina (min)','spTime','0'),extraField('XP obtenida','spXP','0')],'cook','Calcular receta');
  case'cofres':return common('Valor esperado de un cofre','Registra premios con probabilidad y valor P2P. La suma de probabilidades debe ser 100%.',[extraField('Coste de llave/cofre FLOWER','spCost','0'),extraField('Premios: valor:probabilidad (%)','spOdds','0.5:50, 2:30, 5:20')],'chest','Calcular valor esperado');
  case'coleccionables':return common('ROI de coleccionables y NFTs','Compara el precio de compra P2P con el incremento diario de FLOWER que el objeto aporta a tu granja.',[extraField('Objeto','spName','Nombre'),extraField('Precio de compra P2P','spCost','0'),extraField('FLOWER adicional por día','spDaily','0'),extraField('Valor de reventa P2P estimado','spResale','0')],'collectible','Calcular recuperación');
  case'conversor':return common('Conversor de unidades','Introduce la tasa real que deseas aplicar; no se presuponen tipos de cambio ni precios NPC.',[extraField('Cantidad de origen','spAmount','0'),extraField('Unidades de destino por unidad origen','spRate','0'),extraField('Nombre unidad destino','spUnit','Unidad')],'convert','Convertir');
  case'crafteo':return common('Calculadora de crafteo','Coste de ingredientes y retorno P2P del objeto fabricado.',[extraField('Objeto fabricado','spName','Nombre'),extraField('Unidades fabricadas','spUnits','0'),extraField('Coste completo ingredientes FLOWER','spCost','0'),extraField('Precio P2P/unidad','spPrice','0'),extraField('Tiempo de fabricación (min)','spTime','0')],'craft','Calcular crafteo');
  case'edificios':return common('Coste y recuperación de edificios','Compara inversión de construcción/mejora con incremento de producción diario.',[extraField('Edificio / mejora','spName','Nombre'),extraField('Coste completo FLOWER','spCost','0'),extraField('FLOWER adicional por día','spDaily','0'),extraField('Nivel actual','spLevel','0'),extraField('Nivel objetivo','spTarget','0')],'building','Calcular mejora');
  case'estadisticas':return extraCard('Estadísticas de registros locales','<p>Conteo de los datos que se han importado o capturado en cada sección. No se presenta como censo oficial del juego.</p>'+extraTable(['Sección','Registros'],Object.keys(EXTRA_SECTIONS).map(k=>[extraEscape(EXTRA_PAGE_INFO[k]?.[1]||k),(EXTRA_SECTIONS[k]||[]).length])));
  case'expansiones':return common('Planificador de expansión','Calcula faltantes y coste de compra P2P de materiales para la expansión.',[extraField('Expansión','spName','Nombre'),extraField('Cantidad requerida','spRequired','0'),extraField('Cantidad que ya tienes','spOwned','0'),extraField('Precio P2P por unidad','spPrice','0')],'expansion','Calcular materiales faltantes');
  case'flores':return common('Calculadora de flores','Ciclos por día, coste de semillas, producción y valor bruto P2P.',[extraField('Flor / semilla','spName','Nombre'),extraField('Tiempo de crecimiento (seg)','spTime','0'),extraField('Flores por cosecha','spUnits','0'),extraField('Coste de semilla por ciclo','spCost','0'),extraField('P2P por flor','spPrice','0')],'flower','Calcular 24 horas');
  case'mascotas':return common('Planificador de mascotas','Registra coste de comida y progreso diario. Los boosts quedan separados si no están confirmados.',[extraField('Mascota','spName','Nombre'),extraField('Coste diario de comida FLOWER','spCost','0'),extraField('Energía diaria','spEnergy','0'),extraField('XP diaria','spXP','0'),extraField('Días de proyección','spDays','1')],'pet','Proyectar');
  case'pumpkin':return common('Evaluador de misiones de Pumpkin Pete','Introduce los objetos pedidos y calcula su coste de oportunidad usando P2P.',[extraField('Misión','spName','Nombre'),extraField('Coste P2P de materiales','spCost','0'),extraField('FLOWER adicional ofrecido (si existe)','spReward','0'),extraField('Recompensa no monetaria','spNote','Descripción')],'pumpkin','Evaluar misión');
  case'bumpkin':return common('Calculadora de nivel Bumpkin','Proyecta días hasta la meta con la XP actual, objetivo y ritmo diario.',[extraField('Nivel actual','spLevel','0'),extraField('XP actual','spCurrentXP','0'),extraField('XP necesaria para el objetivo','spTargetXP','0'),extraField('XP por día','spDailyXP','0')],'bumpkin','Calcular progreso');
  case'pesca':return common('Calculadora de coste de pesca','Coste de cebo, intentos, capturas esperadas y valor P2P de las capturas.',[extraField('Pez / temporada','spName','Nombre'),extraField('Precio del cebo por intento','spCost','0'),extraField('Número de intentos','spAttempts','0'),extraField('Probabilidad de captura (%)','spChance','0'),extraField('Precio P2P por pez','spPrice','0')],'fishing','Calcular pesca');
  case'subastas':return common('Calculadora de puja','Calcula coste final incluyendo comisión y diferencia con el valor P2P estimado.',[extraField('Objeto','spName','Nombre'),extraField('Puja prevista','spBid','0'),extraField('Comisión (%)','spFee','0'),extraField('Valor P2P estimado','spPrice','0')],'auction','Evaluar puja');
  case'tiendas':return common('Control de stock y reposición','Proyecta stock después de varios días según reposición y consumo.',[extraField('Herramienta / artículo','spName','Nombre'),extraField('Stock actual','spStock','0'),extraField('Reposición diaria','spRestock','0'),extraField('Consumo/compra diaria','spDemand','0'),extraField('Días','spDays','1')],'shop','Proyectar stock');
  case'eventos':return common('Calculadora de evento','Simula un multiplicador confirmado sobre la producción base y su duración.',[extraField('Evento','spName','Nombre'),extraField('Producción base/día FLOWER','spBase','0'),extraField('Multiplicador confirmado','spMultiplier','1'),extraField('Duración (días)','spDays','1')],'event','Calcular evento');
  case'novedades':return manual('Registro de novedades','Anota cambios, fecha y enlace a una fuente oficial. Los registros se guardan localmente.');
  case'videos':return manual('Biblioteca de vídeos','Guarda título, tema y URL de vídeos o tutoriales.');
  default:return manual(EXTRA_PAGE_INFO[id]?.[1]||'Módulo',EXTRA_PAGE_INFO[id]?.[2]||'Registros de referencia.');
 }
}
function extraSpecialAction(a){
 const val=id=>num($('#'+id)?.value),txt=id=>$('#'+id)?.value||'',result=$('#specialResult');
 let out='',steps=[],inputs=[],warnings=[],module=PAGE_BY_ID[state.page]?.[1]||state.page;
 if(a==='cook'||a==='craft'){
  const u=val('spUnits'),c=val('spCost'),p=val('spPrice'),t=val('spTime'),gross=u!==null&&p!==null?u*p:null,net=gross!==null&&c!==null?gross-c:null;
  out='Venta bruta P2P: '+money(gross)+' · Coste total: '+money(c)+' · Diferencia: '+money(net)+' · FLOWER/h: '+money(net!==null&&t>0?net/(t/60):null);
  steps=['Venta bruta = unidades × P2P/unidad = '+fmt(gross),'Diferencia = venta bruta − coste ingredientes = '+fmt(net),'Rentabilidad/h = diferencia / horas = '+fmt(net!==null&&t>0?net/(t/60):null)];inputs=[txt('spName'),u,c,p,t,val('spXP')];
  if(u===null||c===null||p===null)warnings.push('Faltan unidades, coste completo o precio P2P.');
 }
 if(a==='chest'){
  const cost=val('spCost');let total=0,ev=0,parsed=[];
  txt('spOdds').split(',').forEach(pair=>{const v=pair.split(':').map(num);if(v.length===2&&v[0]!==null&&v[1]!==null){parsed.push(v);ev+=v[0]*v[1]/100;total+=v[1];}});
  out='Probabilidades sumadas: '+fmt(total)+'% · Valor esperado: '+money(ev)+' · Resultado esperado neto: '+money(cost!==null?ev-cost:null);
  inputs=[cost,txt('spOdds')];steps=['Valor esperado = suma(valor del premio × probabilidad) = '+fmt(ev),'Resultado neto = valor esperado − coste del cofre = '+fmt(cost!==null?ev-cost:null)];
  if(Math.abs(total-100)>.001)warnings.push('Las probabilidades no suman 100%. No se considera validada la distribución.');
 }
 if(a==='collectible'||a==='building'){
  const cost=val('spCost'),daily=val('spDaily'),days=cost!==null&&daily>0?cost/daily:null;
  out='Coste: '+money(cost)+' · Incremento diario: '+money(daily)+' · Recuperación: '+(days===null?'No calculable':fmt(days)+' días');
  inputs=[txt('spName'),cost,daily,val('spResale')];steps=['Días de recuperación = coste / FLOWER adicional al día = '+fmt(days)];
  if(daily===null||daily<=0)warnings.push('El incremento diario debe ser mayor que cero.');
 }
 if(a==='convert'){
  const amount=val('spAmount'),rate=val('spRate'),converted=amount!==null&&rate!==null?amount*rate:null;
  out=fmt(amount)+' unidades × '+fmt(rate)+' = '+fmt(converted)+' '+txt('spUnit');inputs=[amount,rate,txt('spUnit')];steps=['Destino = origen × tasa = '+fmt(converted)];
 }
 if(a==='expansion'){
  const req=val('spRequired'),owned=val('spOwned'),price=val('spPrice'),missing=req!==null&&owned!==null?Math.max(0,req-owned):null,cost=missing!==null&&price!==null?missing*price:null;
  out='Faltan: '+fmt(missing)+' unidades · Coste de compra P2P: '+money(cost);inputs=[txt('spName'),req,owned,price];steps=['Faltante = máximo(0, requerido − inventario) = '+fmt(missing),'Coste = faltante × P2P/unidad = '+fmt(cost)];
 }
 if(a==='flower'){
  const time=val('spTime'),units=val('spUnits'),cost=val('spCost'),p=val('spPrice'),cycles=time>0?Math.floor(86400/time):null,produced=cycles!==null&&units!==null?cycles*units:null,gross=produced!==null&&p!==null?produced*p:null,inputCost=cycles!==null&&cost!==null?cycles*cost:null;
  out='Cosechas: '+fmt(cycles)+' · Producción: '+fmt(produced)+' · Venta bruta: '+money(gross)+' · Semillas: '+money(inputCost)+' · Diferencia: '+money(gross!==null&&inputCost!==null?gross-inputCost:null);
  inputs=[txt('spName'),time,units,cost,p];steps=['Cosechas completas = floor(86400 / tiempo) = '+fmt(cycles),'Producción = cosechas × unidades/cosecha = '+fmt(produced),'Venta bruta = producción × P2P = '+fmt(gross),'Coste semillas = cosechas × coste/ciclo = '+fmt(inputCost)];
 }
 if(a==='pet'){
  const cost=val('spCost'),energy=val('spEnergy'),xp=val('spXP'),days=val('spDays'),totalCost=cost!==null&&days!==null?cost*days:null;
  out='Coste en '+fmt(days)+' días: '+money(totalCost)+' · Energía: '+fmt(energy!==null&&days!==null?energy*days:null)+' · XP: '+fmt(xp!==null&&days!==null?xp*days:null);
  inputs=[txt('spName'),cost,energy,xp,days];steps=['Coste total = coste diario × días','Energía total = energía diaria × días','XP total = XP diaria × días'];
 }
 if(a==='pumpkin'){
  const cost=val('spCost'),reward=val('spReward');out='Coste de oportunidad P2P: '+money(cost)+' · FLOWER adicional indicado: '+money(reward)+' · Diferencia: '+money(cost!==null&&reward!==null?reward-cost:null);
  inputs=[txt('spName'),cost,reward,txt('spNote')];steps=['Diferencia = recompensa FLOWER indicada − coste de materiales P2P'];
  warnings.push('Las recompensas no monetarias se muestran como texto y no se convierten a FLOWER.');
 }
 if(a==='bumpkin'){
  const current=val('spCurrentXP'),target=val('spTargetXP'),daily=val('spDailyXP'),remaining=current!==null&&target!==null?Math.max(0,target-current):null,days=remaining!==null&&daily>0?remaining/daily:null;
  out='XP restante: '+fmt(remaining)+' · Días estimados: '+(days===null?'No calculable':fmt(days));
  inputs=[val('spLevel'),current,target,daily];steps=['XP restante = máximo(0, objetivo − XP actual)','Días = XP restante / XP diaria'];
 }
 if(a==='fishing'){
  const cost=val('spCost'),attempts=val('spAttempts'),chance=val('spChance'),price=val('spPrice'),spent=cost!==null&&attempts!==null?cost*attempts:null,catches=attempts!==null&&chance!==null?attempts*chance/100:null,revenue=catches!==null&&price!==null?catches*price:null;
  out='Cebo gastado: '+money(spent)+' · Capturas esperadas: '+fmt(catches)+' · Valor P2P esperado: '+money(revenue)+' · Diferencia: '+money(revenue!==null&&spent!==null?revenue-spent:null);
  inputs=[txt('spName'),cost,attempts,chance,price];steps=['Coste de cebos = coste/intento × intentos','Capturas esperadas = intentos × probabilidad','Valor esperado = capturas × P2P por pez'];
 }
 if(a==='auction'){
  const bid=val('spBid'),fee=val('spFee'),price=val('spPrice'),total=bid!==null&&fee!==null?bid*(1+fee/100):null,profit=total!==null&&price!==null?price-total:null;
  out='Coste final: '+money(total)+' · Valor P2P estimado: '+money(price)+' · Diferencia: '+money(profit);
  inputs=[txt('spName'),bid,fee,price];steps=['Coste final = puja × (1 + comisión)','Diferencia = valor P2P estimado − coste final'];
 }
 if(a==='shop'){
  const stock=val('spStock'),restock=val('spRestock'),demand=val('spDemand'),days=val('spDays'),end=stock!==null&&restock!==null&&demand!==null&&days!==null?Math.max(0,stock+(restock-demand)*days):null;
  out='Stock proyectado después de '+fmt(days)+' días: '+fmt(end);
  inputs=[txt('spName'),stock,restock,demand,days];steps=['Stock final = máximo(0, stock inicial + (reposición − demanda) × días)'];
 }
 if(a==='event'){
  const base=val('spBase'),mult=val('spMultiplier'),days=val('spDays'),total=base!==null&&mult!==null&&days!==null?base*mult*days:null,normal=base!==null&&days!==null?base*days:null;
  out='Producción con evento: '+money(total)+' · Normal: '+money(normal)+' · Extra: '+money(total!==null&&normal!==null?total-normal:null);
  inputs=[txt('spName'),base,mult,days];steps=['Evento = base diaria × multiplicador × días','Extra = evento − producción normal'];
 }
 if(!out){return;}
 if(result)result.textContent=out;
 extraAudit(module,txt('spName')||module,inputs,steps,out,warnings);
}
document.addEventListener('click',e=>{
 const b=e.target.closest('[data-special-action]');if(b)extraSpecialAction(b.dataset.specialAction);
});
document.addEventListener('change',e=>{
 if(e.target.matches('[data-task]')){const tasks=getLocalExtra('sfl_guide_tasks',[]),i=Number(e.target.dataset.task);if(tasks[i]&&typeof tasks[i]==='object')tasks[i].done=e.target.checked;else if(tasks[i])tasks[i]={name:tasks[i],done:e.target.checked};localStorage.setItem('sfl_guide_tasks',JSON.stringify(tasks));}
});


/* Restaurar datos locales de sesión entre aperturas de la web. */
try{
 const cachedFarm=JSON.parse(localStorage.getItem('sfl_farm_data')||'null');
 if(cachedFarm)state.farm=cachedFarm;
 const cachedFee=num(localStorage.getItem('sfl_fee_percent'));
 if(cachedFee!==null&&cachedFee>=0&&cachedFee<100)state.fee=cachedFee/100;
 state.digRows=Number(localStorage.getItem('sfl_dig_rows'))||5;
 state.digCols=Number(localStorage.getItem('sfl_dig_cols'))||5;
 state.digBoard=JSON.parse(localStorage.getItem('sfl_dig_board')||'null')||Array(state.digRows*state.digCols).fill('unknown');
}catch(_){}
