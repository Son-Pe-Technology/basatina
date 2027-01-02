/* =====================================================================
   🏔️ VER LA RUTA EN 3D — SOBREVUELO (2 dic. 2026, Pedro: «adelante con todo», «tipo Google Earth»)
   Pantalla completa con la foto aérea PNOA del IGN encima del relieve en 3D, la ruta dibujada sobre el
   terreno y una cámara que la sobrevuela de principio a fin (como Relive o Wikiloc 3D).
   - Relieve: el del servidor de casa si ya está («rutas_casa»/mapa/relieve, modelo de 5 m del IGN, MDT05);
     si no, el modelo abierto de AWS (Terrarium, unos 30 m).
   - Foto aérea: PNOA del IGN (CC BY 4.0), a través de la caché del servidor de casa si responde
     («rutas_casa»/ign/wmts/pnoa-ma); si no, directamente del IGN.
   - Se abre con window.vista3D({lin:[[lat,lon]…], n:'nombre'}). Lo usan las fichas de NA a Pie y Mis salidas.
   Solo se carga MapLibre (1 MB) al abrirlo. Gasta más batería y datos que el mapa plano: por eso es un botón.
   ===================================================================== */
(function(){
const $=id=>document.getElementById(id);
const X=s=>String(s==null?'':s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const KLA=111320,KLO=la=>111320*Math.cos(la*Math.PI/180),dist=(a,b)=>Math.hypot((a[0]-b[0])*KLA,(a[1]-b[1])*KLO(a[0]));
const T=s=>typeof ruT==='function'?ruT(s):s;
const PNOA_Q='?service=WMTS&request=GetTile&version=1.0.0&format=image/jpeg&layer=OI.OrthoimageCoverage&style=default&tilematrixset=GoogleMapsCompatible&tilematrix={z}&tilerow={y}&tilecol={x}';
const AWS_DEM='https://s3.amazonaws.com/elevation-tiles-prod/terrarium/{z}/{x}/{y}.png';

const css=document.createElement('style');css.textContent=`
#v3d{position:fixed;inset:0;z-index:9999;background:#0b1520;display:flex;flex-direction:column}
#v3d .v3dMapa{flex:1;position:relative}
#v3d .v3dTop{position:absolute;left:0;right:0;top:0;z-index:3;display:flex;align-items:center;gap:8px;padding:calc(10px + env(safe-area-inset-top)) 12px 10px;background:linear-gradient(rgba(0,0,0,.55),rgba(0,0,0,0));color:#fff}
#v3d .v3dTop b{flex:1;font-size:16px;text-shadow:0 1px 3px rgba(0,0,0,.6);overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
#v3d button{border:0;border-radius:22px;height:44px;min-width:44px;padding:0 14px;font-weight:800;font-size:15px;background:rgba(255,255,255,.92);color:#111;box-shadow:0 2px 8px rgba(0,0,0,.35)}
#v3d .v3dBot{position:absolute;left:0;right:0;bottom:0;z-index:3;display:flex;gap:8px;justify-content:center;align-items:center;padding:10px 12px calc(14px + env(safe-area-inset-bottom));background:linear-gradient(rgba(0,0,0,0),rgba(0,0,0,.55))}
#v3d .v3dBar{position:absolute;left:12px;right:12px;bottom:calc(74px + env(safe-area-inset-bottom));z-index:3;height:5px;border-radius:3px;background:rgba(255,255,255,.35)}
#v3d .v3dBar i{display:block;height:100%;width:0;border-radius:3px;background:#ffeb3b}
#v3d .v3dMsg{position:absolute;left:50%;top:50%;transform:translate(-50%,-50%);z-index:4;color:#fff;font-weight:700;text-align:center;padding:12px 16px;background:rgba(0,0,0,.55);border-radius:14px}
#v3d .maplibregl-ctrl-attrib{font-size:10px}`;
document.head.appendChild(css);

function carga(src,esCss){return new Promise((ok,ko)=>{const e=document.createElement(esCss?'link':'script');if(esCss){e.rel='stylesheet';e.href=src;}else e.src=src;e.onload=ok;e.onerror=ko;document.head.appendChild(e);});}
async function casa(){try{return typeof keyGet==='function'?String((await keyGet('rutas_casa'))||'').trim().replace(/\/+$/,''):'';}catch(e){return '';}}
async function vale(url,ms){const c=window.AbortController?new AbortController():null,t=setTimeout(()=>c&&c.abort(),ms||4000);
  try{const r=await fetch(url,{signal:c&&c.signal});return r.ok;}catch(e){return false;}finally{clearTimeout(t);}}
// fuentes: relieve de casa (5 m) o de AWS; foto aérea por la caché de casa o directa del IGN
async function fuentes(){const base=await casa();let dem={tiles:[AWS_DEM],encoding:'terrarium',maxzoom:15,att:'Relieve © Mapzen/AWS (SRTM y otros)'},
  pnoa='https://www.ign.es/wmts/pnoa-ma'+PNOA_Q;
  if(base){const [r,p]=await Promise.all([vale(base+'/mapa/relieve.json'),vale(base+'/ign/wmts/pnoa-ma'+PNOA_Q.replace('{z}','10').replace('{y}','379').replace('{x}','507'))]);
    if(r)dem={tiles:[base+'/mapa/relieve/{z}/{x}/{y}.png'],encoding:'mapbox',maxzoom:15,att:'Relieve © IGN (MDT05)'};
    if(p)pnoa=base+'/ign/wmts/pnoa-ma'+PNOA_Q;}
  return {dem,pnoa};}

let MAP=null,RAF=0,ANI=null;
function cierra(){cancelAnimationFrame(RAF);RAF=0;ANI=null;try{MAP&&MAP.remove();}catch(e){}MAP=null;const d=$('v3d');if(d)d.remove();document.body.style.overflow='';}

window.vista3D=async function(op){const L=(op&&op.lin||[]).filter(p=>p&&isFinite(p[0])&&isFinite(p[1]));if(L.length<2)return;
  cierra();document.body.style.overflow='hidden';
  const d=document.createElement('div');d.id='v3d';d.innerHTML=`<div class="v3dMapa" id="v3dM"></div>
    <div class="v3dTop"><b>🏔️ ${X(op.n||T('Ruta en 3D'))}</b><button type="button" id="v3dX" aria-label="Cerrar">✕</button></div>
    <div class="v3dBar"><i id="v3dP"></i></div>
    <div class="v3dBot"><button type="button" id="v3dPlay">⏸️</button><button type="button" id="v3dVel">1×</button><button type="button" id="v3dVer">🗺️ ${T('Vista general')}</button></div>
    <div class="v3dMsg" id="v3dMsg">⏳ ${T('Cargando el mapa en 3D…')}</div>`;
  document.body.appendChild(d);$('v3dX').onclick=cierra;
  try{if(!window.maplibregl){await carga('maplibre-gl.css?v=5.24.1',1);await carga('maplibre-gl.js?v=5.24.1');}}
  catch(e){$('v3dMsg').textContent='❌ '+T('No se ha podido cargar el mapa en 3D. Prueba con conexión.');return;}
  const F=await fuentes();if(!$('v3d'))return;
  // recorrido: distancias acumuladas y un trazado suavizado para la cámara
  const C=[0];for(let i=1;i<L.length;i++)C.push(C[i-1]+dist(L[i-1],L[i]));const TOT=C[C.length-1]||1;
  const en=m=>{m=Math.max(0,Math.min(TOT,m));let i=1;while(i<C.length-1&&C[i]<m)i++;const f=C[i]>C[i-1]?(m-C[i-1])/(C[i]-C[i-1]):0;
    return [L[i-1][0]+(L[i][0]-L[i-1][0])*f,L[i-1][1]+(L[i][1]-L[i-1][1])*f];};
  const rumbo=(a,b)=>{const y=Math.sin((b[1]-a[1])*Math.PI/180)*Math.cos(b[0]*Math.PI/180),x=Math.cos(a[0]*Math.PI/180)*Math.sin(b[0]*Math.PI/180)-Math.sin(a[0]*Math.PI/180)*Math.cos(b[0]*Math.PI/180)*Math.cos((b[1]-a[1])*Math.PI/180);
    return (Math.atan2(y,x)*180/Math.PI+360)%360;};
  let s=90,n=-90,w=180,e=-180;L.forEach(([a,b])=>{s=Math.min(s,a);n=Math.max(n,a);w=Math.min(w,b);e=Math.max(e,b);});
  const geo={type:'Feature',geometry:{type:'LineString',coordinates:L.map(([a,b])=>[b,a])}};
  const M=MAP=new maplibregl.Map({container:'v3dM',attributionControl:{compact:true},maxPitch:85,
    style:{version:8,sources:{
        pnoa:{type:'raster',tiles:[F.pnoa],tileSize:256,maxzoom:19,attribution:'Foto aérea © IGN (PNOA)'},
        dem:{type:'raster-dem',tiles:F.dem.tiles,tileSize:256,encoding:F.dem.encoding,maxzoom:F.dem.maxzoom,attribution:F.dem.att},
        dem2:{type:'raster-dem',tiles:F.dem.tiles,tileSize:256,encoding:F.dem.encoding,maxzoom:F.dem.maxzoom},
        ruta:{type:'geojson',data:geo},yo:{type:'geojson',data:{type:'Feature',geometry:{type:'Point',coordinates:[L[0][1],L[0][0]]}}}},
      layers:[{id:'pnoa',type:'raster',source:'pnoa',paint:{'raster-saturation':.1,'raster-contrast':.08}},
        {id:'sombra',type:'hillshade',source:'dem2',paint:{'hillshade-exaggeration':.25,'hillshade-shadow-color':'rgba(0,0,0,.45)'}},
        {id:'rutaB',type:'line',source:'ruta',layout:{'line-join':'round','line-cap':'round'},paint:{'line-color':'#fff','line-width':7,'line-opacity':.85}},
        {id:'rutaL',type:'line',source:'ruta',layout:{'line-join':'round','line-cap':'round'},paint:{'line-color':op.color||'#ff3d00','line-width':4}},
        {id:'yo',type:'circle',source:'yo',paint:{'circle-radius':8,'circle-color':'#ffeb3b','circle-stroke-color':'#222','circle-stroke-width':2.5}}],
      terrain:{source:'dem',exaggeration:1.4},
      sky:{'sky-color':'#7fb3e8','horizon-color':'#dfeaf5','fog-color':'#dfeaf5','sky-horizon-blend':.6,'horizon-fog-blend':.5,'fog-ground-blend':.3}},
    bounds:[[w,s],[e,n]],fitBoundsOptions:{padding:60},pitch:55});
  M.on('error',ev=>console.log('3D',ev&&ev.error&&ev.error.message));
  // ---- sobrevuelo ----
  let vel=1,hecho=0,ult=0,play=true,rb=null;const DUR=Math.max(25,Math.min(120,TOT/1000*7))*1000;   // ~7 s por km, entre 25 s y 2 min
  function paso(t){if(!MAP)return;if(!ult)ult=t;const dt=Math.min(100,t-ult);ult=t;
    if(play){hecho=Math.min(1,hecho+dt*vel/DUR);const m=hecho*TOT,p=en(m),q=en(m+Math.min(400,TOT*.06));let r=rumbo(p,q);
      if(rb==null)rb=r;let dr=((r-rb+540)%360)-180;rb=(rb+dr*Math.min(1,dt/900)+360)%360;   // giro suave de la cámara
      M.jumpTo({center:[p[1],p[0]],bearing:rb,pitch:62,zoom:14.3});
      const y=M.getSource('yo');y&&y.setData({type:'Feature',geometry:{type:'Point',coordinates:[p[1],p[0]]}});
      const bar=$('v3dP');if(bar)bar.style.width=(hecho*100).toFixed(1)+'%';
      if(hecho>=1){play=false;$('v3dPlay').textContent='🔁';setTimeout(()=>M&&M.fitBounds([[w,s],[e,n]],{padding:60,pitch:55,bearing:rb,duration:2500}),400);}}
    RAF=requestAnimationFrame(paso);}
  $('v3dPlay').onclick=()=>{if(hecho>=1){hecho=0;rb=null;}play=!play;$('v3dPlay').textContent=play?'⏸️':'▶️';};
  $('v3dVel').onclick=()=>{vel=vel>=4?1:vel*2;$('v3dVel').textContent=vel+'×';};
  $('v3dVer').onclick=()=>{play=false;$('v3dPlay').textContent='▶️';M.fitBounds([[w,s],[e,n]],{padding:60,pitch:55,duration:1500});};
  M.once('load',()=>{const m=$('v3dMsg');if(m)m.remove();setTimeout(()=>{if(MAP){ult=0;RAF=requestAnimationFrame(paso);}},1800);});
  setTimeout(()=>{const m=$('v3dMsg');if(m&&MAP&&!MAP.loaded())m.textContent='⏳ '+T('Cargando… (la primera vez tarda un poco)');},6000);
};

// botón en la ficha de cada ruta de NA a Pie (debajo del mapa)
if(typeof ruFicha==='function'){const _RF=ruFicha;ruFicha=function(r){const v=_RF.apply(this,arguments);
    setTimeout(()=>{const F=$('ruFicha');if(!F||!r||!r.lin||$('ru3d'))return;const b=document.createElement('button');b.id='ru3d';b.type='button';b.className='btn';
      b.style.cssText='width:100%;margin:8px 0;background:#1f3b57;border-color:#1f3b57;color:#fff';b.textContent='🏔️ '+T('Ver la ruta en 3D');
      b.onclick=()=>window.vista3D({lin:r.lin,n:r.n});const m=$('ruMapa');if(m&&m.parentNode&&F.contains(m))m.parentNode.insertAdjacentElement('afterend',b);else F.prepend(b);},0);
    return v;};try{window.ruFicha=ruFicha;}catch(e){}}
// el botón atrás del móvil cierra la vista 3D
window.addEventListener('popstate',()=>{if($('v3d'))cierra();});
})();
