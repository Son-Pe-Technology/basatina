/* =====================================================================
   🏘️ EL TIEMPO DE LOS PUEBLOS, DESDE EL SERVIDOR DE CASA (7 dic. 2026, Pedro: «lo hacemos ya»)
   El HP hace cada poco las MISMAS peticiones a Open‑Meteo que la app hace con los 29 pueblos de El tiempo
   (raspberry/pueblos/tiempo_pueblos.py) y deja las respuestas en «rutas_casa»/radar/pueblos.json.
   Aquí se envuelve getJSON: si la app pide a Open‑Meteo una lista que empieza por esos 29 pueblos y con los mismos
   datos (mtFetch, hrLoad de horas-mapa.js, seInit), la respuesta sale del archivo del servidor y NO gasta consultas.
   Si la lista lleva además el pueblo propio que ha añadido la persona (TOWNS[29]), solo ese se pide a Open‑Meteo.
   Si no hay servidor, el archivo es viejo o la lista no coincide, se pide a Open‑Meteo como siempre.
   ===================================================================== */
(function(){
if(typeof getJSON!=='function')return;
let J=null,JT=0,PIDE=null;
async function archivo(){
  if(J&&Date.now()-JT<5*60e3)return J;
  if(PIDE)return PIDE;
  PIDE=(async()=>{let base='';
    try{base=typeof keyGet==='function'?String((await keyGet('rutas_casa'))||'').trim().replace(/\/+$/,''):'';}catch(e){}
    if(!base)return null;
    try{const r=await fetch(base+'/radar/pueblos.json?t='+Math.floor(Date.now()/300000));if(r.ok){const j=await r.json();if(j&&j.pts&&j.por){J=j;JT=Date.now();}}}catch(e){}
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
  }catch(e){}
  return _gj.apply(this,arguments);};
})();
