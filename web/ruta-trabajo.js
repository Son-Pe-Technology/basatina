/* =====================================================================
   🚗 MI RUTA AL TRABAJO (8 dic. 2026, lo pidió Pedro) · Mi diario → «Ruta al trabajo»
   1. Cada persona pone de dónde sale (casa) y a dónde va (trabajo), y si va en coche o en bici.
      La ruta la calcula el GPS de BasatiNA (gps.js: servidor de casa o HeiGIT).
   2. Se miran las incidencias del Gobierno de Navarra (cortes, obras, accidentes, nieve…) que
      caen a menos de 250 m de la ruta: «Comprobar ahora» y una lista con lo que hay.
   3. Alarma: los días y la hora de salida que elija (y, si quiere, la vuelta a casa). La app avisa
      unos 10 minutos antes de salir con lo que hay en la ruta (o que está despejada) y, durante
      la hora siguiente, si aparece alguna incidencia nueva.
      La configuración se guarda en el móvil (localStorage «bnRutaTrab») y se copia a Android
      (AndroidNet.setPref «rutaTrabajo»), que es quien avisa con la app cerrada (RutaTrabajo.java).
      Los avisos con la app cerrada necesitan la versión nueva de la app (la que trae
      AndroidNet.rutaProgramar). Con la de ahora, todo lo demás funciona.
   Límite: los datos son de las carreteras del Gobierno de Navarra. Las calles de dentro de
   Pamplona (Ayuntamiento) no salen.
   ===================================================================== */
(function(){
const $=id=>document.getElementById(id);
const sec=$('t-diario');if(!sec)return;
const X=s=>String(s==null?'':s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const KLA=110540,KLO=la=>111320*Math.cos(la*Math.PI/180);
const INC_URL='https://administracionelectronica.navarra.es/IncCarreteras/api/incidents';
const RADIO=250;
const DIAS=[[1,'L'],[2,'M'],[3,'X'],[4,'J'],[5,'V'],[6,'S'],[7,'D']];
const lee=()=>{try{return JSON.parse(localStorage.getItem('bnRutaTrab')||'null');}catch(e){return null;}};
function guarda(c){try{localStorage.setItem('bnRutaTrab',JSON.stringify(c));}catch(e){}
  try{if(window.AndroidNet&&AndroidNet.setPref)AndroidNet.setPref('rutaTrabajo',JSON.stringify(c||{}));}catch(e){}
  try{if(window.AndroidNet&&typeof AndroidNet.rutaProgramar==='function')AndroidNet.rutaProgramar();}catch(e){}}
// si el WebView perdió su memoria, se recupera la copia de Android
(function(){if(lee())return;try{const v=window.AndroidNet&&AndroidNet.getPref&&AndroidNet.getPref('rutaTrabajo');if(v&&v.length>2)localStorage.setItem('bnRutaTrab',v);}catch(e){}})();
const avisaApp=()=>!!(window.AndroidNet&&typeof AndroidNet.rutaProgramar==='function');

let C=lee()||{on:false,modo:'coche',casa:null,trabajo:null,pts:null,km:0,min:0,dias:[1,2,3,4,5],ida:'07:30',vuelta:'',tranquilo:true};
let INC=null,INCT=0,MAPA=null,EN_RUTA=[];

const css=document.createElement('style');css.textContent=`
#diRutV .rtCampo{position:relative;margin-top:8px}
#diRutV .rtCampo label{display:block;font-size:12.5px;font-weight:700;color:#5b6660;margin-bottom:3px}
#diRutV .rtCampo .rtFila{display:flex;gap:6px}
#diRutV .rtCampo input{flex:1;min-width:0;box-sizing:border-box}
#diRutV .rtSug{position:absolute;left:0;right:0;top:100%;z-index:30;background:#fff;border:1.5px solid #d6e2d1;border-radius:12px;box-shadow:0 8px 22px rgba(0,0,0,.15);overflow:hidden}
#diRutV .rtSug:empty{display:none}
#diRutV .rtSug button{display:block;width:100%;text-align:left;border:0;background:#fff;padding:10px 12px;font:inherit;font-weight:700;cursor:pointer}
#diRutV .rtSug button small{display:block;font-weight:500;color:#6b7a70;font-size:12px}
#diRutV .rtSug button+button{border-top:1px solid #eef2ec}
#diRutV .rtDias{display:flex;gap:6px;flex-wrap:wrap;margin-top:4px}
#diRutV .rtDias button{width:40px;height:40px;border-radius:20px;padding:0;font-weight:800}
#diRutV .rtDias button.on,#diRutV .rtModo button.on{background:#3d7031;border-color:#3d7031;color:#fff}
#diRutV .rtHoras{display:flex;gap:10px;flex-wrap:wrap;margin-top:8px}
#diRutV .rtHoras label{flex:1;min-width:130px;font-size:12.5px;font-weight:700;color:#5b6660}
#diRutV .rtHoras input{display:block;width:100%;box-sizing:border-box;margin-top:3px;font-size:17px}
#diRutV .rtRes{margin-top:8px;padding:10px 12px;border-radius:12px;background:#f1f6ef;line-height:1.45}
#diRutV .rtInc{border-left:4px solid #ffb300;padding:6px 10px;margin-top:8px;background:#fff;border-radius:0 10px 10px 0}
#diRutV .rtSw{display:flex;align-items:center;gap:10px;margin-top:8px;font-weight:700}
#diRutV .rtSw input{width:22px;height:22px}
#diRutV canvas{display:block;width:100%;border-radius:14px;margin-top:8px}`;
document.head.appendChild(css);

/* ---------- la pantalla ---------- */
const V=document.createElement('div');V.id='diRutV';V.style.display='none';
const lf=$('diListV');(lf?lf.parentNode:sec).insertBefore(V,lf?lf:null);
function pinta(){
  V.innerHTML=`<div class="card"><b>🚗 Mi ruta al trabajo</b>
    <div class="note">Pon de dónde sales y a dónde vas. BasatiNA mira si en tu camino hay cortes, obras, accidentes o nieve, y te avisa antes de salir.</div>
    <div class="rtCampo"><label for="rtCasa">🏠 Salgo de</label><div class="rtFila"><input class="town" id="rtCasa" placeholder="Pueblo, calle o sitio" autocomplete="off" value="${X(C.casa&&C.casa.n||'')}"><button class="btn" id="rtAqui" title="Donde estoy ahora">📍</button></div><div class="rtSug" id="rtCasaS"></div></div>
    <div class="rtCampo"><label for="rtTrab">🏢 Voy a</label><input class="town" id="rtTrab" placeholder="Pueblo, calle o empresa" autocomplete="off" value="${X(C.trabajo&&C.trabajo.n||'')}" style="width:100%"><div class="rtSug" id="rtTrabS"></div></div>
    <div class="seg rtModo" style="margin-top:8px"><button class="btn${C.modo==='coche'?' on':''}" data-m="coche">🚗 Coche</button><button class="btn${C.modo==='bici'?' on':''}" data-m="bici">🚲 Bici</button></div>
    <div class="row"><button class="btn pri" id="rtCalc" style="flex:1">🧭 Calcular mi ruta</button></div>
    <div id="rtRuta"></div></div>
   <div class="card" id="rtAlarma" style="${C.pts?'':'display:none'}"><b>⏰ Alarma de incidencias</b>
    <div class="note">Te aviso unos 10 minutos antes de salir de lo que hay en tu ruta, y durante la hora siguiente si aparece algo nuevo.</div>
    <label class="rtSw"><input type="checkbox" id="rtOn"${C.on?' checked':''}> Avisarme</label>
    <div style="margin-top:8px;font-size:12.5px;font-weight:700;color:#5b6660">Qué días</div>
    <div class="rtDias">${DIAS.map(([d,l])=>`<button class="btn${C.dias.includes(d)?' on':''}" data-d="${d}">${l}</button>`).join('')}</div>
    <div class="rtHoras"><label>Salgo al trabajo a las<input type="time" class="town" id="rtIda" value="${X(C.ida||'07:30')}"></label>
      <label>Vuelvo a casa a las<input type="time" class="town" id="rtVuelta" value="${X(C.vuelta||'')}"></label></div>
    <div class="note">Deja la vuelta vacía si no quieres aviso a la vuelta.</div>
    <label class="rtSw"><input type="checkbox" id="rtTranq"${C.tranquilo!==false?' checked':''}> Avisarme también cuando esté despejada</label>
    <div class="row"><button class="btn pri" id="rtGuarda" style="flex:1">💾 Guardar la alarma</button></div>
    <div class="note" id="rtMsg"></div></div>
   <div class="card" id="rtHoy" style="${C.pts?'':'display:none'}"><b>🚧 Ahora en tu ruta</b><div id="rtHoyL" class="note">Toca «Comprobar ahora».</div>
    <div class="row"><button class="btn" id="rtComp" style="flex:1">🔄 Comprobar ahora</button></div>
    <canvas id="rtMap" height="260"></canvas></div>
   <div class="note">Las incidencias son las de las carreteras del Gobierno de Navarra. Las calles de dentro de Pamplona no salen. Tu ruta se guarda solo en este móvil.</div>
   ${C.pts?'<div class="row"><button class="btn" id="rtBorra">🗑️ Borrar mi ruta</button></div>':''}`;
  buscador('rtCasa','rtCasaS',p=>{C.casa=p;});buscador('rtTrab','rtTrabS',p=>{C.trabajo=p;});
  $('rtAqui').onclick=aqui;
  V.querySelectorAll('.rtModo button').forEach(b=>b.onclick=()=>{C.modo=b.dataset.m;V.querySelectorAll('.rtModo button').forEach(x=>x.classList.toggle('on',x===b));});
  $('rtCalc').onclick=calcula;
  V.querySelectorAll('.rtDias button').forEach(b=>b.onclick=()=>{b.classList.toggle('on');});
  $('rtGuarda').onclick=guardaAlarma;$('rtComp').onclick=()=>comprueba(true);
  const bo=$('rtBorra');if(bo)bo.onclick=()=>{if(!confirmaBorrar())return;C={on:false,modo:'coche',casa:null,trabajo:null,pts:null,km:0,min:0,dias:[1,2,3,4,5],ida:'07:30',vuelta:'',tranquilo:true};guarda(null);MAPA=null;pinta();};
  if(C.pts){resumenRuta();estadoAlarma();}}
// sin ventanas del navegador (en la app se quedan colgadas): el botón pide un segundo toque
let BORRAR=0;function confirmaBorrar(){const b=$('rtBorra');if(Date.now()-BORRAR<4000)return true;BORRAR=Date.now();b.textContent='¿Seguro? Toca otra vez para borrar';setTimeout(()=>{if(b.isConnected)b.textContent='🗑️ Borrar mi ruta';},4000);return false;}

function buscador(id,sid,cb){const q=$(id),s=$(sid);let t=0,n=0;
  q.addEventListener('input',()=>{clearTimeout(t);const v=q.value.trim();if(v.length<2){s.innerHTML='';return;}
    t=setTimeout(async()=>{const k=++n;s.innerHTML='<button type="button" disabled>Buscando…</button>';
      let L=[];try{L=typeof gpsBuscar==='function'?await gpsBuscar(v):[];}catch(e){}if(k!==n)return;
      s.innerHTML=L.length?L.map((p,i)=>`<button type="button" data-i="${i}">📍 ${X(p.n)}${p.sub?`<small>${X(p.sub)}</small>`:''}</button>`).join(''):'<button type="button" disabled>No encuentro ese sitio</button>';
      s.querySelectorAll('[data-i]').forEach(b=>b.onclick=()=>{const p=L[+b.dataset.i];q.value=p.n;s.innerHTML='';cb({n:p.n,pt:p.pt});});},350);});
  q.addEventListener('blur',()=>setTimeout(()=>{s.innerHTML='';},250));}
function aqui(){const b=$('rtAqui');if(!navigator.geolocation){$('rtRuta').innerHTML='<div class="note">Este móvil no deja saber dónde estás.</div>';return;}
  b.textContent='…';navigator.geolocation.getCurrentPosition(p=>{b.textContent='📍';C.casa={n:'Donde estaba al guardarla',pt:[+p.coords.latitude.toFixed(5),+p.coords.longitude.toFixed(5)]};$('rtCasa').value=C.casa.n;},
    ()=>{b.textContent='📍';$('rtRuta').innerHTML='<div class="note">No he podido saber dónde estás. Escribe el pueblo o la calle.</div>';},{enableHighAccuracy:true,timeout:15000,maximumAge:60000});}

/* ---------- la ruta ---------- */
const dm=(a,b)=>Math.hypot((a[0]-b[0])*KLA,(a[1]-b[1])*KLO(a[0]));
function simplifica(P){const R=[P[0]];let ac=0;for(let i=1;i<P.length;i++){ac+=dm(P[i-1],P[i]);if(ac>=120||i===P.length-1){R.push([+P[i][0].toFixed(5),+P[i][1].toFixed(5)]);ac=0;}}return R;}
async function calcula(){const el=$('rtRuta');
  if(!C.casa||!C.trabajo){el.innerHTML='<div class="note">Elige de la lista de dónde sales y a dónde vas.</div>';return;}
  if(typeof gpsRutaDe!=='function'){el.innerHTML='<div class="note">El GPS de la app no está listo. Vuelve a probar en un momento.</div>';return;}
  el.innerHTML='<div class="note">Calculando la ruta…</div>';
  try{const r=await gpsRutaDe(C.casa.pt,C.trabajo.pt,C.modo);
    C.pts=simplifica(r.P);C.km=Math.round(r.km/100)/10;C.min=Math.round((r.seg||0)/60);
    C.vias=[...new Set((r.S||[]).map(s=>s.nom).filter(n=>n&&/^(NA|N|A|AP|PA)-?\d/i.test(n)))].slice(0,6);
    guarda(C);MAPA=null;pinta();comprueba(false);}
  catch(e){el.innerHTML=`<div class="note">No he podido calcular la ruta (${X(e&&e.message||'error')}). Prueba otra vez en un rato.</div>`;}}
function resumenRuta(){const el=$('rtRuta');if(!el||!C.pts)return;
  el.innerHTML=`<div class="rtRes"><b>${C.modo==='bici'?'🚲':'🚗'} ${X(C.casa&&C.casa.n)} → ${X(C.trabajo&&C.trabajo.n)}</b><br>${String(C.km).replace('.',',')} km · unos ${C.min} min${C.vias&&C.vias.length?' · por '+X(C.vias.join(', ')):''}</div>`;}
function estadoAlarma(){const m=$('rtMsg');if(!m)return;
  if(!C.on){m.textContent='La alarma está apagada.';return;}
  const d=DIAS.filter(([k])=>C.dias.includes(k)).map(x=>x[1]).join(' ');
  m.innerHTML=`✅ Te aviso los días ${X(d)} hacia las ${X(menos10(C.ida))}${C.vuelta?' y las '+X(menos10(C.vuelta)):''}.`+
    (avisaApp()?'':'<br>⚠️ Para que el aviso llegue con la app cerrada hace falta la próxima versión de BasatiNA en Google Play. Mientras, mira «Comprobar ahora».');}
const menos10=h=>{const [a,b]=String(h).split(':').map(Number);const m=(a*60+b-10+1440)%1440;return Math.floor(m/60)+':'+String(m%60).padStart(2,'0');};
function guardaAlarma(){C.on=$('rtOn').checked;C.dias=[...V.querySelectorAll('.rtDias button.on')].map(b=>+b.dataset.d);
  C.ida=$('rtIda').value||'07:30';C.vuelta=$('rtVuelta').value||'';C.tranquilo=$('rtTranq').checked;
  if(C.on&&!C.dias.length){$('rtMsg').textContent='Elige al menos un día.';return;}
  guarda(C);estadoAlarma();
  try{if(C.on&&window.AndroidNet&&AndroidNet.notifOk&&!AndroidNet.notifOk())$('rtMsg').insertAdjacentHTML('beforeend','<br>🔕 El móvil no deja a BasatiNA mandar avisos. Actívalos en los ajustes del móvil.');}catch(e){}}

/* ---------- las incidencias de la ruta ---------- */
function utm2ll(E,N){const a=6378137,f=1/298.257222101,k0=.9996,e2=f*(2-f),ep=e2/(1-e2),x=E-5e5,M=N/k0,mu=M/(a*(1-e2/4-3*e2*e2/64-5*e2**3/256)),e1=(1-Math.sqrt(1-e2))/(1+Math.sqrt(1-e2));
  const p=mu+(3*e1/2-27*e1**3/32)*Math.sin(2*mu)+(21*e1*e1/16-55*e1**4/32)*Math.sin(4*mu)+(151*e1**3/96)*Math.sin(6*mu),C2=ep*Math.cos(p)**2,T=Math.tan(p)**2,Nn=a/Math.sqrt(1-e2*Math.sin(p)**2),Rr=a*(1-e2)/(1-e2*Math.sin(p)**2)**1.5,D=x/(Nn*k0);
  const lat=p-(Nn*Math.tan(p)/Rr)*(D*D/2-(5+3*T+10*C2-4*C2*C2-9*ep)*D**4/24+(61+90*T+298*C2+45*T*T-252*ep-3*C2*C2)*D**6/720),lon=(D-(1+2*T+C2)*D**3/6+(5-2*C2+28*T-3*C2*C2+8*ep+24*T*T)*D**5/120)/Math.cos(p);
  return [lat*180/Math.PI,-3+lon*180/Math.PI];}
// distancia (m) de un punto a la ruta
function aRuta(pt,P){let best=1e9;const ky=KLA,kx=KLO(pt[0]);
  for(let i=1;i<P.length;i++){const ax=(P[i-1][1]-pt[1])*kx,ay=(P[i-1][0]-pt[0])*ky,bx=(P[i][1]-pt[1])*kx,by=(P[i][0]-pt[0])*ky,dx=bx-ax,dy=by-ay,l=dx*dx+dy*dy;
    let t=l?-(ax*dx+ay*dy)/l:0;t=Math.max(0,Math.min(1,t));const d=Math.hypot(ax+t*dx,ay+t*dy);if(d<best)best=d;}return best;}
async function incidencias(){if(INC&&Date.now()-INCT<3*60e3)return INC;let j=null;
  try{if(window.AndroidNet&&typeof netGet==='function'){const r=await netGet(INC_URL+'?t='+Date.now());if(r.code===200)j=JSON.parse(r.body);}else{const r=await fetch(INC_URL);if(r.ok)j=await r.json();}}catch(e){}
  if(!j||!j.incidencia)throw new Error('sin datos');
  INC=j.incidencia.filter(x=>x.publicable!==false&&(x.geo_x||x.utm_x)).map(x=>({id:x.id_incidencia,pt:utm2ll(+(x.geo_x||x.utm_x),+(x.geo_y||x.utm_y)),cat:x.categoria||'',tit:(x.titulo||x.tipo||'').trim(),
    des:(x.descripcion||'').trim(),af:x.afeccion||'',car:x.cod_carretera_actual||'',col:x.color||'amarillo',cerr:!!x.CERRADA}));INCT=Date.now();return INC;}
const COL={rojo:'#e53935',amarillo:'#ffb300',verde:'#43a047',negro:'#212121',naranja:'#fb8c00',azul:'#1e88e5'};
async function comprueba(boton){const el=$('rtHoyL');if(!el||!C.pts)return;el.textContent='Mirando las incidencias…';
  try{const L=await incidencias();EN_RUTA=L.filter(i=>aRuta(i.pt,C.pts)<=RADIO);
    el.innerHTML=EN_RUTA.length?`<b style="color:#c62828">⚠️ ${EN_RUTA.length===1?'Hay 1 incidencia':'Hay '+EN_RUTA.length+' incidencias'} en tu ruta</b>`+
      EN_RUTA.map(i=>`<div class="rtInc" style="border-color:${COL[i.col]||'#ffb300'}"><b>${X(i.car)} · ${X(i.tit)}</b>${i.af?`<div class="note">${X(i.af)}</div>`:''}${i.des?`<div class="note">${X(i.des)}</div>`:''}</div>`).join('')
      :`<b style="color:#2e7d32">✅ Ruta despejada</b><div class="note">Ninguna incidencia a menos de ${RADIO} m de tu camino (mirado a las ${new Date().toTimeString().slice(0,5)}).</div>`;}
  catch(e){el.textContent='No he podido leer las incidencias ahora. Prueba en un rato.';}
  mapa();}
function mapa(){const cv=$('rtMap');if(!cv||!C.pts||typeof NavMap!=='function'||!cv.offsetWidth)return;
  if(!MAPA){MAPA=NavMap('rtMap',(x,P)=>{x.lineJoin='round';x.lineCap='round';
      x.beginPath();C.pts.forEach((p,i)=>{const [a,b]=P(p[0],p[1]);i?x.lineTo(a,b):x.moveTo(a,b);});x.strokeStyle='#fff';x.lineWidth=8;x.stroke();x.strokeStyle='#1e88e5';x.lineWidth=4.5;x.stroke();
      [[C.pts[0],'🏠'],[C.pts[C.pts.length-1],'🏢']].forEach(([p,e])=>{const [a,b]=P(p[0],p[1]);x.font='20px sans-serif';x.textAlign='center';x.textBaseline='middle';x.fillText(e,a,b-10);});
      EN_RUTA.forEach(i=>{const [a,b]=P(i.pt[0],i.pt[1]);x.beginPath();x.arc(a,b,9,0,7);x.fillStyle=COL[i.col]||'#ffb300';x.fill();x.strokeStyle='#fff';x.lineWidth=2;x.stroke();});},()=>{});
    let s=90,n=-90,w=180,e=-180;C.pts.forEach(([a,b])=>{s=Math.min(s,a);n=Math.max(n,a);w=Math.min(w,b);e=Math.max(e,b);});
    const m=Math.max(.01,(n-s)*.15),m2=Math.max(.015,(e-w)*.15);setTimeout(()=>{MAPA.fit(s-m,n+m,w-m2,e+m2);if(MAPA.base)MAPA.base();},40);}
  else MAPA.draw();}

/* ---------- el botón en Mi diario ---------- */
function boton(){const seg=$('diSeg');if(!seg||seg.querySelector('[data-v="ruta"]'))return;
  seg.insertAdjacentHTML('beforeend','<button class="btn" data-v="ruta">🚗 Ruta al trabajo</button>');
  seg.querySelector('[data-v="ruta"]').onclick=()=>{try{DIV='ruta';}catch(e){}diSegApply();};}
if(typeof window.diSegApply==='function'){const _a=window.diSegApply;window.diSegApply=function(){const r=_a.apply(this,arguments);let v='';try{v=DIV;}catch(e){}
  V.style.display=v==='ruta'?'':'none';if(v==='ruta'){if(!V.firstChild)pinta();setTimeout(()=>{mapa();if(C.pts&&!EN_RUTA.length&&Date.now()-INCT>3*60e3)comprueba(false);},120);}return r;};}
boton();setTimeout(boton,500);
// desde un aviso o desde otra pantalla: bnRutaTrabajo() abre Mi diario en «Ruta al trabajo»
window.bnRutaTrabajo=()=>{try{DIV='ruta';}catch(e){}showTab('diario');};
// al tocar el aviso de Android se pide la pantalla «rutatrabajo» (no existe como tal): se abre Mi diario en «Ruta al trabajo»
if(typeof window.showTab==='function'){const _st=window.showTab;window.showTab=function(t){if(t==='rutatrabajo')return window.bnRutaTrabajo();return _st.apply(this,arguments);};}
})();
