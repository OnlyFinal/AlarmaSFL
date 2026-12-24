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