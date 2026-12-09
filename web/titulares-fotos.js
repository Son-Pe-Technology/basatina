/* =====================================================================
   📷 FOTOS PROPIAS EN LOS TITULARES (24 nov. 2026, lo pidió Pedro) — se carga después de temas.js
   No se usan nunca las fotos de los medios: cada titular lleva una foto vuestra según su tema.
   Datos: titulares-fotos.json + tit-*.webp (sueltos en web/) (lo hace tools/fotos_titulares.py con las carpetas del Drive
   «BasatiNA → Titulares»: campo, lluvia, osasuna, pamplona…).
   - El tema sale de las palabras del titular (lista «temas» del json; gana el primero que encaje).
   - La foto se elige con el enlace de la noticia: la misma noticia, siempre la misma foto.
   - Si el tema aún no tiene fotos, el titular va sin foto (como hasta ahora).
   Se pone en la lista de «Titulares de Navarra» (.tmNews dentro de #nwL).
   ===================================================================== */
(function(){
const N=s=>' '+String(s||'').normalize('NFD').replace(/[̀-ͯ]/g,'').toLowerCase().replace(/[^a-z0-9ñ\- ]+/g,' ').replace(/\s+/g,' ')+' ';
let TF=null;
async function carga(){if(TF)return TF;
  /* 26 nov. 2026: en el móvil la pantalla se abre como archivo (file://) y ahí Android NO deja usar fetch() con
     archivos del propio móvil: por eso en la app no salían las fotos. Se lee con XMLHttpRequest, que sí funciona
     (en file:// responde con estado 0 aunque vaya bien); en la web, igual que antes. */
  const lee=u=>new Promise((ok,ko)=>{try{const x=new XMLHttpRequest();x.open('GET',u+(location.protocol==='file:'?'':'?t='+Date.now()),true);
    x.onload=()=>{try{if(x.status&&x.status!==200)return ko(new Error(x.status));ok(JSON.parse(x.responseText));}catch(e){ko(e);}};x.onerror=()=>ko(new Error('xhr'));x.send();}catch(e){ko(e);}});
  try{TF=await lee('titulares-fotos.json');}catch(e){try{TF=await fetch('titulares-fotos.json',{cache:'no-cache'}).then(r=>r.json());}catch(e2){TF={temas:{},fotos:{}};}}
  // 5 dic. 2026: las palabras con espacios alrededor (« arde », « liga », « bar ») nunca encajaban: N() dejaba dos espacios
  TF.claves=Object.entries(TF.temas||{}).map(([k,L])=>[k,L.map(w=>{const n=N(w).trim();return w.startsWith(' ')||w.endsWith(' ')?' '+n+' ':n;})]);
  return TF;}
const hash=s=>{let h=0;for(const c of String(s))h=(h*31+c.charCodeAt(0))>>>0;return h;};
/* 5 dic. 2026: (1) las palabras se buscan al PRINCIPIO de palabra: «Muxunav» ya no es «unav» (Universidad de Navarra);
   (2) si la noticia es un suceso (cat), primero se miran los temas de sucesos: un ciclista atropellado es carretera,
   no carrera ciclista; unas «plantas» de cannabis son policía, no una planta industrial. */
const SUCESOS=['bomberos-incendio','rescate-monte','carretera','policia','ambulancia-hospital'];
const encaja=(n,L)=>L.some(w=>w&&(w.startsWith(' ')?n.includes(w):n.includes(' '+w)));
function tema(t,cat){const n=N(t);
  if(cat==='Sucesos')for(const k of SUCESOS){const c=TF.claves.find(x=>x[0]===k);if(c&&encaja(n,c[1]))return k;}   // en el orden de SUCESOS
  for(const [k,L] of TF.claves)if(encaja(n,L))return k;return null;}
/* 26 nov. 2026: si el tema aún no tiene fotos propias, se usa una LIBRE de Wikimedia Commons (tools/fotos_titulares_libres.py) */
window.tfFoto=function(titulo,url,cat){if(!TF)return null;const k=tema(titulo,cat);if(!k)return null;
  let F=TF.fotos&&TF.fotos[k];if(!F||!F.length)F=TF.libres&&TF.libres[k];if(!F||!F.length)return null;return F[hash(url||titulo)%F.length];};
/* crédito de una foto libre («Foto: autor · licencia»); las propias no llevan */
window.tfCred=function(f){const c=TF&&TF.creditos&&TF.creditos[f];if(!c||!c.a)return null;
  // 4 dic. 2026: algunas fotos traen el autor como «No machine-readable author provided. Fulano assumed…» → «Fulano»
  const m=/^No machine-readable author provided\.\s*(.+?)\s+assumed/i.exec(c.a),a=m?m[1]:c.a;
  return {txt:'Foto: '+a+' · '+c.l+' · Wikimedia Commons',u:c.u};};
/* en Créditos: la lista de fotos libres de los titulares, con autor, licencia y enlace */
async function creditos(){const sec=document.getElementById('t-creditos');if(!sec)return;await carga();
  const C=Object.entries(TF.creditos||{}).filter(([f,c])=>c&&c.a&&/-c[0-9a-f]{10}\.webp$/.test(f));if(!C.length)return;
  let el=document.getElementById('tfCred');if(!el){el=document.createElement('div');el.className='card';el.id='tfCred';sec.appendChild(el);}
  const X=s=>String(s||'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  el.innerHTML='<b>📰 Fotos de los titulares y noticias</b><div class="note">Mientras no tenemos fotos nuestras de cada tema, usamos fotos libres de Wikimedia Commons:</div>'+
    C.map(([f,c])=>`<div class="note" style="margin-top:4px">${X(c.t)} · ${X(c.a)} · ${X(c.l)} · <a href="#" data-u="${X(c.u)}">ver</a></div>`).join('');
  el.querySelectorAll('a[data-u]').forEach(a=>a.onclick=e=>{e.preventDefault();const u=a.dataset.u;if(window.amAbre)amAbre(u);else window.open(u,'_blank');});}
if(typeof showTab==='function'){const _s=showTab;showTab=function(t){_s.apply(this,arguments);if(t==='creditos')setTimeout(creditos,80);};}
const st=document.createElement('style');st.textContent=`
.tmNews.tfF{display:flex!important;gap:12px;align-items:center}
.tmNews.tfF>img{width:84px;height:63px;border-radius:12px;object-fit:cover;flex:none;background:#eef3ec}
.tmNews.tfF>.tfT{flex:1 1 auto;min-width:0}.tmNews.tfF>.tfT>b,.tmNews.tfF>.tfT>span{display:block}`;
document.head.appendChild(st);
async function pon(root){if(!root)return;await carga();
  root.querySelectorAll('.tmNews[data-u]:not(.tfOk)').forEach(a=>{a.classList.add('tfOk');const b=a.querySelector('b');if(!b)return;
    const f=tfFoto(b.textContent,a.dataset.u);if(!f)return;
    const w=document.createElement('span');w.className='tfT';while(a.firstChild)w.appendChild(a.firstChild);
    const im=document.createElement('img');im.src=f;im.alt='';im.loading='lazy';a.append(im,w);a.classList.add('tfF');});}
// 9 dic. 2026 (Pedro): la lista de «Titulares de otros medios» va SIN fotos (las fotos siguen para las noticias del Inicio: tfFoto/tfCred)
const L=null;
/* 9 dic. 2026 (Pedro: «en las noticias redactadas de BasatiNA no aparecen fotos»): la lista de fotos solo se cargaba
   al ponerlas en los titulares de otros medios; al quitarlas de ahí, tfFoto() se quedaba sin datos y devolvía nada.
   Ahora se carga siempre al abrir la app, y window.tfListo avisa cuando está lista (ia-noticias.js e inicio-vivo.js
   la esperan antes de pintar). */
window.tfListo=carga().catch(()=>null);
})();
