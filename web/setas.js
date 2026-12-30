/* =====================================================================
   🍄 ÍNDICE SETERO (3 dic. 2026, idea de Pedro) — se carga el último
   Pantalla `setas`, pestaña de la familia «Flora y fauna» (M6_FAM.biodiversidad en menu6.js).
   Dice por COMARCAS (nunca sitios concretos) si es buen momento para salir a por setas.

   De dónde sale: UNA sola consulta a Open‑Meteo con los 11 puntos de SE_Z (lluvia, temperatura
   máxima y mínima y humedad de los últimos 21 días y los 3 próximos). Se guarda 3 horas en el
   móvil (localStorage «bnSetas»), así que abrir la pantalla muchas veces no gasta más.

   Cómo se calcula (0–100 puntos, ORIENTATIVO):
     - Lluvia de hace 5 a 20 días (las setas salen 1–3 semanas después de una buena lluvia): hasta 40
     - Lluvia de los últimos 5 días (que el suelo siga húmedo): hasta 15
     - Temperatura media de la última semana (lo mejor, 9–17 °C): hasta 30
     - Humedad media de la última semana: hasta 15
     - Cada noche de helada de la última semana: −8 (máx. −24)
     - Todo se multiplica por la época del año (SE_MES): otoño y primavera cuentan entero, verano e invierno menos.
   Bajo < 30 · Medio 30–55 · Alto > 55.
   Para cambiar un punto o añadir una comarca: una línea en SE_Z. Para ajustar el cálculo: seCalc().
   ===================================================================== */
(function(){
const $=id=>document.getElementById(id);
const E=s=>(typeof esc==='function'?esc(s):String(s==null?'':s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c])));

/* comarcas: [nombre, latitud, longitud, nota] — un punto de monte representativo de cada una */
const SE_Z=[
 ['Pirineo: Irati, Aezkoa, Salazar y Roncal',42.98,-1.13,''],
 ['Baztan y Bidasoa',43.15,-1.52,''],
 ['Aralar, Larraun y Basaburua',43.00,-1.89,''],
 ['Urbasa, Andia y Sakana',42.86,-2.08,''],
 ['Esteribar, Erro y Arce',42.93,-1.50,''],
 ['Aoiz, Lumbier y Leyre',42.65,-1.30,''],
 ['Cuenca de Pamplona',42.82,-1.64,''],
 ['Tierra Estella y Lokiz',42.70,-2.08,''],
 ['Zona Media: Tafalla, Olite y Ujué',42.50,-1.50,''],
 ['Valdizarbe y Valdorba',42.62,-1.70,''],
 ['Ribera y Bardenas',42.10,-1.55,'En la Ribera casi no hay bosque: salen pocas setas aunque el tiempo acompañe.']];

/* peso de cada mes (enero = 0) */
const SE_MES=[0.4,0.4,0.6,0.85,0.95,0.7,0.4,0.5,0.95,1,0.95,0.6];

/* qué suele salir en cada época (orientativo) */
const SE_EPOCA=[
 [[3,4,5],'Primavera','Perretxiko (seta de San Jorge), colmenillas y senderuelas.'],
 [[6,7,8],'Verano','Poca cosa, salvo tras tormentas fuertes: algún boletus y rebozuelos en el norte.'],
 [[9,10,11],'Otoño','La gran época: boletus (hongo beltza y zuri), níscalos, rebozuelos, gibelurdin, pie azul, setas de cardo…'],
 [[12,1,2],'Invierno','Con poco frío aún salen trompetas de los muertos, angulas de monte y pie azul tardío.']];

const st=document.createElement('style');st.textContent=`
.seIt{border-top:1px solid var(--line);padding:10px 0}.seIt:first-child{border-top:0}
.seIt .h{display:flex;align-items:center;gap:10px;cursor:pointer}
.seIt .n{flex:1;font-weight:700;font-size:15px;line-height:1.3}
.seNiv{flex:none;font-size:12.5px;font-weight:800;border-radius:10px;padding:3px 9px;color:#fff}
.seNiv.b{background:#8d8d8d}.seNiv.m{background:#d08a00}.seNiv.a{background:#2e7d32}
.seBar{height:8px;border-radius:5px;background:rgba(0,0,0,.08);margin-top:6px;overflow:hidden}
.seBar i{display:block;height:100%;border-radius:5px}
.seDet{display:none;margin-top:8px;font-size:14px;line-height:1.5}.seIt.abierto .seDet{display:block}
.seDet .r{display:flex;gap:8px;padding:2px 0}.seDet .r span{flex:1}.seDet .r b{flex:none}
.seTend{margin-top:6px;padding:7px 10px;border-radius:10px;background:rgba(46,125,50,.08)}
.seGran{font-size:13px;color:var(--mut);margin-top:4px}`;
document.head.appendChild(st);

const sec=svSec('setas',
`<div class="card"><b>Índice setero</b><div class="note">¿Es buen momento para salir a por setas? Lo calculamos por comarcas con la lluvia de las últimas semanas, la temperatura, la humedad y las heladas. Es orientativo: nunca damos sitios concretos.</div>
 <div id="seEpoca" class="seTend" style="margin-top:8px"></div></div>
<div id="seMapaC"></div>
<div class="card"><div id="seL"><div class="note">Calculando…</div></div><div class="seGran" id="seHora"></div></div>
<div class="card"><b>Antes de salir</b><div class="note" style="line-height:1.55">
 • <b>No comas nunca una seta que no conozcas al cien por cien.</b> Hay setas mortales muy parecidas a las buenas. Si dudas, llévala a una asociación micológica.<br>
 • Si alguien se encuentra mal después de comer setas: <b>112</b> o el Servicio de Información Toxicológica, <a href="tel:915620420">91 562 04 20</a>. Guarda los restos de las setas.<br>
 • En los montes <b>acotados</b> hace falta permiso. Más abajo tienes los precios y cuántas se pueden coger.<br>
 • Usa cesta (deja caer las esporas), corta o gira la seta sin arrancar el suelo y no te lleves las pequeñas ni las pasadas.<br>
 • Avisa de a dónde vas y lleva el móvil cargado: con niebla es muy fácil perderse en el bosque.</div></div><div id="seExtra"></div>`);
try{TITLES.setas='Índice setero';PVS_ESC.setas='bosque';}catch(e){}
try{if(window.BNA_DATOS)BNA_DATOS.setas='lluvia, temperatura y humedad: Open-Meteo (CC BY 4.0) · cálculo orientativo de BasatiNA';}catch(e){}

const med=a=>a.length?a.reduce((x,y)=>x+y,0)/a.length:0;
const sum=a=>a.reduce((x,y)=>x+(y||0),0);
const f1=n=>(Math.round(n*10)/10).toString().replace('.',',');

/* calcula el índice de una comarca a partir de su bloque «daily» de Open‑Meteo */
function seCalc(d){
  const hoy=ymd(new Date()),i=d.time.indexOf(hoy);if(i<20)return null;
  const P=d.precipitation_sum,TX=d.temperature_2m_max,TN=d.temperature_2m_min,H=d.relative_humidity_2m_mean;
  const rg=(a,b)=>{const o=[];for(let k=a;k<=b;k++)o.push(k);return o;};
  const base=sum(rg(i-20,i-5).map(k=>P[k])),rec=sum(rg(i-4,i).map(k=>P[k]));
  const sem=rg(i-6,i),tm=med(sem.map(k=>(TX[k]+TN[k])/2)),hum=med(sem.map(k=>H[k]||0));
  const hel=sem.filter(k=>TN[k]<=-1).length;
  const fut=rg(i+1,Math.min(i+3,d.time.length-1)),pf=sum(fut.map(k=>P[k])),hf=fut.filter(k=>TN[k]<=-1).length;
  let pL=base<10?0:Math.min(40,(base-10)/50*40);
  let pR=rec>=10?15:rec>=3?8:0;
  let pT=tm>=9&&tm<=17?30:(tm>=6&&tm<9)||(tm>17&&tm<=21)?18:(tm>=3&&tm<6)||(tm>21&&tm<=25)?6:0;
  let pH=hum>=85?15:hum>=75?10:hum>=65?5:0;
  let pF=-Math.min(24,hel*8);
  const mes=SE_MES[new Date().getMonth()];
  const v=Math.max(0,Math.min(100,Math.round((pL+pR+pT+pH+pF)*mes)));
  const por=[];
  por.push(base>=50?`Llovió bien hace 1–3 semanas (${f1(base)} l/m²).`:base>=20?`Llovió algo hace 1–3 semanas (${f1(base)} l/m²).`:`Ha llovido poco en las últimas semanas (${f1(base)} l/m²).`);
  por.push(rec>=10?`El suelo sigue húmedo: ${f1(rec)} l/m² estos últimos días.`:rec>=3?`Algo de lluvia estos últimos días (${f1(rec)} l/m²).`:'Estos últimos días no ha llovido: el suelo se va secando.');
  por.push(pT>=30?`Temperatura buena para las setas (media de ${f1(tm)} °C).`:tm<6?`Hace frío (media de ${f1(tm)} °C): salen pocas.`:tm>21?`Hace calor (media de ${f1(tm)} °C): se secan pronto.`:`Temperatura aceptable (media de ${f1(tm)} °C).`);
  if(hel)por.push(`${hel} noche${hel>1?'s':''} de helada esta semana: las heladas frenan la salida.`);
  if(mes<0.7)por.push('No es la mejor época del año.');
  let tend='';
  if(hf)tend='Vienen heladas en los próximos días: lo normal es que vaya a menos.';
  else if(pf>=10)tend=`Va a llover en los próximos 3 días (${f1(pf)} l/m²): puede mejorar dentro de 1 o 2 semanas.`;
  else if(base>=30&&rec<3)tend='Sin lluvia a la vista: si no llueve, en unos días irá a menos.';
  return {v,niv:v>55?'a':v>=30?'m':'b',por,tend,base,rec,tm,hum,hel};
}

const NIV={a:'Alto',m:'Medio',b:'Bajo'},COL={a:'#2e7d32',m:'#d08a00',b:'#8d8d8d'};
let DATOS=null,ABIERTO=-1;

async function seCarga(forzar){
  const el=$('seL');
  try{const c=JSON.parse(localStorage.getItem('bnSetas')||'null');if(!forzar&&c&&Date.now()-c.t<3*3600e3&&c.d.length===SE_Z.length){DATOS=c;seRender();return;}}catch(e){}
  if(!DATOS)el.innerHTML='<div class="note">Calculando…</div>';
  const u=OM+'?latitude='+SE_Z.map(z=>z[1]).join(',')+'&longitude='+SE_Z.map(z=>z[2]).join(',')+
    '&daily=precipitation_sum,temperature_2m_max,temperature_2m_min,relative_humidity_2m_mean&past_days=21&forecast_days=4'+TZ;
  const j=await getJSON(u);
  if(!j){if(!DATOS)el.innerHTML='<div class="note">No se han podido descargar los datos del tiempo. Prueba un poco más tarde.</div>';return;}
  const L=Array.isArray(j)?j:[j];
  DATOS={t:Date.now(),d:L.map(x=>x.daily)};
  try{localStorage.setItem('bnSetas',JSON.stringify(DATOS));}catch(e){}
  seRender();}

function seRender(){
  const m=new Date().getMonth()+1,ep=SE_EPOCA.find(e=>e[0].includes(m));
  $('seEpoca').innerHTML=ep?`<b>${ep[1]}:</b> ${E(ep[2])}`:'';
  const R=SE_Z.map((z,k)=>({z,k,r:DATOS&&DATOS.d[k]?seCalc(DATOS.d[k]):null})).filter(x=>x.r).sort((a,b)=>b.r.v-a.r.v);
  const el=$('seL');
  if(!R.length){el.innerHTML='<div class="note">No hay datos suficientes ahora mismo. Prueba un poco más tarde.</div>';return;}
  el.innerHTML=R.map(({z,k,r})=>`<div class="seIt${k===ABIERTO?' abierto':''}" data-k="${k}">
    <div class="h"><div class="n">${E(z[0])}</div><span class="seNiv ${r.niv}">${NIV[r.niv]} · ${r.v}</span></div>
    <div class="seBar"><i style="width:${Math.max(3,r.v)}%;background:${COL[r.niv]}"></i></div>
    <div class="seDet">${r.por.map(p=>`<div>• ${E(p)}</div>`).join('')}${z[3]?`<div>• ${E(z[3])}</div>`:''}
     ${r.tend?`<div class="seTend">${E(r.tend)}</div>`:''}</div></div>`).join('');
  el.querySelectorAll('.seIt').forEach(d=>d.querySelector('.h').onclick=()=>{const k=+d.dataset.k;ABIERTO=ABIERTO===k?-1:k;d.classList.toggle('abierto',ABIERTO===k);
    el.querySelectorAll('.seIt').forEach(o=>{if(o!==d)o.classList.remove('abierto');});});
  const h=new Date(DATOS.t);$('seHora').textContent='Calculado a las '+String(h.getHours()).padStart(2,'0')+':'+String(h.getMinutes()).padStart(2,'0')+'. Toca una comarca para ver el porqué.';if(window.sePlus)sePlus();}

svHook('setas',()=>{seCarga(false);if(window.sePlusAbre)sePlusAbre();});
window.seDatos=()=>DATOS;window.seAbre=k=>{ABIERTO=k;seRender();const e=document.querySelector('#seL .seIt[data-k="'+k+'"]');if(e)e.scrollIntoView({behavior:'smooth',block:'center'});};
window.seCalc=seCalc;window.SE_Z=SE_Z;
})();
