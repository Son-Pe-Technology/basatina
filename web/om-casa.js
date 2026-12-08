/* =====================================================================
   🏘️ EL TIEMPO DE LOS PUEBLOS, DESDE EL SERVIDOR DE CASA (7 dic. 2026, Pedro: «lo hacemos ya»)
   El HP hace cada poco las MISMAS peticiones a Open‑Meteo que la app hace con los 29 pueblos de El tiempo
   (raspberry/pueblos/tiempo_pueblos.py) y deja las respuestas en «rutas_casa»/radar/pueblos.json.
   Aquí se envuelve getJSON: si la app pide a Open‑Meteo una lista que empieza por esos 29 pueblos y con los mismos
   datos (mtFetch, hrLoad de horas-mapa.js, seInit), la respuesta sale del archivo del servidor y NO gasta consultas.
   Si la lista lleva además el pueblo propio que ha añadido la persona (TOWNS[29]), solo ese se pide a Open‑Meteo.
   Si no hay servidor, el archivo es viejo o la lista no coincide, se pide a Open‑Meteo como siempre.
   Además (7 dic. 2026, tarde): el resto de listas de 3 puntos o más se piden al «almacén» del HP («rutas_casa»/radar/om/…,
   raspberry/ign/om.conf), que guarda cada respuesta un rato y la reparte a todos. Si falla, a Open‑Meteo directo.
   ===================================================================== */
(function(){
if(typeof getJSON!=='function')return;
let J=null,JT=0,PIDE=null,BASE=null;
async function base(){if(BASE!=null)return BASE;try{BASE=typeof keyGet==='function'?String((await keyGet('rutas_casa'))||'').trim().replace(/\/+$/,''):'';}catch(e){BASE='';}return BASE;}
async function archivo(){
  if(J&&Date.now()-JT<5*60e3)return J;
  if(PIDE)return PIDE;
  PIDE=(async()=>{const b=await base();
    if(!b)return null;
    try{const r=await fetch(b+'/radar/pueblos.json?t='+Math.floor(Date.now()/300000));if(r.ok){const j=await r.json();if(j&&j.pts&&j.por){J=j;JT=Date.now();}}}catch(e){}
    return J;})();
  try{return await PIDE;}finally{PIDE=null;}}
// cuánto puede tener cada respuesta (en segundos): lo que tarda en renovarse por 2, más un margen
const VALE={current:2*3600,hourly:3*3600,daily:7*3600};
const _gj=getJSON;
getJSON=async function(u){
  try{
    if(typeof u==='string'&&u.startsWith('https://api.open-meteo.com/v1/forecast?')){
      const q=new URLSearchParams(u.split('?')[1]),la=(q.get('latitude')||'').split(',').map(Number),lo=(q.get('longitude')||'').split(',').map(Number);
      if(la.length>=20&&la.length===lo.length){const j=await archivo();
        if(j&&la.length>=j.pts.length&&j.pts.every((p,i)=>Math.abs(p[0]-la[i])<1e-4&&Math.abs(p[1]-lo[i])<1e-4)){
          const otros=[];q.forEach((v,k)=>{if(k!=='latitude'&&k!=='longitude')otros.push([k,v]);});
          const clave=otros.sort((a,b)=>a[0]<b[0]?-1:1).map(([k,v])=>k+'='+v).join('&'),e=j.por[clave];
          const vale=q.has('current')?VALE.current:q.has('hourly')?VALE.hourly:VALE.daily;
          if(e&&Array.isArray(e.r)&&Date.now()/1000-e.gen<vale){
            const r=JSON.parse(JSON.stringify(e.r)),n=j.pts.length;
            if(la.length===n)return r;
            // el pueblo (o pueblos) que no están en el servidor: solo esos a Open‑Meteo
            const q2=new URLSearchParams(q);q2.set('latitude',la.slice(n).join(','));q2.set('longitude',lo.slice(n).join(','));
            const x=await _gj.call(this,'https://api.open-meteo.com/v1/forecast?'+q2.toString());
            if(x){return r.concat(Array.isArray(x)?x:[x]);}}}}}
    // ☁️ 2) el «almacén» del HP (raspberry/ign/om.conf): las demás listas fijas de varios puntos (puertos, carreteras,
    // parques eólicos, comarcas, ríos…) son IGUALES para todos los móviles: el HP las guarda y las reparte.
    // Solo listas de 3 puntos o más (lo de un punto suele ser de cada persona y lo pide su propio móvil).
    if(typeof u==='string'){const m=u.match(/^https:\/\/(api|flood-api)\.open-meteo\.com\/v1\/(forecast|flood)\?(.*)$/);
      if(m){const q=new URLSearchParams(m[3]),n=(q.get('latitude')||'').split(',').length,b=await base();
        if(b&&n>=3){const ruta=m[2]==='flood'?'flood':(q.has('current')?'ahora':'forecast');
          const x=await _gj.call(this,b+'/radar/om/'+ruta+'?'+m[3],0);if(x&&!x.error)return x;}}}
  }catch(e){}
  const x=await _gj.apply(this,arguments);
  if(x)return x;
  // 🆘 3) Plan B (8 dic. 2026): si Open‑Meteo no contesta (por ejemplo, «límite diario superado» en la conexión de casa),
  // el tiempo de UN punto (la tarjeta del Inicio, la cabecera…) se saca del archivo de los 29 pueblos del HP: el pueblo
  // más cercano (a menos de unos 25 km) y su «ahora». Así no se queda la tarjeta sin grados.
  try{if(typeof u==='string'&&u.startsWith('https://api.open-meteo.com/v1/forecast?')){
      const q=new URLSearchParams(u.split('?')[1]),la=+(q.get('latitude')||'NaN'),lo=+(q.get('longitude')||'NaN');
      // solo si pide «ahora» (y, como mucho, máximas y mínimas del día): las pantallas con horas o minutos necesitan más
      if(isFinite(la)&&isFinite(lo)&&!String(q.get('latitude')).includes(',')&&q.has('current')&&!q.has('hourly')&&!q.has('minutely_15')&&!q.has('past_days')){
        const j=await archivo();const e=j&&Object.entries(j.por||{}).find(([k])=>k.includes('current='));
        if(e&&Array.isArray(e[1].r)&&Date.now()/1000-e[1].gen<6*3600){let bi=-1,bd=1e9;
          j.pts.forEach((p,i)=>{const d=(p[0]-la)**2+((p[1]-lo)*.73)**2;if(d<bd){bd=d;bi=i;}});
          if(bi>=0&&bd<0.06){const r=e[1].r[bi],c=r.current||{},d=r.daily||{};
            return {latitude:la,longitude:lo,plan_b:true,
              current:Object.assign({apparent_temperature:c.temperature_2m,relative_humidity_2m:null,cloud_cover:null},c),
              daily:{time:(d.time||[]).slice(0,1),temperature_2m_max:(d.temperature_2m_max||[]).slice(0,1),temperature_2m_min:(d.temperature_2m_min||[]).slice(0,1)}};}}}}}catch(e){}
  return null;};
})();
