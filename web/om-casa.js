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
  PIDE=(async()=>{
    // 9 dic. 2026: primero el que prepara GitHub (.github/workflows/tiempo-casa.yml): no necesita la llave del HP y no
    // gasta el cupo de casa. Si no llega o tiene más de 2 horas, el del HP como antes (y se queda el más nuevo)
    try{const r=await fetch('https://raw.githubusercontent.com/Son-Pe-Technology/basatina/tiempo-casa/pueblos.json?t='+Math.floor(Date.now()/300000));if(r.ok){const j=await r.json();if(j&&j.pts&&j.por){J=j;JT=Date.now();if(Date.now()/1000-j.gen<2*3600)return J;}}}catch(e){}
    const b=await base();
    if(!b)return J;
    try{const r=await fetch(b+'/radar/pueblos.json?t='+Math.floor(Date.now()/300000));if(r.ok){const j=await r.json();if(j&&j.pts&&j.por&&(!J||j.gen>J.gen)){J=j;JT=Date.now();}}}catch(e){}
    return J;})();
  try{return await PIDE;}finally{PIDE=null;}}
// cuánto puede tener cada respuesta (en segundos): lo que tarda en renovarse por 2, más un margen
const VALE={current:2*3600,hourly:3*3600,daily:7*3600};
/* ---------- 🆘 el plan B (ver más abajo) ---------- */
const pad2=n=>String(n).padStart(2,'0');
const dia=d=>`${d.getFullYear()}-${pad2(d.getMonth()+1)}-${pad2(d.getDate())}`;
// salida y puesta del sol (fórmula de la NOAA, con un par de minutos de error), en hora local «AAAA-MM-DDTHH:MM»
function sol(fecha,la,lo,sale){const d=new Date(fecha+'T12:00'),N=Math.round((d-new Date(d.getFullYear(),0,0))/864e5),g=2*Math.PI/365*(N-1);
  const eq=229.18*(7.5e-5+.001868*Math.cos(g)-.032077*Math.sin(g)-.014615*Math.cos(2*g)-.040849*Math.sin(2*g)),
    de=.006918-.399912*Math.cos(g)+.070257*Math.sin(g)-.006758*Math.cos(2*g)+9.07e-4*Math.sin(2*g)-.002697*Math.cos(3*g)+.00148*Math.sin(3*g),r=Math.PI/180;
  const c=(Math.cos(90.833*r)/(Math.cos(la*r)*Math.cos(de))-Math.tan(la*r)*Math.tan(de));if(Math.abs(c)>1)return null;
  const ha=Math.acos(c)/r,m=720-4*(lo+(sale?ha:-ha))-eq,t=new Date(Date.UTC(d.getFullYear(),d.getMonth(),d.getDate(),0,0,0)+m*60e3);
  return `${dia(t)}T${pad2(t.getHours())}:${pad2(t.getMinutes())}`;}
function planB(j,q,la,lo){if(!j||!j.por||!j.pts)return null;
  const ent=f=>{const e=Object.entries(j.por).find(([k])=>f(k));return e&&Array.isArray(e[1].r)&&Date.now()/1000-e[1].gen<6*3600?e[1].r:null;};
  const AH=ent(k=>k.includes('current=')),HO=ent(k=>k.includes('hourly=')),SE=ent(k=>k.includes('past_days='));
  let bi=-1,bd=1e9;j.pts.forEach((p,i)=>{const d=(p[0]-la)**2+((p[1]-lo)*.73)**2;if(d<bd){bd=d;bi=i;}});if(bi<0||bd>=0.06)return null;
  const a=AH&&AH[bi],h=HO&&HO[bi],se=SE&&SE[bi];if(!a&&!h)return null;
  const lista=k=>(q.get(k)||'').split(',').filter(Boolean);
  let pide=0,hay=0;const cuenta=(L,o)=>L.forEach(v=>{pide++;if(o&&o[v]!==undefined)hay++;});
  const past=+(q.get('past_days')||0),fd=+(q.get('forecast_days')||7);
  if(past>7)return null;   // 30 dic. 2026: el archivo solo tiene 7 días atrás; el histórico tomaba los que faltan por 0 litros
  const out={latitude:la,longitude:lo,plan_b:true,timezone:(a||h||{}).timezone||'Europe/Madrid',utc_offset_seconds:(a||h||{}).utc_offset_seconds||0};
  // ahora
  if(q.has('current')){const L=lista('current'),c=(a&&a.current)||{};cuenta(L,c);
    out.current=Object.assign({time:c.time},...L.map(v=>({[v]:c[v]!==undefined?c[v]:v==='apparent_temperature'?c.temperature_2m:null})));}
  // por horas: desde las 0:00 de hace «past_days» días
  if(q.has('hourly')){const L=lista('hourly'),H=(h&&h.hourly)||{},T=H.time||[];cuenta(L,H);
    const ini=new Date();ini.setDate(ini.getDate()-past);ini.setHours(0,0,0,0);const n=(past+fd)*24,tt=[],ix=[];
    for(let i=0;i<n;i++){const d=new Date(+ini+i*36e5),k=`${dia(d)}T${pad2(d.getHours())}:00`;tt.push(k);ix.push(T.indexOf(k));}
    out.hourly={time:tt};L.forEach(v=>{const A=H[v];out.hourly[v]=ix.map(i=>A&&i>=0?A[i]:null);});}
  // por días
  if(q.has('daily')){const L=lista('daily'),D1=(a&&a.daily)||{},D2=(se&&se.daily)||{};
    const D={};L.forEach(v=>{pide++;if(D1[v]!==undefined||D2[v]!==undefined||v==='sunrise'||v==='sunset')hay++;});
    const ini=new Date();ini.setDate(ini.getDate()-past);ini.setHours(12,0,0,0);const tt=[];for(let i=0;i<past+fd;i++){const d=new Date(+ini+i*864e5);tt.push(dia(d));}
    out.daily={time:tt};L.forEach(v=>{out.daily[v]=tt.map(f=>{
      if(v==='sunrise'||v==='sunset')return sol(f,la,lo,v==='sunrise');
      const i1=(D1.time||[]).indexOf(f);if(i1>=0&&D1[v]&&D1[v][i1]!=null)return D1[v][i1];
      const i2=(D2.time||[]).indexOf(f);if(i2>=0&&D2[v]&&D2[v][i2]!=null)return D2[v][i2];return null;});});}
  return pide&&hay/pide>=.6?out:null;}
window.omPlanB=planB;   // para las pruebas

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
  // 🆘 3) Plan B (8 dic. 2026; ampliado el 9 dic.): si Open‑Meteo no contesta (por ejemplo, «límite diario superado»),
  // el tiempo de UN punto se arma con el archivo de los 29 pueblos: el pueblo más cercano (a menos de unos 25 km).
  //   · «ahora» → current; «horas» (72 h) → hourly; «ahora» (5 días) y «semana» (7 atrás + 7 adelante) → daily.
  //   · lo que el archivo no tiene (humedad, presión, probabilidad por horas…) sale vacío (null) y la pantalla lo salta.
  //   · no se usa si la petición es de montaña (con «elevation»: el pueblo de abajo no sirve), de un modelo concreto
  //     («models») o por minutos, ni si el archivo no tiene al menos 6 de cada 10 de los datos que se piden.
  try{if(typeof u==='string'&&u.startsWith('https://api.open-meteo.com/v1/forecast?')){
      const q=new URLSearchParams(u.split('?')[1]),la=+(q.get('latitude')||'NaN'),lo=+(q.get('longitude')||'NaN');
      if(isFinite(la)&&isFinite(lo)&&!String(q.get('latitude')).includes(',')&&!q.has('minutely_15')&&!q.has('models')&&!q.has('elevation')&&(q.has('current')||q.has('hourly')||q.has('daily'))){
        const j=await archivo();const r=planB(j,q,la,lo);if(r)return r;}}}catch(e){}
  return null;};
})();
