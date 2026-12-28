/* =====================================================================
   🥾 COMPARTE TU RUTA (28 dic. 2026, lo pidió Pedro)
   - En Escapadas, quien tenga cuenta confirmada manda una ruta: de «Mis salidas» (grabada con BasatiNA), dibujada en
     el mapa (mis-rutas.js, botón «Compartir esta ruta») o de un archivo GPX. Campo «org»: grabada | dibujada | archivo.
   - Privacidad: TODO se hace en el móvil antes de enviar. Se quitan fechas, horas, pulsaciones, notas y puntos
     sueltos, y se recortan los 200 m de alrededor de la salida y de la llegada (mucha gente graba desde casa).
   - Va a Firestore «rutas_gente» (estado pendiente). Pedro y Sonia la ven en el ⭐ Panel de administración y la
     publican (rutas/gente.json, hace falta la llave de GitHub) o la descartan. Al decidir, el recorrido se borra de Firestore:
     queda solo el nombre y el estado, para que quien la mandó pueda verla y quitarla desde «Mis rutas».
   - Estados: pendiente → publicada | descartada. publicada → quitar (lo pide su autor) → se borra.
   - En la app van aparte de las oficiales: botón «De la gente» (y al buscar), con su etiqueta y el apodo.
   ABIERTA: con false solo lo ven Pedro y Sonia (no hace falta tocar Firebase: los administradores ya pueden todo).
   Para abrirla: 1) publicar el bloque «rutas_gente» de firestore.rules en Firebase; 2) lanzar «Probar reglas»;
   3) publicar la política de privacidad con su apartado; 4) poner ABIERTA=true.
   ===================================================================== */
(function(){
const ABIERTA=false;
const $=id=>document.getElementById(id);
const COL='rutas_gente',PATH='rutas/gente.json',DEF={rutas:[]},GR='De la gente',RECORTE=0.2,MAX_KM=60;
const DIFS=['Fácil','Moderada','Difícil','Muy difícil'];
const PRIV='https://basatina.es/privacidad.html#rutas-gente';
const adm=()=>!!(window.bnSuper&&bnSuper()),ve=()=>ABIERTA||adm();
const C=()=>{if(!window.CMX)throw new Error('Sin conexión con la base de datos');return window.CMX;};
const E=s=>esc(s);
if(typeof RU==='undefined'||!$('ruN'))return;

/* ---------- línea comprimida (formato «polyline» de 5 decimales: ocupa seis veces menos) ---------- */
function cod(L){let o='',a=0,b=0;const n=v=>{v=v<0?~(v<<1):v<<1;let s='';while(v>=32){s+=String.fromCharCode((32|(v&31))+63);v>>=5;}return s+String.fromCharCode(v+63);};
  for(const p of L){const x=Math.round(p[0]*1e5),y=Math.round(p[1]*1e5);o+=n(x-a)+n(y-b);a=x;b=y;}return o;}
function dec(s){const L=[];let i=0,a=0,b=0;const n=()=>{let r=0,h=0,c;do{c=s.charCodeAt(i++)-63;r|=(c&31)<<h;h+=5;}while(c>=32&&i<s.length);return r&1?~(r>>1):r>>1;};
  while(i<s.length){a+=n();b+=n();L.push([a/1e5,b/1e5]);}return L;}

/* ---------- leer y preparar el archivo ---------- */
function leeGpx(t){for(const tag of ['trkpt','rtept']){const re=new RegExp('<(?:\\w+:)?'+tag+'\\b([^>]*?)(?:/>|>([\\s\\S]*?)</(?:\\w+:)?'+tag+'>)','g');let m;const P=[];let horas=0;
    while((m=re.exec(t))){const la=/lat\s*=\s*["']([-\d.]+)/.exec(m[1]),lo=/lon\s*=\s*["']([-\d.]+)/.exec(m[1]);if(!la||!lo)continue;const e=/<(?:\w+:)?ele>\s*([-\d.]+)/.exec(m[2]||'');
      if(/<(?:\w+:)?time>/.test(m[2]||''))horas++;P.push([+la[1],+lo[1],e?+e[1]:null]);}
    if(P.length>=2)return {P,horas:horas>P.length*.5};}
  return null;}
const largo=L=>{let d=0;for(let i=1;i<L.length;i++)d+=ruKm(L[i-1],L[i]);return d;};
// quita lo grabado hasta salir por primera vez del círculo de la salida, y desde que se entra por última vez en el de la llegada
function recorta(P){const a=P[0],b=P[P.length-1];let i=0,j=P.length-1;while(i<P.length&&ruKm(a,P[i])<RECORTE)i++;while(j>=0&&ruKm(b,P[j])<RECORTE)j--;return j-i>=2?[i,j]:null;}
// menos puntos sin que se note (Douglas-Peucker, unos 4 metros)
function simplifica(L,tol){const kx=Math.cos(L[0][0]*Math.PI/180)*111320,ky=110570,Q=L.map(p=>[p[1]*kx,p[0]*ky]),ok=new Uint8Array(L.length);ok[0]=ok[L.length-1]=1;const pila=[[0,L.length-1]];
  while(pila.length){const [a,b]=pila.pop();let mx=0,k=-1;const A=Q[a],B=Q[b],dx=B[0]-A[0],dy=B[1]-A[1],l2=dx*dx+dy*dy;
    for(let i=a+1;i<b;i++){const q=Q[i],t=l2?Math.max(0,Math.min(1,((q[0]-A[0])*dx+(q[1]-A[1])*dy)/l2)):0,d=Math.hypot(q[0]-A[0]-t*dx,q[1]-A[1]-t*dy);if(d>mx){mx=d;k=i;}}
    if(mx>tol){ok[k]=1;pila.push([a,k],[k,b]);}}
  return L.filter((_,i)=>ok[i]);}
// una ruta de «Mis salidas» o recién dibujada: sus alturas van repartidas por igual a lo largo de la línea
function deSalida(s){const L=s.lin,A=s.alt&&s.alt.length>2?s.alt:null,c=[0];for(let i=1;i<L.length;i++)c.push(c[i-1]+ruKm(L[i-1],L[i]));const T=c[c.length-1]||1;
  return {P:L.map((p,i)=>{if(!A)return [p[0],p[1],null];const f=c[i]/T*(A.length-1),a=Math.floor(f),b=Math.min(A.length-1,a+1);return [p[0],p[1],A[a]+(A[b]-A[a])*(f-a)];}),horas:s.tipo==='grabada',org:s.tipo==='dibujada'?'dibujada':'grabada'};}
async function prepara(t){
  const g=typeof t==='string'?leeGpx(t):t;if(!g)throw new Error('Ese archivo no trae ningún recorrido. Tiene que ser un GPX.');
  const P0=g.P,r=recorta(P0);if(!r)throw new Error('La ruta es demasiado corta: al quitar los 200 metros del principio y del final no queda nada.');
  const P=P0.slice(r[0],r[1]+1),km=largo(P);
  if(km<1)throw new Error('La ruta tiene que tener al menos 1 km después de recortarla.');
  if(km>MAX_KM)throw new Error(`La ruta tiene ${ruF(km,0)} km. De momento llegamos hasta ${MAX_KM}.`);
  if(P.some(p=>!(p[0]>41.85&&p[0]<43.35&&p[1]>-2.55&&p[1]<-0.70)))throw new Error('La ruta se sale de Navarra.');
  for(let i=1;i<P.length;i++)if(ruKm(P[i-1],P[i])>2)throw new Error('El recorrido tiene un salto de más de 2 km: puede que se cortara la grabación.');
  // 100 alturas repartidas por igual
  const d=[0];for(let i=1;i<P.length;i++)d.push(d[i-1]+ruKm(P[i-1],P[i]));const N=100,S=[];let j=0;
  for(let k=0;k<N;k++){const x=d[d.length-1]*k/(N-1);while(j<d.length-2&&d[j+1]<x)j++;const a=P[j],b=P[j+1],q=d[j+1]>d[j]?(x-d[j])/(d[j+1]-d[j]):0,ea=a[2]??b[2],eb=b[2]??a[2];S.push([a[0]+(b[0]-a[0])*q,a[1]+(b[1]-a[1])*q,ea==null?null:ea+(eb-ea)*q]);}
  if(S.some(p=>p[2]==null)||S.every(p=>p[2]===S[0][2])){const J=await getJSON(`https://api.open-meteo.com/v1/elevation?latitude=${S.map(p=>p[0].toFixed(4)).join(',')}&longitude=${S.map(p=>p[1].toFixed(4)).join(',')}`).catch(()=>null);
    if(!J||!J.elevation||J.elevation.length!==N)throw new Error('El archivo no trae alturas y ahora no se han podido consultar. Prueba dentro de un rato.');S.forEach((p,i)=>p[2]=J.elevation[i]);}
  const z=S.map(p=>p[2]),el=z.map((_,k)=>{const v=z.slice(Math.max(0,k-1),k+2);return v.reduce((a,b)=>a+b,0)/v.length;});
  let up=0,dn=0,ref=el[0];for(const v of el){if(v-ref>=6){up+=v-ref;ref=v;}else if(ref-v>=6){dn+=ref-v;ref=v;}}
  let L=P.map(p=>[p[0],p[1]]),tol=4,S1=simplifica(L,tol);while(S1.length>2500&&tol<40){tol*=1.5;S1=simplifica(L,tol);}
  const circ=ruKm(P0[0],P0[P0.length-1])<.4;
  return {lin:cod(S1),pf:el.map(Math.round).join(','),km:Math.round(km*10)/10,up:Math.round(up),dn:Math.round(dn),circ,hor:g.horas,org:g.org||'archivo',_todo:P0,_r:r};}
// horas de caminar sin paradas, como en las demás rutas sin MIDE (norma DIN 33466)
const horas=(km,up,dn)=>{const h=km/4,v=up/300+dn/500;return Math.max(h,v)+Math.min(h,v)/2;};
const difDe=(km,up)=>{const f=km+up/100;return f<12?'Fácil':f<22?'Moderada':f<38?'Difícil':'Muy difícil';};

/* ---------- de lo guardado a una ruta de Escapadas ---------- */
function aRuta(o){const lin=dec(o.lin),pf=o.pf.split(',').map(Number),z=o.zona||'',p=o.pueblo||'';
  return {id:'g'+o.id,n:o.n,ref:'',tipo:'Local',grupo:GR,gente:o.ap,dib:o.org==='dibujada',desc:o.d,km:+o.km,up:+o.up,dn:+o.dn,mn:Math.min(...pf),mx:Math.max(...pf),h:horas(+o.km,+o.up,+o.dn),dif:o.dif,circ:o.circ===true||o.circ===1,
    zona:z,pueblo:p,muni:p,fin:p,pasa:[],destaca:'',web:'',fuente:['Ruta de '+o.ap+' · BasatiNA'],lin,pf};}
let CARGA=null;
async function carga(fresca){if(!ve()||!RU.todas.length)return;
  if(CARGA&&!fresca)return CARGA;
  return CARGA=(async()=>{let D=DEF;try{D=await jsLoad(PATH,DEF,fresca);}catch(e){}
    RU.todas=RU.todas.filter(r=>!r.gente);
    for(const o of D.rutas||[]){try{const r=aRuta(o);r.i=RU.todas.length;r._s=SV_N([r.n,r.pueblo,r.zona,GR,r.gente].join(' '));RU.todas.push(r);}catch(e){console.log('ruta de la gente',e);}}
    RU.todas.forEach((r,i)=>{r.i=i;});
    const hay=RU.todas.some(r=>r.gente);let b=$('ruG').querySelector('[data-g="'+GR+'"]');
    if(hay&&!b){b=document.createElement('button');b.className='btn';b.dataset.g=GR;b.textContent=ruT(GR);$('ruG').appendChild(b);}
    if(!hay&&b)b.remove();
    if(!hay&&RU.g===GR)RU.g='';
    verG();if(!RU.sel)ruLista();})();}
// aparte de las oficiales: solo salen con su botón o al buscar
const _f=ruFiltra;ruFiltra=function(){const L=_f();return RU.g===GR||RU.q?L:L.filter(r=>!r.gente);};
const _c=ruCardHtml;ruCardHtml=function(r){const h=_c(r);return r.gente?h.replace('<div class="note">',`<div class="note"><b style="color:#a34a00">Ruta de la gente</b> · ${E(r.gente)}${r.dib?' · Dibujada en el mapa':''}<br>`):h;};
const _d=ruDesc;ruDesc=function(r){return r.gente?r.desc:_d(r);};
const _fi=ruFicha;ruFicha=function(r){_fi(r);if(!r.gente)return;const h=$('ruFicha').querySelector('.ruHead');if(!h)return;
  h.insertAdjacentHTML('beforeend',`<div class="note" style="margin-top:8px;padding:10px 12px;border-radius:12px;background:#fff4e5;color:#4a2a00;line-height:1.45"><b>Ruta de la gente</b>, ${r.dib?'dibujada en el mapa':'grabada'} por ${E(r.gente)}. No es un sendero oficial: puede no estar señalizada. La dificultad la ha puesto quien la mandó, y no salen los 200 metros del principio y del final.${r._prev?'':' <a href="#" id="crDen">Avisar de un problema</a>'}</div>`);
  if($('crDen'))$('crDen').onclick=e=>{e.preventDefault();bzIr('Error',`Ruta de la gente «${r.n}» (${r.id}): `);};};

/* ---------- pantalla para mandarla ---------- */
const st=document.createElement('style');st.textContent=`
#crBtn{display:flex;align-items:center;gap:12px;width:100%;margin:8px 0 10px;padding:14px 16px;border:0!important;border-radius:16px;background:#1f5a22!important;color:#fff!important;font:inherit;text-align:left;cursor:pointer}
#crBtn b{display:block;font-size:18px}#crBtn small{display:block;font-size:13px;opacity:.95}
#t-comparteruta label.cr{display:block;margin-top:12px;font-weight:700;font-size:14.5px;color:var(--txt)}
#t-comparteruta .cr input,#t-comparteruta .cr textarea,#t-comparteruta .cr select{width:100%;box-sizing:border-box;margin-top:4px;font:inherit;font-weight:400;font-size:16px;padding:12px!important;border-radius:12px}
#sadCrC input,#sadCrC textarea{padding:11px!important;border-radius:10px;font-size:15px!important}
#t-comparteruta .ck{display:flex;gap:10px;align-items:flex-start;margin-top:12px;font-size:14.5px;line-height:1.4;color:var(--txt)}#t-comparteruta .ck input{width:22px;height:22px;flex:none;margin:0}
.crD{display:grid;grid-template-columns:repeat(3,1fr);gap:6px;margin-top:8px;text-align:center}.crD div{background:rgba(127,127,127,.09);border-radius:10px;padding:8px 4px;font-size:12.5px;color:var(--mut)}.crD b{display:block;font-size:17px;color:var(--txt)}
.crO{display:grid;gap:8px;margin-top:10px}.crO button{display:flex;align-items:center;gap:12px;width:100%;padding:12px 14px;border:1.5px solid #cfdccb;border-radius:14px;background:#f5f9f3;color:#1f4a22;font:inherit;text-align:left;cursor:pointer}.crO b{display:block;font-size:16px}.crO small{display:block;font-size:13.5px;color:#4d5a50}
#crMapa{width:100%;height:240px;display:block;border-radius:12px;margin-top:10px}`;document.head.appendChild(st);
$('ruN').insertAdjacentHTML('beforebegin',`<button id="crBtn" type="button" style="display:none">${ruI('sneaker-move',26)}<span><b>Comparte tu ruta</b><small>Grábala, dibújala en el mapa o sube un archivo.</small></span></button><button id="crVerG" class="btn" type="button" style="display:none;width:100%;margin:0 0 10px"></button>`);
$('crVerG').onclick=()=>{const g=RU.g===GR?'':GR,b=$('ruG').querySelector('[data-g="'+g+'"]');if(b)b.click();verG();};
$('ruG').addEventListener('click',()=>setTimeout(verG,0));
function verG(){const n=RU.todas.filter(r=>r.gente).length,b=$('crVerG');b.style.display=n&&ve()?'':'none';b.textContent=RU.g===GR?'Volver a todas las rutas':`Ver las rutas de la gente (${n})`;}
$('crBtn').onclick=()=>showTab('comparteruta');
svSec('comparteruta','<div id="crBox"></div>');try{Object.assign(TITLES,{comparteruta:'🥾 Comparte tu ruta'});PVS_ESC.comparteruta='bosque';}catch(e){}
let R=null,MP=null;
function pantalla(){const el=$('crBox');R=null;
  if(!ve()){el.innerHTML='<div class="card"><div class="note">Esta parte todavía no está abierta.</div></div>';return;}
  const p=window.CU&&CU.ok()?CU.perfil():null;
  if(!p){el.innerHTML=`<div class="card"><b>Para compartir una ruta necesitas una cuenta</b><div class="note" style="margin-top:6px;line-height:1.5">Es gratis: tu correo y un apodo. La ruta sale con el apodo, nunca con tu correo. Si ya tienes cuenta, entra o confirma el correo.</div><div class="row" style="margin-top:8px"><button class="btn pri" id="crCu">Ir a Mi cuenta</button></div></div>`;$('crCu').onclick=()=>CU.ir('entrar');return;}
  el.innerHTML=`${ABIERTA?'':'<div class="card" style="border-color:#ffb020"><b>En pruebas</b><div class="note" style="margin-top:4px">Ahora mismo solo la veis Pedro y Sonia.</div></div>'}
  <div class="card"><b style="font-size:17px">1. El recorrido</b><div class="note" style="margin-top:4px;line-height:1.5">¿De dónde la sacamos?</div>
   <div class="crO"><button type="button" id="crSa">${ruI('sneaker-move',26)}<span><b>Elegir de Mis salidas</b><small>Las que has grabado o dibujado con BasatiNA</small></span></button>
    <button type="button" id="crDb">${ruI('map-trifold',26)}<span><b>Dibujarla en el mapa</b><small>Tocas el mapa y el camino se traza solo</small></span></button>
    <button type="button" id="crEl">${ruI('download-simple',26)}<span><b>Subir un archivo GPX</b><small>El que sacas del reloj o de otra app de monte</small></span></button></div><div id="crSL"></div><input type="file" id="crF" accept=".gpx,application/gpx+xml" style="display:none">
   <details style="margin-top:10px"><summary class="note" style="cursor:pointer;font-weight:700">¿De dónde saco el archivo GPX?</summary><div class="note" style="margin-top:6px;line-height:1.5">Abre tu ruta en la app con la que la grabaste y busca «Exportar» o «Descargar GPX» (suele estar en los tres puntos). Guárdala en el móvil y vuelve aquí. Tiene que ser una ruta tuya, no una que hayas bajado de otra persona.</div></details>
   <div class="note" id="crM" role="status" style="margin-top:8px"></div><div id="crV"></div></div>
  <div class="card" id="crR" style="display:none"><b style="font-size:17px">2. Cuéntanos cómo es</b>
   <label class="cr">Nombre de la ruta<input id="crN" class="town" maxlength="80" placeholder="p. ej. De Zubiri a la cantera por el robledal"></label>
   <label class="cr">Dificultad<select id="crDi" class="town">${DIFS.map(x=>`<option>${x}</option>`).join('')}</select></label>
   <label class="cr">Qué te encuentras<textarea id="crT" class="town" rows="5" maxlength="800" placeholder="p. ej. Se aparca junto al frontón. A mitad de camino hay una fuente. En invierno hay mucho barro."></textarea></label>
   <label class="ck"><input type="checkbox" id="crA"><span><span id="crAt">He grabado yo esta ruta</span> y dejo que BasatiNA la publique con mi apodo, <b>${E(p.apodo)}</b>. Podré quitarla cuando quiera.</span></label>
   <label class="ck"><input type="checkbox" id="crB"><span>Tengo 14 años o más y he leído la <a href="#" id="crP">política de privacidad</a>.</span></label>
   <div class="row" style="margin-top:14px"><button class="btn pri" id="crS" style="flex:1">Enviar para revisar</button></div><div class="note" id="crMs" role="status" style="margin-top:8px"></div></div>
  <div class="card"><b>Mis rutas</b><div id="crMi"><div class="note" style="margin-top:4px">Cargando…</div></div></div>`;
  $('crEl').onclick=()=>{$('crSL').innerHTML='';$('crF').click();};
  $('crDb').onclick=()=>{if(window.bnDibujaRuta)bnDibujaRuta();};
  $('crSa').onclick=()=>{const c=$('crSL');if(c.innerHTML){c.innerHTML='';return;}let S=[];try{S=JSON.parse(localStorage.getItem('bnaSalidas')||'[]');}catch(e){}
    if(!S.length){c.innerHTML='<div class="note" style="margin-top:10px;line-height:1.5">Todavía no tienes ninguna. Graba la próxima en Mi diario, en «Mis salidas con el GPS».</div>';return;}
    c.innerHTML=S.map((s,i)=>`<button type="button" class="btn" data-s="${i}" style="display:block;width:100%;text-align:left;margin-top:8px;padding:12px">${E(s.n)}<br><small class="note">${s.tipo==='dibujada'?'Dibujada':'Grabada'} · ${ruF((s.km||0)/1000)} km · ${new Date(s.f).toLocaleDateString('es-ES')}</small></button>`).join('');
    c.querySelectorAll('[data-s]').forEach(b=>b.onclick=()=>{c.innerHTML='';usa(S[+b.dataset.s]);});};
  $('crP').onclick=e=>{e.preventDefault();C().abre(PRIV);};
  $('crF').onchange=async()=>{const f=$('crF').files[0];if(!f)return;R=null;$('crV').innerHTML='';$('crR').style.display='none';const m=t=>{$('crM').textContent=t;};
    if(f.size>25e6){$('crF').value='';return m('❌ El archivo es demasiado grande.');}m('Preparando la ruta…');
    try{R=await prepara(await f.text());m('');ver();}catch(e){R=null;m('❌ '+e.message);}$('crF').value='';};
  $('crS').onclick=()=>envia(p);mias();if(PEND){const s=PEND;PEND=null;usa(s);}}
// coge una ruta de la propia app (sin pasar por ningún archivo)
let PEND=null;
async function usa(s){const m=t=>{$('crM').textContent=t;};R=null;$('crV').innerHTML='';$('crR').style.display='none';
  if(s.modo==='bici')return m('❌ De momento solo se pueden compartir rutas a pie.');
  if(s.recta)return m('❌ Esta ruta va en línea recta entre los puntos, sin seguir los caminos. Dibújala otra vez con conexión.');
  m('Preparando la ruta…');try{R=await prepara(deSalida(s));m('');ver();if(s.n&&!/^(Mi ruta|Salida)\b/.test(s.n))$('crN').value=s.n.slice(0,80);$('crV').scrollIntoView({behavior:'smooth',block:'center'});}catch(e){R=null;m('❌ '+e.message);}}
function desde(s){PEND=s;showTab('comparteruta');}
function ver(){$('crV').innerHTML=`<canvas id="crMapa"></canvas><div class="note" style="margin-top:6px;line-height:1.5">En verde, lo que se enviará. En gris, los 200 metros del principio y del final, que se quitan por si empieza en tu casa. ${R.org==='dibujada'?'':'También se han borrado las fechas y las horas.'}</div>
   <div class="crD"><div><b>${ruF(R.km)} km</b>Distancia</div><div><b>${R.up} m</b>Subida</div><div><b>${ruH(horas(R.km,R.up,R.dn))}</b>Sin paradas</div></div>`;
  $('crR').style.display='';$('crDi').value=difDe(R.km,R.up);$('crA').checked=false;$('crAt').textContent=R.org==='dibujada'?'Conozco este camino, lo he hecho andando':'He grabado yo esta ruta';
  const T=R._todo,[a,b]=R._r;
  MP=NavMap('crMapa',(x,P)=>{const tr=(L,c,w)=>{x.strokeStyle=c;x.lineWidth=w;x.lineJoin=x.lineCap='round';x.beginPath();L.forEach((p,i)=>{const [u,v]=P(p[0],p[1]);i?x.lineTo(u,v):x.moveTo(u,v);});x.stroke();};
    tr(T,'rgba(255,255,255,.95)',7);tr(T.slice(0,a+1),'#7b8288',4);tr(T.slice(b),'#7b8288',4);tr(T.slice(a,b+1),'#1f7a2e',4);},()=>{});
  const la=T.map(p=>p[0]),lo=T.map(p=>p[1]);let i=T.length,s=90,n=-90,w=180,e=-180;while(i--){s=Math.min(s,la[i]);n=Math.max(n,la[i]);w=Math.min(w,lo[i]);e=Math.max(e,lo[i]);}
  setTimeout(()=>MP.fit(s,n,w,e),30);}
async function envia(p){const m=t=>{$('crMs').textContent=t;},n=$('crN').value.trim().replace(/\s+/g,' '),d=$('crT').value.trim();
  if(!R)return m('❌ Elige primero la ruta.');
  if(n.length<4){m('❌ Ponle un nombre a la ruta.');$('crN').focus();return;}
  if(d.length<20){m('❌ Cuenta un poco más cómo es (20 letras o más).');$('crT').focus();return;}
  if(/@|(\d[ .-]?){9}|https?:|www\.|\d{4}[ -]?[bcdfghjklmnprstvwxyz]{3}/i.test(n+' '+d))return m('❌ Quita los correos, los teléfonos, las matrículas y los enlaces.');
  if(!$('crA').checked||!$('crB').checked)return m('❌ Marca las dos casillas para poder enviarla.');
  const b=$('crS');b.disabled=true;m('Enviando…');
  try{const u=await C().cmTok(),hora=k=>({fieldPath:k,setToServerValue:'REQUEST_TIME'}),o={n,d,dif:$('crDi').value,ap:p.apodo,lin:R.lin,pf:R.pf,km:Math.round(R.km*10)/10,up:R.up,dn:R.dn,circ:R.circ,hor:R.hor,org:R.org,autor:u.uid,estado:'pendiente'};
    await C().fsCommit([{update:{name:C().nom(COL,C().rnd(20)),fields:C().encF(o)},currentDocument:{exists:false},updateTransforms:[hora('creado')]},
      {update:{name:C().nom('limites_rg',u.uid),fields:{}},updateTransforms:[hora('ultimo')]}],u.it);
    toast('✅ ¡Gracias! Hemos recibido tu ruta');pantalla();window.scrollTo(0,0);$('crM').textContent='✅ Ruta enviada. La revisamos y, si todo está bien, la publicamos en Escapadas.';
  }catch(e){console.log(COL,e);m('❌ No se pudo enviar. Si acabas de mandar otra, espera un minuto. Si no, revisa la conexión.');b.disabled=false;}}
const EST={pendiente:'Esperando a que la revisemos',publicada:'Publicada en Escapadas',descartada:'No la hemos publicado',quitar:'La estamos quitando'};
async function mias(){const el=$('crMi');if(!el)return;let L;
  try{const u=await C().cmTok();L=(await C().fsQuery(COL,'autor',u.uid,u.it)).sort((a,b)=>(b.creado||0)-(a.creado||0));}catch(e){el.innerHTML='<div class="note" style="margin-top:4px">Ahora no se han podido mirar.</div>';return;}
  if(!$('crMi'))return;
  if(!L.length){el.innerHTML='<div class="note" style="margin-top:4px">Todavía no has mandado ninguna.</div>';return;}
  el.innerHTML=L.map((r,i)=>`<div style="display:flex;gap:10px;align-items:center;padding:10px 0;border-top:1px solid var(--line)"><div style="flex:1;min-width:0"><b>${E(r.n)}</b><div class="note">${EST[r.estado]||''}</div></div>${r.estado==='quitar'?'':`<button class="btn" data-q="${i}">Quitar</button>`}</div>`).join('');
  el.querySelectorAll('[data-q]').forEach(b=>b.onclick=async()=>{const r=L[+b.dataset.q],pub=r.estado==='publicada';
    if(!confirm(pub?`¿Quitar «${r.n}» de Escapadas? Nos llega el aviso y la retiramos.`:`¿Quitar «${r.n}»?`))return;b.disabled=true;
    try{const it=(await C().cmTok()).it;if(pub)await C().fsPatch(COL,r.id,{estado:'quitar'},it);else await C().fsDel(COL,r.id,it);toast(pub?'La retiramos en cuanto la veamos':'🗑️ Ruta quitada');}catch(e){toast('❌ No se pudo. Prueba otra vez.');}mias();});}

/* ---------- administradores ---------- */
async function tokA(){if(!adm())throw new Error('Entra en «Mi cuenta» con vuestra cuenta de administrador');return (await C().cmTok()).it;}
async function pendientes(){const it=await tokA(),[a,b]=await Promise.all([C().fsQuery(COL,'estado','pendiente',it),C().fsQuery(COL,'estado','quitar',it)]);return b.concat(a.sort((x,y)=>(x.creado||0)-(y.creado||0)));}
const vacia={lin:'',pf:'',d:''};
const cargaRutas=()=>new Promise((ok,no)=>{if(RU.todas.length)return ok();svLoad('rutas.js','RUTAS',b=>{if(!b)return no(new Error('No se pudieron cargar las rutas'));ruInit();setTimeout(ok,60);});});
const cargaPueblos=()=>new Promise(ok=>pbLoad(ok));
// pueblo más cercano a la salida y zona de la ruta oficial que empieza más cerca
async function sitio(o){await Promise.all([cargaRutas(),cargaPueblos()]);const s=dec(o.lin)[0];let p='',d=1e9,z='',e=1e9;
  for(const x of pbList()){const k=ruKm(s,[x.lat,x.lon]);if(k<d){d=k;p=x.n;}}for(const r of RU.todas){if(r.gente)continue;const k=ruKm(s,r.lin[0]);if(k<e){e=k;z=r.zona;}}return {pueblo:p,zona:z};}
// ¿es la misma que otra? (los puntos de una a menos de 60 m de la otra, y al revés)
function parecida(o){const A=dec(o.lin),km=+o.km;let m=null;const cub=(X,Y)=>{const G=new Set(),k=(a,b)=>Math.round(a/6e-4)+'_'+Math.round(b/8e-4);Y.forEach((p,i)=>{const q=Y[i+1]||p,n=Math.max(1,Math.ceil(ruKm(p,q)/.04));for(let t=0;t<n;t++){const a=p[0]+(q[0]-p[0])*t/n,b=p[1]+(q[1]-p[1])*t/n;for(let u=-1;u<2;u++)for(let v=-1;v<2;v++)G.add(k(a+u*6e-4,b+v*8e-4));}});return X.filter(p=>G.has(k(p[0],p[1]))).length/X.length;};
  for(const r of RU.todas){if(r.id==='g'+o.id||r.km<km*.6||r.km>km*1.7||ruKm(r.lin[0],A[0])>Math.max(3,km))continue;const c=Math.min(cub(A,r.lin),cub(r.lin,A));if(c>.75&&(!m||c>m[0]))m=[c,r.n];}return m&&m[1];}
async function publica(o){await jsEdit(PATH,DEF,G=>{G.rutas=(G.rutas||[]).filter(x=>x.id!==o.id);G.rutas.push(o);},'Ruta de la gente: '+o.n);await C().fsPatch(COL,o.id,Object.assign({estado:'publicada'},vacia),await tokA());carga(true);}
async function retira(r){await jsEdit(PATH,DEF,G=>{G.rutas=(G.rutas||[]).filter(x=>x.id!==r.id);},'Ruta de la gente retirada');await C().fsDel(COL,r.id,await tokA());carga(true);}
function pinta(caja,lista,hecho){if(!caja)return;
  if(!lista){caja.innerHTML='<div class="note" style="margin-top:6px">No se han podido mirar.</div>';return;}
  if(!lista.length){caja.innerHTML='<div class="note" style="margin-top:6px">No hay ninguna esperando. 👍</div>';return;}
  caja.innerHTML=lista.map((r,i)=>`<div class="sadFila" style="display:block" data-cr="${i}"><div style="font-weight:800;font-size:16px">${E(r.n)}</div>`+(r.estado==='quitar'
    ?`<div class="note"><b style="color:var(--bad)">Su autor pide quitarla de Escapadas.</b></div><div class="row" style="margin-top:6px"><button class="btn pri" data-a="ret">Quitarla de la app</button></div></div>`
    :`<div class="note">De ${E(r.ap)} · ${ruF(r.km)} km · sube ${r.up} m · ${E(r.dif)}${r.circ?' · circular':''}</div><div class="note" style="white-space:pre-line;margin-top:4px">${E(r.d)}</div>
     <div class="note" data-p style="margin-top:4px"></div>${r.org==='dibujada'?'<div class="note" style="margin-top:4px"><b style="color:var(--bad)">Dibujada en el mapa.</b> Dice que la ha hecho andando, pero no hay grabación: mira que sea un camino de verdad.</div>':r.hor?'':'<div class="note" style="margin-top:4px"><b style="color:var(--bad)">Ojo:</b> el archivo no traía horas. Puede estar dibujado o bajado de otra web: pregunta antes de publicar.</div>'}
     <div class="row" style="gap:6px;margin-top:8px;flex-wrap:wrap"><button class="btn" data-a="ver">Ver el mapa y la ficha</button><button class="btn pri" data-a="ed">Revisar y publicar</button><button class="btn" data-a="no">Descartar</button></div><div data-f></div></div>`)).join('');
  caja.querySelectorAll('[data-cr]').forEach(F=>{const r=lista[+F.dataset.cr],q=a=>F.querySelector(`[data-a="${a}"]`);
    if(q('ret')){q('ret').onclick=async()=>{q('ret').disabled=true;try{await retira(r);toast('🗑️ Ruta retirada');hecho();}catch(e){toast('❌ '+e.message);q('ret').disabled=false;}};return;}
    let S={};const listo=sitio(r).then(s=>{S=s;const k=parecida(r);F.querySelector('[data-p]').innerHTML=`Sale cerca de ${E(s.pueblo)} (${E(s.zona)}).`+(k?` <b style="color:var(--bad)">Es casi igual que «${E(k)}», que ya está.</b>`:'');}).catch(()=>{});
    q('ver').onclick=async()=>{await listo;const t=aRuta(Object.assign({},r,S));t._prev=1;showTab('monte');setTimeout(()=>ruFicha(t),250);};
    q('no').onclick=async()=>{if(!confirm('¿Descartar «'+r.n+'»? No se publicará y se borra el recorrido.'))return;q('no').disabled=true;try{await C().fsPatch(COL,r.id,Object.assign({estado:'descartada'},vacia),await tokA());toast('🗑️ Ruta descartada');}catch(e){toast('❌ '+e.message);}hecho();};
    q('ed').onclick=async()=>{const D=F.querySelector('[data-f]');if(D.innerHTML){D.innerHTML='';return;}await listo;
      const w='style="width:100%;box-sizing:border-box;margin-top:4px;font:inherit"',l='class="note" style="display:block;margin-top:10px"',sel=(k,v,O)=>`<select data-k="${k}" class="town" ${w}>${O.map(x=>`<option${x===v?' selected':''}>${E(x)}</option>`).join('')}</select>`;
      D.innerHTML=`<label ${l}>Nombre<input data-k="n" class="town" maxlength="80" value="${E(r.n)}" ${w}></label><label ${l}>Dificultad${sel('dif',r.dif,DIFS)}</label><label ${l}>Pueblo de salida<input data-k="pueblo" class="town" maxlength="60" value="${E(S.pueblo||'')}" ${w}></label><label ${l}>Zona${sel('zona',S.zona,RU_ZON)}</label>
       <label ${l}>Descripción<textarea data-k="d" class="town" rows="5" maxlength="800" ${w}>${E(r.d)}</textarea></label>
       <div class="note" style="margin-top:8px;line-height:1.5">Antes de publicar, mira en el mapa que no cruce fincas cerradas ni sitios peligrosos.</div><div class="row" style="margin-top:8px"><button class="btn pri" data-a="ok" style="flex:1">Publicar en Escapadas</button></div><div class="note" data-m></div>`;
      q('ok').onclick=async()=>{const o={id:r.id,ap:r.ap,km:r.km,up:r.up,dn:r.dn,circ:!!r.circ,org:r.org||'archivo',t:hoyYmd(),lin:r.lin,pf:r.pf},m=t=>{D.querySelector('[data-m]').textContent=t;};D.querySelectorAll('[data-k]').forEach(x=>o[x.dataset.k]=x.value.trim());
        if(o.n.length<4||!o.pueblo||o.d.length<10)return m('❌ Rellena el nombre, el pueblo y la descripción.');q('ok').disabled=true;m('Publicando…');
        try{await publica(o);toast('✅ Publicada en Escapadas');hecho();}catch(e){m('❌ '+e.message);q('ok').disabled=false;}};};});}
window.CRX={abierta:ABIERTA,ve,desde,pendientes,pinta,_t:{cod,dec,leeGpx,recorta,prepara,aRuta,parecida}};
svHook('comparteruta',pantalla);
// 28 dic. 2026 (Pedro no lo encontraba debajo de los filtros): arriba del todo, encima de «Dibuja tu ruta», y en verde
function boton(){const b=$('crBtn'),l=$('ruLista');if(l&&l.firstElementChild!==b)l.prepend(b);b.style.display=ve()?'':'none';b.style.setProperty('background','#1f5a22','important');b.style.setProperty('backdrop-filter','none','important');}
svHook('monte',()=>{boton();setTimeout(boton,2500);let n=0;const t=setInterval(()=>{if(RU.todas.length||++n>40){clearInterval(t);carga();}},150);});
})();
