/* =====================================================================
   ☁️ CIELO REAL (3 dic. 2026, Pedro: «pone poco nuboso pero no se ve el sol, hay niebla en altura») — se carga el último
   Los modelos de previsión (Open‑Meteo) fallan mucho con las nubes bajas y la niebla. Los aeropuertos publican
   cada 30 min lo que se ve de verdad (METAR). Este archivo corrige el CIELO DE «AHORA» (current.weather_code)
   de cualquier respuesta de Open‑Meteo con la observación del aeropuerto más cercano, si está a menos de MC_KM
   y la observación tiene menos de 90 minutos.
     - Solo se toca el cielo (despejado / poco nuboso / cubierto / niebla). Si el modelo dice que llueve y el
       aeropuerto no ve lluvia, se deja lo del modelo (la estación es un solo punto).
     - Si el aeropuerto ve lluvia, llovizna, nieve o tormenta y el modelo no, se pone lo del aeropuerto.
   Cómo: envuelve netGet (en la app) y getJSON1 (en la web) para las URLs de api.open-meteo.com/v1/forecast con «current=».
   Datos: aviationweather.gov (NOAA, dominio público). Se piden los 4 aeropuertos de una vez, caché 20 min.
   ===================================================================== */
(function(){
const MC_AER=[['LEPP',42.770,-1.646,'Pamplona'],['LEVT',42.882,-2.724,'Vitoria'],['LELO',42.461,-2.322,'Logroño'],['LESO',43.356,-1.790,'San Sebastián']];
const MC_KM=35;
const dkm=(a,b,c,d)=>{const r=Math.PI/180,x=(d-b)*r*Math.cos((a+c)/2*r),y=(c-a)*r;return 6371*Math.sqrt(x*x+y*y);};
let MC=null,MCp=null;

async function metars(){
  if(MC&&Date.now()-MC.t<20*60e3)return MC.d;
  if(MCp)return MCp;
  MCp=(async()=>{const u='https://aviationweather.gov/api/data/metar?format=json&ids='+MC_AER.map(a=>a[0]).join(',');let L=null;
    try{if(typeof APP!=='undefined'&&APP&&_ng){const r=await Promise.race([_ng(u),new Promise(z=>setTimeout(()=>z(null),5000))]);L=r&&r.code===200?JSON.parse(r.body):null;}
      else{const r=await fetch(u);L=r.ok?await r.json():null;}}catch(e){L=null;}
    const d={};(Array.isArray(L)?L:[]).forEach(m=>{if(m&&m.icaoId&&(!d[m.icaoId]||m.obsTime>d[m.icaoId].obsTime))d[m.icaoId]=m;});
    MC={t:Date.now(),d};MCp=null;window.MC_METAR=d;return d;})();
  return MCp;}

/* observación → código de tiempo de Open‑Meteo (WMO) */
function cieloDe(m){
  const wx=String(m.wxString||''),vis=+m.visib;   // visib en millas (6+ = 10 km o más)
  if(/TS/.test(wx))return 95;
  if(/SN|SG|PL/.test(wx))return /SH/.test(wx)?85:71;
  if(/RA/.test(wx))return /SH/.test(wx)?80:(/\+RA/.test(wx)?65:61);
  if(/DZ/.test(wx))return 51;
  if(/FG/.test(wx)||(vis&&vis<0.63))return 45;           // niebla: menos de 1 km
  const c=(m.clouds||[]).map(x=>x.cover),raw=String(m.rawOb||'');
  if(c.includes('OVC')||c.includes('BKN')||c.includes('VV'))return 3;
  if(c.includes('SCT'))return 2;
  if(c.includes('FEW'))return 1;
  if(/CAVOK|NSC|SKC|CLR|NCD/.test(raw)||c.includes('CLR')||c.includes('SKC'))return 0;
  return null;}

async function corrige(j){
  const L=Array.isArray(j)?j:[j];
  if(!L.some(x=>x&&x.current&&x.current.weather_code!=null))return false;
  const d=await metars();let cambio=false;
  L.forEach(x=>{if(!x||!x.current||x.current.weather_code==null)return;
    let best=null;MC_AER.forEach(a=>{const k=dkm(x.latitude,x.longitude,a[1],a[2]);if(k<=MC_KM&&d[a[0]]&&(!best||k<best.k))best={a,k,m:d[a[0]]};});
    if(!best||Date.now()/1000-best.m.obsTime>90*60)return;
    const obs=cieloDe(best.m),mod=x.current.weather_code;if(obs==null)return;
    const llueveObs=obs>=51&&obs!==45,llueveMod=mod>=51;
    if(llueveMod&&!llueveObs)return;                     // el modelo dice lluvia: se respeta
    if(obs!==mod){x.current.weather_code=obs;x.current._metar=best.a[0];cambio=true;}});
  return cambio;}

const OMF=/api\.open-meteo\.com\/v1\/forecast/;
const _ng=typeof netGet==='function'?netGet:null;
if(_ng){netGet=async function(u){const r=await _ng.apply(this,arguments);
  try{if(OMF.test(u)&&/current=/.test(u)&&r&&r.code===200){const j=JSON.parse(r.body);if(await corrige(j))r.body=JSON.stringify(j);}}catch(e){}
  return r;};}
if(!(typeof APP!=='undefined'&&APP)&&typeof getJSON1==='function'){const _g1=getJSON1;
  getJSON1=async function(u){const j=await _g1.apply(this,arguments);try{if(j&&OMF.test(u)&&/current=/.test(u))await corrige(j);}catch(e){}return j;};}
try{if(window.BNA_DATOS)BNA_DATOS.tiempo=(BNA_DATOS.tiempo?BNA_DATOS.tiempo+' · ':'')+'cielo de ahora corregido con la observación de los aeropuertos (METAR, aviationweather.gov)';}catch(e){}
window.mcCielo=cieloDe;
/* el Inicio pide el tiempo al abrir: lo volvemos a pedir para que salga ya corregido */
try{if(typeof wxFetch==='function')setTimeout(wxFetch,1500);}catch(e){}
})();
