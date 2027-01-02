/* =====================================================================
   ✏️ DIBUJA TU RUTA y ⏺️ MIS SALIDAS (2 dic. 2026, Pedro: «adelante con todas»). En NA a Pie, arriba.
   - Dibuja tu ruta: tocas puntos en el mapa topográfico y el servidor de casa (Valhalla) traza el camino de
     verdad entre ellos (a pie o en bici), con distancia, desnivel, perfil y tiempo estimado. Se puede cerrar
     en círculo, exportar a GPX (para el reloj o para compartir) y guardar en «Mis salidas».
     2 ene. 2027 (Pedro: «es muy complicado dibujar una ruta»): se dibuja PASANDO EL DEDO por el mapa (con dos dedos
     se mueve). Manda el trazo: «pega» busca la senda que mejor lo sigue y, donde no hay senda en el mapa (o daría un
     rodeo), deja lo que dibujó el dedo, en naranja.
     «Punto a punto»: tocar = punto nuevo, arrastrar = moverlo, tocar uno (también el último, el rojo) = quitarlo, arrastrar el punto
     flojo de en medio de un tramo = desviar el camino por ahí. «Deshacer» deshace lo último, sea lo que sea.
     Arriba, buscador de sitios (gpsBuscar, de gps.js) y «Estoy aquí».
   - Mis salidas: grabar con el GPS el recorrido que haces. Al terminar, el servidor lo ajusta a los caminos
     reales (Valhalla trace_route) y le pone las alturas del terreno: distancia, desnivel y perfil.
     Se guarda en el propio móvil (localStorage «bnaSalidas»), con su GPX.
   Sin servidor de casa: el dibujo va en línea recta entre los puntos y sin alturas, y la grabación se guarda
   tal cual (sin ajustar a caminos). Sin conexión se puede grabar igual: se ajusta al volver a tener cobertura.
   Desde la APK 6.4 (código 44) graba Android (Grabacion.java) y se puede apagar la pantalla. Con APK anteriores,
   o si aún no hay permiso de ubicación, graba la pantalla: tiene que estar encendida con BasatiNA abierta
   (se pide al móvil que no la apague).
   Tiempo estimado (a pie): 1 h cada 4 km más 1 h cada 400 m de subida; en bici: 1 h cada 15 km más 1 h cada 500 m.
   ===================================================================== */
(function(){
const $=id=>document.getElementById(id);
const box=$('ruBox');if(!box||typeof NavMap!=='function')return;
const T=s=>typeof ruT==='function'?ruT(s):s;
const X=s=>String(s==null?'':s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const KLA=111320,KLO=la=>111320*Math.cos(la*Math.PI/180);
const dist=(a,b)=>Math.hypot((a[0]-b[0])*KLA,(a[1]-b[1])*KLO(a[0]));
const fKm=m=>(m/1000).toFixed(m<10000?2:1).replace('.',',')+' km';
const fH=h=>{const m=Math.round(h*60);return m<60?m+' min':Math.floor(m/60)+' h '+String(m%60).padStart(2,'0')+' min';};
const ls={get:(k,d)=>{try{const v=localStorage.getItem(k);return v==null?d:JSON.parse(v);}catch(e){return d;}},set:(k,v)=>{try{localStorage.setItem(k,JSON.stringify(v));return true;}catch(e){return false;}}};
async function casa(){try{return typeof keyGet==='function'?String((await keyGet('rutas_casa'))||'').trim().replace(/\/+$/,''):'';}catch(e){return '';}}
// pide a Valhalla: primero normal (POST); si el móvil lo corta (CORS), por el puente nativo de la app con GET ?json=…, como hace el GPS
async function pide(url,datos,ms){const ctl=window.AbortController?new AbortController():null,t=setTimeout(()=>ctl&&ctl.abort(),ms||15000);
  try{const r=await fetch(url,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(datos),signal:ctl&&ctl.signal});
    const j=await r.json().catch(()=>({}));if(!r.ok)throw Object.assign(new Error((j.error||'error '+r.status)),{http:1});return j;}
  catch(e){if(e.http||!window.AndroidNet||typeof netGet!=='function')throw e;
    const r=await netGet(url+'?json='+encodeURIComponent(JSON.stringify(datos)));let j=null;try{j=JSON.parse(r.body);}catch(x){}
    if(!j||(r.code&&r.code>=400))throw new Error((j&&j.error)||('error '+r.code));return j;}
  finally{clearTimeout(t);}}
function poly6(t){let i=0,la=0,lo=0;const P=[];while(i<t.length){let b,r=0,s=0;do{b=t.charCodeAt(i++)-63;r|=(b&31)<<s;s+=5;}while(b>=32);la+=r&1?~(r>>1):r>>1;
  r=0;s=0;do{b=t.charCodeAt(i++)-63;r|=(b&31)<<s;s+=5;}while(b>=32);lo+=r&1?~(r>>1):r>>1;P.push([la/1e6,lo/1e6]);}return P;}
const largo=L=>{let m=0;for(let i=1;i<L.length;i++)m+=dist(L[i-1],L[i]);return m;};
// subida y bajada (sin contar vaivenes de menos de 3 m, que son ruido del modelo del terreno)
function desnivel(A){let s=0,b=0,r=A[0];A.forEach(v=>{const d=v-r;if(d>=3){s+=d;r=v;}else if(d<=-3){b-=d;r=v;}});return {s,b,mx:Math.max(...A),mn:Math.min(...A)};}
// alturas cada 20 m a lo largo de una línea (servidor de casa)
async function alturas(base,L){if(!base||L.length<2)return null;
  try{const pts=L.length>800?L.filter((p,i)=>i%Math.ceil(L.length/800)===0||i===L.length-1):L;
    const j=await pide(base+'/height',{range:false,resample_distance:20,shape:pts.map(([la,lo])=>({lat:la,lon:lo}))},20000);
    const h=(j.height||[]).filter(v=>typeof v==='number');return h.length>2&&h.some(v=>v)?h:null;}catch(e){return null;}}
function perfil(cv,A,km){if(!cv)return;if(!A||A.length<3){cv.style.display='none';return;}cv.style.display='';
  const dp=window.devicePixelRatio||1,W=cv.clientWidth||300,H=90;cv.width=W*dp;cv.height=H*dp;const x=cv.getContext('2d');x.scale(dp,dp);
  const mx=Math.max(...A),mn=Math.min(...A),lo=mn-(mx-mn)*.1-1,hi=mx+(mx-mn)*.1+1,px=i=>i/(A.length-1)*W,py=v=>H-14-(v-lo)/(hi-lo)*(H-20);
  const g=x.createLinearGradient(0,0,0,H);g.addColorStop(0,'rgba(46,125,50,.55)');g.addColorStop(1,'rgba(46,125,50,.08)');
  x.beginPath();x.moveTo(0,H-14);A.forEach((v,i)=>x.lineTo(px(i),py(v)));x.lineTo(W,H-14);x.closePath();x.fillStyle=g;x.fill();
  x.beginPath();A.forEach((v,i)=>i?x.lineTo(px(i),py(v)):x.moveTo(0,py(v)));x.strokeStyle='#2e7d32';x.lineWidth=2;x.stroke();
  x.fillStyle='#555';x.font='11px system-ui';x.textAlign='left';x.fillText(Math.round(mn)+' m',2,H-2);x.textAlign='right';x.fillText(fKm(km),W-2,H-2);}
function resumen(km,A,modo,dur){const d=A&&A.length>2?desnivel(A):null,h=dur!=null?dur/3600:modo==='moto'?km/55000:modo==='bici'?km/15000+(d?d.s/500:0):km/4000+(d?d.s/400:0);
  return `<div class="mrTec" style="display:grid;grid-template-columns:repeat(4,1fr);gap:6px;text-align:center;margin:8px 0">
    <div><b>${fKm(km)}</b><br><small>${T('distancia')}</small></div><div><b>${d?'↗ '+Math.round(d.s)+' m':'—'}</b><br><small>${T('subida')}</small></div>
    <div><b>${d?'↘ '+Math.round(d.b)+' m':'—'}</b><br><small>${T('bajada')}</small></div><div><b>${fH(h)}</b><br><small>${dur!=null?T('tiempo'):T('estimado')}</small></div></div>`;}
function gpx(nombre,L,A){const x=s=>String(s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;'),n=L.length,
  e=i=>A&&A.length>1?`<ele>${Math.round(A[Math.round(i/(n-1)*(A.length-1))])}</ele>`:'';
  const g=`<?xml version="1.0" encoding="UTF-8"?>\n<gpx version="1.1" creator="BasatiNA (basatina.es)" xmlns="http://www.topografix.com/GPX/1/1">\n<metadata><name>${x(nombre)}</name></metadata>\n<trk><name>${x(nombre)}</name><trkseg>\n${L.map((q,i)=>`<trkpt lat="${q[0].toFixed(6)}" lon="${q[1].toFixed(6)}">${e(i)}</trkpt>`).join('\n')}\n</trkseg></trk>\n</gpx>\n`;
  const nom=String(nombre).normalize('NFD').replace(/[̀-ͯ]/g,'').toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'').slice(0,60)+'.gpx';
  if(window.AndroidNet&&window.AndroidNet.shareFile){window.AndroidNet.shareFile(nom,btoa(unescape(encodeURIComponent(g))),'application/gpx+xml');return;}
  const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([g],{type:'application/gpx+xml'}));a.download=nom;document.body.appendChild(a);a.click();setTimeout(()=>{URL.revokeObjectURL(a.href);a.remove();},1000);}
// reduce una línea a unos 1500 puntos como mucho (para guardarla en el móvil)
const aligera=L=>L.length<=1500?L:L.filter((p,i)=>i%Math.ceil(L.length/1500)===0||i===L.length-1);
const r6=L=>L.map(([a,b])=>[+a.toFixed(6),+b.toFixed(6)]);

/* ---------- pantalla propia (como la ficha de una ruta) ---------- */
const lista=$('ruLista');if(!lista)return;
// 8 dic. 2026 (Pedro): «Dibuja tu ruta» ocupa todo el ancho; «Mis salidas» se va a Mi diario (pestaña Salidas)
lista.insertAdjacentHTML('afterbegin',`<button class="btn" id="mrDib" style="width:100%;margin-bottom:8px;padding:12px;font-size:16px">✏️ ${T('Dibuja tu ruta')}</button>`);
box.insertAdjacentHTML('beforeend','<div id="mrBox" style="display:none"></div>');
const mr=$('mrBox');let MAP=null,SCROLL=0,HOST='rutas';
// la misma pantalla (grabar, mis salidas, su ficha) se enseña dentro de NA a Pie o dentro de Mi diario
const DI=$('t-diario');
document.head.insertAdjacentHTML('beforeend','<style>#mrMapW .maplibregl-canvas-container,#mrMapW canvas{touch-action:none!important}#mrDes:disabled{opacity:.45}#t-diario.mrAbierto #diSeg,#t-diario.mrAbierto #diListV,#t-diario.mrAbierto #diCalV,#t-diario.mrAbierto #diNotV,#t-diario.mrAbierto #diRutV,#t-diario.mrAbierto #diFicha,#t-diario.mrAbierto #diMrCard{display:none!important}</style>');
function anfitrion(h){HOST=h;if(h==='diario'&&DI){const seg=$('diSeg');if(mr.parentNode!==DI){if(seg)seg.after(mr);else DI.prepend(mr);}}else if(mr.parentNode!==box)box.appendChild(mr);}
// los botones de Mi diario tienen un estilo muy fuerte (retoques-28nov.js): se esconden desde el propio elemento
const segVe=v=>{const s=$('diSeg');if(s){if(v)s.style.removeProperty('display');else s.style.setProperty('display','none','important');}};
function abre(html){if(HOST==='diario'&&DI){DI.classList.add('mrAbierto');segVe(false);}try{MAP&&MAP.remove&&MAP.remove();}catch(e){}MAP=null;if(mr.style.display==='none')SCROLL=window.scrollY;lista.style.display='none';const f=$('ruFicha');if(f)f.style.display='none';mr.style.display='';mr.innerHTML=`<button class="btn" id="mrVolver" style="margin-bottom:8px">← ${(HOST==='diario'?T('Volver'):T('Volver a las rutas'))}</button>`+html;
  $('mrVolver').onclick=cierra;window.scrollTo(0,0);}
function cierra(){if(GR.on&&!confirm(T('Estás grabando una salida. ¿Salir de todos modos? (la grabación sigue guardada)')))return;
  try{MAP&&MAP.remove&&MAP.remove();}catch(e){}mr.style.display='none';mr.innerHTML='';MAP=null;lista.style.display='';if(DI)DI.classList.remove('mrAbierto');segVe(true);setTimeout(()=>window.scrollTo(0,SCROLL),20);}
function mapa(id,dibuja,toca,ini){const M=NavMap(id,dibuja,toca||(()=>{}));if(window.bnFondoChips)setTimeout(()=>bnFondoChips(M,id),0);else if(typeof RU_WMS!=='undefined')M.wms=RU_WMS.topo;
  if(ini&&ini.length>1){let s=90,n=-90,w=180,e=-180;ini.forEach(([a,b])=>{s=Math.min(s,a);n=Math.max(n,a);w=Math.min(w,b);e=Math.max(e,b);});setTimeout(()=>M.fit(s,n,w,e),30);}
  return M;}
function linea(x,P,L,col,w){if(!L||L.length<2)return;x.lineJoin=x.lineCap='round';[['rgba(255,255,255,.9)',w+3],[col,w]].forEach(([c,k])=>{x.strokeStyle=c;x.lineWidth=k;x.beginPath();L.forEach((q,i)=>{const [a,b]=P(q[0],q[1]);i?x.lineTo(a,b):x.moveTo(a,b);});x.stroke();});}
function marca(x,P,q,col,t){const [a,b]=P(q[0],q[1]);x.fillStyle=col;x.strokeStyle='#fff';x.lineWidth=2.5;x.beginPath();x.arc(a,b,9,0,7);x.fill();x.stroke();
  x.fillStyle='#fff';x.font='bold 10px system-ui';x.textAlign='center';x.textBaseline='middle';x.fillText(t,a,b+.5);x.textBaseline='alphabetic';}

/* ---------- 🗺️ mapa fluido para dibujar (MapLibre, por teselas) ----------
   El mapa de siempre (NavMap) pide al IGN una imagen entera nueva cada vez que se amplía o se mueve, y por eso
   va a tirones. Este va por teselas pequeñas (como Google Maps): se mueve suave, y las teselas salen de la caché
   del servidor de casa (/ign), así que la segunda vez que se ve una zona ya no se piden al IGN. */
function carga(src,esCss){return new Promise((ok,ko)=>{const e=document.createElement(esCss?'link':'script');if(esCss){e.rel='stylesheet';e.href=src;}else e.src=src;e.onload=ok;e.onerror=ko;document.head.appendChild(e);});}
const PNOA_Q='?service=WMTS&request=GetTile&version=1.0.0&format=image/jpeg&layer=OI.OrthoimageCoverage&style=default&tilematrixset=GoogleMapsCompatible&tilematrix={z}&tilerow={y}&tilecol={x}';
async function mapaDib(){const W=$('mrMapW');if(!W)return null;
  try{if(!window.maplibregl){await carga('maplibre-gl.css?v=5.24.1',1);await carga('maplibre-gl.js?v=5.24.1');}}catch(e){return null;}
  if(!window.maplibregl||!$('mrMapW'))return null;
  const base=await casa(),ign=base?base+'/ign':'https://www.ign.es';
  const topo=ign+'/wms-inspire/mapa-raster?SERVICE=WMS&VERSION=1.3.0&REQUEST=GetMap&LAYERS=mtn_rasterizado&STYLES=&CRS=EPSG:3857&BBOX={bbox-epsg-3857}&WIDTH=256&HEIGHT=256&FORMAT=image/jpeg';
  const vacio={type:'FeatureCollection',features:[]};
  let m;try{m=new maplibregl.Map({container:W,attributionControl:{compact:true},dragRotate:false,pitchWithRotate:false,maxZoom:18,minZoom:6,
    center:DB.pts.length?[DB.pts[0][1],DB.pts[0][0]]:[-1.64,42.82],zoom:DB.pts.length?13:9,
    style:{version:8,sources:{
        topo:{type:'raster',tiles:[topo],tileSize:256,maxzoom:17,attribution:'Mapa © IGN'},
        pnoa:{type:'raster',tiles:[ign+'/wmts/pnoa-ma'+PNOA_Q],tileSize:256,maxzoom:19,attribution:'Foto aérea © IGN (PNOA)'},
        ruta:{type:'geojson',data:vacio},trazo:{type:'geojson',data:vacio},med:{type:'geojson',data:vacio},pts:{type:'geojson',data:vacio}},
      layers:[{id:'topo',type:'raster',source:'topo'},{id:'pnoa',type:'raster',source:'pnoa',layout:{visibility:'none'}},
        {id:'rutaB',type:'line',source:'ruta',layout:{'line-join':'round','line-cap':'round'},paint:{'line-color':'#fff','line-width':8,'line-opacity':.9}},
        {id:'rutaL',type:'line',source:'ruta',layout:{'line-join':'round','line-cap':'round'},paint:{'line-color':['get','c'],'line-width':4.5}},
        {id:'trazo',type:'line',source:'trazo',layout:{'line-join':'round','line-cap':'round'},paint:{'line-color':'#1565c0','line-width':6,'line-opacity':.75}},
        {id:'med',type:'circle',source:'med',paint:{'circle-radius':6,'circle-color':'#fff','circle-opacity':.75,'circle-stroke-color':'#d32f2f','circle-stroke-width':1.5,'circle-stroke-opacity':.6}},
        {id:'pts',type:'circle',source:'pts',paint:{'circle-radius':['get','r'],'circle-color':['get','c'],'circle-stroke-color':['get','b'],'circle-stroke-width':2.5}}]}});}
  catch(e){return null;}
  m.touchZoomRotate.disableRotation();
  // botón mapa ↔ foto aérea
  const bt=document.createElement('button');bt.type='button';bt.className='btn';bt.style.cssText='position:absolute;right:8px;top:8px;z-index:2;min-height:44px;display:inline-flex;align-items:center;box-shadow:0 2px 8px rgba(0,0,0,.25)';
  let foto=false;const pon=()=>{bt.textContent=foto?'🗺️ '+T('Mapa'):'🛰️ '+T('Foto aérea');if(m.getLayer('pnoa'))m.setLayoutProperty('pnoa','visibility',foto?'visible':'none');};
  bt.onclick=()=>{foto=!foto;pon();};W.appendChild(bt);
  const M={draw:()=>{const r=m.getSource('ruta'),p=m.getSource('pts');if(!r||!p)return;const L=DB.L||DB.pts,c=DB.recta?'#ef6c00':'#d32f2f';
      const T=DB.L&&DB.tr?DB.tr:[{p:L}];   // en naranja, lo que va como lo dibujó el dedo (sin senda en el mapa)
      r.setData({type:'FeatureCollection',features:T.filter(t=>t.p.length>1).map(t=>({type:'Feature',properties:{c:t.libre?'#ef6c00':c},geometry:{type:'LineString',coordinates:t.p.map(([a,b])=>[b,a])}}))});
      const n=DB.pts.length,pm=DB.mano==='punto';
      p.setData({type:'FeatureCollection',features:DB.pts.map((q,i)=>({type:'Feature',
        properties:i===0?{c:'#2e9e4f',b:'#fff',r:10}:i===n-1?{c:'#d32f2f',b:'#fff',r:10}:{c:'#fff',b:'#d32f2f',r:7},geometry:{type:'Point',coordinates:[q[1],q[0]]}})).filter((x,i)=>pm||i===0||i===n-1)});
      m.getSource('med').setData({type:'FeatureCollection',features:pm?medios().map(({q})=>({type:'Feature',properties:{},geometry:{type:'Point',coordinates:[q[1],q[0]]}})):[]});}};
  // los puntos flojos de en medio de cada tramo (solo si el tramo se ve largo en la pantalla)
  const px=q=>m.project([q[1],q[0]]),lejos=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
  const medios=()=>DB.med.map((q,i)=>({q,i})).filter(({q,i})=>{if(!q||!DB.pts[i+1])return false;const c=px(q);return lejos(c,px(DB.pts[i]))>34&&lejos(c,px(DB.pts[i+1]))>34;});
  // qué punto hay debajo del dedo: {i} = punto de la ruta, {nuevo} = punto flojo del tramo i
  const bajo=(c,r)=>{let k=null,d=r;DB.pts.forEach((q,i)=>{const e=lejos(px(q),c);if(e<=d){d=e;k={i};}});if(k)return k;
    d=r*.8;medios().forEach(({q,i})=>{const e=lejos(px(q),c);if(e<=d){d=e;k={i:i+1,nuevo:1};}});return k;};
  const ll=c=>{const g=m.unproject([c.x,c.y]);return [g.lat,g.lng];};
  // --- el dedo: dibujar («Con el dedo») o arrastrar un punto («Punto a punto»). Se escucha antes que el mapa (captura).
  let G=null;const LIM=12,ROJO=55;   // LIM: ampliación mínima para dibujar con el dedo
  const sitio=e=>{const r=m.getCanvas().getBoundingClientRect(),t=e.touches?e.touches[0]:e;return {x:t.clientX-r.left,y:t.clientY-r.top};};
  const limpiaTrazo=()=>{const t=m.getSource('trazo');if(t)t.setData(vacio);};
  function baja(e){if(!m.getSource('trazo')||!(e.target.closest&&e.target.closest('.maplibregl-canvas-container')))return;
    if(e.touches&&e.touches.length>1){suelta(true);return;}if(e.button)return;
    if(DB.mano==='mover')return;   // un dedo mueve el mapa y no dibuja nada
    const c=sitio(e);
    if(DB.mano==='dedo'){if(m.getZoom()<LIM)return;
      // con la ruta empezada solo se dibuja desde el punto rojo; en otro sitio se mueve el mapa (antes unía el trazo nuevo con la ruta y salían líneas solas)
      const u=DB.pts[DB.pts.length-1];if(u&&lejos(px(u),c)>ROJO)return;G={t:'trazo',P:[c]};}
    else{const k=bajo(c,24);if(!k)return;G={t:'punto',k,c0:c,mov:false};}
    m.dragPan.disable();}
  function mueve(e){if(!G||(e.touches&&e.touches.length>1))return;const c=sitio(e);
    if(G.t==='trazo'){if(lejos(c,G.P[G.P.length-1])<3)return;G.P.push(c);
      m.getSource('trazo').setData({type:'Feature',properties:{},geometry:{type:'LineString',coordinates:G.P.map(q=>ll(q).reverse())}});return;}
    if(!G.mov){if(lejos(c,G.c0)<8)return;G.mov=true;paso();if(G.k.nuevo)DB.pts.splice(G.k.i,0,ll(c));{const s=DB.pts[G.k.i+1];if(s)s.length=Math.min(s.length,3);}clearTimeout(tTr);DB.n++;DB.L=null;DB.A=null;DB.med=[];DB.tr=null;}
    DB.pts[G.k.i]=ll(c);M.draw();}
  function suelta(nada){const g=G;if(!g)return;G=null;m.dragPan.enable();limpiaTrazo();
    if(g.t==='punto'){if(g.mov)traza();return;}
    if(nada===true)return;let l=0;for(let i=1;i<g.P.length;i++)l+=lejos(g.P[i-1],g.P[i]);if(l<16)return;   // un toque suelto: lo recoge «click»
    const mpp=78271.5*Math.cos(m.getCenter().lat*Math.PI/180)/Math.pow(2,m.getZoom()),rad=Math.round(Math.min(150,Math.max(10,16*mpp)));
    const Q=simplifica(g.P),ix=Q.map(q=>g.P.indexOf(q)),G2=g.P.map(ll),u=DB.pts[DB.pts.length-1],sigue=!!u;   // sigue desde donde lo dejó
    paso();Q.forEach((c,j)=>{if(!j){if(!sigue)DB.pts.push([...G2[0],rad]);return;}
      const D=G2.slice(ix[j-1],ix[j]+1);if(j===1&&sigue)D[0]=[u[0],u[1]];DB.pts.push([...G2[ix[j]],rad,D]);});traza();}
  W.addEventListener('touchstart',baja,{capture:true,passive:true});W.addEventListener('touchmove',mueve,{capture:true,passive:true});
  W.addEventListener('touchend',e=>{if(!e.touches.length)suelta();},{capture:true,passive:true});W.addEventListener('touchcancel',()=>suelta(true),{capture:true,passive:true});
  const rm=e=>mueve(e),ru=()=>suelta();W.addEventListener('mousedown',baja,true);window.addEventListener('mousemove',rm);window.addEventListener('mouseup',ru);
  M.remove=()=>{window.removeEventListener('mousemove',rm);window.removeEventListener('mouseup',ru);try{m.remove();}catch(e){}};
  M.va=(la,lo)=>m.jumpTo({center:[lo,la],zoom:Math.max(14,m.getZoom())});M.cerca=()=>m.getZoom()>=LIM;M.dedo=true;
  m.on('load',()=>{pon();M.draw();pista();});m.on('moveend',()=>{M.draw();pista();});
  m.on('click',e=>{if(DB.mano==='mover'||DB.mano==='dedo'&&(DB.pts.length||m.getZoom()<LIM))return;
    if(DB.mano==='punto'){const k=bajo(e.point,18),n=DB.pts.length;
      if(k&&!k.nuevo){if(k.i>0||n===1){paso();const [q]=DB.pts.splice(k.i,1),s=DB.pts[k.i];if(s&&s[3]){if(k.i&&q[3])s[3]=q[3].concat(s[3].slice(1));else s.length=3;}if(!k.i&&s)s.length=Math.min(s.length,3);traza();}return;}}
    paso();DB.pts.push([e.lngLat.lat,e.lngLat.lng]);traza();});
  if(DB.pts.length>1){let s=90,n=-90,w=180,e=-180;(DB.L||DB.pts).forEach(([a,b])=>{s=Math.min(s,a);n=Math.max(n,a);w=Math.min(w,b);e=Math.max(e,b);});m.fitBounds([[w,s],[e,n]],{padding:40,duration:0});}
  else if(!DB.pts.length)myPos().then(p=>{if(!DB.pts.length)m.jumpTo({center:[p.lo,p.la],zoom:14});}).catch(()=>{});
  return M;}

/* ---------- ✏️ DIBUJA TU RUTA ---------- */
// pts: [lat, lon] o [lat, lon, margen en metros, trazo del dedo desde el punto anterior]; tr: trozos {p, libre}; mano: 'mover' (al abrir: un dedo mueve el mapa; 2 ene. 2027, Pedro) | 'dedo' | 'punto'; med: mitad de cada tramo
const DB={pts:[],modo:'pie',L:null,A:null,km:0,recta:false,n:0,mano:'mover',hist:[],med:[],mide:false};
const paso=()=>{DB.hist.push(DB.pts.map(q=>q.slice()));if(DB.hist.length>60)DB.hist.shift();};
// de un trazo con el dedo (píxeles) a pocos puntos: se queda con las curvas y, en lo recto, uno cada 110 px como mucho
function simplifica(P){const dp=(A,tol)=>{if(A.length<3)return A;const a=A[0],b=A[A.length-1],l=Math.hypot(b.x-a.x,b.y-a.y);let k=0,d=0;
    for(let i=1;i<A.length-1;i++){const p=A[i],e=l<1?Math.hypot(p.x-a.x,p.y-a.y):Math.abs((b.x-a.x)*(a.y-p.y)-(a.x-p.x)*(b.y-a.y))/l;if(e>d){d=e;k=i;}}
    return d<=tol?[a,b]:dp(A.slice(0,k+1),tol).slice(0,-1).concat(dp(A.slice(k),tol));};
  let Q=P,t=14;do{Q=dp(P,t);t*=1.4;}while(Q.length>14);
  const R=[Q[0]];let ac=0,j=1;for(let i=1;i<P.length&&j<Q.length;i++){ac+=Math.hypot(P[i].x-P[i-1].x,P[i].y-P[i-1].y);
    if(P[i]===Q[j]){R.push(Q[j]);j++;ac=0;}else if(ac>=110){const s=Q[j];if(Math.hypot(s.x-P[i].x,s.y-P[i].y)>50){R.push(P[i]);ac=0;}}}
  return R;}
// la frase de ayuda de encima del mapa: dice solo lo que toca hacer ahora
function pista(){const el=$('mrPista');if(!el)return;const n=DB.pts.length;let t;
  if(DB.mano==='mover')t=!n?'Mueve el mapa hasta donde empieza la ruta y pulsa «Dibujar» o «Punto a punto».':'Mueve el mapa y pulsa «Dibujar» o «Punto a punto» para seguir la ruta.';
  else if(DB.mano==='dedo'&&MAP&&MAP.dedo)t=!MAP.cerca()?'Acércate más con dos dedos para empezar a dibujar.':n<2?'Pasa el dedo por donde va la ruta: se pega sola a las sendas. Para mover el mapa, pulsa «Mover».':'Sigue dibujando desde el punto rojo. Si arrastras en otro sitio, se mueve el mapa.';
  else t=!n?'Toca dónde empieza la ruta.':n<2?'Ahora toca por dónde sigue o dónde acaba.':MAP&&MAP.dedo?'Toca para seguir. Arrastra un punto para moverlo; tócalo para quitarlo.':'Toca para seguir.';
  el.textContent=T(t);}
async function dibuja(){DB.mano='mover';abre(`<div class="card"><b>✏️ ${T('Dibuja tu ruta')}</b>
  <div class="ruBtns" id="mrModo" style="margin:6px 0;grid-template-columns:repeat(${window.CRX&&CRX.ve()?3:2},1fr)"><button class="btn" data-m="pie">🚶 ${T('A pie')}</button><button class="btn" data-m="bici">🚲 ${T('En bici')}</button>${window.CRX&&CRX.ve()?`<button class="btn" data-m="moto">🏍️ ${T('En moto')}</button>`:''}</div>
  <div style="display:flex;gap:6px;margin:6px 0"><input id="mrQ" type="search" autocomplete="off" placeholder="${T('Busca un pueblo o un sitio')}" aria-label="${T('Busca un pueblo o un sitio')}" style="flex:1;min-width:0"><button class="btn" id="mrYo" style="white-space:nowrap">📍 ${T('Estoy aquí')}</button></div>
  <div id="mrSug"></div>
  <div class="ruBtns" id="mrMano" style="margin:6px 0;grid-template-columns:repeat(3,1fr)"><button class="btn" data-m="mover">${T('Mover')}</button><button class="btn" data-m="dedo">${T('Dibujar')}</button><button class="btn" data-m="punto">${T('Punto a punto')}</button></div>
  <div class="note" id="mrPista" role="status" style="margin:4px 0;min-height:2.7em"></div>
  <div id="mrMapW" style="position:relative;height:${Math.max(320,Math.round(innerHeight*.55))}px;border-radius:14px;overflow:hidden;background:#dfe6ec">
    <button type="button" class="btn" id="mrDes" style="position:absolute;left:8px;top:8px;z-index:3;min-height:44px;display:inline-flex;align-items:center;box-shadow:0 2px 8px rgba(0,0,0,.3)">↶ ${T('Deshacer')}</button></div>
  <button class="btn" id="mrCir" style="width:100%;margin-top:6px">⟳ ${T('Volver al inicio')}</button>
  <div id="mrRes"></div><canvas id="mrPerf" style="width:100%;height:90px;display:none"></canvas>
  <div class="ruBtns" style="margin-top:6px"><button class="btn" id="mrGpx">⬇️ GPX</button><button class="btn" id="mrGua">💾 ${T('Guardar en Mis salidas')}</button></div>
  <button class="btn" id="mrCom" style="width:100%;margin-top:6px;background:#1f5a22;border-color:#1f5a22;color:#fff;${window.CRX&&CRX.ve()?'':'display:none'}">🥾 ${T('Compartir esta ruta')}</button>
  <button class="btn" id="mrBor" style="width:100%;margin-top:6px">🗑️ ${T('Empezar de nuevo')}</button></div>`);
  const modo=()=>$('mrModo').querySelectorAll('button').forEach(b=>b.classList.toggle('on',b.dataset.m===DB.modo));modo();
  $('mrModo').onclick=e=>{const b=e.target.closest('button');if(!b)return;DB.modo=b.dataset.m;modo();traza();};
  const mano=()=>{$('mrMano').querySelectorAll('button').forEach(b=>b.classList.toggle('on',b.dataset.m===DB.mano));if(MAP)MAP.draw();pista();};mano();
  $('mrMano').onclick=e=>{const b=e.target.closest('button');if(b){DB.mano=b.dataset.m;mano();}};
  const va=(la,lo)=>{if(!MAP)return;if(MAP.va)MAP.va(la,lo);else{MAP.la=la;MAP.lo=lo;MAP.z=60;MAP.draw();MAP.base();}};
  $('mrYo').onclick=()=>myPos().then(p=>va(p.la,p.lo)).catch(()=>alert(T('No encuentro tu ubicación. Mira si la tienes encendida.')));
  // al entrar, el buscador queda justo debajo de la barra de arriba, para que se vea el mapa entero
  setTimeout(()=>{const q=$('mrQ');if(q)window.scrollTo(0,Math.max(0,q.getBoundingClientRect().top+window.scrollY-84));},60);
  let tQ=0,nQ=0;const quita=()=>{clearTimeout(tQ);nQ++;if($('mrSug'))$('mrSug').innerHTML='';};
  const busca=async()=>{const q=$('mrQ').value.trim(),n=++nQ;if(q.length<2||!window.gpsBuscar)return quita();let R=[];try{R=await gpsBuscar(q);}catch(e){}
    if(n!==nQ||!$('mrSug'))return;$('mrSug').innerHTML=R.length?R.slice(0,5).map((p,i)=>`<button type="button" class="btn" data-i="${i}" style="display:block;width:100%;text-align:left;margin-bottom:4px">📍 ${X(p.n)}${p.sub?` <small>${X(p.sub)}</small>`:''}</button>`).join(''):`<div class="note">${T('No encuentro ese sitio.')}</div>`;
    $('mrSug').querySelectorAll('button').forEach(b=>b.onclick=()=>{const p=R[+b.dataset.i];quita();$('mrQ').value=p.n;$('mrQ').blur();va(p.pt[0],p.pt[1]);});};
  $('mrQ').oninput=()=>{clearTimeout(tQ);tQ=setTimeout(busca,400);};$('mrQ').onkeydown=e=>{if(e.key==='Enter'){e.preventDefault();clearTimeout(tQ);busca();}};
  MAP=await mapaDib();
  if(!MAP&&$('mrMapW')){DB.mano='punto';$('mrMano').style.display='none';}
  if(!MAP&&$('mrMapW')){   // sin MapLibre: el mapa de siempre (más lento)
    const W=$('mrMapW');W.insertAdjacentHTML('afterbegin',`<canvas id="mrMapa" class="amMap" height="${W.clientHeight}" data-h="${W.clientHeight}" style="touch-action:none"></canvas>`);W.style.height='';
    MAP=mapa('mrMapa',(x,P)=>{linea(x,P,DB.L||DB.pts,DB.recta?'#ef6c00':'#d32f2f',4);
      DB.pts.forEach((q,i)=>{if(i&&i<DB.pts.length-1){const [a,b]=P(q[0],q[1]);x.fillStyle='#fff';x.strokeStyle='#d32f2f';x.lineWidth=2;x.beginPath();x.arc(a,b,5,0,7);x.fill();x.stroke();}});
      if(DB.pts.length)marca(x,P,DB.pts[0],'#2e9e4f','S');if(DB.pts.length>1)marca(x,P,DB.pts[DB.pts.length-1],'#d32f2f','F');},
    (px,py,M)=>{const b=M.box();paso();DB.pts.push([b.n-(b.n-b.s)*py/b.H,b.w+(b.e-b.w)*px/b.W]);traza();},DB.L||DB.pts);
    if(!DB.pts.length){try{const p=await myPos();MAP.la=p.la;MAP.lo=p.lo;MAP.z=60;MAP.draw();MAP.base();}catch(e){MAP.la=42.82;MAP.lo=-1.64;MAP.z=8;MAP.draw();MAP.base();}}}
  $('mrDes').onclick=()=>{if(!DB.hist.length)return;DB.pts=DB.hist.pop();traza();};
  $('mrCir').onclick=()=>{if(DB.pts.length>1){paso();DB.pts.push(DB.pts[0].slice(0,2));traza();}};
  $('mrBor').onclick=()=>{if(DB.pts.length&&!confirm(T('¿Borrar la ruta dibujada?')))return;paso();Object.assign(DB,{pts:[],L:null,A:null,tr:null,km:0});traza();};
  // 28 dic. 2026: pasa la ruta a «Comparte tu ruta» (comparte-ruta.js)
  $('mrCom').onclick=()=>{if(DB.pts.length<2)return alert(T('Primero dibuja la ruta en el mapa.'));if(!DB.L&&!DB.recta)return alert(T('Espera un momento: se está trazando el camino.'));
    CRX.desde({n:'',tipo:'dibujada',modo:DB.modo,recta:DB.recta,lin:r6(aligera(DB.L||DB.pts)),alt:DB.A?DB.A.map(Math.round):null,km:DB.km});};
  const falta=()=>{if(DB.pts.length<2){alert(T('Primero dibuja la ruta en el mapa.'));return true;}if(DB.mide){alert(T('Espera un momento: se está trazando el camino.'));return true;}return false;};
  $('mrGpx').onclick=()=>{if(falta())return;gpx(T('Mi ruta')+' '+new Date().toLocaleDateString('es-ES'),DB.L||DB.pts,DB.A);};
  $('mrGua').onclick=()=>{if(falta())return;const n=prompt(T('Nombre de la ruta'),T('Mi ruta')+' '+new Date().toLocaleDateString('es-ES'));if(n==null)return;
    guarda({n:n.trim()||T('Mi ruta'),tipo:'dibujada',modo:DB.modo,recta:DB.recta,lin:r6(aligera(DB.L||DB.pts)),alt:DB.A?DB.A.map(Math.round):null,km:DB.km});salidas();};
  pinta();}
let tTr=0;
const mitad=p=>{let m=largo(p)/2;for(let i=1;i<p.length;i++){const d=dist(p[i-1],p[i]);if(d>=m){const f=d?m/d:0;return [p[i-1][0]+(p[i][0]-p[i-1][0])*f,p[i-1][1]+(p[i][1]-p[i-1][1])*f];}m-=d;}return p[p.length-1];};
const medio=m=>m==='bici'?{costing:'bicycle',costing_options:{bicycle:{bicycle_type:'Mountain',use_roads:.2}}}:m==='moto'?{costing:'auto',costing_options:{auto:{use_highways:.2,use_tolls:0,use_tracks:0}}}:{costing:'pedestrian',costing_options:{pedestrian:{use_tracks:1}}};
// pide los tramos entre puntos al servidor, de 40 en 40
async function tramos(base,P,modo){const R=[];for(let i=0;i<P.length-1;i+=39){
    const j=await pide(base+'/route',{locations:P.slice(i,i+40).map(([la,lo])=>({lat:la,lon:lo,type:'break'})),...medio(modo),elevation_interval:20,units:'kilometers'});
    ((j.trip&&j.trip.legs)||[]).forEach(g=>R.push({p:poly6(g.shape||''),e:g.elevation}));}
  return R;}
// distancia de un punto a una línea
function aLinea(q,D){const kx=KLO(q[0]);let m=1e9;for(let i=1;i<D.length;i++){const ax=(D[i-1][1]-q[1])*kx,ay=(D[i-1][0]-q[0])*KLA,bx=(D[i][1]-q[1])*kx-ax,by=(D[i][0]-q[0])*KLA-ay,l=bx*bx+by*by,t=l?Math.max(0,Math.min(1,-(ax*bx+ay*by)/l)):0;m=Math.min(m,Math.hypot(ax+bx*t,ay+by*t));}return D.length>1?m:dist(q,D[0]);}
// quita el temblor del dedo (tolerancia en metros)
function alisa(D,tol){if(D.length<3)return D;let k=0,d=0;for(let i=1;i<D.length-1;i++){const e=aLinea(D[i],[D[0],D[D.length-1]]);if(e>d){d=e;k=i;}}
  return d<=tol?[D[0],D[D.length-1]]:alisa(D.slice(0,k+1),tol).slice(0,-1).concat(alisa(D.slice(k),tol));}
/* 🧲 PEGA EL TRAZO A LAS SENDAS (2 ene. 2027, Pedro: «te coge caminos mal»)
   1. Se ponen muestras a lo largo del trazo y se pregunta qué sendas hay cerca de cada una (/locate).
   2. Se pide cuánto hay por camino entre las de una muestra y la siguiente (/sources_to_targets).
   3. Se elige la cadena más barata: cerca del dedo y con tantos metros como el trazo. Un rodeo sale caro, y entonces
      gana «libre»: ese trozo se queda como se dibujó.
   Devuelve trozos {p, libre}. */
async function pega(base,D0,r,modo){const D=[D0[0]];for(let i=1;i<D0.length;i++){const a=D0[i-1],b=D0[i],n=Math.max(1,Math.ceil(dist(a,b)/(r*.4)));for(let k=1;k<=n;k++)D.push([a[0]+(b[0]-a[0])*k/n,a[1]+(b[1]-a[1])*k/n]);}
  const total=largo(D),paso1=Math.max(r*1.2,total/80),S=[0];let ac=0;for(let i=1;i<D.length;i++){ac+=dist(D[i-1],D[i]);if(ac>=paso1){S.push(i);ac=0;}}
  if(S[S.length-1]!==D.length-1){if(S.length>1&&ac<paso1*.4)S.pop();S.push(D.length-1);}
  const cos=medio(modo),J=await pide(base+'/locate',{locations:S.map(i=>({lat:D[i][0],lon:D[i][1],radius:Math.round(r)})),...cos,verbose:false},15000);
  const C=S.map((i,k)=>{const o=[];((J[k]&&J[k].edges)||[]).map(e=>({q:[e.correlated_lat,e.correlated_lon]})).filter(c=>isFinite(c.q[0])).forEach(c=>{c.d=dist(c.q,D[i]);if(c.d<=r*1.5)o.push(c);});
    o.sort((a,b)=>a.d-b.d);const R=[];o.forEach(c=>{if(R.length<4&&!R.some(x=>dist(x.q,c.q)<12))R.push(c);});return R;});
  // metros por camino entre las sendas de cada muestra y las de la siguiente (en grupos que caben en una petición)
  const M=[],pet=[];for(let i=0;i<S.length-1;){let j=i,na=0,nb=0;while(j<S.length-1&&na+C[j].length<=40&&nb+C[j+1].length<=40&&j-i<11){na+=C[j].length;nb+=C[j+1].length;j++;}
    const de=[],a=[];for(let k=i;k<j;k++){C[k].forEach((c,x)=>de.push([k,x,c.q]));C[k+1].forEach((c,x)=>a.push([k,x,c.q]));M[k]=C[k].map(()=>[]);}
    if(de.length&&a.length)pet.push(pide(base+'/sources_to_targets',{sources:de.map(([,,q])=>({lat:q[0],lon:q[1]})),targets:a.map(([,,q])=>({lat:q[0],lon:q[1]})),...cos,units:'kilometers'},20000).then(R=>{
      const F=R.sources_to_targets||[];de.forEach(([k,x],u)=>a.forEach(([k2,y],v)=>{const c=Array.isArray(F[u])&&F[u][v];if(k===k2&&c&&c.distance!=null)M[k][x][y]=c.distance*1000;}));}));i=j;}
  await Promise.all(pet);
  // la cadena más barata. El último estado de cada muestra es «libre» (el propio trazo). via: 1 por camino, 0 libre
  const sg=r*.55,LB=2.2,em=(k,x)=>x<C[k].length?.5*(C[k][x].d/sg)**2:LB,tam=S.slice(1).map((i,k)=>largo(D.slice(S[k],i+1)));
  let V=[...C[0].map((c,x)=>em(0,x)),LB];const B=[];
  for(let k=1;k<S.length;k++){const N=[],bk=[];for(let y=0;y<=C[k].length;y++){let m=1e18,w=null;for(let x=0;x<V.length;x++){const on=x<C[k-1].length,on2=y<C[k].length;let t=on&&on2?4:on||on2?1.6:0,v=0;
        if(on&&on2){const d=M[k-1][x]&&M[k-1][x][y];if(d!=null){const z=Math.abs(d-tam[k-1])/r;if(z<t){t=z;v=1;}}}
        if(V[x]+t<m){m=V[x]+t;w=[x,v];}}N.push(m+em(k,y));bk.push(w);}V=N;B.push(bk);}
  const E=[];let y=V.indexOf(Math.min(...V));for(let k=S.length-1;k>=0;k--){E[k]={k,y,q:y<C[k].length?C[k][y].q:D[S[k]]};if(k){const w=B[k-1][y];E[k].v=w[1];y=w[0];}}
  // trozos: los de camino se piden juntos; los libres salen del trazo
  const T=[],mano=(a,b)=>{const p=alisa([E[a].q,...D.slice(S[a]+1,S[b]),E[b].q],r*.12),u=T[T.length-1];if(u&&u.libre)u.p=u.p.concat(p.slice(1));else T.push({p,libre:true});};
  for(let i=0;i<E.length-1;){if(!E[i+1].v){mano(i,i+1);i++;continue;}let j=i+1;while(j<E.length-1&&E[j+1].v)j++;
    const R=await tramos(base,E.slice(i,j+1).map(e=>e.q),modo);
    for(let k=i;k<j;k++){let p=R[k-i]&&R[k-i].p;if(!p||!p.length){mano(k,k+1);continue;}if(p.length<2)continue;
      if(p.some(q=>aLinea(q,D)>r*2.2)){mano(k,k+1);continue;}   // se va lejos de lo dibujado
      const u=T[T.length-1];if(!u||u.libre){T.push({p:p.slice()});continue;}
      let n=1,m=0;while(n<p.length&&n<u.p.length&&dist(u.p[u.p.length-1-n],p[n])<3){m+=dist(p[n-1],p[n]);n++;}   // pico: entra y sale por el mismo sitio
      if(n>1&&m<=r*2.5)u.p=u.p.slice(0,u.p.length-n+1);else n=1;u.p=u.p.concat(p.slice(n));}
    i=j;}
  return T.filter(t=>t.p.length>1);}
const PEG=new Map();   // trazos ya pegados: al seguir dibujando no se vuelven a pedir
// la ruta entera: los tramos del dedo se pegan juntos y los de tocar se piden de punto a punto
async function calcula(base,P,modo){const T=[];let A=[],solo=true;const fin=()=>{const u=T[T.length-1];return u?u.p[u.p.length-1]:null;};
  for(let i=1;i<P.length;){let j=i;if(P[i][3]){solo=false;while(j<P.length&&P[j][3])j++;
      const D=[];for(let k=i;k<j;k++)D.push(...P[k][3].slice(k>i?1:0));const rr=Math.max(20,Math.min(...P.slice(i,j).map(q=>q[2]||60)));
      const K=modo+rr+JSON.stringify(D);let R=PEG.get(K);if(!R){R=await pega(base,D,rr,modo);PEG.set(K,R);if(PEG.size>12)PEG.delete(PEG.keys().next().value);}
      R.forEach(t=>T.push({...t,p:t.p.slice()}));}
    else{while(j<P.length&&!P[j][3])j++;const Q=P.slice(i-1,j).map(q=>q.slice(0,2));if(i>1&&fin())Q[0]=fin();
      const R=await tramos(base,Q,modo);let p=[];R.forEach(g=>{p=p.concat(p.length?g.p.slice(1):g.p);if(g.e)A=A.concat(A.length?g.e.slice(1):g.e);});if(p.length>1)T.push({p});}
    i=j;}
  let L=[];T.forEach(t=>{if(L.length&&dist(L[L.length-1],t.p[0])>1)t.p.unshift(L[L.length-1]);L=L.concat(L.length?t.p.slice(1):t.p);});
  return {T,L,A:solo?A:await alturas(base,L)};}
function traza(){clearTimeout(tTr);const n=++DB.n;DB.L=null;DB.A=null;DB.tr=null;DB.med=[];DB.err='';DB.recta=false;DB.km=largo(DB.pts);DB.mide=DB.pts.length>1;pinta();if(DB.pts.length<2)return;
  tTr=setTimeout(async()=>{const P=DB.pts.map(q=>q.slice()),base=await casa();if(n!==DB.n)return;
    const mit=L=>P.slice(1).map((q,i)=>{const c=mitad(q[3]||[P[i],q]);if(!L)return c;let m=1e9,o=c;L.forEach(z=>{const d=dist(z,c);if(d<m){m=d;o=z;}});return o;});
    // sin servidor: lo que se dibujó con el dedo, tal cual
    const recto=e=>{DB.recta=true;DB.mide=false;DB.err=e||'';if(P.some(q=>q[3])){DB.L=[P[0].slice(0,2)];P.slice(1).forEach(q=>DB.L.push(...(q[3]?alisa(q[3],(q[2]||60)*.12).slice(1):[q.slice(0,2)])));DB.km=largo(DB.L);}DB.med=mit();pinta();};
    if(!base)return recto();
    try{const {T,L,A}=await calcula(base,P,DB.modo);if(n!==DB.n)return;if(L.length<2)return recto();
      DB.L=L;DB.tr=T;DB.A=A&&A.filter(v=>typeof v==='number').length>2?A:null;DB.km=largo(L);DB.mide=false;DB.med=mit(L);}
    catch(e){if(n===DB.n)recto(String(e&&e.message||e).slice(0,120));return;}
    pinta();},250);}
function pinta(){if(MAP)MAP.draw();pista();const bd=$('mrDes');if(bd)bd.disabled=!DB.hist.length;const r=$('mrRes');if(!r)return;
  if(DB.pts.length<2){r.innerHTML=`<div class="note" style="margin-top:6px">${T('Aquí saldrán los kilómetros y el desnivel.')}</div>`;perfil($('mrPerf'),null);return;}
  if(DB.mide){r.innerHTML=`<div class="note" style="margin-top:6px">${T('Buscando el camino…')}</div>`;perfil($('mrPerf'),null);return;}
  r.innerHTML=resumen(DB.km,DB.A,DB.modo)+(DB.recta?`<div class="note">⚠️ ${T('Sin el servidor de rutas: va en línea recta entre los puntos y sin alturas.')}${DB.err?' ('+DB.err.replace(/</g,'&lt;')+')':''}</div>`:'')+(DB.tr&&DB.tr.some(t=>t.libre)?`<div class="note"><b style="color:#ef6c00">━</b> ${T('En naranja: ahí el mapa no tiene camino y va como lo has dibujado.')}</div>`:'');
  perfil($('mrPerf'),DB.A,DB.km);}

/* ---------- ⏺️ MIS SALIDAS (grabar) ---------- */
const GR={on:false,id:null,L:ls.get('bnaSalidaActiva',null),wl:null,t0:0,tick:0};
function guarda(s){const S=ls.get('bnaSalidas',[]);s.id=s.id||Date.now();s.f=s.f||Date.now();S.unshift(s);
  if(!ls.set('bnaSalidas',S.slice(0,60))){alert(T('No queda sitio en el móvil para más salidas: borra alguna.'));return false;}return true;}
async function despierto(on){try{if(on&&navigator.wakeLock)GR.wl=await navigator.wakeLock.request('screen');else if(!on&&GR.wl){GR.wl.release();GR.wl=null;}}catch(e){}}
/* ⏺️ APK 6.4 (7 dic. 2026): si la app lo trae, graba Android (Grabacion.java), que sigue con la pantalla apagada.
   La pantalla solo va leyendo los puntos nuevos (GR.L.nb = cuántos ha leído ya) cada 2 segundos y al volver a la app. */
// OJO: en la APK 6.4 las funciones de grabar quedaron en el puente «AndroidVoz» (no en «AndroidNet»): se busca en los dos
const GB=()=>{try{if(typeof APP==='undefined'||!APP)return null;for(const o of [window.AndroidNet,window.AndroidVoz])if(o&&typeof o.grabaInicia==='function')return o;}catch(e){}return null;};
const NATG=()=>!!GB();
function leeNat(){try{const A=JSON.parse(GB().grabaPuntos(GR.L.nb||0)||'[]');if(!A.length)return;GR.L.nb=(GR.L.nb||0)+A.length;
  const P=GR.L.pts;A.forEach(q=>{const u=P[P.length-1];if(!u||dist(u,q)>=6)P.push([+(+q[0]).toFixed(6),+(+q[1]).toFixed(6),+q[2]]);});
  ls.set('bnaSalidaActiva',GR.L);vivo();}catch(e){}}
function nativo(){GR.nat=true;clearInterval(GR.poll);GR.poll=setInterval(leeNat,2000);leeNat();}
// si la app se cerró mientras Android seguía grabando, al volver a abrirla se retoma sola
try{if(NATG()&&GB().grabando()&&GR.L){GR.on=true;nativo();setTimeout(()=>{clearInterval(GR.tick);GR.tick=setInterval(vivo,1000);},0);}}catch(e){}
document.addEventListener('visibilitychange',()=>{if(!document.hidden&&GR.nat)leeNat();});
function empieza(){if(!navigator.geolocation&&!NATG())return alert(T('Este móvil no deja usar la ubicación'));
  GR.L=GR.L&&GR.L.pts&&GR.L.pts.length?GR.L:{t0:Date.now(),pts:[]};GR.on=true;
  // 7 dic. 2026: sin permiso de notificaciones Android graba igual, pero esconde el aviso fijo «Grabando tu salida»
  if(NATG()){try{if(window.AndroidNet.notifOk&&!window.AndroidNet.notifOk()&&confirm(T('Para que veas el aviso de que BasatiNA está grabando, permite las notificaciones. ¿Abro el ajuste? (la grabación empieza igual)'))&&window.AndroidNet.ajustesNotif)window.AndroidNet.ajustesNotif();}catch(e){}}
  if(NATG()){try{GB().grabaBorra();GR.L.nb=0;if(GB().grabaInicia()){nativo();clearInterval(GR.tick);GR.tick=setInterval(vivo,1000);salidas();return;}}catch(e){}}
  GR.nat=false;despierto(true);   // sin la app 6.4 (o sin permiso todavía): graba la pantalla, como antes
  GR.id=navigator.geolocation.watchPosition(p=>{const c=p.coords;if(c.accuracy>35)return;const q=[c.latitude,c.longitude],P=GR.L.pts,u=P[P.length-1];
      if(!u||dist(u,q)>=6){P.push([+q[0].toFixed(6),+q[1].toFixed(6),Date.now()]);if(P.length%5===0)ls.set('bnaSalidaActiva',GR.L);vivo();}},
    e=>{const v=$('mrVivo');if(v)v.innerHTML=`<div class="note">📍 ${X(e.message)}</div>`;},{enableHighAccuracy:true,maximumAge:3000,timeout:30000});
  clearInterval(GR.tick);GR.tick=setInterval(vivo,1000);salidas();}
async function termina(){if(GR.nat){leeNat();clearInterval(GR.poll);try{GB().grabaPara();GB().grabaBorra();}catch(e){}GR.nat=false;if(GR.L)GR.L.nb=0;}
  if(GR.id!=null)navigator.geolocation.clearWatch(GR.id);GR.id=null;GR.on=false;clearInterval(GR.tick);despierto(false);
  const P=(GR.L&&GR.L.pts)||[];if(P.length<3){GR.L=null;ls.set('bnaSalidaActiva',null);salidas();return alert(T('La salida es demasiado corta para guardarla.'));}
  const n=prompt(T('Nombre de la salida'),T('Salida')+' '+new Date(GR.L.t0).toLocaleDateString('es-ES'));
  const s={n:(n||'').trim()||T('Salida'),tipo:'grabada',modo:'pie',crudo:P.map(p=>[p[0],p[1]]),lin:r6(aligera(P.map(p=>[p[0],p[1]]))),km:largo(P),dur:Math.round((P[P.length-1][2]-P[0][2])/1000),f:GR.L.t0,ajustada:false};
  if(!guarda(s))return salidas();
  GR.L=null;ls.set('bnaSalidaActiva',null);
  const b=$('mrGr');if(b){b.disabled=true;b.textContent=T('Guardando la salida…');}
  await ajusta(s.id);if(mr.style.display==='none')return;
  // 2 ene. 2027 (Pedro): al terminar se ve la salida y se pregunta si la quiere compartir
  if(window.CRX&&CRX.ve()&&largo(s.lin)>=1400){await ficha(s.id,true);window.scrollTo(0,0);}else salidas();}
// ajustar a los caminos y poner alturas (si hay servidor y conexión; si no, se reintenta al abrir la salida)
async function ajusta(id){const S=ls.get('bnaSalidas',[]),s=S.find(x=>x.id===id);if(!s||s.ajustada)return;const base=await casa();if(!base)return;
  const C=s.crudo||s.lin;let L=null;
  try{const pts=C.length>1500?C.filter((p,i)=>i%Math.ceil(C.length/1500)===0||i===C.length-1):C;
    const j=await pide(base+'/trace_route',{shape:pts.map(([la,lo])=>({lat:la,lon:lo})),costing:'pedestrian',shape_match:'map_snap'},30000);
    const legs=(j.trip&&j.trip.legs)||[];L=[];legs.forEach(g=>{const p=poly6(g.shape||'');L=L.concat(L.length?p.slice(1):p);});
    if(L.length<2||largo(L)>largo(C)*1.6||largo(L)<largo(C)*.5)L=null;}catch(e){L=null;}   // si el ajuste sale raro, se queda la grabación tal cual
  const lin=L||C,A=await alturas(base,lin);if(!A&&!L)return;
  Object.assign(s,{lin:r6(aligera(lin)),alt:A?A.map(Math.round):s.alt,km:largo(lin),ajustada:!!A,caminos:!!L});delete s.crudo;ls.set('bnaSalidas',S);}
function vivo(){const v=$('mrVivo');if(!v||!GR.L)return;const P=GR.L.pts,km=largo(P),s=Math.round((Date.now()-GR.L.t0)/1000);
  v.innerHTML=`<div class="mrTec" style="display:grid;grid-template-columns:repeat(3,1fr);gap:6px;text-align:center;margin:8px 0"><div><b>${fKm(km)}</b><br><small>${T('distancia')}</small></div><div><b>${fH(s/3600)}</b><br><small>${T('tiempo')}</small></div><div><b>${P.length}</b><br><small>${T('puntos')}</small></div></div>`;
  if(MAP){MAP.draw();}}
function salidas(){const S=ls.get('bnaSalidas',[]),grab=GR.on||(GR.L&&GR.L.pts&&GR.L.pts.length);
  abre(`<div class="card"><b>⏺️ ${T('Grabar una salida')}</b>
    <div class="note" style="margin:4px 0">${NATG()?T('Graba con el GPS el recorrido que haces. Al terminar se ajusta a los caminos y se le ponen las alturas. Puedes apagar la pantalla y guardar el móvil: sigue grabando.'):T('Graba con el GPS el recorrido que haces. Al terminar se ajusta a los caminos y se le ponen las alturas. Mientras grabas, deja la pantalla encendida con BasatiNA abierta.')}</div>
    ${grab?`<div id="mrVivo"></div><canvas id="mrMapa" class="amMap" style="height:260px"></canvas>`:''}
    <button class="btn" id="mrGr" style="width:100%;margin-top:6px;${GR.on?'background:#d32f2f;border-color:#d32f2f;color:#fff':'background:#2e7d32;border-color:#2e7d32;color:#fff'}">${GR.on?'⏹️ '+T('Terminar y guardar'):grab?'▶️ '+T('Seguir grabando'):'⏺️ '+T('Empezar a grabar')}</button></div>
  <div class="card"><b>📒 ${T('Mis salidas')}</b>${S.length?S.map(s=>`<div class="mrS" data-id="${s.id}" style="display:flex;justify-content:space-between;gap:8px;padding:8px 0;border-top:1px solid var(--line);cursor:pointer">
      <span>${s.tipo==='dibujada'?'✏️':'🥾'} <b>${X(s.n)}</b><br><small>${new Date(s.f).toLocaleDateString('es-ES')}${s.tipo==='grabada'&&!s.ajustada?' · '+T('sin ajustar'):''}</small></span>
      <span style="text-align:right;white-space:nowrap">${fKm(s.km)}${s.alt&&s.alt.length>2?'<br><small>↗ '+Math.round(desnivel(s.alt).s)+' m</small>':''}</span></div>`).join('')
    :`<div class="note" style="margin-top:6px">${T('Aún no tienes salidas. Graba una o dibuja una ruta y guárdala.')}</div>`}</div>`);
  $('mrGr').onclick=()=>GR.on?termina():empieza();
  if(grab){MAP=mapa('mrMapa',(x,P)=>{const L=(GR.L&&GR.L.pts)||[];linea(x,P,L,'#1e88e5',4);if(L.length){marca(x,P,L[0],'#2e9e4f','S');const u=L[L.length-1],[a,b]=P(u[0],u[1]);
      x.fillStyle='#1e88e5';x.strokeStyle='#fff';x.lineWidth=3;x.beginPath();x.arc(a,b,7,0,7);x.fill();x.stroke();}});
    const L=GR.L.pts;if(L.length){MAP.la=L[L.length-1][0];MAP.lo=L[L.length-1][1];MAP.z=80;MAP.draw();MAP.base();}else{MAP.z=8;MAP.draw();MAP.base();}vivo();}
  mr.querySelectorAll('.mrS').forEach(d=>d.onclick=()=>ficha(+d.dataset.id));}
async function ficha(id,nueva){let S=ls.get('bnaSalidas',[]),s=S.find(x=>x.id===id);if(!s)return;
  if(s.tipo==='grabada'&&!s.ajustada){await ajusta(id);S=ls.get('bnaSalidas',[]);s=S.find(x=>x.id===id)||s;}
  const pre=nueva?`<div class="card" id="mrPre" style="border:2px solid #1f5a22"><b style="font-size:19px">${T('¿Quieres compartir esta ruta?')}</b>
    <div class="note" style="margin:6px 0 10px;line-height:1.5">${T('Ya está guardada en tu móvil. Si la compartes, otras personas podrán hacerla. Dinos cómo has ido:')}</div>
    <div style="display:grid;grid-template-columns:repeat(3,1fr);gap:8px">${[['pie','A pie'],['bici','En bici'],['moto','En moto']].map(([k,t])=>`<button class="btn" data-c="${k}" style="min-height:52px;background:#1f5a22;border-color:#1f5a22;color:#fff;font-weight:800">${T(t)}</button>`).join('')}</div>
    <button class="btn" id="mrNoC" style="width:100%;margin-top:8px;min-height:46px">${T('No, solo para mí')}</button></div>`:'';
  abre(pre+`<div class="card"><b>${s.tipo==='dibujada'?'✏️':'🥾'} ${X(s.n)}</b><div class="note">${new Date(s.f).toLocaleString('es-ES',{dateStyle:'long',timeStyle:'short'})}${s.tipo==='grabada'?(s.caminos?' · '+T('ajustada a los caminos'):s.ajustada?'':' · '+T('sin ajustar (falta conexión o servidor)')):''}</div>
    <canvas id="mrMapa" class="amMap" style="height:300px;margin-top:6px"></canvas>${resumen(s.km,s.alt,s.modo,s.dur)}<canvas id="mrPerf" style="width:100%;height:90px;display:none"></canvas>
    <button class="btn" id="mr3d" style="width:100%;margin-top:6px;background:#1f3b57;border-color:#1f3b57;color:#fff;${window.vista3D?'':'display:none'}">🏔️ ${T('Ver en 3D')}</button>
    <div class="ruBtns" style="margin-top:6px"><button class="btn" id="mrGpx">⬇️ GPX</button><button class="btn" id="mrBorS">🗑️ ${T('Borrar')}</button></div>
    ${window.CRX&&CRX.ve()&&!nueva?`<button class="btn" id="mrCom" style="width:100%;margin-top:6px;background:#1f5a22;border-color:#1f5a22;color:#fff">🥾 ${T('Compartir esta ruta')}</button>`:''}</div>`);
  if($('mrCom'))$('mrCom').onclick=()=>CRX.desde(s);
  if(nueva){mr.querySelectorAll('#mrPre [data-c]').forEach(b=>b.onclick=()=>CRX.desde(s,b.dataset.c));$('mrNoC').onclick=salidas;}
  $('mrVolver').onclick=salidas;
  MAP=mapa('mrMapa',(x,P)=>{linea(x,P,s.lin,s.tipo==='dibujada'?'#d32f2f':'#1e88e5',4);marca(x,P,s.lin[0],'#2e9e4f','S');marca(x,P,s.lin[s.lin.length-1],'#d32f2f','F');},null,s.lin);
  perfil($('mrPerf'),s.alt,s.km);
  $('mrGpx').onclick=()=>gpx(s.n,s.lin,s.alt);
  $('mr3d').onclick=()=>window.vista3D&&window.vista3D({lin:s.lin,n:s.n,color:s.tipo==='dibujada'?'#ff3d00':'#2196f3'});
  $('mrBorS').onclick=()=>{if(!confirm(T('¿Borrar esta salida?')))return;ls.set('bnaSalidas',ls.get('bnaSalidas',[]).filter(x=>x.id!==id));salidas();};}

$('mrDib').onclick=()=>{anfitrion('rutas');dibuja();};
// ---------- en Mi diario: una tarjeta arriba de «Salidas» ----------
function tarjetaDiario(){const v=$('diListV');if(!v||$('diMrCard'))return;const n=ls.get('bnaSalidas',[]).length,grab=GR.on||(GR.L&&GR.L.pts&&GR.L.pts.length);
  v.insertAdjacentHTML('afterbegin',`<div class="card" id="diMrCard" style="display:flex;align-items:center;gap:10px;cursor:pointer"><span style="font-size:26px">⏺️</span><span style="flex:1"><b>${T('Mis salidas con el GPS')}</b><br><small class="note">${grab?'<b style="color:#d32f2f">● '+T('Grabando')+'</b> · ':''}${T('Graba tu recorrido o mira los que has guardado')}${n?' ('+n+')':''}</small></span><span style="color:#3d7031;font-size:20px">›</span></div>`);
  $('diMrCard').onclick=()=>{anfitrion('diario');SCROLL=window.scrollY;salidas();};}
tarjetaDiario();
const _dsa=window.diSegApply;if(typeof _dsa==='function')window.diSegApply=function(){const r=_dsa.apply(this,arguments);try{const c=$('diMrCard');if(c){c.remove();}tarjetaDiario();}catch(e){}return r;};
// al salir de Mi diario con la pantalla abierta, se cierra (si no está grabando)
if(typeof window.showTab==='function'){const _st=window.showTab;window.showTab=function(t){if(HOST==='diario'&&t!=='diario'&&mr.style.display!=='none'&&!GR.on){try{MAP&&MAP.remove&&MAP.remove();}catch(e){}mr.style.display='none';mr.innerHTML='';MAP=null;if(DI)DI.classList.remove('mrAbierto');segVe(true);}return _st.apply(this,arguments);};}
// 28 dic. 2026: para comprobar que una ruta en moto va por carretera (comparte-ruta.js)
window.bnRutaCasa=async(ruta,d)=>{const b=await casa();if(!b)throw new Error('sin servidor');return pide(b+ruta,d,25000);};
window.bnDibujaRuta=m=>{if(['pie','bici','moto'].includes(m))DB.modo=m;showTab('monte');setTimeout(()=>{anfitrion('rutas');dibuja();},150);};
window.bnMisSalidas=()=>{showTab('diario');setTimeout(()=>{anfitrion('diario');salidas();},150);};
})();
