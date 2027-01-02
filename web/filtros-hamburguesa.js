/* =====================================================================
   ☰ FILTROS EN DESPLEGABLE (8 dic. 2026, Pedro) · se carga el último
   En Flora y fauna los filtros ocupaban media pantalla: Tipo (7 botones), Grupo (13) y Zona (8).
   Ahora cada filtro es un solo botón con las tres rayas, su nombre y lo que está elegido
   («Grupo · Aves ▾»). Al tocarlo se despliega la lista; al elegir, se cierra.

   CÓMO FUNCIONA (para no romper nada): los botones de siempre NO se borran, solo se esconden.
   Al elegir en la lista se «pulsa» el botón escondido, así todo el código que ya había
   (Temporada, Flores, Arbustos, ficha…) sigue funcionando igual.
   También se aplica a las demás listas de botones largas (más de 6 opciones) de bcChips:
   zona y cocina de Comer y Dormir, zona de Museos…
   ===================================================================== */
(function(){
const $=id=>document.getElementById(id);
const css=document.createElement('style');
css.textContent=`
.bnHm{position:relative;margin:6px 0 2px}
.bnHm>.bnHmB{display:flex;align-items:center;gap:10px;width:100%;border:1.5px solid #d6e2d1;background:#fff;color:#1e2a1c;border-radius:14px;padding:8px 12px 8px 14px;font:inherit;cursor:pointer;text-align:left;box-shadow:0 1px 5px rgba(29,45,35,.05)}
.bnHm .bnHmI{flex:none;width:34px;height:34px;border-radius:9px;background:#3d7031;display:flex;flex-direction:column;justify-content:center;align-items:center;gap:4px}
.bnHm .bnHmI i{display:block;width:17px;height:2.5px;border-radius:2px;background:#fff}
.bnHm .bnHmT{flex:1;min-width:0;display:flex;flex-direction:column;line-height:1.2}
.bnHm .bnHmT small{white-space:nowrap;overflow:hidden;text-overflow:ellipsis;font-size:11.5px;font-weight:700;color:#6b7a70}
.bnHm .bnHmT b{font-size:15px;font-weight:800;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.bnHm .bnHmF{flex:none;width:30px;height:30px;border-radius:15px;background:#eef4ec;display:flex;align-items:center;justify-content:center;color:#3d7031;font-size:13px;transition:transform .2s}
.bnHm.abierto .bnHmF{transform:rotate(180deg)}
.bnHm.on>.bnHmB{border-color:#3d7031;background:#f1f6ef}
.bnHm>.bnHmL{display:none;position:absolute;left:0;right:0;top:calc(100% + 4px);z-index:40;background:#fff;border:1.5px solid #d6e2d1;border-radius:14px;box-shadow:0 10px 28px rgba(29,45,35,.18);padding:6px;max-height:55vh;overflow-y:auto}
.bnHm.abierto>.bnHmL{display:block}
.bnHm>.bnHmL>button{display:flex;align-items:center;width:100%;border:0;border-radius:10px;background:transparent;color:#1e2a1c;padding:11px 12px;font:inherit;font-size:15.5px;font-weight:700;text-align:left;cursor:pointer}
.bnHm>.bnHmL>button span{flex:1}
.bnHm>.bnHmL>button b{display:none;color:#3d7031}
.bnHm>.bnHmL>button.on{background:rgba(61,112,49,.10);color:#2e5a25}
.bnHm>.bnHmL>button.on b{display:inline}
.bnHm>.bnHmL>button+button{margin-top:2px}
.bnHmOc{display:none!important}
.bnHmSelB{display:none}
.ruHm{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1fr);gap:6px 8px;margin:4px 0 6px}
.ruHm .bnHm{margin:0;min-width:0}
.ruHm .bnHm>.bnHmB{padding:6px 8px 6px 12px;gap:6px}
.ruHm .bnHm .bnHmT b{font-size:14.5px}
.ruHm .bnHm .bnHmT small{font-size:11px}
.ruHm .bnHm .bnHmF{width:26px;height:26px}
.ruHm .bnHm>.bnHmL{min-width:230px}
.ruHm .bnHm:nth-child(2n)>.bnHmL{left:auto;right:0}
input.bnBusca{display:block;width:100%!important;box-sizing:border-box;min-height:50px;padding:12px 16px!important;font-size:16px!important;border:1.5px solid #d6e2d1!important;border-radius:14px!important;background:#fff;margin:8px 0 4px!important}
details.bnInfo{margin:4px 0 2px}details.bnInfo>summary{cursor:pointer;font-size:13.5px;font-weight:700;color:#5b6b60;list-style:none}details.bnInfo>summary::-webkit-details-marker{display:none}
details.bnInfo[open]>summary{margin-bottom:4px}`;
document.head.appendChild(css);
const X=s=>String(s||'').replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const txt=b=>(b.textContent||'').replace(/\p{Extended_Pictographic}️?‍?\s*/gu,'').trim();

/* src: la caja con los botones de siempre · tit: el nombre del filtro · tit0: el texto de la primera opción («Todas»…) */
function hm(src,tit,extra,fuera){if(!src||src.dataset.bnHm)return null;src.dataset.bnHm='1';
  const f=document.createElement('div');f.className='bnHm m6Hm noFB';
  f.innerHTML=`<button class="bnHmB" type="button" aria-expanded="false"><span class="bnHmT"><small></small><b></b></span><span class="bnHmF" aria-hidden="true">▾</span></button><div class="bnHmL" role="menu"></div>`;
  src.before(f);
  // otras hojas de estilo ponen estos botones con «display:flex !important»: se esconden desde el propio elemento, que manda más
  const oculta=()=>[src,...(extra||[])].forEach(e=>{if(e&&e.style.getPropertyPriority('display')!=='important'){e.classList.add('bnHmOc');e.style.setProperty('display','none','important');}});oculta();
  const bt=f.querySelector('.bnHmB'),L=f.querySelector('.bnHmL');
  const cerrar=()=>{f.classList.remove('abierto');bt.setAttribute('aria-expanded','false');};
  bt.onclick=e=>{e.stopPropagation();const o=!f.classList.contains('abierto');document.querySelectorAll('.m6Hm.abierto').forEach(x=>x.classList.remove('abierto'));f.classList.toggle('abierto',o);bt.setAttribute('aria-expanded',o);
    if(o){const on=L.querySelector('.on');if(on)L.scrollTop=on.offsetTop-L.clientHeight/2;}};
  let sig='';
  const pinta=()=>{const B=[...src.querySelectorAll(':scope>button')].filter(b=>b.style.display!=='none'&&!(fuera&&fuera.includes(txt(b))&&!b.classList.contains('on')));
    const s=B.map(b=>txt(b)+(b.classList.contains('on')?'*':'')).join('|');if(s===sig)return;sig=s;
    const i=B.findIndex(b=>b.classList.contains('on'));
    // 8 dic. 2026 (Pedro): sin las tres rayas y diciendo qué hay dentro: «Grupo · Aves, Anfibios, Arbustos y 10 más»
    const T0=typeof tit==='function'?tit():tit,T=typeof window.trT==='function'?trT(T0):T0,O=(B[0]&&/^(tod[oa]s?|cualquier)\b/i.test(txt(B[0]))?B.slice(1):B).map(txt);
    f.querySelector('.bnHmT small').textContent=O.length?`${T} · ${O.slice(0,3).join(', ')}${O.length>3?' y '+(O.length-3)+' más':''}`:T;
    f.querySelector('.bnHmT b').textContent=i>=0?txt(B[i]):(B[0]?txt(B[0]):'');
    f.classList.toggle('on',i>0);   // con un filtro puesto (no el «Todas»), el botón se marca en verde
    L.innerHTML=B.map((b,k)=>`<button type="button" role="menuitem" data-k="${k}" class="${k===i?'on':''}"><span>${X(txt(b))}</span><b aria-hidden="true">✓</b></button>`).join('');
    L.querySelectorAll('[data-k]').forEach(x=>x.onclick=e=>{e.stopPropagation();cerrar();const b=B[+x.dataset.k];if(b)b.click();setTimeout(pinta,0);});};
  pinta();new MutationObserver(()=>{oculta();sig='';pinta();}).observe(src,{childList:true,subtree:true,attributes:true,attributeFilter:['class','style']});
  f._pinta=pinta;return f;}
window.bnHmFiltro=hm;window.bnHmSel=(s,t)=>hmSel(s,t);

/* ---------- 🦋 Flora y fauna ---------- */
function flora(){const sec=$('t-biodiversidad');if(!sec)return;
  const tp=$('biTp');if(tp&&!tp.dataset.bnHm)hm(tp,'Tipo');
  /* 9 dic. 2026 (Pedro): la explicación de arriba, plegada; el buscador encima del primer desplegable y más grueso;
     fuera «Solo lo que se ve este mes» */
  const card=tp&&tp.closest('.card');
  if(card&&!card.dataset.bnFl){const nt=card.querySelector(':scope>.note');if(nt){card.dataset.bnFl='1';const d=document.createElement('details');d.className='bnInfo';
      d.innerHTML='<summary>ℹ️ Sobre estas fichas</summary>';d.appendChild(nt);card.querySelector(':scope>b').after(d);}}
  const q=$('biQ'),pr=card&&card.querySelector('.bnHm');if(q&&pr&&q.nextElementSibling!==pr){pr.before(q);q.classList.add('bnBusca');}
  const mes=$('biMes');if(mes){if(mes.checked){mes.checked=false;mes.dispatchEvent(new Event('change'));}const l=mes.closest('label');if(l)l.style.setProperty('display','none','important');}
  [['biGBc','Grupo'],['biZBc','Zona']].forEach(([id,t])=>{const b=$(id);if(!b||b.dataset.bnHm)return;
    const tl=b.previousElementSibling&&b.previousElementSibling.classList.contains('bcTit')?b.previousElementSibling:null;hm(b,t,[tl],id==='biGBc'?['Setas','Arbustos']:null);});   // 8 dic. 2026 (Pedro): Setas y Arbustos ya están en «Tipo»: no se repiten en «Grupo»
  // en «Flores» y «Temporada» no hay grupos ni zonas: se esconden también sus desplegables
  const on=tp&&tp.querySelector('button.on'),sin=!!on&&/^(Flores|__temp)$/.test(on.dataset.v||''),sinG=sin||(!!on&&/^(Setas|Arbustos)$/.test(on.dataset.v||''));
  ['biGBc','biZBc'].forEach(id=>{const b=$(id),f=b&&b.previousElementSibling&&b.previousElementSibling.classList.contains('bnHm')?b.previousElementSibling:null;
    if(f)f.style.display=(id==='biGBc'?sinG:sin)?'none':'';});}

/* ---------- ⛽ Gasolineras (8 dic. 2026, Pedro): Combustible y Empresa, en dos desplegables ---------- */
function gas(){const fb=$('gsFuelBc');if(fb&&!fb.dataset.bnHm){const tl=fb.previousElementSibling&&fb.previousElementSibling.classList.contains('bcTit')?fb.previousElementSibling:null;hm(fb,'Combustible',[tl]);}
  const em=$('gsEmp');if(em&&!em.dataset.bnHm)hm(em,'Empresa',[$('gsEmpT')]);
  // con «Recarga eléctrica» no hay empresas: se esconde su desplegable
  const f=em&&em.previousElementSibling&&em.previousElementSibling.classList.contains('bnHm')?em.previousElementSibling:null,s=$('gsFuel');
  if(f)f.style.display=s&&s.value==='rec'?'none':'';}

/* ---------- un <select> como desplegable: por debajo, unos botones escondidos que cambian el select ---------- */
function hmSel(sel,tit){if(!sel||sel.dataset.bnHmS)return null;sel.dataset.bnHmS='1';
  const c=document.createElement('div');c.className='bnHmSelB';
  const pinta=()=>{c.innerHTML=[...sel.options].map(o=>`<button type="button" class="${o.value===sel.value?'on':''}" data-v="${X(o.value)}">${X(o.textContent)}</button>`).join('');
    c.querySelectorAll('button').forEach(b=>b.onclick=()=>{sel.value=b.dataset.v;sel.dispatchEvent(new Event('change',{bubbles:true}));pinta();});};
  pinta();sel.addEventListener('change',()=>{if(!c.querySelector('button.on')||c.querySelector('button.on').dataset.v!==sel.value)pinta();});
  new MutationObserver(pinta).observe(sel,{childList:true});   // las opciones que llegan después (p. ej. las cadenas de supermercados)
  sel.after(c);const f=hm(c,tit,[sel]);return f;}

/* ---------- 🥾 Rutas a pie (8 dic. 2026, Pedro): Tipo, Dureza, Zona, Distancia, Orden y Circular en desplegables, de dos en dos ---------- */
function rutas(){const g=$('ruG'),F=document.querySelector('#ruLista .ruFil');if(!g||!F||F.dataset.bnHm)return;F.dataset.bnHm='1';
  const box=document.createElement('div');box.className='ruHm';F.before(box);
  const pon=f=>{if(f)box.appendChild(f);};
  pon(hm(g,'Tipo'));pon(hmSel($('ruD'),'Dureza'));pon(hmSel($('ruZ'),'Zona'));pon(hmSel($('ruK'),'Distancia'));pon(hmSel($('ruO'),'Ordenar'));
  // «Solo circulares»: un botón que se enciende y se apaga
  const c=$('ruC');if(c){const b=document.createElement('div');b.className='bnHm ruCirc';
    b.innerHTML=`<button class="bnHmB" type="button"><span class="bnHmT"><small>${trT('Forma')}</small><b></b></span><span class="bnHmF" aria-hidden="true">⟳</span></button>`;
    const p=()=>{b.querySelector('b').textContent=trT(c.checked?'Solo circulares':'Todas');b.classList.toggle('on',c.checked);};
    b.querySelector('button').onclick=()=>{c.checked=!c.checked;c.dispatchEvent(new Event('change',{bubbles:true}));p();};p();box.appendChild(b);}
  F.style.setProperty('display','none','important');}
function trT(t){return typeof window.trT==='function'?window.trT(t):t;}

/* ---------- 🚧 Incidencias (8 dic. 2026, Pedro): los tipos (Todas, Obras, Meteorológicas…) en un desplegable ---------- */
function incid(){const c=$('inCats');if(c&&!c.dataset.bnHm&&c.querySelector('button'))hm(c,'Incidencias');}

/* ---------- 📰 Titulares de otros medios (9 dic. 2026, Pedro): el tipo en un desplegable y sin elegir medio ---------- */
function titulares(){const c=$('nwC');if(c&&!c.dataset.bnHm&&c.querySelector('button'))hm(c,'Tipo de noticia');
  const f=$('nwF');if(f){const ch=f.closest('.msChip')||f;ch.style.setProperty('display','none','important');if(f.value){f.value='';f.dispatchEvent(new Event('change'));}}}

/* ---------- las demás listas de botones largas (bcChips) ---------- */
const NOM={coZBc:'Zona',coEBc:'Cocina',doZBc:'Zona',paTBc:'Tipo',paZBc:'Zona',gsFuelBc:'Combustible'};
function otras(){document.querySelectorAll('.bcChips').forEach(b=>{if(b.dataset.bnHm||b.id==='biGBc'||b.id==='biZBc'||b.id==='gsFuelBc')return;
  if(b.querySelectorAll(':scope>button').length<=6)return;   // pocas opciones: se quedan en botones
  const tl=b.previousElementSibling&&b.previousElementSibling.classList.contains('bcTit')?b.previousElementSibling:null;
  hm(b,NOM[b.id]||(tl?tl.textContent:'Filtro'),[tl]);});}

function repasa(){try{titulares();}catch(e){}try{incid();}catch(e){}try{rutas();}catch(e){}try{flora();}catch(e){}try{gas();}catch(e){}try{otras();}catch(e){}}
let tm=0;const pide=()=>{clearTimeout(tm);tm=setTimeout(repasa,60);};
['t-biodiversidad','t-comer','t-dormir','t-cocina','t-patrimonio','t-gas','t-monte','t-incid','t-titulares'].forEach(k=>{const s=$(k);if(s)new MutationObserver(pide).observe(s,{childList:true,subtree:true,attributes:true,attributeFilter:['class']});});
if(typeof window.showTab==='function'){const _st=window.showTab;window.showTab=function(){const r=_st.apply(this,arguments);setTimeout(repasa,350);setTimeout(repasa,1200);return r;};}
repasa();
// el «atrás» del móvil primero cierra la lista abierta
setTimeout(()=>{const _a=window.basatinaAtras;if(typeof _a!=='function')return;window.basatinaAtras=function(){const o=document.querySelector('.bnHm.abierto');if(o){o.classList.remove('abierto');return true;}return _a.apply(this,arguments);};},0);
try{Object.assign(I18N.eu,{'Grupo':'Taldea','Zona':'Eremua','Tipo':'Mota','Cocina':'Sukaldaritza'});Object.assign(I18N.en,{'Grupo':'Group','Zona':'Area','Tipo':'Type','Cocina':'Cuisine'});Object.assign(I18N.fr,{'Grupo':'Groupe','Zona':'Zone','Tipo':'Type','Cocina':'Cuisine'});}catch(e){}
})();
