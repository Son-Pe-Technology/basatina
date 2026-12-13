/* =====================================================================
   🧭 GPS BASATINA (28 nov. 2026, lo pidió Pedro: «le pones a dónde quieres ir, te marca la carretera
   más rápida y la llevas tipo Google Maps»). Menú → Moverse → GPS.
   1. Destino: pueblos de Navarra (pueblos.js, al momento y sin gastar nada) o cualquier dirección o
      sitio de España (buscador Pelias de HeiGIT). También vale gpsIr(lat,lon,nombre) desde otras pantallas.
   2. Ruta más rápida en coche, bici o a pie: OpenRouteService de HeiGIT (mapa de OpenStreetMap).
      OJO: la dirección vieja api.openrouteservice.org se apagó en nov. 2026; ahora es api.heigit.org.
      Clave «ors» en Firestore claves/app (⭐ Panel → Claves de servicios). Gratis: 2.000 rutas al día.
      Si el navegador no deja (CORS), la app la pide por el «puente» nativo (netGet, GET con api_key).
   3. Antes de salir: km, tiempo y hora de llegada, y lo que BasatiNA sabe de esa ruta: radares fijos
      (DGT/OSM) y carreteras con nieve o cadenas (DGT, carreteras/vialidad.json).
   4. «Empezar»: pantalla completa que te sigue, con la próxima maniobra en grande, distancia, velocidad,
      km y hora de llegada. Avisa con pitido y vibración, y con voz si el móvil sabe hablar (la APK
      siguiente trae AndroidVoz). Si te sales más de 50 m, recalcula sola. Aviso de radar a 600 m.
   5. Vista de cruce (29 nov. 2026): antes de una salida o cruce, cartel azul y carriles buenos (ver «VISTA DE CRUCE»).
   Límites: solo con la app abierta y la pantalla encendida (se pide que no se apague); sin tráfico en
   tiempo real. Para eso está el botón «Abrir en Google Maps».
   ===================================================================== */
(function(){
if(typeof svSec!=='function'||typeof NavMap!=='function')return;
const $=id=>document.getElementById(id);
const X=s=>String(s==null?'':s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const ORS='https://api.heigit.org/openrouteservice',PELIAS='https://api.heigit.org/pelias/v1';
const MODOS={coche:['driving-car','🚗 Coche','en coche'],bici:['cycling-regular','🚲 Bici','en bici'],pie:['foot-walking','🚶 A pie','a pie']};
const ls={get:(k,d)=>{try{const v=localStorage.getItem(k);return v==null?d:JSON.parse(v);}catch(e){return d;}},set:(k,v)=>{try{localStorage.setItem(k,JSON.stringify(v));}catch(e){}}};
const KLA=110540,KLO=la=>111320*Math.cos(la*Math.PI/180);
const dist=(a,b)=>Math.hypot((a[0]-b[0])*KLA,(a[1]-b[1])*KLO(a[0]));
const fKm=m=>m<950?Math.max(0,Math.round(m/10)*10)+' m':(m/1000).toFixed(m<9500?1:0).replace('.',',')+' km';
const fMin=s=>{const m=Math.max(1,Math.round(s/60));return m<60?m+' min':Math.floor(m/60)+' h '+String(m%60).padStart(2,'0')+' min';};
const fHora=s=>{const d=new Date(Date.now()+s*1000);return d.getHours()+':'+String(d.getMinutes()).padStart(2,'0');};
const norm=s=>String(s||'').normalize('NFD').replace(/[̀-ͯ]/g,'').toLowerCase();
// 🏠 servidor de rutas propio (Valhalla en la Raspberry de casa, publicado con Tailscale Funnel). La dirección va en
// Firestore claves/app → «rutas_casa» (⭐ Panel → Claves de servicios), no en el repositorio, que es público.
const casa=async()=>{try{return typeof keyGet==='function'?String((await keyGet('rutas_casa'))||'').trim().replace(/\/+$/,''):'';}catch(e){return '';}};
const clave=async()=>{try{return typeof keyGet==='function'?String((await keyGet('ors'))||'').trim():'';}catch(e){return '';}};
// pide JSON: primero normal; si falla (CORS), por el puente nativo de la app (solo GET)
async function pide(url,opt,urlGet){try{const r=await fetch(url,opt);const j=await r.json().catch(()=>({}));if(!r.ok)throw Object.assign(new Error((j.error&&(j.error.message||j.error))||('error '+r.status)),{http:1});return j;}
  catch(e){if(e.http||!urlGet||!window.AndroidNet||typeof netGet!=='function')throw e;
    const r=await netGet(urlGet);let j=null;try{j=JSON.parse(r.body);}catch(x){}if(!j||(r.code&&r.code>=400))throw new Error((j&&j.error&&(j.error.message||j.error))||('error '+r.code));return j;}}

/* 📊 contador del GPS (lo ve el ⭐ Panel): +1 en estadisticas/AAAA-MM-DD y AAAA-MM por cada ruta o búsqueda
   que gasta cupo de HeiGIT. Anónimo, como el contador de uso (cuenta.js). */
function apunta(campo){try{const X=window.CMX;if(!X||!X.fsCommit)return;const d=new Date(),p=n=>String(n).padStart(2,'0'),dia=`${d.getFullYear()}-${p(d.getMonth()+1)}-${p(d.getDate())}`;
  const inc=doc=>({transform:{document:X.nom('estadisticas',doc),fieldTransforms:[{fieldPath:campo,increment:{integerValue:'1'}}]}});
  X.fsCommit([inc(dia),inc(dia.slice(0,7))]).catch(()=>{});}catch(e){}}
// rutas ya pedidas (10 min): cambiar de coche a bici y volver, o repetir destino, no gasta otra vez
const CACHE={};
let MODO=ls.get('bnaGpsModo','coche'),DEST=null,R=null,MAP=null,POS=null;
const N={on:false,w:null,along:0,fuera:0,recalc:0,dicho:{},radar:{},wl:null,ac:null,sigue:true,lastBase:0,lastBaseP:null,vel:0,mapN:null,rot:0};
/* 🛰️ fondo de satélite: ortofoto PNOA del IGN (la misma de las rutas de NA a Pie). Si falla, NavMap vuelve al mapa. */
const sat=()=>ls.get('bnaGpsSat',0)===1;
// el IGN no da imágenes de más de ~2.000 puntos: en la vista 3D el lienzo es enorme, así que se pide como mucho 2.048 de lado
const TAMW=b=>{const k=Math.min(1.5,2048/Math.max(b.W,b.H));return `WIDTH=${Math.round(b.W*k)}&HEIGHT=${Math.round(b.H*k)}`;};
const SAT=b=>`https://www.ign.es/wms-inspire/pnoa-ma?SERVICE=WMS&VERSION=1.3.0&REQUEST=GetMap&LAYERS=OI.OrthoimageCoverage&STYLES=&CRS=EPSG:4326&BBOX=${b.s},${b.w},${b.n},${b.e}&${TAMW(b)}&FORMAT=image/jpeg`;
const CALLE=b=>`https://www.ign.es/wms-inspire/ign-base?SERVICE=WMS&VERSION=1.3.0&REQUEST=GetMap&LAYERS=IGNBaseTodo&STYLES=&CRS=EPSG:4326&BBOX=${b.s},${b.w},${b.n},${b.e}&${TAMW(b)}&FORMAT=image/jpeg`;
function fondo(){const t=sat()?'🗺️ Callejero':'🛰️ Satélite';['gnSat','gpsSat'].forEach(i=>{const b=$(i);if(b)b.textContent=t;});
  [MAP,N.mapN].forEach(M=>{if(!M)return;const q=sat()?SAT:CALLE;if(M.wms!==q){M.wms=q;M.img=null;M.base();}});
  const m=ML.map;if(m&&m.getLayer&&m.getLayer('pnoa')){m.setLayoutProperty('pnoa','visibility',sat()?'visible':'none');if(m.getLayer('edificios'))m.setLayoutProperty('edificios','visibility',sat()?'none':'visible');}}
function cambiaFondo(){ls.set('bnaGpsSat',sat()?0:1);fondo();if(N.on&&ML.on)sigue(true);}
const v3d=()=>ls.get('bnaGps3d',1)!==0;   // vista de conducción (girada e inclinada) o plano normal

/* 🗺️ MAPA PROPIO EN 3D (29 nov. 2026, Pedro: «que se vea como si fueras dentro del coche, dentro del GPS»).
   Las calles se dibujan con MapLibre (son líneas, no una foto): se puede inclinar casi hasta el horizonte, con
   cielo y edificios levantados, y los letreros siempre derechos y en castellano. Los mapas (Protomaps, sacados de
   OpenStreetMap: España y Portugal) los sirve la Raspberry de casa en «rutas_casa»/mapa (programa go-pmtiles).
   Si la Raspberry no los tiene, no contesta o el móvil no puede con el 3D, se usa el mapa del IGN de antes. */
const ML={on:false,map:null,ok:null,t:0,cam:null,raf:0,hA:-1,R:null,cargado:false};
const VACIO={type:'FeatureCollection',features:[]};
const PNOA='https://www.ign.es/wmts/pnoa-ma?service=WMTS&request=GetTile&version=1.0.0&format=image/jpeg&layer=OI.OrthoimageCoverage&style=default&tilematrixset=GoogleMapsCompatible&tilematrix={z}&tilerow={y}&tilecol={x}';
const webgl=()=>{try{const c=document.createElement('canvas');return !!(c.getContext('webgl2')||c.getContext('webgl'));}catch(e){return false;}};
function carga(src,css){return new Promise((ok,ko)=>{const e=document.createElement(css?'link':'script');if(css){e.rel='stylesheet';e.href=src;}else e.src=src;e.onload=ok;e.onerror=ko;document.head.appendChild(e);});}
// ¿hay mapa propio? (se mira al abrir el GPS y se recuerda 5 min; el programa del mapa, 1 MB, solo se carga si hace falta)
async function hayMapa(){if(ML.ok!==null&&Date.now()-ML.t<5*60e3)return ML.ok;ML.t=Date.now();ML.ok=false;
  const base=await casa();if(!base||!webgl())return false;
  try{const ctl=new AbortController(),t=setTimeout(()=>ctl.abort(),5000);let tj;
    try{const r=await fetch(base+'/mapa/espana.json',{signal:ctl.signal});if(!r.ok)return false;tj=await r.json();}finally{clearTimeout(t);}
    if(!window.maplibregl){await carga('maplibre-gl.css?v=5.24.1',1);await carga('maplibre-gl.js?v=5.24.1');}
    if(!window.MAPA_CAPAS)await carga('mapa-estilo.js?v=1');
    if(!window.maplibregl||!window.MAPA_CAPAS)return false;
    ML.base=base;ML.max=Math.min(15,(tj&&tj.maxzoom)||15);ML.ok=true;}catch(e){console.log('mapa propio',e&&e.message);}
  return ML.ok;}
// el estilo: las capas de Protomaps + satélite del IGN (escondido) + la ruta, todo por debajo de los letreros
function estilo(noche){const L=JSON.parse(JSON.stringify(MAPA_CAPAS[noche?'noche':'dia'])).filter(l=>!['pois','address_label'].includes(l.id)),sa=sat();   // conduciendo, sin iconos de tiendas ni números de portal
  const ed=L.find(l=>l.id==='edificios');if(ed){ed.layout={visibility:sa?'none':'visible'};   // conduciendo, edificios a media altura y medio transparentes: que no tapen las calles
    ed.paint=Object.assign({},ed.paint,{'fill-extrusion-height':['*',.5,['coalesce',['get','height'],8]],'fill-extrusion-base':['*',.5,['coalesce',['get','min_height'],0]],'fill-extrusion-opacity':.55});}
  const ancho=(a,b)=>['interpolate',['exponential',1.5],['zoom'],12,a,18,b],red={'line-cap':'round','line-join':'round'};
  L.splice(L.findIndex(l=>l.id==='edificios'),0,{id:'pnoa',type:'raster',source:'pnoa',layout:{visibility:sa?'visible':'none'}});
  L.splice(L.findIndex(l=>l.type==='symbol'),0,
    {id:'hechoL',type:'line',source:'hecho',layout:red,paint:{'line-color':'#9aa3ab','line-width':ancho(5,22)}},
    {id:'rutaB',type:'line',source:'ruta',layout:red,paint:{'line-color':'#0d47a1','line-width':ancho(8,34)}},
    {id:'rutaL',type:'line',source:'ruta',layout:red,paint:{'line-color':'#2196f3','line-width':ancho(5,25)}},
    {id:'destC',type:'circle',source:'dest',paint:{'circle-radius':10,'circle-color':'#c62828','circle-stroke-color':'#fff','circle-stroke-width':3,'circle-pitch-alignment':'map'}});
  return {version:8,glyphs:'https://protomaps.github.io/basemaps-assets/fonts/{fontstack}/{range}.pbf',
    sprite:'https://protomaps.github.io/basemaps-assets/sprites/v4/'+(noche?'dark':'light'),
    sky:noche?{'sky-color':'#0b1a2e','horizon-color':'#2a3f55','fog-color':'#1d2733','sky-horizon-blend':.7,'horizon-fog-blend':.6,'fog-ground-blend':.5}
             :{'sky-color':'#6fb2ea','horizon-color':'#d7e9f7','fog-color':'#eef2ea','sky-horizon-blend':.7,'horizon-fog-blend':.6,'fog-ground-blend':.5},
    sources:{protomaps:{type:'vector',tiles:[ML.base+'/mapa/espana/{z}/{x}/{y}.mvt'],maxzoom:ML.max},
      pnoa:{type:'raster',tiles:[PNOA],tileSize:256,maxzoom:19},
      ruta:{type:'geojson',data:VACIO},hecho:{type:'geojson',data:VACIO},dest:{type:'geojson',data:VACIO}},
    layers:L};}
// si a los 12 s el mapa nuevo no ha arrancado, se vuelve al del IGN
function caeML(por){if(!ML.on)return;console.log('mapa propio fuera:',por);ML.on=false;$('gnMapa').classList.remove('ml');
  try{ML.map&&ML.map.remove();}catch(e){}ML.map=null;ML.ok=false;ML.t=Date.now();canvasNav();fondo();sigue(true);}
function mapaML(){const noche=nav.classList.contains('noche');
  if(ML.map){if(ML.noche!==noche){ML.noche=noche;ML.map.setStyle(estilo(noche));}return ML.map;}
  ML.noche=noche;ML.cargado=false;ML.cam=null;const c=POS||R.P[0];
  const m=new maplibregl.Map({container:'gnML',style:estilo(noche),center:[c[1],c[0]],zoom:16,maxPitch:85,
    attributionControl:false,fadeDuration:0,pixelRatio:Math.min(1.75,window.devicePixelRatio||1)});
  ML.map=m;
  m.on('load',()=>{ML.cargado=true;});
  m.on('style.load',()=>{ML.hA=-1;rutaML(true);});
  // si tocas el mapa, deja de seguirte hasta que pulses 🎯
  ['dragstart','zoomstart','rotatestart','pitchstart'].forEach(ev=>m.on(ev,e=>{if(e&&e.originalEvent){N.sigue=false;$('gnCen').style.display='block';}}));
  m.on('error',e=>{if(e&&e.sourceId==='pnoa'&&sat()&&++ML.satErr===6){ls.set('bnaGpsSat',0);fondo();msg('El satélite del IGN no carga ahora',5000);}});
  ML.satErr=0;clearTimeout(ML.tt);ML.tt=setTimeout(()=>{if(!ML.cargado)caeML('no arranca');},12000);
  return m;}
const lin=P=>({type:'Feature',properties:{},geometry:{type:'LineString',coordinates:P.map(p=>[p[1],p[0]])}});
// la ruta: lo que queda en azul y lo ya hecho en gris (se repinta cada 8 m)
function rutaML(forzar){const m=ML.map;if(!m||!R||!m.getSource||!m.getSource('ruta'))return;
  if(!forzar&&ML.R===R&&Math.abs(N.along-ML.hA)<8)return;ML.R=R;ML.hA=N.along;
  const C=R.C;let i=0;while(i<C.length-2&&C[i+1]<N.along)i++;const q=puntoEn(N.along);
  m.getSource('hecho').setData(lin(R.P.slice(0,i+1).concat([q])));m.getSource('ruta').setData(lin([q].concat(R.P.slice(i+1))));
  const f=R.P[R.P.length-1];m.getSource('dest').setData({type:'Feature',properties:{},geometry:{type:'Point',coordinates:[f[1],f[0]]}});}
// la cámara: en 3D, a ras de carretera (72°), mirando hacia donde vas, con el coche abajo; más alta cuanto más rápido
function camML(c,forzar){const m=ML.map;if(!m)return;const tres=v3d(),H=$('gnMapa').clientHeight,v=Math.min(N.vel,130)/130;
  /* 29 nov. 2026, Pedro: «no sale a ras de suelo». Se probó 82° y zoom 19,6 y «se ve fatal»: en ciudad los edificios
     son paredes que lo tapan todo y arriba queda una franja negra (el mapa no llega a dibujar tan lejos). Se queda en
     75° y zoom 18,4 (antes 72° y 18), con el coche un poco más abajo (50 %), y los edificios más bajos y medio
     transparentes (ver estilo()). No subir de ~76° sin probarlo en ciudad. */
  const dst={c:c.slice(),b:tres?N.rot:0,p:tres?(sat()?52:75-v*3):0,/* el satélite muy tumbado se estira y queda borroso */z:tres?(sat()?18-v*2.2:18.4-v*2):16.4-v*2.3,pad:tres?Math.round(H*(sat()?.44:.5)):0};
  cancelAnimationFrame(ML.raf);const A=ML.cam;
  if(forzar||!A||dist(A.c,c)>400){ML.cam=dst;N.cen=dst.c;ponCam(dst);return;}
  const t0=performance.now(),paso=t=>{const k=Math.min(1,(t-t0)/900),l=(a,b)=>a+(b-a)*k;
    const x={c:[l(A.c[0],dst.c[0]),l(A.c[1],dst.c[1])],b:l(A.b,dst.b),p:l(A.p,dst.p),z:l(A.z,dst.z),pad:dst.pad};
    ML.cam=x;N.cen=x.c;ponCam(x);if(k<1)ML.raf=requestAnimationFrame(paso);};
  ML.raf=requestAnimationFrame(paso);}
function ponCam(x){try{ML.map.jumpTo({center:[x.c[1],x.c[0]],bearing:x.b,pitch:x.p,zoom:x.z,padding:{top:x.pad,bottom:0,left:0,right:0}});}catch(e){}
  // la flecha: en 3D, tumbada sobre la carretera; en plano, girada hacia donde vas
  const y=$('gnYoS');if(y)y.style.transform=x.p>10?'perspective(160px) rotateX(50deg)':`rotate(${N.rot-x.b}deg)`;}
function canvasNav(){if(N.mapN)return;N.mapN=NavMap('gpsNM',(x,P)=>{pintaRuta(x,P,N.along);punto(x,P);},()=>{});
  ['pointerdown','wheel'].forEach(ev=>$('gpsNM').addEventListener(ev,()=>{N.sigue=false;$('gnCen').style.display='block';},true));}

/* ---------- pantalla ---------- */
const css=document.createElement('style');css.textContent=`
#t-gps .gpsBus input{width:100%;box-sizing:border-box;padding:14px;border-radius:14px;border:2px solid var(--line,#ccc);font-size:17px;background:#fff;color:#111}
#t-gps .gpsS{display:block;width:100%;text-align:left;padding:12px;border:1px solid var(--line,#ddd);border-radius:12px;background:#fff;color:#111;margin:6px 0;font-size:15px}
#t-gps .gpsS small{display:block;opacity:.65;font-size:12px}
#t-gps .gpsSeg{display:grid;grid-template-columns:repeat(3,1fr);gap:8px;margin:10px 0}
#t-gps .gpsSeg button{padding:12px 6px;border-radius:12px;border:1px solid var(--line,#ccc);background:#fff;color:#111;font-weight:700;font-size:15px}
#t-gps .gpsSeg button.on{background:#3d6b35;color:#fff;border-color:#3d6b35}
#t-gps .gpsApps{display:grid;gap:8px;margin:10px 0}#t-gps .gpsApps button{padding:14px;border-radius:12px;border:1px solid var(--line,#ccc);background:#fff;color:#111;font-weight:700;font-size:16px;text-align:left}
#t-gps .gpsRecu{display:flex;align-items:center;gap:8px;font-size:14px;margin:4px 0}#t-gps .gpsRecu input{width:20px;height:20px}
#t-gps .gpsPref{display:flex;align-items:center;justify-content:space-between;gap:8px;font-size:14px;margin-top:8px}#t-gps .gpsPref button{padding:8px 12px;border-radius:10px;border:1px solid var(--line,#ccc);background:#fff;color:#111;font-weight:700}
#t-gps .gpsBig{width:100%;padding:15px;border-radius:14px;border:0;background:#2e7d32;color:#fff;font-weight:800;font-size:17px;margin-top:8px}
#t-gps .gpsBig:disabled{opacity:.45}
#t-gps .gpsBig.gris{background:#fff;color:#111;border:1px solid var(--line,#ccc);font-weight:700;font-size:15px}
#t-gps .gpsRes{display:grid;grid-template-columns:repeat(3,1fr);gap:6px;text-align:center;margin:8px 0}
#t-gps .gpsRes b{display:block;font-size:20px}#t-gps .gpsRes span{font-size:12px;opacity:.7}
#t-gps .gpsAv{padding:10px;border-radius:12px;margin:6px 0;font-size:14px;color:#111}
#gpsNav{position:fixed;inset:0;z-index:9000;background:#dfe6ec;display:none;color:#111}
#gpsNav.on{display:block}
#gpsNav .gnMapa{position:absolute;inset:0;overflow:hidden}
#gpsNav canvas{position:absolute;left:0;top:0;width:100%;display:block;touch-action:none;border-radius:0!important}
#gpsNav .gnArr{position:absolute;left:10px;right:10px;top:calc(10px + env(safe-area-inset-top));z-index:5;display:flex;flex-direction:column;gap:6px;pointer-events:none}
#gpsNav .gnTop{background:linear-gradient(135deg,#1b5e20,#2e7d32);color:#fff;border-radius:22px;padding:14px 16px;display:flex;gap:14px;align-items:center;box-shadow:0 6px 18px rgba(0,0,0,.35)}
#gpsNav .gnFl{width:64px;height:64px;flex:0 0 64px;display:flex;align-items:center;justify-content:center;background:rgba(255,255,255,.12);border-radius:16px}
#gpsNav .gnFl svg{width:54px;height:54px}
#gpsNav .gnD{font-size:34px;font-weight:900;line-height:1;letter-spacing:-.5px}
#gpsNav .gnT{font-size:18px;font-weight:600;margin-top:5px;line-height:1.2}
#gpsNav .gnSig{display:none;align-self:flex-start;background:#103a14;color:#fff;font-size:14px;font-weight:700;padding:6px 12px 6px 8px;border-radius:14px;box-shadow:0 3px 10px rgba(0,0,0,.3)}
#gpsNav .gnSig svg{width:22px;height:22px;vertical-align:-6px;margin-right:6px}
#gpsNav .gnRad{display:none;align-self:center;background:#c62828;color:#fff;font-weight:800;font-size:16px;padding:9px 18px;border-radius:22px;box-shadow:0 3px 10px rgba(0,0,0,.3)}
#gpsNav .gnCalle{position:absolute;left:50%;transform:translateX(-50%);bottom:calc(100px + env(safe-area-inset-bottom));z-index:4;background:rgba(255,255,255,.96);color:#14301a;font-weight:800;font-size:15px;padding:7px 16px;border-radius:18px;box-shadow:0 2px 8px rgba(0,0,0,.25);max-width:62%;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;display:none}
#gpsNav .gnBot{position:absolute;left:10px;right:10px;bottom:calc(10px + env(safe-area-inset-bottom));z-index:5;background:#fff;border-radius:24px;padding:10px 12px;display:grid;grid-template-columns:auto 1fr auto auto;gap:10px;align-items:center;box-shadow:0 6px 18px rgba(0,0,0,.25)}
#gpsNav .gnVel{width:58px;height:58px;border-radius:50%;border:4px solid #2e7d32;display:flex;flex-direction:column;align-items:center;justify-content:center;font-weight:900;font-size:21px;line-height:1}
#gpsNav .gnVel small{font-size:10px;font-weight:700;opacity:.7}
#gpsNav .gnEta b{font-size:23px;color:#1b5e20;font-weight:900}#gpsNav .gnEta div{font-size:13px;opacity:.75;margin-top:1px}
#gpsNav .gnBot button{border:0;background:#eef2ee;border-radius:16px;padding:11px 13px;font-size:18px;color:#111}
#gpsNav .gnBot button.gnFin{background:#c62828;color:#fff;font-weight:800;font-size:15px;padding:11px 16px}
#gpsNav .gnMapa.v3d{perspective:480px;perspective-origin:50% 0%;background:linear-gradient(180deg,#8fc3ec 0,#cfe4f4 140px,#e3ebe0 220px)}
#gpsNav .gnPl{position:absolute;left:0;top:0;width:100%;height:100%}
#gpsNav .gnMapa.v3d .gnPl{transform-origin:50% 50%;clip-path:inset(0 0 30% 0);pointer-events:none}
#gpsNav .gnMapa.v3d canvas{transform-origin:50% 50%;transition:transform .9s linear}
#gpsNav .gnYo{position:absolute;left:50%;top:72%;width:0;height:0;display:none;z-index:2}
#gpsNav .gnYo::before{content:'';position:absolute;left:-30px;top:-30px;width:60px;height:60px;border-radius:50%;background:rgba(30,136,229,.25);animation:gnLat 2s ease-out infinite}
@keyframes gnLat{0%{transform:scale(.5);opacity:.9}100%{transform:scale(1.6);opacity:0}}
#gpsNav .gnYo svg{position:absolute;left:-28px;top:-34px}
#gpsNav .gnMapa.v3d .gnYo{display:block}
#gpsNav .gnVista,#gpsNav .gnSat{position:absolute;left:12px;height:44px;padding:0 14px;border-radius:22px;border:0;background:#fff;box-shadow:0 2px 8px rgba(0,0,0,.3);font-weight:800;font-size:14px;color:#111;z-index:3}
#gpsNav .gnVista{bottom:calc(150px + env(safe-area-inset-bottom))}#gpsNav .gnSat{bottom:calc(202px + env(safe-area-inset-bottom))}
#gpsNav .gnCen{position:absolute;right:12px;bottom:calc(150px + env(safe-area-inset-bottom));width:52px;height:52px;border-radius:50%;border:0;background:#fff;box-shadow:0 2px 8px rgba(0,0,0,.3);font-size:22px;display:none;z-index:3}
#gpsNav .gnMsg{position:absolute;left:12px;right:12px;top:42%;background:rgba(0,0,0,.8);color:#fff;border-radius:16px;padding:14px;text-align:center;font-weight:700;display:none;z-index:6}
/* de noche: menos brillo para no deslumbrar */
#gpsNav.noche .gnBot,#gpsNav.noche .gnVista,#gpsNav.noche .gnSat,#gpsNav.noche .gnCen{background:#1e2621;color:#eef}
#gpsNav.noche .gnBot button{background:#2c3630;color:#eef}#gpsNav.noche .gnEta b{color:#81c784}#gpsNav.noche .gnVel{border-color:#81c784}
#gpsNav.noche .gnCalle{background:rgba(30,38,33,.95);color:#fff}
#gpsNav.noche .gnMapa.v3d{background:linear-gradient(180deg,#0e1f33 0,#2a3f55 140px,#3a4a44 220px)}
#gpsNav.noche canvas{filter:brightness(.78) contrast(1.05)}
/* mapa propio (MapLibre) */
#gpsNav .gnML{position:absolute;inset:0;display:none}#gpsNav .gnMapa.ml .gnML{display:block}#gpsNav .gnMapa.ml .gnPl{display:none}
#gpsNav .gnMapa.ml.v3d{perspective:none;background:none}#gpsNav .gnMapa.ml .gnYo{display:block}#gpsNav .gnMapa.ml:not(.v3d) .gnYo{top:50%}
#gpsNav .gnYo svg{transform-origin:28px 34px}#gpsNav.noche .gnML canvas{filter:none}
#gpsNav .gnCruce{display:none;border-radius:18px;overflow:hidden;box-shadow:0 6px 18px rgba(0,0,0,.35);border:2px solid rgba(255,255,255,.85)}
#gpsNav .gnAtr{position:absolute;right:8px;bottom:calc(92px + env(safe-area-inset-bottom));z-index:3;font-size:9px;color:#333;background:rgba(255,255,255,.6);padding:1px 5px;border-radius:6px;display:none}
#gpsNav .gnMapa.ml .gnAtr{display:block}`;
document.head.appendChild(css);
svSec('gps',`<div class="noFB">
<div class="card"><b>🧭 ¿A dónde vas?</b>
 <div class="gpsBus" id="gpsDesdeB" style="margin-top:8px"><input type="search" id="gpsDesde" placeholder="Desde: donde estás ahora" autocomplete="off" enterkeyhint="search"></div>
 <div id="gpsDesdeSug"></div>
 <div class="gpsBus" style="margin-top:8px"><input type="search" id="gpsQ" placeholder="Pueblo, dirección o sitio…" autocomplete="off" enterkeyhint="search"></div>
 <div id="gpsSug"></div>
 <div class="gpsSeg" id="gpsModo">${Object.entries(MODOS).map(([k,[,n]])=>`<button type="button" data-m="${k}">${n}</button>`).join('')}</div>
 <div id="gpsDest"></div>
 <div id="gpsApp"></div>
 <div id="gpsAppPref"></div>
</div>
<div class="card" id="gpsRuta" style="display:none"><b>🛣️ La ruta más rápida</b>
 <div class="gpsRes" id="gpsRes"></div>
 <div id="gpsPerfil"></div>
 <canvas id="gpsMap" class="amMap" style="height:300px"></canvas>
 <button class="gpsBig gris" id="gpsSat" type="button" style="margin-top:6px"></button>
 <div id="gpsAvisos"></div>
 <button class="gpsBig" id="gpsGo" type="button" disabled>▶️ Empezar</button>
 <button class="gpsBig gris" id="gpsGm" type="button">Abrir en Google Maps</button>
</div>
<div class="card" id="gpsIsoC" style="display:none"><!-- 8 dic. 2026 (Pedro): quitado de la pantalla --><b>⏱️ ¿Hasta dónde llego?</b>
 <div class="note" style="margin:4px 0 6px">Desde donde estás y con el modo de arriba (coche, bici o a pie).</div>
 <div class="gpsSeg" id="gpsIsoB"><button type="button" data-t="15">15 min</button><button type="button" data-t="30">30 min</button><button type="button" data-t="60">1 hora</button></div>
 <div id="gpsIsoR"></div>
 <canvas id="gpsIso" class="amMap" style="height:300px;display:none"></canvas>
</div>
<div class="card" id="gpsRec"></div>
<div class="note">Rutas: © openrouteservice.org (HeiGIT) · mapa © OpenStreetMap · Protomaps · fondo © IGN. Radares y nieve: DGT. Sin tráfico en tiempo real. Conduce atento: las señales y los agentes mandan siempre sobre el GPS.</div>
</div>`);
try{TITLES.gps='🧭 GPS';PVS_ESC.gps='carretera';}catch(e){}
// icono del menú (brújula, verde), como los demás apartados
try{ICK.gps='compass';ICC.gps='#2e7d32';}catch(e){}try{BNK.gps='i-mapa';BNF.gps='g';}catch(e){}

const nav=document.createElement('div');nav.id='gpsNav';nav.innerHTML=`
<div class="gnArr"><div class="gnTop"><div class="gnFl" id="gnFl"></div><div style="flex:1;min-width:0"><div class="gnD" id="gnD">—</div><div class="gnT" id="gnT">Buscando tu posición…</div></div></div>
<div class="gnCruce" id="gnCruce"></div><div class="gnSig" id="gnSig"></div><div class="gnRad" id="gnRad"></div></div>
<div class="gnMapa" id="gnMapa"><div class="gnML" id="gnML"></div><div class="gnAtr">© OpenStreetMap · Protomaps</div><div class="gnPl" id="gnPl"><canvas id="gpsNM" data-dpr="1.25"></canvas></div><div class="gnYo"><svg id="gnYoS" width="56" height="66" viewBox="0 0 56 66"><defs><linearGradient id="gnG" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#4fb3ff"/><stop offset="1" stop-color="#1259b8"/></linearGradient></defs><ellipse cx="28" cy="60" rx="15" ry="4.5" fill="rgba(0,0,0,.28)"/><path d="M28 5 50 55 28 43 6 55Z" fill="url(#gnG)" stroke="#fff" stroke-width="4.5" stroke-linejoin="round"/></svg></div><button class="gnVista" id="gnVista" type="button"></button><button class="gnSat" id="gnSat" type="button"></button><button class="gnCen" id="gnCen" type="button" aria-label="Centrar">🎯</button><div class="gnMsg" id="gnMsg"></div><div class="gnCalle" id="gnCalle"></div></div>
<div class="gnBot"><div class="gnVel" id="gnVel">0<small>km/h</small></div><div class="gnEta"><b id="gnEta">—</b><div id="gnRest">—</div></div>
<button type="button" id="gnVoz" aria-label="Voz">🔊</button><button type="button" class="gnFin" id="gnFin">Salir</button></div>`;
document.body.appendChild(nav);

/* ---------- destino ---------- */
let PB=null,LOC=[],tBus=null,qN=0;
function pueblos(){if(PB)return PB;const P=window.PUEBLOS&&PUEBLOS.pueblos;if(!P)return [];PB=P.map(p=>({n:p.n,pt:p.pt,k:norm(p.n),sub:'Navarra'}));return PB;}
function cargaPueblos(cb){if(window.PUEBLOS)return cb();const s=document.createElement('script');s.src='pueblos.js';s.onload=cb;document.body.appendChild(s);}
$('gpsQ').addEventListener('input',()=>{clearTimeout(tBus);const q=$('gpsQ').value.trim();if(q.length<2){$('gpsSug').innerHTML='';return;}
  cargaPueblos(()=>sugiere(q,[]));tBus=setTimeout(()=>busca(q),500);});
$('gpsQ').addEventListener('keydown',e=>{if(e.key==='Enter'){e.preventDefault();clearTimeout(tBus);busca($('gpsQ').value.trim());}});
function sugiere(q,ext){const k=norm(q),L=pueblos().filter(p=>p.k.includes(k)).sort((a,b)=>(b.k.startsWith(k)-a.k.startsWith(k))||a.n.length-b.n.length).slice(0,5);
  LOC=[...L,...ext.filter(e=>!L.some(p=>dist(p.pt,e.pt)<300))].slice(0,9);
  $('gpsSug').innerHTML=LOC.map((p,i)=>`<button type="button" class="gpsS" data-i="${i}">📍 ${X(p.n)}<small>${X(p.sub||'')}</small></button>`).join('')||'<div class="note">Buscando…</div>';
  $('gpsSug').querySelectorAll('.gpsS').forEach(b=>b.onclick=()=>elige(LOC[+b.dataset.i]));}
/* 🔎 buscador propio (Photon en la Raspberry, en …/buscar/api). Si no contesta en 5 s o no encuentra nada, HeiGIT (Pelias). */
async function buscaCasa(base,q){const la=POS?POS[0]:42.8,lo=POS?POS[1]:-1.65,u=`${base}/buscar/api?q=${encodeURIComponent(q)}&lang=default&limit=6&lat=${la}&lon=${lo}`;   // Photon no admite «es»: lang=default da los nombres del mapa («Navarra / Nafarroa») y limpia() deja el castellano; sin lang, usaría el inglés del navegador
  const ctl=window.AbortController?new AbortController():null,t=setTimeout(()=>ctl&&ctl.abort(),5000);
  let j;try{j=await pide(u,{signal:ctl&&ctl.signal},u);}finally{clearTimeout(t);}
  return (j.features||[]).filter(x=>x.geometry&&x.geometry.coordinates).map(x=>{const p=x.properties||{},calle=[limpia(p.street),p.housenumber].filter(Boolean).join(' ');
    return {n:limpia(p.name)||calle||p.city||'Sitio',pt:[x.geometry.coordinates[1],x.geometry.coordinates[0]],sub:[p.name&&calle?calle:'',limpia(p.city||p.county),limpia(p.state)].filter(Boolean).join(', ')};});}
async function busca(q){if(q.length<3)return;const n=++qN,base=await casa();
  if(base){try{const E=await buscaCasa(base,q);if(n!==qN)return;if(E.length){cargaPueblos(()=>sugiere(q,E));return;}}catch(e){console.log('buscador casa',e&&e.message);}}
  const key=await clave(),px=!key&&window.bnUrl&&await window.bnLlavero();if((!key&&!px)||n!==qN)return;   // 4 dic. 2026: sin clave → llavero de casa
  const f=POS?`&focus.point.lat=${POS[0]}&focus.point.lon=${POS[1]}`:'&focus.point.lat=42.8&focus.point.lon=-1.65',
    u=(key?'':px+'/llaves/ors/'+PELIAS.replace(/^https:\/\//,''))+(key?`${PELIAS}/autocomplete?api_key=${encodeURIComponent(key)}`:'/autocomplete?api_key=')+`&text=${encodeURIComponent(q)}&boundary.country=ES&size=6&lang=es${f}`;
  try{const j=await pide(u,{},u);if(n!==qN)return;
    apunta('gpsBusca');
    const E=(j.features||[]).map(x=>({n:x.properties.name,pt:[x.geometry.coordinates[1],x.geometry.coordinates[0]],sub:[x.properties.locality||x.properties.county,x.properties.region].filter(Boolean).join(', ')}));
    cargaPueblos(()=>sugiere(q,E));}catch(e){}}
function elige(p){DEST={n:p.n,pt:p.pt,sub:p.sub||''};$('gpsSug').innerHTML='';$('gpsQ').value=p.n;$('gpsQ').blur();
  const rec=ls.get('bnaGpsRec',[]).filter(x=>x.n!==p.n);rec.unshift(DEST);ls.set('bnaGpsRec',rec.slice(0,6));recientes();decide();}
function recientes(){const rec=ls.get('bnaGpsRec',[]),el=$('gpsRec');
  el.innerHTML='<b>🕘 Últimos destinos</b>'+(rec.length?rec.map((p,i)=>`<button type="button" class="gpsS" data-r="${i}">📍 ${X(p.n)}${p.sub?`<small>${X(p.sub)}</small>`:''}</button>`).join(''):'<div class="note">Aquí saldrán los sitios a los que vayas.</div>');
  el.querySelectorAll('[data-r]').forEach(b=>b.onclick=()=>elige(rec[+b.dataset.r]));}
$('gpsModo').querySelectorAll('button').forEach(b=>{b.classList.toggle('on',b.dataset.m===MODO);b.onclick=()=>{MODO=b.dataset.m;ls.set('bnaGpsModo',MODO);
  $('gpsModo').querySelectorAll('button').forEach(x=>x.classList.toggle('on',x===b));if(DEST&&CON==='bna')calcula();else if(DEST&&!CON)pregunta();};});
/* 8 dic. 2026: para «Mi ruta al trabajo» (ruta-trabajo.js), el buscador y el cálculo de rutas del GPS, sin abrir el GPS */
window.gpsBuscar=async q=>{q=String(q||'').trim();if(q.length<2)return [];await new Promise(r=>cargaPueblos(r));
  const k=norm(q),L=pueblos().filter(p=>p.k.includes(k)).sort((a,b)=>(b.k.startsWith(k)-a.k.startsWith(k))||a.n.length-b.n.length).slice(0,5);let E=[];
  if(q.length>=3){const base=await casa();if(base){try{E=await buscaCasa(base,q);}catch(e){}}
    if(!E.length){try{const key=await clave(),px=!key&&window.bnUrl&&await window.bnLlavero();if(key||px){
      const u=(key?'':px+'/llaves/ors/'+PELIAS.replace(/^https:\/\//,''))+(key?`${PELIAS}/autocomplete?api_key=${encodeURIComponent(key)}`:'/autocomplete?api_key=')+`&text=${encodeURIComponent(q)}&boundary.country=ES&size=6&lang=es&focus.point.lat=42.8&focus.point.lon=-1.65`;
      const j=await pide(u,{},u);E=(j.features||[]).map(x=>({n:x.properties.name,pt:[x.geometry.coordinates[1],x.geometry.coordinates[0]],sub:[x.properties.locality||x.properties.county,x.properties.region].filter(Boolean).join(', ')}));}}catch(e){}}}
  return [...L,...E.filter(e=>!L.some(p=>dist(p.pt,e.pt)<300))].slice(0,8);};
window.gpsRutaDe=async(desde,hasta,modo)=>{const m0=MODO;MODO=MODOS[modo]?modo:'coche';try{return await pideRuta(desde,hasta,true);}finally{MODO=m0;}};
// desde otras pantallas: gpsIr(lat, lon, 'Nombre')
window.gpsIr=(la,lo,n)=>{showTab('gps');setTimeout(()=>elige({n:n||'Destino',pt:[+la,+lo]}),80);};

/* ---------- posición ---------- */
function posicion(){return new Promise((ok,ko)=>{if(!navigator.geolocation)return ko(new Error('Este móvil no da la ubicación'));
  navigator.geolocation.getCurrentPosition(p=>{POS=[p.coords.latitude,p.coords.longitude];ok(POS);},e=>ko(new Error(e.code===1?'Hace falta permiso de ubicación':'No se encuentra tu posición')),{enableHighAccuracy:true,timeout:15000,maximumAge:30000});});}

/* ---------- ruta ---------- */
/* ---------- rutas de la Raspberry (Valhalla) ---------- */
const VC={coche:'auto',bici:'bicycle',pie:'pedestrian'};
// tipos de maniobra de Valhalla → los de OpenRouteService que usa la pantalla (flechas y textos)
const VT={1:11,2:11,3:11,4:10,5:10,6:10,7:6,8:6,9:5,10:1,11:3,12:9,13:9,14:2,15:0,16:4,17:6,18:5,19:4,20:5,21:4,22:6,23:13,24:12,25:6,26:7,27:8,37:6,38:6};
function poly6(t){const P=[];let i=0,la=0,lo=0;while(i<t.length){let r=0,s=0,b;do{b=t.charCodeAt(i++)-63;r|=(b&31)<<s;s+=5;}while(b>=32);la+=r&1?~(r>>1):r>>1;
  r=0;s=0;do{b=t.charCodeAt(i++)-63;r|=(b&31)<<s;s+=5;}while(b>=32);lo+=r&1?~(r>>1):r>>1;P.push([la/1e6,lo/1e6]);}return P;}
// «Bake plaza/Plaza de la Paz/Bake plaza» → «Plaza de la Paz» (en OpenStreetMap las calles de Navarra llevan los dos idiomas)
const CAST=/^(calle|plaza|avenida|avda|paseo|carretera|camino|ronda|traves[ií]a|bajada|cuesta|glorieta|rotonda|puente|parque|pol[ií]gono|urbanizaci[oó]n|barrio|plazuela|callej[oó]n|autov[ií]a|autopista)\b/i;
// recibe un nombre o la lista de nombres de la calle; se queda con el castellano si lo hay
const EUS=/\s+(kalea|etorbidea|plaza|pasealekua|errepidea|bidea|zeharbidea|enparantza|karrika)$/i;
function limpia(n){const T=(Array.isArray(n)?n:[n]).flatMap(x=>String(x||'').split('/')).map(x=>x.trim()).filter(x=>x&&x!=='-');
  const L=[...new Set(T)];if(!L.length)return '';
  let c=L.find(x=>CAST.test(x)&&!EUS.test(x))||L.find(x=>CAST.test(x))||L.find(x=>!EUS.test(x))||L[0];
  if(CAST.test(c)&&EUS.test(c))c=c.replace(EUS,'');   // «Calle Bernardino Tirapu kalea» → «Calle Bernardino Tirapu»
  return c;}
async function deCasa(base,desde,hasta){
  const q={locations:[{lat:desde[0],lon:desde[1]},{lat:hasta[0],lon:hasta[1]}],costing:VC[MODO],units:'kilometers',language:'es-ES',directions_options:{units:'kilometers',language:'es-ES'}};
  if(MODO!=='coche')q.elevation_interval=30;   // ⛰️ andando y en bici: alturas cada 30 m para el perfil y el desnivel (2 dic. 2026)
  const ctl=window.AbortController?new AbortController():null,t=setTimeout(()=>ctl&&ctl.abort(),9000);   // si la Raspberry no contesta en 9 s, a HeiGIT
  let j;try{j=await pide(base+'/route',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(q),signal:ctl&&ctl.signal},base+'/route?json='+encodeURIComponent(JSON.stringify(q)));}
  finally{clearTimeout(t);}
  const L=j&&j.trip&&j.trip.legs&&j.trip.legs[0];if(!L||!L.shape)throw new Error('sin ruta');
  const P=poly6(L.shape),C=[0];for(let i=1;i<P.length;i++)C.push(C[i-1]+dist(P[i-1],P[i]));
  const S=(L.maneuvers||[]).map(m=>({tipo:VT[m.type]!=null?VT[m.type]:6,nom:limpia(m.street_names&&m.street_names.length?m.street_names:(m.begin_street_names||[])),sal:m.roundabout_exit_count,i:m.begin_shape_index||0,d:(m.length||0)*1000,cartel:cartel(m.sign)}));
  S.forEach(s=>s.at=C[Math.min(s.i,C.length-1)]);
  const sm=j.trip.summary||{},r={P,C,S,km:sm.length?sm.length*1000:C[C.length-1],seg:sm.time||0,de:'casa',L:[]};
  const el=(L.elevation||[]).filter(v=>typeof v==='number'&&isFinite(v));if(el.length>2&&el.some(v=>v!==0))r.alt=el;
  if(MODO==='coche')carriles(base,q,r);   // los carriles llegan aparte y sin hacer esperar (si no llegan, solo sale el cartel)
  return r;}

/* 🛣️ VISTA DE CRUCE (29 nov. 2026, Pedro: «¿se podría hacer una vista así en el GPS?», como la de Garmin).
   No es una foto: se dibuja con los datos de OpenStreetMap que ya tiene el Valhalla de la Raspberry.
   - Cartel: Valhalla da en cada maniobra «sign» → número de salida (junction:ref), carretera (destination:ref)
     y destinos (destination). Sale en un cartel azul, como los de las autovías.
   - Carriles: solo vienen en la respuesta «formato OSRM» de Valhalla (turn:lanes de OSM), así que se pide
     una segunda vez en ese formato y se apunta en qué metro de la ruta está cada cruce con carriles.
   Si no hay datos, no se inventa nada: sin carriles sale solo el cartel; sin cartel ni carriles, la flecha
   de siempre. Con HeiGIT (la reserva) no hay vista de cruce porque no da estos datos. */
function cartel(sg){if(!sg)return null;
  const t=a=>(a||[]).map(e=>String(e&&e.text||'').trim()).filter(Boolean),uno=a=>[...new Set(a)];
  const num=t(sg.exit_number_elements)[0]||'',ref=uno(t(sg.exit_branch_elements)).slice(0,2),
    hacia=uno(t(sg.exit_toward_elements).concat(t(sg.exit_name_elements)).flatMap(x=>x.split(/\s*;\s*/))).slice(0,3);
  return num||ref.length||hacia.length?{num,ref,hacia}:null;}
async function carriles(base,q,r){
  const ctl=window.AbortController?new AbortController():null,t=setTimeout(()=>ctl&&ctl.abort(),8000);
  try{const qo=Object.assign({},q,{format:'osrm'});
    const j=await pide(base+'/route',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(qo),signal:ctl&&ctl.signal},base+'/route?json='+encodeURIComponent(JSON.stringify(qo)));
    const St=(j&&j.routes&&j.routes[0]&&j.routes[0].legs||[]).flatMap(l=>l.steps||[]);
    St.forEach(s=>(s.intersections||[]).forEach(x=>{const ln=x.lanes;if(!ln||ln.length<2||ln.length>8||!x.location)return;
      const [d,at]=enRuta([x.location[1],x.location[0]],r);if(d<30)r.L.push({at,ln});}));
    r.L.sort((a,b)=>a.at-b.at);}
  catch(e){console.log('carriles',e&&e.message);}finally{clearTimeout(t);}}
// los carriles que tocan a una maniobra: el cruce con carriles más cercano, desde 80 m antes hasta 25 m después
function carrilesDe(s){if(!R||!R.L||!R.L.length||!s)return null;let m=null,b=1e9;
  R.L.forEach(x=>{const d=x.at-s.at;if(d>-80&&d<25&&Math.abs(d)<b){b=Math.abs(d);m=x.ln;}});
  return m&&m.some(l=>l.valid||l.active)&&!m.every(l=>l.valid||l.active)?m:null;}   // si valen todos los carriles, no aporta nada
// indicación de OSRM → tipo de flecha de la pantalla
const IND={'straight':6,'right':1,'sharp right':3,'slight right':5,'left':0,'sharp left':2,'slight left':4,'uturn':9,'merge to left':4,'merge to right':5};
const corta=(s,n)=>s.length>n?s.slice(0,n-1)+'…':s;
function vistaCruce(s,ln,falta,noche){const cs=s.cartel,Lc=cs?(cs.hacia.length?cs.hacia:(s.nom?[s.nom]:[])):[],hc=34+Lc.length*24,
    W=360,hz=cs?Math.max(60,8+hc+12):60,H=hz+130,bl=24,br=336,tl=152,tr=208;   // el horizonte baja si el cartel es alto, para que no tape la carretera
  const xa=(f,y)=>{const k=(y-hz)/(H-hz);return (tl+(tr-tl)*f)*(1-k)+(bl+(br-bl)*f)*k;};
  let g=`<rect width="${W}" height="${hz}" fill="${noche?'#152a40':'#8fc3ec'}"/><rect y="${hz}" width="${W}" height="${H-hz}" fill="${noche?'#2f3d33':'#7a9a5a'}"/>`+
    `<polygon points="${bl},${H} ${br},${H} ${tr},${hz} ${tl},${hz}" fill="${noche?'#3a3f44':'#55595c'}"/>`;
  const n=ln?ln.length:2;
  if(ln)ln.forEach((l,i)=>{if(!(l.valid||l.active))return;const a=i/n,b=(i+1)/n;
    g+=`<polygon points="${xa(a,H)},${H} ${xa(b,H)},${H} ${xa(b,hz)},${hz} ${xa(a,hz)},${hz}" fill="#e040c8" opacity=".55"/>`;});
  for(let i=0;i<=n;i++){const f=i/n,borde=i===0||i===n;g+=`<line x1="${xa(f,H)}" y1="${H}" x2="${xa(f,hz)}" y2="${hz}" stroke="#fff" stroke-width="${borde?3:2.5}"${borde?'':' stroke-dasharray="14 12"'}/>`;}
  if(ln)ln.forEach((l,i)=>{const ok=l.valid||l.active,ind=ok&&l.valid_indication?l.valid_indication:(l.indications||['straight'])[0],y=H-44,c=xa((i+.5)/n,y+20),z=Math.min(40,(br-bl)/n*.7);
    g+=flecha(IND[ind]!=null?IND[ind]:6).replace('<svg ',`<svg x="${c-z/2}" y="${y+(40-z)/2}" width="${z}" height="${z}" opacity="${ok?1:.45}" `);});
  else{const der=[1,3,5,11,13].includes(s.tipo),izq=[0,2,4,12].includes(s.tipo);   // sin carriles: flecha grande hacia el lado de la maniobra, sin pintar carriles
    if(der||izq){const sx=izq?-1:1,c=W/2;g+=`<path d="M${c-18} ${H} L${c+18} ${H} L${c+sx*70} ${hz+40} L${c+sx*92} ${hz+48} L${c+sx*100} ${hz+16} L${c+sx*62} ${hz+22} L${c+sx*74} ${hz+30} Z" fill="#e040c8" opacity=".9"/>`;}}
  if(cs){const L=Lc;
    g+=`<rect x="10" y="8" width="260" height="${hc}" rx="7" fill="#1f5fbf" stroke="#fff" stroke-width="3"/>`;
    let x=20;if(cs.num){const w=22+cs.num.length*9;g+=`<rect x="10" y="8" width="${w}" height="24" rx="5" fill="#fff"/><text x="${10+w/2}" y="25" text-anchor="middle" font-size="14" font-weight="900" fill="#1f5fbf">${X(cs.num)}</text>`;x=10+w+8;}
    cs.ref.forEach(rf=>{const w=14+rf.length*8.5;g+=`<rect x="${x}" y="13" width="${w}" height="20" rx="3" fill="#fff"/><text x="${x+w/2}" y="28" text-anchor="middle" font-size="13" font-weight="800" fill="#1f5fbf">${X(rf)}</text>`;x+=w+6;});
    L.forEach((d,i)=>g+=`<text x="22" y="${58+i*24}" font-size="20" font-weight="800" fill="#fff">${X(corta(d,22))}</text>`);}
  g+=`<rect x="${W-84}" y="10" width="76" height="28" rx="14" fill="rgba(0,0,0,.72)"/><text x="${W-46}" y="30" text-anchor="middle" font-size="16" font-weight="800" fill="#fff">${fKm(falta)}</text>`;
  return `<svg viewBox="0 0 ${W} ${H}" width="100%" style="display:block" font-family="system-ui,sans-serif">${g}</svg>`;}

async function pideRuta(desde,hasta,nueva){const pf=MODOS[MODO][0];
  const ck=[pf,desde.map(v=>v.toFixed(3)).join(','),hasta.map(v=>v.toFixed(4)).join(',')].join('|');   // ~100 m alrededor de donde sales
  if(!nueva&&CACHE[ck]&&Date.now()-CACHE[ck].t<10*60e3)return CACHE[ck].r;
  // 1.º la Raspberry de casa (gratis y sin límite); si no contesta o el sitio cae fuera de su mapa, HeiGIT
  const base=await casa();
  if(base){try{const r=await deCasa(base,desde,hasta);apunta('gpsCasa');CACHE[ck]={t:Date.now(),r};return r;}catch(e){console.log('rutas casa',e&&e.message);}}
  const key=await clave(),px=!key&&base&&window.bnUrl?base+'/llaves/ors/'+ORS.replace(/^https:\/\//,''):'';   // 4 dic. 2026: sin clave → llavero de casa
  if(!key&&!px)throw new Error(base?'el servidor de rutas no contesta':'falta la clave de rutas');
  const urlGet=key?`${ORS}/v2/directions/${pf}?api_key=${encodeURIComponent(key)}&start=${desde[1]},${desde[0]}&end=${hasta[1]},${hasta[0]}`:`${px}/v2/directions/${pf}?start=${desde[1]},${desde[0]}&end=${hasta[1]},${hasta[0]}`;
  const j=await pide(key?`${ORS}/v2/directions/${pf}/geojson`:`${px}/v2/directions/${pf}/geojson`,{method:'POST',headers:{Authorization:key,'Content-Type':'application/json',Accept:'application/geo+json'},
    body:JSON.stringify({coordinates:[[desde[1],desde[0]],[hasta[1],hasta[0]]],language:'es',instructions:true,units:'m',preference:'fastest',radiuses:[2000,2000]})},urlGet);
  const f=j.features&&j.features[0];if(!f)throw new Error('no hay ruta');
  const P=f.geometry.coordinates.map(c=>[c[1],c[0]]),C=[0];for(let i=1;i<P.length;i++)C.push(C[i-1]+dist(P[i-1],P[i]));
  const S=(f.properties.segments||[]).flatMap(s=>s.steps||[]).map(s=>({tipo:s.type,nom:limpia(s.name),sal:s.exit_number,i:s.way_points[0],d:s.distance}));
  S.forEach(s=>s.at=C[Math.min(s.i,C.length-1)]);
  const sm=f.properties.summary||{},r={P,C,S,km:sm.distance||C[C.length-1],seg:sm.duration||0,de:'heigit'};apunta('gpsRuta');CACHE[ck]={t:Date.now(),r};return r;}
/* flechas de maniobra dibujadas (blancas, 48×48), por tipo de OpenRouteService; las de la izquierda son las de la derecha en espejo */
const FD={rec:'<path d="M24 42V9"/><path d="M14 19 24 9l10 10"/>',der:'<path d="M15 42V25q0-9 9-9h15"/><path d="M31 8l8 8-8 8"/>',
  sua:'<path d="M18 42V29L34 13"/><path d="M24 12h11v11"/>',cer:'<path d="M15 6v22q0 8 8 9l13 1"/><path d="M29 30l7 8-7 7"/>',
  vue:'<path d="M31 42V19q0-10-9.5-10T12 19v13"/><path d="M5 26l7 7 7-7"/>',
  rot:'<circle cx="24" cy="22" r="9"/><path d="M24 42V31"/><path d="M30.5 15.5 38 8"/><path d="M30 8h8v8"/>',
  fin:'<path d="M24 45s14-13 14-25a14 14 0 1 0-28 0c0 12 14 25 14 25z" fill="#fff" stroke="none"/><circle cx="24" cy="20" r="5.5" fill="#2e7d32" stroke="none"/>'};
function flecha(t,sal){const izq=[0,2,4,12].includes(t),k={0:'der',1:'der',2:'cer',3:'cer',4:'sua',5:'sua',12:'sua',13:'sua',9:'vue',7:'rot',8:'rot',10:'fin'}[t]||'rec';
  let g=FD[k];if(izq)g='<g transform="translate(48 0) scale(-1 1)">'+g+'</g>';
  if(k==='rot'&&sal)g+=`<text x="24" y="26.5" text-anchor="middle" font-size="11" font-weight="900" fill="#fff" stroke="none" font-family="system-ui">${+sal}</text>`;
  return `<svg viewBox="0 0 48 48" fill="none" stroke="#fff" stroke-width="5" stroke-linecap="round" stroke-linejoin="round">${g}</svg>`;}
const FL={0:'⬅️',1:'➡️',2:'↙️',3:'↘️',4:'↖️',5:'↗️',6:'⬆️',7:'🔄',8:'🔄',9:'↩️',10:'🏁',11:'⬆️',12:'↖️',13:'↗️'};
function texto(s){const h=s.nom?` hacia ${s.nom}`:'';
  switch(s.tipo){case 0:return 'Gira a la izquierda'+h;case 1:return 'Gira a la derecha'+h;case 2:return 'Gira cerrado a la izquierda'+h;case 3:return 'Gira cerrado a la derecha'+h;
    case 4:return 'Gira ligeramente a la izquierda'+h;case 5:return 'Gira ligeramente a la derecha'+h;case 6:return 'Sigue recto'+h;
    case 7:return s.sal?`En la rotonda, toma la ${s.sal}.ª salida${h}`:'Entra en la rotonda'+h;case 8:return 'Sal de la rotonda'+h;case 9:return 'Da la vuelta'+h;
    case 10:return 'Has llegado a tu destino';case 11:return 'Sal'+(s.nom?' por '+s.nom:'');case 12:return 'Mantente a la izquierda'+h;case 13:return 'Mantente a la derecha'+h;}
  return 'Sigue'+h;}

/* ---------- lo que BasatiNA sabe de la ruta ---------- */
// distancia (m) de un punto a la ruta y en qué metro de la ruta cae
function enRuta(pt,Rt,desde){let best=1e9,at=0;const P=Rt.P,k=KLO(pt[0]);for(let i=Math.max(0,desde||0);i<P.length-1;i++){const a=P[i],b=P[i+1];
    const ax=(a[1]-pt[1])*k,ay=(a[0]-pt[0])*KLA,dx=(b[1]-a[1])*k,dy=(b[0]-a[0])*KLA,L2=dx*dx+dy*dy;
    let t=L2?-(ax*dx+ay*dy)/L2:0;t=Math.max(0,Math.min(1,t));const d=Math.hypot(ax+t*dx,ay+t*dy);if(d<best){best=d;at=Rt.C[i]+t*(Rt.C[i+1]-Rt.C[i]);}}
  return [best,at];}
async function avisos(Rt){const A=[];
  await new Promise(r=>typeof radLoad==='function'?radLoad(r):r());
  Rt.rad=((window.RADARES&&RADARES.L)||[]).filter(x=>(x.t==='fijo'||x.t==='tramo')&&x.pt).map(x=>{const [d,at]=enRuta(x.pt,Rt);return d<45?Object.assign({at},x):null;}).filter(Boolean).sort((a,b)=>a.at-b.at)
    .filter((x,i,L)=>!L.slice(0,i).some(y=>Math.abs(y.at-x.at)<150));   // la DGT da uno por sentido: uno por sitio
  if(MODO==='coche'&&Rt.rad.length)A.push(['#fdecea',`📸 <b>${Rt.rad.length} radar${Rt.rad.length>1?'es':''} en tu ruta</b>: `+Rt.rad.slice(0,5).map(x=>`${X(x.car||x.n)}${x.pk?' km '+X(x.pk):''}${x.t==='tramo'?' (tramo)':''}`).join(' · ')+(Rt.rad.length>5?'…':'')]);
  try{const V=typeof jsLoad==='function'?await jsLoad('carreteras/vialidad.json',{L:[]},true):{L:[]};
    (V.L||[]).forEach(v=>{if((v.pts||[]).some(p=>enRuta(p,Rt)[0]<150)){const c=(v.que||[]).join(' ');
      A.push(['#e3f2fd',`❄️ <b>${X(v.car)}</b>${v.mun&&v.mun.length?' ('+X(v.mun.join(', '))+')':''}: ${/Chains/.test(c)?'cadenas o neumáticos de invierno':/snow/i.test(c)?'nieve en la calzada':'tiempo adverso'}. Mira «Tiempo en carretera».`]);}});}catch(e){}
  return A;}

async function calcula(){if(!DEST)return;const res=$('gpsRes');$('gpsRuta').style.display='';$('gpsAvisos').innerHTML='';$('gpsGo').disabled=true;R=null;if($('gpsPerfil'))$('gpsPerfil').innerHTML='';
  const nota=t=>res.innerHTML=`<div class="note" style="grid-column:1/-1">${t}</div>`;
  $('gpsDest').innerHTML=`<div class="note">Destino: <b>${X(DEST.n)}</b>${DEST.sub?' · '+X(DEST.sub):''}</div>`;nota('⏳ Calculando la ruta…');
  if(!(await clave())&&!(await casa()))return nota('🔑 Falta la <b>clave de rutas</b>. Un administrador la pone en ⭐ Panel de administración → Claves de servicios → «Rutas del GPS». Mientras, puedes abrirla en Google Maps.');
  try{await posicion();}catch(e){return nota('📍 '+X(e.message)+'. Activa la ubicación y vuelve a elegir el destino.');}
  try{R=await pideRuta(POS,DEST.pt);}catch(e){return nota('❌ No he podido calcular la ruta ('+X(e.message)+').');}
  res.innerHTML=`<div><b>${fKm(R.km)}</b><span>distancia</span></div><div><b>${fMin(R.seg)}</b><span>${MODOS[MODO][2]}</span></div><div><b>${fHora(R.seg)}</b><span>llegada</span></div>`;
  perfil(R);
  $('gpsGo').disabled=false;dibuja();
  const A=await avisos(R);$('gpsAvisos').innerHTML=A.map(([c,t])=>`<div class="gpsAv" style="background:${c}">${t}</div>`).join('')||`<div class="gpsAv" style="background:#e8f5e9">✅ ${MODO==='coche'?'Ni radares fijos ni nieve':'Sin nieve ni cortes conocidos'} en esta ruta.</div>`;
  if(MAP)MAP.draw();}

/* ⛰️ DESNIVEL Y PERFIL (2 dic. 2026, Pedro: «adelante con todas»). Andando y en bici, el servidor de casa
   (Valhalla con alturas del terreno) da la altura cada 30 m de la ruta. Con eso se calcula cuánto se sube y
   se baja y se dibuja el perfil. Las subidas y bajadas de menos de 3 m no se cuentan (son ruido del modelo
   del terreno). Si la ruta viene de la reserva (HeiGIT) o en coche, no sale nada. */
function perfil(r){const box=$('gpsPerfil');if(!box)return;const A=r&&r.alt;if(!A||A.length<3){box.innerHTML='';return;}
  let sube=0,baja=0,ref=A[0];A.forEach(v=>{const d=v-ref;if(d>=3){sube+=d;ref=v;}else if(d<=-3){baja-=d;ref=v;}});
  const mx=Math.max(...A),mn=Math.min(...A);
  box.innerHTML=`<div class="gpsRes"><div><b>↗ ${Math.round(sube)} m</b><span>subida</span></div><div><b>↘ ${Math.round(baja)} m</b><span>bajada</span></div><div><b>${Math.round(mx)} m</b><span>altura máx.</span></div></div><canvas id="gpsPerfilC" style="width:100%;height:90px;display:block;margin-bottom:6px"></canvas>`;
  const c=$('gpsPerfilC'),dp=window.devicePixelRatio||1,W=c.clientWidth||300,H=90;c.width=W*dp;c.height=H*dp;
  const x=c.getContext('2d');x.scale(dp,dp);const lo=mn-(mx-mn)*.1-1,hi=mx+(mx-mn)*.1+1,
    px=i=>i/(A.length-1)*W,py=v=>H-14-(v-lo)/(hi-lo)*(H-20);
  const g=x.createLinearGradient(0,0,0,H);g.addColorStop(0,'rgba(46,125,50,.55)');g.addColorStop(1,'rgba(46,125,50,.08)');
  x.beginPath();x.moveTo(0,H-14);A.forEach((v,i)=>x.lineTo(px(i),py(v)));x.lineTo(W,H-14);x.closePath();x.fillStyle=g;x.fill();
  x.beginPath();A.forEach((v,i)=>i?x.lineTo(px(i),py(v)):x.moveTo(0,py(v)));x.strokeStyle='#2e7d32';x.lineWidth=2;x.stroke();
  x.fillStyle='#555';x.font='11px system-ui';x.textAlign='left';x.fillText(Math.round(mn)+' m',2,H-2);
  x.textAlign='right';x.fillText(fKm(r.km),W-2,H-2);}

/* ⏱️ ¿HASTA DÓNDE LLEGO? — ISÓCRONAS (2 dic. 2026, Pedro: «adelante con todas»).
   El servidor de casa (Valhalla) calcula la zona a la que se llega en X minutos desde tu posición, en coche,
   en bici o a pie (el modo de arriba). Se dibujan dos anillos: la mitad del tiempo (oscuro) y el tiempo
   entero (claro), y se cuentan los pueblos de Navarra que quedan dentro. Solo con el servidor de casa:
   HeiGIT también sabe hacerlo, pero gasta cupo y no compensa. */
let IMAP=null,ISO=null;
const dentro=(pt,ring)=>{let c=false;for(let i=0,j=ring.length-1;i<ring.length;j=i++){const [ai,oi]=ring[i],[aj,oj]=ring[j];
  if(((oi>pt[1])!==(oj>pt[1]))&&(pt[0]<(aj-ai)*(pt[1]-oi)/(oj-oi)+ai))c=!c;}return c;};
function anillos(f){const g=f&&f.geometry;if(!g)return [];const sw=r=>r.map(([lo,la])=>[la,lo]);
  return g.type==='Polygon'?[sw(g.coordinates[0])]:g.type==='MultiPolygon'?g.coordinates.map(p=>sw(p[0])):[];}
async function isocrona(t){const out=$('gpsIsoR'),cv=$('gpsIso');
  $('gpsIsoB').querySelectorAll('button').forEach(b=>b.classList.toggle('on',+b.dataset.t===t));
  const msg=h=>{out.innerHTML=`<div class="note" style="margin-top:6px">${h}</div>`;};
  const base=await casa();if(!base){cv.style.display='none';return msg('Esto solo funciona con el servidor de casa, y ahora no está configurado.');}
  msg('⏳ Calculando…');
  try{await posicion();}catch(e){cv.style.display='none';return msg('📍 '+X(e.message)+'. Activa la ubicación y vuelve a probar.');}
  const q={locations:[{lat:POS[0],lon:POS[1]}],costing:VC[MODO],contours:[{time:Math.round(t/2)},{time:t}],polygons:true,denoise:.3,generalize:60};
  const ctl=window.AbortController?new AbortController():null,tm=setTimeout(()=>ctl&&ctl.abort(),15000);
  let j;try{j=await pide(base+'/isochrone',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(q),signal:ctl&&ctl.signal});}
  catch(e){cv.style.display='none';return msg('❌ El servidor de casa no ha podido calcularlo ahora. Prueba dentro de un rato.');}finally{clearTimeout(tm);}
  const F=(j&&j.features||[]).map(f=>({t:+(f.properties&&f.properties.contour)||0,R:anillos(f)})).filter(f=>f.R.length).sort((a,b)=>b.t-a.t);
  if(!F.length){cv.style.display='none';return msg('No ha salido ninguna zona. ¿Estás fuera de Navarra y alrededores?');}
  ISO={F,pos:POS.slice()};
  cargaPueblos(()=>{const P=pueblos(),en=f=>P.filter(p=>f.R.some(r=>dentro(p.pt,r))),gran=en(F[0]),peq=F[1]?en(F[1]):[];
    const cerca=gran.slice().sort((a,b)=>dist(a.pt,ISO.pos)-dist(b.pt,ISO.pos)).slice(0,12).map(p=>X(p.n));
    out.innerHTML=`<div class="gpsRes"><div><b>${peq.length}</b><span>pueblos en ${Math.round(t/2)} min</span></div><div><b>${gran.length}</b><span>pueblos en ${t===60?'1 hora':t+' min'}</span></div><div><b>${MODOS[MODO][1].split(' ')[0]}</b><span>${MODOS[MODO][2]}</span></div></div>`+
      (cerca.length?`<div class="note">Los más cercanos: ${cerca.join(', ')}${gran.length>12?'…':''}</div>`:'');
    cv.style.display='';
    if(!IMAP)IMAP=NavMap('gpsIso',(x,Pj)=>{if(!ISO)return;
      ISO.F.forEach((f,k)=>{const [fc,lc]=k?['rgba(46,125,50,.38)','#1b5e20']:['rgba(102,187,106,.22)','#2e7d32'];
        f.R.forEach(r=>{x.beginPath();r.forEach((q,i)=>{const [a,b]=Pj(q[0],q[1]);i?x.lineTo(a,b):x.moveTo(a,b);});x.closePath();x.fillStyle=fc;x.fill();x.strokeStyle=lc;x.lineWidth=2;x.stroke();});});
      const [a,b]=Pj(ISO.pos[0],ISO.pos[1]);x.beginPath();x.arc(a,b,8,0,7);x.fillStyle='#1e88e5';x.fill();x.lineWidth=3;x.strokeStyle='#fff';x.stroke();},()=>{});
    let s=90,n=-90,w=180,e=-180;ISO.F[0].R.forEach(r=>r.forEach(([a,b])=>{s=Math.min(s,a);n=Math.max(n,a);w=Math.min(w,b);e=Math.max(e,b);}));
    setTimeout(()=>IMAP.fit(s,n,w,e),30);});}
$('gpsIsoB').querySelectorAll('button').forEach(b=>b.onclick=()=>isocrona(+b.dataset.t));

/* ---------- mapas ---------- */
function pintaRuta(x,P,hecho){if(!R)return;const L=R.P;x.lineCap='round';x.lineJoin='round';
  const traza=()=>{x.beginPath();L.forEach((q,i)=>{const [a,b]=P(q[0],q[1]);i?x.lineTo(a,b):x.moveTo(a,b);});};
  [['#0b3d91',12],['#2196f3',7.5],['rgba(255,255,255,.35)',2]].forEach(([c,w])=>{traza();x.strokeStyle=c;x.lineWidth=w;x.stroke();});
  if(hecho>0){x.beginPath();for(let i=0;i<L.length&&R.C[i]<=hecho;i++){const [a,b]=P(L[i][0],L[i][1]);i?x.lineTo(a,b):x.moveTo(a,b);}
    const q=puntoEn(hecho),[qa,qb]=P(q[0],q[1]);x.lineTo(qa,qb);x.strokeStyle='#6b7a86';x.lineWidth=12;x.stroke();x.strokeStyle='#a9b5bf';x.lineWidth=7.5;x.stroke();}
  // el sitio del próximo giro
  if(N.on&&N.prox!=null&&L[N.prox]){const [a,b]=P(L[N.prox][0],L[N.prox][1]);x.beginPath();x.arc(a,b,9,0,7);x.fillStyle='#fff';x.fill();x.lineWidth=4;x.strokeStyle='#0b3d91';x.stroke();}
  if(MODO==='coche')(R.rad||[]).forEach(r=>{const [a,b]=P(r.pt[0],r.pt[1]);x.fillStyle='#212121';x.fillRect(a-9,b-9,18,18);x.font='12px system-ui';x.textAlign='center';x.fillText('📸',a,b+4);});
  const [ex,ey]=P(L[L.length-1][0],L[L.length-1][1]);x.font='26px system-ui';x.textAlign='center';x.fillText('🏁',ex+8,ey-4);x.textAlign='left';}
function punto(x,P){if(!POS||(N.on&&v3d()))return;const q=N.on&&N.cen?N.cen:POS,[a,b]=P(q[0],q[1]);
  if(!N.on){x.beginPath();x.arc(a,b,11,0,7);x.fillStyle='#1e88e5';x.fill();x.lineWidth=3.5;x.strokeStyle='#fff';x.stroke();return;}
  // navegando en plano: flecha que apunta hacia donde vas
  x.save();x.translate(a,b);x.rotate(N.rot*Math.PI/180);x.beginPath();x.moveTo(0,-17);x.lineTo(13,15);x.lineTo(0,8);x.lineTo(-13,15);x.closePath();
  x.fillStyle='#1e88e5';x.fill();x.lineWidth=3.5;x.lineJoin='round';x.strokeStyle='#fff';x.stroke();x.restore();}
// punto de la ruta a «m» metros de la salida (para pintar el coche encima de la carretera)
function puntoEn(m){const C=R.C,P=R.P;let i=0;while(i<C.length-2&&C[i+1]<m)i++;const t=C[i+1]>C[i]?Math.max(0,Math.min(1,(m-C[i])/(C[i+1]-C[i]))):0;
  return [P[i][0]+(P[i+1]?P[i+1][0]-P[i][0]:0)*t,P[i][1]+(P[i+1]?P[i+1][1]-P[i][1]:0)*t];}
function dibuja(){if(!MAP){MAP=NavMap('gpsMap',(x,P)=>{pintaRuta(x,P,0);punto(x,P);},()=>{});fondo();}
  let s=90,n=-90,w=180,e=-180;R.P.forEach(([a,b])=>{s=Math.min(s,a);n=Math.max(n,a);w=Math.min(w,b);e=Math.max(e,b);});setTimeout(()=>MAP.fit(s,n,w,e),30);}
$('gpsGm').onclick=()=>{if(DEST)abreFuera(urlApp('gmaps'));};

/* 📲 ¿CON QUÉ APP VAS? (13 dic. 2026, Pedro: «que te pregunte si quieres con Maps o con Waze, y según las
   preferencias de la persona, que se cree la ruta en una u otra app»).
   - Al elegir el destino sale la pregunta: Google Maps, Waze (solo en coche) o el GPS BasatiNA, con la casilla
     «Recordar mi elección» (localStorage bnaGpsApp: 'gmaps', 'waze', 'bna'; vacío = preguntar siempre).
   - Con una app recordada se abre directamente. Se cambia con el botón «Cambiar» de debajo.
   - Google Maps: enlace oficial https://www.google.com/maps/dir/?api=1 (destino, origen si se ha puesto, modo y
     dir_action=navigate para arrancar la navegación). Si el móvil no tiene la app, se abre en el navegador.
   - Waze: https://waze.com/ul?ll=lat,lon&navigate=yes. Waze NO admite origen: sale siempre desde donde está
     el móvil, por eso con Waze recordado no se enseña el campo «Desde».
   - El GPS BasatiNA también sale siempre desde donde estás (es navegación en directo).
   - Mientras no se elige el GPS BasatiNA, no se pide ninguna ruta al servidor de casa (ahorra consultas).
   Los enlaces https salen de la app por MainActivity.abrirFuera() → Android los da a Maps o Waze: sin APK nueva. */
let CON='',DESDE=null,tDes=null,dN=0;
const APPS={gmaps:'Google Maps',waze:'Waze',bna:'GPS BasatiNA'};
const appPref=()=>{const v=ls.get('bnaGpsApp','');return APPS[v]?v:'';};
function urlApp(a){const d=DEST.pt;
  if(a==='waze')return `https://waze.com/ul?ll=${d[0]},${d[1]}&navigate=yes`;
  const m={coche:'driving',bici:'bicycling',pie:'walking'}[MODO]||'driving';
  return `https://www.google.com/maps/dir/?api=1&destination=${d[0]},${d[1]}&travelmode=${m}&dir_action=navigate`+(DESDE?`&origin=${DESDE.pt[0]},${DESDE.pt[1]}`:'');}
function abreFuera(u){try{if(typeof foOpenUrl==='function')return foOpenUrl(u);}catch(e){}window.open(u,'_blank');}
function vaCon(a){CON=a;const box=$('gpsApp');
  if(a==='bna'){box.innerHTML=DESDE?'<div class="note">El GPS BasatiNA sale siempre desde donde estás ahora.</div>':'';return calcula();}
  $('gpsRuta').style.display='none';R=null;apunta(a==='waze'?'gpsWaze':'gpsGmaps');abreFuera(urlApp(a));
  box.innerHTML=`<div class="note">Abriendo <b>${APPS[a]}</b>… Si no tienes la app, se abre en el navegador.</div>`+
    `<div class="gpsApps"><button type="button" id="gpsOtra">Ir con otra app</button></div>`;
  $('gpsOtra').onclick=pregunta;}
function pregunta(){CON='';if(!DEST)return;$('gpsRuta').style.display='none';
  const L=Object.keys(APPS).filter(a=>a!=='waze'||MODO==='coche');
  $('gpsApp').innerHTML=`<b>¿Con qué app quieres ir?</b>`+(DESDE?'<div class="note">Waze y el GPS BasatiNA salen siempre desde donde estás; solo Google Maps usa el «Desde».</div>':'')+
    `<div class="gpsApps">${L.map(a=>`<button type="button" data-a="${a}">${a==='gmaps'?'🗺️':a==='waze'?'🚙':'🧭'} ${APPS[a]}</button>`).join('')}</div>`+
    `<label class="gpsRecu"><input type="checkbox" id="gpsRecu"> <span>Recordar mi elección</span></label>`;
  $('gpsApp').querySelectorAll('[data-a]').forEach(b=>b.onclick=()=>{if($('gpsRecu').checked){ls.set('bnaGpsApp',b.dataset.a);prefLinea();}vaCon(b.dataset.a);});}
function decide(){const p=appPref();if(p&&(p!=='waze'||MODO==='coche'))vaCon(p);else pregunta();}
function prefLinea(){const p=appPref(),el=$('gpsAppPref');
  $('gpsDesdeB').style.display=p==='waze'||p==='bna'?'none':'';if($('gpsDesdeB').style.display==='none'){DESDE=null;$('gpsDesde').value='';$('gpsDesdeSug').innerHTML='';}
  el.innerHTML=p?`<div class="gpsPref"><span>Navegas con <b>${APPS[p]}</b></span><button type="button" id="gpsCambia">Cambiar</button></div>`:'';
  if(p)$('gpsCambia').onclick=()=>{ls.set('bnaGpsApp','');prefLinea();if(DEST)pregunta();};}
/* campo «Desde» (opcional; vacío = donde estás). Usa el mismo buscador que el destino */
$('gpsDesde').addEventListener('input',()=>{clearTimeout(tDes);const q=$('gpsDesde').value.trim();DESDE=null;
  if(q.length<2){$('gpsDesdeSug').innerHTML='';return;}
  tDes=setTimeout(async()=>{const n=++dN,L=await window.gpsBuscar(q);if(n!==dN)return;
    $('gpsDesdeSug').innerHTML=L.map((p,i)=>`<button type="button" class="gpsS" data-i="${i}">📍 ${X(p.n)}<small>${X(p.sub||'')}</small></button>`).join('');
    $('gpsDesdeSug').querySelectorAll('.gpsS').forEach(b=>b.onclick=()=>{const p=L[+b.dataset.i];DESDE={n:p.n,pt:p.pt};$('gpsDesde').value=p.n;$('gpsDesdeSug').innerHTML='';$('gpsDesde').blur();
      if(DEST&&!CON)pregunta();});},450);});
prefLinea();

/* ---------- avisos: voz, pitido y vibración ---------- */
const voz=()=>ls.get('bnaGpsVoz',1)!==0;
function pita(n){try{N.ac=N.ac||new (window.AudioContext||window.webkitAudioContext)();const t=N.ac.currentTime;for(let k=0;k<(n||1);k++){const o=N.ac.createOscillator(),g=N.ac.createGain();o.frequency.value=880;o.connect(g);g.connect(N.ac.destination);
    g.gain.setValueAtTime(.0001,t+k*.25);g.gain.exponentialRampToValueAtTime(.4,t+k*.25+.02);g.gain.exponentialRampToValueAtTime(.0001,t+k*.25+.18);o.start(t+k*.25);o.stop(t+k*.25+.2);}}catch(e){}
  try{navigator.vibrate&&navigator.vibrate(n>1?[120,80,120]:150);}catch(e){}}
function di(t,n){if(!voz())return pita(n);
  try{if(window.AndroidVoz&&AndroidVoz.habla){AndroidVoz.habla(t);return;}}catch(e){}
  try{if(window.speechSynthesis&&speechSynthesis.getVoices().some(v=>/^es/i.test(v.lang))){speechSynthesis.cancel();const u=new SpeechSynthesisUtterance(t);u.lang='es-ES';speechSynthesis.speak(u);return;}}catch(e){}
  pita(n);}
function msg(t,ms){const m=$('gnMsg');m.textContent=t||'';m.style.display=t?'block':'none';clearTimeout(msg.t);if(t&&ms)msg.t=setTimeout(()=>m.style.display='none',ms);}

/* ---------- navegación ---------- */
$('gpsGo').onclick=empieza;
async function empieza(){if(!R)return;Object.assign(N,{on:true,along:0,fuera:0,recalc:0,dicho:{},radar:{},sigue:true,lastBase:0,lastBaseP:null,vel:0});
  nav.classList.add('on');$('gnVoz').textContent=voz()?'🔊':'🔇';$('gnCen').style.display='none';
  try{history.pushState({gps:1},'');}catch(e){}
  const h=new Date().getHours();nav.classList.toggle('noche',h>=20||h<7);N.rot=0;N.cen=null;N.prox=null;gira(rumboRuta());
  // el mapa: el propio en 3D si la Raspberry lo tiene; si no, el del IGN
  ML.on=await hayMapa();$('gnMapa').classList.toggle('ml',ML.on);
  if(ML.on){try{mapaML();ML.R=null;}catch(e){console.log(e);ML.on=false;$('gnMapa').classList.remove('ml');}}
  if(!ML.on)canvasNav();
  fondo();setTimeout(()=>sigue(true),60);
  try{if(window.AndroidVoz&&AndroidVoz.pantalla)AndroidVoz.pantalla(true);}catch(e){}
  try{if(navigator.wakeLock)N.wl=await navigator.wakeLock.request('screen');}catch(e){}
  N.w=navigator.geolocation.watchPosition(mueve,e=>msg(e.code===1?'Hace falta permiso de ubicación':'Buscando la señal del GPS…'),{enableHighAccuracy:true,maximumAge:1000,timeout:20000});
  di('Vamos a '+DEST.n);actualiza();}
function para(){if(!N.on)return;N.on=false;cancelAnimationFrame(ML.raf);nav.classList.remove('on');try{navigator.geolocation.clearWatch(N.w);}catch(e){}
  try{N.wl&&N.wl.release();}catch(e){}N.wl=null;try{if(window.AndroidVoz&&AndroidVoz.pantalla)AndroidVoz.pantalla(false);}catch(e){}
  try{window.speechSynthesis&&speechSynthesis.cancel();}catch(e){}msg('');$('gnCruce').style.display='none';}
$('gnFin').onclick=()=>{para();try{if(history.state&&history.state.gps)history.back();}catch(e){}};
window.addEventListener('popstate',()=>{if(N.on)para();});   // botón «atrás» del móvil
$('gnVoz').onclick=()=>{ls.set('bnaGpsVoz',voz()?0:1);$('gnVoz').textContent=voz()?'🔊':'🔇';};
$('gnCen').onclick=()=>{N.sigue=true;$('gnCen').style.display='none';sigue(true);};
document.addEventListener('visibilitychange',async()=>{if(N.on&&!document.hidden&&navigator.wakeLock&&!N.wl){try{N.wl=await navigator.wakeLock.request('screen');}catch(e){}}});
const _st=showTab;showTab=function(t){if(N.on&&t!=='gps')para();const r=_st.apply(this,arguments);if(t==='gps'){recientes();cargaPueblos(()=>{});hayMapa();}return r;};

/* Vista de conducción: el lienzo es un cuadrado mucho mayor que la pantalla, centrado en ti (al 72 % de alto),
   girado para que la dirección de la marcha quede hacia arriba e inclinado hacia el horizonte (CSS 3D).
   Plano: el lienzo ocupa justo el hueco, con el norte arriba. Los mapas sacan el alto de data-h. */
function altoMapa(){const c=$('gpsNM'),box=$('gnMapa'),W=box.clientWidth,H=box.clientHeight;if(H<50)return;const tres=v3d();
  if(ML.on){box.classList.toggle('v3d',tres);$('gnVista').textContent=tres?'📐 2D':'🚗 3D';try{ML.map&&ML.map.resize();}catch(e){}return;}
  box.classList.toggle('v3d',tres);$('gnVista').textContent=tres?'📐 2D':'🚗 3D';
  const S=tres?Math.round(Math.max(W,H)*2.3):H,w=tres?S+'px':'100%';
  if(+c.dataset.h!==S||c.style.width!==w){c.dataset.h=S;c.setAttribute('height',S);c.style.width=w;
    const pl=$('gnPl');pl.style.width=tres?S+'px':'100%';pl.style.height=tres?S+'px':'100%';
    pl.style.left=tres?Math.round((W-S)/2)+'px':'0';pl.style.top=tres?Math.round(H*.72-S/2)+'px':'0';if(N.mapN){N.mapN.draw();N.lastBaseP=null;}}
  // la placa se inclina (y se le recorta la parte cercana, que no se ve y «pasaría por detrás de la cámara»); el mapa gira dentro
  $('gnPl').style.transform=tres?'rotateX(60deg)':'none';c.style.transform=tres?`rotateZ(${-N.rot}deg)`:'none';}
$('gnSat').onclick=cambiaFondo;$('gpsSat').onclick=cambiaFondo;
$('gnVista').onclick=()=>{ls.set('bnaGps3d',v3d()?0:1);N.sigue=true;$('gnCen').style.display='none';altoMapa();sigue(true);};
// rumbo: el de la ruta donde estás (estable); si vas fuera de ruta, el del GPS. Se gira por el camino corto.
function rumboRuta(){const P=R.P,C=R.C;let i=0;while(i<C.length-2&&C[i+1]<N.along+15)i++;const a=P[i],b=P[Math.min(i+1,P.length-1)];
  return Math.atan2((b[1]-a[1])*KLO(a[0]),(b[0]-a[0])*KLA)*180/Math.PI;}
function gira(b){if(b==null||isNaN(b))return;const d=((b-N.rot)%360+540)%360-180;if(Math.abs(d)>2)N.rot+=d;}
window.addEventListener('resize',()=>{if(N.on){altoMapa();sigue(true);}});
// de una posición a la siguiente en 0,9 s, sin saltos (si el salto es muy grande, va directo)
function anima(M,c){cancelAnimationFrame(N.raf);const a=N.cen,t0=performance.now();
  const paso=t=>{const k=Math.min(1,(t-t0)/900);N.cen=[a[0]+(c[0]-a[0])*k,a[1]+(c[1]-a[1])*k];M.la=N.cen[0];M.lo=N.cen[1];M.draw();if(k<1)N.raf=requestAnimationFrame(paso);};
  N.raf=requestAnimationFrame(paso);}
function sigue(forzar){const M=N.mapN;altoMapa();
  if(ML.on){if(!ML.map||(!N.sigue&&!forzar))return;camML((POS&&N.fuera===0&&R)?puntoEn(N.along):(POS||R.P[0]),forzar);return;}
  if(!M||(!N.sigue&&!forzar))return;
  // en la ruta, el coche va pegado a la carretera; fuera de ella, donde diga el GPS
  const c=(POS&&N.fuera===0&&R)?puntoEn(N.along):(POS||R.P[0]);
  // más lejos cuanto más rápido (parado se ven unos 900 m; a 120 km/h, unos 3,5 km)
  const tres=v3d(),cv=$('gpsNM'),mpp=.55+Math.min(N.vel,130)/120*1.1,   // metros por punto de pantalla: más cerca despacio
    ancho=tres?mpp*cv.clientWidth/KLO(c[0]):Math.min(.045,Math.max(.012,.012+N.vel/120*.033));M.z=Math.max(1,Math.min(200,(NB.e-NB.w)/ancho));
  if(forzar||!N.cen||dist(N.cen,c)>400){cancelAnimationFrame(N.raf);N.cen=c.slice();M.la=c[0];M.lo=c[1];M.draw();}else anima(M,c);
  if(forzar||!N.lastBaseP||dist(c,N.lastBaseP)>Math.max(200,ancho*KLO(c[0])*.3)||Date.now()-N.lastBase>25e3){N.lastBase=Date.now();N.lastBaseP=c.slice();M.base();}}

async function mueve(p){if(!N.on||!R)return;
  POS=[p.coords.latitude,p.coords.longitude];const acc=p.coords.accuracy||30;
  if(p.coords.speed!=null&&p.coords.speed>=0)N.vel=p.coords.speed*3.6;
  $('gnVel').innerHTML=Math.round(N.vel)+'<small>km/h</small>';
  // dónde estoy en la ruta (buscando desde un poco antes de donde iba, para no saltar en idas y vueltas)
  let i0=0;while(i0<R.C.length-2&&R.C[i0+1]<N.along-300)i0++;
  const [d,at]=enRuta(POS,R,i0);
  if(d>Math.max(50,acc*1.5))N.fuera++;else{N.fuera=0;if(!$('gnMsg').dataset.fijo)msg('');N.along=Math.max(N.along,at);}
  gira(N.fuera===0?rumboRuta():(p.coords.heading!=null&&N.vel>5?p.coords.heading:null));
  // fuera de la ruta: recalcular (como mucho cada 15 s)
  if(N.fuera>=3&&Date.now()-N.recalc>15e3){N.recalc=Date.now();msg('🔄 Recalculando la ruta…');pita(2);
    try{R=await pideRuta(POS,DEST.pt,true);await avisos(R);Object.assign(N,{along:0,fuera:0,dicho:{},radar:{}});di('Ruta recalculada');msg('');}
    catch(e){msg('Sin conexión para recalcular. Vuelve a la ruta azul.',6000);}}
  // ¿he llegado?
  if(dist(POS,R.P[R.P.length-1])<35||R.km-N.along<25){$('gnFl').innerHTML=flecha(10);$('gnD').textContent='Has llegado';$('gnCalle').style.display='none';$('gnT').textContent=DEST.n;
    $('gnEta').textContent='¡Ya estás!';$('gnRest').textContent='';$('gnRad').style.display=$('gnSig').style.display='none';
    if(!N.dicho.fin){N.dicho.fin=1;di('Has llegado a tu destino',2);}sigue();return;}
  actualiza();sigue();}

function actualiza(){if(!R)return;
  // la próxima maniobra: el primer paso que empieza por delante de donde estoy
  const S=R.S;let k=S.findIndex(s=>s.at>N.along+5&&s.tipo!==11);if(k<0)k=S.length-1;const s=S[k],falta=Math.max(0,s.at-N.along);
  N.prox=s.tipo===10?null:s.i;
  const fl=s.tipo+'|'+(s.sal||'');if($('gnFl').dataset.f!==fl){$('gnFl').dataset.f=fl;$('gnFl').innerHTML=flecha(s.tipo,s.sal);}$('gnD').textContent=fKm(falta);
  // la calle por la que vas ahora (la del último paso que ya has pasado)
  let ya=null;for(const z of S){if(z.at<=N.along+5)ya=z;else break;}const cal=ya&&ya.nom;$('gnCalle').style.display=cal?'block':'none';if(cal)$('gnCalle').textContent=cal;$('gnT').textContent=s.tipo===10?'Sigue hasta tu destino':texto(s);
  const s2=S[k+1],junto=s2&&s2.at-s.at<250&&s.tipo!==10;$('gnSig').style.display=junto?'inline-block':'none';if(junto)$('gnSig').innerHTML='Luego '+flecha(s2.tipo,s2.sal)+X(texto(s2));
  // 🛣️ vista de cruce: al acercarte a una maniobra con cartel o carriles (más pronto cuanto más rápido vas)
  const ln=s.tipo!==10?carrilesDe(s):null,vc=$('gnCruce'),limV=N.vel>70?800:N.vel>40?400:200;
  if((s.cartel||ln)&&s.tipo!==10&&falta<=limV){const kv=k+'|'+Math.round(falta/10)+'|'+(ln?1:0)+'|'+nav.classList.contains('noche');
    if(vc.dataset.k!==kv){vc.dataset.k=kv;vc.innerHTML=vistaCruce(s,ln,falta,nav.classList.contains('noche'));}vc.style.display='block';}
  else{vc.style.display='none';vc.dataset.k='';}
  // avisos: lejos (según la velocidad), cerca y «ahora»
  const lejos=N.vel>70?1000:N.vel>40?500:300,cerca=N.vel>70?300:120;
  if(s.tipo!==10)[['l',lejos,`Dentro de ${fKm(falta>950?Math.round(falta/100)*100:Math.round(falta/50)*50)}, ${texto(s).replace(/^./,c=>c.toLowerCase())}`],['c',cerca,texto(s)],['y',40,'Ahora, '+texto(s).replace(/^./,c=>c.toLowerCase())]].some(([q,lim,t])=>{
    const id=k+q;if(falta<=lim&&!N.dicho[id]&&!(q==='l'&&falta<cerca)){N.dicho[id]=1;di(t,q==='y'?2:1);return true;}return false;});
  // radares por delante (solo en coche)
  const rd=MODO==='coche'&&(R.rad||[]).find(r=>r.at>N.along&&r.at-N.along<600),rb=$('gnRad');
  if(rd){rb.style.display='block';rb.textContent=`📸 Radar ${rd.t==='tramo'?'de tramo ':''}a ${fKm(rd.at-N.along)}${rd.vel?' · '+rd.vel+' km/h':''}`;
    if(!N.radar[rd.at]){N.radar[rd.at]=1;di('Atención, radar'+(rd.t==='tramo'?' de tramo':'')+' a '+fKm(Math.round((rd.at-N.along)/50)*50),2);}}
  else rb.style.display='none';
  // lo que queda: km y hora de llegada (al ritmo de la ruta)
  const quedan=Math.max(0,R.km-N.along),seg=R.seg*quedan/Math.max(1,R.km);
  $('gnEta').textContent=fHora(seg);$('gnRest').textContent='llegada · '+fMin(seg)+' · '+fKm(quedan);
  if(ML.on)rutaML();else if(N.mapN)N.mapN.draw();}

recientes();
})();
