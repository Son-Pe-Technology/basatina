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
   🇳🇴 RESERVA DE NORUEGA (1 ene. 2027, Pedro): si Open‑Meteo no contesta y el archivo de los pueblos tiene más de 2 horas, el tiempo sale
   de la rama «noruega» (robot tools/noruega.py: previsión del Instituto Meteorológico de Noruega para 269 puntos, cada 3 horas).
   Orden: Open‑Meteo → archivo de los 29 pueblos (menos de 2 h) → Noruega → archivo de los 29 pueblos (menos de 6 h).
   No tiene rachas, probabilidad de lluvia, cota ni visibilidad: salen null, nunca 0. No se usa para montaña («elevation»).
   Mientras se use, sale un aviso en Inicio y en El tiempo diciendo de quién es. Si falla todo, queda la tarjeta de AEMET (tiempo-detalle.js).
   Para probarlo sin que Open‑Meteo falle: localStorage.bnaSinOM='1' (quitarlo después).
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
function planB(j,q,la,lo,max=6*3600){if(!j||!j.por||!j.pts)return null;
  const ent=f=>{const e=Object.entries(j.por).find(([k])=>f(k));return e&&Array.isArray(e[1].r)&&Date.now()/1000-e[1].gen<max?e[1].r:null;};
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

/* ---------- 🇳🇴 la reserva de Noruega ---------- */
const NO_U='https://raw.githubusercontent.com/Son-Pe-Technology/basatina/noruega/';let NI=null,NIT=0;const NP={};
async function nJ(u){const c=new AbortController(),tm=setTimeout(()=>c.abort(),10000);try{const r=await fetch(u+'?t='+Math.floor(Date.now()/600000),{signal:c.signal});return r.ok?await r.json():null;}catch(e){return null;}finally{clearTimeout(tm);}}
async function nPunto(la,lo){if(!NI||Date.now()-NIT>30*60e3){const j=await nJ(NO_U+'indice.json');if(j&&j.p){NI=j;NIT=Date.now();}}if(!NI)return null;
  let bi=-1,bd=1e9;NI.p.forEach((p,i)=>{const d=((p[0]-la)*111)**2+((p[1]-lo)*82)**2;if(d<bd){bd=d;bi=i;}});if(bi<0||bd>8*8)return null;   // a menos de 8 km
  const o=NP[bi];if(o&&Date.now()-o.at<30*60e3)return o.j;const j=await nJ(NO_U+'p/'+bi+'.json');if(j&&j.v&&j.v.t&&Date.now()/1000-j.gen<18*3600){NP[bi]={j,at:Date.now()};return j;}return null;}
const N_V={temperature_2m:'t',apparent_temperature:'ap',relative_humidity_2m:'h',pressure_msl:'pr',cloud_cover:'n',wind_speed_10m:'w',wind_direction_10m:'d',precipitation:'r',weather_code:'c',snowfall:'s'};
const N_D={weather_code:['c','max'],temperature_2m_max:['t','max'],temperature_2m_min:['t','min'],apparent_temperature_max:['ap','max'],apparent_temperature_min:['ap','min'],precipitation_sum:['r','sum'],snowfall_sum:['s','sum'],wind_speed_10m_max:['w','max'],precipitation_hours:['r','hor'],wind_direction_10m_dominant:['d','dom']};
// un punto de Noruega con la misma forma que la respuesta de Open‑Meteo
function deNoruega(j,q,la,lo){const V=j.v,en=(k,d)=>{const i=Math.floor(+d/36e5)-j.t0,a=V[k];return a&&i>=0&&i<a.length&&a[i]!=null?a[i]:null;};
  const lista=k=>(q.get(k)||'').split(',').filter(Boolean),past=+(q.get('past_days')||0),fd=+(q.get('forecast_days')||7),hoy=new Date();hoy.setHours(0,0,0,0);
  const C=lista('current'),H=lista('hourly'),D=lista('daily'),todo=[...C,...H,...D],hay=todo.filter(v=>N_V[v]||N_D[v]||v==='sunrise'||v==='sunset').length;
  if(!todo.length||hay/todo.length<.5||past>7)return null;
  // días de atrás sin la lluvia entera: mejor no contestar que decir que no llovió
  const dd=n=>{const d=new Date(hoy);d.setDate(d.getDate()+n);return d;},lleno=(k,n)=>{const a=dd(n),b=dd(n+1);let c=0,t=0;for(let x=+a;x<+b;x+=36e5){t++;if(en(k,x)!=null)c++;}return c>=t-3;};
  if(past>1)for(let n=-past;n<0;n++)if(!lleno('r',n))return null;
  const out={latitude:la,longitude:lo,plan_b:true,fuente:'noruega',gen:j.gen,upd:j.upd,timezone:'Europe/Madrid',utc_offset_seconds:-new Date().getTimezoneOffset()*60},iso=d=>`${dia(d)}T${pad2(d.getHours())}:${pad2(d.getMinutes())}`;
  if(C.length){const n=new Date();n.setMinutes(0,0,0);if(en('t',n)==null)return null;out.current={time:iso(n)};C.forEach(v=>out.current[v]=N_V[v]?en(N_V[v],n):null);}
  if(H.length){const T=[],a=dd(-past),b=dd(fd);for(let x=+a;x<+b;x+=36e5)T.push(new Date(x));out.hourly={time:T.map(iso)};H.forEach(v=>out.hourly[v]=T.map(x=>N_V[v]?en(N_V[v],x):null));}
  if(D.length){const N=[];for(let n=-past;n<fd;n++)N.push(n);out.daily={time:N.map(n=>dia(dd(n)))};
    D.forEach(v=>out.daily[v]=N.map(n=>{if(v==='sunrise'||v==='sunset')return sol(dia(dd(n)),la,lo,v==='sunrise');const f=N_D[v];if(!f)return null;
      const A=[],W=[];for(let x=+dd(n);x<+dd(n+1);x+=36e5){const a=en(f[0],x);if(a!=null){A.push(a);W.push(en('w',x)||0);}}if(!A.length||(n>0&&A.length<20))return null;
      if(f[1]==='max')return Math.max(...A);if(f[1]==='min')return Math.min(...A);if(f[1]==='hor')return A.filter(a=>a>=.1).length;if(f[1]==='sum')return Math.round(A.reduce((a,b)=>a+b,0)*10)/10;
      let sx=0,sy=0;A.forEach((a,i)=>{sx+=Math.sin(a*Math.PI/180)*W[i];sy+=Math.cos(a*Math.PI/180)*W[i];});return Math.round((Math.atan2(sx,sy)*180/Math.PI+360)%360);}));}
  return out;}
window.omNoruega=deNoruega;   // para las pruebas
// Las pantallas que piden rachas sin pedir el viento (pádel, moto, puertos) deciden con ellas: ahí no se usa. Tampoco lo que no tiene Noruega y es lo principal
const N_NO=/snow_depth|visibility|surface_pressure|freezing_level/,N_OK=q=>{const t=['current','hourly','daily'].map(k=>q.get(k)||'').join(',');return t.includes('temperature_2m,apparent_temperature,relative_humidity_2m,wind_speed_10m')||(!N_NO.test(t)&&(!t.includes('wind_gusts')||t.includes('wind_speed_10m')));};
async function noruega(q){if(!N_OK(q)||q.has('elevation')||q.has('models')||q.has('minutely_15')||q.get('wind_speed_unit'))return null;
  const ls=String(q.get('latitude')||''),la=ls.split(',').map(Number),lo=String(q.get('longitude')||'').split(',').map(Number);if(!la.length||la.length!==lo.length||la.length>45||[...la,...lo].some(v=>!isFinite(v)))return null;
  const R=await Promise.all(la.map(async(a,i)=>{const j=await nPunto(a,lo[i]);return j?deNoruega(j,q,a,lo[i]):null;}));if(R.some(x=>!x))return null;avisa(R[0]);return ls.includes(',')?R:R[0];}
// de quién es lo que se está viendo, mientras dure
let AV=null;
function avisa(x){if(!x){if(AV){AV=null;document.querySelectorAll('.omFte').forEach(e=>e.remove());}return;}
  AV=x;const h=new Date(x.upd||x.gen*1e3).toLocaleString(typeof LOC!=='undefined'?LOC:'es-ES',{weekday:'short',hour:'2-digit',minute:'2-digit'});
  [['t-mtiempo','#pvBox'],['t-tiempo','#tNow']].forEach(([id,q])=>{const s=document.getElementById(id);if(!s)return;let e=s.querySelector('.omFte');
    if(!e){e=document.createElement('div');e.className='card omFte';const a=s.querySelector(q),c=a&&(a.id==='pvBox'?a:a.closest('.card')||a);if(c)a.id==='pvBox'?c.after(e):c.before(e);else s.prepend(e);}
    e.innerHTML=`<b>ℹ️ El tiempo viene ahora de otra fuente</b><div class="note">La habitual (Open-Meteo) no contesta. Mientras tanto, la previsión es del Instituto Meteorológico de Noruega, hecha el ${h}. No incluye rachas de viento ni probabilidad de lluvia. ${typeof fuTxt==='function'?fuTxt('Instituto Meteorológico de Noruega (MET Norway), CC BY 4.0. Adaptado por BasatiNA'):''}</div>`;});}
const sinOM=()=>{try{return localStorage.getItem('bnaSinOM')==='1';}catch(e){return false;}};

const _gj=getJSON;
getJSON=async function(u){
  try{
    if(typeof u==='string'&&!sinOM()&&u.startsWith('https://api.open-meteo.com/v1/forecast?')){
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
  const esOM=typeof u==='string'&&u.startsWith('https://api.open-meteo.com/v1/forecast?'),x=esOM&&sinOM()?null:await _gj.apply(this,arguments);
  if(x){if(esOM&&!u.includes('models='))avisa(null);return x;}
  // 🆘 3) Plan B (8 dic. 2026; ampliado el 9 dic.): si Open‑Meteo no contesta (por ejemplo, «límite diario superado»),
  // el tiempo de UN punto se arma con el archivo de los 29 pueblos: el pueblo más cercano (a menos de unos 25 km).
  //   · «ahora» → current; «horas» (72 h) → hourly; «ahora» (5 días) y «semana» (7 atrás + 7 adelante) → daily.
  //   · lo que el archivo no tiene (humedad, presión, probabilidad por horas…) sale vacío (null) y la pantalla lo salta.
  //   · no se usa si la petición es de montaña (con «elevation»: el pueblo de abajo no sirve), de un modelo concreto
  //     («models») o por minutos, ni si el archivo no tiene al menos 6 de cada 10 de los datos que se piden.
  try{if(esOM){
      const q=new URLSearchParams(u.split('?')[1]),la=+(q.get('latitude')||'NaN'),lo=+(q.get('longitude')||'NaN');
      if(isFinite(la)&&isFinite(lo)&&!String(q.get('latitude')).includes(',')&&!q.has('minutely_15')&&!q.has('models')&&!q.has('elevation')&&(q.has('current')||q.has('hourly')||q.has('daily'))){
        const j=await archivo();let r=planB(j,q,la,lo,2*3600);if(r)return r;r=await noruega(q);if(r)return r;r=planB(j,q,la,lo);if(r)return r;}
      else{const r=await noruega(q);if(r)return r;}}}catch(e){}
  return null;};
})();
