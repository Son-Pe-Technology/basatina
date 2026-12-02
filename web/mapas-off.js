/* =====================================================================
   📥 MAPAS SIN CONEXIÓN (2 dic. 2026, Pedro: «me interesan todas si es posible»)
   Para el monte, donde no hay cobertura:
   - En la ficha de cada ruta de NA a Pie: «Guardar el mapa de esta ruta» (el topográfico del IGN de la zona
     de la ruta, con detalle de unos 3 m por píxel; unos pocos MB).
   - En el GPS: «Mapa de Navarra sin conexión» (el topográfico de toda Navarra, unos 8 m por píxel;
     del orden de 100-150 MB, mejor con WiFi).
   Las imágenes se guardan en el propio móvil (IndexedDB, base «bnaOff»). Todos los mapas planos de la app
   (NavMap: ficha de ruta, seguir ruta, GPS en 2D) las usan solos cuando no hay conexión o el mapa del IGN
   no llega en 7 segundos: se elige la imagen guardada que cubre el centro del mapa con el detalle más
   parecido al del zoom. Con conexión no cambia nada.
   Lo que NO hace sin conexión: calcular rutas nuevas (eso lo hace el servidor). Una ruta ya calculada sí se ve.
   Cartografía: © Instituto Geográfico Nacional (CC BY 4.0), servicio WMS «mapa-raster» (MTN rasterizado).
   Las imágenes pasan por el servidor de casa (ruta /ign, un nginx con caché) porque el IGN no da permiso CORS
   para guardarlas desde la app; así además el IGN recibe cada trozo una sola vez.
   ===================================================================== */
(function(){
if(typeof NavMap!=='function'||!window.indexedDB)return;
const $=id=>document.getElementById(id);
const KLA=111.32,KLO=la=>111.32*Math.cos(la*Math.PI/180);
const NAV={s:41.90,n:43.33,w:-2.52,e:-0.72};   // recuadro de Navarra

/* ---------- base de datos: «meta» (pequeño, para elegir) e «img» (las imágenes) ---------- */
let dbp=null,IDX=null;
function db(){return dbp||(dbp=new Promise((ok,ko)=>{const r=indexedDB.open('bnaOff',1);
  r.onupgradeneeded=()=>{const d=r.result;['meta','img'].forEach(n=>{if(!d.objectStoreNames.contains(n))d.createObjectStore(n,{keyPath:'id'});});};
  r.onsuccess=()=>ok(r.result);r.onerror=()=>ko(r.error);}));}
function tx(stores,modo,f){return db().then(d=>new Promise((ok,ko)=>{const t=d.transaction(stores,modo);let q;try{q=f(t);}catch(e){ko(e);}
  t.oncomplete=()=>ok(q&&q.result);t.onerror=()=>ko(t.error);t.onabort=()=>ko(t.error);}));}
async function indice(forzar){if(IDX&&!forzar)return IDX;try{IDX=(await tx(['meta'],'readonly',t=>t.objectStore('meta').getAll()))||[];}catch(e){IDX=[];}return IDX;}
const grupo=g=>(IDX||[]).filter(o=>o.g===g);
const mb=L=>(L.reduce((s,o)=>s+(o.kb||0),0)/1024).toFixed(L.length?1:0).replace('.',',');

/* ---------- qué imágenes hacen falta ---------- */
// Se pide a través del servidor de casa («rutas_casa»/ign: un nginx que reenvía al IGN y añade el permiso CORS
// que necesita la app para guardar la imagen); si no hay servidor de casa, directamente al IGN.
let PRE=null;
async function prefijo(){if(PRE!==null)return PRE;let c='';try{c=typeof keyGet==='function'?String((await keyGet('rutas_casa'))||'').trim().replace(/\/+$/,''):'';}catch(e){}
  return PRE=c?c+'/ign':'https://www.ign.es';}
const URL_IGN=(b,W,H)=>`${PRE||'https://www.ign.es'}/wms-inspire/mapa-raster?SERVICE=WMS&VERSION=1.3.0&REQUEST=GetMap&LAYERS=mtn_rasterizado&STYLES=&CRS=EPSG:4326&BBOX=${b.s},${b.w},${b.n},${b.e}&WIDTH=${W}&HEIGHT=${H}&FORMAT=image/jpeg`;
// trocea el recuadro b en imágenes de unos `km` de lado, de 2048 píxeles como mucho
function rejilla(b,km,g){const lm=(b.s+b.n)/2,nx=Math.max(1,Math.ceil((b.e-b.w)*KLO(lm)/km)),ny=Math.max(1,Math.ceil((b.n-b.s)*KLA/km)),
  dw=(b.e-b.w)/nx,dh=(b.n-b.s)/ny,T=[];
  for(let i=0;i<nx;i++)for(let j=0;j<ny;j++){const t={s:b.s+j*dh,n:b.s+(j+1)*dh,w:b.w+i*dw,e:b.w+(i+1)*dw},
    wk=dw*KLO(lm),hk=dh*KLA,m=Math.max(wk,hk),W=Math.round(2048*wk/m),H=Math.round(2048*hk/m);
    T.push({id:`${g}|${km}|${i}|${j}`,g,b:t,W,H,res:dw/W});}
  return T;}

/* ---------- descarga (3 a la vez) ---------- */
async function descarga(T,avance){await indice();await prefijo();const ya=new Set(IDX.map(o=>o.id)),F=T.filter(t=>!ya.has(t.id));
  let hechas=T.length-F.length,fallos=0,i=0;avance(hechas,T.length);
  try{navigator.storage&&navigator.storage.persist&&navigator.storage.persist();}catch(e){}
  async function uno(){while(i<F.length){const t=F[i++];
    try{const r=await fetch(URL_IGN(t.b,t.W,t.H));if(!r.ok)throw new Error(r.status);const bl=await r.blob();
      if(!/^image\//.test(bl.type)||bl.size<2000)throw new Error('no es una imagen');
      const meta={id:t.id,g:t.g,b:t.b,res:t.res,kb:Math.round(bl.size/1024)};
      await tx(['meta','img'],'readwrite',x=>{x.objectStore('img').put({id:t.id,bl});return x.objectStore('meta').put(meta);});
      IDX.push(meta);hechas++;}
    catch(e){fallos++;}
    avance(hechas,T.length);}}
  await Promise.all([uno(),uno(),uno()]);return {hechas,fallos,total:T.length};}
async function borra(g){await indice();const L=grupo(g);
  await tx(['meta','img'],'readwrite',x=>{L.forEach(o=>{x.objectStore('meta').delete(o.id);x.objectStore('img').delete(o.id);});});
  IDX=IDX.filter(o=>o.g!==g);}

/* ---------- los mapas usan lo guardado si no llega el del IGN ---------- */
async function sinConexion(M){const L=await indice();if(!L.length)return;const b=M.box(),c=[(b.s+b.n)/2,(b.w+b.e)/2],vr=(b.e-b.w)/b.W;
  const C=L.filter(o=>o.b.s<=c[0]&&o.b.n>=c[0]&&o.b.w<=c[1]&&o.b.e>=c[1]);if(!C.length)return;
  const o=C.sort((a,z)=>Math.abs(Math.log(a.res/vr))-Math.abs(Math.log(z.res/vr)))[0];
  if(M._offId===o.id&&M.img)return;
  let rec;try{rec=await tx(['img'],'readonly',t=>t.objectStore('img').get(o.id));}catch(e){return;}
  if(!rec||!rec.bl)return;const u=URL.createObjectURL(rec.bl),im=new Image();
  im.onload=()=>{if(M._offU)URL.revokeObjectURL(M._offU);M._offU=u;M._offId=o.id;M.img=im;M.ib=o.b;M.draw();};im.onerror=()=>URL.revokeObjectURL(u);im.src=u;}
const _NM=NavMap;
NavMap=function(){const M=_NM.apply(this,arguments);if(!M||typeof M.base!=='function')return M;const ob=M.base;
  M.base=function(){if(navigator.onLine===false){sinConexion(M);return;}const prev=M.ib;ob.apply(this,arguments);
    clearTimeout(M._offT);M._offT=setTimeout(()=>{if(M.ib===prev)sinConexion(M);},7000);};
  return M;};
try{window.NavMap=NavMap;}catch(e){}

/* ---------- 🥾 ficha de ruta: «Guardar el mapa de esta ruta» ---------- */
function cajaRuta(r){const la=r.lin.map(p=>p[0]),lo=r.lin.map(p=>p[1]);let s=Math.min(...la),n=Math.max(...la),w=Math.min(...lo),e=Math.max(...lo);
  const ml=Math.max(.012,(n-s)*.15),mo=Math.max(.016,(e-w)*.15);return {s:s-ml,n:n+ml,w:w-mo,e:e+mo};}
async function botonRuta(r){const F=$('ruFicha');if(!F||!r||!r.lin||r.lin.length<2)return;
  let d=$('ruOff');if(!d){d=document.createElement('div');d.id='ruOff';d.className='card';d.style.marginTop='8px';
    const m=$('ruMapa');if(m&&m.parentNode&&F.contains(m))m.parentNode.insertAdjacentElement('afterend',d);else F.appendChild(d);}
  const g='ruta:'+String(r.id||r.n||'').slice(0,80);await indice();let falta=0;
  const pinta=()=>{const L=grupo(g),ok=L.length&&!falta;
    d.innerHTML=ok?`<b>📥 Mapa guardado en el móvil</b><div class="note" style="margin:4px 0">Sin cobertura, el mapa de esta ruta sale igual (${mb(L)} MB).</div><button type="button" class="gpsBig gris" id="ruOffB">Borrar el mapa guardado</button>`
      :`<b>📥 Para el monte sin cobertura</b><div class="note" style="margin:4px 0">${falta?'⚠️ Faltan '+falta+' trozo(s) por bajar.':'Guarda en el móvil el mapa topográfico de la zona de esta ruta. Ocupa unos pocos MB.'}</div><button type="button" class="gpsBig" id="ruOffB">${falta?'Completar el mapa':'Guardar el mapa de esta ruta'}</button>`;
    $('ruOffB').onclick=async()=>{if(ok){await borra(g);return pinta();}
      const b=cajaRuta(r),T=[...rejilla(b,1e6,g),...rejilla(b,6,g)];$('ruOffB').disabled=true;
      const res=await descarga(T,(h,t)=>{const x=$('ruOffB');if(x)x.textContent=`Guardando… ${h} de ${t}`;});falta=res.fallos;pinta();};};
  pinta();}
if(typeof ruFicha==='function'){const _RF=ruFicha;ruFicha=function(r){const v=_RF.apply(this,arguments);try{setTimeout(()=>botonRuta(r),0);}catch(e){}return v;};try{window.ruFicha=ruFicha;}catch(e){}}

/* ---------- 🧭 GPS: «Mapa de Navarra sin conexión» ---------- */
function conPueblos(cb){if(window.PUEBLOS)return cb();const s=document.createElement('script');s.src='pueblos.js';s.onload=cb;s.onerror=cb;document.body.appendChild(s);}
function tarjetaGps(){const rec=$('gpsRec');if(!rec||$('gpsOff'))return;const d=document.createElement('div');d.id='gpsOff';d.className='card';rec.parentNode.insertBefore(d,rec);
  const g='navarra';let falta=0;
  const pinta=async()=>{await indice();const L=grupo(g),ok=L.length&&!falta;
    d.innerHTML=ok?`<b>📥 Mapa de Navarra sin conexión</b><div class="note" style="margin:4px 0">Guardado en el móvil (${mb(L)} MB). Sin cobertura, el mapa del GPS en plano sale igual. Calcular rutas nuevas sí necesita conexión.</div><button type="button" class="gpsBig gris" id="gpsOffB">Borrar el mapa guardado</button>`
      :`<b>📥 Mapa de Navarra sin conexión</b><div class="note" style="margin:4px 0">${falta?'⚠️ Faltan '+falta+' trozo(s) por bajar.':'Guarda en el móvil el mapa topográfico de toda Navarra para cuando no haya cobertura. Ocupa del orden de <b>100-150 MB</b>: mejor con WiFi.'}</div><button type="button" class="gpsBig" id="gpsOffB">${falta?'Completar la descarga':'Descargar el mapa de Navarra'}</button>`;
    $('gpsOffB').onclick=async()=>{if(ok){if(!confirm('¿Borrar el mapa de Navarra guardado en el móvil?'))return;await borra(g);return pinta();}
      if(!falta&&!confirm('Se van a descargar unos 100-150 MB. ¿Seguro? (mejor con WiFi)'))return;$('gpsOffB').disabled=true;
      conPueblos(async()=>{const P=(window.PUEBLOS&&PUEBLOS.pueblos||[]).map(p=>p.pt),cerca=b=>!P.length||P.some(([a,o])=>a>=b.s-.06&&a<=b.n+.06&&o>=b.w-.08&&o<=b.e+.08);
        const T=[...rejilla(NAV,1e6,g),...rejilla(NAV,16,g).filter(t=>cerca(t.b))];
        const res=await descarga(T,(h,t)=>{const x=$('gpsOffB');if(x)x.textContent=`Descargando… ${h} de ${t}`;});falta=res.fallos;await pinta();});};};
  pinta();}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',tarjetaGps);else tarjetaGps();
})();
