/* =====================================================================
   ⏱️ «LLUEVE EN X MINUTOS» EN EL INICIO (17 dic. 2026)
   El servidor de casa (raspberry/radar/lluvia_llega.py) mira el radar cada 5 minutos, calcula hacia dónde y a qué
   velocidad va la lluvia y deja en «rutas_casa»/radar/lluvia_llega.json a qué hora llega a cada celda de 0,1° de
   Navarra. Aquí, si a tu sitio le llega lluvia en los próximos 90 minutos, sale una tarjeta arriba de «Ahora en
   Navarra» con la cuenta atrás. Funciona también en la web y en iPhone (sin aviso en el móvil, solo con la app abierta).
   Tu sitio: el que guarda el aviso de lluvia (ubicación al abrir la app) o, si no, el pueblo de El tiempo.
   No manda tu ubicación a ningún sitio: se baja el fichero entero (unos pocos KB) y se mira aquí.
   ===================================================================== */
(function(){
const $=id=>document.getElementById(id);
let DAT=null,DATt=0,BASE=null;
const css=document.createElement('style');
css.textContent=`#llLlega{display:flex;gap:12px;align-items:center;background:linear-gradient(135deg,#1f5f8b,#2b86b8);color:#fff;border-radius:20px;padding:12px 16px;margin:0 0 12px;box-shadow:0 4px 16px rgba(20,60,90,.25);cursor:pointer}
#llLlega.fuerte{background:linear-gradient(135deg,#5b2a86,#b03a5b)}#llLlega.nieve{background:linear-gradient(135deg,#4a6a8a,#7fa6c9)}
#llLlega .llMin{font-size:30px;font-weight:900;line-height:1;min-width:58px;text-align:center}#llLlega .llMin small{display:block;font-size:11px;font-weight:700;opacity:.85}
#llLlega .llT{font-weight:900;font-size:15px;line-height:1.25}#llLlega .llS{font-size:12px;opacity:.9;margin-top:2px}`;
document.head.appendChild(css);

async function base(){if(BASE)return BASE;try{BASE=typeof keyGet==='function'?String((await keyGet('rutas_casa'))||'').trim().replace(/\/+$/,''):'';}catch(e){BASE='';}return BASE;}
function sitio(){try{const l=(typeof CFG!=='undefined'&&CFG.lluvia)||{};if(l.pos&&l.pos.length>=2)return {la:+l.pos[0],lo:+l.pos[1],n:l.pos[2]||'tu zona'};
  const t=TOWNS[TOWN];return {la:+t[1],lo:+t[2],n:t[0]};}catch(e){return null;}}
async function carga(){if(DAT&&Date.now()-DATt<120e3)return DAT;const b=await base();if(!b.startsWith('https://'))return null;
  try{const r=await fetch(b+'/radar/lluvia_llega.json?t='+Math.floor(Date.now()/60e3),{cache:'no-store'});DAT=r.ok?await r.json():null;DATt=Date.now();}catch(e){DAT=null;}return DAT;}
const RB=['norte','nordeste','este','sudeste','sur','sudoeste','oeste','noroeste'];
const NOM=[['','Lluvia débil','Lluvia moderada','Lluvia fuerte','Lluvia muy fuerte'],['','Nieve débil','Nieve moderada','Nieve fuerte','Nieve muy fuerte']];

function calcula(d,s){if(!d||!s||Date.now()/1000-d.gen>20*60||d.edad>35)return null;const c=d.celda;
  const i=Math.floor((s.la-c.lat0)/c.paso),j=Math.floor((s.lo-c.lon0)/c.paso);if(i<0||j<0||i>=c.filas||j>=c.cols)return null;
  const x=d.c[i+'_'+j];if(!x||!x[0])return null;            // sin lluvia a la vista, o ya está lloviendo (no hace falta avisar)
  let ll=x[0]*1000;const v=Math.hypot(d.v[0],d.v[1]);
  if(v>0.05){const la0=c.lat0+(i+.5)*c.paso,lo0=c.lon0+(j+.5)*c.paso,de=(s.lo-lo0)*111.32*Math.cos(la0*Math.PI/180),dn=(s.la-la0)*111.32;
    ll+=Math.max(-8,Math.min(8,(de*d.v[0]+dn*d.v[1])/v))/v*60e3;}
  const rb=v>0.08?Math.round(((Math.atan2(-d.v[0],-d.v[1])*180/Math.PI+360)%360)/45)%8:-1;
  return {ll,n:Math.max(1,Math.min(4,x[1])),nv:x[2]?1:0,rb,kmh:d.kmh,d1:x[3]||0,d2:x[4]||0,df:x[5]||0};}
// ⏳ cuánto va a durar (18 dic. 2026): el servidor lo deja en x[3] (desde), x[4] (hasta; 999 = más de 3 h) y x[5] (lo fuerte)
function tmp(m){return m<60?m+' min':Math.floor(m/60)+' h'+(m%60?' '+(m%60)+' min':'');}
function dura(r){if(!(r.d1>0&&r.d2>0))return '';let t=r.d2>=999?'Para rato: más de 3 horas':'Durará entre '+(r.d2<60?r.d1+' y '+r.d2+' min':tmp(r.d1)+' y '+tmp(r.d2));
  if(r.df>=5)t+='; lo fuerte, unos '+tmp(r.df);return t+' · ';}

async function pinta(){const H=$('bnaHome'),now=H&&H.querySelector('.bnaNow');let el=$('llLlega');
  const s=sitio(),r=calcula(await carga(),s);const min=r?Math.round((r.ll-Date.now())/60e3):-1;
  if(!now||!r||min<1||min>90){if(el)el.remove();return;}
  if(!el){el=document.createElement('article');el.id='llLlega';el.onclick=()=>{try{if(typeof showTab==='function')showTab('radar');}catch(e){}};}
  if(now.firstElementChild!==el)now.prepend(el);
  el.className=r.nv?'nieve':r.n>=3?'fuerte':'';
  const h=new Date(r.ll),hs=String(h.getHours()).padStart(2,'0')+':'+String(h.getMinutes()).padStart(2,'0');
  el.innerHTML=`<div class="llMin">${min}<small>min</small></div><div><div class="llT">${r.nv?'🌨️':r.n>=3?'⛈️':'🌧️'} ${NOM[r.nv][r.n]} en ${esc(s.n)} hacia las ${hs}</div>
    <div class="llS">${r.rb>=0&&r.kmh>=5?'Viene del '+RB[r.rb]+' a unos '+r.kmh+' km/h · ':''}${dura(r)}Radar en directo (RainViewer) · previsión BasatiNA</div></div>`;}
function esc(t){return String(t).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));}

/* 📍 «¿Llega lluvia a tu pueblo?» encima del radar (30 dic. 2026, Pedro). Lo pide web/radar-plus.js.
   e: 'nada' (no se ve lluvia en 90 min) · 'ya' (está lloviendo) · 'llega' (min, hora) · null (sin cálculo o fuera de Navarra) */
window.lluviaSitio=async function(){const s=sitio(),d=await carga();if(!s||!d||Date.now()/1000-d.gen>20*60||d.edad>35)return null;const c=d.celda;
  const i=Math.floor((s.la-c.lat0)/c.paso),j=Math.floor((s.lo-c.lon0)/c.paso);if(i<0||j<0||i>=c.filas||j>=c.cols)return null;
  const x=d.c[i+'_'+j],t=d.fr*1000;if(!x)return {e:'nada',s:s.n,t};
  const nv=x[2]?1:0,n=Math.max(1,Math.min(4,x[1]));
  if(!x[0])return {e:'ya',s:s.n,t,q:NOM[nv][n],nv,du:dura({d1:x[3]||0,d2:x[4]||0,df:x[5]||0}).replace(/ · $/,'')};
  const r=calcula(d,s),min=r?Math.round((r.ll-Date.now())/60e3):-1;if(!r||min>90)return {e:'nada',s:s.n,t};
  return {e:'llega',s:s.n,t,min:Math.max(1,min),h:r.ll,q:NOM[nv][n],nv,n,de:r.rb>=0&&r.kmh>=5?RB[r.rb]:'',kmh:r.kmh,du:dura(r).replace(/ · $/,'')};};

setTimeout(pinta,2500);setInterval(()=>{if(!document.hidden)pinta();},30e3);
document.addEventListener('visibilitychange',()=>{if(!document.hidden)pinta();});
const H=$('bnaHome');if(H)new MutationObserver(()=>{const now=H.querySelector('.bnaNow'),el=$('llLlega');if(el&&now&&el.parentNode!==now)pinta();else if(!el&&DAT)pinta();}).observe(H,{childList:true});
})();
