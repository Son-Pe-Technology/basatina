/* =====================================================================
   ☰ APARTADOS EN UN DESPLEGABLE (8 dic. 2026, noche, lo pidió Pedro) · se carga el último
   En las pantallas largas, arriba un desplegable con las tres rayas que lleva a cada apartado
   y solo se ve el elegido (así no salen todas las listas desplegadas una detrás de otra):
     🛒 Compras:      Supermercados · Mercados · Mercadillos · Productos de temporada
                      (Supermercados, por cadenas: hasta elegir una no sale la lista entera)
     🏠 Vivienda:     Alquiler y compra · Simulador de hipotecas · Cambiar mi hipoteca · Ofertas · Vivienda pública · Antes de firmar
     💼 Empleo:       los tipos de ofertas (Oficial, Portales, Empleo público…) · Buscar un trabajo · Consejos
     🤝 Voluntariado: los temas (Por dónde empezar, Personas mayores, Animales…) · Próximas jornadas · Antes de empezar
     🐾 Peludos:      Veterinarios · Zonas para perros · Protectoras · Tiendas · Consejos
   Lo de siempre no se borra: se esconde, y al elegir se «pulsa» el botón de siempre o se enseña su tarjeta.
   ===================================================================== */
(function(){
const $=id=>document.getElementById(id);
const X=s=>String(s==null?'':s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const tr=t=>typeof window.trT==='function'?trT(t):t;
const limpia=t=>String(t||'').replace(/\p{Extended_Pictographic}️?‍?\s*/gu,'').replace(/\s*\(\d+\)\s*$/,'').trim();
const css=document.createElement('style');css.textContent=`
.apOc{display:none!important}
.apRay{margin:0 0 10px}
.apRay .bnHmI{flex:none;width:34px;height:34px;border-radius:9px;background:#3d7031;display:flex;flex-direction:column;justify-content:center;align-items:center;gap:4px}
.apRay .bnHmI i{display:block;width:17px;height:2.5px;border-radius:2px;background:#fff}
.apRay>.bnHmB{padding:7px 12px 7px 7px!important}`;
document.head.appendChild(css);

/* el desplegable: items = [[clave, nombre, explicación]], actual() = clave elegida, elige(clave) */
function rayas(sec,tit,items,actual,elige){
  const f=document.createElement('div');f.className='bnHm m6Hm noFB apRay';
  f.innerHTML=`<button class="bnHmB" type="button" aria-expanded="false"><span class="bnHmI" aria-hidden="true"><i></i><i></i><i></i></span><span class="bnHmT"><small></small><b></b></span><span class="bnHmF" aria-hidden="true">▾</span></button><div class="bnHmL" role="menu"></div>`;
  const bt=f.querySelector('.bnHmB'),L=f.querySelector('.bnHmL');
  const cerrar=()=>{f.classList.remove('abierto');bt.setAttribute('aria-expanded','false');};
  bt.onclick=e=>{e.stopPropagation();const o=!f.classList.contains('abierto');document.querySelectorAll('.m6Hm.abierto').forEach(x=>x.classList.remove('abierto'));f.classList.toggle('abierto',o);bt.setAttribute('aria-expanded',o);};
  const pinta=()=>{const I=typeof items==='function'?items():items,a=actual();
    const it=I.find(x=>x[0]===a);f.querySelector('small').textContent=tr(tit);f.querySelector('.bnHmT b').textContent=it?tr(it[1]):'';
    L.innerHTML=I.map(([k,n,d])=>`<button type="button" role="menuitem" data-k="${X(k)}" class="${k===a?'on':''}"><span>${X(tr(n))}${d?`<small style="display:block;font-weight:500;font-size:12.5px;color:#6b7a70">${X(tr(d))}</small>`:''}</span><b aria-hidden="true">✓</b></button>`).join('');
    L.querySelectorAll('[data-k]').forEach(b=>b.onclick=e=>{e.stopPropagation();cerrar();elige(b.dataset.k);setTimeout(pinta,30);window.scrollTo({top:Math.max(0,f.getBoundingClientRect().top+window.scrollY-110),behavior:'smooth'});});};
  // va debajo de la foto de cabecera y del desplegable de pestañas, si lo hay
  const ant=sec.querySelector(':scope>.m6Tabs:not(.apOc)')||sec.querySelector(':scope>#pvSec,:scope>.fsFoto');
  if(ant)ant.after(f);else sec.prepend(f);
  f._pinta=pinta;pinta();return f;}
// algunos estilos (retoques-28nov.js) ponen «display:grid !important» con mucha fuerza: se esconde desde el propio elemento
function oc(el,si){if(!el)return;el.classList.toggle('apOc',si);if(si)el.style.setProperty('display','none','important');else if(el.style.getPropertyPriority('display')==='important')el.style.removeProperty('display');}
const titulo=c=>{const b=c&&c.querySelector(':scope>b');return b?limpia(b.textContent):'';};

/* ---------- 🛒 Compras ---------- */
let COMPRAS=null;
function compras(){const S=$('t-super'),T=$('t-temporada'),seg=$('suSeg');if(!S||!seg||S.dataset.ap)return;S.dataset.ap='1';
  /* 21 dic. 2026 (Sonia): primero Mercados, luego Mercadillos y Supermercados; Productos de temporada ya tiene su sección y no sale aquí */
  const I=[['mercado','Mercados','Los mercados municipales'],['semana','Mercadillos','Los de cada semana, pueblo a pueblo'],['super','Supermercados','Por cadenas: BM, Eroski, Mercadona…']];
  const act=()=>{const o=seg.querySelector('button.on');return o?o.dataset.v:'mercado';};
  const elige=k=>{if(k==='temp'){showTab('temporada');return;}if(!S.classList.contains('on'))showTab('super');setTimeout(()=>{const b=seg.querySelector(`button[data-v="${k}"]`);if(b)b.click();},S.classList.contains('on')?0:200);};
  oc(seg,true);
  // el desplegable de pestañas de siempre (Supermercados / Temporada) sobra: este lleva a las dos
  [S,T].forEach(s=>{const m=s&&s.querySelector(':scope>.m6Tabs');if(m)oc(m,true);});
  const f=rayas(S,'Compras',I,act,elige);new MutationObserver(()=>{oc(seg,true);f._pinta();}).observe(seg,{subtree:true,attributes:true,attributeFilter:['class']});
  // supermercados: la cadena en un desplegable
  const sm=$('suM');if(sm&&window.bnHmSel){const d=bnHmSel(sm,'Cadena');COMPRAS=d;
    // el select venía metido en un «chip» de filtros-chips.js (sin altura): el desplegable sale fuera y el chip se esconde
    const chip=sm.closest('.msChip');if(d&&chip){const fila=chip.parentNode;(fila&&fila.children.length===1&&fila!==sm.closest('.card')?fila:chip).after(d);oc(chip,true);if(fila&&fila.children.length===0)oc(fila,true);}
    const vis=()=>{if(d)d.style.display=act()==='super'?'':'none';};vis();new MutationObserver(vis).observe(seg,{subtree:true,attributes:true,attributeFilter:['class']});
}}
// si el desplegable de pestañas se vuelve a pintar, se vuelve a esconder
function comprasTabs(){['t-super','t-temporada'].forEach(id=>{const s=$(id),m=s&&s.querySelector(':scope>.m6Tabs:not(.apOc)');if(m&&s.querySelector(':scope>.apRay')){oc(m,true);}});}

/* ---------- 🏠 Vivienda: cada tarjeta, un apartado ---------- */
function vivienda(){const S=$('t-vivienda');if(!S||S.dataset.ap)return;const C=[...S.querySelectorAll(':scope>.card')].filter(c=>titulo(c));if(C.length<2)return;S.dataset.ap='1';
  const NOM={'Vivienda en Navarra':['Alquiler y compra','Pisos y casas en los portales'],'¿Me compensa cambiar mi hipoteca?':['Cambiar mi hipoteca','¿Me compensa?']};
  const I=C.map((c,i)=>{const t=titulo(c),n=NOM[t];return [String(i),n?n[0]:t,n?n[1]:''];});
  let A='0';const pon=k=>{A=k;C.forEach((c,i)=>oc(c,String(i)!==k));setTimeout(()=>window.dispatchEvent(new Event('resize')),60);};
  rayas(S,'Vivienda',I,()=>A,pon);pon('0');}

/* ---------- 💼 Empleo: tipos de ofertas + Buscar un trabajo + Consejos ---------- */
function empleo(){const S=$('t-empleo'),emT=$('emT');if(!S||!emT||S.dataset.ap||!emT.querySelector('button'))return;S.dataset.ap='1';
  const lista=emT.closest('.card'),C=[...S.querySelectorAll(':scope>.card')],buscar=C.find(c=>/Buscar un trabajo/.test(titulo(c))),cons=C.find(c=>/Consejos/.test(titulo(c)));
  const cats=()=>[...emT.querySelectorAll('button')].map(b=>['c:'+(b.dataset.k||b.dataset.v||b.dataset.c||b.textContent.trim()),limpia(b.textContent),'Ofertas de trabajo'])
    .filter(x=>!/^todo$/i.test(x[1]));
  // 9 dic. 2026 (Pedro): «Buscar un trabajo» va dentro de Portales, y el botón grande del SNE solo en Oficial
  const SUB={'c:ofi':'Servicio Navarro de Empleo y oposiciones','c:portal':'Indeed, InfoJobs, Jooble…','c:contacto':'Jóvenes, entidades sociales y emprender'};
  const intro=C.find(c=>c.querySelector('#emSNE'));
  const I=()=>[...cats().map(x=>[x[0],x[1],SUB[x[0]]||x[2]]),['consejos','Consejos','Currículum, carta y entrevista']];
  let A=null;
  const actual=()=>A||(()=>{const o=emT.querySelector('button.on');return o&&!/^todo$/i.test(limpia(o.textContent))?'c:'+(o.dataset.k||o.dataset.v||o.dataset.c||o.textContent.trim()):'';})();
  const elige=k=>{A=k.startsWith('c:')?null:k;
    [lista,buscar,cons].forEach(c=>oc(c,true));if(intro)oc(intro,k!=='c:ofi');if(buscar&&k==='c:portal')oc(buscar,false);
    if(k==='consejos'&&cons)oc(cons,false);
    else{oc(lista,false);const v=k.slice(2);const b=[...emT.querySelectorAll('button')].find(x=>(x.dataset.k||x.dataset.v||x.dataset.c||x.textContent.trim())===v);if(b)b.click();}};
  oc(emT,true);
  const f=rayas(S,'Empleo',I,actual,elige);new MutationObserver(()=>{oc(emT,true);f._pinta();}).observe(emT,{subtree:true,childList:true,attributes:true,attributeFilter:['class']});
  // al entrar, el primer tipo de ofertas (el oficial)
  const c0=cats()[0];if(c0)elige(c0[0]);setTimeout(()=>f._pinta(),50);}

/* ---------- 🤝 Voluntariado: temas + Próximas jornadas + Antes de empezar ---------- */
function voluntariado(){const S=$('t-voluntariado'),voT=$('voT');if(!S||!voT||S.dataset.ap||!voT.querySelector('button'))return;S.dataset.ap='1';
  const lista=voT.closest('.card'),C=[...S.querySelectorAll(':scope>.card')],jor=C.find(c=>/Jornadas y acciones|Próximas jornadas/.test(titulo(c))),antes=C.find(c=>/Antes de empezar/.test(titulo(c)));
  const temas=()=>[...voT.querySelectorAll('button')].filter(b=>b.dataset.k!=='todo').map(b=>['t:'+b.dataset.k,limpia(b.textContent),'Entidades de voluntariado']);
  /* 21 dic. 2026 (Sonia): lo primero, las jornadas y acciones con fecha; luego las entidades por tema */
  const I=()=>[['jornadas','Jornadas y acciones','Recogidas, limpiezas, quedadas… con fecha'],...temas(),['antes','Antes de empezar','Lo que conviene saber']];
  let A=null;
  const actual=()=>A||(()=>{const o=voT.querySelector('button.on');return o?'t:'+o.dataset.k:'';})();
  const elige=k=>{A=k.startsWith('t:')?null:k;[lista,jor,antes].forEach(c=>oc(c,true));
    if(k==='jornadas'&&jor)oc(jor,false);else if(k==='antes'&&antes)oc(antes,false);
    else{oc(lista,false);const b=voT.querySelector(`button[data-k="${k.slice(2)}"]`);if(b)b.click();}};
  oc(voT,true);
  const f=rayas(S,'Voluntariado',I,actual,elige);
  // voT se vuelve a pintar entero con cada cambio (voluntariado.js): se mira su botón encendido
  new MutationObserver(()=>{oc(voT,true);if(!A)f._pinta();}).observe(voT,{childList:true});
  // los botones grandes de arriba (Personas, Animales, Medio ambiente) también eligen tema
  S.querySelectorAll('.voTop button').forEach(b=>b.addEventListener('click',()=>{A=null;[jor,antes].forEach(c=>oc(c,true));oc(lista,false);setTimeout(()=>f._pinta(),30);}));
  // al entrar, «Por dónde empezar» (con «Todo» salían cientos de entidades)
  elige(jor?'jornadas':'t:inicio');setTimeout(()=>f._pinta(),50);}

/* ---------- 🐾 Peludos ---------- */
function peludos(){const S=$('t-mascotas'),maT=$('maT');if(!S||!maT||S.dataset.ap||!maT.querySelector('button'))return;S.dataset.ap='1';
  const I=()=>[...maT.querySelectorAll('button')].map((b,i)=>[String(i),limpia(b.textContent),'']);
  const actual=()=>{const B=[...maT.querySelectorAll('button')],i=B.findIndex(b=>b.classList.contains('on'));return String(i<0?0:i);};
  const elige=k=>{const b=maT.querySelectorAll('button')[+k];if(b)b.click();};
  oc(maT,true);
  const f=rayas(S,'Peludos',I,actual,elige);
  // la lista de cada apartado sale cerrada («Ver los 33 sitios ▾»)
  // 22 dic. 2026 (Sonia): abierta, el mismo botón la vuelve a plegar (arriba y al final de la lista). En «Zonas para perros» va debajo del mapa y «Cerca de mí» no la abre
  const L=$('maL');let abierto=false;
  const boton=(cl,ab)=>{const b=document.createElement('div');b.className='row '+cl;b.innerHTML='<button class="btn" type="button" style="flex:1;padding:12px"></button>';
    b.onclick=()=>{abierto=ab===undefined?!abierto:ab;plegar();if(!abierto){const y=L.getBoundingClientRect().top;if(y<100)window.scrollTo({top:Math.max(0,y+window.scrollY-130)});}};return b;};
  const pon=(b,t,ab)=>{const x=b.firstChild;if(x.textContent!==t)x.textContent=t;x.setAttribute('aria-expanded',ab);};
  const plegar=()=>{if(!L)return;const F=[...L.querySelectorAll(':scope>.st')];let b=L.querySelector(':scope>.apVer'),z=L.querySelector(':scope>.apFin');
    const corta=F.length<=12,ver=corta||abierto;
    F.forEach(x=>{if(!ver)x.style.setProperty('display','none','important');else if(x.style.getPropertyPriority('display')==='important')x.style.removeProperty('display');});
    if(corta){if(b)b.remove();if(z)z.remove();return;}
    if(!b){b=boton('apVer');F[0].before(b);}
    pon(b,abierto?`📋 Plegar los ${F.length} sitios ▴`:`📋 Ver los ${F.length} sitios ▾`,abierto);
    if(abierto&&!z){z=boton('apFin',false);L.appendChild(z);}else if(!abierto&&z){z.remove();z=null;}
    if(z)pon(z,'Plegar la lista ▴',true);};
  if(L){new MutationObserver(plegar).observe(L,{childList:true});plegar();}
  // 20 dic. 2026: solo se vuelve a plegar al cambiar de apartado (antes, cualquier cambio de clase en los botones la plegaba y «Ver los sitios» no llegaba a abrirse)
  let ult=actual();new MutationObserver(()=>{const a=actual();if(a===ult)return;ult=a;abierto=false;plegar();}).observe(maT,{subtree:true,attributes:true,attributeFilter:['class']});
  const mb=$('maBus');if(mb)mb.addEventListener('click',e=>{if(e.target.closest('button')){const m=$('maMapC');abierto=!(m&&m.style.display!=='none');setTimeout(plegar,50);}});new MutationObserver(()=>{oc(maT,true);f._pinta();}).observe(maT,{subtree:true,childList:true,attributes:true,attributeFilter:['class']});}

/* ---------- 📸 Radares (9 dic. 2026, Pedro): en el desplegable ☰ de arriba (Incidencias · Radares · Cámaras…) ----------
   No es otra pantalla: es la de incidencias, con el mismo mapa, enseñando la lista de radares (y los radares encendidos
   en el mapa) en vez de las incidencias. showTab('radares') abre incidencias en modo radares. */
let RAD=false;
function radares(){const S=$('t-incid');if(!S||!S.classList.contains('on'))return;const rc=$('radCard');
  const inc=[$('inSum'),$('vialCard'),$('inCats')&&$('inCats').previousElementSibling&&$('inCats').previousElementSibling.classList.contains('bnHm')?$('inCats').previousElementSibling:null,
    [...S.querySelectorAll(':scope>.row')].find(r=>/atascos/i.test(r.textContent)),[...S.querySelectorAll(':scope>.card')].find(c=>/Lista/.test(titulo(c)||((c.querySelector('.cjCab b')||{}).textContent||'')))];
  inc.forEach(e=>oc(e,RAD));oc(rc,!RAD);
  if(RAD){const b=$('radOn');if(b&&/no$/.test(b.textContent.trim()))b.click();}
  // el desplegable de arriba marca «Radares»
  const m=S.querySelector(':scope>.m6Tabs');if(m){m.querySelectorAll('[data-x]').forEach(b=>b.classList.toggle('on',b.dataset.x===(RAD?'radares':'incid')));
    const on=m.querySelector('[data-x].on'),t=m.querySelector('.m6HmT');if(on&&t)t.textContent=on.textContent.replace('✓','').trim();}}
if(typeof window.showTab==='function'){const _st=window.showTab;window.showTab=function(t){
  if(t==='radares'){RAD=true;const r=_st.call(this,'incid');[0,150,600,1500].forEach(ms=>setTimeout(radares,ms));return r;}
  if(t==='incid'){RAD=false;[0,150,600].forEach(ms=>setTimeout(radares,ms));}
  return _st.apply(this,arguments);};}
// radCard se crea y se vuelve a pintar más tarde (radares-ui.js): se vuelve a mirar
(function(){const S=$('t-incid');if(S)new MutationObserver(()=>{clearTimeout(radares.t);radares.t=setTimeout(radares,60);}).observe(S,{childList:true});})();

function repasa(){[compras,comprasTabs,vivienda,empleo,voluntariado,peludos,radares].forEach(fn=>{try{fn();}catch(e){}});}
if(typeof window.showTab==='function'){const _st=window.showTab;window.showTab=function(t){const r=_st.apply(this,arguments);[100,500,1500].forEach(ms=>setTimeout(repasa,ms));return r;};}
repasa();setTimeout(repasa,1500);
try{Object.assign(I18N.eu,{'Compras':'Erosketak','Vivienda':'Etxebizitza','Empleo':'Enplegua','Voluntariado':'Boluntariotza','Peludos':'Iletsuak','Cadena':'Katea'});
  Object.assign(I18N.en,{'Compras':'Shopping','Vivienda':'Housing','Empleo':'Jobs','Voluntariado':'Volunteering','Peludos':'Pets','Cadena':'Chain'});
  Object.assign(I18N.fr,{'Compras':'Courses','Vivienda':'Logement','Empleo':'Emploi','Voluntariado':'Bénévolat','Peludos':'Animaux','Cadena':'Enseigne'});}catch(e){}
})();
