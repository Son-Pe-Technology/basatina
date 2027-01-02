/* =====================================================================
   🎭 AGENDA CULTURAL POR APARTADOS (20 dic. 2026, Sonia)
   La carpeta «Ocio» del menú pasa a ser «Agenda cultural», con un apartado para cada tipo:
   Cine (la cartelera, pantalla cines) · Teatro · Conciertos (con los coros) · Exposiciones y charlas · Talleres ·
   Danzas · Navarra en fiestas · Otros · Calendario (todo junto menos cine y fiestas, con un desplegable para
   marcar todo, uno o varios tipos).
   CÓMO FUNCIONA: todo sigue en la sección #t-cultura. Los apartados son nombres «de mentira» (agteatro…): showTab los
   convierte en showTab('cultura') y aquí se elige qué se ve (data-agc de la sección: cal, lista o fiestas).
   showTab('cultura') a secas (barra de abajo, avisos, «Navarra hoy»…) abre el Calendario.
   Las sesiones de cine de la agenda (ciclos, cineclubs) salen debajo de la cartelera.
   ===================================================================== */
(function(){
const $=id=>document.getElementById(id);
const S=$('t-cultura');if(!S)return;
/* apartado: [título, tipos de AG_CATS, color] */
const A={agteatro:['Teatro',['teatro'],'#b3261e'],agconciertos:['Conciertos',['concierto','coro'],'#6a1b9a'],agexpo:['Exposiciones y charlas',['expo','charla'],'#0277bd'],
 agtalleres:['Talleres',['taller'],'#ef6c00'],agdanza:['Danzas',['danza'],'#c2185b'],agotros:['Otros',['otros'],'#546e7a'],
 agfiestas:['Navarra en fiestas'],agcalendario:['Calendario']};
const TIPOS=Object.keys(A).filter(k=>A[k][1]);
const CONOCIDOS=new Set(AG_CATS.map(c=>c[0]));
const grupoDe=e=>{const c=CONOCIDOS.has(e.cat)&&e.cat?e.cat:'otros';return TIPOS.find(k=>A[k][1].includes(c))||null;};   // cine → null
let MODO='agcalendario',VE=new Set(TIPOS);
/* el calendario: solo los tipos marcados (nunca cine) */
window.agcVe=e=>{const g=grupoDe(e);return !!g&&VE.has(g);};

const st=document.createElement('style');st.textContent=`
#t-cultura[data-agc="lista"] .agcCal,#t-cultura[data-agc="cal"] #agcLista,#t-cultura:not([data-agc="fiestas"]) #cuFiestas{display:none!important}
#t-cultura[data-agc="fiestas"]>.card,#t-cultura[data-agc="fiestas"]>#agcLista{display:none!important}
.agcFil{margin-top:10px}
.agcB{width:100%;display:flex;align-items:center;gap:10px;min-height:50px;border:0;background:#1f3a2a;color:#fff;border-radius:14px;padding:8px 14px;font:inherit;text-align:left;cursor:pointer}
.agcB span{flex:1;min-width:0}.agcB small{display:block;font-size:10.5px;letter-spacing:.8px;text-transform:uppercase;opacity:.75}.agcB b{display:block;font-size:15px;line-height:1.25}
.agcB i{font-style:normal;width:30px;height:30px;border-radius:15px;background:rgba(255,255,255,.16);display:flex;align-items:center;justify-content:center;transition:transform .2s}
.agcB[aria-expanded="true"] i{transform:rotate(180deg)}
.agcP{margin-top:8px;border:1px solid #d5dfd0;border-radius:14px;background:#fff;overflow:hidden}
.agcP .agcO{display:flex;align-items:center;gap:12px;width:100%;min-height:46px;border:0;border-top:1px solid #eef2ec;background:#fff;padding:8px 14px;font:inherit;font-size:15px;font-weight:700;text-align:left;cursor:pointer;color:#1e2a1c}
.agcP .agcO:first-child{border-top:0;color:#3d7031}
.agcP .agcO u{flex:none;text-decoration:none;width:22px;height:22px;box-sizing:border-box;border-radius:7px;border:2px solid var(--c);display:flex;align-items:center;justify-content:center;color:#fff;font-size:14px;font-weight:900}
.agcP .agcO[aria-checked="true"] u{background:var(--c)}.agcP .agcO span{flex:1}
.agcP .agcLis{display:block;width:calc(100% - 20px);margin:8px 10px 10px}
#agcLista h3{margin:0 0 4px;font-size:17px}`;document.head.appendChild(st);

/* ---------- desplegable del calendario: todo, uno o varios ---------- */
function filtro(){const B=$('agcB'),P=$('agcP');if(!B||!P)return;const todos=VE.size===TIPOS.length,sel=TIPOS.filter(k=>VE.has(k));
  B.innerHTML=`<span><small>Qué quieres ver</small><b>${todos?'Todo':!sel.length?'Nada marcado':sel.map(k=>A[k][0]).join(', ')}</b></span><i aria-hidden="true">▾</i>`;
  const o=(k,t,on,c)=>`<button type="button" class="agcO" role="checkbox" aria-checked="${on}" data-k="${k}" style="--c:${c}"><u>${on?'✓':''}</u><span>${t}</span></button>`;
  P.innerHTML=o('*','Todo',todos,'#3d7031')+TIPOS.map(k=>o(k,A[k][0],VE.has(k),A[k][2])).join('')+'<button type="button" class="btn pri agcLis">Ver en el calendario</button>';}
function abre(v){const P=$('agcP');P.hidden=!v;$('agcB').setAttribute('aria-expanded',v?'true':'false');}
$('agcB').onclick=()=>abre($('agcP').hidden);
$('agcP').onclick=e=>{if(e.target.closest('.agcLis')){abre(false);return;}
  const b=e.target.closest('.agcO');if(!b)return;const k=b.dataset.k;
  if(k==='*')VE=VE.size===TIPOS.length?new Set():new Set(TIPOS);else VE.has(k)?VE.delete(k):VE.add(k);
  filtro();agRender();};
document.addEventListener('click',e=>{if(!$('agcP').hidden&&e.target.isConnected&&!e.target.closest('#agcFil'))abre(false);});   // al marcar, la lista se vuelve a pintar

/* ---------- listas por tipo ---------- */
const bloque=(t,L)=>L.length?`<div class="card"><h3>${t}</h3>${L.map(agFila).join('')}</div>`:'';
async function lista(){const g=A[MODO],m=MODO,el=$('agcLista');if(!g||!g[1]||!el)return;
  const G=await jsLoad(AG_PATH,AG_DEF),EM=await agMezcla();if(MODO!==m)return;
  const hoy=hoyYmd(),E=EM.filter(e=>+e.pq!==2&&grupoDe(e)===m&&agPueOk(e)&&(e.ff||e.f)>=hoy).sort((a,b)=>(a.f+(a.h||'99')).localeCompare(b.f+(b.h||'99')));
  const marcha=E.filter(e=>agLargo(e)&&e.f<=hoy).sort((a,b)=>a.ff.localeCompare(b.ff)),de=E.filter(e=>!agLargo(e)&&agEnDia(e,hoy)),prox=E.filter(e=>e.f>hoy);
  const bM=bloque('En marcha estos días',marcha),bH=bloque('Hoy',de),bP=bloque('Próximamente',prox);
  el.innerHTML=(m==='agexpo'?bH+bM+bP:bH+bP+bM)||`<div class="card"><div class="note">${AGPUE?'No hay nada de esto en «'+esc(AGPUE)+'».':'Ahora mismo no hay nada apuntado.'}</div></div>`;
  agEnlaza(el,EM,G);}
/* cine de la agenda (ciclos, cineclubs), debajo de la cartelera */
async function cine(){const s=$('t-cines');if(!s)return;const EM=await agMezcla(),hoy=hoyYmd(),L=EM.filter(e=>e.cat==='cine'&&+e.pq!==2&&(e.ff||e.f)>=hoy).sort((a,b)=>a.f.localeCompare(b.f));
  let c=$('agcCine');if(!L.length){if(c)c.remove();return;}
  if(!c){c=document.createElement('div');c.id='agcCine';c.className='card';const p=[...s.querySelectorAll(':scope>.note')].pop();if(p)p.before(c);else s.appendChild(c);}
  c.innerHTML='<b>🎞️ Ciclos de cine y cineclubs</b>'+L.map(agFila).join('');agEnlaza(c,EM,await jsLoad(AG_PATH,AG_DEF));}
/* fiestas locales del calendario oficial, hasta 60 días vista */
function fiestas(){agInit();abLoad(()=>{let c=$('agcFie');if(!c){c=document.createElement('div');c.id='agcFie';$('cuFiestas').appendChild(c);}
  const nada=!((window.AGENDA&&AGENDA.fiestas)||[]).length;
  const L=[];for(let i=0;i<60;i++){const d=new Date();d.setHours(12,0,0,0);d.setDate(d.getDate()+i);const s=ymd(d),P=abFiestas(s);if(P.length)L.push([s,P]);}
  c.innerHTML=L.length?`<div class="card"><b>📅 Próximas fiestas locales</b><div class="note">El día de fiesta de cada pueblo, según el calendario oficial de festivos de Navarra.</div>${L.map(([s,P])=>`<div class="st noFB"><div><b>${fLarga(s)}</b><div class="s">${P.map(esc).join(', ')}</div></div></div>`).join('')}</div>`:'';
  // mientras no haya fiestas apuntadas en los pueblos, solo las oficiales (sin el aviso de cómo apuntarlas)
  [$('agList'),$('cuFiestas').firstElementChild].forEach(x=>{if(x)x.style.display=nada&&L.length?'none':'';});});}

/* ---------- qué se ve ---------- */
function titulo(){const pv=$('pvSec');if(!pv||pv.parentElement!==S)return;const b=pv.querySelector('.pvsT b');if(b&&b.textContent!==A[MODO][0])b.textContent=A[MODO][0];}
window.agcPon=function(m){if(!A[m])m='agcalendario';MODO=m;S.dataset.agc=m==='agcalendario'?'cal':m==='agfiestas'?'fiestas':'lista';
  if(m==='agfiestas')fiestas();else if(A[m][1]){$('agcLista').innerHTML='';lista();}else{filtro();abre(false);}
  titulo();};
/* cada vez que se repinta la agenda (buscar por pueblo, mover o editar un evento), también la lista abierta */
const _ar=agRender;agRender=async function(){const r=await _ar.apply(this,arguments);if(A[MODO][1])await lista();return r;};

let VUELVE=false;
const _at=window.basatinaAtras;if(typeof _at==='function')window.basatinaAtras=function(){VUELVE=true;try{return _at.apply(this,arguments);}finally{VUELVE=false;}};
try{Object.keys(A).forEach(k=>{(window.M6_FAM_DE||(window.M6_FAM_DE={}))[k]='cultura';});}catch(e){}   // atras.js: son la misma pantalla
const _st=showTab;showTab=function(t){const m=A[t]?t:t==='agenda'?'agfiestas':t==='cultura'?(VUELVE||(typeof NAVPOP!=='undefined'&&NAVPOP)?MODO:'agcalendario'):null;
  if(!m){const r=_st.apply(this,arguments);if(t==='cines')cine();return r;}
  S.dataset.agc='';MODO=m;const r=_st.call(this,'cultura');agcPon(m);setTimeout(titulo,80);setTimeout(titulo,500);return r;};
agcPon('agcalendario');
})();
