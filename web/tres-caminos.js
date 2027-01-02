/* =====================================================================
   🛟 TRES CAMINOS PARA CADA DATO (2 ene. 2027, lo pidió Pedro: «una principal y dos de reserva»)
   Cualquier dato .json en vivo que la app pida a GitHub (raw.githubusercontent.com) y no llegue, se pide solo a:
     2. https://datos.basatina.es (Cloudflare, datos/_worker.js)
     3. si Cloudflare falla o tarda más de 2 segundos, el servidor de casa: <casa>/radar/gh-<rama>-<archivo con _ en vez de />  (raspberry/reserva/espejo.py)
   Vale para todas las pantallas: se hace aquí, en «fetch», sin tocarlas una a una. Si GitHub va bien no cambia nada.
   Se pasa al siguiente si hay error, si contesta mal (404, 429, 500…) o si en 5 segundos no ha empezado a contestar.
   Si GitHub acaba de fallar por conexión, durante un minuto se empieza por el 2, para no esperar 5 segundos en cada dato.
   Si fallan los tres, se entrega lo que dijo GitHub, como antes. El dato no se toca: cada uno lleva dentro su hora y cada
   pantalla sigue decidiendo si aún vale. Lo que solo puede leer un administrador (llave de GitHub) no pasa por aquí.
   Va antes que los demás. Las listas de abajo, iguales que en datos/_worker.js y espejo.py (datos/prueba.mjs lo comprueba).
   ===================================================================== */
(function(){
const GH='https://raw.githubusercontent.com/Son-Pe-Technology/basatina/',REP='https://datos.basatina.es/',CASA='https://basatina-rutas.tail90d42d.ts.net';
const RAMAS=/^(aemet|clima|estaciones|estado|lluvia|luz|noruega|rios-norte|saih|satelite|sismo|tiempo-casa|tiempo-mapa)\/[\w\/-]+\.json$/;
const MAIN=/^main\/(noticias\/(noticias|ia_publicadas|navarra_hoy|desaparecidos|desaparecidos_ocultos)|agenda\/(cultura|ajustes|ia_cats)|carreteras\/vialidad|deporte\/(partidos|adaptado|adaptado_resultados|calendarios_pdf)|nieve\/aludes|participa\/refranes|efemerides\/navarra|avisos\/(batidas|escapadas))\.json$/;
const real=window.fetch.bind(window);let malo=0;
// pide con un tope para EMPEZAR a contestar; respeta además el corte que ponga quien llama
async function pide(u,o,ms){const c=new AbortController(),s=o&&o.signal,cae=()=>c.abort();let t=0;
  if(s){if(s.aborted)c.abort();else s.addEventListener('abort',cae,{once:true});}
  t=setTimeout(cae,ms);try{return await real(u,Object.assign({},o,{signal:c.signal}));}finally{clearTimeout(t);}}
async function casa(){try{if(typeof keyGet==='function'){const b=await Promise.race([keyGet('rutas_casa'),new Promise(r=>setTimeout(r,1500))]);if(/^https:\/\//.test(b||''))return b.trim().replace(/\/+$/,'');}}catch(e){}return CASA;}
window.fetch=async function(u,o){
  let p='';if(typeof u==='string'&&u.startsWith(GH)&&!(o&&((o.method&&o.method!=='GET')||o.headers)))p=u.slice(GH.length).split('?')[0];
  if(!p||!(RAMAS.test(p)||MAIN.test(p)))return real(u,o);
  const q=u.includes('?')?u.slice(u.indexOf('?')):'',cortado=()=>!!(o&&o.signal&&o.signal.aborted);let g=null,err=null;
  const github=async()=>{try{g=await pide(u,o,5000);malo=0;return g.ok;}catch(e){err=e;if(!cortado())malo=Date.now();return false;}};
  const prueba=async v=>{try{const r=await pide(v,o,8000);return r.ok?r:null;}catch(e){return null;}};
  const antes=Date.now()-malo<60e3;
  if(!antes&&await github())return g;
  if(cortado())throw err||new DOMException('Aborted','AbortError');
  // el 2 y, si en 2 segundos no ha contestado o falla, también el 3: vale el primero que traiga el dato
  const r=await new Promise(ok=>{let n=2,b=0;const fin=x=>{if(x)ok(x);else if(!--n)ok(null);};
    const tres=async()=>{if(b)return;b=1;fin(await prueba(await casa()+'/radar/'+window.bnTresCaminos.casa(p)+q));};
    const t=setTimeout(tres,2000);prueba(REP+p+q).then(x=>{clearTimeout(t);fin(x);if(!x)tres();});});
  if(r)return r;
  if(antes&&!cortado()&&await github())return g;
  if(g)return g;throw err||new TypeError('Failed to fetch');
};
window.bnTresCaminos={cubre:p=>RAMAS.test(p)||MAIN.test(p),casa:p=>'gh-'+p.replace(/\//g,'_').replace('_','-')};
})();
