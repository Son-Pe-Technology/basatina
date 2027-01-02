/* =====================================================================
   📦 ORDENAR PANTALLAS (8 dic. 2026, Pedro) · se carga el último
   1. «Radar y satélite»: Radar, Satélite y Navarra hora a hora en una sola entrada de El tiempo.
      Arriba de cada uno, el desplegable «Mapa» para cambiar de uno a otro.
   2. Cajas que se abren: el título con una flecha ▾; al tocarlo se ve lo de dentro y al volver
      a tocarlo se cierra. En Próximos fenómenos, ¿Cómo nos afecta la Luna?, Todos los parques
      (Energía) y Los imprescindibles (Espacios protegidos).
   3. Quitado «Dónde ver bien las estrellas en Navarra» (Cielo y Luna).
   4. Flora y fauna: la lista de especies de la A a la Z, en una caja por letra.
   ===================================================================== */
(function(){
const $=id=>document.getElementById(id);
const X=s=>String(s||'').replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const css=document.createElement('style');
css.textContent=`
.cjCaja>.cjCab{display:flex;align-items:center;gap:8px;width:100%;border:0;background:transparent;padding:0;margin:0;font:inherit;color:inherit;text-align:left;cursor:pointer}
.cjCaja>.cjCab>b{flex:1;min-width:0}
.cjCaja>.cjCab>.cjF{flex:none;width:30px;height:30px;border-radius:15px;background:#eef4ec;color:#3d7031;display:flex;align-items:center;justify-content:center;font-size:13px;transition:transform .2s}
.cjCaja.abierta>.cjCab>.cjF{transform:rotate(180deg)}
.cjCaja>.cjCuerpo{display:none;margin-top:6px}
.cjCaja.abierta>.cjCuerpo{display:block}
.cjCaja>.cjRes{font-size:13px;color:#6b7a70;margin-top:2px}
.cjCaja.abierta>.cjRes{display:none}
.azL{background:#fff;border:1.5px solid #d5dfd2;border-radius:16px;margin:0 0 8px;overflow:hidden}
.azL>summary{list-style:none;display:flex;align-items:center;gap:12px;padding:10px 14px;cursor:pointer;font-weight:800}
.azL>summary::-webkit-details-marker{display:none}
.azL>summary .azLe{width:34px;height:34px;border-radius:10px;background:#3d7031;color:#fff;display:flex;align-items:center;justify-content:center;font-size:17px}
.azL>summary .azN{flex:1;font-weight:600;color:#6b7a70;font-size:13.5px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.azL>summary:after{content:'▾';color:#3d7031;font-size:13px;transition:transform .2s}
.azL[open]>summary:after{transform:rotate(180deg)}
.azL>.azC{padding:0 8px 4px}
body.bna #biList .azL .st{margin:0 0 6px!important}
.rsMapa{margin:0 0 10px}`;
document.head.appendChild(css);

/* ---------- 2 · cajas que se abren ---------- */
const ABIERTAS=new Set();   // se recuerda cuáles has abierto, por si la pantalla se vuelve a pintar
function caja(card,res){if(!card||card.dataset.cj)return;const t=card.querySelector(':scope>b');if(!t)return;card.dataset.cj='1';
  const clave=t.textContent.trim();
  const cab=document.createElement('button');cab.type='button';cab.className='cjCab';cab.setAttribute('aria-expanded','false');
  const cu=document.createElement('div');cu.className='cjCuerpo';
  [...card.childNodes].forEach(n=>{if(n!==t)cu.appendChild(n);});
  t.replaceWith(cab);cab.appendChild(t);cab.insertAdjacentHTML('beforeend','<span class="cjF" aria-hidden="true">▾</span>');
  card.classList.add('cjCaja');card.appendChild(cab);
  if(res){const r=document.createElement('div');r.className='cjRes';r.textContent=res;card.appendChild(r);}
  card.appendChild(cu);
  const pon=o=>{card.classList.toggle('abierta',o);cab.setAttribute('aria-expanded',o);if(o)ABIERTAS.add(clave);else ABIERTAS.delete(clave);};
  pon(ABIERTAS.has(clave));
  cab.onclick=()=>{pon(!card.classList.contains('abierta'));
    // algunos mapas o listas se dibujan mal si estaban escondidos: se avisa de que ha cambiado el tamaño
    setTimeout(()=>window.dispatchEvent(new Event('resize')),60);};}
const CAJAS=[['t-astro','Próximos fenómenos','Lunas, lluvias de estrellas, eclipses y solsticios'],
  ['t-astro','¿Cómo nos afecta la Luna?','Mareas, huerta, sueño, madera y refranes'],
  ['t-energia','Todos los parques','La lista de todos los parques, con su potencia'],
  ['t-enp','Los imprescindibles','Los espacios naturales que no te puedes perder'],
  ['t-incid','Lista','Todas las incidencias, una a una (o toca un punto del mapa)'],
  ['t-patrimonio','Museos del Gobierno de Navarra','Museo de Navarra, del Carlismo, Oteiza, Gustavo de Maeztu y más']];   // 9 dic. 2026 (Pedro): plegado, para que Arte y monumentos quede a la vista
const QUITAR=[['t-astro','Dónde ver bien las estrellas']];
const cardDe=(sid,txt)=>{const s=$(sid);if(!s)return null;return [...s.querySelectorAll('.card')].find(c=>{const b=c.querySelector(':scope>b,:scope>.cjCab>b');return b&&b.textContent.includes(txt);});};
function cajas(){CAJAS.forEach(([s,t,r])=>{const c=cardDe(s,t);if(c)caja(c,r);});
  QUITAR.forEach(([s,t])=>{const c=cardDe(s,t);if(c)c.remove();});}

/* ---------- 1 · desplegable «Mapa» en Radar y satélite ---------- */
const MAPAS=[['radar','Radar de lluvia','Dónde llueve ahora y en las últimas 2 horas'],['satelite','Satélite','Fotos del cielo desde el espacio'],['horahora','Navarra hora a hora','Previsión de las próximas 72 horas en el mapa']];
const tr=t=>typeof window.trT==='function'?trT(t):t;
function selMapa(t){const sec=$('t-'+t);if(!sec||!MAPAS.some(m=>m[0]===t))return;
  let f=sec.querySelector(':scope>.rsMapa');
  if(!f){f=document.createElement('div');f.className='bnHm m6Hm noFB rsMapa';
    f.innerHTML=`<button class="bnHmB" type="button" aria-expanded="false"><span class="bnHmT"><small></small><b></b></span><span class="bnHmF" aria-hidden="true">▾</span></button>
      <div class="bnHmL" role="menu">${MAPAS.map(([x,n,d])=>`<button type="button" role="menuitem" data-x="${x}"><span>${X(tr(n))}<small style="display:block;font-weight:500;font-size:12.5px;color:#6b7a70">${X(tr(d))}</small></span><b aria-hidden="true">✓</b></button>`).join('')}</div>`;
    const bt=f.querySelector('.bnHmB');
    bt.onclick=e=>{e.stopPropagation();const o=!f.classList.contains('abierto');document.querySelectorAll('.m6Hm.abierto').forEach(x=>x.classList.remove('abierto'));f.classList.toggle('abierto',o);bt.setAttribute('aria-expanded',o);};
    f.querySelectorAll('[data-x]').forEach(b=>b.onclick=e=>{e.stopPropagation();f.classList.remove('abierto');if(b.dataset.x!==t)showTab(b.dataset.x);});}
  // justo debajo del desplegable de las pestañas (☰ Radar y satélite), o arriba del todo
  const ant=sec.querySelector(':scope>.m6Tabs')||sec.querySelector(':scope>.fsFoto,:scope>.fsCab,:scope>#pvSec,:scope>.svHead');
  if(ant){if(ant.nextElementSibling!==f)ant.after(f);}else if(sec.firstElementChild!==f)sec.prepend(f);
  const m=MAPAS.find(x=>x[0]===t);f.querySelector('small').textContent=tr('Mapa');f.querySelector('.bnHmT b').textContent=tr(m[1]);
  f.querySelectorAll('[data-x]').forEach(b=>b.classList.toggle('on',b.dataset.x===t));}

/* ---------- 4 · Flora y fauna de la A a la Z ---------- */
const limpia=n=>String(n||'').replace(/^[^\p{L}\p{N}]+/u,'');
function letra(n){const c=limpia(n).trim().normalize('NFD').replace(/[̀-ͯ]/g,'').charAt(0).toUpperCase();return /[A-Z]/.test(c)?c:'#';}
function az(){const el=$('biList');if(!el)return;const card=el.querySelector(':scope>.card');if(!card||card.dataset.az)return;
  const F=[...card.querySelectorAll(':scope>.st[data-i]')];if(!F.length)return;card.dataset.az='1';
  const mas=$('biMore');if(mas){const r=mas.closest('.row');if(r)r.remove();}
  const nom=d=>{const b=d.querySelector('b');return b?b.textContent.trim():'';};
  F.sort((a,b)=>limpia(nom(a)).localeCompare(limpia(nom(b)),'es'));
  const G=new Map();F.forEach(d=>{const l=letra(nom(d));if(!G.has(l))G.set(l,[]);G.get(l).push(d);});
  // las que no empiezan por letra, al final
  const G2=new Map([...G].sort((a,b)=>(a[0]==='#')-(b[0]==='#')));G.clear();G2.forEach((v,k)=>G.set(k,v));
  const abre=F.length<=12;   // con pocas fichas (una búsqueda), todo abierto
  const frag=document.createDocumentFragment();
  G.forEach((L,l)=>{const d=document.createElement('details');d.className='azL';if(abre)d.open=true;
    d.innerHTML=`<summary><span class="azLe">${l}</span><span class="azN">${L.length} · ${X(L.slice(0,3).map(nom).join(', '))}${L.length>3?'…':''}</span></summary><div class="azC"></div>`;
    const c=d.querySelector('.azC');L.forEach(x=>c.appendChild(x));frag.appendChild(d);});
  card.prepend(frag);}
// se pintan todas las fichas (antes de 40 en 40, con «Ver más») para poder ordenarlas de la A a la Z
if(typeof window.biRender==='function'){const _r=window.biRender;window.biRender=function(){try{BIN=1e6;}catch(e){}const r=_r.apply(this,arguments);try{az();}catch(e){}return r;};}

/* ---------- cuándo se repasa ---------- */
function repasa(t){try{cajas();}catch(e){}try{if(t)selMapa(t);}catch(e){}try{az();}catch(e){}}
if(typeof window.showTab==='function'){const _st=window.showTab;window.showTab=function(t){const r=_st.apply(this,arguments);[0,120,400,1200].forEach(ms=>setTimeout(()=>repasa(t),ms));return r;};}
let tm=0;['t-astro','t-energia','t-enp','t-biodiversidad','t-incid','t-patrimonio'].forEach(k=>{const s=$(k);if(s)new MutationObserver(()=>{clearTimeout(tm);tm=setTimeout(()=>repasa(),80);}).observe(s,{childList:true,subtree:true});});
repasa();
try{Object.assign(I18N.eu,{'Mapa':'Mapa','Radar de lluvia':'Euri-radarra','Satélite':'Satelitea','Navarra hora a hora':'Nafarroa orduz ordu'});
  Object.assign(I18N.en,{'Mapa':'Map','Radar de lluvia':'Rain radar','Satélite':'Satellite','Navarra hora a hora':'Navarre hour by hour'});
  Object.assign(I18N.fr,{'Mapa':'Carte','Radar de lluvia':'Radar de pluie','Satélite':'Satellite','Navarra hora a hora':'Navarre heure par heure'});}catch(e){}
})();
