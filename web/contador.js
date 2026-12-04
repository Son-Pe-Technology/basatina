/* =====================================================================
   📊 CONTADOR DE VISITAS (3 dic. 2026, lo pidió Pedro) — se carga el último
   Para saber qué partes de BasatiNA usa la gente, sin saber QUIÉN las usa.

   Cómo cuenta (en cada móvil):
   - Cada vez que se abre una sección (showTab) suma +1 en Firestore contador/AAAA-MM-DD~seccion:
       v = visitas (veces que se ha abierto ese día)
       d = móviles distintos ese día (solo la primera vez del día en ese móvil)
   - No se envía ningún identificador: el móvil solo recuerda (ctDia) en qué secciones ya contó hoy.
   - Si se vuelve a la misma sección antes de 2 minutos (botón atrás, etc.) no se cuenta otra vez.
   - Pedro y Sonia (súper administradores) no cuentan, para que sus pruebas no lo inflen.
   - Respeta «Preferencias de privacidad» → contador anónimo de uso (bnaNoUso), igual que cuenta.js.
   - Otras partes de la app pueden contar cosas sueltas con window.bnCuenta('clave'),
     p. ej. reyno.js cuenta cada tomo (reyno-t0) y si se ha leído hasta el final (reyno-fin-t0).
   La seguridad está en firestore.rules (bloque «contador»): solo +1, solo hoy y solo los campos v y d.
   Lo leen solo los administradores en Administrador → 📊 Contador de visitas.
   ===================================================================== */
(function(){
if(!window.CMX)return;
const C=window.CMX,$=id=>document.getElementById(id);
const X=s=>String(s==null?'':s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const p2=n=>String(n).padStart(2,'0');
const diaDe=d=>`${d.getFullYear()}-${p2(d.getMonth()+1)}-${p2(d.getDate())}`;
const haceDias=k=>diaDe(new Date(Date.now()-k*864e5));
const limpia=k=>String(k||'').toLowerCase().replace(/[^a-z0-9_-]/g,'').slice(0,40);
// pantallas que no se cuentan (las de administración)
const NO_CUENTA=new Set(['superadm','contador','descargas','editor','ciencia','saih']);

/* ---------- contar ---------- */
let ULT={};   // clave → cuándo se contó por última vez en esta sesión
function cuenta(clave){
  if(typeof window.bnaUsoOk==='function'?!window.bnaUsoOk():true)return;   // 4 dic. 2026: en la web, solo si la persona ha dicho que sí
  try{if(typeof window.bnSuper==='function'&&window.bnSuper())return;}catch(e){}
  const k=limpia(clave);if(!k||NO_CUENTA.has(k))return;
  const ahora=Date.now();if(ULT[k]&&ahora-ULT[k]<120000)return;ULT[k]=ahora;
  const dia=diaDe(new Date());let st=lsGet('ctDia',{});if(!st||st.dia!==dia||!Array.isArray(st.k))st={dia,k:[]};
  const nuevo=!st.k.includes(k);
  const f=[{fieldPath:'v',increment:{integerValue:'1'}}];if(nuevo)f.push({fieldPath:'d',increment:{integerValue:'1'}});
  C.fsCommit([{transform:{document:C.nom('contador',dia+'~'+k),fieldTransforms:f}}])
    .then(()=>{if(nuevo){const s2=lsGet('ctDia',{});const L=(s2&&s2.dia===dia&&Array.isArray(s2.k))?s2.k:[];if(!L.includes(k))L.push(k);try{localStorage.setItem('ctDia',JSON.stringify({dia,k:L}));}catch(e){}}})
    .catch(e=>{delete ULT[k];console.log('contador',e);});}
window.bnCuenta=cuenta;

// todas las secciones: se envuelve showTab (este archivo va el último, así pilla todos los cambios de antes)
const _st=showTab;showTab=function(t){const r=_st.apply(this,arguments);try{cuenta(t);}catch(e){}return r;};
// al abrir la app se ve el Inicio sin pasar siempre por showTab
setTimeout(()=>cuenta('mtiempo'),4000);

/* ---------- nombres para la pantalla ---------- */
const sinEmo=s=>String(s||'').replace(/^[^\p{L}\p{N}«(]+/u,'').trim();
function nombre(k){
  let m=k.match(/^reyno-(fin-|oir-)?t([a-z0-9]+)$/);
  if(m){const n=m[2].toUpperCase();return m[1]==='fin-'?`Tomo ${n} · leído hasta el final`:m[1]==='oir-'?`Tomo ${n} · escuchado`:`Tomo ${n}`;}
  if(k==='mtiempo')return 'Inicio';
  try{if(TITLES[k])return sinEmo(TITLES[k]);}catch(e){}
  const b=document.querySelector(`#drawer [data-t="${k}"]`);if(b&&b.textContent.trim())return sinEmo(b.textContent);
  return k;}

/* ---------- 📊 pantalla para los administradores ---------- */
const st=document.createElement('style');st.textContent=`
.ctPer{display:flex;flex-wrap:wrap;gap:6px;margin-top:8px}
.ctPer button{flex:1;min-width:70px;padding:9px 6px;border-radius:12px;border:1px solid rgba(0,0,0,.12);background:#f7faf5;font:inherit;font-size:14px;font-weight:700;cursor:pointer;color:inherit}
.ctPer button.on{background:#3d7031;color:#fff;border-color:#3d7031}
.ctFila{padding:8px 0;border-top:1px solid rgba(0,0,0,.07)}
.ctFila:first-of-type{border-top:0}
.ctFila .ctN{display:flex;justify-content:space-between;gap:8px;align-items:baseline}
.ctFila .ctN b{font-weight:700}.ctFila .ctN span{white-space:nowrap;font-weight:800}
.ctBar{height:7px;border-radius:4px;background:#e6ebe3;margin-top:5px;overflow:hidden}
.ctBar i{display:block;height:100%;background:#3d7031;border-radius:4px}
.ctFila small{color:#5b6660}`;
document.head.appendChild(st);

svSec('contador',`<div id="ctBody"></div>`);
Object.assign(TITLES,{contador:'📈 Contador de visitas'});
try{PVS_ESC.contador='pueblo';}catch(e){}

let PER=1,TODO=false;   // PER: 1 = hoy, 'ayer', 7, 30
async function leer(desde,hasta){const t=await C.cmTok();
  const ref=id=>({referenceValue:C.nom('contador',id)});
  const j=await C.fs(':runQuery',{method:'POST',body:JSON.stringify({structuredQuery:{from:[{collectionId:'contador'}],
    where:{compositeFilter:{op:'AND',filters:[
      {fieldFilter:{field:{fieldPath:'__name__'},op:'GREATER_THAN_OR_EQUAL',value:ref(desde+'~')}},
      {fieldFilter:{field:{fieldPath:'__name__'},op:'LESS_THAN',value:ref(hasta+'~~')}}]}},limit:8000}})},t.it);
  return (j||[]).filter(x=>x.document).map(x=>C.decD(x.document));}

async function pantalla(){const el=$('ctBody');if(!el)return;
  if(!(typeof window.bnSuper==='function'&&window.bnSuper())){
    el.innerHTML=`<div class="card"><b>📈 Contador de visitas</b><div class="note" style="margin-top:6px">Solo lo pueden ver Pedro y Sonia: entra en «Mi cuenta» con vuestro correo de administración.</div></div>`;return;}
  const desde=PER==='ayer'?haceDias(1):haceDias(PER-1),hasta=PER==='ayer'?haceDias(1):haceDias(0);
  const cab=`<div class="card"><b>📈 Contador de visitas</b>
    <div class="note" style="margin-top:4px;line-height:1.5">Qué secciones abre la gente. Es anónimo: se sabe cuántas veces y desde cuántos móviles, nunca quién. Vuestras visitas (Pedro y Sonia) no cuentan.</div>
    <div class="ctPer">${[[1,'Hoy'],['ayer','Ayer'],[7,'7 días'],[30,'30 días']].map(([v,t])=>`<button data-per="${v}" class="${String(PER)===String(v)?'on':''}">${t}</button>`).join('')}</div></div>`;
  el.innerHTML=cab+`<div class="card"><div class="note">Cargando…</div></div>`;
  const engancha=()=>el.querySelectorAll('[data-per]').forEach(b=>b.onclick=()=>{const v=b.dataset.per;PER=v==='ayer'?'ayer':+v;TODO=false;pantalla();});
  engancha();
  let L=[];try{L=await leer(desde,hasta);}catch(e){
    el.innerHTML=cab+`<div class="card"><div class="note">❌ No se ha podido leer (${X(e.message)}). ¿Están publicadas las reglas nuevas de Firestore?</div></div>`;engancha();return;}
  // sumar por sección
  const S={};L.forEach(x=>{const k=x.id.split('~')[1]||'';if(!k)return;const o=S[k]||(S[k]={k,v:0,d:0});o.v+=x.v||0;o.d+=x.d||0;});
  const todas=Object.values(S),ry=todas.filter(o=>/^reyno-/.test(o.k)),secs=todas.filter(o=>!/^reyno-/.test(o.k)).sort((a,b)=>b.v-a.v||b.d-a.d);
  const tot=secs.reduce((s,o)=>s+o.v,0),max=Math.max(1,...secs.map(o=>o.v)),varios=PER!==1&&PER!=='ayer';
  const fila=o=>`<div class="ctFila"><div class="ctN"><b>${X(nombre(o.k))}</b><span>${o.v}</span></div>
    <div class="ctBar"><i style="width:${Math.max(2,Math.round(o.v/max*100))}%"></i></div>
    <small>${o.v} ${o.v===1?'visita':'visitas'} · ${o.d} ${o.d===1?'móvil':'móviles'}</small></div>`;
  const ver=TODO?secs:secs.slice(0,25);
  // Historia de un Reyno, tomo a tomo
  const tomos={};ry.forEach(o=>{const m=o.k.match(/^reyno-(fin-|oir-)?t([a-z0-9]+)$/);if(!m)return;const n=m[2],t=tomos[n]||(tomos[n]={n,a:0,ad:0,f:0,o:0});
    if(m[1]==='fin-')t.f+=o.d;else if(m[1]==='oir-')t.o+=o.d;else{t.a+=o.v;t.ad+=o.d;}});
  const rySec=S.reyno||{v:0,d:0},TL=Object.values(tomos).sort((a,b)=>a.n.localeCompare(b.n,'es',{numeric:true}));
  el.innerHTML=cab+`
   <div class="card"><div class="kpi" style="flex-wrap:wrap"><div><span class="note">Visitas a secciones</span><b>${tot}</b></div><div><span class="note">Secciones abiertas</span><b>${secs.length}</b></div></div>
     ${varios?'<div class="note" style="margin-top:6px">En varios días, «móviles» suma los de cada día: un móvil que entra 3 días cuenta 3.</div>':''}</div>
   <div class="card"><b>📜 Historia de un Reyno</b>
     <div class="note" style="margin-top:4px">Portada de la sección: <b>${rySec.v}</b> visitas · <b>${rySec.d}</b> móviles</div>
     ${TL.length?TL.map(t=>`<div class="ctFila"><div class="ctN"><b>Tomo ${X(t.n.toUpperCase())}</b><span>${t.a}</span></div>
       <small>${t.a} ${t.a===1?'vez abierto':'veces abierto'} · ${t.ad} ${t.ad===1?'móvil':'móviles'} · leído hasta el final en ${t.f} · escuchado en ${t.o}</small></div>`).join('')
       :'<div class="note" style="margin-top:6px">Todavía nadie ha abierto un tomo en estos días.</div>'}</div>
   <div class="card"><b>📱 Secciones más vistas</b>
     ${ver.length?ver.map(fila).join(''):'<div class="note" style="margin-top:6px">Todavía no hay visitas en estos días. El contador empezó el 3 de diciembre de 2026.</div>'}
     ${!TODO&&secs.length>25?`<div class="row" style="margin-top:8px"><button class="btn" id="ctTodo">Ver las ${secs.length} secciones</button></div>`:''}</div>`;
  engancha();
  if($('ctTodo'))$('ctTodo').onclick=()=>{TODO=true;pantalla();};}

svHook('contador',()=>{pantalla();
  setTimeout(()=>{document.querySelectorAll('#t-contador .pvsT small, #pvSec .pvsT small').forEach(e=>{if($('t-contador').classList.contains('on'))e.textContent='Solo para Pedro y Sonia';});},150);});

/* ---------- botón en el grupo Administrador del menú ---------- */
try{ICK.contador='chart-line';ICC.contador='#00838f';}catch(e){}
try{if(document.body.classList.contains('pro'))applyIcons(true);}catch(e){}
})();
