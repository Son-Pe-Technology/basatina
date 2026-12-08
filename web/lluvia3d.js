/* =====================================================================
   🌧️ LLUVIA EN 3D (6 dic. 2026, lo pidió Pedro: «poner la lluvia dentro del mapa 3D… estando en la Plaza del Castillo
   ver cómo se acerca la lluvia», «con una vista más baja y plana», como una foto aérea con la borrasca encima) — se carga el último
   - Mismo mapa que el Viento en 3D (viento3d.js): foto aérea PNOA del IGN encima del relieve real (Terrain Tiles de AWS).
     La cámara empieza BAJA y casi horizontal sobre tu pueblo (como un dron), mirando hacia el horizonte.
   - Datos: rejilla de la zona que se ve, pedida a Open‑Meteo con AROME HD (1,5 km) → AROME → best match: lluvia (mm/h),
     nubes (%), temperatura y viento, ahora y las próximas 12 horas. Caché 10 min por zona.
   - Encima del mapa, un lienzo a pantalla completa (NO pegado al suelo como el del viento, porque la lluvia es vertical):
     en cada punto de la rejilla se calcula dónde cae en la pantalla (map.project, con el relieve) y cuántos píxeles mide
     un metro allí; con eso se dibujan las NUBES a ~1.300 m (manchas grises, azules donde llueve fuerte, como el radar)
     y las GOTAS cayendo desde la nube hasta el suelo. Con menos de 1 °C, copos en vez de gotas.
   - Si llueve en tu pueblo en la hora elegida, cae lluvia también «delante de la cámara».
   - Barra de tiempo en cuartos de hora (se mezcla una hora con la siguiente para que la lluvia se mueva suave) y ▶️.
   - Entrada: botón en El tiempo, debajo del del viento en 3D.
   Ojo: es la PREVISIÓN del modelo, no el radar, y las nubes son un dibujo orientativo (el modelo no da su forma).
   - El lienzo NO va en la página: lo pinta una capa «custom» del mapa (capaLienzo). Cualquier lienzo encima del mapa,
     aunque fuese transparente, dejaba el mapa en negro en el S25 Ultra de Pedro.
   - Botón «Nubes y lluvia» para ver solo el mapa.
   Todo va con nombres «ll3…» para no chocar con viento3d.js (vt3…) ni ampliacion.js (v3…).
   ===================================================================== */
(function(){
const $=id=>document.getElementById(id);
const PNOA='https://www.ign.es/wmts/pnoa-ma?service=WMTS&request=GetTile&version=1.0.0&format=image/jpeg&layer=OI.OrthoimageCoverage&style=default&tilematrixset=GoogleMapsCompatible&tilematrix={z}&tilerow={y}&tilecol={x}';
const DEM='https://s3.amazonaws.com/elevation-tiles-prod/terrarium/{z}/{x}/{y}.png';
const OMU=(typeof OM!=='undefined'&&OM)||'https://api.open-meteo.com/v1/forecast';
const HORAS=13,PASOS=(HORAS-1)*4,EXAG=1.4,BASE=1300;   // base de las nubes, en metros sobre el suelo

const css=document.createElement('style');css.textContent=`
#ll3Box{position:fixed;inset:0;z-index:99991;background:#0b1118;display:flex;flex-direction:column}
#ll3Box .l3Cab{display:flex;align-items:center;gap:8px;padding:10px 12px;padding-top:max(10px,env(safe-area-inset-top));background:#fff;box-shadow:0 2px 8px rgba(0,0,0,.2);z-index:3}
#ll3Box .l3Cab b{flex:1;font-size:16px;color:#1d1d1d}
#ll3Zona{flex:1;position:relative;overflow:hidden}
#ll3Map{position:absolute;inset:0;background:#b9c4cc}
#ll3Pie{position:absolute;left:8px;right:8px;bottom:max(10px,env(safe-area-inset-bottom));z-index:5;background:rgba(255,255,255,.95);border-radius:16px;padding:10px 12px;box-shadow:0 4px 16px rgba(0,0,0,.3);font-size:13px;color:#1d1d1d}
#ll3Pie .l3Av{font-weight:800;font-size:14px;margin-bottom:6px}
#ll3Pie .l3F{display:flex;align-items:center;gap:8px}
#ll3Pie input[type=range]{flex:1;accent-color:#3d7031;height:28px}
#ll3Pie .l3H{min-width:96px;font-weight:800;text-align:right}
#ll3Pie .l3Play{width:44px;height:44px;flex:none;border:0;border-radius:22px;background:#3d7031;color:#fff;font-size:18px}
#ll3Pie .l3Ley{display:flex;margin-top:6px;border-radius:6px;overflow:hidden;font:700 10.5px/1 system-ui;text-align:center}
#ll3Pie .l3Ley span{flex:1;padding:4px 0}
#ll3Pie .l3Bt{display:flex;gap:6px;flex-wrap:wrap;margin-top:8px}
#ll3Pie .l3Bt .btn{padding:6px 10px;font-size:13px}
#ll3Est{position:absolute;left:50%;top:12px;transform:translateX(-50%);z-index:6;background:rgba(11,17,24,.8);color:#fff;border-radius:14px;padding:6px 12px;font-size:13px;display:none;white-space:nowrap}
.l3Pue{font:700 12px/1 system-ui;color:#fff;text-shadow:0 1px 3px #000,0 0 6px #000;pointer-events:none;white-space:nowrap}
#ll3Box .l3Yo{display:flex;flex-direction:column;align-items:center;pointer-events:none;font:800 12px/1 system-ui;color:#fff;text-shadow:0 1px 3px #000}
#ll3Box .l3Yo i{width:16px;height:16px;border-radius:8px;background:#1e88e5;border:3px solid #fff;box-shadow:0 0 0 6px rgba(30,136,229,.3),0 1px 4px rgba(0,0,0,.5);margin-bottom:4px;order:2}
#ll3Box .l3Yo span{order:1;margin-bottom:4px;background:rgba(30,136,229,.9);padding:3px 7px;border-radius:9px;text-shadow:none}
.l3Pue:before{content:'';display:inline-block;width:6px;height:6px;border-radius:3px;background:#fff;margin-right:4px;vertical-align:1px;box-shadow:0 0 3px #000}`;
document.head.appendChild(css);

function carga(src,cssF){return new Promise((ok,ko)=>{const e=document.createElement(cssF?'link':'script');if(cssF){e.rel='stylesheet';e.href=src;}else e.src=src;e.onload=ok;e.onerror=ko;document.head.appendChild(e);});}
// comprueba si hay 3D y SUELTA el contexto de prueba (los móviles solo dejan tener unos pocos a la vez)
const webgl=()=>{try{const c=document.createElement('canvas'),g=c.getContext('webgl2')||c.getContext('webgl');if(!g)return false;const l=g.getExtension('WEBGL_lose_context');if(l)l.loseContext();return true;}catch(e){return false;}};
const mezcla=(a,b,f)=>a+(b-a)*f;

/* ---------- freno con Open‑Meteo (6 dic. 2026) ----------
   Open‑Meteo es gratis pero cuenta CADA punto de la rejilla como una consulta (600/min, 5.000/hora, 10.000/día por conexión).
   Con las pruebas de la lluvia y el viento en 3D se gastó el cupo y se quedó sin datos TODA la app (El tiempo incluido).
   Ahora: si Open‑Meteo dice «basta» (429) o falla, las pantallas 3D paran 20 min (compartido entre las dos, en localStorage),
   y si una petición falla NO se prueba otro modelo (antes se repetía hasta 3 veces). */
const FRENO='bn3dFreno';
const frenado=()=>{try{return Date.now()<+(localStorage.getItem(FRENO)||0);}catch(e){return false;}};
const frena=m=>{try{localStorage.setItem(FRENO,String(Date.now()+(m||20)*60e3));}catch(e){}};
async function pedir(u){if(frenado())return null;
  try{let code=0,j=null;
    if(typeof APP!=='undefined'&&APP&&typeof netGet==='function'){const r=await netGet(u);code=r&&r.code;if(code===200)j=JSON.parse(r.body);}
    else{const r=await fetch(u);code=r.status;if(r.ok)j=await r.json();}
    if(code===429)frena(20);else if(!j)frena(3);
    return j;}catch(e){frena(3);return null;}}
/* ---------- la rejilla: lluvia, nubes, temperatura y viento ---------- */
const CACHE={};
async function rejilla(b,cols,filas){const key=[b.w,b.e,b.s,b.n].map(x=>x.toFixed(2)).join(',')+'|'+cols+'x'+filas;
  const c=CACHE[key];if(c&&Date.now()-c.t<10*60e3)return c.g;
  // 7 dic. 2026: primero, lo que deja el servidor de casa cada 3 horas (tiempo-casa.js): no gasta el cupo de Open‑Meteo
  try{if(window.tiempoCasa){const s=await window.tiempoCasa(b,cols,filas,HORAS);if(s){const g={b,cols,filas,H:s.H,times:s.times,modelo:s.modelo,dlo:(b.e-b.w)/(cols-1),dla:(b.n-b.s)/(filas-1)};CACHE[key]={g,t:Date.now()};return g;}}}catch(e){}
  const la=[],lo=[];for(let j=0;j<filas;j++)for(let i=0;i<cols;i++){la.push((b.s+(b.n-b.s)*j/(filas-1)).toFixed(4));lo.push((b.w+(b.e-b.w)*i/(cols-1)).toFixed(4));}
  const base=`${OMU}?latitude=${la.join(',')}&longitude=${lo.join(',')}&hourly=precipitation,cloud_cover,temperature_2m,wind_speed_10m,wind_direction_10m,weather_code&forecast_hours=${HORAS}&timezone=Europe%2FMadrid`;
  const pide=async m=>{const r=await pedir(base+(m?'&models='+m:''));if(!r)return 'ERR';return Array.isArray(r)?r:(r&&r.hourly?[r]:null);};
  const vacio=x=>!x||x.filter(p=>p&&p.hourly&&p.hourly.precipitation&&p.hourly.precipitation[0]!=null&&p.hourly.cloud_cover&&p.hourly.cloud_cover[0]!=null).length<x.length*.8;
  // AROME HD no trae las nubes: se va directo a AROME 2,5 km (antes se pedía HD y luego este: el doble de consultas)
  let A=await pide('meteofrance_arome_france'),modelo='AROME 2,5 km';if(A==='ERR')return null;
  if(vacio(A)){A=await pide(null);modelo='Open‑Meteo';if(A==='ERR')return null;}
  if(!A||!A[0]||!A[0].hourly)return null;
  const n=cols*filas,times=A[0].hourly.time||[];
  const H=times.map((t,h)=>{const P=new Float32Array(n),C=new Float32Array(n),T=new Float32Array(n).fill(10),U=new Float32Array(n),V=new Float32Array(n),N=new Float32Array(n);
    A.forEach((p,k)=>{const q=p&&p.hourly;if(!q)return;P[k]=q.precipitation[h]||0;C[k]=q.cloud_cover[h]||0;
      if(q.temperature_2m&&q.temperature_2m[h]!=null)T[k]=q.temperature_2m[h];
      if(q.weather_code&&(q.weather_code[h]===45||q.weather_code[h]===48))N[k]=1;   // 7 dic. 2026: niebla
      const s=q.wind_speed_10m&&q.wind_speed_10m[h],d=q.wind_direction_10m&&q.wind_direction_10m[h];
      if(s!=null&&d!=null){const ms=s/3.6,r=d*Math.PI/180;U[k]=-ms*Math.sin(r);V[k]=-ms*Math.cos(r);}});
    return {P,C,T,U,V,N};});
  const g={b,cols,filas,H,times,modelo,dlo:(b.e-b.w)/(cols-1),dla:(b.n-b.s)/(filas-1)};CACHE[key]={g,t:Date.now()};return g;}
// valor de un punto de la rejilla en una hora con decimales (mezcla la hora de antes y la de después)
function val(g,campo,k,hf){const h0=Math.min(g.H.length-1,Math.floor(hf)),h1=Math.min(g.H.length-1,h0+1),f=hf-h0;
  return mezcla(g.H[h0][campo][k],g.H[h1][campo][k],f);}
// el punto de la rejilla más cercano a un sitio
function cerca(g,lo,la){const i=Math.round((lo-g.b.w)/g.dlo),j=Math.round((la-g.b.s)/g.dla);
  if(i<0||j<0||i>=g.cols||j>=g.filas)return -1;return j*g.cols+i;}

/* ---------- las nubes: 4 manchas prehechas (una por color) que luego se estiran ---------- */
const NUBES=[[226,230,234],[150,158,168],[92,100,112],[52,118,222],[70,160,255]];
const SPR=NUBES.map(c=>{const s=document.createElement('canvas');s.width=s.height=128;const x=s.getContext('2d');
  const gr=x.createRadialGradient(64,64,0,64,64,64);gr.addColorStop(0,`rgba(${c},.95)`);gr.addColorStop(.45,`rgba(${c},.6)`);gr.addColorStop(1,`rgba(${c},0)`);
  x.fillStyle=gr;x.fillRect(0,0,128,128);return s;});
const tono=p=>p<0.3?0:p<1?1:p<3?2:p<7?3:4;   // mm/h → mancha

/* ---------- la pantalla ---------- */
let V=null;
async function abrir(centro,nombre,gps){if(V)return;
  if(!webgl()){toast('Este móvil no puede mostrar mapas en 3D');return;}
  const box=document.createElement('div');box.id='ll3Box';
  box.innerHTML=`<div class="l3Cab"><b>El tiempo en 3D</b><button class="btn pri" type="button">✕ Cerrar</button></div>
   <div id="ll3Zona"><div id="ll3Map"></div><div id="ll3Est"></div>
    <div id="ll3Pie"><div class="l3Av" id="ll3Av">Mirando el cielo…</div>
     <div class="l3F"><button class="l3Play" type="button" id="ll3Play" aria-label="Reproducir">▶</button><input type="range" id="ll3R" min="0" max="${PASOS}" value="0" step="1" aria-label="Hora"><span class="l3H" id="ll3H">Ahora</span></div>
     <div class="l3Ley"><span style="background:#e2e6ea">Nubes</span><span style="background:#969ea8">Débil</span><span style="background:#5c6470;color:#fff">Moderada</span><span style="background:#3476de;color:#fff">Fuerte</span><span style="background:#46a0ff">Muy fuerte</span><span style="background:#f4f6f8;color:#556">Niebla</span></div>
     <div class="note" style="margin-top:4px"><span>Previsión, no radar: las nubes y la niebla son un dibujo orientativo.</span> <span id="ll3Mod"></span> <span>⚠️ ANTE EL RIESGO, HAZ CASO SIEMPRE A LOS AVISOS OFICIALES</span></div>
     <div class="l3Bt"><button class="btn on" type="button" id="ll3Baja">Vista baja</button><button class="btn" type="button" id="ll3Alta">Desde arriba</button><button class="btn" type="button" id="ll3Nav">Toda Navarra</button><button class="btn on" type="button" id="ll3Ver">Nubes y lluvia</button><span id="ll3Foto"></span></div></div></div>`;
  document.body.appendChild(box);document.documentElement.style.overflow='hidden';
  const est=t=>{const e=$('ll3Est');e.textContent=t||'';e.style.display=t?'block':'none';};
  V={box,map:null,g:null,t:0,play:false,raf:0,R:[],pide:0,last:0,acc:0,cielo:-1};
  V.cerrar=()=>{if(!V)return;cancelAnimationFrame(V.raf);try{V.map&&V.map.remove();}catch(e){}box.remove();document.documentElement.style.overflow='';V=null;};
  box.querySelector('.l3Cab .btn').onclick=V.cerrar;
  est('Cargando el mapa…');
  try{if(!window.maplibregl){await carga('maplibre-gl.css?v=5.24.1',1);await carga('maplibre-gl.js?v=5.24.1');}}catch(e){}
  if(!V)return;if(!window.maplibregl){est('No se pudo cargar el mapa');return;}
  const tw=(typeof TOWNS!=='undefined'&&TOWNS[TOWN])?TOWNS[TOWN]:null;
  // 7 dic. 2026 (Pedro): que se vea donde está cada móvil. Se pide la ubicación (5 s como mucho); si no hay permiso,
  // no hay señal o el móvil está fuera de Navarra y alrededores, se usa el pueblo elegido en El tiempo, como antes.
  let aqui=null;
  if(gps&&navigator.geolocation){est('Buscando dónde estás…');
    aqui=await new Promise(ok=>{const t=setTimeout(()=>ok(null),5000);
      navigator.geolocation.getCurrentPosition(p=>{clearTimeout(t);ok([p.coords.longitude,p.coords.latitude]);},()=>{clearTimeout(t);ok(null);},{enableHighAccuracy:false,timeout:5000,maximumAge:10*60e3});});
    if(aqui&&!(aqui[1]>41.8&&aqui[1]<43.4&&aqui[0]>-2.7&&aqui[0]<-0.6))aqui=null;
    if(!V)return;}
  const pueblo=(lo,la)=>{let b=null,bd=1e9;try{TOWNS.forEach(t=>{const d=Math.hypot((t[1]-la)*111,(t[2]-lo)*81);if(d<bd){bd=d;b=t;}});}catch(e){}return b?String(b[0]).split(/[\/(]/)[0].trim():'tu zona';};
  const yo=aqui||centro||(tw?[tw[2],tw[1]]:[-1.6432,42.8169]);V.yo=yo;V.aqui=!!aqui;
  V.nom=aqui?pueblo(aqui[0],aqui[1]):(nombre||(tw?String(tw[0]).split(/[\/(]/)[0].trim():'Pamplona'));
  // cámara baja y casi horizontal, un poco al sur del pueblo para que el pueblo quede delante, mirando al norte
  // 6 dic. 2026: en el móvil salía NEGRO arrancando tan bajo (78°, zoom 12,6): demasiadas teselas hasta el horizonte
  // para la memoria gráfica. Ahora arranca como el viento en 3D y, cuando el mapa ya está pintado, baja despacio.
  // 7 dic. 2026 (Pedro): más baja y más tumbada, para ver las borrascas encima de ti y cómo entran por los valles.
  // Se llega a ella volando despacio cuando el mapa ya está pintado (si arranca así de baja, el móvil se queda en negro).
  const BAJA={center:[yo[0],yo[1]+.02],zoom:12.8,pitch:79,bearing:-15};
  const map=V.map=new maplibregl.Map({container:'ll3Map',center:yo,zoom:10.6,pitch:55,bearing:-15,maxPitch:80,
    pixelRatio:Math.min(2,window.devicePixelRatio||1),fadeDuration:0,attributionControl:{compact:true},
    // 6 dic. 2026: en el S25 Ultra el mapa no se veía (negro) aunque las nubes sí: se guarda el dibujo del mapa entre fotogramas
    canvasContextAttributes:{preserveDrawingBuffer:true,antialias:false},
    style:{version:8,sources:{
      sat:{type:'raster',tiles:[PNOA],tileSize:256,maxzoom:13,/* 8 dic. 2026, Pedro: el IGN sirve de lejos el mosaico de satélite Sentinel-2 (verde) y de cerca las fotos de avión PNOA (otro color); con tope en el nivel 13 todo sale con el verde del Sentinel, sin el corte de tonalidad */attribution:'Ortofoto PNOA © IGN'},
      dem:{type:'raster-dem',tiles:[DEM],tileSize:256,maxzoom:14,encoding:'terrarium',attribution:'Relieve: Terrain Tiles (AWS)'},
      demh:{type:'raster-dem',tiles:[DEM],tileSize:256,maxzoom:14,encoding:'terrarium'}},
     layers:[{id:'fondo',type:'background',paint:{'background-color':'#b9c4cc'}},{id:'sat',type:'raster',source:'sat'},
       {id:'sombra',type:'hillshade',source:'demh',paint:{'hillshade-exaggeration':.3,'hillshade-shadow-color':'#0b1a10'}}],
     terrain:{source:'dem',exaggeration:EXAG},sky:{'sky-color':'#8fa3b5','horizon-color':'#b9c4cc','fog-color':'#b9c4cc','sky-horizon-blend':.6,'horizon-fog-blend':.5,'fog-ground-blend':.3}}});
  map.addControl(new maplibregl.NavigationControl({visualizePitch:true}),'top-right');
  if(V.aqui)try{const el=document.createElement('div');el.className='l3Yo';el.innerHTML='<i></i><span>Estás aquí</span>';
    new maplibregl.Marker({element:el,anchor:'bottom',opacityWhenCovered:'0.7'}).setLngLat(yo).addTo(map);}catch(e){}
  try{(typeof TOWNS!=='undefined'?TOWNS:[]).forEach(p=>{const el=document.createElement('div');el.className='l3Pue';el.textContent=String(p[0]).split(/[\/(]/)[0].trim();new maplibregl.Marker({element:el,anchor:'left',opacityWhenCovered:'0.6'}).setLngLat([p[2],p[1]]).addTo(map);});}catch(e){}
  // 8 dic. 2026, Pedro: los nombres apenas se veían: MapLibre los deja al 20 % cuando cree que el relieve los tapa; ahora al 60 % (y «Estás aquí» al 70 %)
  // 6 dic. 2026: el lienzo YA NO va en la página encima del mapa: en el S25 Ultra un lienzo encima, aunque fuese
  // transparente, dejaba el mapa en NEGRO. Ahora se dibuja en un lienzo suelto y una capa del propio mapa (capa
  // «custom» de MapLibre, ver capaLienzo) lo pinta a pantalla completa en cada fotograma, encima de la foto y el relieve.
  const cont=$('ll3Map'),cv=document.createElement('canvas');V.ver=true;
  const tam=()=>{const d=Math.min(1.25,window.devicePixelRatio||1);cv.width=Math.round(cont.clientWidth*d);cv.height=Math.round(cont.clientHeight*d);V.dpr=d;};
  tam();window.addEventListener('resize',tam);

  // la caja que se ve (igual que en el viento en 3D: con el mapa inclinado se alarga hacia donde mira la cámara)
  const caja=()=>{const W=cont.clientWidth,Hh=cont.clientHeight,c=map.getCenter(),z=map.getZoom(),pit=map.getPitch(),br=map.getBearing()*Math.PI/180;
    const dpp=360/(512*Math.pow(2,z)),kc=Math.cos(c.lat*Math.PI/180);let hw=W/2*dpp,hh=Hh/2*dpp*kc;const lejos=1+pit/90;
    const fx=Math.sin(br),fy=Math.cos(br);let w=c.lng-hw*1.3,e=c.lng+hw*1.3,s=c.lat-hh*1.2,n=c.lat+hh*1.2;
    // con la vista baja se ve muy lejos: se amplía bastante hacia el horizonte (mínimo 25 km)
    const ex=Math.max(hh*(lejos-1)*3,pit>60?.22:0);
    if(fx>0)e+=ex*fx/kc;else w+=ex*fx/kc;if(fy>0)n+=ex*fy;else s+=ex*fy;
    w=Math.max(w,c.lng-1.2);e=Math.min(e,c.lng+1.2);s=Math.max(s,c.lat-.9);n=Math.min(n,c.lat+.9);
    const r=Math.max(.005,Math.pow(10,Math.floor(Math.log10(Math.max(e-w,n-s))))/10);const R=x=>Math.round(x/r)*r;return {w:R(w),e:R(e),s:R(s),n:R(n)};};
  // Open‑Meteo cuenta CADA punto como una consulta (gratis: 600 por minuto): si lo que se ve ya está dentro de la rejilla
  // que tenemos, no se vuelve a pedir; y como mucho 9×11 puntos.
  const dentro=(b,g)=>g&&b.w>=g.b.w-g.dlo*.5&&b.e<=g.b.e+g.dlo*.5&&b.s>=g.b.s-g.dla*.5&&b.n<=g.b.n+g.dla*.5;
  async function actualiza(){const b=caja();if(!isFinite(b.w)||b.e-b.w<.005)return;if(dentro(b,V.g))return;const n=++V.pide;
    const ancho=(b.e-b.w)*Math.cos(b.s*Math.PI/180)*111,alto=(b.n-b.s)*111;
    const cols=Math.max(5,Math.min(9,Math.round(ancho/2))),filas=Math.max(5,Math.min(11,Math.round(alto/2)));
    if(frenado()){est('Open‑Meteo pide esperar un poco: vuelve a probar en unos minutos');return;}
    est('Cargando la lluvia…');const g=await rejilla(b,cols,filas);if(!V||n!==V.pide)return;
    if(!g){est(V.g?'':'No se pudo cargar la previsión ahora');return;}est('');V.g=g;$('ll3Mod').textContent='Modelo: '+g.modelo+'.';semilla();rotulo();}
  let tmo=0;map.on('moveend',()=>{clearTimeout(tmo);tmo=setTimeout(actualiza,900);});
  map.on('load',()=>{est('');try{map.addLayer(capaRelleno('ll3relleno',()=>V&&V.colorFondo));}catch(e){console.log('lluvia3d relleno',e);}try{map.addLayer(capaLienzo(cv));}catch(e){console.log('lluvia3d capa',e);}actualiza();});setTimeout(()=>{if(V&&!V.g){est('');actualiza();}},3000);
  map.once('idle',()=>{if(V)map.easeTo({...BAJA,duration:3500});});
  // errores del mapa que no son de una tesela suelta: se enseñan arriba unos segundos (para saber qué pasa si sale en negro)
  map.on('error',e=>{const m=e&&e.error&&e.error.message;console.log('lluvia3d',m);if(m&&!e.tile&&!e.sourceId){est('Mapa: '+String(m).slice(0,90));setTimeout(()=>{if(V)est('');},8000);}});
  // si el móvil se queda sin memoria gráfica, que lo diga en vez de quedarse en negro
  map.on('webglcontextlost',()=>est('El móvil se ha quedado sin memoria para el 3D. Cierra y vuelve a abrir.'));

  // gotas: cada una tiene su punto de la rejilla, su sitio dentro de la casilla y en qué parte de la caída va
  function semilla(){const g=V.g,n=g.cols*g.filas,porC=Math.max(14,Math.min(30,Math.round(2400/n)));V.R=[];
    for(let k=0;k<n;k++)for(let i=0;i<porC;i++)V.R.push({k,jx:Math.random()-.5,jy:Math.random()-.5,ph:Math.random(),sp:.55+Math.random()*.5,u:Math.random()});
    // manchas de nube fijas por casilla (3 por casilla, un poco movidas para que no se vea la rejilla)
    V.N=[];for(let k=0;k<n;k++)for(let i=0;i<3;i++)V.N.push({k,jx:(Math.random()-.5)*1.1,jy:(Math.random()-.5)*1.1,s:.8+Math.random()*.6,u:Math.random()});
    V.F=[];for(let i=0;i<260;i++)V.F.push({x:Math.random(),y:Math.random(),sp:.7+Math.random()*.6,u:Math.random()});}

  // hora y aviso de tu pueblo
  const hfmt=t=>t?t.slice(11,16)+(t.slice(0,10)!==ymd(new Date())?' (mañana)':''):'';
  function rotulo(){if(!V||!V.g)return;const g=V.g,hf=V.t/4,h0=Math.floor(hf),m=Math.round((hf-h0)*60);
    let s=V.t===0?'Ahora':'';if(!s){const t=g.times[h0];if(t){const d=new Date(t.replace(' ','T'));d.setMinutes(d.getMinutes()+m);s=String(d.getHours()).padStart(2,'0')+':'+String(d.getMinutes()).padStart(2,'0')+(ymd(d)!==ymd(new Date())?' (mañana)':'');}}
    $('ll3H').textContent=s;
    const k=cerca(g,V.yo[0],V.yo[1]);let av='';
    if(k<0)av='Tu pueblo queda fuera de la zona que se ve';
    else{const p=val(g,'P',k,hf),fr=val(g,'T',k,hf)<1;
      const nb=g.H[0].N&&val(g,'N',k,hf)>=0.5?' · con niebla':'';
      if(p>=0.1)av=`En ${V.nom}: ${fr?'nieva':'llueve'} (${fmtN(p,1)} mm/h)${nb}`;
      else if(nb)av=`En ${V.nom}: hay niebla`;
      else{let ini=-1;for(let h=Math.ceil(hf);h<g.H.length;h++)if(g.H[h].P[k]>=0.2){ini=h;break;}
        if(!nb)av=ini<0?`En ${V.nom}: no se espera lluvia en las próximas horas`:`En ${V.nom}: lloverá hacia las ${hfmt(g.times[ini])}`;}}
    $('ll3Av').textContent=av;}
  $('ll3R').oninput=e=>{V.t=+e.target.value;V.play=false;$('ll3Play').textContent='▶';rotulo();};
  $('ll3Play').onclick=()=>{V.play=!V.play;$('ll3Play').textContent=V.play?'❚❚':'▶';$('ll3Play').setAttribute('aria-label',V.play?'Pausar':'Reproducir');if(V.play&&V.t>=PASOS)V.t=0;};
  $('ll3Ver').onclick=e=>{V.ver=!V.ver;e.target.classList.toggle('on',V.ver);};
  /* 📸 7 dic. 2026 (PRUEBA, solo administradores): sacar una foto de esta vista para el fondo de la tarjeta del tiempo
     del Inicio (tarjeta-3d.js). Se saca sin nubes ni lluvia (las anima la tarjeta) y se guarda solo en este móvil. */
  try{if(typeof window.bnSuper==='function'&&window.bnSuper()){const f=$('ll3Foto');
    const pinta=()=>{let hay=false;try{hay=!!localStorage.getItem('bnTarjeta3d');}catch(e){}
      f.innerHTML=`<button class="btn" type="button" id="ll3FotoSi">📸 Probar en el Inicio</button>${hay?'<button class="btn" type="button" id="ll3FotoNo">Quitar del Inicio</button>':''}`;
      $('ll3FotoSi').onclick=foto;if(hay)$('ll3FotoNo').onclick=()=>{try{localStorage.removeItem('bnTarjeta3d');}catch(e){}if(window.tarjeta3d)window.tarjeta3d();pinta();toast('La tarjeta del Inicio vuelve a ser la de siempre');};};
    const foto=()=>{marca('ll3Baja');toast('📸 Bajando la cámara para la foto…');map.easeTo({...BAJA,duration:1500});map.once('moveend',()=>map.once('idle',saca));};
    const saca=()=>{if(!V)return;const antes=V.ver;V.ver=false;try{map.triggerRepaint();}catch(e){}
      map.once('render',()=>requestAnimationFrame(()=>{try{const src=map.getCanvas(),w=Math.min(1000,src.width),h=Math.round(src.height*w/src.width),c=document.createElement('canvas');
          c.width=w;c.height=h;c.getContext('2d').drawImage(src,0,0,w,h);const img=c.toDataURL('image/jpeg',.82);
          localStorage.setItem('bnTarjeta3d',JSON.stringify({img,t:Date.now(),nom:V.nom}));
          if(window.tarjeta3d)window.tarjeta3d();pinta();toast('📸 Hecho: cierra y mira la tarjeta del tiempo del Inicio');}
        catch(e){toast('No se pudo guardar la foto en este móvil');}
        V.ver=antes;}));};
    pinta();}}catch(e){}
  const marca=id=>['ll3Baja','ll3Alta','ll3Nav'].forEach(x=>$(x).classList.toggle('on',x===id));
  $('ll3Baja').onclick=()=>{marca('ll3Baja');map.flyTo({...BAJA,duration:1800});};
  $('ll3Alta').onclick=()=>{marca('ll3Alta');map.flyTo({center:yo,zoom:10.2,pitch:50,bearing:0,duration:1800});};
  $('ll3Nav').onclick=()=>{marca('ll3Nav');map.flyTo({center:[-1.62,42.67],zoom:8,pitch:40,bearing:0,duration:1800});};

  /* ---------- cada fotograma ---------- */
  function paso(ts){if(!V)return;V.raf=requestAnimationFrame(paso);
    const dt=Math.min(.05,V.last?(ts-V.last)/1000:0);V.last=ts;
    if(V.play){V.acc+=dt;if(V.acc>.45){V.acc=0;V.t=V.t>=PASOS?0:V.t+1;$('ll3R').value=V.t;rotulo();}}
    const x=cv.getContext('2d'),W=cv.width,H=cv.height,d=V.dpr||1;x.clearRect(0,0,W,H);
    try{map.triggerRepaint();}catch(e){}   // que el mapa vuelva a pintar la capa con el lienzo nuevo
    const g=V.g;if(!g||!V.ver)return;const hf=V.t/4,pit=map.getPitch()*Math.PI/180,sp=Math.sin(pit);
    // 1) cada punto de la rejilla en la pantalla
    const n=g.cols*g.filas,S=new Array(n);let nubes=0,vis=0;
    for(let k=0;k<n;k++){const i=k%g.cols,j=(k/g.cols)|0,lo=g.b.w+i*g.dlo,la=g.b.s+j*g.dla;
      const P=val(g,'P',k,hf),C=val(g,'C',k,hf),Nb=g.H[0].N?val(g,'N',k,hf):0;if(C<20&&P<0.05&&Nb<0.2)continue;
      let p0,pe,pn;try{p0=map.project([lo,la]);pe=map.project([lo+g.dlo*.5,la]);pn=map.project([lo,la+g.dla*.5]);}catch(e){continue;}
      if(!isFinite(p0.x)||!isFinite(p0.y)||p0.y<-H/d||p0.y>H/d*1.6||p0.x<-W/d||p0.x>W/d*2)continue;
      const kc=Math.cos(la*Math.PI/180),mE=g.dlo*.5*111320*kc,mN=g.dla*.5*111320;
      const ex=[(pe.x-p0.x)/(g.dlo*.5),(pe.y-p0.y)/(g.dlo*.5)],ny=[(pn.x-p0.x)/(g.dla*.5),(pn.y-p0.y)/(g.dla*.5)];
      const ppm=Math.max(Math.hypot(pe.x-p0.x,pe.y-p0.y)/mE,Math.hypot(pn.x-p0.x,pn.y-p0.y)/mN);
      S[k]={x:p0.x*d,y:p0.y*d,ex:[ex[0]*d,ex[1]*d],ny:[ny[0]*d,ny[1]*d],v:ppm*sp*EXAG*d,P,C,T:val(g,'T',k,hf),U:val(g,'U',k,hf),N:g.H[0].N?val(g,'N',k,hf):0,cel:Math.hypot(ex[0],ex[1])*g.dlo*d};
      nubes+=C;vis++;}
    // cielo más gris cuanto más cubierto
    const kY=cerca(g,V.yo[0],V.yo[1]),nbY=kY>=0&&g.H[0].N?val(g,'N',kY,hf):0;   // ¿niebla donde estás?
    const cub=vis?nubes/vis:0,ci=nbY>=0.5?3:cub>75?2:cub>45?1:0;
    if(ci!==V.cielo){V.cielo=ci;V.colorFondo=['#c9d7e2','#aeb8c0','#7f8a92','#dfe4e8'][ci];cont.style.background=['#c9d7e2','#aeb8c0','#7f8a92','#dfe4e8'][ci];try{map.setPaintProperty('fondo','background-color',['#c9d7e2','#aeb8c0','#7f8a92','#dfe4e8'][ci]);}catch(e){}try{map.setSky([{'sky-color':'#8fb6dd','horizon-color':'#c9d7e2','fog-color':'#c9d7e2'},{'sky-color':'#7f8f9e','horizon-color':'#aeb8c0','fog-color':'#aeb8c0'},{'sky-color':'#4d5965','horizon-color':'#7f8a92','fog-color':'#7f8a92'},{'sky-color':'#c3cbd2','horizon-color':'#dfe4e8','fog-color':'#dfe4e8','fog-ground-blend':.02,'horizon-fog-blend':.9}][ci]);}catch(e){}}
    // 2) las gotas (y copos), de lejos a cerca
    x.lineCap='round';
    const cae=(o,s)=>{const gx=s.x+s.ex[0]*o.jx*g.dlo+s.ny[0]*o.jy*g.dla,gy=s.y+s.ex[1]*o.jx*g.dlo+s.ny[1]*o.jy*g.dla;return [gx,gy,gy-BASE*s.v];};
    for(const pase of [0,1]){x.beginPath();
      for(const o of V.R){const s=S[o.k];if(!s||s.P<0.05)continue;const nieve=s.T<1;if((pase===1)!==nieve)continue;
        if(o.u>Math.min(1,.15+s.P/5))continue;   // más lluvia = más gotas
        o.ph+=dt*o.sp*(nieve?.25:1.1);if(o.ph>1)o.ph-=1;
        const [gx,gy,ty]=cae(o,s),py=ty+(gy-ty)*o.ph,lean=-s.U*s.v*6;
        const px=gx+lean*(1-o.ph);
        if(nieve){const r=Math.max(1,Math.min(4,s.v*40));x.moveTo(px+r,py);x.arc(px,py,r,0,7);}
        else{const L=Math.max(3*d,Math.min(36*d,s.v*110))*(.6+.4*Math.min(1,s.P/5));x.moveTo(px,py-L);x.lineTo(px+lean*.03,py);}}
      if(pase===0){x.strokeStyle='rgba(205,228,255,.55)';x.lineWidth=1.2*d;x.stroke();}else{x.fillStyle='rgba(255,255,255,.85)';x.fill();}}
    // 3) las nubes, de lejos a cerca, a la altura de la base (más arriba y más grandes cuanto más llueve)
    const L=V.N.filter(o=>S[o.k]).map(o=>{const s=S[o.k];const[gx,gy,ty]=cae(o,s);return {o,s,gx,ty};}).sort((a,b)=>a.ty-b.ty);
    for(const {o,s,gx,ty} of L){if(o.u>Math.min(1,s.C/100+.1))continue;
      const rx=Math.max(8*d,s.cel*.9*o.s),ry=rx*(.32+.5*Math.cos(pit)),al=Math.min(.85,s.C/100*.55+Math.min(.35,s.P/8));
      if(rx>W*1.5)continue;x.globalAlpha=al;x.drawImage(SPR[tono(s.P)],gx-rx,ty-ry,rx*2,ry*2);
      if(s.P>=3){x.globalAlpha=al*.6;x.drawImage(SPR[2],gx-rx*.7,ty-ry*1.3,rx*1.4,ry*1.2);}}
    // 3b) 7 dic. 2026: los bancos de niebla, pegados al suelo (planos, blancos y anchos), donde el modelo da niebla
    for(const {o,s} of L){if(!(s.N>0.3))continue;const[gx,gy]=cae(o,s);
      const rx=Math.max(14*d,s.cel*1.3*o.s),ry=rx*(.18+.3*Math.cos(pit));if(rx>W*2)continue;
      x.globalAlpha=Math.min(.7,.45*s.N+.1);x.drawImage(SPR[0],gx-rx,gy-ry*1.2,rx*2,ry*2);}
    x.globalAlpha=1;
    // 3c) si hay niebla donde estás: velo blanco, más espeso hacia el horizonte
    if(nbY>0.2){const gr=x.createLinearGradient(0,0,0,H);gr.addColorStop(0,`rgba(236,239,242,${.8*nbY})`);gr.addColorStop(.55,`rgba(236,239,242,${.55*nbY})`);gr.addColorStop(1,`rgba(236,239,242,${.25*nbY})`);
      x.fillStyle=gr;x.fillRect(0,0,W,H);}
    // 4) si llueve en tu pueblo: lluvia delante de la cámara y un velo gris
    const k=cerca(g,V.yo[0],V.yo[1]);if(k>=0){const p=val(g,'P',k,hf);if(p>=0.1){const nieve=val(g,'T',k,hf)<1;
      x.fillStyle=`rgba(60,72,84,${Math.min(.25,p*.04)})`;x.fillRect(0,0,W,H);
      const cuantas=Math.min(V.F.length,Math.round(40+p*30));x.beginPath();
      for(let i=0;i<cuantas;i++){const f=V.F[i];f.y+=dt*f.sp*(nieve?.15:1.6);if(f.y>1.1)f.y=-.1;
        const px=f.x*W,py=f.y*H;if(nieve){x.moveTo(px+3*d,py);x.arc(px,py,3*d*f.sp,0,7);}else{x.moveTo(px,py);x.lineTo(px-4*d,py+34*d*f.sp);}}
      if(nieve){x.fillStyle='rgba(255,255,255,.8)';x.fill();}else{x.strokeStyle='rgba(225,238,255,.5)';x.lineWidth=1.6*d;x.stroke();}}}
  }
  V.raf=requestAnimationFrame(paso);
}
window.lluvia3d=abrir;

/* capa del mapa que pinta el lienzo de nubes y lluvia a pantalla completa (un rectángulo con el lienzo como textura) */
function capaLienzo(cv){let pr,bu,tx,aP,uT;
  return {id:'ll3lienzo',type:'custom',renderingMode:'2d',
    onAdd(m,gl){const sh=(t,src)=>{const o=gl.createShader(t);gl.shaderSource(o,src);gl.compileShader(o);return o;};
      pr=gl.createProgram();
      gl.attachShader(pr,sh(gl.VERTEX_SHADER,'attribute vec2 p;varying vec2 uv;void main(){uv=vec2((p.x+1.0)*0.5,(1.0-p.y)*0.5);gl_Position=vec4(p,0.0,1.0);}'));
      gl.attachShader(pr,sh(gl.FRAGMENT_SHADER,'precision mediump float;uniform sampler2D t;varying vec2 uv;void main(){gl_FragColor=texture2D(t,uv);}'));
      gl.linkProgram(pr);aP=gl.getAttribLocation(pr,'p');uT=gl.getUniformLocation(pr,'t');
      bu=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,bu);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,1,-1,-1,1,-1,1,1,-1,1,1]),gl.STATIC_DRAW);
      tx=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,tx);
      gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);},
    render(gl){if(!cv.width||!cv.height)return;
      gl.useProgram(pr);gl.bindBuffer(gl.ARRAY_BUFFER,bu);gl.enableVertexAttribArray(aP);gl.vertexAttribPointer(aP,2,gl.FLOAT,false,0,0);
      gl.activeTexture(gl.TEXTURE0);gl.bindTexture(gl.TEXTURE_2D,tx);
      gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL,true);gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL,false);
      gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,cv);gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL,false);
      gl.uniform1i(uT,0);gl.disable(gl.DEPTH_TEST);gl.disable(gl.STENCIL_TEST);gl.disable(gl.CULL_FACE);
      gl.enable(gl.BLEND);gl.blendFunc(gl.ONE,gl.ONE_MINUS_SRC_ALPHA);gl.drawArrays(gl.TRIANGLES,0,6);}};}

/* 7 dic. 2026: la «línea negra» del horizonte. Entre el cielo y el final del relieve queda una rendija donde el mapa
   no pinta nada (transparente). En el móvil de Pedro lo transparente sale NEGRO, aunque detrás haya color.
   Esta capa rellena SOLO lo que ha quedado sin pintar con el color de la niebla: con la mezcla ONE_MINUS_DST_ALPHA,
   donde el mapa ya pintó (opaco) no cambia nada, y donde no pintó pone el color. */
function capaRelleno(id,color){let pr,bu,aP,uC;
  return {id,type:'custom',renderingMode:'2d',
    onAdd(m,gl){const sh=(t,src)=>{const o=gl.createShader(t);gl.shaderSource(o,src);gl.compileShader(o);return o;};
      pr=gl.createProgram();
      gl.attachShader(pr,sh(gl.VERTEX_SHADER,'attribute vec2 p;void main(){gl_Position=vec4(p,0.0,1.0);}'));
      gl.attachShader(pr,sh(gl.FRAGMENT_SHADER,'precision mediump float;uniform vec4 c;void main(){gl_FragColor=c;}'));
      gl.linkProgram(pr);aP=gl.getAttribLocation(pr,'p');uC=gl.getUniformLocation(pr,'c');
      bu=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,bu);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,1,-1,-1,1,-1,1,1,-1,1,1]),gl.STATIC_DRAW);},
    render(gl){const h=String(color()||'#b9c4cc').replace('#','');const r=parseInt(h.slice(0,2),16)/255,g=parseInt(h.slice(2,4),16)/255,b=parseInt(h.slice(4,6),16)/255;
      gl.useProgram(pr);gl.bindBuffer(gl.ARRAY_BUFFER,bu);gl.enableVertexAttribArray(aP);gl.vertexAttribPointer(aP,2,gl.FLOAT,false,0,0);
      gl.uniform4f(uC,r,g,b,1);gl.disable(gl.DEPTH_TEST);gl.disable(gl.STENCIL_TEST);gl.disable(gl.CULL_FACE);
      gl.enable(gl.BLEND);gl.blendFunc(gl.ONE_MINUS_DST_ALPHA,gl.ONE);gl.drawArrays(gl.TRIANGLES,0,6);}};}

/* ---------- por dónde se entra: El tiempo, debajo del botón del viento en 3D ---------- */
function botonTiempo(){const a=$('tdAhora');if(!a||a.querySelector('.l3T'))return;const b=document.createElement('button');b.className='btn pri l3T';b.type='button';
  b.style.cssText='margin-top:8px;width:100%';b.textContent='Ver el tiempo en 3D donde estás';
  b.onclick=()=>{const t=TOWNS[TOWN];abrir(t?[t[2],t[1]]:null,null,true);};a.appendChild(b);}
if(typeof tiempoRender==='function'){const _tr=tiempoRender;tiempoRender=function(){const r=_tr.apply(this,arguments);try{botonTiempo();}catch(e){}return r;};}
const _at=window.basatinaAtras;if(typeof _at==='function')window.basatinaAtras=function(){if(V){V.cerrar();return true;}return _at.apply(this,arguments);};
const _st=showTab;showTab=function(){if(V)V.cerrar();return _st.apply(this,arguments);};
})();
