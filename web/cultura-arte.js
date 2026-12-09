/* =====================================================================
   🏛️ CULTURA Y ARTE (9 dic. 2026, lo pidió Sonia) · pantalla «arte», en «Naturaleza y salidas» del menú (menu6.js)
   Sustituye a «Museos y monumentos» (patrimonio), que estaba en Comer y dormir: quien abra «patrimonio» llega aquí.
   · Un MAPA de Navarra que se amplía (MapLibre, mapa del IGN o foto aérea) con un icono por grupo:
       ✝ r iglesias, ermitas, monasterios, catedrales      🏰 f castillos, palacios, murallas, conjuntos históricos
       🗿 m monumentos, estatuas, puentes, molinos, hórreos  🖌 p pinturas (murales, frescos, retablos)
       👣 a megalitos, restos arqueológicos, etnografía     ★ o otros lugares: plazas, ayuntamientos…
       🏛 u museos                                           i  oficinas de turismo y puntos de información
     Un sitio puede estar en dos grupos (p. ej. una iglesia con pinturas murales: «rp»). Lejos, los puntos se juntan
     en círculos con el número; al acercarse salen sueltos.
   · Botones de grupo (se encienden y apagan), buscador, «Cerca de mí» y la lista de lo que se ve en el mapa.
   · Al tocar un punto sale su ficha: foto (Wikimedia Commons), qué es, descripción, obras, horario y precio de los
     museos, y botones para llegar, la web, Wikipedia y llamar.
   · Ya no hay desplegable de zonas: para eso está el mapa.
   Datos: web/cultura.js (robot tools/cultura.py, los lunes): Gobierno de Navarra (Turismo y datos abiertos, CC BY 4.0),
   IDENA (CC BY 4.0) y Wikidata (CC0).
   ===================================================================== */
(function(){
if(typeof svSec!=='function')return;
const $=id=>document.getElementById(id);
const X=s=>String(s==null?'':s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const N=s=>String(s||'').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g,'');

/* ---------- los grupos: [clave, nombre corto, explicación, color, dibujo (SVG 24×24, en blanco)] ---------- */
const G=[
 ['r','Religioso','Iglesias, ermitas, monasterios y catedrales','#6a4c93','<path d="M12 3v18M6.5 8.5h11"/>'],
 ['f','Castillos y palacios','Castillos, palacios, murallas y conjuntos históricos','#a0522d','<path d="M6 21V9h12v12M6 9V5h2.4v2h2.2V5h2.8v2h2.2V5H18v4M10 21v-4a2 2 0 0 1 4 0v4"/>'],
 ['m','Monumentos','Estatuas, esculturas, puentes, molinos y hórreos','#00796b','<circle cx="12" cy="5" r="2"/><path d="M9.5 9h5l-.8 6h-3.4zM8.5 18h7M7 21h10"/>'],
 ['p','Pinturas','Pinturas murales, frescos y retablos','#c2185b','<path d="M19 3.5l1.5 1.5-8 8L11 11.5zM10.5 12.5c-2 0-3.2 1.2-3.5 3-.3 1.6-1 2.8-2.5 3.5 3.5.5 6.5-.5 7-3.2.2-1.2-.2-2.4-1-3.3z"/>'],
 ['a','Arqueología','Dólmenes, menhires, crómlechs, yacimientos y patrimonio etnográfico','#795548','<path d="M12 3.5c2.6 0 4 3 4 6.3 0 2.6-1.4 4.4-4 4.4s-4-1.8-4-4.4c0-3.3 1.4-6.3 4-6.3zM9.8 17.3c0-1 1-1.6 2.2-1.6s2.2.6 2.2 1.6v1.2c0 1.2-1 2-2.2 2s-2.2-.8-2.2-2z"/>'],
 ['o','Otros lugares','Plazas, ayuntamientos y otros lugares de interés','#1565c0','<path d="M12 3.5l2.5 5.2 5.7.7-4.2 3.9 1.1 5.6L12 16.1l-5.1 2.8 1.1-5.6-4.2-3.9 5.7-.7z"/>'],
 ['u','Museos','Museos y centros de interpretación','#b8860b','<path d="M3.5 9L12 4.5 20.5 9M5.5 9.5v8M9.8 9.5v8M14.2 9.5v8M18.5 9.5v8M3.5 20h17"/>'],
 ['i','Información','Oficinas de turismo y puntos de información','#2e7d32','<path d="M12 10.5v7.5" stroke-width="3"/><circle cx="12" cy="6.3" r="1.7" fill="#fff" stroke="none"/>']];
const GK=Object.fromEntries(G.map(g=>[g[0],g]));
const svg=(k,s,col)=>`<svg width="${s}" height="${s}" viewBox="0 0 24 24" aria-hidden="true"><g fill="none" stroke="${col||'currentColor'}" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${GK[k][4]}</g></svg>`;

/* ---------- pantalla ---------- */
const sec=svSec('arte',`<div class="card arCab"><b style="font-size:18px">Cultura y arte</b>
  <div class="note" style="margin-top:4px;line-height:1.5">Iglesias, castillos, dólmenes, pinturas, museos y oficinas de turismo de toda Navarra en el mapa. Toca un icono para ver qué es y cómo llegar.</div></div>
 <div class="card arCtl"><div class="arChips" id="arChips"></div>
  <div class="arFila"><input class="town" id="arQ" type="search" autocomplete="off" placeholder="Buscar por nombre o pueblo"><button class="btn" id="arYo">📍 Cerca de mí</button></div></div>
 <div class="arMapa" id="arMapW"><div class="note" style="padding:14px">Cargando el mapa…</div></div>
 <div class="card arFicha" id="arFicha" style="display:none"></div>
 <div class="card" id="arList"><div class="note">Cargando…</div></div>
 <div class="card"><div class="note" id="arPie">Datos: Gobierno de Navarra (Turismo y datos abiertos) e IDENA (CC BY 4.0), y Wikidata (CC0). Fotos de las fichas: Wikimedia Commons. Mapa y foto aérea: © IGN. Se actualiza cada semana.</div></div>`);
try{Object.assign(TITLES,{arte:'🏛️ Cultura y arte'});if(typeof PVS_ESC!=='undefined')PVS_ESC.arte='pueblo';}catch(e){}
const st=document.createElement('style');st.textContent=`
#t-arte .arChips{display:flex;flex-wrap:wrap;gap:6px}
#t-arte .arChips button{display:inline-flex;align-items:center;gap:6px;border:1.5px solid var(--c);background:#fff;color:#1e2a1c;border-radius:20px;padding:5px 11px 5px 5px;font:inherit;font-size:13.5px;font-weight:700;cursor:pointer}
#t-arte .arChips button i{display:inline-flex;width:24px;height:24px;border-radius:12px;background:var(--c);align-items:center;justify-content:center;flex:none}
#t-arte .arChips button small{font-weight:600;color:#6b7a70;font-size:12px}
#t-arte .arChips button.off{opacity:.45;border-color:#cfd6cc}#t-arte .arChips button.off i{background:#9aa59a}
#t-arte .arChips button.todo{padding:5px 14px;border-color:#3d7031;background:#3d7031;color:#fff}#t-arte .arChips button.todo.off{background:#fff;color:#3d7031;opacity:1}
#t-arte .arFila{display:flex;gap:8px;margin-top:10px}#t-arte .arFila .town{flex:1;min-width:0;margin:0}#t-arte .arFila .btn{flex:none;white-space:nowrap}
#t-arte .arMapa{position:relative;height:58vh;min-height:320px;margin:0 6px 10px;border-radius:18px;overflow:hidden;background:#dfe6dc}
#t-arte .arMapa canvas{background:transparent!important;border-radius:0!important;width:100%}#t-arte .arMapa .maplibregl-canvas{outline:none}
#t-arte .arBt{position:absolute;right:8px;top:8px;z-index:2;box-shadow:0 2px 8px rgba(0,0,0,.25)}
#t-arte .arFicha .arFoto{width:100%;max-height:240px;object-fit:cover;border-radius:12px;display:block;margin-bottom:10px;background:#eef1ec}
#t-arte .arFicha h3{margin:0;font-size:18px;line-height:1.25}
#t-arte .arFicha .arG{display:flex;flex-wrap:wrap;gap:6px;margin:6px 0}
#t-arte .arFicha .arG span{display:inline-flex;align-items:center;gap:5px;font-size:12.5px;font-weight:700;color:#fff;background:var(--c);border-radius:12px;padding:3px 9px 3px 4px}
#t-arte .arFicha .s{margin-top:6px;line-height:1.45}
#t-arte .arFicha .arX{float:right;border:0;background:#eef2ec;border-radius:16px;width:32px;height:32px;font-size:16px;cursor:pointer}
#t-arte .arIt{display:flex;gap:10px;align-items:flex-start;padding:9px 2px;border-top:1px solid rgba(0,0,0,.06);cursor:pointer}
#t-arte .arIt:first-of-type{border-top:0}
#t-arte .arIt>i{flex:none;width:30px;height:30px;border-radius:15px;display:flex;align-items:center;justify-content:center;background:var(--c)}
#t-arte .arIt b{display:block;font-size:15px;line-height:1.25}#t-arte .arIt small{display:block;color:#6b7a70;font-size:12.5px;margin-top:2px}`;
document.head.appendChild(st);

/* ---------- datos ---------- */
let D=null,ON=new Set(G.map(g=>g[0])),MAP=null,ML=null,SEL=null,VER=40,CERCA=false;
function carga(src,css){return new Promise((ok,ko)=>{const e=document.createElement(css?'link':'script');if(css){e.rel='stylesheet';e.href=src;}else e.src=src;e.onload=ok;e.onerror=ko;document.head.appendChild(e);});}
async function datos(){if(D)return D;if(!window.CULTURA){try{await carga('cultura.js');}catch(e){}}
  const C=window.CULTURA;if(!C||!C.p)return null;
  D=C.p.map((r,i)=>{const o={id:i};C.c.forEach((c,j)=>o[c]=r[j]);o.k=N(o.n+' '+o.loc);return o;});return D;}
const icoDe=o=>{for(const c of o.g)if(ON.has(c))return c;return null;};
const visibles=()=>{const q=N($('arQ').value.trim());return D.filter(o=>icoDe(o)&&(!q||o.k.includes(q)));};
const kmA=(o)=>typeof abKm==='function'?abKm(o.la,o.lo):null;

/* ---------- botones de grupo ---------- */
function chips(){const n={};D.forEach(o=>[...new Set(o.g)].forEach(c=>n[c]=(n[c]||0)+1));
  const todos=ON.size===G.length;
  $('arChips').innerHTML=`<button type="button" class="todo${todos?'':' off'}" data-k="*">Todo</button>`+G.filter(g=>n[g[0]]).map(g=>`<button type="button" data-k="${g[0]}" style="--c:${g[3]}" class="${ON.has(g[0])?'':'off'}" title="${X(g[2])}"><i>${svg(g[0],15,'#fff')}</i><span>${X(g[1])}</span><small>${fmtN(n[g[0]],0)}</small></button>`).join('');
  $('arChips').onclick=e=>{const b=e.target.closest('button');if(!b)return;const k=b.dataset.k;
    if(k==='*')ON=new Set(G.map(g=>g[0]));
    else if(ON.size===G.length)ON=new Set([k]);          // con todo encendido, tocar un grupo deja solo ese
    else{ON.has(k)?ON.delete(k):ON.add(k);if(!ON.size)ON=new Set(G.map(g=>g[0]));}
    chips();pinta();};}

/* ---------- mapa ---------- */
async function casa(){try{return typeof keyGet==='function'?String((await keyGet('rutas_casa'))||'').trim().replace(/\/+$/,''):'';}catch(e){return '';}}
const PNOA_Q='?service=WMTS&request=GetTile&version=1.0.0&format=image/jpeg&layer=OI.OrthoimageCoverage&style=default&tilematrixset=GoogleMapsCompatible&tilematrix={z}&tilerow={y}&tilecol={x}';
function imgIcono(k){return new Promise(ok=>{const s=2,R=17,c=document.createElement('canvas');c.width=c.height=(R*2+4)*s;const x=c.getContext('2d');x.scale(s,s);
  x.beginPath();x.arc(R+2,R+2,R,0,7);x.fillStyle=GK[k][3];x.fill();x.lineWidth=2.5;x.strokeStyle='#fff';x.stroke();
  const im=new Image();im.onload=()=>{x.drawImage(im,R+2-10,R+2-10,20,20);ok(x.getImageData(0,0,c.width,c.height));};
  im.onerror=()=>ok(x.getImageData(0,0,c.width,c.height));
  im.src='data:image/svg+xml;charset=utf-8,'+encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" width="40" height="40" viewBox="0 0 24 24"><g fill="none" stroke="#fff" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${GK[k][4]}</g></svg>`);});}
function imgGrupo(t){const s=2,n=+String(t).replace(/\D/g,'')||0,R=n>=1000?22:n>=100?19:n>=10?16:14,c=document.createElement('canvas');c.width=c.height=(R*2+6)*s;const x=c.getContext('2d');x.scale(s,s);
  x.beginPath();x.arc(R+3,R+3,R+2,0,7);x.fillStyle='rgba(61,112,49,.28)';x.fill();
  x.beginPath();x.arc(R+3,R+3,R-1,0,7);x.fillStyle='#3d7031';x.fill();x.lineWidth=2;x.strokeStyle='#fff';x.stroke();
  x.fillStyle='#fff';x.font='800 '+(R>16?12:13)+'px system-ui,sans-serif';x.textAlign='center';x.textBaseline='middle';x.fillText(String(t),R+3,R+3.5);
  return x.getImageData(0,0,c.width,c.height);}
async function mapa(){const W=$('arMapW');if(MAP||!W)return MAP;
  try{if(!window.maplibregl){await carga('maplibre-gl.css?v=5.24.1',1);await carga('maplibre-gl.js?v=5.24.1');}}catch(e){}
  if(!window.maplibregl){W.innerHTML='<div class="note" style="padding:14px">No se pudo abrir el mapa. Abajo tienes la lista.</div>';return null;}
  W.innerHTML='';const base=await casa(),ign=base?base+'/ign':'https://www.ign.es';
  const topo=ign+'/wms-inspire/mapa-raster?SERVICE=WMS&VERSION=1.3.0&REQUEST=GetMap&LAYERS=mtn_rasterizado&STYLES=&CRS=EPSG:3857&BBOX={bbox-epsg-3857}&WIDTH=256&HEIGHT=256&FORMAT=image/jpeg';
  let m;try{m=new maplibregl.Map({container:W,attributionControl:{compact:true},dragRotate:false,pitchWithRotate:false,maxZoom:18,minZoom:6,
    bounds:[[-2.5,41.9],[-0.72,43.32]],fitBoundsOptions:{padding:10},
    style:{version:8,sources:{topo:{type:'raster',tiles:[topo],tileSize:256,maxzoom:17,attribution:'Mapa © IGN'},
        pnoa:{type:'raster',tiles:[ign+'/wmts/pnoa-ma'+PNOA_Q],tileSize:256,maxzoom:19,attribution:'Foto aérea © IGN (PNOA)'},
        pts:{type:'geojson',data:{type:'FeatureCollection',features:[]},cluster:true,clusterMaxZoom:11,clusterRadius:42}},
      layers:[{id:'topo',type:'raster',source:'topo'},{id:'pnoa',type:'raster',source:'pnoa',layout:{visibility:'none'}},
        {id:'grupos',type:'symbol',source:'pts',filter:['has','point_count'],layout:{'icon-image':['concat','n:',['get','point_count_abbreviated']],'icon-allow-overlap':true,'icon-size':.5}},
        {id:'sel',type:'circle',source:'pts',filter:['==',['get','id'],-1],paint:{'circle-radius':21,'circle-color':'rgba(255,214,0,.55)','circle-stroke-color':'#ffd600','circle-stroke-width':2}},
        {id:'sitios',type:'symbol',source:'pts',filter:['!',['has','point_count']],layout:{'icon-image':['concat','g:',['get','ic']],'icon-allow-overlap':true,'icon-size':.5}}]}});}
  catch(e){W.innerHTML='<div class="note" style="padding:14px">No se pudo abrir el mapa. Abajo tienes la lista.</div>';return null;}
  m.touchZoomRotate.disableRotation();
  // los números de los círculos se dibujan cuando el mapa los pide (no hace falta letra del servidor)
  m.on('styleimagemissing',e=>{const id=e.id;if(id.startsWith('n:')&&!m.hasImage(id))m.addImage(id,imgGrupo(id.slice(2)),{pixelRatio:2});});
  for(const g of G){const d=await imgIcono(g[0]);if(!m.hasImage('g:'+g[0]))m.addImage('g:'+g[0],d,{pixelRatio:2});}
  const bt=document.createElement('button');bt.type='button';bt.className='btn arBt';let foto=false;
  const pon=()=>{bt.textContent=foto?'🗺️ Mapa':'🛰️ Foto aérea';if(m.getLayer('pnoa'))m.setLayoutProperty('pnoa','visibility',foto?'visible':'none');};
  bt.onclick=()=>{foto=!foto;pon();};W.appendChild(bt);
  m.on('click','grupos',async e=>{const f=e.features[0];try{const z=await m.getSource('pts').getClusterExpansionZoom(f.properties.cluster_id);m.easeTo({center:f.geometry.coordinates,zoom:Math.min(z+.3,16)});}catch(x){m.easeTo({center:f.geometry.coordinates,zoom:m.getZoom()+2});}});
  m.on('click','sitios',e=>{const f=e.features[0];ficha(D[f.properties.id],false);});
  ['grupos','sitios'].forEach(l=>{m.on('mouseenter',l,()=>m.getCanvas().style.cursor='pointer');m.on('mouseleave',l,()=>m.getCanvas().style.cursor='');});
  m.on('moveend',()=>lista());
  await new Promise(ok=>m.loaded()?ok():m.once('load',ok));pon();
  MAP=m;return m;}

function pinta(){if(!D)return;const L=visibles();
  if(MAP){const s=MAP.getSource('pts');if(s)s.setData({type:'FeatureCollection',features:L.map(o=>({type:'Feature',properties:{id:o.id,ic:icoDe(o)},geometry:{type:'Point',coordinates:[o.lo,o.la]}}))});}
  VER=40;lista();}

/* ---------- lista: lo que se ve en el mapa ---------- */
function lista(){if(!D)return;const el=$('arList');let L=visibles(),dentro=L.length;
  if(MAP){const b=MAP.getBounds();L=L.filter(o=>b.contains([o.lo,o.la]));dentro=L.length;}
  const c=MAP?MAP.getCenter():null,ref=CERCA&&typeof MYPOS!=='undefined'&&MYPOS?{la:MYPOS.la,lo:MYPOS.lng??MYPOS.lo}:c?{la:c.lat,lo:c.lng}:null;
  if(ref)L.forEach(o=>{const dx=(o.lo-ref.lo)*Math.cos(o.la*Math.PI/180),dy=o.la-ref.la;o._d=dx*dx+dy*dy;});
  if(ref)L.sort((a,b)=>a._d-b._d);else L.sort((a,b)=>a.n.localeCompare(b.n,'es'));
  if(!L.length){el.innerHTML=`<div class="note">${$('arQ').value.trim()?'No hay nada con ese nombre en esta parte del mapa. Aleja el mapa o cambia la búsqueda.':'No hay nada de estos grupos en esta parte del mapa. Aleja el mapa o enciende más grupos.'}</div>`;return;}
  el.innerHTML=`<div class="note" style="margin-bottom:4px"><span>${fmtN(dentro,0)}</span> <span>${dentro>1?'sitios en esta parte del mapa':'sitio en esta parte del mapa'}</span>${ref?' · <span>'+(CERCA?'los más cercanos a ti primero':'los del centro del mapa primero')+'</span>':''}</div>`+
    L.slice(0,VER).map(o=>{const k=icoDe(o),g=GK[k],d=kmA(o);return `<div class="arIt" data-id="${o.id}"><i style="--c:${g[3]}">${svg(k,16,'#fff')}</i><div style="min-width:0"><b>${X(o.n)}</b><small>${X([o.loc,o.tipo].filter(Boolean).join(' · '))}${typeof abKmT==='function'&&d!=null?X(abKmT(d)):''}</small></div></div>`;}).join('')+
    (L.length>VER?`<div class="row" style="margin-top:6px"><button class="btn" id="arMas" style="flex:1">Ver ${fmtN(Math.min(40,L.length-VER),0)} más</button></div>`:'');
  el.querySelectorAll('.arIt').forEach(x=>x.onclick=()=>ficha(D[+x.dataset.id],true));
  const mb=$('arMas');if(mb)mb.onclick=()=>{VER+=40;lista();};}

/* ---------- ficha ---------- */
function ficha(o,volar){if(!o)return;SEL=o.id;const f=$('arFicha');
  if(MAP){MAP.setFilter('sel',['==',['get','id'],o.id]);if(volar)MAP.flyTo({center:[o.lo,o.la],zoom:Math.max(MAP.getZoom(),14),speed:1.6});}
  const foto=o.img?`<img class="arFoto" alt="" loading="lazy" src="https://commons.wikimedia.org/wiki/Special:FilePath/${encodeURIComponent(o.img)}?width=640" onerror="this.remove()">`:'';
  const gs=[...new Set(o.g)].map(k=>`<span style="--c:${GK[k][3]}">${svg(k,14,'#fff')}${X(GK[k][1])}</span>`).join('');
  const url=o.url?(/^https?:/i.test(o.url)?o.url:'https://'+o.url.replace(/^\/+/,'')):'';
  const ir=typeof abMapsPt==='function'?abMapsPt(o.la,o.lo):'https://www.google.com/maps/search/?api=1&query='+o.la+','+o.lo;
  f.innerHTML=`<button type="button" class="arX" aria-label="Cerrar">✕</button>${foto}<h3>${X(o.n)}</h3><div class="arG">${gs}</div>
   ${o.loc||o.dir?`<div class="s">📍 ${X([o.dir,o.loc].filter(Boolean).join(', '))}</div>`:''}${o.tipo?`<div class="s">${X(o.tipo)}</div>`:''}
   ${o.d?`<div class="s">${X(o.d)}</div>`:''}${o.obras?`<div class="s"><b>Obras:</b> ${X(o.obras)}</div>`:''}
   ${o.hor?`<div class="s" style="white-space:pre-line"><b>🕒 Horario</b>\n${X(o.hor)}</div>`:''}${o.pre?`<div class="s" style="white-space:pre-line"><b>🎟️ Precio</b>\n${X(o.pre)}</div>`:''}
   <div class="row" style="margin-top:10px;flex-wrap:wrap;gap:6px"><button class="btn" data-url="${X(ir)}">🗺️ Cómo llegar</button>${url?`<button class="btn" data-url="${X(url)}">🌐 Web</button>`:''}${o.wp?`<button class="btn" data-url="${X(o.wp)}">📖 Wikipedia</button>`:''}${o.tel?`<button class="btn" data-tel="${X(o.tel.split('/')[0])}">📞 Llamar</button>`:''}</div>
   ${o.img?`<div class="note" style="margin-top:8px">Foto: <a href="https://commons.wikimedia.org/wiki/File:${encodeURIComponent(o.img)}" data-url="https://commons.wikimedia.org/wiki/File:${encodeURIComponent(o.img)}">Wikimedia Commons</a> (ver autor y licencia)</div>`:''}`;
  f.style.display='';f.querySelector('.arX').onclick=()=>{f.style.display='none';SEL=null;if(MAP)MAP.setFilter('sel',['==',['get','id'],-1]);};
  if(typeof abBtns==='function')abBtns(f);
  f.querySelectorAll('a[data-url]').forEach(a=>a.onclick=e=>{e.preventDefault();try{foOpenUrl(a.dataset.url);}catch(x){}});
  if(!volar)f.scrollIntoView({behavior:'smooth',block:'nearest'});else $('arMapW').scrollIntoView({behavior:'smooth',block:'start'});}

/* ---------- arranque ---------- */
let listo=false;
async function abre(){if(!listo){listo=true;
    if(!(await datos())){$('arList').innerHTML='<div class="note">❌ No se pudieron cargar los datos. Prueba otra vez en un rato.</div>';listo=false;return;}
    chips();
    $('arQ').oninput=()=>{clearTimeout(abre.t);abre.t=setTimeout(()=>{pinta();const q=$('arQ').value.trim();if(MAP&&q){const L=visibles();if(L.length&&L.length<=60){let s=90,n=-90,w=180,e=-180;L.forEach(o=>{s=Math.min(s,o.la);n=Math.max(n,o.la);w=Math.min(w,o.lo);e=Math.max(e,o.lo);});MAP.fitBounds([[w,s],[e,n]],{padding:50,maxZoom:14});}}},300);};
    $('arYo').onclick=async()=>{const b=$('arYo');b.textContent='📍 Buscando…';try{const p=await myPos();CERCA=true;b.textContent='📍 Cerca de ti';b.classList.add('on');
      if(MAP)MAP.flyTo({center:[p.lo??p.lng,p.la],zoom:12});else lista();}catch(e){b.textContent='📍 Cerca de mí';try{toast('❌ '+e.message);}catch(x){}}};
    lista();await mapa();pinta();}
  else if(MAP)setTimeout(()=>MAP.resize(),60);
  const sm=document.querySelector('#pvSec .pvsT small');if(sm)sm.textContent='Patrimonio, museos y arte de Navarra';}
svHook('arte',abre);

/* «Museos y monumentos» (patrimonio) se queda sin menú: quien la abra (accesos, búsqueda, enlaces viejos) viene aquí */
const _st=showTab;showTab=function(t){if(t==='patrimonio')t='arte';return _st.apply(this,[t].concat([].slice.call(arguments,1)));};

try{const E={'Cultura y arte':['Kultura eta artea','Culture and art','Culture et art'],'Todo':['Dena','All','Tout'],'Religioso':['Erlijiosoa','Religious','Religieux'],
  'Castillos y palacios':['Gazteluak eta jauregiak','Castles and palaces','Châteaux et palais'],'Monumentos':['Monumentuak','Monuments','Monuments'],'Pinturas':['Margolanak','Paintings','Peintures'],
  'Arqueología':['Arkeologia','Archaeology','Archéologie'],'Otros lugares':['Beste leku batzuk','Other places','Autres lieux'],'Museos':['Museoak','Museums','Musées'],'Información':['Informazioa','Information','Information'],
  'sitios en esta parte del mapa':['leku mapako zati honetan','places in this part of the map','lieux dans cette partie de la carte'],'sitio en esta parte del mapa':['leku mapako zati honetan','place in this part of the map','lieu dans cette partie de la carte'],
  'los del centro del mapa primero':['mapako erdikoak lehenik','closest to the map centre first','ceux du centre de la carte d’abord'],'los más cercanos a ti primero':['hurbilenak lehenik','closest to you first','les plus proches d’abord']};
  for(const k in E){if(I18N.eu)I18N.eu[k]=E[k][0];if(I18N.en)I18N.en[k]=E[k][1];if(I18N.fr)I18N.fr[k]=E[k][2];}}catch(e){}
})();
