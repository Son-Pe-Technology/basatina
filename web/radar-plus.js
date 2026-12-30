/* =====================================================================
   📡 RADAR: ¿LLEGA LLUVIA A TU PUEBLO?, RAYOS Y CRÉDITO (30 dic. 2026, lo pidió Pedro)
   - Arriba del radar: si llega lluvia a tu sitio y en cuántos minutos (window.lluviaSitio, lluvia-llega.js).
   - Rayos: si el Meteosat ha visto rayos en Navarra o cerca en la última media hora (window.satRayos, satelite.js).
   - RainViewer pide que se le nombre con un enlace a su web: no quitarlo.
   ===================================================================== */
(function(){
const $=i=>document.getElementById(i),sec=$('t-radar');if(!sec)return;
const X=s=>String(s==null?'':s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const hm=t=>{const d=new Date(t);return d.getHours()+':'+String(d.getMinutes()).padStart(2,'0');};
const abre=u=>{if(typeof APP!=='undefined'&&APP&&window.AndroidNet&&window.AndroidNet.openUrl)window.AndroidNet.openUrl(u);else window.open(u,'_blank','noopener');};
const c=document.createElement('div');c.className='card';c.id='rpLl';c.style.display='none';
const p=sec.querySelector('.card');p?p.before(c):sec.prepend(c);
async function lluvia(){let r=null;try{r=await window.lluviaSitio();}catch(e){}
  if(!r){c.style.display='none';return;}
  const pie=`<div class="note" style="margin-top:4px">Según el radar de las ${hm(r.t)}. Es una estimación: puede fallar por unos minutos o unos kilómetros.</div>`;
  const de=r.de?`Viene del ${X(r.de)} a unos ${r.kmh} km/h.`:'',du=r.du?X(r.du)+'.':'';
  c.style.borderLeft='6px solid '+(r.e==='nada'?'#43a047':r.nv?'#7fa6c9':r.e==='llega'&&r.n>=3?'#b03a5b':'#2b86b8');
  c.innerHTML=r.e==='nada'?`<b>🌂 No se ve lluvia hacia ${X(r.s)}</b><div>En los próximos 90 minutos no llega.</div>${pie}`
    :r.e==='ya'?`<b>${r.nv?'🌨️':'🌧️'} Ahora ${r.nv?'nieva':'llueve'} en ${X(r.s)}</b><div>${X(r.q)}. ${du}</div>${pie}`
    :`<b>${r.nv?'🌨️':r.n>=3?'⛈️':'🌧️'} ${X(r.q)} en ${X(r.s)} en ${r.min} min</b><div>Hacia las ${hm(r.h)}. ${de} ${du}</div>${pie}`;
  c.style.display='';}
let RT=0;
async function rayos(){const n=$('rdRayE');if(!n||Date.now()-RT<4*60e3)return;RT=Date.now();let r=null;try{r=await window.satRayos.estado();}catch(e){}
  if(!r)RT=0;
  n.innerHTML=!r?'Ahora no he podido saber si hay rayos. Mira el mapa o la web de AEMET.'
    :r.n?`<b style="color:#b3261e">⚡ El satélite ha visto rayos en Navarra o cerca</b> en la media hora hasta las ${hm(r.t)}. Si oyes truenos, ponte a cubierto y lejos de árboles y cumbres.`
    :`El satélite no ha visto rayos en Navarra ni cerca en la media hora hasta las ${hm(r.t)}. Puede no ver alguno: si oyes truenos, ponte a cubierto.`;}
if($('rdRayV'))$('rdRayV').onclick=()=>window.satRayos&&window.satRayos.abre();
if($('rdAeR'))$('rdAeR').onclick=()=>abre('https://www.aemet.es/es/eltiempo/observacion/radar');
const cr=document.createElement('div');cr.className='note';cr.style.marginTop='6px';cr.innerHTML='Datos del radar: <a href="https://www.rainviewer.com/" id="rpRV">RainViewer</a> · previsión: Rainbow.ai';
const leg=$('rdc')&&$('rdc').closest('.card');if(leg)leg.append(cr);if($('rpRV'))$('rpRV').onclick=e=>{e.preventDefault();abre('https://www.rainviewer.com/');};
const carga=()=>{lluvia();rayos();};
const _t=showTab;showTab=function(t){const x=_t.apply(this,arguments);if(t==='radar')carga();return x;};
setInterval(()=>{if(!document.hidden&&sec.classList.contains('on'))carga();},60e3);
document.addEventListener('visibilitychange',()=>{if(!document.hidden&&sec.classList.contains('on'))carga();});
})();
