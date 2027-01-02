/* =====================================================================
   🎒 FLORA Y FAUNA: FOTOS DESDE CASA Y FICHAS SIN COBERTURA (27 dic. 2026, Pedro)
   1. Las fotos y los cantos se piden primero al HP («rutas_casa»/radar/ff/<letra>/…, raspberry/flora: almacén de nginx y
      descarga nocturna). Si el HP no contesta, a su web de siempre (iNaturalist, Wikimedia, xeno-canto…).
   2. Cada ficha que se abre se queda guardada en el móvil (IndexedDB «bnaFlora»): textos, fotos y, con wifi, el canto.
      Se guardan las 400 últimas. Con ahorro de datos, no se guarda nada solo.
   3. «Guardar para el monte» (lista de cada apartado de Navarra): textos y una foto de todas sus especies, y si se quiere
      un canto. Solo sale si el HP funciona, porque las otras webs no dejan guardar sus fotos desde la app.
   Lo usa flora-fauna.js (window.FFG), que se carga después. LAS LETRAS, IGUAL QUE EN raspberry/flora/arriba.conf.
   ===================================================================== */
(function(){
const LET={'inaturalist-open-data.s3.amazonaws.com':'i','static.inaturalist.org':'s','thumb.wikimedia.org':'t','upload.wikimedia.org':'u','xeno-canto.org':'x','observation.org':'o'};
const PRUEBA='https://upload.wikimedia.org/wikipedia/commons/3/3b/Eurasian_Bittern_-_Torrile_-_Italy_4528_%2815409347121%29.jpg',MAX=400;
let CASA='',pr=null;
const casa=u=>{const m=/^https:\/\/([^/]+)(\/.*)$/.exec(u||'');return m&&LET[m[1]]&&CASA?CASA+LET[m[1]]+m[2]:'';};
const src=u=>casa(u)||u;
async function trae(u,ms,o){const ac=new AbortController(),t=setTimeout(()=>ac.abort(),ms);try{const r=await fetch(u,Object.assign({signal:ac.signal,credentials:'omit',referrerPolicy:'no-referrer'},o||{}));return r.ok?await r.blob():null;}catch(e){return null;}finally{clearTimeout(t);}}
// ¿está el HP y tiene ya el almacén puesto? Se mira una vez, al entrar en Flora y fauna
function mira(){return pr||(pr=(async()=>{try{const b=typeof keyGet==='function'?String((await keyGet('rutas_casa'))||'').trim().replace(/\/+$/,''):'';if(!b)return false;
  CASA=b+'/radar/ff/';const x=await trae(casa(PRUEBA),6000);if(!x||!/^image\//.test(x.type)){CASA='';pr=null;return false;}return true;}catch(e){CASA='';return false;}})());}

/* ---------- lo guardado en el móvil ---------- */
let dbp=null;
function db(){return dbp||(dbp=new Promise((ok,ko)=>{if(!window.indexedDB)return ko();const r=indexedDB.open('bnaFlora',1);
  r.onupgradeneeded=()=>{r.result.createObjectStore('d',{keyPath:'k'});r.result.createObjectStore('b',{keyPath:'u'});};r.onsuccess=()=>ok(r.result);r.onerror=()=>{dbp=null;ko(r.error);};}));}
const op=async(t,m,f)=>{const d=await db();return new Promise((ok,ko)=>{const x=d.transaction(t,m),q=f(x.objectStore(t));x.oncomplete=()=>ok(q&&q.result);x.onerror=x.onabort=()=>ko(x.error);});};
const lee=(t,k)=>op(t,'readonly',s=>s.get(k)).catch(()=>null),mete=(t,v)=>op(t,'readwrite',s=>s.put(v)),quita=(t,k)=>op(t,'readwrite',s=>s.delete(k)).catch(()=>{});
const recorre=async(t,f)=>{const d=await db();return new Promise((ok,ko)=>{const r=d.transaction(t,'readwrite').objectStore(t).openCursor();r.onsuccess=()=>{const c=r.result;if(!c)return ok();f(c.value,c);c.continue();};r.onerror=()=>ko(r.error);});};
// baja un archivo (de casa o de su web) y lo guarda; true si ya está o si ha podido
async function guardaB(u,p){if(!/^https:/.test(u||''))return false;const y=await lee('b',u);if(y){if(p&&!y.p){y.p=p;await mete('b',y);}return true;}
  const c=casa(u);let b=c?await trae(c,40000):null;if(!b)b=await trae(u,40000);
  if(!b||b.size<200||b.size>8e6||/^(text|application\/(json|xml))/.test(b.type))return false;await mete('b',{u,b,p:p||'',t:Date.now()});return true;}
const objeto=async u=>{const x=u&&await lee('b',u);return x?URL.createObjectURL(x.b):'';};

/* ---------- fotos: casa → su web → lo guardado ---------- */
const X=s=>String(s==null?'':s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const img=(u,r,f)=>`src="${X(src(u))}" data-o="${X(u)}"${r&&r!==u?` data-r="${X(r)}"`:''} data-f="${f||''}" onerror="FFG.err(this)"`;
async function err(i){const d=i.dataset,p=+d.p||0;if(p===0){d.p=1;if(i.getAttribute('src')!==d.o&&navigator.onLine!==false){i.src=d.o;return;}}
  if(+d.p===1){d.p=2;const x=await objeto(d.o)||await objeto(d.r);if(x){i.addEventListener('load',()=>URL.revokeObjectURL(x),{once:true});i.src=x;return;}}
  if(d.f==='lista'&&i.parentNode){i.parentNode.style.height='56px';i.remove();}else i.style.visibility='hidden';}

/* ---------- guardar sola la ficha que se abre ---------- */
const con=()=>navigator.connection||{};
let cola=Promise.resolve();
function guarda(k,o,d){if(!d||!Object.keys(d).length||con().saveData)return;cola=cola.then(async()=>{try{const y=await lee('d',k),us=[o.ph].concat((d.ph||[]).map(x=>x.u)).filter(u=>/^https:/.test(u||''));
  const wifi=!con().type||/^(wifi|ethernet|unknown|other)$/.test(con().type);if(wifi)(d.au||[]).slice(0,1).forEach(x=>us.push(x.u));
  await mete('d',{k,d,p:y&&y.p||'',t:Date.now(),us});for(const u of us)await guardaB(u,'');await poda();}catch(e){}});}
async function poda(){const V=[];await recorre('d',v=>{if(!v.p&&v.k!=='_mundo')V.push([v.t,v.k,v.us||[]]);});if(V.length<=MAX)return;V.sort((a,b)=>a[0]-b[0]);
  const fuera=V.slice(0,V.length-MAX+30),sig=new Set(V.slice(V.length-MAX+30).flatMap(v=>v[2]));for(const [,k,us] of fuera){await quita('d',k);for(const u of us)if(!sig.has(u)){const y=await lee('b',u);if(y&&!y.p)await quita('b',u);}}}
const texto=async k=>{const x=await lee('d',k);return x?x.d:null;};

/* ---------- «Guardar para el monte» ---------- */
const packs=()=>{try{const v=JSON.parse(localStorage.getItem('ffPack')||'{}');return v&&typeof v==='object'?v:{};}catch(e){return {};}},ponPacks=v=>{try{localStorage.setItem('ffPack',JSON.stringify(v));}catch(e){}};
let marcha=null;
async function pack(g,E,cantos,det,av){if(marcha)return null;const M=marcha={g,alto:false,h:0,n:E.length};let mal=0,seg=0,mb=0;
  try{try{if(navigator.storage&&navigator.storage.persist)await navigator.storage.persist();}catch(e){}
    const Q=E.slice(),uno=async()=>{while(Q.length&&!M.alto){const o=Q.shift(),k=String(o.k||o.s);let ok=true;
      try{const d=await det(o);if(d){const us=[o.ph];if(cantos&&(d.au||[]).length)us.push(d.au[0].u);await mete('d',{k,d,p:g,t:Date.now(),us});for(const u of us)if(/^https:/.test(u||'')&&!await guardaB(u,g))ok=false;}else ok=false;}
      catch(e){ok=false;if(e&&e.name==='QuotaExceededError'){M.alto=true;M.lleno=true;}}
      if(ok)seg=0;else{mal++;if(++seg>=25)M.alto=M.red=true;}M.h++;av(M);}};
    await Promise.all([0,1,2,3,4].map(uno));
    await op('b','readonly',s=>{const r=s.openCursor();r.onsuccess=()=>{const c=r.result;if(c){if(c.value.p===g)mb+=c.value.b.size;c.continue();}};}).catch(()=>{});
    const p=packs();p[g]={n:M.h-mal,de:E.length,c:cantos?1:0,mb:Math.round(mb/1e6),t:Date.now()};ponPacks(p);return Object.assign(M,{mal});}
  finally{marcha=null;}}
async function borra(g){for(const t of ['d','b'])await recorre(t,(v,c)=>{if(v.p===g)c.delete();}).catch(()=>{});const p=packs();delete p[g];ponPacks(p);}
window.FFG={mira,src,casa,img,err,guarda,guardaB,objeto,texto,pack,borra,packs,mete,lee,hay:()=>!!CASA,marcha:()=>marcha};
})();
