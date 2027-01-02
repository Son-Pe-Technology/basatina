/* =====================================================================
   ⚠️ CINTA DE AVISOS (9 dic. 2026, lo pidió Pedro)
   Como la cinta de titulares del Inicio, pero con la etiqueta «Avisos»: los avisos de cada pantalla
   van pasando arriba en una sola línea. Al tocarla se abre (o se cierra) el recuadro con todos los detalles.
   - Carreteras (incid): incidencias activas, cortes y nieve/hielo de la DGT.
   - El tiempo: avisos de AEMET en Navarra.
   - Escapadas: «Antes de salir hoy» (avisos del monte, AEMET, batidas y carreteras cortadas).
   Además, el mapa de Carreteras queda fijo con el botón ⛶ para abrirlo en grande (botones-mapas.js).
   ===================================================================== */
(function(){
const $=id=>document.getElementById(id);
const E=s=>String(s==null?'':s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const css=document.createElement('style');
css.textContent=`
.bnCinta{display:flex;align-items:center;gap:8px;background:#fff;border:1px solid var(--line,#dfe6dc);border-radius:14px;padding:8px 10px;margin:0 0 10px;cursor:pointer;box-shadow:0 2px 8px rgba(29,45,35,.05);overflow:hidden}
.bnCinta .bnCL{flex:none;font-size:12px;font-weight:800;letter-spacing:.04em;text-transform:uppercase;color:#c62828;background:#ffebee;border-radius:8px;padding:4px 7px}
.bnCinta.ok .bnCL{color:#2e7d32;background:#e8f5e9}
.bnCinta .nwTkC b{color:#c62828}
.bnCinta.ok .nwTkC b{color:#2e7d32}
.bnCinta:active .nwTkC{animation-play-state:paused}
.bnCOc{display:none!important}`;
document.head.appendChild(css);

// la cinta de una pantalla: se crea arriba del primer recuadro
function cinta(secId,id,tap){const sec=$(secId);if(!sec)return null;let c=$(id);
  if(!c){c=document.createElement('div');c.id=id;c.className='bnCinta';c.setAttribute('role','button');
    c.innerHTML='<span class="bnCL">⚠️ Avisos</span><div class="nwTkV"><div class="nwTkC"><span>Cargando avisos…</span></div></div>';
    const ref=[...sec.children].find(e=>e.classList.contains('card'));if(ref)ref.before(c);else sec.prepend(c);
    c.onclick=tap;}
  return c;}
function pon(c,items,ok){if(!c)return;const el=c.querySelector('.nwTkC');c.classList.toggle('ok',!!ok);
  const h=items.map(x=>`<span>${x}</span>`).join('<i>•</i>');
  if(el._h===h)return;el._h=h;
  el.innerHTML=h+'<i>•</i>'+h+'<i>•</i>';   // dos veces seguidas: así da la vuelta sin saltos
  requestAnimationFrame(()=>ritmo(el,true));
  if(!el._ro&&window.ResizeObserver){el._ro=new ResizeObserver(()=>ritmo(el,false));el._ro.observe(el);}}
/* 19 dic. 2026 (Pedro: «los avisos del tiempo pasan a una velocidad de locos»): la velocidad se calculaba en el momento
   de rellenar la cinta, y muchas veces la pantalla aún estaba escondida: medía 0 de ancho y ponía el mínimo (14 s)
   aunque el texto fuera larguísimo, así que pasaba volando. Ahora se vuelve a calcular cuando la cinta se ve de verdad
   (ResizeObserver avisa cuando cambia de tamaño), y va más despacio: 35 puntos por segundo, como la de «movimiento reducido». */
function ritmo(el,reinicia){const w=el.scrollWidth/2;if(!w)return;const d=Math.max(20,w/35).toFixed(1)+'s';
  if(!reinicia&&el.style.animationDuration===d)return;
  if(reinicia){el.style.animation='none';void el.offsetWidth;el.style.animation='';}
  el.style.animationDuration=d;}
// los recuadros de detalle: escondidos; al tocar la cinta se abren y se cierran
function alterna(L){const vis=L.some(e=>e&&!e.classList.contains('bnCOc'));L.forEach(e=>e&&e.classList.toggle('bnCOc',vis));if(L.includes($('inSum')))ABIERTO=!vis;
  const p=L.find(Boolean);if(!vis&&p)setTimeout(()=>p.scrollIntoView({behavior:'smooth',block:'nearest'}),50);}
let ABIERTO=false;
const limpia=h=>String(h||'').replace(/<button[\s\S]*?<\/button>/g,'').replace(/<br\s*\/?>/g,' · ').replace(/\s+/g,' ').trim();
// avisos que ya están en un recuadro con desplegables (.avd): cada uno, en la cinta
function deRecuadro(card){const L=[...card.querySelectorAll('.avd')].map(a=>{const s=a.querySelector('summary'),d=a.querySelector('.s');
    return s?limpia(s.innerHTML)+(d?' · '+limpia(d.innerHTML):''):limpia(a.innerHTML);});
  if(L.length)return [L,false];const n=card.querySelector('.note');return [[limpia(n?n.innerHTML:'Sin avisos')],true];}

/* ---------- 🚧 Carreteras ---------- */
function incid(){const c=cinta('t-incid','incCinta',()=>alterna([$('inSum'),$('vialCard')]));if(!c)return;
  const L=(typeof INC!=='undefined'&&INC)||[];
  if(!INC){const t=($('inSum')||{}).textContent||'';if(/No se pudieron/.test(t))pon(c,['🚧 No se pudieron leer las incidencias ahora'],false);return;}
  const sum=$('inSum');if(sum)sum.classList.toggle('bnCOc',!!sum.querySelector('.kpi')&&!ABIERTO);   // si falla la descarga, el aviso con «Reintentar» se ve
  const cort=L.filter(x=>x.cerr||/cortad|cerrad/i.test(x.af+' '+x.tit));
  const it=[`🚧 <b>${L.length} incidencia${L.length===1?'':'s'}</b> en las carreteras de Navarra${cort.length?` · <b>${cort.length} con cortes</b>`:''}`];
  cort.slice(0,12).forEach(x=>it.push(`⛔ <b>${E(x.car)}</b> ${E(x.tit||x.tipo)}${x.pk!=null?' (PK '+E(x.pk)+')':''}`));
  const V=window._bnVial;
  if(V){const R=V.L||[];if(R.length)R.slice(0,10).forEach(r=>it.push(`${typeof vialIco==='function'?vialIco(r):'❄️'} <b>${E(r.car||'Carretera')}</b> ${E(typeof vialTxt==='function'?vialTxt(r):'')}`));
    else it.push('✅ Sin nieve, hielo ni niebla en las carreteras de Navarra (DGT)');}
  if(typeof INAT!=='undefined'&&INAT)it.push(`🔄 Actualizado a las ${new Date(INAT).toTimeString().slice(0,5)} · toca para ver los detalles`);
  pon(c,it,!cort.length&&!(V&&V.L&&V.L.length));}
if(typeof inRender==='function'){const _r=inRender;inRender=function(){const r=_r.apply(this,arguments);try{incid();}catch(e){}return r;};}
async function vial(){if(typeof vialCarga!=='function')return;try{window._bnVial=await vialCarga();}catch(e){}
  const v=$('vialCard');if(v)v.classList.toggle('bnCOc',!ABIERTO);try{incid();}catch(e){}}

/* ---------- ⛅ El tiempo: avisos de AEMET ---------- */
function tiempo(){const card=$('tAv');if(!card)return;const c=cinta('t-tiempo','tAvCinta',()=>alterna([card]));if(!c)return;
  if(!card.dataset.bnC){card.dataset.bnC='1';card.classList.add('bnCOc');}
  const L=typeof AVISOS!=='undefined'?AVISOS:null;
  if(L==null){const[t,ok]=deRecuadro(card);pon(c,t,ok);return;}
  if(!L.length)return pon(c,['✅ Sin avisos meteorológicos de AEMET en Navarra'],true);
  const S=typeof SEVC!=='undefined'?SEVC:{},fd=typeof fmtDT==='function'?fmtDT:(()=>'');
  pon(c,L.map(a=>{const s=S[a.sev]||['⚠️',a.sev||'Aviso'];return `${s[0]} <b>${E(s[1])}</b> · ${E(a.ev)} (${E(a.area)})${a.on?' · '+E(fd(a.on))+' → '+E(fd(a.exp)):''}`;}),false);}
if(typeof avisoBanner==='function'){const _a=avisoBanner;avisoBanner=function(){const r=_a.apply(this,arguments);try{tiempo();}catch(e){}return r;};}
if(typeof extraRender==='function'){const _x=extraRender;extraRender=async function(){const r=await _x.apply(this,arguments);try{tiempo();}catch(e){}return r;};}

/* ---------- 🥾 Escapadas: «Antes de salir hoy» ---------- */
function monte(){const card=$('moAv');if(!card)return;const sec=card.closest('section');if(!sec)return;
  const c=cinta(sec.id,'moAvCinta',()=>alterna([card]));if(!c)return;
  if(!card.dataset.bnC){card.dataset.bnC='1';card.classList.add('bnCOc');}
  const [t,ok]=deRecuadro(card);pon(c,t,ok);}
if(typeof moAvisos==='function'){const _m=moAvisos;moAvisos=async function(){const r=await _m.apply(this,arguments);try{monte();}catch(e){}return r;};}

// al entrar en cada pantalla
const _st=showTab;showTab=function(t){const r=_st.apply(this,arguments);
  setTimeout(()=>{try{if(t==='incid'){incid();vial();setTimeout(vial,1500);}if(t==='tiempo')tiempo();if(t==='monte')monte();}catch(e){}},400);return r;};
// el mapa de Carreteras, fijo y con ⛶ para abrirlo en grande (por si se creó antes de botones-mapas.js)
try{if(window.mfMapa)mfMapa('inc',()=>typeof INM!=='undefined'?INM:null,'inFicha','🚧 Carreteras');}catch(e){}
// móviles con «movimiento reducido»: la cinta se mueve con JavaScript (como la de titulares)
(function(){const mq=window.matchMedia&&matchMedia('(prefers-reduced-motion: reduce)');if(!mq)return;let t0=0,on=false;const X=new WeakMap();
  function paso(t){if(!mq.matches){on=false;return;}const dt=t0?Math.min(100,t-t0):16;t0=t;
    document.querySelectorAll('.bnCinta .nwTkC').forEach(el=>{const c=el.closest('.bnCinta');if(!c.offsetParent||document.hidden||c.matches(':active'))return;
      const w=el.scrollWidth/2;if(!w)return;let x=(X.get(el)||0)-dt*0.035;if(-x>=w)x+=w;X.set(el,x);el.style.transform='translateX('+x.toFixed(1)+'px)';});
    requestAnimationFrame(paso);}
  const go=()=>{if(mq.matches&&!on){on=true;t0=0;requestAnimationFrame(paso);}};setTimeout(go,2500);try{mq.addEventListener('change',go);}catch(e){}})();
})();
