/* =====================================================================
   🔘 EL TIEMPO · «AHORA» CON CUADROS QUE SE DESPLIEGAN (8 dic. 2026, lo pidió Pedro con la «foto 1.0»)
   La pantalla era muy larga. Ahora los cuadros pequeños de arriba son botones: al tocar uno se despliega
   justo debajo el apartado completo que le toca, y al tocarlo otra vez se pliega. Solo uno abierto a la vez.
     Lluvia hoy · Próximas 3 horas → la lluvia pueblo a pueblo («No se espera lluvia…», #lpBox, lluvia-pueblos.js)
     Viento                        → «Viento ahora» (#tdAhora, tiempo-detalle.js)
     Polen                         → «Polen en el aire» (#tPol, servicios-ui.js)
     Presión (cuadro nuevo)        → «Presión atmosférica» con barómetro y gráfica (#tPP, servicios-ui.js + ampliacion.js)
     Hora a hora (cuadro nuevo)    → la tabla de las próximas 48 horas (#tdHoras, tiempo-detalle.js)
   Los apartados no se rehacen: se mueven debajo de su fila de cuadros y se esconden o se enseñan.
   Como cada archivo los vuelve a pintar por su id, siguen funcionando igual (cambio de pueblo, etc.).
   8 dic. 2026 (noche, Pedro): «Próximas 3 horas» quitado (daba lo mismo que «Lluvia hoy») y cada cuadro abre
   su apartado en una PANTALLA NUEVA (encima de todo, con «← Volver»), en vez de desplegarlo más abajo.
   ===================================================================== */
(function(){
const $=id=>document.getElementById(id);
const sec=$('t-tiempo');if(!sec||!$('tNow')||!$('tExtra'))return;
// cuadro (por su título) → apartado que despliega
const MAPA={'Lluvia hoy':'lpBox','Próximas 3 horas':'lpBox','Viento':'tdAhora','Polen':'tPol','Presión':'tPP','Hora a hora':'tdHoras'};
const DETS=[...new Set(Object.values(MAPA))];
let ABIERTO=null;   // {det, cuadro}

const st=document.createElement('style');st.textContent=`
.taC.taBt{cursor:pointer;position:relative;-webkit-tap-highlight-color:transparent;transition:box-shadow .15s,border-color .15s}
.taC.taBt:active{transform:scale(.98)}
.taC.taBt:after{content:'';position:absolute;top:13px;right:12px;width:7px;height:7px;border-right:2px solid #3d7031;border-bottom:2px solid #3d7031;transform:rotate(45deg);transition:transform .2s;opacity:.75}
.taC.taBt.on{border-color:#3d7031;box-shadow:0 0 0 2px rgba(61,112,49,.25)}
.taC.taBt.on:after{transform:rotate(-135deg);top:17px}
.taOff{display:none!important}
.taDet>.card{margin:10px 0 0!important;box-shadow:none!important;border:1px solid rgba(61,112,49,.22)!important;background:#fbfdf9!important}
.taDet:empty{display:none}
.taC.taQuita{display:none!important}
.taG .taC.taAncho{grid-column:1/-1}
.taC.taBt:after{transform:rotate(-45deg)!important;top:15px!important}
#taPant{position:fixed;left:0;right:0;bottom:0;top:var(--taTop,0px);z-index:43;background:var(--bg,#f3f5f1);display:flex;flex-direction:column;animation:taEntra .18s ease-out}
@keyframes taEntra{from{transform:translateX(30px);opacity:.4}to{transform:none;opacity:1}}
#taPant .taPC{flex:none;display:flex;align-items:center;gap:10px;padding:10px 12px;background:#fff;border-bottom:1px solid #e3e9e0;box-shadow:0 2px 8px rgba(0,0,0,.06)}
#taPant .taPC button{border:0;background:#eef4ec;color:#2e5a25;font:inherit;font-weight:800;font-size:15px;padding:9px 14px;border-radius:12px;cursor:pointer}
#taPant .taPC b{font-size:18px;flex:1;min-width:0;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
#taPant .taPB{flex:1;overflow-y:auto;-webkit-overflow-scrolling:touch;padding:10px 12px calc(96px + env(safe-area-inset-bottom))}
#taPant .taPB>*{display:block!important}
#taPant .taPB>.card,#taPant .taPB .card{margin:0 0 10px!important}`;
document.head.appendChild(st);

// sitios donde se despliega: debajo de la 1.ª fila de cuadros (dentro de la tarjeta, tras #tNow) y debajo de la 2.ª (tras #tExtra)
function huecos(){let a=$('taDetA'),b=$('taDetB');const now=$('tNow'),ex=$('tExtra');
  if(!a){a=document.createElement('div');a.id='taDetA';a.className='taDet';now.after(a);}
  if(!b){b=document.createElement('div');b.id='taDetB';b.className='taDet';ex.after(b);}
  return [a,b];}

// los dos cuadros nuevos (presión y hora a hora), en la 2.ª fila
const ICP='<svg width="16" height="16" viewBox="0 0 24 24" aria-hidden="true"><g fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><circle cx="12" cy="13" r="8"/><path d="M12 13l4-4M8 5.5 7 4M16 5.5 17 4"/></g></svg>';
const ICH='<svg width="16" height="16" viewBox="0 0 24 24" aria-hidden="true"><g fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><rect x="3.5" y="4.5" width="17" height="16" rx="2.5"/><path d="M3.5 9.5h17M8 3v3M16 3v3M8 13h2M14 13h2M8 17h2"/></g></svg>';
function cuadrosNuevos(){const g=$('tExtra')&&$('tExtra').querySelector('.taG');if(!g)return;
  const P=window.PPD,fmt=(v,n)=>typeof fmtN==='function'?fmtN(v,n):v.toFixed(n);
  let pr=g.querySelector('[data-ta="presion"]');
  if(!pr){pr=document.createElement('div');pr.className='taC';pr.dataset.ta='presion';g.appendChild(pr);}
  const val=P&&P.p!=null?Math.round(P.p)+' hPa':'—',d=P&&P.d12!=null?P.d12:null;
  const pos=P&&P.p!=null?Math.max(0,Math.min(100,(P.p-980)/(1045-980)*100)):50;
  const html=`<span class="taL">${ICP}<span>Presión</span></span><span class="taV">${val}</span>
    <div class="taB"><i style="width:${pos}%;background:#5c6bc0"></i></div>
    <span class="taS">${d==null?'<span>cargando…</span>':d>=1?`▲ <span>subiendo</span> (${'+'+fmt(d,1)} <span>en 12 h</span>)`:d<=-1?`▼ <span>bajando</span> (${fmt(d,1)} <span>en 12 h</span>)`:'<span>estable</span>'}</span>`;
  if(pr.dataset.h!==html){pr.innerHTML=html;pr.dataset.h=html;}
  if(!g.querySelector('[data-ta="horas"]')){const h=document.createElement('div');h.className='taC';h.dataset.ta='horas';
    h.innerHTML=`<span class="taL">${ICH}<span>Hora a hora</span></span><span class="taV" style="font-size:18px"><span>Próximas 48 h</span></span><span class="taS"><span>lluvia, viento y temperatura de cada hora</span></span>`;
    g.appendChild(h);}
  // que «Presión» y «Hora a hora» queden siempre los últimos
  g.appendChild(pr);g.appendChild(g.querySelector('[data-ta="horas"]'));}

const titulo=c=>{const s=c.querySelector('.taL>span');return s?s.textContent.trim():'';};
// mientras el idioma no sea castellano, el título viene traducido: se guarda el original al pintar
function clave(c){if(c.dataset.taK)return c.dataset.taK;const t=titulo(c);
  const tr=x=>{try{return ['eu','en','fr'].some(l=>I18N[l]&&I18N[l][x]===t);}catch(e){return false;}};
  const k=Object.keys(MAPA).find(x=>x===t||tr(x))||
  (c.dataset.ta==='presion'?'Presión':c.dataset.ta==='horas'?'Hora a hora':null);if(k)c.dataset.taK=k;return k;}

const TIT={'Lluvia hoy':'🌧️ Lluvia','Viento':'💨 Viento','Polen':'🌼 Polen','Presión':'🧭 Presión atmosférica','Hora a hora':'🕐 Hora a hora'};
let SCR=0;
function abre(c){const k=clave(c),id=MAPA[k],det=$(id);if(!det)return;
  cierra(true);
  SCR=window.scrollY;
  const P=document.createElement('div');P.id='taPant';P.setAttribute('role','dialog');
  const tt=TIT[k]||k;P.innerHTML=`<div class="taPC"><button type="button" id="taPVol">← ${typeof trT==='function'?trT('Volver'):'Volver'}</button><b>${tt}</b></div><div class="taPB"></div>`;
  // 8 dic. 2026 (Pedro): la cabecera con el logo de BasatiNA y la barra de abajo siguen viéndose; la pantalla va entre las dos
  const hd=document.querySelector('header');P.style.setProperty('--taTop',Math.max(0,hd?Math.round(hd.getBoundingClientRect().bottom):0)+'px');
  document.body.appendChild(P);P.querySelector('.taPB').appendChild(det);
  det.classList.remove('taOff');
  if(det.classList.contains('msPl'))det.classList.add('abierto');   // los plegables (presión, polen), abiertos del todo
  $('taPVol').onclick=()=>cierra();
  document.documentElement.style.overflow='hidden';
  ABIERTO={det:id,k};marca();
  // los mapas y gráficas que se dibujan según su tamaño, se vuelven a dibujar ya en la pantalla nueva
  setTimeout(()=>window.dispatchEvent(new Event('resize')),80);}
function cierra(sin){const P=$('taPant');
  if(ABIERTO){const d=$(ABIERTO.det);if(d){d.classList.add('taOff');const [a,b]=huecos();(ABIERTO.det==='lpBox'?a:b).appendChild(d);}}
  if(P)P.remove();document.documentElement.style.overflow='';
  const ab=!!ABIERTO;ABIERTO=null;if(!sin)marca();if(ab&&!sin)setTimeout(()=>window.scrollTo(0,SCR),10);}
function marca(){sec.querySelectorAll('.taC.taBt').forEach(c=>c.classList.toggle('on',!!ABIERTO&&MAPA[clave(c)]===ABIERTO.det&&clave(c)===ABIERTO.k));}

// preparar: cuadros como botones y apartados escondidos (salvo el abierto)
let ocupado=false;
function prepara(){if(ocupado)return;ocupado=true;
  try{cuadrosNuevos();const [,hb]=huecos();
    // la franja del sol y la luna, debajo de lo desplegado (si no, el apartado se abría por debajo de ella)
    const sl=$('tExtra').querySelector('.taSL');if(sl){const v=$('taSLfuera');if(v&&v!==sl)v.remove();sl.id='taSLfuera';hb.after(sl);}
    sec.querySelectorAll('#tNow .taC,#tExtra .taC').forEach(c=>{const k=clave(c);
      if(k==='Próximas 3 horas'){c.classList.add('taQuita');return;}
      if(k==='Lluvia hoy')c.classList.add('taAncho');   // al quitar su pareja, «Lluvia hoy» ocupa la fila entera
      if(!k||!MAPA[k])return;
      if(!c.classList.contains('taBt')){c.classList.add('taBt');c.setAttribute('role','button');c.tabIndex=0;
        c.addEventListener('click',()=>abre(c));c.addEventListener('keydown',e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();abre(c);}});}});
    DETS.forEach(id=>{const d=$(id);if(!d)return;
      if(ABIERTO&&ABIERTO.det===id){d.classList.remove('taOff');return;}
      if(d.closest('#taPant'))return;
      d.classList.add('taOff');
      // que vivan en su hueco (debajo de su fila de cuadros), no sueltos por la pantalla
      const [a,b]=huecos(),h=(id==='lpBox')?a:b;if(d.parentNode!==h)h.appendChild(d);});
    marca();
  }catch(e){}finally{ocupado=false;}}

// cada vez que algo se repinta en la pantalla
let tm=null;new MutationObserver(()=>{clearTimeout(tm);tm=setTimeout(prepara,60);}).observe(sec,{childList:true,subtree:true});
prepara();
if(typeof window.showTab==='function'){const _st=window.showTab;window.showTab=function(){if(ABIERTO||$('taPant'))cierra(true);return _st.apply(this,arguments);};}

// botón «atrás» del móvil: si hay un apartado desplegado, primero se pliega
const _at=window.basatinaAtras;if(typeof _at==='function')window.basatinaAtras=function(){
  if(ABIERTO||$('taPant')){cierra();return true;}return _at.apply(this,arguments);};

try{Object.assign(I18N.eu,{'Presión':'Presioa','Hora a hora':'Orduz ordu','Próximas 48 h':'Hurrengo 48 orduak','subiendo':'igotzen','bajando':'jaisten','estable':'egonkor','en 12 h':'12 ordutan','lluvia, viento y temperatura de cada hora':'ordu bakoitzeko euria, haizea eta tenperatura','cargando…':'kargatzen…'});
  Object.assign(I18N.en,{'Presión':'Pressure','Hora a hora':'Hour by hour','Próximas 48 h':'Next 48 h','subiendo':'rising','bajando':'falling','estable':'steady','en 12 h':'in 12 h','lluvia, viento y temperatura de cada hora':'rain, wind and temperature every hour','cargando…':'loading…'});
  Object.assign(I18N.fr,{'Presión':'Pression','Hora a hora':'Heure par heure','Próximas 48 h':'48 prochaines h','subiendo':'en hausse','bajando':'en baisse','estable':'stable','en 12 h':'en 12 h','lluvia, viento y temperatura de cada hora':'pluie, vent et température heure par heure','cargando…':'chargement…'});}catch(e){}
})();
