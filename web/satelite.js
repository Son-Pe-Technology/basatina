/* =====================================================================
   🛰️ SATÉLITE (7 dic. 2026, lo pidió Pedro) — pestaña «Satélite» de El tiempo (M6_FAM.tiempo en menu6.js)
   Cuatro fuentes abiertas, en este orden en la pantalla:

   1. Nubes ahora · Meteosat (EUMETSAT, EUMETView). Imagen cada 10 minutos del satélite Meteosat de tercera
      generación (MTG). La pide el móvil directamente (servicio WMS, permite CORS). La última hora disponible se
      saca del «GetCapabilities» de cada capa (EUM_CAPS). Capas en EUM_L. Animación de las últimas 2 horas
      (13 imágenes) solo si se pulsa «Ver las últimas 2 horas».
   2. Foto del día · NASA (GIBS, satélites VIIRS NOAA‑20 y NOAA‑21). Una foto al día hacia las 13–14 h.
      OJO: los satélites viejos Terra (MODIS) y Suomi NPP ya NO dan imagen (comprobado el 7 dic. 2026): no usarlos.
      Capas en GIBS_L. Incendios (anomalías térmicas) encima, si se activa.
   3. Navarra desde el Sentinel-2 · Copernicus. Lo prepara el robot tools/satelite.py (satelite.yml, una vez al día)
      y lo deja en la rama «satelite» (satelite.json + imágenes). Si no hay nada (faltan las claves), sale «Muy pronto».
   4. La Tierra hoy · NASA EPIC (satélite DSCOVR, a 1,5 millones de km). La API permite CORS: la pide el móvil.

   Mapas: pequeños y fijos (no se mueven al deslizar la pantalla); el botón ⛶ los abre a pantalla completa,
   donde se pueden mover y ampliar con los dedos (Meteosat y NASA vuelven a pedir la imagen de la zona vista).
   Encima de cada imagen se dibuja la silueta de Navarra (web/navarra-silueta.js) y algunas ciudades.
   Nombres internos: todo empieza por «sat» o «st…» para no chocar con otros archivos.
   ===================================================================== */
(function(){
if(typeof svSec!=='function')return;
const $=id=>document.getElementById(id);
const E=s=>(typeof esc==='function'?esc(s):String(s==null?'':s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c])));
const RAMA='https://raw.githubusercontent.com/Son-Pe-Technology/basatina/satelite/';
const EUM='https://view.eumetsat.int/geoserver/wms';
const EUM_CAPS=l=>`https://view.eumetsat.int/geoserver/mtg_fd/${l}/ows?service=WMS&version=1.3.0&request=GetCapabilities`;
const GIBS='https://gibs.earthdata.nasa.gov/wms/epsg4326/best/wms.cgi';
const EPIC='https://epic.gsfc.nasa.gov/';
const TZN='Europe/Madrid';

/* vistas: [clave, nombre, sur, oeste, norte, este] */
const VISTAS=[['nav','Navarra',41.75,-2.85,43.58,-0.40],['norte','Zona norte',40.9,-5.6,44.4,1.7],['pen','Península',35.6,-10.2,44.6,4.4]];
const CIU=[
 ['Pamplona',42.818,-1.644,'nav norte pen'],['Tudela',42.063,-1.606,'nav'],['Estella',42.671,-2.032,'nav'],['Tafalla',42.527,-1.674,'nav'],
 ['Sangüesa',42.575,-1.283,'nav'],['Elizondo',43.143,-1.516,'nav'],['Altsasu',42.897,-2.169,'nav'],
 ['Bilbao',43.263,-2.935,'norte pen'],['Donostia',43.318,-1.981,'norte'],['Vitoria',42.847,-2.672,'norte'],['Logroño',42.465,-2.445,'norte'],
 ['Zaragoza',41.649,-0.889,'norte pen'],['Santander',43.462,-3.810,'norte'],['Huesca',42.140,-0.408,'norte'],['Baiona',43.490,-1.475,'norte'],['Burgos',42.344,-3.697,'norte'],
 ['Madrid',40.417,-3.704,'pen'],['Barcelona',41.385,2.173,'pen'],['Lisboa',38.722,-9.139,'pen'],['Sevilla',37.389,-5.984,'pen'],['Valencia',39.470,-0.376,'pen'],['A Coruña',43.362,-8.411,'pen'],['Burdeos',44.838,-0.579,'pen']];

/* capas de Meteosat: [capa, nombre del botón, explicación] */
const EUM_L=[
 ['rgb_geocolour','Color real','De día, como se vería desde el espacio. De noche, las nubes salen en tonos fríos sobre las luces de las ciudades.'],
 ['ir105_hrfi','Infrarrojo','Las nubes según lo frías que están: cuanto más blancas, más altas y más frías (las de tormenta salen muy blancas). Sirve igual de día que de noche.'],
 ['rayos','Rayos','Los puntos amarillos, naranjas y rojos son los rayos de la última media hora, encima de las nubes. El satélite puede no ver alguno o situarlo unos kilómetros más allá. Si oyes truenos, ponte a cubierto aunque aquí no salga nada.'],
 ['rgb_fog','Niebla','Resalta las nieblas y las nubes bajas, como las de la Ribera y la Cuenca de Pamplona en invierno. Va mejor de noche y de madrugada.'],
 ['rgb_cloudtype','Tipo de nube','Distingue las nubes bajas, medias y altas por su color. Solo de día: de noche sale negra.']];
/* capas de la NASA: [capa, nombre, explicación] */
const GIBS_L=[
 ['VIIRS_NOAA20_CorrectedReflectance_TrueColor','Color real','Foto de un satélite de la NASA que pasa una vez al día, hacia la una del mediodía. Cada punto son unos 250 m.'],
 ['VIIRS_NOAA21_CorrectedReflectance_TrueColor','Otro satélite','La misma foto tomada por su satélite gemelo, unos 50 minutos antes. Sirve si en la primera hay huecos o nubes.'],
 ['VIIRS_NOAA20_CorrectedReflectance_BandsM3-I3-M11','Nieve','Colores especiales para ver la nieve: la nieve y el hielo salen en rojo anaranjado y las nubes de agua, en blanco. Así no se confunde la nieve con las nubes.']];
const FUEGO=['VIIRS_NOAA20_Thermal_Anomalies_375m_All','VIIRS_NOAA21_Thermal_Anomalies_375m_All'];

const st=document.createElement('style');st.textContent=`
.stBtns{display:grid;grid-template-columns:repeat(auto-fill,minmax(118px,1fr));gap:8px;margin:10px 0}
.stBtns button{border:1.5px solid #d6e2d1;background:#fff;color:#2f4a2a;border-radius:12px;padding:9px 8px;font:inherit;font-size:14px;font-weight:700;cursor:pointer;min-height:42px}
.stBtns button.on{background:#3d7031;border-color:#3d7031;color:#fff}
.stBtns button:disabled{opacity:.5}
/* 8 dic. 2026 (Pedro): los botones de opciones (Color real / Infrarrojo…, Navarra / Zona norte…) más pequeños y en una sola fila */
html body .stBtns.stBtns{display:flex!important;flex-wrap:nowrap!important;gap:5px!important;margin:8px 0!important;padding:4px!important;border:0!important;background:rgba(61,112,49,.07)!important;border-radius:14px!important;box-shadow:none!important}
html body .stBtns.stBtns>button{flex:1 1 0!important;min-width:0!important;min-height:34px!important;padding:6px 4px!important;font-size:13px!important;line-height:1.15!important;border-radius:10px!important;border:0!important;background:transparent!important;color:#2f4a2a!important;white-space:normal!important;max-width:none!important}
html body .stBtns.stBtns>button.on{background:#3d7031!important;color:#fff!important;box-shadow:0 1px 4px rgba(29,45,35,.25)!important}
html body .stBtns.stBtns>button:only-child{background:#fff!important;border:1.5px solid #d6e2d1!important}
.stMapa{position:relative;border-radius:14px;overflow:hidden;background:#0d1621;margin-top:6px}
.stMapa canvas{display:block;width:100%;touch-action:pan-y}
.stMapa .stHora{position:absolute;left:8px;top:8px;background:rgba(0,0,0,.6);color:#fff;font-size:13px;font-weight:700;border-radius:8px;padding:4px 8px;pointer-events:none}
.stMapa .stCarga{position:absolute;right:8px;top:8px;background:rgba(0,0,0,.55);color:#fff;font-size:12.5px;border-radius:8px;padding:4px 8px;pointer-events:none;display:none}
.stMapa .stFull{position:absolute;right:8px;bottom:8px;width:40px;height:40px;border-radius:10px;border:0;background:rgba(255,255,255,.92);font-size:20px;line-height:40px;padding:0;cursor:pointer;box-shadow:0 1px 4px rgba(0,0,0,.3)}
.stMapa .stAut{position:absolute;left:8px;bottom:6px;color:rgba(255,255,255,.85);font-size:10.5px;text-shadow:0 0 3px #000;pointer-events:none}
.stNota{font-size:13.5px;color:var(--mut);line-height:1.5;margin-top:8px}
.stDia{display:flex;align-items:center;gap:8px;margin:8px 0}
.stDia button{flex:none;border:1.5px solid #d6e2d1;background:#fff;color:#2f4a2a;border-radius:12px;padding:8px 12px;font:inherit;font-size:14px;font-weight:700;cursor:pointer}
.stDia button:disabled{opacity:.4}
.stDia b{flex:1;text-align:center;font-size:15px}
.stLeg{display:flex;height:10px;border-radius:5px;overflow:hidden;margin-top:8px}
.stLeg i{flex:1}
.stLegT{display:flex;justify-content:space-between;font-size:12px;color:var(--mut);margin-top:3px}
.stEmb{display:flex;gap:10px;align-items:center;border-top:1px solid var(--line);padding:10px 0;cursor:pointer}
.stEmb:first-child{border-top:0}
.stEmb img{flex:none;width:96px;height:72px;object-fit:cover;border-radius:10px;background:#ddd}
.stEmb .t{flex:1;line-height:1.4}.stEmb .t b{font-size:15px}.stEmb .t span{display:block;font-size:13.5px;color:var(--mut)}
.stTierra{display:block;width:100%;max-width:440px;margin:8px auto 0;border-radius:50%;background:#000;aspect-ratio:1}
#stFS{position:fixed;inset:0;z-index:9000;background:#05080c;display:flex;flex-direction:column}
#stFS canvas{flex:1 1 0;min-height:0;width:100%;touch-action:none;display:block}
#stFS .bar{display:flex;gap:8px;align-items:center;padding:10px;padding-top:calc(10px + env(safe-area-inset-top));background:rgba(0,0,0,.75);color:#fff}
#stFS .bar b{flex:1;font-size:15px}
#stFS .bar button{border:0;background:#fff;color:#222;border-radius:10px;padding:9px 14px;font:inherit;font-weight:700;font-size:14px}
#stFS .pie{color:rgba(255,255,255,.8);font-size:12px;padding:6px 10px calc(8px + env(safe-area-inset-bottom));background:rgba(0,0,0,.75)}`;
document.head.appendChild(st);

const btns=(id,L,sel)=>`<div class="stBtns" id="${id}">${L.map(([k,n])=>`<button data-k="${k}"${k===sel?' class="on"':''}>${E(n)}</button>`).join('')}</div>`;

svSec('satelite',`
<div class="card"><b>Nubes ahora · Meteosat</b>
 <div class="note">Las nubes vistas desde el satélite europeo Meteosat, a 36.000 km de altura. Llega una imagen nueva cada 10 minutos, con unos 20 minutos de retraso. El radar solo ve la lluvia; el satélite ve también las nubes que no llueven y la niebla.</div>
 ${btns('stEuL',EUM_L.map(x=>[x[0],x[1]]),'rgb_geocolour')}
 ${btns('stEuV',VISTAS.map(x=>[x[0],x[1]]),'nav')}
 <div class="stMapa" id="stEuBox"><canvas id="stEuCv"></canvas><div class="stHora" id="stEuHora"></div><div class="stCarga" id="stEuCarga">Cargando…</div>
  <div class="stAut">© EUMETSAT ${new Date().getFullYear()}</div><button class="stFull" id="stEuFull" aria-label="Ampliar">⛶</button></div>
 <div class="stBtns"><button id="stEuAnim">Ver las últimas 2 horas</button></div>
 <div class="stNota" id="stEuNota"></div></div>

<div class="card"><b>Foto del día · NASA</b>
 <div class="note">Una foto de verdad de Navarra cada día, hecha hacia la una del mediodía por los satélites de la NASA que dan la vuelta a la Tierra de polo a polo. La de hoy suele estar lista a media tarde.</div>
 ${btns('stGiL',GIBS_L.map(x=>[x[0],x[1]]),GIBS_L[0][0])}
 <div class="stBtns"><button id="stGiFuego">Incendios: no</button></div>
 <div class="stDia"><button id="stGiAnt">‹ Día antes</button><b id="stGiFecha"></b><button id="stGiSig">Día después ›</button></div>
 <div class="stMapa" id="stGiBox"><canvas id="stGiCv"></canvas><div class="stCarga" id="stGiCarga">Cargando…</div>
  <div class="stAut">NASA GIBS · VIIRS</div><button class="stFull" id="stGiFull" aria-label="Ampliar">⛶</button></div>
 <div class="stNota" id="stGiNota"></div></div>

<div class="card"><b>Navarra desde el Sentinel-2 · Copernicus</b>
 <div class="note">Los satélites europeos Sentinel-2 hacen fotos con mucho más detalle (10 m por punto), pero pasan cada pocos días. Juntamos lo más limpio de nubes de las últimas semanas.</div>
 <div id="stS2"><div class="stNota">Cargando…</div></div></div>

<div class="card"><b>La Tierra hoy · NASA EPIC</b>
 <div class="note">La Tierra entera, vista desde el satélite DSCOVR, a 1,5 millones de kilómetros (cuatro veces más lejos que la Luna). Hace unas 13 fotos al día, mientras la Tierra gira. Llegan con uno o dos días de retraso.</div>
 <div id="stEp"><div class="stNota">Cargando…</div></div></div>`);
try{TITLES.satelite='Satélite';PVS_ESC.satelite='cielo';}catch(e){}
try{if(window.BNA_DATOS)BNA_DATOS.satelite='Meteosat: © EUMETSAT (EUMETView) · Foto del día: NASA GIBS / Worldview (VIIRS NOAA-20 y NOAA-21) · Sentinel-2: contiene datos modificados de Copernicus Sentinel, procesados por BasatiNA (Copernicus Data Space Ecosystem) · La Tierra: NASA EPIC (DSCOVR) · silueta de Navarra: © Gobierno de Navarra (IDENA)';}catch(e){}

/* ---------------------------------------------------------------- utilidades */
const hhmm=d=>d.toLocaleTimeString('es-ES',{hour:'2-digit',minute:'2-digit',timeZone:TZN});
const fechaL=d=>d.toLocaleDateString('es-ES',{weekday:'long',day:'numeric',month:'long',timeZone:TZN});
const iso=d=>d.toISOString().slice(0,19)+'Z';
const ymdUTC=d=>d.toISOString().slice(0,10);
function cargaImg(src,cors){return new Promise(res=>{const im=new Image();if(cors)im.crossOrigin='anonymous';im.onload=()=>res(im);im.onerror=()=>res(null);im.src=src;});}
const silueta=()=>new Promise(res=>{if(window.NAV_SIL)return res(true);svLoad('navarra-silueta.js','NAV_SIL',res);});

/* Un mapa: lienzo con una vista (centro + ancho en grados de longitud) en proyección «plate carrée»,
   que es la misma de las imágenes WMS en EPSG:4326, así que encajan sin deformar nada. */
function Mapa(cv,o){
  const M={la:0,lo:0,sp:1,capas:[],o,cv};
  M.box=()=>{const W=cv.clientWidth||300,H=cv.clientHeight||300,k=Math.cos(M.la*Math.PI/180),dLa=M.sp*k*H/W;
    return {w:M.lo-M.sp/2,e:M.lo+M.sp/2,s:M.la-dLa/2,n:M.la+dLa/2,W,H};};
  M.vista=(s,w,n,e)=>{M.la=(s+n)/2;M.lo=(w+e)/2;const k=Math.cos(M.la*Math.PI/180),W=cv.clientWidth||300,H=cv.clientHeight||300;
    M.sp=Math.max(e-w,(n-s)/k*W/H);};
  M.draw=()=>{const r=Math.min(window.devicePixelRatio||1,2),W=cv.clientWidth,H=cv.clientHeight;if(W<10||H<10)return;
    if(cv.width!==Math.round(W*r)||cv.height!==Math.round(H*r)){cv.width=Math.round(W*r);cv.height=Math.round(H*r);}
    const x=cv.getContext('2d');x.setTransform(r,0,0,r,0,0);const b=M.box();
    const P=(la,lo)=>[W*(lo-b.w)/(b.e-b.w),H*(b.n-la)/(b.n-b.s)];
    x.fillStyle='#0d1621';x.fillRect(0,0,W,H);
    M.capas.forEach(c=>{if(!c||!c.im)return;const [x0,y0]=P(c.b[2],c.b[1]),[x1,y1]=P(c.b[0],c.b[3]);x.globalAlpha=c.a==null?1:c.a;x.drawImage(c.im,x0,y0,x1-x0,y1-y0);x.globalAlpha=1;});
    // silueta de Navarra
    if(window.NAV_SIL){x.lineJoin='round';for(const [col,lw] of [['rgba(0,0,0,.55)',3.2],['rgba(255,255,255,.95)',1.6]]){x.strokeStyle=col;x.lineWidth=lw;
      window.NAV_SIL.forEach(r=>{x.beginPath();r.forEach((q,i)=>{const [px,py]=P(q[0],q[1]);i?x.lineTo(px,py):x.moveTo(px,py);});x.closePath();x.stroke();});}}
    // ciudades
    if(o.ciudades!==false){const sp=M.sp,clave=sp<4.5?'nav':sp<10?'norte':'pen';x.font='600 12px system-ui,sans-serif';x.textBaseline='middle';
      CIU.forEach(([n,la,lo,v])=>{if(!v.split(' ').includes(clave))return;const [px,py]=P(la,lo);if(px<0||py<0||px>W||py>H)return;
        x.beginPath();x.arc(px,py,3,0,7);x.fillStyle='#fff';x.fill();x.lineWidth=1.2;x.strokeStyle='#000';x.stroke();
        x.lineWidth=3;x.strokeStyle='rgba(0,0,0,.75)';x.strokeText(n,px+6,py);x.fillStyle='#fff';x.fillText(n,px+6,py);});}
    if(o.despues)o.despues(x,P,b);};
  // gestos (solo en pantalla completa)
  let pts=new Map(),d0=0,t=0;
  const mueve=()=>{M.draw();clearTimeout(t);t=setTimeout(()=>o.alMover&&o.alMover(M),400);};
  M.gestos=on=>{M.g=on;};
  cv.addEventListener('pointerdown',e=>{if(!M.g)return;cv.setPointerCapture(e.pointerId);pts.set(e.pointerId,[e.offsetX,e.offsetY]);
    if(pts.size===2){const [a,c]=[...pts.values()];d0=Math.hypot(a[0]-c[0],a[1]-c[1]);}});
  cv.addEventListener('pointermove',e=>{if(!M.g||!pts.has(e.pointerId))return;const pv=pts.get(e.pointerId);pts.set(e.pointerId,[e.offsetX,e.offsetY]);const b=M.box();
    if(pts.size===2){const [a,c]=[...pts.values()],d=Math.hypot(a[0]-c[0],a[1]-c[1]);if(d0>0){M.zoom(d/d0,(a[0]+c[0])/2,(a[1]+c[1])/2);d0=d;}return;}
    M.lo-=(e.offsetX-pv[0])*(b.e-b.w)/b.W;M.la+=(e.offsetY-pv[1])*(b.n-b.s)/b.H;mueve();});
  const fin=e=>{pts.delete(e.pointerId);};
  cv.addEventListener('pointerup',fin);cv.addEventListener('pointercancel',fin);
  cv.addEventListener('wheel',e=>{if(!M.g)return;e.preventDefault();M.zoom(e.deltaY<0?1.25:.8,e.offsetX,e.offsetY);},{passive:false});
  M.zoom=(f,cx,cy)=>{const b=M.box(),lo=b.w+(b.e-b.w)*cx/b.W,la=b.n-(b.n-b.s)*cy/b.H,sp=Math.max(o.minSp||0.15,Math.min(o.maxSp||40,M.sp/f)),g=sp/M.sp;
    M.lo=lo+(M.lo-lo)*g;M.la=la+(M.la-la)*g;M.sp=sp;mueve();};
  return M;}

/* pantalla completa: se mueve el lienzo de la tarjeta a una capa encima de todo y se devuelve al cerrar */
let FS=null;
function abreFS(M,titulo,pie,alCerrar){
  if(FS)FS.cerrar();
  const cv=M.cv,padre=cv.parentNode,sig=cv.nextSibling,h=cv.style.height,vista={la:M.la,lo:M.lo,sp:M.sp};
  const d=document.createElement('div');d.id='stFS';
  d.innerHTML=`<div class="bar"><b>${E(titulo)}</b><button id="stFSx">✕ Cerrar</button></div><div class="pie">${E(pie||'')} · Amplía con dos dedos y mueve con uno.</div>`;
  document.body.appendChild(d);d.insertBefore(cv,d.querySelector('.pie'));cv.style.height='';
  M.gestos(true);
  FS={cerrar(){if(!FS)return;FS=null;M.gestos(false);cv.style.height=h;padre.insertBefore(cv,sig);d.remove();Object.assign(M,vista);M.draw();if(alCerrar)alCerrar();}};
  $('stFSx').onclick=()=>FS&&FS.cerrar();
  requestAnimationFrame(()=>{M.draw();M.o.alMover&&M.o.alMover(M);});}
const _at=window.basatinaAtras;if(typeof _at==='function')window.basatinaAtras=function(){if(FS){FS.cerrar();return true;}return _at.apply(this,arguments);};
{const _s=showTab;showTab=function(t){if(FS&&t!=='satelite')FS.cerrar();return _s.apply(this,arguments);};}

/* alto del lienzo según la vista, para que la imagen salga sin bandas */
function altoPara(cv,s,w,n,e){const W=cv.clientWidth||340,k=Math.cos((s+n)/2*Math.PI/180);return Math.round(Math.min(560,Math.max(200,W*(n-s)/((e-w)*k))));}
/* tamaño de imagen que se pide (en puntos), sin pasarse */
function tam(b){const r=Math.min(window.devicePixelRatio||1,2);let W=Math.round(b.W*r),H=Math.round(b.H*r);const f=Math.min(1,1400/Math.max(W,H));return [Math.round(W*f),Math.round(H*f)];}
const bbox=b=>`${b.s.toFixed(4)},${b.w.toFixed(4)},${b.n.toFixed(4)},${b.e.toFixed(4)}`;

/* ================================================================ 1. METEOSAT */
const EU={capa:'rgb_geocolour',vista:'nav',ult:{},fr:[],i:0,anim:0,M:null,bordes:null,gen:0};
/* ⚡ rayos (30 dic. 2026, Pedro): capa li_afa del «Lightning Imager» del Meteosat, un dato cada 5 minutos, encima del infrarrojo */
const RAY='li_afa';
const rayUrl=(b,W,H,t)=>`${EUM}?SERVICE=WMS&VERSION=1.3.0&REQUEST=GetMap&LAYERS=mtg_fd:${RAY}&STYLES=&CRS=EPSG:4326&BBOX=${bbox(b)}&WIDTH=${W}&HEIGHT=${H}&FORMAT=image/png&TRANSPARENT=TRUE&TIME=${iso(t)}`;
const rayCapas=t=>Array.from({length:6},(_,k)=>new Date(t.getTime()-k*5*60e3));
function euUrl(b,W,H,t){const ry=EU.capa==='rayos';return `${EUM}?SERVICE=WMS&VERSION=1.3.0&REQUEST=GetMap&LAYERS=${ry?'mtg_fd:ir105_hrfi,mtg_fd:'+RAY:'mtg_fd:'+EU.capa}&STYLES=${ry?',':''}&CRS=EPSG:4326&BBOX=${bbox(b)}&WIDTH=${W}&HEIGHT=${H}&FORMAT=image/jpeg${t?'&TIME='+iso(t):''}`;}
function euBordes(b,W,H){return `${EUM}?SERVICE=WMS&VERSION=1.3.0&REQUEST=GetMap&LAYERS=backgrounds:ne_boundary_lines_land,backgrounds:ne_10m_coastline&STYLES=&CRS=EPSG:4326&BBOX=${bbox(b)}&WIDTH=${W}&HEIGHT=${H}&FORMAT=image/png&TRANSPARENT=TRUE`;}
async function euUltima(capa){
  if(capa==='rayos')capa='ir105_hrfi';
  const c=EU.ult[capa];if(c&&Date.now()-c.t<4*60e3)return c.d;
  let d=null;
  try{const r=await fetch(EUM_CAPS(capa),{cache:'no-store'});const tx=await r.text();const m=tx.match(/name="time"[^>]*default="([^"]+)"/);if(m)d=new Date(m[1]);}catch(e){}
  if(!d||isNaN(d)){d=new Date(Date.now()-35*60e3);d.setUTCMinutes(Math.floor(d.getUTCMinutes()/10)*10,0,0);}
  EU.ult[capa]={t:Date.now(),d};return d;}
function euPinta(){const M=EU.M;if(!M)return;const f=EU.fr[EU.i];
  const ry=EU.capa==='rayos'&&EU.ray&&EU.i===EU.fr.length-1&&EU.fr.length?EU.ray:[];
  M.capas=[f&&f.im?{im:f.im,b:f.b}:null,...ry,EU.bordes&&EU.bordes.im?{im:EU.bordes.im,b:EU.bordes.b,a:.8}:null];M.draw();
  $('stEuHora').textContent=f?(EU.fr.length>1?`${hhmm(f.t)} · ${EU.i+1}/${EU.fr.length}`:`${hhmm(f.t)} (hora de aquí)`):'';}
async function euCarga(anim){
  const M=EU.M,g=++EU.gen;euPara();
  const b=M.box(),[W,H]=tam(b),bb={s:b.s,w:b.w,n:b.n,e:b.e},q=[bb.s,bb.w,bb.n,bb.e];
  $('stEuCarga').style.display='block';
  const ult=await euUltima(EU.capa);if(g!==EU.gen)return;
  const tiempos=anim?Array.from({length:13},(_,k)=>new Date(ult.getTime()-(12-k)*10*60e3)):[ult];
  cargaImg(euBordes(bb,W,H)).then(im=>{if(g===EU.gen){EU.bordes={im,b:q};euPinta();}});
  // la última primero, para que se vea algo enseguida
  const ultIm=await cargaImg(euUrl(bb,W,H,ult));if(g!==EU.gen)return;
  EU.fr=[{t:ult,im:ultIm,b:q}];EU.i=0;euPinta();
  if(!ultIm){$('stEuCarga').style.display='none';$('stEuNota').textContent='EUMETSAT no ha enviado la imagen. Prueba de nuevo en unos minutos.';return;}
  euNota();EU.ray=[];
  if(EU.capa==='rayos'){const ur=await euUltima(RAY);if(g!==EU.gen)return;
    await Promise.all(rayCapas(ur).map(t=>cargaImg(rayUrl(bb,W,H,t)).then(im=>{if(im&&g===EU.gen){EU.ray.push({im,b:q});euPinta();}})));if(g!==EU.gen)return;}
  if(anim){const L=await Promise.all(tiempos.slice(0,-1).map(t=>cargaImg(euUrl(bb,W,H,t)).then(im=>({t,im,b:q}))));if(g!==EU.gen)return;
    EU.fr=L.filter(x=>x.im).concat(EU.fr);EU.i=0;euAnima();}
  $('stEuCarga').style.display='none';}
function euAnima(){euPara();const paso=()=>{euPinta();const ult=EU.i===EU.fr.length-1;EU.anim=setTimeout(()=>{EU.i=ult?0:EU.i+1;paso();},ult?1600:450);};paso();
  $('stEuAnim').textContent='Parar';$('stEuAnim').classList.add('on');}
function euPara(){clearTimeout(EU.anim);EU.anim=0;const b=$('stEuAnim');if(b){b.textContent='Ver las últimas 2 horas';b.classList.remove('on');}}
function euNota(){const c=EUM_L.find(x=>x[0]===EU.capa),f=EU.fr[EU.fr.length-1];
  $('stEuNota').innerHTML=(c?E(c[2]):'')+(f?` <br><span>Última imagen: ${E(hhmm(f.t))}.</span>`:'');}
function euVista(){const v=VISTAS.find(x=>x[0]===EU.vista),cv=$('stEuCv');cv.style.height=altoPara(cv,v[2],v[3],v[4],v[5])+'px';EU.M.vista(v[2],v[3],v[4],v[5]);}
function euInit(){
  if(!EU.M){EU.M=Mapa($('stEuCv'),{minSp:.5,maxSp:40,alMover:()=>euCarga(false)});
    $('stEuL').querySelectorAll('button').forEach(b=>b.onclick=()=>{EU.capa=b.dataset.k;$('stEuL').querySelectorAll('button').forEach(x=>x.classList.toggle('on',x===b));euCarga(false);});
    $('stEuV').querySelectorAll('button').forEach(b=>b.onclick=()=>{EU.vista=b.dataset.k;$('stEuV').querySelectorAll('button').forEach(x=>x.classList.toggle('on',x===b));euVista();euCarga(false);});
    $('stEuAnim').onclick=()=>{if(EU.anim){euPara();EU.i=EU.fr.length-1;euPinta();}else if(EU.fr.length>1)euAnima();else euCarga(true);};
    $('stEuFull').onclick=()=>{euPara();abreFS(EU.M,'Nubes ahora · Meteosat','© EUMETSAT',()=>{euVista();euCarga(false);});};}
  euVista();euCarga(false);}
/* ¿hay rayos cerca de Navarra? Mira los puntos de color de la última media hora en un recuadro algo mayor que Navarra.
   Devuelve {n: puntos, t: hora del último dato} o null si no se ha podido saber. */
async function rayEstado(){
  const t=await euUltima(RAY);if(!t||Date.now()-t>60*60e3)return null;
  const b={s:41.7,w:-2.75,n:43.5,e:-0.5};let n=0,ok=0;
  const L=await Promise.all(rayCapas(t).map(x=>cargaImg(rayUrl(b,225,180,x),true)));
  for(const im of L){if(!im)continue;try{const c=document.createElement('canvas');c.width=225;c.height=180;const x=c.getContext('2d');x.drawImage(im,0,0,225,180);const d=x.getImageData(0,0,225,180).data;
      for(let i=0;i<d.length;i+=4)if(d[i+3]>40&&Math.max(d[i],d[i+1],d[i+2])-Math.min(d[i],d[i+1],d[i+2])>40)n++;ok++;}catch(e){}}
  return ok>=4?{n,t}:null;}
window.satRayos={estado:rayEstado,abre(){showTab('satelite');setTimeout(()=>{const a=$('stEuV').querySelector('[data-k=norte]'),r=$('stEuL').querySelector('[data-k=rayos]');
  if(a){EU.vista='norte';$('stEuV').querySelectorAll('button').forEach(x=>x.classList.toggle('on',x===a));euVista();}if(r)r.click();const c=$('stEuBox');if(c)c.scrollIntoView({block:'center'});},350);}};

/* ================================================================ 2. NASA GIBS */
const GI={capa:GIBS_L[0][0],fuego:false,dia:null,M:null,gen:0,img:null,fu:null};
function giHoy(){const d=new Date(),h=+d.toLocaleString('es-ES',{hour:'2-digit',hour12:false,timeZone:TZN});const r=new Date(Date.UTC(d.getUTCFullYear(),d.getUTCMonth(),d.getUTCDate()));if(h<17)r.setUTCDate(r.getUTCDate()-1);return r;}
function giUrl(capa,b,W,H,fmt){return `${GIBS}?SERVICE=WMS&VERSION=1.3.0&REQUEST=GetMap&LAYERS=${capa}&STYLES=&CRS=EPSG:4326&BBOX=${bbox(b)}&WIDTH=${W}&HEIGHT=${H}&FORMAT=${fmt}${fmt==='image/png'?'&TRANSPARENT=TRUE':''}&TIME=${ymdUTC(GI.dia)}`;}
/* ¿la imagen está casi toda negra? (día sin foto todavía o hueco entre pasadas) */
function negra(im){try{const c=document.createElement('canvas');c.width=64;c.height=64;const x=c.getContext('2d');x.drawImage(im,0,0,64,64);const d=x.getImageData(0,0,64,64).data;let n=0;
  for(let i=0;i<d.length;i+=4)if(d[i]+d[i+1]+d[i+2]<12)n++;return n/(d.length/4);}catch(e){return 0;}}
function giPinta(){const M=GI.M;if(!M)return;M.capas=[GI.img,GI.fuego?GI.fu&&GI.fu[0]:null,GI.fuego?GI.fu&&GI.fu[1]:null];M.draw();}
async function giCarga(){
  const M=GI.M,g=++GI.gen,b=M.box(),[W,H]=tam(b),bb={s:b.s,w:b.w,n:b.n,e:b.e},q=[bb.s,bb.w,bb.n,bb.e];
  $('stGiCarga').style.display='block';
  $('stGiFecha').textContent=fechaL(GI.dia).replace(/^./,c=>c.toUpperCase());
  const hoy=giHoy();$('stGiSig').disabled=GI.dia>=hoy;$('stGiAnt').disabled=(hoy-GI.dia)/864e5>=30;
  const im=await cargaImg(giUrl(GI.capa,bb,W,H,'image/jpeg'),true);if(g!==GI.gen)return;
  GI.img=im?{im,b:q}:null;
  if(GI.fuego){const L=await Promise.all(FUEGO.map(c=>cargaImg(giUrl(c,bb,W,H,'image/png'))));if(g!==GI.gen)return;GI.fu=L.map(x=>x?{im:x,b:q}:null);}
  giPinta();$('stGiCarga').style.display='none';
  const c=GIBS_L.find(x=>x[0]===GI.capa),neg=im?negra(im):1;
  $('stGiNota').innerHTML=(!im?'La NASA no ha enviado la foto. Prueba de nuevo en un rato.':neg>.6?'Todavía no hay foto de ese día, o el satélite no pasó por encima de Navarra. Prueba con el día anterior o con «Otro satélite».':E(c[2]))+
    (GI.fuego?'<br>Los puntos rojos y naranjas son focos de calor detectados ese día (incendios, quemas agrícolas o fábricas).':'');}
function giVista(){const v=VISTAS[0],cv=$('stGiCv');cv.style.height=altoPara(cv,v[2],v[3],v[4],v[5])+'px';GI.M.vista(v[2],v[3],v[4],v[5]);}
function giInit(){
  if(!GI.M){GI.dia=giHoy();GI.M=Mapa($('stGiCv'),{minSp:.2,maxSp:20,alMover:()=>giCarga()});
    $('stGiL').querySelectorAll('button').forEach(b=>b.onclick=()=>{GI.capa=b.dataset.k;$('stGiL').querySelectorAll('button').forEach(x=>x.classList.toggle('on',x===b));giCarga();});
    $('stGiFuego').onclick=()=>{GI.fuego=!GI.fuego;$('stGiFuego').textContent='Incendios: '+(GI.fuego?'sí':'no');$('stGiFuego').classList.toggle('on',GI.fuego);giCarga();};
    $('stGiAnt').onclick=()=>{GI.dia=new Date(GI.dia.getTime()-864e5);giCarga();};
    $('stGiSig').onclick=()=>{GI.dia=new Date(GI.dia.getTime()+864e5);giCarga();};
    $('stGiFull').onclick=()=>abreFS(GI.M,'Foto del día · NASA','NASA GIBS · VIIRS',()=>{giVista();giCarga();});}
  giVista();giCarga();}

/* ================================================================ 3. SENTINEL-2 (rama «satelite») */
const S2={d:null,modo:'color',M:null,im:{}};
const fechaC=s=>{const d=new Date(s+'T12:00:00Z');return d.toLocaleDateString('es-ES',{day:'numeric',month:'short',timeZone:TZN});};
async function s2Init(){
  const el=$('stS2');
  if(!S2.d){try{const r=await fetch(RAMA+'satelite.json?t='+Math.floor(Date.now()/36e5),{cache:'no-store'});if(r.ok)S2.d=await r.json();}catch(e){}}
  if(!S2.d){el.innerHTML='<div class="stNota"><b>Muy pronto.</b> Estamos conectando BasatiNA con Copernicus, el programa europeo de satélites. Aquí saldrán Navarra con todo detalle, cómo de verde está el campo y el agua de los embalses.</div>';return;}
  const d=S2.d,v=d.nav,t=Math.floor(new Date(d.t).getTime()/1e3);
  el.innerHTML=`${btns('stS2B',[['color','Color real'],['verdor','Verdor del campo']],S2.modo)}
   <div class="stMapa"><canvas id="stS2Cv"></canvas><div class="stCarga" id="stS2Carga" style="display:block">Cargando…</div>
    <div class="stAut">Copernicus Sentinel-2</div><button class="stFull" id="stS2Full" aria-label="Ampliar">⛶</button></div>
   <div id="stS2Leg"></div>
   <div class="stNota">${d.pasadas&&d.pasadas.length?`Pasadas con poca nube: ${d.pasadas.slice(-5).map(fechaC).join(', ')}. `:''}En cada punto se usa la foto más limpia de nubes entre el ${E(fechaC(d.desde))} y el ${E(fechaC(d.hasta))}.</div>
   ${d.emb&&d.emb.length?`<div style="margin-top:14px"><b>El agua de los embalses</b><div class="stNota" style="margin-top:2px">Superficie de agua que se ve desde el satélite (no es el volumen). Toca uno para verlo en grande.</div><div id="stEmbL"></div></div>`:''}
   <div class="stNota" style="font-size:12px">${E(d.lic||'Contiene datos modificados de Copernicus Sentinel')}.</div>`;
  const cv=$('stS2Cv');cv.style.height=altoPara(cv,v.b[0],v.b[1],v.b[2],v.b[3])+'px';
  S2.M=Mapa(cv,{minSp:.1,maxSp:4,ciudades:true});S2.M.vista(v.b[0],v.b[1],v.b[2],v.b[3]);
  const pinta=async()=>{const k=S2.modo;$('stS2Carga').style.display='block';
    if(!S2.im[k])S2.im[k]=await cargaImg(RAMA+v[k]+'?t='+t);
    S2.M.capas=[S2.im[k]?{im:S2.im[k],b:v.b}:null];S2.M.draw();$('stS2Carga').style.display='none';
    $('stS2Leg').innerHTML=k==='verdor'?`<div class="stLeg">${['#ccbd9e','#e0d185','#b8d66b','#6bb347','#33851f','#0f5714'].map(c=>`<i style="background:${c}"></i>`).join('')}</div>
      <div class="stLegT"><span>Seco o sin plantas</span><span>Muy verde</span></div><div class="stNota" style="margin-top:4px">En azul, el agua; en gris, nubes que no se han podido quitar; en blanco azulado, la nieve.</div>`:'';};
  $('stS2B').querySelectorAll('button').forEach(b=>b.onclick=()=>{S2.modo=b.dataset.k;$('stS2B').querySelectorAll('button').forEach(x=>x.classList.toggle('on',x===b));pinta();});
  $('stS2Full').onclick=()=>abreFS(S2.M,'Navarra desde el Sentinel-2','Copernicus Sentinel-2');
  pinta();
  const L=$('stEmbL');if(L){
    L.innerHTML=d.emb.map((e,i)=>{const h=(d.emb_hist&&d.emb_hist[e.id])||[];let tend='';
      if(e.km2!=null&&h.length>1){const ref=h.find(x=>(new Date(d.hasta)-new Date(x.f))/864e5<=40)||h[0];
        if(ref&&ref.f!==d.hasta){const df=e.km2-ref.km2,pc=ref.km2?df/ref.km2*100:0;
          tend=Math.abs(pc)<3?` · igual que el ${fechaC(ref.f)}`:` · ${df>0?'más':'menos'} que el ${fechaC(ref.f)} (${df>0?'+':''}${fmtN(pc,0)} %)`;}}
      return `<div class="stEmb" data-i="${i}"><img loading="lazy" src="${RAMA+e.img}?t=${t}" alt=""><div class="t"><b>${E(e.n)}</b>
        <span>${e.km2!=null?`Agua que se ve: ${fmtN(e.km2,2)} km²${tend}`:`Hoy hay demasiadas nubes (${e.nubes} %) para medir el agua.`}</span></div></div>`;}).join('');
    L.querySelectorAll('.stEmb').forEach(r=>r.onclick=async()=>{const e=d.emb[+r.dataset.i],im=r.querySelector('img');
      const cv2=document.createElement('canvas');cv2.style.height='300px';document.body.appendChild(cv2);
      const M2=Mapa(cv2,{minSp:.01,maxSp:1,ciudades:false});M2.capas=[{im,b:e.b}];
      abreFS(M2,'Embalse de '+e.n,'Copernicus Sentinel-2',()=>cv2.remove());M2.vista(e.b[0],e.b[1],e.b[2],e.b[3]);M2.draw();});}}

/* ================================================================ 4. NASA EPIC */
const EP={L:null,anim:0};
async function epInit(){
  const el=$('stEp');if(EP.L)return epPinta();
  try{const c=JSON.parse(localStorage.getItem('bnEpic')||'null');if(c&&Date.now()-c.t<3*3600e3)EP.L=c.L;}catch(e){}
  if(!EP.L){try{const r=await fetch(EPIC+'api/natural');if(r.ok){const j=await r.json();EP.L=j.map(x=>({im:x.image,d:x.date,lo:x.centroid_coordinates&&x.centroid_coordinates.lon}));
    try{localStorage.setItem('bnEpic',JSON.stringify({t:Date.now(),L:EP.L}));}catch(e){}}}catch(e){}}
  if(!EP.L||!EP.L.length){el.innerHTML='<div class="stNota">La NASA no ha enviado las fotos de la Tierra. Prueba más tarde.</div>';return;}
  epPinta();}
const epUrl=x=>{const [f]=x.d.split(' ');return `${EPIC}archive/natural/${f.replace(/-/g,'/')}/jpg/${x.im}.jpg`;};
const epFecha=x=>new Date(x.d.replace(' ','T')+'Z');
function epPinta(){
  const el=$('stEp'),L=EP.L,best=L.reduce((a,x)=>Math.abs((x.lo||0)+1.6)<Math.abs((a.lo||0)+1.6)?x:a,L[0]),f=epFecha(best);
  el.innerHTML=`<img class="stTierra" id="stEpI" src="${epUrl(best)}" alt="La Tierra vista desde el espacio">
   <div class="stNota" id="stEpT">Foto del ${E(fechaL(f))}, a las ${E(hhmm(f))} (hora de aquí). Es la que mejor deja ver Europa y la península.</div>
   <div class="stBtns"><button id="stEpA">Ver girar la Tierra ese día</button></div>
   <div class="stNota" style="font-size:12px">Gasta unos ${Math.round(L.length*0.26*10)/10} MB de datos: son ${L.length} fotos grandes.</div>`;
  $('stEpA').onclick=async()=>{const b=$('stEpA');if(EP.anim){clearInterval(EP.anim);EP.anim=0;b.textContent='Ver girar la Tierra ese día';b.classList.remove('on');
      // 8 dic. 2026, Pedro: al parar, volver a la foto de Europa y la península (antes se quedaba en la última que había salido)
      const I=$('stEpI');if(I)I.src=epUrl(best);const T=$('stEpT');if(T)T.textContent=`Foto del ${fechaL(f)}, a las ${hhmm(f)} (hora de aquí). Es la que mejor deja ver Europa y la península.`;return;}
    b.textContent='Cargando las fotos…';b.disabled=true;
    const ims=(await Promise.all(L.map(x=>cargaImg(epUrl(x)).then(im=>im&&{im,x})))).filter(Boolean);b.disabled=false;
    if(ims.length<2){b.textContent='No se han podido cargar';return;}
    b.textContent='Parar';b.classList.add('on');let i=Math.max(0,ims.findIndex(o=>o.x===best));   // empieza por la de la península
    EP.anim=setInterval(()=>{const I=$('stEpI');if(!I||!I.isConnected){clearInterval(EP.anim);EP.anim=0;return;}const o=ims[i%ims.length];I.src=o.im.src;
      $('stEpT').textContent=`${hhmm(epFecha(o.x))} (hora de aquí) · ${i%ims.length+1} de ${ims.length}`;i++;},700);};}

/* ---------------------------------------------------------------- al abrir la pestaña */
let INI=false;
svHook('satelite',async()=>{await silueta();
  if(!INI){INI=true;euInit();giInit();s2Init();epInit();}
  else{euVista();euCarga(false);giVista();giPinta();if(S2.M)S2.M.draw();}});
// al girar el móvil o cambiar el tamaño, se vuelve a ajustar
let rz=0;window.addEventListener('resize',()=>{clearTimeout(rz);rz=setTimeout(()=>{const s=$('t-satelite');if(!s||!s.offsetWidth||FS)return;euVista();euPinta();giVista();giPinta();},300);});
})();
