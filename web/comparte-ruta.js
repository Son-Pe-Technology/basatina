/* =====================================================================
   🥾 COMPARTE TU RUTA (28 dic. 2026, lo pidió Pedro)
   - En Escapadas, quien tenga cuenta confirmada manda una ruta: de «Mis salidas» (grabada con BasatiNA), dibujada en
     el mapa (mis-rutas.js, botón «Compartir esta ruta») o de un archivo GPX. Campo «org»: grabada | dibujada | archivo.
   - Strava: se probó un botón con los pasos y se quitó el mismo día (2 ene. 2027, Pedro: demasiado complicado). Su app no deja sacar el
     archivo y las normas de su API prohíben enseñar esas rutas a otras personas. Quien tenga el GPX o el TCX lo sube como archivo.
   - Privacidad: TODO se hace en el móvil antes de enviar. Se quitan fechas, horas, pulsaciones, notas y puntos
     sueltos, y se recortan los 200 m de alrededor de la salida y de la llegada (mucha gente graba desde casa).
   - Va a Firestore «rutas_gente» (estado pendiente). Pedro y Sonia la ven en el ⭐ Panel de administración y la
     publican (rutas/gente.json, hace falta la llave de GitHub) o la descartan. Al decidir, el recorrido se borra de Firestore:
     queda solo el nombre y el estado, para que quien la mandó pueda verla y quitarla desde «Mis rutas».
   - Tipos (28 dic. 2026, Pedro): campo «tp» = pie | btt | carretera | gravel | moto, y «nin» (apta para niños) y «car» (con carrito).
     A pie salen en Escapadas; btt, carretera y gravel en «En bici»; moto en «En moto»; las de niños, además, en Para los peques.
     Las de moto se comprueban con el servidor de rutas: si van por pistas o caminos, no se pueden mandar.
   - Estados: pendiente → publicada | descartada. publicada → quitar (lo pide su autor) → se borra.
   - En la app van aparte de las oficiales: botón «De la gente» (y al buscar), con su etiqueta y el apodo.
   PRUEBA (2 ene. 2027, Pedro): basatina.es/?prueba=ruta abre la pantalla sin cuenta, para ver si los pasos se entienden. No envía
   nada: al terminar dice cuánto se ha tardado y deja mandar el resultado por WhatsApp a quien se quiera.
   2 ene. 2027 (Pedro): que sea fácil. Las rutas nuevas se graban y al terminar se pregunta si se comparten (mis-rutas.js, CRX.desde(s,tipo));
   las que ya se tienen se suben con su archivo. Formulario corto: nombre y dificultad vienen puestos, y lo opcional va plegado.
   «Recomienda una ruta» (2 ene. 2027, Pedro): para quien no la tiene grabada ni en archivo. Cuenta de qué pueblo sale y por dónde va, sin mapa.
   Va en la misma colección con org:'recomendada'; al publicarla sale en «Rutas por grabar» (gente.json → recom) hasta que alguien la grabe.
   Nunca se convierte en una ruta con mapa a partir del texto: alguien podría perderse.
   ABIERTA: con false solo lo ven Pedro y Sonia (no hace falta tocar Firebase: los administradores ya pueden todo).
   Para abrirla: 1) publicar el bloque «rutas_gente» de firestore.rules en Firebase; 2) lanzar «Probar reglas»;
   3) publicar la política de privacidad con su apartado; 4) poner ABIERTA=true.
   ===================================================================== */
(function(){
const ABIERTA=false;
const PRUEBA=/[?&]prueba=ruta\b/.test(location.search);
// de la prueba: cuándo empezó, qué archivo valió y cuántas veces salió un error (aguanta si el móvil recarga la página)
const PB=()=>{let o={};try{o=JSON.parse(sessionStorage.getItem('crPB')||'{}');}catch(e){}if(!o.t)o={t:Date.now(),f:'',e:0};return o;};
const pb=x=>{if(!PRUEBA)return;const o=Object.assign(PB(),x);if(x.fallo){o.e++;delete o.fallo;}try{sessionStorage.setItem('crPB',JSON.stringify(o));}catch(e){}};
const $=id=>document.getElementById(id);
const COL='rutas_gente',PATH='rutas/gente.json',DEF={rutas:[]},GR='De la gente',RECORTE=0.2;
// por tipo: grupo del botón, nombre, km como mucho, salto máximo entre dos puntos, km/h en llano y metros de subida que cuestan una hora
const TP={pie:{g:'pie',n:'A pie',km:60,salto:2},btt:{g:'bici',n:'BTT, por monte',km:250,salto:2,v:11,s:500},carretera:{g:'bici',n:'Bici de carretera',km:250,salto:2,v:20,s:700},gravel:{g:'bici',n:'Gravel, pistas y caminos',km:250,salto:2,v:11,s:500},moto:{g:'moto',n:'Moto',km:400,salto:5,v:55}};
const tpDe=o=>TP[o&&o.tp]?o.tp:'pie',DONDE={pie:'Escapadas',bici:'En bici',moto:'En moto'},VIA={pie:'andando',bici:'en bici',moto:'en moto'},donde=o=>DONDE[TP[tpDe(o)].g];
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
// TCX (lo da Strava con /export_tcx, y también Garmin)
function leeTcx(t){const re=/<(?:\w+:)?Trackpoint\b[^>]*>([\s\S]*?)<\/(?:\w+:)?Trackpoint>/g,v=(x,k)=>{const m=new RegExp('<(?:\\w+:)?'+k+'>\\s*([-\\d.]+)').exec(x);return m?+m[1]:null;};let m;const P=[];let horas=0;
  while((m=re.exec(t))){const la=v(m[1],'LatitudeDegrees'),lo=v(m[1],'LongitudeDegrees');if(la==null||lo==null)continue;if(/<(?:\w+:)?Time>/.test(m[1]))horas++;P.push([la,lo,v(m[1],'AltitudeMeters')]);}
  return P.length>=2?{P,horas:horas>P.length*.5}:null;}
async function prepara(t,tp){tp=TP[tp]?tp:'pie';const MAX_KM=TP[tp].km;
  const g=typeof t==='string'?leeGpx(t)||leeTcx(t):t;if(!g)throw new Error('Ese archivo no trae ningún recorrido. Tiene que ser un GPX o un TCX.');
  const P0=g.P,r=recorta(P0);if(!r)throw new Error('La ruta es demasiado corta: al quitar los 200 metros del principio y del final no queda nada.');
  const P=P0.slice(r[0],r[1]+1),km=largo(P);
  if(km<1)throw new Error('La ruta tiene que tener al menos 1 km después de recortarla.');
  if(km>MAX_KM)throw new Error(`La ruta tiene ${ruF(km,0)} km. ${TP[tp].g==='pie'?'A pie':TP[tp].g==='bici'?'En bici':'En moto'} llegamos hasta ${MAX_KM}.`);
  if(P.some(p=>!(p[0]>41.85&&p[0]<43.35&&p[1]>-2.55&&p[1]<-0.70)))throw new Error('La ruta se sale de Navarra.');
  for(let i=1;i<P.length;i++)if(ruKm(P[i-1],P[i])>TP[tp].salto)throw new Error('El recorrido tiene un salto muy grande: puede que se cortara la grabación.');
  // alturas repartidas por igual: una cada 250 m (entre 100 y 400); se envían 100
  const d=[0];for(let i=1;i<P.length;i++)d.push(d[i-1]+ruKm(P[i-1],P[i]));const N=Math.min(400,Math.max(100,Math.round(km/.25))),S=[];let j=0;
  for(let k=0;k<N;k++){const x=d[d.length-1]*k/(N-1);while(j<d.length-2&&d[j+1]<x)j++;const a=P[j],b=P[j+1],q=d[j+1]>d[j]?(x-d[j])/(d[j+1]-d[j]):0,ea=a[2]??b[2],eb=b[2]??a[2];S.push([a[0]+(b[0]-a[0])*q,a[1]+(b[1]-a[1])*q,ea==null?null:ea+(eb-ea)*q]);}
  if(S.some(p=>p[2]==null)||S.every(p=>p[2]===S[0][2])){for(let i=0;i<N;i+=100){const Q=S.slice(i,i+100),J=await getJSON(`https://api.open-meteo.com/v1/elevation?latitude=${Q.map(p=>p[0].toFixed(4)).join(',')}&longitude=${Q.map(p=>p[1].toFixed(4)).join(',')}`).catch(()=>null);
    if(!J||!J.elevation||J.elevation.length!==Q.length)throw new Error('La ruta no trae alturas y ahora no se han podido consultar. Prueba dentro de un rato.');Q.forEach((p,k)=>p[2]=J.elevation[k]);}}
  const z=S.map(p=>p[2]),el=z.map((_,k)=>{const v=z.slice(Math.max(0,k-1),k+2);return v.reduce((a,b)=>a+b,0)/v.length;});
  let up=0,dn=0,ref=el[0];for(const v of el){if(v-ref>=6){up+=v-ref;ref=v;}else if(ref-v>=6){dn+=ref-v;ref=v;}}
  let L=P.map(p=>[p[0],p[1]]),tol=4,S1=simplifica(L,tol);while(S1.length>2500&&tol<40){tol*=1.5;S1=simplifica(L,tol);}
  const circ=ruKm(P0[0],P0[P0.length-1])<.4;
  return {lin:cod(S1),pf:Array.from({length:100},(_,k)=>Math.round(el[Math.round(k*(N-1)/99)])).join(','),km:Math.round(km*10)/10,up:Math.round(up),dn:Math.round(dn),circ,hor:g.horas,org:g.org||'archivo',tp,_todo:P0,_r:r};}
// horas de caminar sin paradas, como en las demás rutas sin MIDE (norma DIN 33466)
const horas=(km,up,dn,tp)=>{const V=TP[tp];if(V&&V.v)return km/V.v+(V.s?up/V.s:0);const h=km/4,v=up/300+dn/500;return Math.max(h,v)+Math.min(h,v)/2;};
const difDe=(km,up,tp)=>{const g=tp&&TP[tp].g,f=g==='bici'?(tp==='carretera'?(km/2.5+up/60):(km/1.6+up/50)):km+up/100;return f<12?'Fácil':f<22?'Moderada':f<38?'Difícil':'Muy difícil';};

/* ---------- 🏍️ ¿va toda por carretera? ----------
   Pregunta al servidor de rutas de casa (Valhalla, trace_attributes) por qué vía pasa cada tramo. Devuelve los km que van fuera de carretera,
   o null si no se ha podido comprobar. Solo se le manda el recorrido ya recortado. */
const FUERA=new Set(['track','path','footway','sidewalk','cycleway','mountain_bike','steps','bridleway','pedestrian','pedestrian_crossing']);
function cod6(L){let o='',a=0,b=0;const n=v=>{v=v<0?~(v<<1):v<<1;let s='';while(v>=32){s+=String.fromCharCode((32|(v&31))+63);v>>=5;}return s+String.fromCharCode(v+63);};
  for(const p of L){const x=Math.round(p[0]*1e6),y=Math.round(p[1]*1e6);o+=n(x-a)+n(y-b);a=x;b=y;}return o;}
function trozos(L){const P=[L[0]];for(let i=1;i<L.length;i++){const a=L[i-1],b=L[i],n=Math.max(1,Math.ceil(ruKm(a,b)/.08));for(let k=1;k<=n;k++)P.push([a[0]+(b[0]-a[0])*k/n,a[1]+(b[1]-a[1])*k/n]);}
  const Q=[P[0]];for(const p of P)if(ruKm(Q[Q.length-1],p)>=.04)Q.push(p);const T=[];for(let i=0;i<Q.length-1;i+=400)T.push(Q.slice(i,i+401));return T;}
async function fueraDeCarretera(L,pide){let f=0;
  for(const Q of trozos(L)){if(Q.length<3)continue;let J;
    try{J=await pide({encoded_polyline:cod6(Q),costing:'auto',shape_match:'map_snap',units:'kilometers',filters:{action:'include',attributes:['edge.use','edge.unpaved','edge.length','matched.type','matched.distance_from_trace_point']}});}
    catch(e){if(/suitable|map match/i.test(e.message)){f+=largo(Q);continue;}return null;}
    if(!J||!J.edges||!J.matched_points)return null;
    J.edges.forEach(x=>{if(FUERA.has(x.use)||x.unpaved===true)f+=+x.length||0;});
    const paso=largo(Q)/(Q.length-1);J.matched_points.forEach(m=>{if(m.type==='unmatched'||+m.distance_from_trace_point>35)f+=paso;});}
  return Math.round(f*10)/10;}
async function miraCarretera(L){if(!window.bnRutaCasa)return null;return fueraDeCarretera(L,d=>bnRutaCasa('/trace_attributes',d));}
const fueraMax=km=>Math.max(.4,km*.005);   // unos metros de más en un aparcamiento o un cruce no cuentan

/* ---------- de lo guardado a una ruta de Escapadas ---------- */
// las de bici y moto, con la forma que esperan sus pantallas (ocio-ui.js)
const extra=o=>({gente:o.ap,dib:o.org==='dibujada',nin:!!o.nin,car:!!o.car,desc:o.d});
function aBici(o){return Object.assign({id:'g'+o.id,t:tpDe(o),n:o.n,p:o.pueblo||'',km:+o.km,des:+o.up,dif:o.dif,r:[dec(o.lin)]},extra(o));}
function aMoto(o){const line=dec(o.lin),alt=o.pf.split(',').map(Number),V=o.via&&o.via.length>1?o.via:[{n:o.pueblo||'Salida',a:line[0][0],o:line[0][1]},{n:'Final',a:line[line.length-1][0],o:line[line.length-1][1]}];
  return Object.assign({id:'g'+o.id,n:o.n,zona:o.zona||'',via:V.map(v=>v.n),wp:V.map(v=>[v.a,v.o]),txt:o.d,km:+o.km,min:Math.round(horas(+o.km,+o.up,+o.dn,'moto')*60),line,alt,up:+o.up,mx:Math.max(...alt),mn:Math.min(...alt)},extra(o));}
// aviso que llevan en la ficha todas las rutas de la gente
function aviso(r,g){return `<div class="note crAviso" style="margin-top:8px;padding:10px 12px;border-radius:12px;background:#fff4e5;color:#4a2a00;line-height:1.45"><b>Ruta de la gente</b>, ${r.dib?'dibujada en el mapa':'grabada'} por ${E(r.gente)}. ${g==='moto'?'Mira antes cómo están las carreteras.':'No es un recorrido oficial: puede no estar señalizado. La dificultad la ha puesto quien la mandó.'}${r.nin?' Quien la mandó dice que es apta para niños'+(r.car?' y que se puede ir con carrito':'')+'.':r.car?' Quien la mandó dice que se puede ir con carrito.':''} No salen los 200 metros del principio y del final.${r._prev?'':` <a href="#" data-crden="${E(r.id)}">Avisar de un problema</a>`}</div>`;}
document.addEventListener('click',e=>{const a=e.target.closest&&e.target.closest('[data-crden]');if(!a)return;e.preventDefault();const o=((DATOS||{}).rutas||[]).find(x=>'g'+x.id===a.dataset.crden);bzIr('Error',`Ruta de la gente «${o?o.n:''}» (${a.dataset.crden}): `);});
let DATOS=null,PIDE=null;
function datos(fresca){if(!ve())return Promise.resolve(DEF);if(PIDE&&!fresca)return PIDE;
  return PIDE=(async()=>{try{DATOS=await jsLoad(PATH,DEF,fresca);}catch(e){DATOS=DATOS||DEF;PIDE=null;}return DATOS;})();}
const deGrupo=(g,fn)=>{if(!ve())return [];const L=[];((DATOS||DEF).rutas||[]).forEach(o=>{if(TP[tpDe(o)].g===g)try{L.push(fn(o));}catch(e){console.log('ruta de la gente',e);}});return L;};
function peques(){return ((ve()&&DATOS)||DEF).rutas.filter(o=>o.nin&&tpDe(o)!=='moto').map(o=>{const r=aRuta(o);r.pt=r.lin[0];r.bici=TP[tpDe(o)].g==='bici';return r;});}
function abreRuta(id){const o=((DATOS||{}).rutas||[]).find(x=>'g'+x.id===id);if(!o)return;const g=TP[tpDe(o)].g;
  if(g!=='pie'){ocAbre(g,id);return;}showTab('monte');let n=0;const t=setInterval(()=>{const r=RU.todas.find(x=>x.id===id);if(r||++n>60)clearInterval(t);if(r)ruFicha(r);},150);}
function aRuta(o){const lin=dec(o.lin),pf=o.pf.split(',').map(Number),z=o.zona||'',p=o.pueblo||'';
  return {id:'g'+o.id,n:o.n,ref:'',tipo:'Local',grupo:GR,...extra(o),km:+o.km,up:+o.up,dn:+o.dn,mn:Math.min(...pf),mx:Math.max(...pf),h:horas(+o.km,+o.up,+o.dn),dif:o.dif,circ:o.circ===true||o.circ===1,
    zona:z,pueblo:p,muni:p,fin:p,pasa:[],destaca:'',web:'',fuente:['Ruta de '+o.ap+' · BasatiNA'],lin,pf};}
let CARGA=null;
async function carga(fresca){if(!ve()||!RU.todas.length)return;
  if(CARGA&&!fresca)return CARGA;
  return CARGA=(async()=>{const D=await datos(fresca);
    RU.todas=RU.todas.filter(r=>!r.gente);
    for(const o of D.rutas||[]){if(tpDe(o)!=='pie')continue;try{const r=aRuta(o);r.i=RU.todas.length;r._s=SV_N([r.n,r.pueblo,r.zona,GR,r.gente].join(' '));RU.todas.push(r);}catch(e){console.log('ruta de la gente',e);}}
    RU.todas.forEach((r,i)=>{r.i=i;});
    const hay=RU.todas.some(r=>r.gente);let b=$('ruG').querySelector('[data-g="'+GR+'"]');
    if(hay&&!b){b=document.createElement('button');b.className='btn';b.dataset.g=GR;b.textContent=ruT(GR);$('ruG').appendChild(b);}
    if(!hay&&b)b.remove();
    if(!hay&&RU.g===GR)RU.g='';
    verG();if(!RU.sel)ruLista();})();}
// aparte de las oficiales: solo salen con su botón o al buscar
const _f=ruFiltra;ruFiltra=function(){const L=_f();return RU.g===GR||RU.q?L:L.filter(r=>!r.gente);};
const _c=ruCardHtml;ruCardHtml=function(r){const h=_c(r);return r.gente?h.replace('<div class="note">',`<div class="note"><b style="color:#a34a00">Ruta de la gente</b> · ${E(r.gente)}${r.dib?' · Dibujada en el mapa':''}${r.nin?' · Apta para niños':''}${r.car?' · Con carrito':''}<br>`):h;};
const _d=ruDesc;ruDesc=function(r){return r.gente?r.desc:_d(r);};
const _fi=ruFicha;ruFicha=function(r){_fi(r);if(!r.gente)return;const h=$('ruFicha').querySelector('.ruHead');if(!h)return;
  h.insertAdjacentHTML('beforeend',aviso(r,'pie'));};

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
#t-comparteruta .crT{display:grid;grid-template-columns:repeat(3,1fr);gap:8px;margin-top:10px}#t-comparteruta .crT button{display:flex;flex-direction:column;align-items:center;gap:6px;padding:14px 4px!important;border:2px solid #cfdccb!important;border-radius:14px!important;background:#f5f9f3!important;color:#1f4a22!important;font:inherit;font-size:16px!important;font-weight:800;cursor:pointer}
#t-comparteruta .crT button.on{background:#1f5a22!important;border-color:#1f5a22!important;color:#fff!important}.crT svg{width:34px;height:34px;display:block;fill:none;stroke:currentColor;stroke-width:1.8;stroke-linecap:round;stroke-linejoin:round}
.crBt2{display:flex;align-items:center;gap:12px;width:100%;box-sizing:border-box;margin:8px 0 10px;padding:14px 16px;border:0!important;border-radius:16px;background:#1f5a22!important;color:#fff!important;font:inherit;text-align:left;cursor:pointer}.crBt2 b{display:block;font-size:18px}.crBt2 small{display:block;font-size:13px}
#crMapa{width:100%;height:240px;display:block;border-radius:12px;margin-top:10px}`;document.head.appendChild(st);
$('ruN').insertAdjacentHTML('beforebegin',`<button id="crBtn" type="button" style="display:none">${ruI('sneaker-move',26)}<span><b>Comparte tu ruta</b><small>Grábala, sube el archivo o cuéntanosla.</small></span></button><button id="crVerG" class="btn" type="button" style="display:none;width:100%;margin:0 0 10px"></button>`);
$('crVerG').onclick=()=>{const g=RU.g===GR?'':GR,b=$('ruG').querySelector('[data-g="'+g+'"]');if(b)b.click();verG();};
$('ruG').addEventListener('click',()=>setTimeout(verG,0));
function verG(){const n=RU.todas.filter(r=>r.gente).length,b=$('crVerG');b.style.display=n&&ve()?'':'none';b.textContent=RU.g===GR?'Volver a todas las rutas':`Ver las rutas de la gente (${n})`;}
$('crBtn').onclick=()=>irA('pie');
function irA(g){TIPO=g;SUB=SUB||'btt';showTab('comparteruta');}
svSec('comparteruta','<div id="crBox"></div>');try{Object.assign(TITLES,{comparteruta:'🥾 Comparte tu ruta'});PVS_ESC.comparteruta='bosque';}catch(e){}
let R=null,MP=null,TIPO='',SUB='btt',SRC=null;   // SRC: el recorrido elegido, por si se cambia el tipo después
const tpA=()=>TIPO==='bici'?SUB:TIPO;
const IC={pie:'<circle cx="13" cy="4" r="2"/><path d="M13 8l-3 5 3 3v5M10 13l-3 8M13 8l2 4 3 1M10 9l-3 2-1 3"/>',bici:'<circle cx="6" cy="16" r="4"/><circle cx="18" cy="16" r="4"/><path d="M6 16l4-8h5l3 8M10 8l4 8H6M9 6h3M15 8l-1-3h3"/>',moto:'<circle cx="5" cy="17" r="3.5"/><circle cx="19" cy="17" r="3.5"/><path d="M19 17L15.500 7.500H13"/><path d="M3 10.500h5.500l2.500-1.800h4.700l1.300 3.600-3 4.700H9.500L8 13.500l-4-1z" fill="currentColor"/>'};
const icT=g=>`<svg viewBox="0 0 24 24" aria-hidden="true">${IC[g]}</svg>`;
function pantalla(){const el=$('crBox');R=null;SRC=null;
  pb({});
  if(!ve()&&!PRUEBA){el.innerHTML='<div class="card"><div class="note">Esta parte todavía no está abierta.</div></div>';return;}
  const p=PRUEBA?{apodo:'Prueba'}:window.CU&&CU.ok()?CU.perfil():null;
  if(!p){el.innerHTML=`<div class="card"><b>Para compartir una ruta necesitas una cuenta</b><div class="note" style="margin-top:6px;line-height:1.5">Es gratis: tu correo y un apodo. La ruta sale con el apodo, nunca con tu correo. Si ya tienes cuenta, entra o confirma el correo.</div><div class="row" style="margin-top:8px"><button class="btn pri" id="crCu">Ir a Mi cuenta</button></div></div>`;$('crCu').onclick=()=>CU.ir('entrar');return;}
  el.innerHTML=`${PRUEBA?'<div class="card" style="border-color:#ffb020"><b>Esto es una prueba</b><div class="note" style="margin-top:4px;line-height:1.5">Hazla como si fueras a compartir una ruta tuya, hasta el botón del final. BasatiNA no guarda ni publica nada.</div></div>':ABIERTA?'':'<div class="card" style="border-color:#ffb020"><b>En pruebas</b><div class="note" style="margin-top:4px">Ahora mismo solo la veis Pedro y Sonia.</div></div>'}
  <div class="card" id="crC1"><b style="font-size:17px">1. ¿Cómo se hace?</b><div class="crT" role="group" aria-label="Tipo de ruta">${['pie','bici','moto'].map(g=>`<button type="button" data-g="${g}">${icT(g)}${DONDE[g]==='Escapadas'?'A pie':DONDE[g]}</button>`).join('')}</div>
   <label class="cr" id="crSbL">¿Por dónde va?<select id="crSb" class="town">${['btt','gravel','carretera'].map(k=>`<option value="${k}">${{btt:'BTT, por monte y senderos',gravel:'Gravel, por pistas y caminos',carretera:'Carretera'}[k]}</option>`).join('')}</select></label>
   <div class="note" id="crTN" style="margin-top:8px;line-height:1.5"></div></div>
  <div class="card" id="crRe"><b style="font-size:17px">2. El recorrido</b><div class="note" id="crTx" style="margin-top:4px;line-height:1.5">¿De dónde la sacamos?</div>
   <div class="crO"><button type="button" id="crSa">${ruI('sneaker-move',26)}<span><b>La he grabado con BasatiNA</b><small>La eliges de tus salidas guardadas</small></span></button>
    <button type="button" id="crEl">${ruI('download-simple',26)}<span><b>Tengo el archivo</b><small>GPX o TCX, del reloj o de otra app de monte</small></span></button>
    <button type="button" id="crRc" aria-expanded="false">${ruI('sneaker-move',26)}<span><b>Solo la conozco: te la cuento</b><small>Dinos de dónde sale y por dónde va, sin mapa</small></span></button>
    <button type="button" id="crDb">${ruI('map-trifold',26)}<span><b>La dibujo en el mapa</b><small>Para quien se maneje bien con los mapas</small></span></button></div>
   <div id="crSL"></div><input type="file" id="crF" accept=".gpx,.tcx,application/gpx+xml,application/vnd.garmin.tcx+xml" style="display:none">
   <details style="margin-top:10px"><summary class="note" style="cursor:pointer;font-weight:700">¿De dónde saco el archivo?</summary><div class="note" style="margin-top:6px;line-height:1.5">Abre tu ruta en la app con la que la grabaste y busca «Exportar» o «Descargar» (suele estar en los tres puntos). Vale si es GPX o TCX. Guárdala en el móvil y vuelve aquí. Tiene que ser una ruta tuya, no una que hayas bajado de otra persona.</div></details>
   <div class="note" id="crM" role="status" style="margin-top:8px"></div><div id="crV"></div></div>
  <div class="card" id="crR" style="display:none"><b style="font-size:17px" id="crT3">3. Lo último</b>
   <label class="cr">Nombre de la ruta<input id="crN" class="town" maxlength="80" placeholder="p. ej. De Zubiri a la cantera por el robledal"></label>
   <label class="cr">Cuenta en una frase qué hay que saber<textarea id="crT" class="town" rows="3" maxlength="800" placeholder="p. ej. Se aparca junto al frontón y a mitad de camino hay una fuente."></textarea></label>
   <details id="crMas" style="margin-top:12px"><summary style="cursor:pointer;font-weight:700;font-size:14.5px;padding:6px 0">Más detalles, si quieres<span class="note" id="crDiT"></span></summary>
   <label class="cr" id="crDiL">Dificultad<select id="crDi" class="town">${DIFS.map(x=>`<option>${x}</option>`).join('')}</select></label>
   <label class="ck" id="crNiL"><input type="checkbox" id="crNi"><span><b>Apta para niños</b>: corta, sin pasos peligrosos. Saldrá también en Para los peques.</span></label>
   <label class="ck" id="crCaL"><input type="checkbox" id="crCa"><span><b>Se puede ir con carrito</b>: camino ancho y liso, sin escalones.</span></label>
   </details>
   <label class="ck"><input type="checkbox" id="crA"><span><span id="crAt">He grabado yo esta ruta</span> y dejo que BasatiNA la publique con mi apodo, <b>${E(p.apodo)}</b>. Podré quitarla cuando quiera.</span></label>
   <label class="ck"><input type="checkbox" id="crB"><span>Tengo 14 años o más y he leído la <a href="#" id="crP">política de privacidad</a>.</span></label>
   <div class="row" style="margin-top:14px"><button class="btn pri" id="crS" style="flex:1">${PRUEBA?'Terminar la prueba':'Enviar para revisar'}</button></div><div class="note" id="crMs" role="status" style="margin-top:8px"></div></div>
  <div class="card" id="crPg" style="display:none"></div>
  ${PRUEBA?'':'<div class="card"><b>Mis rutas</b><div id="crMi"><div class="note" style="margin-top:4px">Cargando…</div></div></div>'}`;
  el.querySelectorAll('.crT button').forEach(b=>b.onclick=()=>{TIPO=b.dataset.g;tipo();rehaz();});$('crSb').onchange=()=>{SUB=$('crSb').value;tipo();rehaz();};tipo();
  $('crEl').onclick=()=>{$('crSL').innerHTML='';$('crF').click();};
  $('crDb').onclick=()=>{if(window.bnDibujaRuta)bnDibujaRuta(TIPO);};
  $('crSa').onclick=()=>{const c=$('crSL');if(c.innerHTML){c.innerHTML='';return;}let S=[];try{S=JSON.parse(localStorage.getItem('bnaSalidas')||'[]');}catch(e){}
    if(!S.length){c.innerHTML='<div class="note" style="margin-top:10px;line-height:1.5">Todavía no tienes ninguna. Graba la próxima y al terminar te preguntaremos si la quieres compartir.</div><button type="button" class="btn pri" id="crGr" style="width:100%;margin-top:8px">Ir a grabar una salida</button>';$('crGr').onclick=()=>window.bnMisSalidas&&bnMisSalidas();return;}
    c.innerHTML=S.map((s,i)=>`<button type="button" class="btn" data-s="${i}" style="display:block;width:100%;text-align:left;margin-top:8px;padding:12px">${E(s.n)}<br><small class="note">${s.tipo==='dibujada'?'Dibujada '+(s.modo==='bici'?'en bici':s.modo==='moto'?'en moto':'a pie'):'Grabada'} · ${ruF((s.km||0)/1000)} km · ${new Date(s.f).toLocaleDateString('es-ES')}</small></button>`).join('');
    c.querySelectorAll('[data-s]').forEach(b=>b.onclick=()=>{c.innerHTML='';usa(S[+b.dataset.s]);});};
  $('crRc').onclick=()=>recomienda(p);porGrabar();
  $('crP').onclick=e=>{e.preventDefault();C().abre(PRIV);};
  $('crF').onchange=async()=>{const f=$('crF').files[0];if(!f)return;R=null;$('crV').innerHTML='';$('crR').style.display='none';const m=t=>{$('crM').textContent=t;};
    if(f.size>25e6){$('crF').value='';return m('❌ El archivo es demasiado grande.');}if(/\.(fit|gz|zip)$/i.test(f.name)){$('crF').value='';pb({fallo:1});return m('❌ Ese archivo es el «original» del reloj y no lo podemos leer. Tiene que ser un GPX o un TCX.');}m('Preparando la ruta…');
    try{const t=await f.text();$('crF').value='';if(await pon(t))pb({f:/\.tcx$/i.test(f.name)?'TCX':'GPX'});else pb({fallo:1});}catch(e){R=null;m('❌ '+e.message);}};
  $('crS').onclick=()=>envia(p);mias();$('crDi').onchange=diT;if(PEND){const s=PEND;PEND=null;usa(s,s._tp);}}
// la dificultad calculada, a la vista aunque el resto vaya plegado
function diT(){$('crDiT').textContent=TIPO==='moto'?'':' · Dificultad: '+$('crDi').value.toLowerCase();}
// pinta lo que cambia con el tipo elegido
function tipo(){const g=TIPO;$('crBox').querySelectorAll('.crT button').forEach(b=>{b.classList.toggle('on',b.dataset.g===g);b.setAttribute('aria-pressed',b.dataset.g===g);});
  $('crSbL').style.display=g==='bici'?'':'none';$('crSb').value=SUB;$('crRe').style.display=g?'':'none';
  $('crTN').textContent=g==='moto'?'Solo por carretera. Lo comprobamos antes de enviarla, porque ir en moto por pistas y monte está limitado. Saldrá en «En moto».':g==='bici'?'Saldrá en «En bici».':g==='pie'?'Saldrá en Escapadas, con las demás rutas a pie.':'Elige una para seguir.';
  $('crNiL').style.display=g==='moto'?'none':'';$('crCaL').style.display=g==='pie'?'':'none';$('crDiL').style.display=g==='moto'?'none':'';
  if(g==='moto')$('crNi').checked=false;if(g!=='pie')$('crCa').checked=false;}
// prepara el recorrido para el tipo elegido (y otra vez si se cambia el tipo)
let VEZ=0;
async function pon(x){const v=++VEZ,m=t=>{const e=$('crM');if(e)e.textContent=t;};SRC=x;R=null;$('crV').innerHTML='';$('crR').style.display='none';m('Preparando la ruta…');
  try{const q=await prepara(x,tpA());if(v!==VEZ||!$('crV'))return false;
    if(q.tp==='moto'){m('Mirando que vaya por carretera…');const f=await miraCarretera(dec(q.lin));if(v!==VEZ||!$('crV'))return false;
      if(f!=null&&f>fueraMax(q.km))throw new Error(`Unos ${ruF(f)} km van por pistas o caminos. En moto solo publicamos rutas por carretera. Si crees que es un error, escríbenos por el Buzón de sugerencias.`);}
    R=q;m('');ver();return true;}
  catch(e){if(v===VEZ){R=null;m('❌ '+e.message);}return false;}}
function rehaz(){if(SRC)pon(SRC);}
// coge una ruta de la propia app (sin pasar por ningún archivo)
let PEND=null;
async function usa(s,tp){const m=t=>{$('crM').textContent=t;};R=null;$('crV').innerHTML='';$('crR').style.display='none';
  if(s.tipo==='dibujada'){TIPO=s.modo==='bici'||s.modo==='moto'?s.modo:'pie';tipo();}else if(tp){TIPO=tp;tipo();}else if(!TIPO){TIPO='pie';tipo();}
  // viene de terminar de grabar: ya ha dicho cómo ha ido, así que solo queda lo último
  if(tp){if(tp!=='bici')$('crC1').style.display='none';$('crRe').querySelector('b').textContent='Tu ruta';$('crRe').querySelectorAll('.crO,details,#crTx').forEach(x=>x.style.display='none');$('crT3').textContent='Lo último';if(tp==='bici')$('crC1').querySelector('b').textContent='¿Por dónde va?';}
  if(s.recta)return m('❌ Esta ruta va en línea recta entre los puntos, sin seguir los caminos. Dibújala otra vez con conexión.');
  if(await pon(deSalida(s))){if(s.n&&!/^(Mi ruta|Salida)\b/.test(s.n)){$('crN').value=s.n.slice(0,80);$('crN').dataset.auto='';}$('crV').scrollIntoView({behavior:'smooth',block:'center'});}}
function desde(s,tp){PEND=Object.assign({},s,{_tp:tp||''});showTab('comparteruta');}
function ver(){$('crV').innerHTML=`<canvas id="crMapa"></canvas><div class="note" style="margin-top:6px;line-height:1.5">En verde, lo que se enviará. En gris, los 200 metros del principio y del final, que se quitan por si empieza en tu casa. ${R.org==='dibujada'?'':'También se han borrado las fechas y las horas.'}</div>
   <div class="crD"><div><b>${ruF(R.km)} km</b>Distancia</div><div><b>${R.up} m</b>Subida</div><div><b>${ruH(horas(R.km,R.up,R.dn,R.tp))}</b>Sin paradas</div></div>`;
  $('crR').style.display='';$('crDi').value=difDe(R.km,R.up,R.tp);diT();propon();$('crA').checked=false;$('crAt').textContent=R.org==='dibujada'?'Conozco este camino, lo he hecho '+VIA[TIPO]:'He grabado yo esta ruta';
  const T=R._todo,[a,b]=R._r;
  MP=NavMap('crMapa',(x,P)=>{const tr=(L,c,w)=>{x.strokeStyle=c;x.lineWidth=w;x.lineJoin=x.lineCap='round';x.beginPath();L.forEach((p,i)=>{const [u,v]=P(p[0],p[1]);i?x.lineTo(u,v):x.moveTo(u,v);});x.stroke();};
    tr(T,'rgba(255,255,255,.95)',7);tr(T.slice(0,a+1),'#7b8288',4);tr(T.slice(b),'#7b8288',4);tr(T.slice(a,b+1),'#1f7a2e',4);},()=>{});
  const la=T.map(p=>p[0]),lo=T.map(p=>p[1]);let i=T.length,s=90,n=-90,w=180,e=-180;while(i--){s=Math.min(s,la[i]);n=Math.max(n,la[i]);w=Math.min(w,lo[i]);e=Math.max(e,lo[i]);}
  setTimeout(()=>MP.fit(s,n,w,e),30);}
// nombre propuesto con los pueblos de la salida, la llegada y el punto más lejano. Si la persona ya ha escrito uno, no se toca
async function propon(){const q=R,el=$('crN');if(el.value&&el.value!==el.dataset.auto)return;try{await cargaPueblos();}catch(e){return;}
  if(R!==q||!$('crN')||(el.value&&el.value!==el.dataset.auto))return;
  const B=pbList(),cer=(p,mx)=>{let n='',d=mx;for(const x of B){const k=ruKm(p,[x.lat,x.lon]);if(k<d){d=k;n=x.n;}}return n.split(' / ')[0];},L=dec(q.lin),a=cer(L[0],5),b=cer(L[L.length-1],5);if(!a)return;
  let t;if(!q.circ&&b&&b!==a)t=`De ${a} a ${b}`;else{let l=L[0],d=0;for(const p of L){const k=ruKm(L[0],p);if(k>d){d=k;l=p;}}const c=cer(l,1.2);t=c&&c!==a?`${q.circ?'Circular de':'De'} ${a} ${q.circ?'por':'a'} ${c}`:`${q.circ?'Circular':'Ruta'} desde ${a}`;}
  el.value=el.dataset.auto=t.slice(0,80);}
async function envia(p){const m=t=>{$('crMs').textContent=t;},n=$('crN').value.trim().replace(/\s+/g,' '),d=$('crT').value.trim();
  if(!R)return m('❌ Elige primero la ruta.');
  if(n.length<4){m('❌ Ponle un nombre a la ruta.');$('crN').focus();return;}
  if(d.length<20){m('❌ Cuenta un poco más cómo es (20 letras o más).');$('crT').focus();return;}
  if(/@|(\d[ .-]?){9}|https?:|www\.|\d{4}[ -]?[bcdfghjklmnprstvwxyz]{3}/i.test(n+' '+d))return m('❌ Quita los correos, los teléfonos, las matrículas y los enlaces.');
  if(!$('crA').checked||!$('crB').checked)return m('❌ Marca las dos casillas para poder enviarla.');
  const moto=R.tp==='moto',nin=!moto&&$('crNi').checked,car=R.tp==='pie'&&$('crCa').checked,dif=moto?'':$('crDi').value;
  if((nin||car)&&!/^(Fácil|Moderada)$/.test(dif))return m('❌ Si es apta para niños o para carrito, la dificultad tiene que ser fácil o moderada. Está en «Más detalles».');
  if(PRUEBA)return finPrueba();
  const b=$('crS');b.disabled=true;m('Enviando…');
  try{const u=await C().cmTok(),hora=k=>({fieldPath:k,setToServerValue:'REQUEST_TIME'}),o={n,d,tp:R.tp,nin,car,dif,ap:p.apodo,lin:R.lin,pf:R.pf,km:Math.round(R.km*10)/10,up:R.up,dn:R.dn,circ:R.circ,hor:R.hor,org:R.org,autor:u.uid,estado:'pendiente'};
    await C().fsCommit([{update:{name:C().nom(COL,C().rnd(20)),fields:C().encF(o)},currentDocument:{exists:false},updateTransforms:[hora('creado')]},
      {update:{name:C().nom('limites_rg',u.uid),fields:{}},updateTransforms:[hora('ultimo')]}],u.it);
    toast('✅ ¡Gracias! Hemos recibido tu ruta');pantalla();if(!$('crM'))return;window.scrollTo(0,0);$('crM').textContent='✅ Ruta enviada. La revisamos y, si todo está bien, la publicamos.';
  }catch(e){console.log(COL,e);m('❌ No se pudo enviar. Si acabas de mandar otra, espera un minuto. Si no, revisa la conexión.');b.disabled=false;}}
function finPrueba(){const o=PB(),min=Math.max(1,Math.round((Date.now()-o.t)/6e4)),t=`Prueba de subir una ruta a BasatiNA: terminada en ${min} min. Archivo: ${o.f||'ninguno (no usé un archivo)'}. Errores por el camino: ${o.e}. Lo que más me ha costado: `;
  try{sessionStorage.removeItem('crPB');}catch(e){}
  $('crBox').innerHTML=`<div class="card"><b style="font-size:18px">Prueba terminada. ¡Gracias!</b><div class="note" style="margin-top:6px;line-height:1.5">Has tardado ${min} min. BasatiNA no ha guardado ni publicado tu ruta.</div>
   <div class="row" style="margin-top:12px"><a class="btn pri" id="crWa" style="flex:1;text-align:center;text-decoration:none" target="_blank" rel="noopener" href="https://wa.me/?text=${encodeURIComponent(t)}">Contar por WhatsApp cómo me ha ido</a></div></div>`;window.scrollTo(0,0);}
const EST={pendiente:'Esperando a que la revisemos',publicada:'Publicada',descartada:'No la hemos publicado',quitar:'La estamos quitando'};
/* ---------- «Solo la conozco: te la cuento» y «Rutas por grabar» ---------- */
let RC={};   // lo escrito, por si sale a mirar una ruta parecida y vuelve
async function recomienda(p){const c=$('crSL');if($('rcPu')){c.innerHTML='';$('crRc').setAttribute('aria-expanded','false');return;}
  R=null;SRC=null;$('crV').innerHTML='';$('crR').style.display='none';$('crM').textContent='';$('crRc').setAttribute('aria-expanded','true');
  await cargaPueblos();if(!$('crSL'))return;const B=pbList();
  c.innerHTML=`<div id="rcF" style="margin-top:12px"><label class="cr">¿De qué pueblo sale?<input id="rcPu" class="town" list="rcL" maxlength="60" autocomplete="off" placeholder="Empieza a escribir y elígelo"></label><datalist id="rcL">${B.map(x=>`<option value="${E(x.n)}"></option>`).join('')}</datalist>
   <div id="rcYa"></div>
   <label class="cr">¿Adónde va y por dónde pasa?<textarea id="rcD" class="town" rows="3" maxlength="500" placeholder="p. ej. Subimos a la ermita por la pista y bajamos por el robledal."></textarea></label>
   <label class="cr">¿Por qué la recomiendas? (si quieres)<textarea id="rcQ" class="town" rows="2" maxlength="300" placeholder="p. ej. Hay una fuente y se ve todo el valle."></textarea></label>
   <label class="ck"><input type="checkbox" id="rcA"><span>Dejo que BasatiNA la publique con mi apodo, <b>${E(p.apodo)}</b>. Podré quitarla cuando quiera.</span></label>
   <label class="ck"><input type="checkbox" id="rcB"><span>Tengo 14 años o más y he leído la <a href="#" id="rcP">política de privacidad</a>.</span></label>
   <button type="button" class="btn pri" id="rcS" style="width:100%;margin-top:14px">${PRUEBA?'Terminar la prueba':'Enviar la recomendación'}</button><div class="note" id="rcM" role="status" style="margin-top:8px"></div></div>`;
  for(const k of ['rcPu','rcD','rcQ']){$(k).value=RC[k]||'';$(k).addEventListener('input',()=>{RC[k]=$(k).value;});}
  const ya=()=>parecidas($('rcPu').value);$('rcPu').addEventListener('input',ya);ya();
  $('rcP').onclick=e=>{e.preventDefault();C().abre(PRIV);};$('rcS').onclick=()=>mandaRec(p);$('rcF').scrollIntoView({behavior:'smooth',block:'center'});}
const pueblo=t=>{const k=(t||'').trim().toLowerCase();return k?pbList().find(x=>x.n.toLowerCase()===k||x.n.toLowerCase().split(' / ').includes(k)):null;};
// las que ya están y salen de ese pueblo (a pie: son las que traen recorrido de Escapadas)
async function parecidas(t){const el=$('rcYa'),q=pueblo(t);if(!el)return;if(!q||TIPO!=='pie'){el.innerHTML='';return;}
  try{await cargaRutas();}catch(e){return;}if(!$('rcYa')||pueblo($('rcPu').value)!==q)return;
  const L=RU.todas.map(x=>[ruKm([q.lat,q.lon],x.lin[0]),x]).filter(x=>x[0]<2).sort((a,b)=>a[0]-b[0]).slice(0,8).map(x=>x[1]);
  el.innerHTML=L.length?`<div style="margin-top:10px;padding:12px;border-radius:12px;background:rgba(127,127,127,.09)"><b>¿Es alguna de estas?</b><div class="note" style="margin-top:2px">Ya están en BasatiNA. Si es una de ellas, no hace falta que la mandes.</div>${L.map((x,i)=>`<button type="button" class="btn" data-y="${i}" style="display:block;width:100%;text-align:left;margin-top:8px">${E(x.n)}<br><small class="note">${ruF(x.km)} km</small></button>`).join('')}</div>`:'';
  el.querySelectorAll('[data-y]').forEach(b=>b.onclick=()=>{const x=L[+b.dataset.y];showTab('monte');setTimeout(()=>ruFicha(x),250);});}
async function mandaRec(p){const m=t=>{$('rcM').textContent=t;},q=pueblo($('rcPu').value),d=$('rcD').value.trim(),y=$('rcQ').value.trim();
  if(!q){m('❌ Elige un pueblo de la lista.');$('rcPu').focus();return;}
  if(d.length<20){m('❌ Cuenta un poco más por dónde va (20 letras o más).');$('rcD').focus();return;}
  if(/@|(\d[ .-]?){9}|https?:|www\.|\d{4}[ -]?[bcdfghjklmnprstvwxyz]{3}/i.test(d+' '+y))return m('❌ Quita los correos, los teléfonos, las matrículas y los enlaces.');
  if(!$('rcA').checked||!$('rcB').checked)return m('❌ Marca las dos casillas para poder enviarla.');
  if(PRUEBA)return finPrueba();
  const b=$('rcS');b.disabled=true;m('Enviando…');
  try{const u=await C().cmTok(),hora=k=>({fieldPath:k,setToServerValue:'REQUEST_TIME'}),o={n:('Desde '+q.n).slice(0,80),d,y,pu:q.n,tp:tpA(),ap:p.apodo,org:'recomendada',autor:u.uid,estado:'pendiente'};
    await C().fsCommit([{update:{name:C().nom(COL,C().rnd(20)),fields:C().encF(o)},currentDocument:{exists:false},updateTransforms:[hora('creado')]},{update:{name:C().nom('limites_rg',u.uid),fields:{}},updateTransforms:[hora('ultimo')]}],u.it);
    RC={};toast('✅ ¡Gracias por la recomendación!');pantalla();if(!$('crM'))return;window.scrollTo(0,0);$('crM').textContent='✅ Recomendación enviada. La revisamos y, si todo está bien, saldrá en «Rutas por grabar».';
  }catch(e){console.log(COL,e);m('❌ No se pudo enviar. Si acabas de mandar otra, espera un minuto. Si no, revisa la conexión.');b.disabled=false;}}
async function porGrabar(){const D=await datos().catch(()=>DEF),L=(D&&D.recom)||[],el=$('crPg');if(!el)return;el.style.display=L.length?'':'none';if(!L.length)return;
  el.innerHTML=`<b style="font-size:17px">Rutas por grabar</b><div class="note" style="margin-top:4px;line-height:1.5">Nos las ha recomendado la gente y todavía no tienen mapa. Si conoces el camino, grábala y compártela al terminar.</div>${L.map((x,i)=>`<div style="padding:10px 0;border-top:1px solid var(--line);margin-top:8px"><b>${E(x.n)}</b> <span class="note">· ${E(TP[tpDe(x)].n)}</span><div style="white-space:pre-line;margin-top:4px;line-height:1.5">${E(x.d)}</div>${x.y?`<div class="note" style="white-space:pre-line;margin-top:4px">${E(x.y)}</div>`:''}<div class="note" style="margin-top:4px">Recomendada por ${E(x.ap)}</div>${adm()?`<button type="button" class="btn" data-pg="${i}" style="margin-top:6px">Quitar de la lista</button>`:''}</div>`).join('')}<button type="button" class="btn pri" id="crPgG" style="width:100%;margin-top:8px">Ir a grabar una salida</button>`;
  $('crPgG').onclick=()=>window.bnMisSalidas&&bnMisSalidas();
  el.querySelectorAll('[data-pg]').forEach(b=>b.onclick=async()=>{const x=L[+b.dataset.pg];if(!confirm('¿Quitar «'+x.n+'» de Rutas por grabar?'))return;b.disabled=true;try{await retira(x);toast('🗑️ Quitada de la lista');porGrabar();}catch(e){toast('❌ '+e.message);b.disabled=false;}});}
async function mias(){const el=$('crMi');if(!el)return;let L;
  try{const u=await C().cmTok();L=(await C().fsQuery(COL,'autor',u.uid,u.it)).sort((a,b)=>(b.creado||0)-(a.creado||0));}catch(e){el.innerHTML='<div class="note" style="margin-top:4px">Ahora no se han podido mirar.</div>';return;}
  if(!$('crMi'))return;
  if(!L.length){el.innerHTML='<div class="note" style="margin-top:4px">Todavía no has mandado ninguna.</div>';return;}
  el.innerHTML=L.map((r,i)=>`<div style="display:flex;gap:10px;align-items:center;padding:10px 0;border-top:1px solid var(--line)"><div style="flex:1;min-width:0"><b>${E(r.n)}</b>${r.org==='recomendada'?' <span class="note">(recomendada)</span>':''}<div class="note">${EST[r.estado]||''}${r.estado==='publicada'&&r.org==='recomendada'?' en «Rutas por grabar»':r.estado==='publicada'?' en '+donde(r).replace(/^En/,'«En')+(donde(r)==='Escapadas'?'':'»'):''}</div></div>${r.estado==='quitar'?'':`<button class="btn" data-q="${i}">Quitar</button>`}</div>`).join('');
  el.querySelectorAll('[data-q]').forEach(b=>b.onclick=async()=>{const r=L[+b.dataset.q],pub=r.estado==='publicada';
    if(!confirm(pub?`¿Quitar «${r.n}» de la app? Nos llega el aviso y la retiramos.`:`¿Quitar «${r.n}»?`))return;b.disabled=true;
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
// pueblos por los que pasa una ruta en moto (para el navegador y el tiempo por horas): salida, llegada y hasta 5 por el camino
async function pasos(L,pueblo){await cargaPueblos();const c=[0];for(let i=1;i<L.length;i++)c.push(c[i-1]+ruKm(L[i-1],L[i]));const T=c[c.length-1],B=pbList(),V=[{n:pueblo||'Salida',a:L[0][0],o:L[0][1]}];
  const cerca=(p,mx)=>{let m=null,d=mx;for(const x of B){const k=ruKm(p,[x.lat,x.lon]);if(k<d){d=k;m=x.n;}}return m&&[m,d];};
  for(let k=1;k<=5;k++){let m=null;for(let i=0;i<L.length;i++){if(c[i]<T*(k-.5)/6||c[i]>T*(k+.5)/6)continue;const q=cerca(L[i],m?m[1]:1);if(q)m=[q[0],q[1],L[i]];}
    if(m&&!V.some(v=>v.n===m[0]))V.push({n:m[0],a:m[2][0],o:m[2][1]});}
  const f=L[L.length-1],q=cerca(f,4);V.push({n:q?q[0]:'Final',a:f[0],o:f[1]});return V;}
// con qué se compara: a pie, las de Escapadas; en bici y en moto, las de su pantalla
const carga1=(f,k)=>new Promise(ok=>svLoad(f,k,ok));
async function otras(o){const g=TP[tpDe(o)].g;await Promise.all([cargaRutas(),datos()]);
  const G=deGrupo(g,x=>({id:'g'+x.id,n:x.n,km:+x.km,lin:dec(x.lin)}));
  if(g==='pie')return RU.todas.filter(r=>!r.gente).concat(G);
  if(g==='moto'){await carga1('ocio.js','OCIO');return (((window.OCIO||{}).moto)||[]).map(r=>({id:r.id,n:r.n,km:r.km,lin:r.line})).concat(G);}
  await carga1('bici.js','BICI');return ((((window.BICI||{}).idena||{}).btt)||[]).map((x,i)=>({id:'b'+i,n:x.a.N,lin:x.r.flat()})).filter(x=>x.lin.length>1).map(x=>Object.assign(x,{km:largo(x.lin)})).concat(G);}
// ¿es la misma que otra? (los puntos de una a menos de 60 m de la otra, y al revés)
function parecida(o,LISTA){const A=dec(o.lin),km=+o.km;let m=null;const cub=(X,Y)=>{const G=new Set(),k=(a,b)=>Math.round(a/6e-4)+'_'+Math.round(b/8e-4);Y.forEach((p,i)=>{const q=Y[i+1]||p,n=Math.max(1,Math.ceil(ruKm(p,q)/.04));for(let t=0;t<n;t++){const a=p[0]+(q[0]-p[0])*t/n,b=p[1]+(q[1]-p[1])*t/n;for(let u=-1;u<2;u++)for(let v=-1;v<2;v++)G.add(k(a+u*6e-4,b+v*8e-4));}});return X.filter(p=>G.has(k(p[0],p[1]))).length/X.length;};
  for(const r of LISTA||RU.todas){if(r.id==='g'+o.id||r.km<km*.6||r.km>km*1.7||ruKm(r.lin[0],A[0])>Math.max(3,km))continue;const c=Math.min(cub(A,r.lin),cub(r.lin,A));if(c>.75&&(!m||c>m[0]))m=[c,r.n];}return m&&m[1];}
async function publica(o){await jsEdit(PATH,DEF,G=>{G.rutas=(G.rutas||[]).filter(x=>x.id!==o.id);G.rutas.push(o);},'Ruta de la gente: '+o.n);await C().fsPatch(COL,o.id,Object.assign({estado:'publicada'},vacia),await tokA());await datos(true);CARGA=null;carga();}
async function publicaRec(o){await jsEdit(PATH,DEF,G=>{G.recom=(G.recom||[]).filter(x=>x.id!==o.id);G.recom.unshift(o);},'Ruta recomendada: '+o.n);await C().fsPatch(COL,o.id,{estado:'publicada',d:'',y:''},await tokA());await datos(true);}
async function retira(r){await jsEdit(PATH,DEF,G=>{G.rutas=(G.rutas||[]).filter(x=>x.id!==r.id);if(G.recom)G.recom=G.recom.filter(x=>x.id!==r.id);},'Ruta de la gente retirada');await C().fsDel(COL,r.id,await tokA());await datos(true);CARGA=null;carga();}
function pinta(caja,lista,hecho){if(!caja)return;
  if(!lista){caja.innerHTML='<div class="note" style="margin-top:6px">No se han podido mirar.</div>';return;}
  if(!lista.length){caja.innerHTML='<div class="note" style="margin-top:6px">No hay ninguna esperando. 👍</div>';return;}
  caja.innerHTML=lista.map((r,i)=>`<div class="sadFila" style="display:block" data-cr="${i}"><div style="font-weight:800;font-size:16px">${E(r.n)}</div>`+(r.estado==='quitar'
    ?`<div class="note"><b style="color:var(--bad)">Su autor pide quitarla.</b></div><div class="row" style="margin-top:6px"><button class="btn pri" data-a="ret">Quitarla de la app</button></div></div>`
    :r.org==='recomendada'?`<div class="note"><b>Recomendada, sin mapa</b> · ${E(TP[tpDe(r)].n)} · de ${E(r.ap)}</div><div class="note">Si la publicas, sale en «Rutas por grabar». Puedes corregir el texto antes.</div><textarea data-k="d" class="town" rows="4" maxlength="500" style="width:100%;box-sizing:border-box;margin-top:6px;font:inherit">${E(r.d)}</textarea><textarea data-k="y" class="town" rows="2" maxlength="300" style="width:100%;box-sizing:border-box;margin-top:6px;font:inherit">${E(r.y||'')}</textarea><div class="row" style="gap:6px;margin-top:8px;flex-wrap:wrap"><button class="btn pri" data-a="rok">Publicar</button><button class="btn" data-a="rno">Descartar</button></div></div>`
    :`<div class="note"><b>${E(TP[tpDe(r)].n)}</b>${r.nin?' · <b>apta para niños</b>':''}${r.car?' · <b>con carrito</b>':''}</div><div class="note">De ${E(r.ap)} · ${ruF(r.km)} km · sube ${r.up} m${r.dif?' · '+E(r.dif):''}${r.circ?' · circular':''}</div><div class="note" style="white-space:pre-line;margin-top:4px">${E(r.d)}</div>
     <div class="note" data-p style="margin-top:4px"></div>${r.org==='dibujada'?'<div class="note" style="margin-top:4px"><b style="color:var(--bad)">Dibujada en el mapa.</b> Dice que la ha hecho ${VIA[TP[tpDe(r)].g]}, pero no hay grabación: mira que sea un camino de verdad.</div>':r.hor?'':'<div class="note" style="margin-top:4px"><b style="color:var(--bad)">Ojo:</b> el archivo no traía horas. Puede estar dibujado o bajado de otra web: pregunta antes de publicar.</div>'}
     ${r.nin&&(+r.km>(TP[tpDe(r)].g==='bici'?20:8)||+r.up>300)?'<div class="note" style="margin-top:4px"><b style="color:var(--bad)">Mira bien lo de los niños:</b> es larga o sube bastante.</div>':''}${r.tp==='moto'?'<div class="note" data-mo style="margin-top:4px">Mirando si va por carretera…</div>':''}
     <div class="row" style="gap:6px;margin-top:8px;flex-wrap:wrap"><button class="btn" data-a="ver">Ver el mapa y la ficha</button><button class="btn pri" data-a="ed">Revisar y publicar</button><button class="btn" data-a="no">Descartar</button></div><div data-f></div></div>`)).join('');
  caja.querySelectorAll('[data-cr]').forEach(F=>{const r=lista[+F.dataset.cr],q=a=>F.querySelector(`[data-a="${a}"]`);
    if(q('ret')){q('ret').onclick=async()=>{q('ret').disabled=true;try{await retira(r);toast('🗑️ Ruta retirada');hecho();}catch(e){toast('❌ '+e.message);q('ret').disabled=false;}};return;}
    if(r.org==='recomendada'){const k=a=>F.querySelector(`[data-k="${a}"]`).value.trim();
      q('rok').onclick=async()=>{if(k('d').length<5)return toast('❌ Falta contar por dónde va');q('rok').disabled=true;try{await publicaRec({id:r.id,n:r.n,d:k('d'),y:k('y'),pu:r.pu,tp:tpDe(r),ap:r.ap});toast('✅ Publicada en «Rutas por grabar»');hecho();}catch(e){toast('❌ '+e.message);q('rok').disabled=false;}};
      q('rno').onclick=async()=>{if(!confirm('¿Descartar «'+r.n+'»?'))return;q('rno').disabled=true;try{await C().fsPatch(COL,r.id,{estado:'descartada',d:'',y:''},await tokA());toast('🗑️ Descartada');}catch(e){toast('❌ '+e.message);}hecho();};return;}
    let S={};if(r.tp==='moto')miraCarretera(dec(r.lin)).catch(()=>null).then(f=>{const e=F.querySelector('[data-mo]');if(e)e.innerHTML=f==null?'<b style="color:var(--bad)">No se ha podido comprobar que vaya por carretera.</b> Míralo en el mapa.':f>fueraMax(+r.km)?`<b style="color:var(--bad)">Unos ${ruF(f)} km van por pistas o caminos.</b> En moto no se puede publicar así.`:'Va toda por carretera.';});
    const listo=Promise.all([sitio(r),otras(r)]).then(([s,O])=>{S=s;const k=parecida(r,O);F.querySelector('[data-p]').innerHTML=`Sale cerca de ${E(s.pueblo)} (${E(s.zona)}).`+(k?` <b style="color:var(--bad)">Es casi igual que «${E(k)}», que ya está.</b>`:'');}).catch(()=>{});
    q('ver').onclick=async()=>{await listo;const o=Object.assign({},r,S),g=TP[tpDe(r)].g;if(g!=='pie'){if(g==='moto')o.via=await pasos(dec(r.lin),S.pueblo);const t=(g==='moto'?aMoto:aBici)(o);t._prev=1;ocAbre(g,t.id,t);return;}const t=aRuta(o);t._prev=1;showTab('monte');setTimeout(()=>ruFicha(t),250);};
    q('no').onclick=async()=>{if(!confirm('¿Descartar «'+r.n+'»? No se publicará y se borra el recorrido.'))return;q('no').disabled=true;try{await C().fsPatch(COL,r.id,Object.assign({estado:'descartada'},vacia),await tokA());toast('🗑️ Ruta descartada');}catch(e){toast('❌ '+e.message);}hecho();};
    q('ed').onclick=async()=>{const D=F.querySelector('[data-f]');if(D.innerHTML){D.innerHTML='';return;}await listo;
      const w='style="width:100%;box-sizing:border-box;margin-top:4px;font:inherit"',l='class="note" style="display:block;margin-top:10px"',sel=(k,v,O)=>`<select data-k="${k}" class="town" ${w}>${O.map(x=>`<option${x===v?' selected':''}>${E(x)}</option>`).join('')}</select>`;
      D.innerHTML=`<label ${l}>Nombre<input data-k="n" class="town" maxlength="80" value="${E(r.n)}" ${w}></label><label ${l}>Tipo<select data-k="tp" class="town" ${w}>${Object.keys(TP).map(k=>`<option value="${k}"${k===tpDe(r)?' selected':''}>${E(TP[k].n)}</option>`).join('')}</select></label><label ${l}>Dificultad (en moto no sale)${sel('dif',r.dif||difDe(+r.km,+r.up,'carretera'),DIFS)}</label><label ${l}>Pueblo de salida<input data-k="pueblo" class="town" maxlength="60" value="${E(S.pueblo||'')}" ${w}></label><label ${l}>Zona${sel('zona',S.zona,RU_ZON)}</label>
       <label ${l}>Descripción<textarea data-k="d" class="town" rows="5" maxlength="800" ${w}>${E(r.d)}</textarea></label>
       <label ${l}><input type="checkbox" data-c="nin"${r.nin?' checked':''}> Apta para niños</label><label ${l}><input type="checkbox" data-c="car"${r.car?' checked':''}> Se puede ir con carrito (solo a pie)</label>
       <div class="note" style="margin-top:8px;line-height:1.5">Antes de publicar, mira en el mapa que no cruce fincas cerradas ni sitios peligrosos.</div><div class="row" style="margin-top:8px"><button class="btn pri" data-a="ok" style="flex:1">Publicar</button></div><div class="note" data-m></div>`;
      q('ok').onclick=async()=>{const o={id:r.id,ap:r.ap,km:r.km,up:r.up,dn:r.dn,circ:!!r.circ,org:r.org||'archivo',t:hoyYmd(),lin:r.lin,pf:r.pf},m=t=>{D.querySelector('[data-m]').textContent=t;};D.querySelectorAll('[data-k]').forEach(x=>o[x.dataset.k]=x.value.trim());const g=TP[tpDe(o)].g;D.querySelectorAll('[data-c]').forEach(x=>o[x.dataset.c]=x.checked);if(g==='moto'){o.dif='';o.nin=false;}if(g!=='pie')o.car=false;
        if(o.n.length<4||!o.pueblo||o.d.length<10)return m('❌ Rellena el nombre, el pueblo y la descripción.');q('ok').disabled=true;m('Publicando…');
        try{if(g==='moto'){const f=await miraCarretera(dec(o.lin));if(f!=null&&f>fueraMax(+o.km))throw new Error(`Unos ${ruF(f)} km van por pistas o caminos: en moto no se puede publicar.`);if(f==null&&!confirm('No se ha podido comprobar que vaya toda por carretera. ¿Lo has mirado tú en el mapa y la publico?'))throw new Error('Sin publicar.');o.via=await pasos(dec(o.lin),o.pueblo);}
          await publica(o);toast('✅ Publicada en '+donde(o));hecho();}catch(e){m('❌ '+e.message);q('ok').disabled=false;}};};});}
window.CRX={abierta:ABIERTA,ve,desde,pendientes,pinta,irA,datos,aviso,peques,abre:abreRuta,bici:()=>deGrupo('bici',aBici),moto:()=>deGrupo('moto',aMoto),_t:{fueraDeCarretera,trozos,cod6,pasos,otras,cod,dec,leeGpx,recorta,prepara,aRuta,parecida}};
svHook('comparteruta',pantalla);
if(PRUEBA)addEventListener('load',()=>setTimeout(()=>showTab('comparteruta'),300));
// el mismo botón, en «En bici» y «En moto»
[['pedalea','bici','en bici'],['moto','moto','en moto']].forEach(([t,g,x])=>{const s=$('t-'+t),c=s&&s.querySelector('.card');if(!c)return;const b=document.createElement('button');b.type='button';b.className='crBt2';b.id='crBt-'+g;b.style.display='none';
  b.innerHTML=`${icT(g).replace('<svg ','<svg width="30" height="30" style="flex:none;fill:none;stroke:currentColor;stroke-width:1.8;stroke-linecap:round;stroke-linejoin:round" ')}<span><b>Comparte tu ruta ${x}</b><small>Dibújala en el mapa o sube un archivo.</small></span>`;b.onclick=()=>irA(g);c.after(b);
  svHook(t,()=>{b.style.display=ve()?'':'none';b.style.setProperty('background','#1f5a22','important');b.style.setProperty('backdrop-filter','none','important');});});
// 28 dic. 2026 (Pedro no lo encontraba debajo de los filtros): arriba del todo, encima de «Dibuja tu ruta», y en verde
function boton(){const b=$('crBtn'),l=$('ruLista');if(l&&l.firstElementChild!==b)l.prepend(b);b.style.display=ve()?'':'none';b.style.setProperty('background','#1f5a22','important');b.style.setProperty('backdrop-filter','none','important');}
svHook('monte',()=>{boton();setTimeout(boton,2500);let n=0;const t=setInterval(()=>{if(RU.todas.length||++n>40){clearInterval(t);carga();}},150);});
})();
