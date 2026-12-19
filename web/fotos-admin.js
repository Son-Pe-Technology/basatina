/* =====================================================================
   📸 CAMBIAR FOTOS DE LA APP DESDE EL MÓVIL (28 nov. 2026, lo pidió Pedro para que Sonia sea autónoma)
   En el ⭐ Panel de administración hay una tarjeta «📸 Fotos de la app» que abre esta pantalla (pestaña fotosadm):
     1. Elegir una foto de la galería.
     2. Elegir dónde va: la cabecera de una sección o un cuadro del menú.
     3. Encuadrar (arrastrar con el dedo y zoom) y poner autor y, si se quiere, qué se ve.
     4. «Publicar»: la app la recorta y la reduce sola (cabecera 900×375 o menú 1000×434, más la foto entera
        de hasta 1600 px para cuando se toca la cabecera) y la sube a GitHub en UN solo cambio, con la llave
        de GitHub que ya tienen los móviles de administración (ghTok).
   Lo que se sube:
     · web/foto-sx-<sitio>-<fecha>.webp           (la cabecera o el cuadro del menú)
     · web/fotos-full/foto-sx-<sitio>-<fecha>.webp (la foto entera, solo cabeceras)
     · web/fotos-propias.js                        (la lista: qué foto va en cada sitio y de quién es)
   El robot «Huella de la pantalla» (version.yml) recalcula version.json y a los móviles les llega sola.
   La foto vieja de ese sitio se borra en el mismo cambio. «Volver a la de antes» quita la foto puesta.
   ===================================================================== */
(function(){
if(typeof svSec!=='function')return;
const $=id=>document.getElementById(id);
const X=s=>String(s==null?'':s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const REPO='https://api.github.com/repos/Son-Pe-Technology/basatina';
const DATOS='web/fotos-propias.js';
const MENU=(window.M6_GRUPOS||[]).map(g=>g[0]).concat([]).filter(Boolean);if(!MENU.length)MENU.push('Historia','Noticias','Localidades','Cuadrilla BasatiNA');   // 20 dic. 2026: los 15 grupos del menú nuevo
const AUTORES=['Sonia','Pedrito','Miren I.G.','Txus','Foto libre'];
const TAM={cab:[900,375],menu:[1000,434]};
const tok=()=>{try{return typeof ghTok==='function'?ghTok():'';}catch(e){return '';}};
const FPd=()=>{const d=window.FOTOS_PROPIAS||{};d.cab=d.cab||{};d.menu=d.menu||{};return window.FOTOS_PROPIAS=d;};
const slug=s=>String(s).normalize('NFD').replace(/[̀-ͯ]/g,'').toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'');
const sinEmo=s=>String(s||'').replace(/[\u{1F000}-\u{1FFFF}\u{2600}-\u{27BF}\u{2B00}-\u{2BFF}\u{FE0F}\u{200D}]/gu,'').trim();

/* ---------- las fotos del menú puestas desde el móvil ---------- */
const cssM=document.createElement('style');document.head.appendChild(cssM);
function aplicaMenu(){const M=FPd().menu;
  cssM.textContent=Object.keys(M).filter(k=>M[k]&&M[k].f).map(k=>`html body.bna #bnaDGrid>.dgroup.m6G.m6G[data-m6="${k.replace(/"/g,'')}"]{background-image:linear-gradient(180deg,rgba(0,0,0,0) 55%,rgba(0,0,0,.55) 100%),url('${M[k].f}') !important}`).join('\n');
  try{if(window.m6Creditos)m6Creditos();}catch(e){}}
aplicaMenu();
const repinta=()=>{aplicaMenu();try{if(window.cfRepinta)cfRepinta();}catch(e){}};

/* ---------- pantalla ---------- */
const st=document.createElement('style');st.textContent=`
#t-fotosadm .faMarco{position:relative;width:100%;aspect-ratio:2.4;border-radius:14px;overflow:hidden;background:#222;touch-action:none;cursor:grab;margin:8px 0}
#t-fotosadm .faMarco canvas{width:100%;height:100%;display:block}
#t-fotosadm .faMarco .faAyuda{position:absolute;left:0;right:0;bottom:6px;text-align:center;color:#fff;font-size:12px;text-shadow:0 1px 3px #000;pointer-events:none}
#t-fotosadm label.faL{display:block;font-weight:700;margin:10px 0 4px}
#t-fotosadm select,#t-fotosadm input[type=text]{width:100%;box-sizing:border-box;padding:10px;border-radius:10px;border:1px solid var(--line,#ccc);font-size:15px;background:#fff}
#t-fotosadm input[type=range]{width:100%}
#t-fotosadm .faBts{display:grid;grid-template-columns:1fr 1fr;gap:8px;margin-top:10px}
#t-fotosadm .faBts button,#t-fotosadm .faBig{padding:12px;border-radius:12px;border:1px solid var(--line,#ccc);background:#fff;font-weight:700;font-size:15px}
#t-fotosadm .faBig{width:100%;margin-top:10px;background:#3d6b35;color:#fff;border-color:#3d6b35}
#t-fotosadm .faBig:disabled{opacity:.5}
#t-fotosadm .faYa{display:grid;grid-template-columns:96px 1fr auto;gap:10px;align-items:center;padding:8px 0;border-top:1px solid var(--line,#eee)}
#t-fotosadm .faYa img{width:96px;height:40px;object-fit:cover;border-radius:8px}
#t-fotosadm .faYa button{padding:8px 10px;border-radius:10px;border:1px solid #c33;color:#c33;background:#fff;font-weight:700}
#t-fotosadm .faMsg{margin-top:8px;font-weight:700}
`;document.head.appendChild(st);
const sec=svSec('fotosadm',`<div class="noFB">
<div class="card"><b>📸 Poner una foto</b><div class="note">Elige la foto, dónde va, encuádrala y publícala. Llega sola a todos los móviles en unos minutos.</div>
 <button class="faBig" id="faElegir" type="button" style="background:#fff;color:inherit;border-color:var(--line,#ccc)">🖼️ Elegir foto de la galería</button>
 <input type="file" id="faFile" accept="image/*" style="display:none">
 <div id="faPaso" style="display:none">
  <label class="faL" for="faDonde">¿Dónde va?</label><select id="faDonde"></select>
  <div class="faMarco" id="faMarco"><canvas id="faCv"></canvas><div class="faAyuda">Arrastra con el dedo para encuadrar</div></div>
  <label class="faL" for="faZoom">Zoom</label><input type="range" id="faZoom" min="1" max="3" step="0.01" value="1">
  <label class="faL" for="faAutor">¿De quién es la foto?</label><select id="faAutor"></select>
  <input type="text" id="faOtro" placeholder="Nombre del autor" style="display:none;margin-top:6px">
  <label class="faL" for="faQue">¿Qué se ve? (opcional)</label><input type="text" id="faQue" maxlength="80" placeholder="Ej.: hayedo de Irati en otoño">
  <button class="faBig" id="faPub" type="button">📤 Publicar foto</button>
  <div class="faMsg" id="faMsg"></div>
 </div>
 <div class="faMsg" id="faSinLlave" style="display:none">❌ Este móvil no tiene la llave de GitHub. Entra en «Mi cuenta» con tu correo de administradora.</div>
</div>
<div class="card"><b>🗂️ Fotos puestas desde el móvil</b><div id="faLista"></div></div>
</div>`);
try{TITLES.fotosadm='📸 Fotos de la app';PVS_ESC.fotosadm='bokeh';}catch(e){}

/* sitios donde puede ir: los cuadros del menú y las cabeceras de las secciones */
function opciones(){const s=$('faDonde');if(!s||s.options.length)return;
  const secs=[...document.querySelectorAll('section[id^="t-"]')].map(x=>x.id.slice(2))
    .filter(t=>t!=='fotosadm'&&typeof TITLES!=='undefined'&&TITLES[t]).map(t=>[t,sinEmo(TITLES[t])]).filter(x=>x[1])
    .sort((a,b)=>a[1].localeCompare(b[1],'es'));
  s.innerHTML='<optgroup label="Cuadros del menú">'+MENU.map(k=>`<option value="menu:${X(k)}">Menú · ${X(k)}</option>`).join('')+'</optgroup>'+
    '<optgroup label="Cabecera de una sección">'+secs.map(([t,n])=>`<option value="cab:${X(t)}">${X(n)}</option>`).join('')+'</optgroup>';
  const yo=(()=>{try{return localStorage.getItem('edName')||'';}catch(e){return '';}})();
  const au=AUTORES.slice();if(yo&&!au.includes(yo))au.unshift(yo);
  $('faAutor').innerHTML=au.map(a=>`<option${a===yo?' selected':''}>${X(a)}</option>`).join('')+'<option value="__otro">Otra persona…</option>';}

/* ---------- encuadre ---------- */
let BMP=null,ZX=.5,ZY=.5;
const tipo=()=>($('faDonde').value||'cab:').split(':')[0];
function recorte(){const [w,h]=TAM[tipo()],R=w/h,W=BMP.width,H=BMP.height,z=+$('faZoom').value||1;
  let cw=W,ch=W/R;if(ch>H){ch=H;cw=H*R;}cw/=z;ch/=z;
  const x=Math.max(0,Math.min(W-cw,ZX*W-cw/2)),y=Math.max(0,Math.min(H-ch,ZY*H-ch/2));return [x,y,cw,ch];}
function pinta(){if(!BMP)return;const cv=$('faCv'),[w,h]=TAM[tipo()];$('faMarco').style.aspectRatio=w/h;
  cv.width=w/2;cv.height=h/2;const [x,y,cw,ch]=recorte();cv.getContext('2d').drawImage(BMP,x,y,cw,ch,0,0,cv.width,cv.height);}
(function arrastre(){const m=$('faMarco');let p=null;
  m.addEventListener('pointerdown',e=>{if(!BMP)return;p={x:e.clientX,y:e.clientY,zx:ZX,zy:ZY};m.setPointerCapture(e.pointerId);e.preventDefault();e.stopPropagation();},true);
  m.addEventListener('pointermove',e=>{if(!p)return;const [,,cw,ch]=recorte(),r=m.getBoundingClientRect();
    ZX=p.zx-(e.clientX-p.x)/r.width*cw/BMP.width;ZY=p.zy-(e.clientY-p.y)/r.height*ch/BMP.height;
    const [x,y]=recorte();ZX=(x+cw/2)/BMP.width;ZY=(y+ch/2)/BMP.height;pinta();e.preventDefault();e.stopPropagation();},true);
  const fin=e=>{p=null;};m.addEventListener('pointerup',fin,true);m.addEventListener('pointercancel',fin,true);})();

$('faElegir').onclick=()=>{if(!tok()){$('faSinLlave').style.display='block';return;}$('faFile').click();};
$('faFile').onchange=async()=>{const f=$('faFile').files[0];if(!f)return;$('faMsg').textContent='';
  try{BMP=await createImageBitmap(f,{imageOrientation:'from-image'});}catch(e){try{BMP=await createImageBitmap(f);}catch(e2){$('faMsg').textContent='❌ No he podido abrir esa foto.';return;}}
  ZX=ZY=.5;$('faZoom').value=1;opciones();$('faPaso').style.display='block';pinta();};
$('faZoom').oninput=pinta;
$('faDonde').onchange=()=>{ZX=ZY=.5;pinta();};
$('faAutor').onchange=()=>{$('faOtro').style.display=$('faAutor').value==='__otro'?'block':'none';};

/* ---------- imagen → webp en base64 ---------- */
function blob(cv,q){return new Promise(r=>cv.toBlob(b=>r(b),'image/webp',q));}
async function b64(b){const u=new Uint8Array(await b.arrayBuffer());let s='';for(let i=0;i<u.length;i+=0x8000)s+=String.fromCharCode.apply(null,u.subarray(i,i+0x8000));return btoa(s);}
async function hazFotos(){const [w,h]=TAM[tipo()],[x,y,cw,ch]=recorte();
  const c1=document.createElement('canvas');c1.width=w;c1.height=h;const g=c1.getContext('2d');g.imageSmoothingQuality='high';g.drawImage(BMP,x,y,cw,ch,0,0,w,h);
  const out={cab:await blob(c1,.82)};
  if(tipo()==='cab'){const k=Math.min(1,1600/Math.max(BMP.width,BMP.height)),c2=document.createElement('canvas');c2.width=Math.round(BMP.width*k);c2.height=Math.round(BMP.height*k);
    const g2=c2.getContext('2d');g2.imageSmoothingQuality='high';g2.drawImage(BMP,0,0,c2.width,c2.height);out.full=await blob(c2,.8);}
  if(!out.cab||out.cab.type!=='image/webp')throw new Error('Este móvil no sabe hacer fotos webp');
  return out;}

/* ---------- GitHub: todo en un solo cambio ---------- */
async function gh(path,body,metodo){const r=await fetch(REPO+path,{method:metodo||(body?'POST':'GET'),cache:'no-store',
    headers:{Authorization:'Bearer '+tok(),Accept:'application/vnd.github+json','Content-Type':'application/json'},body:body?JSON.stringify(body):undefined});
  if(!r.ok){const t=await r.text().catch(()=>'');const e=new Error('GitHub '+r.status+' '+t.slice(0,120));e.st=r.status;throw e;}return r.json();}
async function leeDatos(ref){const r=await fetch(REPO+'/contents/'+DATOS+'?ref='+ref,{cache:'no-store',headers:{Authorization:'Bearer '+tok(),Accept:'application/vnd.github.raw+json'}});
  if(!r.ok)return {cab:{},menu:{}};const t=await r.text();const m=t.match(/window\.FOTOS_PROPIAS\s*=\s*(\{[\s\S]*\})\s*;/);
  try{const d=JSON.parse(m[1]);d.cab=d.cab||{};d.menu=d.menu||{};return d;}catch(e){return {cab:{},menu:{}};}}
const datosJS=d=>`/* 📸 Fotos puestas desde el móvil (⭐ Panel de administración → «Cambiar fotos de la app»).
   ESTE ARCHIVO LO ESCRIBE LA APP: no tocar a mano. cab = cabeceras de sección, menu = cuadros del menú. */
window.FOTOS_PROPIAS=${JSON.stringify(d)};
`;
// cambia(d) recibe los datos actuales y devuelve {nuevos:[[ruta,base64]], borrar:[rutas], msg}
async function commit(cambia){for(let intento=0;intento<3;intento++){
  const ref=await gh('/git/ref/heads/main'),base=ref.object.sha,bc=await gh('/git/commits/'+base);
  const d=await leeDatos(base),c=await cambia(d),tree=[];
  for(const [ruta,b] of c.nuevos){const bl=await gh('/git/blobs',{content:b,encoding:'base64'});tree.push({path:ruta,mode:'100644',type:'blob',sha:bl.sha});}
  const txt=await gh('/git/blobs',{content:datosJS(d),encoding:'utf-8'});tree.push({path:DATOS,mode:'100644',type:'blob',sha:txt.sha});
  for(const ruta of c.borrar)tree.push({path:ruta,mode:'100644',type:'blob',sha:null});
  const tr=await gh('/git/trees',{base_tree:bc.tree.sha,tree});
  const quien=(()=>{try{return localStorage.getItem('edName')||'';}catch(e){return '';}})();
  const nc=await gh('/git/commits',{message:c.msg+(quien?` (desde el móvil de ${quien})`:' (desde el móvil)'),tree:tr.sha,parents:[base]});
  try{await gh('/git/refs/heads/main',{sha:nc.sha},'PATCH');return d;}
  catch(e){if(e.st!==422&&e.st!==409)throw e;}}   // alguien ha cambiado algo a la vez: se repite con lo último
  throw new Error('GitHub ocupado, prueba otra vez');}
const viejos=x=>x?[x.f&&'web/'+x.f,x.full&&'web/'+x.full].filter(Boolean):[];

$('faPub').onclick=async()=>{const b=$('faPub'),m=$('faMsg');if(!BMP)return;
  const [t,k]=[tipo(),$('faDonde').value.slice($('faDonde').value.indexOf(':')+1)];
  let autor=$('faAutor').value;if(autor==='__otro')autor=$('faOtro').value.trim();if(!autor){m.textContent='Pon de quién es la foto.';return;}
  const que=$('faQue').value.trim(),nom=$('faDonde').selectedOptions[0].textContent;
  b.disabled=true;m.textContent='⏳ Preparando la foto…';
  try{const F=await hazFotos(),id='foto-sx-'+slug(t==='menu'?'menu-'+k:k)+'-'+Date.now().toString(36)+'.webp';
    const e={f:id,a:autor,h:new Date().toISOString().slice(0,10)};if(que)e.q=que;if(F.full)e.full='fotos-full/'+id;
    const nuevos=[['web/'+id,await b64(F.cab)]];if(F.full)nuevos.push(['web/'+e.full,await b64(F.full)]);
    m.textContent='⏳ Subiendo…';
    const d=await commit(async d=>{const vj=viejos(d[t][k]);d[t][k]=e;return {nuevos,borrar:vj,msg:`📸 Foto nueva en ${nom} (© ${autor})`};});
    window.FOTOS_PROPIAS=d;repinta();lista();
    m.textContent='✅ ¡Publicada! En tu móvil ya se ve; a los demás les llega en unos minutos.';
    BMP=null;$('faFile').value='';$('faQue').value='';$('faPaso').style.display='none';
    try{toast('📸 Foto publicada en '+nom);}catch(x){}
  }catch(x){m.textContent='❌ No se ha podido publicar: '+(x.message||x);}
  b.disabled=false;};

/* ---------- lista de lo puesto y «volver a la de antes» ---------- */
function lista(){const L=$('faLista');if(!L)return;const d=FPd(),it=[];
  Object.keys(d.menu).forEach(k=>it.push(['menu',k,'Menú · '+k,d.menu[k]]));
  Object.keys(d.cab).forEach(k=>it.push(['cab',k,sinEmo((typeof TITLES!=='undefined'&&TITLES[k])||k),d.cab[k]]));
  L.innerHTML=it.length?it.map(([t,k,n,x],i)=>`<div class="faYa"><img src="${X(x.f)}" alt="" loading="lazy"><div><b>${X(n)}</b><div class="note">© ${X(x.a)} · ${X(x.h||'')}</div></div><button type="button" data-i="${i}">Quitar</button></div>`).join('')
    :'<div class="note">Todavía no hay ninguna. Las que pongas saldrán aquí y podrás quitarlas para volver a la foto de antes.</div>';
  L.querySelectorAll('button[data-i]').forEach(bt=>bt.onclick=async()=>{const [t,k,n]=it[+bt.dataset.i];
    if(!tok()){$('faSinLlave').style.display='block';return;}
    if(!confirmar(bt))return;bt.disabled=true;bt.textContent='⏳';
    try{const d=await commit(async d=>{const vj=viejos(d[t][k]);delete d[t][k];return {nuevos:[],borrar:vj,msg:`📸 Vuelve la foto de antes en ${n}`};});
      window.FOTOS_PROPIAS=d;repinta();lista();try{toast('Vuelve la foto de antes en '+n);}catch(x){}}
    catch(x){bt.disabled=false;bt.textContent='Quitar';try{toast('❌ No se ha podido quitar: '+(x.message||x));}catch(y){}}});}
// sin ventanas del sistema (bloquean la app): primer toque avisa, segundo toque quita
function confirmar(bt){if(bt.dataset.ok)return true;bt.dataset.ok=1;bt.textContent='¿Seguro?';setTimeout(()=>{if(!bt.disabled){delete bt.dataset.ok;bt.textContent='Quitar';}},4000);return false;}

const _s=showTab;showTab=function(t){const r=_s.apply(this,arguments);if(t==='fotosadm'){try{opciones();lista();$('faSinLlave').style.display=tok()?'none':'block';}catch(e){}}return r;};

/* ---------- tarjeta en el ⭐ Panel de administración ---------- */
const box=$('sadBody');
if(box){const pon=()=>{if(!$('sadPendC')||$('sadFotos'))return;const c=document.createElement('div');c.className='card';c.id='sadFotos';
    c.innerHTML='<b>📸 Fotos de la app</b><div class="note">Cambia la foto de cualquier cabecera o cuadro del menú desde tu móvil. Se publica sola.</div><button class="faBig" type="button" style="width:100%;margin-top:8px;padding:12px;border-radius:12px;border:0;background:#3d6b35;color:#fff;font-weight:700;font-size:15px">Cambiar fotos</button>';
    c.querySelector('button').onclick=()=>showTab('fotosadm');
    const p=$('sadPendC');p.parentNode.insertBefore(c,p.nextSibling);};
  new MutationObserver(pon).observe(box,{childList:true});pon();}
})();
