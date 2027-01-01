/* =====================================================================
   🛩️ AYER Y HOY (antes «Navarra antes y ahora»; 8 dic. 2026, lo pidió Pedro, que también le puso el nombre)
   Las fotos aéreas antiguas de toda Navarra (IDENA, Gobierno de Navarra) al lado de las de ahora:
   dos mapas, uno encima del otro, y una raya que se arrastra con el dedo para ver «antes» a un lado y «ahora» al otro.
   · Pantalla «antes», en la carpeta «Historia» del menú (menu6.js).
   · Fotos: servicio de mapas (WMS) de IDENA, capas ortofoto_* (1927-1934 … 2025), pedidas en EPSG:3857 por trozos
     de 256 puntos, que es lo que usa MapLibre. Lo comprobó tools/wms_info.py el 8 dic. 2026 (rama prueba-ortos-idena).
   · Ojo: algunos vuelos antiguos (1982) no cubren toda Navarra: si sale gris, es que ese año no hay foto de esa zona.
   Licencia de las fotos: © Gobierno de Navarra · IDENA (CC BY 4.0).
   ===================================================================== */
(function(){
if(typeof svSec!=='function')return;
const $=id=>document.getElementById(id);
const X=s=>String(s==null?'':s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const WMS='https://idena.navarra.es/ogc/wms?SERVICE=WMS&VERSION=1.3.0&REQUEST=GetMap&STYLES=&CRS=EPSG:3857&BBOX={bbox-epsg-3857}&WIDTH=256&HEIGHT=256&FORMAT=image/jpeg&LAYERS=';
// IGN (Instituto Geográfico Nacional), fotos aéreas históricas de toda España: se usa de repuesto cuando IDENA no da la foto.
const IGN='https://www.ign.es/wms/pnoa-historico?SERVICE=WMS&VERSION=1.3.0&REQUEST=GetMap&STYLES=&CRS=EPSG:3857&BBOX={bbox-epsg-3857}&WIDTH=256&HEIGHT=256&FORMAT=image/jpeg&LAYERS=';
// [capa de IDENA, nombre corto, explicación, capa de repuesto del IGN (si la hay)]
const ANOS=[
 ['ortofoto_2500_1929','1927–1934','Los primeros vuelos sobre Navarra, en blanco y negro'],
 ['ortofoto_10000_1945','1945–1946','Vuelo americano «serie A», en blanco y negro'],
 ['ortofoto_10000_1957','1956–1957','El «vuelo americano», en blanco y negro','AMS_1956-1957'],
 ['ortofoto_5000_1966','1966–1971','Blanco y negro'],
 ['ortofoto_5000_1982_1984','1982–1984','Blanco y negro (no cubre toda Navarra)','Nacional_1981-1986'],
 ['ortofoto_5000_1992_1996','1992–1996','Blanco y negro'],
 ['ortofoto_5000_98_00','1998–2000','Las primeras en color','OLISTAT'],
 ['ortofoto_5000_2008','2008','Color','PNOA2008'],
 ['ortofoto_5000_2014','2014','Color','PNOA2014'],
 ['ortofoto_5000_2025','2025','La más reciente'],
];
/* 19 dic. 2026 (Pedro: «se ven las de ahora pero las de otros años no»): el servidor de IDENA daba error interno
   (HTTP 500 en su máquina de dentro) para casi todos los años antiguos; solo respondían 1982–1984 y 2025.
   El fallo es de IDENA, no de la app. Ahora, antes de pintar un año, se prueba una foto pequeña de IDENA:
   · si llega una imagen, se usa IDENA como siempre;
   · si no, y el IGN tiene ese vuelo, se usa el del IGN (mismo vuelo o el más parecido) y se avisa debajo del mapa;
   · si no hay repuesto, se avisa de que IDENA no la está dando ahora y que suele ser un fallo pasajero.
   La prueba se repite cada 10 minutos, así que cuando IDENA se arregle se vuelve a usar sola. */
/* 21 dic. 2026 (Pedro: «que cuando la web falle no dependamos de ellos»): el HP guarda las fotos de IDENA
   (raspberry/ortos: almacén de nginx + precarga nocturna). Orden: 1.º casa («rutas_casa»/radar/idena/…),
   2.º IDENA directo, 3.º IGN. Si casa no contesta, todo sigue como antes. */
let CASA=null;   // dirección del almacén de casa (o '' si no hay)
async function casaWms(){if(CASA!==null)return CASA;let b='';
  try{b=typeof keyGet==='function'?String((await keyGet('rutas_casa'))||'').trim().replace(/\/+$/,''):'';}catch(e){}
  CASA=b?b+'/radar'+WMS.slice(WMS.indexOf('/ogc/wms')).replace('/ogc/wms','/idena/ogc/wms'):'';return CASA;}
const VIA={};// capa -> {v:'casa'|'idena'|'ign'|'nada', t:momento}
const fila=k=>ANOS.find(a=>a[0]===k)||[k,k,'',null];
/* 21 dic. 2026 (Sonia: «sigue sin estar disponible»):
   · cada prueba espera como mucho 6 segundos (antes, si IDENA se quedaba colgado, la pantalla no pasaba de «Cargando las fotos…»);
   · también se prueba la foto del IGN antes de usarla, y no vale una foto vacía (toda de un color);
   · si el año elegido no está, al abrir se pone solo el primer año antiguo que sí se ve, y los que ahora no están lo dicen en la lista. */
async function mira(url){const c=typeof AbortController==='function'?new AbortController():null,t=setTimeout(()=>{if(c)c.abort();},6000);
  try{const r=await fetch(url,{cache:'no-store',signal:c?c.signal:undefined});
    if(!r.ok||!(r.headers.get('content-type')||'').startsWith('image'))return 0;
    const b=await r.blob();return b.size>2500?2:1;}   // 2: foto de verdad · 1: imagen vacía · 0: no responde
  catch(e){return 0;}finally{clearTimeout(t);}}
const EN_CURSO={};
function prueba(capa){const ya=VIA[capa];if(ya&&Date.now()-ya.t<600000)return Promise.resolve(ya.v);
  return EN_CURSO[capa]||(EN_CURSO[capa]=(async()=>{
    const bb='-185000,5280000,-180000,5285000';// un trozo de Pamplona y alrededores
    const cw=await casaWms();
    if(cw&&await mira(cw.replace('{bbox-epsg-3857}',bb)+capa)===2){VIA[capa]={v:'casa',t:Date.now()};delete EN_CURSO[capa];opciones();return 'casa';}
    const a=await mira(WMS.replace('{bbox-epsg-3857}',bb)+capa);let v=a===2?'idena':'nada';
    if(a!==2&&fila(capa)[3]&&await mira(IGN.replace('{bbox-epsg-3857}',bb)+fila(capa)[3])===2)v='ign';
    if(v==='nada'&&a===1)v='idena';   // IDENA responde, pero ese año no tiene foto justo en Pamplona
    VIA[capa]={v,t:Date.now()};delete EN_CURSO[capa];opciones();return v;})());}
const urlDe=capa=>{const x=VIA[capa];return x&&x.v==='ign'?IGN+fila(capa)[3]:x&&x.v==='casa'&&CASA?CASA+capa:WMS+capa;};
const ANTES0='ortofoto_10000_1957',AHORA0='ortofoto_5000_2025';
const NAV=[[-2.6,41.85],[-0.65,43.35]];
let A=null,B=null,POS=50,ANT=ANTES0,AHO=AHORA0,listo=false,CAMBIO='';   // CAMBIO: el año que se quería ver y ahora no está

const sec=svSec('antes',`<div class="card aaCab"><b style="font-size:18px">Ayer y hoy</b>
  <div class="note" style="margin-top:4px;line-height:1.5">Las fotos aéreas antiguas de Navarra junto a las de hoy. Arrastra la raya del medio para ver cómo ha cambiado tu pueblo: casas, caminos, campos y montes.</div></div>
  <div class="card aaCtl">
   <input class="town" id="aaQ" type="search" autocomplete="off" placeholder="Buscar un pueblo" style="width:100%;box-sizing:border-box">
   <div class="aaSug" id="aaSug"></div>
   <div class="aaFila"><button class="btn" id="aaYo">Mi ubicación</button></div>
   <div class="aaAnos"><label>Ayer<select id="aaA"></select></label><label>Hoy<select id="aaB"></select></label></div>
  </div>
  <div class="aaMapa" id="aaBox"><div id="aaM1" class="aaM"></div><div id="aaM2" class="aaM"></div>
   <div class="aaRaya" id="aaRaya"><span></span></div>
   <div class="aaEt aaEtA" id="aaEtA"></div><div class="aaEt aaEtB" id="aaEtB"></div>
   <div class="aaAviso" id="aaAviso" style="display:none"></div></div>
  <div class="note aaNota" id="aaNota"></div>
  <div class="note aaPie">Fotos aéreas: © Gobierno de Navarra · IDENA (CC BY 4.0); de repuesto, © Instituto Geográfico Nacional · PNOA histórico (CC BY 4.0). Las más antiguas son «pseudo‑ortofotos»: pueden estar un poco desplazadas.</div>`);
/* 1 ene. 2027 (Sonia: «de repente se sale a Inicio»): al arrastrar la raya deprisa hacia la derecha, la app lo tomaba por el
   gesto de «deslizar = atrás» (index.html) y se iba a la pantalla anterior. En esta pantalla no hay gestos de deslizar. */
sec.setAttribute('data-noswipe','');
try{Object.assign(TITLES,{antes:'Ayer y hoy'});}catch(e){}
const st=document.createElement('style');st.textContent=`
#t-antes .aaCtl .town{margin:0}
#t-antes .aaSug{display:flex;flex-direction:column;gap:6px;margin-top:6px}#t-antes .aaSug:empty{display:none}
#t-antes .aaSug .btn{text-align:left;justify-content:flex-start;width:100%}#t-antes .aaSug small{color:#7a8a78;margin-left:6px}
#t-antes .aaFila{display:flex;gap:8px;margin-top:8px}#t-antes .aaFila .btn{flex:1}
#t-antes .aaAnos{display:flex;gap:8px;margin-top:8px}
#t-antes .aaAnos label{flex:1 1 0;min-width:0;display:flex;flex-direction:column;gap:4px;font-size:12px;font-weight:800;color:#4a5a48;letter-spacing:.04em;text-transform:uppercase}
#t-antes .aaAnos select{width:100%;min-width:0;box-sizing:border-box;font-size:15px;padding:8px;border-radius:10px;border:1px solid #d5dfd0;background:#fff;text-transform:none;letter-spacing:0;font-weight:600;color:#1e2a1c}
#t-antes .aaMapa{position:relative;height:62vh;min-height:340px;margin:0 6px 8px;border-radius:18px;overflow:hidden;background:#d9ddd6;touch-action:none}
#t-antes .aaM{position:absolute;inset:0}
#t-antes #aaM2{clip-path:inset(0 0 0 50%)}
#t-antes .aaRaya{position:absolute;top:0;bottom:0;left:50%;width:44px;margin-left:-22px;z-index:5;cursor:ew-resize;touch-action:none}
#t-antes .aaRaya:before{content:'';position:absolute;top:0;bottom:0;left:21px;width:3px;background:#fff;box-shadow:0 0 6px rgba(0,0,0,.45)}
#t-antes .aaRaya span{position:absolute;top:50%;left:50%;width:40px;height:40px;margin:-20px 0 0 -20px;border-radius:50%;background:#fff;box-shadow:0 2px 8px rgba(0,0,0,.35)}
#t-antes .aaRaya span:before,#t-antes .aaRaya span:after{content:'';position:absolute;top:13px;border:7px solid transparent}
#t-antes .aaRaya span:before{left:3px;border-right-color:#2e6b34}#t-antes .aaRaya span:after{right:3px;border-left-color:#2e6b34}
#t-antes .aaEt{position:absolute;top:10px;z-index:4;padding:5px 10px;border-radius:99px;background:rgba(20,30,20,.72);color:#fff;font-size:13px;font-weight:800;pointer-events:none}
#t-antes .aaEtA{left:10px}#t-antes .aaEtB{right:10px}
#t-antes .aaAviso{position:absolute;inset:0;z-index:6;display:flex;align-items:center;justify-content:center;padding:20px;text-align:center;background:#eef2ec;color:#3a4a38}
#t-antes .aaNota{margin:0 10px 6px}#t-antes .aaPie{margin:0 10px 14px;font-size:12px}`;
document.head.appendChild(st);

function opciones(){const o=(sel)=>ANOS.map(([k,n])=>`<option value="${k}"${k===sel?' selected':''}>${X(n)}${VIA[k]&&VIA[k].v==='nada'?' · ahora no':''}</option>`).join('');
  $('aaA').innerHTML=o(ANT);$('aaB').innerHTML=o(AHO);}
opciones();
function etiquetas(){const n=k=>(ANOS.find(a=>a[0]===k)||['',k,''])[1],d=k=>(ANOS.find(a=>a[0]===k)||['','',''])[2];
  $('aaEtA').textContent=n(ANT);$('aaEtB').textContent=n(AHO);
  let t=`Izquierda: ${n(ANT)} (${d(ANT).toLowerCase()}). Derecha: ${n(AHO)}.`;
  const av=k=>{const x=VIA[k];if(!x)return '';
    if(x.v==='ign')return ` Las fotos de ${n(k)} salen ahora del IGN, porque el servidor de IDENA no las está dando.`;
    if(x.v==='nada')return ` IDENA no está dando ahora las fotos de ${n(k)} (sale gris). Suele ser un fallo pasajero de su servidor: prueba más tarde.`;return '';};
  t+=av(ANT)+(AHO!==ANT?av(AHO):'');
  if(CAMBIO&&CAMBIO!==ANT)t+=` Las de ${n(CAMBIO)} no están disponibles ahora en el servidor de IDENA: por eso sale otro año. Puedes elegir otro arriba.`;
  $('aaNota').textContent=t;}

function carga(src,css){return new Promise((ok,ko)=>{const e=document.createElement(css?'link':'script');if(css){e.rel='stylesheet';e.href=src;}else e.src=src;e.onload=ok;e.onerror=ko;document.head.appendChild(e);});}
const webgl=()=>{try{const c=document.createElement('canvas'),g=c.getContext('webgl2')||c.getContext('webgl');if(!g)return false;const l=g.getExtension('WEBGL_lose_context');if(l)l.loseContext();return true;}catch(e){return false;}};
const estilo=capa=>({version:8,sources:{f:{type:'raster',tiles:[urlDe(capa)],tileSize:256,minzoom:8,maxzoom:19,attribution:'© Gobierno de Navarra · IDENA'}},
  layers:[{id:'fondo',type:'background',paint:{'background-color':'#d9ddd6'}},{id:'f',type:'raster',source:'f'}]});
async function cambia(m,capa){if(!m)return;await prueba(capa);const s=m.getSource('f');if(s&&s.setTiles)s.setTiles([urlDe(capa)]);else m.setStyle(estilo(capa));etiquetas();}

async function arranca(){if(listo){A&&A.resize();B&&B.resize();return;}
  const av=$('aaAviso');
  if(!webgl()){av.style.display='';av.textContent='Este móvil no puede enseñar este mapa (le falta el 3D del navegador).';return;}
  av.style.display='';av.textContent='Cargando las fotos…';
  try{if(!window.maplibregl){await carga('maplibre-gl.css?v=5.24.1',1);await carga('maplibre-gl.js?v=5.24.1');}}catch(e){}
  if(!window.maplibregl){av.textContent='No se ha podido cargar el mapa. Prueba otra vez con cobertura.';return;}
  listo=true;await Promise.all([prueba(ANT),prueba(AHO)]);
  if(VIA[ANT].v==='nada'){av.textContent='Buscando un año que se pueda ver…';
    const otros=ANOS.map(a=>a[0]).filter(k=>k!==ANT&&k!==AHO);await Promise.all(otros.map(prueba));
    const si=otros.find(k=>VIA[k].v!=='nada');
    if(si){CAMBIO=ANT;ANT=si;opciones();}}
  if(VIA[ANT].v==='nada'&&VIA[AHO].v==='nada'){listo=false;av.innerHTML='<div>El servidor de fotos aéreas del Gobierno de Navarra (IDENA) no responde ahora mismo.<br><button class="btn" id="aaOtra" style="margin-top:12px">Probar otra vez</button></div>';
    $('aaOtra').onclick=()=>{for(const k in VIA)delete VIA[k];arranca();};return;}
  av.style.display='none';
  const yo=(typeof MYPOS!=='undefined'&&MYPOS&&MYPOS.la)?MYPOS:null,c0=yo?[yo.lo,yo.la]:[-1.6432,42.8125],z0=yo?16:15;
  const op=(id,capa)=>({container:id,style:estilo(capa),center:c0,zoom:z0,minZoom:9,maxZoom:18.5,maxBounds:[[-3.2,41.5],[0,43.7]],
    attributionControl:false,dragRotate:false,pitchWithRotate:false,touchPitch:false,fadeDuration:0});
  A=new maplibregl.Map(op('aaM1',ANT));B=new maplibregl.Map(op('aaM2',AHO));
  [A,B].forEach(m=>{try{m.touchZoomRotate.disableRotation();}catch(e){}});
  // los dos mapas se mueven juntos
  let mueve=false;const sync=(de,a)=>()=>{if(mueve)return;mueve=true;a.jumpTo({center:de.getCenter(),zoom:de.getZoom()});mueve=false;};
  A.on('move',sync(A,B));B.on('move',sync(B,A));
  raya();etiquetas();
  // si ya se sabe dónde está el móvil, a su sitio
  if(!yo&&typeof myPos==='function')myPos().then(p=>{if(p&&p.la)A.jumpTo({center:[p.lo,p.la],zoom:16});}).catch(()=>{});}

function pon(p){POS=Math.max(0,Math.min(100,p));$('aaRaya').style.left=POS+'%';$('aaM2').style.clipPath=`inset(0 0 0 ${POS}%)`;}
function raya(){const r=$('aaRaya'),box=$('aaBox');let on=false;
  const mv=e=>{if(!on)return;const b=box.getBoundingClientRect();pon((e.clientX-b.left)/b.width*100);e.preventDefault();};
  r.addEventListener('pointerdown',e=>{on=true;r.setPointerCapture(e.pointerId);e.preventDefault();e.stopPropagation();});
  r.addEventListener('pointermove',mv);
  const fin=()=>{on=false;};r.addEventListener('pointerup',fin);r.addEventListener('pointercancel',fin);
  pon(POS);}

$('aaA').onchange=e=>{ANT=e.target.value;cambia(A,ANT);etiquetas();};
$('aaB').onchange=e=>{AHO=e.target.value;cambia(B,AHO);etiquetas();};
$('aaYo').onclick=()=>{const b=$('aaYo');b.disabled=true;b.textContent='Buscando…';
  const vale=p=>{b.disabled=false;b.textContent='Mi ubicación';if(p&&A)A.flyTo({center:[p.lo,p.la],zoom:16.5,duration:900});};
  if(typeof myPos==='function')myPos().then(vale).catch(()=>{vale(null);if(typeof toast==='function')toast('No se ha podido saber dónde estás');});
  else navigator.geolocation.getCurrentPosition(p=>vale({la:p.coords.latitude,lo:p.coords.longitude}),()=>vale(null),{enableHighAccuracy:true,timeout:10000});};

// buscador de pueblos (pueblos.js: nomenclátor de IDENA)
function pueblos(){const P=window.PUEBLOS;if(!P||!P.pueblos)return [];return P.pueblos;}
/* 8 dic. 2026 (Pedro: «no funciona el buscador»): en el móvil, la lista desplegable del navegador (datalist) no avisa
   al elegir un pueblo. Ahora salen botones propios debajo del buscador (los 6 primeros que coinciden) y al tocar uno, va allí. */
function rellena(){busca();}
const sinT=s=>String(s||'').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g,'');
const MUN=i=>{try{const m=window.PUEBLOS.municipios[i];return m&&m.n?m.n:'';}catch(e){return '';}};
function ve(p){if(!p)return;$('aaSug').innerHTML='';$('aaQ').value=p.n;$('aaQ').blur();
  if(A)A.flyTo({center:[p.pt[1],p.pt[0]],zoom:16,duration:900});else setTimeout(()=>ve(p),400);}
function busca(){const q=sinT($('aaQ').value).trim(),box=$('aaSug');if(q.length<2){box.innerHTML='';return [];}
  const L=pueblos(),a=L.filter(x=>sinT(x.n).startsWith(q)),b=L.filter(x=>!sinT(x.n).startsWith(q)&&sinT(x.n).includes(q)),R=a.concat(b).slice(0,6);
  box.innerHTML=R.length?R.map((p,i)=>{const m=MUN(p.m);return `<button class="btn" data-i="${i}">${X(p.n)}${m&&sinT(m)!==sinT(p.n)?`<small>${X(m)}</small>`:''}</button>`;}).join('')
    :'<div class="note">No encuentro ningún pueblo con ese nombre.</div>';
  box.querySelectorAll('button').forEach(b=>b.onclick=()=>ve(R[+b.dataset.i]));return R;}
$('aaQ').addEventListener('input',busca);
// por si algún teclado del móvil no avisa con «input» (8 dic. 2026): también al soltar cada tecla y al cambiar
$('aaQ').addEventListener('keyup',e=>{if(e.key!=='Enter')busca();});$('aaQ').addEventListener('change',busca);
$('aaQ').addEventListener('keydown',e=>{if(e.key==='Enter'){e.preventDefault();const R=busca();if(R.length)ve(R[0]);}});

function abre(){if(typeof svLoad==='function')svLoad('pueblos.js','PUEBLOS',rellena);else rellena();setTimeout(arranca,60);}
if(window.svHook)svHook('antes',abre);
})();
