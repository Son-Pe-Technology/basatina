/* =====================================================================
   🏠 DATOS CON RED DE SEGURIDAD: GITHUB + SERVIDOR DE CASA (1 ene. 2027, Pedro: depender menos de GitHub)
   El HP hace las mismas tareas que GitHub (lluvia en los pueblos, mapa del tiempo, vialidad) y el temporizador
   datos-reserva (raspberry/reserva) las deja en «rutas_casa»/radar/casa-….json.
   casaDatos(nombre, urlGitHub, máximo): se pide a GitHub y, si falla o el archivo tiene más de «máximo» segundos, al HP.
   «máximo» puede ser también una función que diga si los datos valen (la luz: que esté el precio de hoy y, de noche, el de mañana).
   Se usa el más nuevo. Así la línea de casa no carga con todos los móviles, pero si GitHub se retrasa o se cae hay datos.
   casaVial(): vialidad, primero del HP. Su «t» es la hora del último CAMBIO, no de la última consulta, así que para saber
   si está al día se mira la fecha del archivo (Last-Modified). Sin fecha, con más de 90 minutos o con «fallo», no vale.
   ===================================================================== */
(function(){
async function pide(u,ms){const c=new AbortController(),tm=setTimeout(()=>c.abort(),ms);
  try{const r=await fetch(u+'?t='+Math.floor(Date.now()/300000),{signal:c.signal});return r.ok?{j:await r.json(),lm:Date.parse(r.headers.get('last-modified')||'')||0}:null;}catch(e){return null;}finally{clearTimeout(tm);}}
async function casa(n){try{const b=typeof keyGet==='function'?String((await keyGet('rutas_casa'))||'').trim().replace(/\/+$/,''):'';
  return b.startsWith('https://')?await pide(b+'/radar/casa-'+n+'.json',8000):null;}catch(e){return null;}}
const sello=j=>j.gen||Date.parse(j.hecho||'')/1000||0,vale=x=>x&&x.j&&sello(x.j)?x.j:null;
// 2 ene. 2027: primero nuestra dirección, datos.basatina.es (datos/_worker.js, en Cloudflare). De prueba, solo los de REPARTE.
// Si no contesta en 5 segundos, falla o su dato ya no vale, se sigue como siempre: GitHub y, después, el HP.
const REPARTE=new Set(['luz']),GH='https://raw.githubusercontent.com/Son-Pe-Technology/basatina/';
window.casaDatos=async function(n,url,max){const bien=j=>!!j&&(typeof max==='function'?max(j):Date.now()/1000-sello(j)<max);let d=null;
  if(REPARTE.has(n)&&url.startsWith(GH)){d=vale(await pide('https://datos.basatina.es/'+url.slice(GH.length),5000));if(bien(d))return d;}
  let g=vale(await pide(url,10000));if(d&&(!g||sello(d)>sello(g)))g=d;if(bien(g))return g;
  const h=vale(await casa(n));return !g||bien(h)?h:!h||sello(h)<=sello(g)?g:h;};
window.casaVial=async function(){const h=await casa('vialidad');
  return h&&h.j&&h.j.t&&!h.j.fallo&&Array.isArray(h.j.L)&&h.lm&&Date.now()-h.lm<90*60e3?h.j:null;};
})();
