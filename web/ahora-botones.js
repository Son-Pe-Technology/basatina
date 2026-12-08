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
.taDet:empty{display:none}`;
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

function abre(c){const k=clave(c),id=MAPA[k],det=$(id);if(!det)return;
  if(ABIERTO&&ABIERTO.det===id&&ABIERTO.k===k){cierra();return;}
  cierra(true);
  const [a,b]=huecos(),hueco=c.closest('#tNow')?a:b;hueco.appendChild(det);
  det.classList.remove('taOff');
  if(det.classList.contains('msPl'))det.classList.add('abierto');   // los plegables (presión, polen), abiertos del todo
  ABIERTO={det:id,k};marca();
  setTimeout(()=>{try{const r=det.getBoundingClientRect();if(r.top>window.innerHeight*.75||r.top<60)det.scrollIntoView({behavior:'smooth',block:'start'});}catch(e){}},60);}
function cierra(sin){if(ABIERTO){const d=$(ABIERTO.det);if(d)d.classList.add('taOff');}ABIERTO=null;if(!sin)marca();}
function marca(){sec.querySelectorAll('.taC.taBt').forEach(c=>c.classList.toggle('on',!!ABIERTO&&MAPA[clave(c)]===ABIERTO.det&&clave(c)===ABIERTO.k));}

// preparar: cuadros como botones y apartados escondidos (salvo el abierto)
let ocupado=false;
function prepara(){if(ocupado)return;ocupado=true;
  try{cuadrosNuevos();const [,hb]=huecos();
    // la franja del sol y la luna, debajo de lo desplegado (si no, el apartado se abría por debajo de ella)
    const sl=$('tExtra').querySelector('.taSL');if(sl){const v=$('taSLfuera');if(v&&v!==sl)v.remove();sl.id='taSLfuera';hb.after(sl);}
    sec.querySelectorAll('#tNow .taC,#tExtra .taC').forEach(c=>{const k=clave(c);if(!k||!MAPA[k])return;
      if(!c.classList.contains('taBt')){c.classList.add('taBt');c.setAttribute('role','button');c.tabIndex=0;
        c.addEventListener('click',()=>abre(c));c.addEventListener('keydown',e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();abre(c);}});}});
    DETS.forEach(id=>{const d=$(id);if(!d)return;
      if(ABIERTO&&ABIERTO.det===id){d.classList.remove('taOff');return;}
      d.classList.add('taOff');
      // que vivan en su hueco (debajo de su fila de cuadros), no sueltos por la pantalla
      const [a,b]=huecos(),h=(id==='lpBox')?a:b;if(d.parentNode!==h)h.appendChild(d);});
    marca();
  }catch(e){}finally{ocupado=false;}}

// cada vez que algo se repinta en la pantalla
let tm=null;new MutationObserver(()=>{clearTimeout(tm);tm=setTimeout(prepara,60);}).observe(sec,{childList:true,subtree:true});
prepara();

// botón «atrás» del móvil: si hay un apartado desplegado, primero se pliega
const _at=window.basatinaAtras;if(typeof _at==='function')window.basatinaAtras=function(){
  if(ABIERTO&&sec.classList.contains('on')&&getComputedStyle(sec).display!=='none'){cierra();return true;}return _at.apply(this,arguments);};

try{Object.assign(I18N.eu,{'Presión':'Presioa','Hora a hora':'Orduz ordu','Próximas 48 h':'Hurrengo 48 orduak','subiendo':'igotzen','bajando':'jaisten','estable':'egonkor','en 12 h':'12 ordutan','lluvia, viento y temperatura de cada hora':'ordu bakoitzeko euria, haizea eta tenperatura','cargando…':'kargatzen…'});
  Object.assign(I18N.en,{'Presión':'Pressure','Hora a hora':'Hour by hour','Próximas 48 h':'Next 48 h','subiendo':'rising','bajando':'falling','estable':'steady','en 12 h':'in 12 h','lluvia, viento y temperatura de cada hora':'rain, wind and temperature every hour','cargando…':'loading…'});
  Object.assign(I18N.fr,{'Presión':'Pression','Hora a hora':'Heure par heure','Próximas 48 h':'48 prochaines h','subiendo':'en hausse','bajando':'en baisse','estable':'stable','en 12 h':'en 12 h','lluvia, viento y temperatura de cada hora':'pluie, vent et température heure par heure','cargando…':'chargement…'});}catch(e){}
})();
