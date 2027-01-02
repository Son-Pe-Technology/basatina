/* =====================================================================
   🏔️ VIENTO EN 3D (30 nov. 2026, lo pidió Pedro: «un mapa satélite con los relieves y todo real y que, cuando
   acerques el mapa, se vean las flechas del aire por cada zona, cómo se mueve entre las montañas») — se carga el último
   - Mapa MapLibre (el mismo programa que el GPS) con:
       · foto satélite PNOA del IGN (ortofotos oficiales de España),
       · relieve real en 3D (modelo de elevaciones «Terrain Tiles» de AWS, datos abiertos) y sombreado de las laderas.
     Se inclina y gira con dos dedos; se acerca y se aleja con los dedos.
   - El viento: rejilla de puntos de la zona que se está mirando, del modelo AROME de Météo‑France (1,5 km) a través de
     Open‑Meteo (el más fino para Navarra; si no tiene dato, la combinación de modelos de siempre). Al moverte o acercarte
     se pide la rejilla de la zona nueva (con más detalle cuanto más cerca). Se recuerda 10 min por zona.
   - Encima, flechas que se mueven con el viento y marcan hacia dónde va (antes eran puntos con estela, 1 dic. 2026) y,
     si se quiere, flechas fijas en cada punto con los km/h; color según la fuerza.
   - Barra de horas: ahora y las próximas 12 horas.
   - Se abre desde la pestaña «Viento» del mapa de la portada (se despliega: «En el mapa» / «En 3D») y desde El tiempo.
   Ojo: AROME calcula el viento cada 1,5 km: se ve cómo el aire se encauza por los valles y rodea las sierras,
   no cada barranco.
   ===================================================================== */
(function(){
const $=id=>document.getElementById(id);
const PNOA='https://www.ign.es/wmts/pnoa-ma?service=WMTS&request=GetTile&version=1.0.0&format=image/jpeg&layer=OI.OrthoimageCoverage&style=default&tilematrixset=GoogleMapsCompatible&tilematrix={z}&tilerow={y}&tilecol={x}';
const DEM='https://s3.amazonaws.com/elevation-tiles-prod/terrarium/{z}/{x}/{y}.png';
const OMU=(typeof OM!=='undefined'&&OM)||'https://api.open-meteo.com/v1/forecast';
const HORAS=13;

const css=document.createElement('style');css.textContent=`
#vt3Box{position:fixed;inset:0;z-index:99991;background:#0b1118;display:flex;flex-direction:column}
#vt3Box .v3Cab{display:flex;align-items:center;gap:8px;padding:10px 12px;padding-top:max(10px,env(safe-area-inset-top));background:#fff;box-shadow:0 2px 8px rgba(0,0,0,.2);z-index:3}
#vt3Box .v3Cab b{flex:1;font-size:16px;color:#1d1d1d}
#vt3Map{flex:1;position:relative;background:#c9d9e6}
#vt3Pie{position:absolute;left:8px;right:8px;bottom:max(10px,env(safe-area-inset-bottom));z-index:5;background:rgba(255,255,255,.94);border-radius:16px;padding:10px 12px;box-shadow:0 4px 16px rgba(0,0,0,.3);font-size:13px;color:#1d1d1d}
#vt3Pie .v3F{display:flex;align-items:center;gap:8px}
#vt3Pie input[type=range]{flex:1;accent-color:#3d7031;height:28px}
#vt3Pie .vt3H{min-width:96px;font-weight:800;text-align:right}
#vt3Pie .v3Ley{display:flex;margin-top:6px;border-radius:6px;overflow:hidden;font:700 10.5px/1 system-ui;text-align:center}
#vt3Pie .v3Ley span{flex:1;padding:4px 0;color:#111}
#vt3Pie .v3Bt{display:flex;gap:6px;flex-wrap:wrap;margin-top:8px}
#vt3Pie .v3Bt .btn{padding:6px 10px;font-size:13px}
#vt3Est{position:absolute;left:50%;top:12px;transform:translateX(-50%);z-index:5;background:rgba(11,17,24,.8);color:#fff;border-radius:14px;padding:6px 12px;font-size:13px;display:none;white-space:nowrap}
.v3Pue{font:700 12px/1 system-ui;color:#fff;text-shadow:0 1px 3px #000,0 0 6px #000;pointer-events:none;white-space:nowrap}
.v3Pue:before{content:'';display:inline-block;width:6px;height:6px;border-radius:3px;background:#fff;margin-right:4px;vertical-align:1px;box-shadow:0 0 3px #000}`;
document.head.appendChild(css);

/* ---------- colores según la fuerza del viento (km/h) ---------- */
const ESC=[[0,'#cfe8ff'],[10,'#8fd3ff'],[20,'#7ee08a'],[30,'#ffe15a'],[40,'#ffab40'],[55,'#ff5a3c'],[75,'#d81b60']];
const color=v=>{let c=ESC[0][1];for(const [k,col] of ESC)if(v>=k)c=col;return c;};

/* ---------- carga del programa del mapa (el mismo del GPS) ---------- */
function carga(src,cssF){return new Promise((ok,ko)=>{const e=document.createElement(cssF?'link':'script');if(cssF){e.rel='stylesheet';e.href=src;}else e.src=src;e.onload=ok;e.onerror=ko;document.head.appendChild(e);});}
const webgl=()=>{try{const c=document.createElement('canvas'),g=c.getContext('webgl2')||c.getContext('webgl');if(!g)return false;const l=g.getExtension('WEBGL_lose_context');if(l)l.loseContext();return true;}catch(e){return false;}};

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
/* ---------- la rejilla de viento ---------- */
const CACHE={};
// pide a Open‑Meteo el viento de una rejilla cols×filas dentro de la caja b; primero AROME 1,5 km, si falta, best match
async function rejilla(b,cols,filas){const key=[b.w,b.e,b.s,b.n].map(x=>x.toFixed(2)).join(',')+'|'+cols+'x'+filas;
  const c=CACHE[key];if(c&&Date.now()-c.t<10*60e3)return c.g;
  // 7 dic. 2026: primero, lo que deja el servidor de casa cada 3 horas (tiempo-casa.js): no gasta el cupo de Open‑Meteo
  try{if(window.tiempoCasa){const s=await window.tiempoCasa(b,cols,filas,HORAS);if(s){const g={b,cols,filas,H:s.H,times:s.times,modelo:s.modelo,dlo:(b.e-b.w)/(cols-1),dla:(b.n-b.s)/(filas-1)};CACHE[key]={g,t:Date.now()};return g;}}}catch(e){}
  const la=[],lo=[];for(let j=0;j<filas;j++)for(let i=0;i<cols;i++){la.push((b.s+(b.n-b.s)*j/(filas-1)).toFixed(4));lo.push((b.w+(b.e-b.w)*i/(cols-1)).toFixed(4));}
  const base=`${OMU}?latitude=${la.join(',')}&longitude=${lo.join(',')}&hourly=wind_speed_10m,wind_direction_10m&forecast_hours=${HORAS}&timezone=Europe%2FMadrid`;
  const pide=async m=>{const r=await pedir(base+(m?'&models='+m:''));if(!r)return 'ERR';return Array.isArray(r)?r:(r&&r.hourly?[r]:null);};
  let A=await pide('meteofrance_arome_france_hd'),modelo='AROME 1,5 km';
  const vacio=x=>!x||x.filter(p=>p&&p.hourly&&p.hourly.wind_speed_10m&&p.hourly.wind_speed_10m[0]!=null).length<x.length*.8;
  if(A==='ERR')return null;
  if(vacio(A)){A=await pide('meteofrance_arome_france');modelo='AROME 2,5 km';if(A==='ERR')return null;}
  if(vacio(A)){A=await pide(null);modelo='Open‑Meteo';if(A==='ERR')return null;}
  if(!A)return null;
  const times=(A[0].hourly.time||[]);
  // por cada hora: u y v (m/s, hacia donde va el aire) y la velocidad en km/h
  const H=times.map((t,h)=>{const U=new Float32Array(cols*filas),V=new Float32Array(cols*filas),S=new Float32Array(cols*filas);
    A.forEach((p,k)=>{const s=p.hourly.wind_speed_10m[h],d=p.hourly.wind_direction_10m[h];if(s==null||d==null)return;const ms=s/3.6,r=d*Math.PI/180;U[k]=-ms*Math.sin(r);V[k]=-ms*Math.cos(r);S[k]=s;});
    return {U,V,S};});
  const g={b,cols,filas,H,times,modelo};CACHE[key]={g,t:Date.now()};return g;}
// viento en un punto (interpolando entre los 4 puntos de la rejilla que lo rodean)
function vientoEn(g,h,lo,la){const b=g.b;const fx=(lo-b.w)/(b.e-b.w)*(g.cols-1),fy=(la-b.s)/(b.n-b.s)*(g.filas-1);
  if(fx<0||fy<0||fx>g.cols-1||fy>g.filas-1)return null;const i=Math.min(g.cols-2,Math.floor(fx)),j=Math.min(g.filas-2,Math.floor(fy)),dx=fx-i,dy=fy-j;
  const H=g.H[h];if(!H)return null;const k=(a,b2)=>b2*g.cols+a,mez=A=>A[k(i,j)]*(1-dx)*(1-dy)+A[k(i+1,j)]*dx*(1-dy)+A[k(i,j+1)]*(1-dx)*dy+A[k(i+1,j+1)]*dx*dy;
  return [mez(H.U),mez(H.V),mez(H.S)];}

/* ---------- la pantalla ---------- */
let V=null;
async function abrir(centro){if(V)return;
  if(!webgl()){toast('Este móvil no puede mostrar mapas en 3D');return;}
  const box=document.createElement('div');box.id='vt3Box';
  box.innerHTML=`<div class="v3Cab"><b>Viento en 3D</b><button class="btn pri" type="button">✕ Cerrar</button></div>
   <div id="vt3Map"><div id="vt3Est"></div>
    <div id="vt3Pie"><div class="v3F"><span>Hora</span><input type="range" id="vt3R" min="0" max="${HORAS-1}" value="0" step="1"><span class="vt3H" id="vt3H">Ahora</span></div>
     <div class="v3Ley">${ESC.map((e,i)=>`<span style="background:${e[1]}">${e[0]}${i===ESC.length-1?'+':''}</span>`).join('')}</div>
     <div class="note" style="margin-top:4px"><span>Viento en km/h a 10 m del suelo.</span> <span id="vt3Mod"></span></div>
     <div class="v3Bt"><button class="btn on" type="button" id="vt3P">Flechas que se mueven</button><button class="btn" type="button" id="vt3F">Ver los km/h</button><button class="btn" type="button" id="vt3N">Toda Navarra</button><button class="btn" type="button" id="vt3I">Inclinar</button></div></div></div>`;
  document.body.appendChild(box);document.documentElement.style.overflow='hidden';
  const est=t=>{const e=$('vt3Est');e.textContent=t||'';e.style.display=t?'block':'none';};
  V={box,map:null,g:null,h:0,raf:0,P:[],part:true,fle:false,cv:null,cf:null,cerrar:null,pide:0};
  V.cerrar=()=>{if(!V)return;cancelAnimationFrame(V.raf);try{V.map&&V.map.remove();}catch(e){}box.remove();document.documentElement.style.overflow='';V=null;};
  box.querySelector('.v3Cab .btn').onclick=V.cerrar;
  est('Cargando el mapa…');
  try{if(!window.maplibregl){await carga('maplibre-gl.css?v=5.24.1',1);await carga('maplibre-gl.js?v=5.24.1');}}catch(e){}
  if(!V)return;if(!window.maplibregl){est('No se pudo cargar el mapa');return;}
  const t=centro||((typeof TOWNS!=='undefined'&&TOWNS[TOWN])?[TOWNS[TOWN][2],TOWNS[TOWN][1]]:[-1.64,42.81]);
  const map=V.map=new maplibregl.Map({container:'vt3Map',center:t,zoom:10.3,pitch:62,bearing:-20,maxPitch:80,attributionControl:{compact:true},
    style:{version:8,sources:{
      sat:{type:'raster',tiles:[PNOA],tileSize:256,maxzoom:13,/* 8 dic. 2026, Pedro: el IGN sirve de lejos el mosaico de satélite Sentinel-2 (verde) y de cerca las fotos de avión PNOA (otro color); con tope en el nivel 13 todo sale con el verde del Sentinel, sin el corte de tonalidad */attribution:'Ortofoto PNOA © IGN'},
      dem:{type:'raster-dem',tiles:[DEM],tileSize:256,maxzoom:14,encoding:'terrarium',attribution:'Relieve: Terrain Tiles (AWS)'},
      demh:{type:'raster-dem',tiles:[DEM],tileSize:256,maxzoom:14,encoding:'terrarium'}},
     layers:[{id:'fondo',type:'background',paint:{'background-color':'#c9d9e6'}},{id:'sat',type:'raster',source:'sat'},
       {id:'sombra',type:'hillshade',source:'demh',paint:{'hillshade-exaggeration':.35,'hillshade-shadow-color':'#0b1a10'}}],
     terrain:{source:'dem',exaggeration:1.4},sky:{'sky-color':'#7fb3e8','horizon-color':'#c9d9e6','fog-color':'#c9d9e6','sky-horizon-blend':.6,'horizon-fog-blend':.6,'fog-ground-blend':.2}}});
  map.addControl(new maplibregl.NavigationControl({visualizePitch:true}),'top-right');
  // pueblos de referencia
  try{(typeof TOWNS!=='undefined'?TOWNS:[]).forEach(p=>{const el=document.createElement('div');el.className='v3Pue';el.textContent=String(p[0]).split(/[\/(]/)[0].trim();new maplibregl.Marker({element:el,anchor:'left',opacityWhenCovered:'0.6'}).setLngLat([p[2],p[1]]).addTo(map);});}catch(e){}
  // el viento se dibuja en un lienzo que MapLibre «pega» encima del relieve (capa de tipo canvas): así las partículas y las
  // flechas siguen las laderas en 3D, y no hay que recalcular posiciones en pantalla al inclinar o girar el mapa
  const cont=$('vt3Map');const cv=V.cv=document.createElement('canvas');cv.width=cv.height=8;
  // la caja que se ve: se calcula con el centro y el zoom (con el relieve en 3D, «unproject» no es fiable mientras cargan
  // las alturas). Con el mapa inclinado se ve más lejos hacia arriba: se alarga la caja en esa dirección (girada con el mapa).
  const caja=()=>{const W=cont.clientWidth,Hh=cont.clientHeight,c=map.getCenter(),z=map.getZoom(),pit=map.getPitch(),br=map.getBearing()*Math.PI/180;
    const dpp=360/(512*Math.pow(2,z));   // grados de longitud por píxel
    let hw=W/2*dpp,hh=Hh/2*dpp*Math.cos(c.lat*Math.PI/180);const lejos=1+pit/90;   // hasta ×1,9 con mucha inclinación
    // hacia dónde mira la cámara: se amplía hacia ahí
    const fx=Math.sin(br),fy=Math.cos(br);
    let w=c.lng-hw*1.2,e=c.lng+hw*1.2,s=c.lat-hh*1.1,n=c.lat+hh*1.1;
    const ex=hh*(lejos-1)*2/Math.cos(c.lat*Math.PI/180);
    if(fx>0)e+=ex*fx;else w+=ex*fx;if(fy>0)n+=hh*(lejos-1)*2*fy;else s+=hh*(lejos-1)*2*fy;
    // como mucho ±1,2° (toda Navarra entra) y redondeado, para reutilizar la misma rejilla si apenas te mueves
    w=Math.max(w,c.lng-1.2);e=Math.min(e,c.lng+1.2);s=Math.max(s,c.lat-.9);n=Math.min(n,c.lat+.9);
    const r=Math.max(.005,Math.pow(10,Math.floor(Math.log10(Math.max(e-w,n-s))))/10);
    const R=x=>Math.round(x/r)*r;return {w:R(w),e:R(e),s:R(s),n:R(n)};};
  // 6 dic. 2026: Open‑Meteo cuenta CADA punto como una consulta (gratis: 600 por minuto) y al mover el mapa varias veces
  // salía «No se pudo cargar el viento». Si lo que se ve ya está dentro de la rejilla que tenemos (y no te has acercado
  // mucho), no se vuelve a pedir; y como mucho 10×12 puntos.
  const dentro=(b,g)=>{if(!g)return false;const dx=(g.b.e-g.b.w)/(g.cols-1)*.5,dy=(g.b.n-g.b.s)/(g.filas-1)*.5;return b.w>=g.b.w-dx&&b.e<=g.b.e+dx&&b.s>=g.b.s-dy&&b.n<=g.b.n+dy;};
  async function actualiza(){const b=caja();if(!isFinite(b.w)||b.e-b.w<.005)return;if(dentro(b,V.g)&&(b.e-b.w)>(V.g.b.e-V.g.b.w)*.35)return;const n=++V.pide;
    const ancho=(b.e-b.w)*Math.cos(b.s*Math.PI/180)*111,alto=(b.n-b.s)*111;
    // nunca más fino que 1,5 km (lo que da AROME) y como mucho 12×14 puntos
    const cols=Math.max(4,Math.min(10,Math.round(ancho/1.5))),filas=Math.max(4,Math.min(12,Math.round(alto/1.5)));
    if(frenado()){est(V.g?'':'Open‑Meteo pide esperar un poco: vuelve a probar en unos minutos');return;}
    est('Cargando el viento…');const g=await rejilla(b,cols,filas);if(!V||n!==V.pide)return;
    if(!g){est(V.g?'':'No se pudo cargar el viento ahora');return;}est('');V.g=g;
    $('vt3Mod').textContent='Modelo: '+g.modelo+'.';lienzo(g);hora();semilla();}
  let tmo=0;map.on('moveend',()=>{clearTimeout(tmo);tmo=setTimeout(actualiza,900);});
  map.on('load',()=>{est('');try{map.addLayer(capaRelleno('vt3relleno',()=>'#c9d9e6'));}catch(e){console.log('viento3d relleno',e);}actualiza();});
  // si la foto o el relieve tardan (mala cobertura), el viento no los espera
  map.on('style.load',()=>est(''));setTimeout(()=>{if(V&&!V.g){est('');actualiza();}},3000);
  map.on('error',e=>{console.log('viento3d',e&&e.error&&e.error.message);});

  // hora
  const hora=()=>{if(!V||!V.g)return;const t2=V.g.times[V.h];$('vt3H').textContent=V.h===0?'Ahora':t2?t2.slice(11,16)+(t2.slice(0,10)!==ymd(new Date())?' (mañana)':''):'';};
  $('vt3R').oninput=e=>{V.h=+e.target.value;hora();};
  $('vt3P').onclick=e=>{V.part=!V.part;e.target.classList.toggle('on',V.part);};
  $('vt3F').onclick=e=>{V.fle=!V.fle;e.target.classList.toggle('on',V.fle);};
  $('vt3N').onclick=()=>map.flyTo({center:[-1.62,42.67],zoom:7.6,pitch:45,bearing:0,duration:1800});
  $('vt3I').onclick=()=>map.easeTo({pitch:map.getPitch()>30?0:62,duration:900});

  /* el lienzo del viento: cubre la caja de la rejilla, con unos 900 puntos de ancho */
  function lienzo(g){const b=g.b,kx=Math.cos((b.s+b.n)/2*Math.PI/180),asp=(b.n-b.s)/((b.e-b.w)*kx);
    const W=900,H=Math.max(200,Math.min(1400,Math.round(W*asp)));cv.width=W;cv.height=H;V.km=(b.e-b.w)*kx*111/W;   // km por punto del lienzo
    const co=[[b.w,b.n],[b.e,b.n],[b.e,b.s],[b.w,b.s]];
    const src=map.getSource('viento');
    if(src){src.setCoordinates(co);}
    else{map.addSource('viento',{type:'canvas',canvas:cv,coordinates:co,animate:true});
      map.addLayer({id:'viento',type:'raster',source:'viento',paint:{'raster-fade-duration':0,'raster-opacity':1,'raster-resampling':'linear'}});}}
  /* partículas (en puntos del lienzo) */
  /* 1 dic. 2026 (Pedro): en vez de puntos con estela, FLECHAS que se mueven con el aire y marcan su dirección.
     Tamaño según el lienzo (se ven igual de grandes te acerques o no) y un poco más largas cuanto más sopla;
     aparecen y desaparecen poco a poco para que no «salten». */
  const VIDA=170;
  function semilla(){const L=cv.width/20,n=Math.round(Math.max(60,Math.min(320,cv.width*cv.height/(L*L*5.5))));V.P=[];for(let i=0;i<n;i++)V.P.push(nueva(true));}
  function nueva(azar){return {x:Math.random()*cv.width,y:Math.random()*cv.height,age:azar?Math.random()*VIDA|0:0};}
  const geo=(x,y)=>{const b=V.g.b;return [b.w+(b.e-b.w)*x/cv.width,b.n-(b.n-b.s)*y/cv.height];};
  function flecha(x,px,py,ang,L,col,al){x.save();x.globalAlpha=al;x.translate(px,py);x.rotate(ang);
    // cola
    x.lineCap='round';x.lineWidth=L*.22;x.strokeStyle='rgba(0,0,0,.55)';x.beginPath();x.moveTo(-L*.55,0);x.lineTo(L*.1,0);x.stroke();
    x.lineWidth=L*.13;x.strokeStyle=col;x.beginPath();x.moveTo(-L*.55,0);x.lineTo(L*.1,0);x.stroke();
    // punta
    x.beginPath();x.moveTo(L*.55,0);x.lineTo(L*.02,-L*.32);x.lineTo(L*.12,0);x.lineTo(L*.02,L*.32);x.closePath();
    x.fillStyle=col;x.fill();x.lineWidth=L*.06;x.strokeStyle='rgba(0,0,0,.65)';x.stroke();x.restore();}
  function paso(){if(!V)return;V.raf=requestAnimationFrame(paso);if(!V.g)return;
    const x=cv.getContext('2d'),W=cv.width,H=cv.height;x.clearRect(0,0,W,H);
    if(V.part){const L0=W/20,f=.18;   // ~1,8 puntos del lienzo por fotograma con 10 m/s
      for(const p of V.P){const [lo,la]=geo(p.x,p.y),w=vientoEn(V.g,V.h,lo,la);p.age++;
        if(!w||p.age>VIDA||p.x<-L0||p.y<-L0||p.x>W+L0||p.y>H+L0){Object.assign(p,nueva(false));continue;}
        p.x+=w[0]*f;p.y-=w[1]*f;
        const al=Math.min(1,p.age/18,(VIDA-p.age)/18),L=L0*(.75+Math.min(.6,w[2]/60));
        flecha(x,p.x,p.y,Math.atan2(-w[1],w[0]),L,color(w[2]),al);}}
    if(V.fle)flechas(x);}
  V.raf=requestAnimationFrame(paso);
  /* flechas en cada punto de la rejilla, con la velocidad en km/h */
  function flechas(x){const g=V.g,H=g.H[V.h];if(!H)return;const W=cv.width,Hc=cv.height,L0=Math.max(18,Math.min(38,W/g.cols*.5));
    for(let j=0;j<g.filas;j++)for(let i=0;i<g.cols;i++){const k=j*g.cols+i,s=H.S[k];if(!s&&s!==0)continue;
      const px=W*i/(g.cols-1),py=Hc-Hc*j/(g.filas-1),ang=Math.atan2(-H.V[k],H.U[k]),L=L0*(.6+Math.min(.8,s/60));
      x.save();x.translate(px,py);x.rotate(ang);x.fillStyle=color(s);x.strokeStyle='rgba(0,0,0,.7)';x.lineWidth=1.5;
      x.beginPath();x.moveTo(L/2,0);x.lineTo(-L/2,-L*.3);x.lineTo(-L*.22,0);x.lineTo(-L/2,L*.3);x.closePath();x.fill();x.stroke();x.restore();
      x.font='800 13px system-ui';x.lineWidth=3;x.strokeStyle='rgba(0,0,0,.75)';x.fillStyle='#fff';x.strokeText(Math.round(s),px+L0*.45,py+L0*.55);x.fillText(Math.round(s),px+L0*.45,py+L0*.55);}}
}
window.viento3d=abrir;

/* ---------- por dónde se entra ---------- */
// 1) en el mapa de la portada: al pulsar la pestaña «Viento» se despliega para elegir «En el mapa» o «En 3D»
//    (1 dic. 2026, lo pidió Pedro; antes era un botón suelto «Ver en 3D» encima del mapa)
(function(){const mw=$('mtWrap'),bv=document.querySelector('.mtb[data-l="viento"]');if(!mw||!bv)return;
  if(!/▾/.test(bv.textContent))bv.textContent=bv.textContent.trim()+' ▾';
  const m=document.createElement('div');m.id='vt3Menu';
  m.style.cssText='display:none;position:absolute;z-index:8;background:var(--panel,#fff);border:1px solid var(--line,#ddd);border-radius:10px;overflow:hidden;min-width:170px;box-shadow:0 4px 14px rgba(0,0,0,.2)';
  const op=(t,f)=>{const b=document.createElement('button');b.className='btn';b.type='button';b.textContent=t;b.style.cssText='display:block;width:100%;border:0;border-radius:0;text-align:left';b.onclick=e=>{e.stopPropagation();m.style.display='none';f();};return b;};
  m.appendChild(op('En el mapa',()=>{}));m.appendChild(op('En 3D (satélite y relieve)',()=>abrir()));
  mw.appendChild(m);
  const sitio=()=>{const r=bv.getBoundingClientRect(),w=mw.getBoundingClientRect();m.style.left=Math.max(4,Math.min(r.left-w.left,w.width-174))+'px';m.style.top=(r.bottom-w.top+4)+'px';};
  bv.onclick=e=>{e.stopPropagation();const ya=m.style.display!=='none';if(typeof mtSetLayer==='function')mtSetLayer('viento');if(typeof mtDayMenu==='function')mtDayMenu(false);
    if(ya){m.style.display='none';return;}sitio();m.style.display='block';};
  document.addEventListener('click',e=>{if(!m.contains(e.target))m.style.display='none';});})();
// 2) en El tiempo, debajo de «Viento ahora»
function botonTiempo(){const a=$('tdAhora');if(!a||a.querySelector('.v3T'))return;const b=document.createElement('button');b.className='btn pri v3T';b.type='button';
  b.style.cssText='margin-top:10px;width:100%';b.textContent='Ver el viento en 3D entre los montes';
  b.onclick=()=>{const t=TOWNS[TOWN];abrir(t?[t[2],t[1]]:null);};a.appendChild(b);}
if(typeof tiempoRender==='function'){const _tr=tiempoRender;tiempoRender=function(){const r=_tr.apply(this,arguments);try{botonTiempo();}catch(e){}return r;};}
// el «atrás» del móvil y el cambio de pantalla lo cierran
const _at=window.basatinaAtras;if(typeof _at==='function')window.basatinaAtras=function(){if(V){V.cerrar();return true;}return _at.apply(this,arguments);};
const _st=showTab;showTab=function(){if(V)V.cerrar();return _st.apply(this,arguments);};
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
})();
