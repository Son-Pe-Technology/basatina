/* =====================================================================
   🗺️ NAVARRA HORA A HORA + 📅 ¿DÓNDE HARÁ MEJOR TIEMPO? (5 dic. 2026) — se carga el último
   Al final de El tiempo, tres tarjetas con la previsión de ~130 puntos de toda Navarra (uno cada ~9 km, con su altitud):
   1. Mapa animado de las próximas 72 horas: temperatura, lluvia, nieve o viento pintados como un manto de color
      sobre el mapa del IGN (se puede mover y ampliar), con ▶ para verlo correr y los valores en los pueblos grandes.
   2. «¿Dónde hará mejor tiempo?»: las comarcas de Navarra ordenadas de mejor a peor para hoy, mañana y pasado
      (horas de día, de 10 a 19 h): sol, lluvia, temperatura y viento.
   3. «Lo más destacado»: dónde helará más, dónde puede nevar, las rachas más fuertes y la lluvia más abundante.
   Los datos los prepara cada 3 horas el robot tools/tiempo_mapa.py (tiempo-mapa.yml) en la rama «tiempo-mapa».
   Los móviles solo descargan ese archivo (~60 KB comprimido): no gastan consultas de Open‑Meteo.
   ===================================================================== */
(function(){
const $=id=>document.getElementById(id);
const sec=$('t-tiempo');if(!sec||typeof NavMap!=='function')return;
const URL_J='https://raw.githubusercontent.com/Son-Pe-Technology/basatina/tiempo-mapa/tiempo.json';
const E=s=>String(s==null?'':s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const F=(v,d=0)=>(v==null||isNaN(v))?'—':Number(v).toLocaleString('es-ES',{minimumFractionDigits:d,maximumFractionDigits:d});
const DS=['domingo','lunes','martes','miércoles','jueves','viernes','sábado'];
const ico=(c,h)=>typeof wxIcon==='function'?wxIcon(c,h==null?12:h):'';

const st=document.createElement('style');st.textContent=`
#tmCard .tmBar{display:flex;gap:5px;flex-wrap:wrap;margin:6px 0}#tmCard .tmBar .btn{padding:6px 10px}#tmCard .tmBar .btn.on{background:#2e7d32;color:#fff;border-color:#2e7d32}
#tmCard .tmT{display:flex;align-items:center;gap:8px;margin-top:6px}#tmCard .tmT input{flex:1}#tmCard .tmT b{min-width:112px;text-align:right;font-size:14px}
#tmCard .tmLeg{display:flex;align-items:center;gap:6px;font-size:12px;margin-top:4px}#tmCard .tmLeg i{flex:1;height:9px;border-radius:5px}
#tmMejor .tmD{display:flex;gap:6px;flex-wrap:wrap;margin:6px 0}#tmMejor .tmD .btn.on{background:#2e7d32;color:#fff;border-color:#2e7d32}
#tmMejor .tmZ{display:grid;grid-template-columns:26px 1fr auto;gap:8px;align-items:center;padding:7px 2px;border-bottom:1px solid rgba(127,127,127,.15)}
#tmMejor .tmZ .n{font-weight:700}#tmMejor .tmZ .s{font-size:12.5px;opacity:.75}#tmMejor .tmZ .v{text-align:right;font-size:13px;white-space:nowrap}
#tmMejor .tmF{padding:8px 10px;border-radius:10px;background:rgba(46,125,50,.09);margin:6px 0;line-height:1.45}
#tmDest .st{gap:10px}#tmDest .st span{text-align:right}`;
document.head.appendChild(st);

/* ---------- comarcas (cada punto va a la más cercana) ---------- */
const ZONAS=[['Pirineo (Roncal y Salazar)',42.86,-1.00],['Baztan y Bidasoa',43.17,-1.62],['Sakana y Aralar',42.92,-2.05],
  ['Ultzama, Esteribar y Auritz',43.00,-1.50],['Pamplona y Cuenca',42.81,-1.64],['Prepirineo (Aoiz, Lumbier, Sangüesa)',42.67,-1.25],
  ['Tierra Estella',42.64,-2.08],['Zona Media (Tafalla, Olite)',42.49,-1.68],['Ribera Alta (Peralta, Lodosa)',42.30,-1.85],['Ribera (Tudela, Bardenas)',42.08,-1.58]];
const zonaDe=(la,lo)=>{let b=0,bd=1e9;ZONAS.forEach((z,i)=>{const d=(la-z[1])**2+((lo-z[2])*.74)**2;if(d<bd){bd=d;b=i;}});return b;};

/* ---------- datos ---------- */
let J=null,JT=0;
async function datos(){if(J&&Date.now()-JT<20*60e3)return J;
  try{const j=await casaDatos('tiempo',URL_J,3.5*3600);if(!j)throw 0;   // si GitHub va tarde, del HP (casa-datos.js)
    
    const vi={};j.v.forEach((k,i)=>vi[k]=4+i);j.P=j.p.map(f=>{const o={n:f[0],la:f[1],lo:f[2],alt:f[3],z:zonaDe(f[1],f[2])};j.v.forEach(k=>o[k]=f[vi[k]]);return o;});
    j.T0=new Date(j.t0);J=j;JT=Date.now();}catch(e){}
  return J;}
const horaDe=k=>new Date(+J.T0+k*36e5);

/* ---------- 1. mapa animado ---------- */
const CAPAS={t:['🌡️ Temperatura'],mm:['🌧️ Lluvia'],sn:['❄️ Nieve'],ws:['💨 Viento']};
let CAPA='t',H=0,MAPA=null,RJ=null,PLAY=0,IMG=null,IMGK='';
const PAL={t:[[-8,[90,40,160]],[-2,[60,90,210]],[2,[70,160,230]],[7,[90,200,190]],[12,[150,215,120]],[17,[240,220,90]],[22,[250,170,60]],[28,[235,90,50]],[35,[170,20,40]]],
  mm:[[0.1,[160,210,250]],[0.5,[80,160,240]],[2,[30,90,220]],[5,[110,40,200]],[10,[200,40,160]]],
  sn:[[0.1,[225,235,255]],[1,[180,200,255]],[3,[150,130,240]],[6,[200,90,220]]],
  ws:[[5,[150,200,170]],[15,[120,200,90]],[30,[240,210,60]],[45,[245,140,40]],[60,[220,50,40]],[80,[140,20,90]]]};
function color(c,v){const P=PAL[c];if(v==null)return null;if(c!=='t'&&v<P[0][0])return null;
  if(v<=P[0][0])return P[0][1];for(let i=1;i<P.length;i++)if(v<=P[i][0]){const f=(v-P[i-1][0])/(P[i][0]-P[i-1][0]),a=P[i-1][1],b=P[i][1];return a.map((x,k)=>Math.round(x+(b[k]-x)*f));}return P[P.length-1][1];}
const valor=(p,c,k)=>c==='mm'?p.mm[k]/10:c==='sn'?p.sn[k]/10:c==='ws'?Math.max(p.ws[k]||0,(p.wg[k]||0)*.7):p.t[k];
// rejilla fija sobre Navarra: para cada celda, sus 6 puntos más cercanos y su peso (se calcula una vez)
const NBX={w:-2.55,e:-0.70,s:41.88,n:43.36},GW=110,GH=112;let REJ=null;
function rejilla(){if(REJ)return REJ;const P=J.P,R=[];
  for(let j=0;j<GH;j++)for(let i=0;i<GW;i++){const la=NBX.n-(NBX.n-NBX.s)*(j+.5)/GH,lo=NBX.w+(NBX.e-NBX.w)*(i+.5)/GW;
    const d=P.map((p,k)=>[k,Math.hypot(p.la-la,(p.lo-lo)*.74)]).sort((a,b)=>a[1]-b[1]).slice(0,6);
    if(d[0][1]>0.07){R.push(null);continue;}            // a más de ~8 km de cualquier punto: fuera de Navarra
    const w=d.map(([k,x])=>[k,1/Math.max(x,.004)**2]),s=w.reduce((a,b)=>a+b[1],0);R.push(w.map(([k,x])=>[k,x/s]));}
  return REJ=R;}
function manto(){const k=CAPA+H;if(IMG&&IMGK===k)return IMG;const R=rejilla(),P=J.P,cv=IMG||document.createElement('canvas');cv.width=GW;cv.height=GH;
  const x=cv.getContext('2d'),im=x.createImageData(GW,GH),V=P.map(p=>valor(p,CAPA,H));
  R.forEach((w,i)=>{if(!w)return;let v=0;for(const [k,f] of w)v+=(V[k]||0)*f;const c=color(CAPA,v);if(!c)return;im.data.set([c[0],c[1],c[2],CAPA==='t'?150:CAPA==='ws'?140:185],i*4);});
  x.putImageData(im,0,0);IMG=cv;IMGK=k;return cv;}
const GRANDES=['Pamplona','Tudela','Estella','Tafalla','Sangüesa','Alsasua','Elizondo','Lekunberri','Aoiz','Isaba','Ochagavía','Bera','Leitza','Viana','Olite','Peralta','Corella','Lodosa','Burguete','Lumbier','Caparroso','Irurtzun','Zubiri','Doneztebe'];
function dibuja(x,P,b,M){if(!J)return;const cv=manto(),[x0,y0]=P(NBX.n,NBX.w),[x1,y1]=P(NBX.s,NBX.e);x.imageSmoothingEnabled=true;x.imageSmoothingQuality='high';x.save();x.filter='blur('+Math.max(1,Math.round((x1-x0)/GW*.8))+'px)';x.drawImage(cv,x0,y0,x1-x0,y1-y0);x.restore();
  const zoom=(b.e-b.w)<1.2,usados=[];x.textAlign='center';x.textBaseline='middle';
  J.P.forEach(p=>{if(!zoom&&!GRANDES.includes(p.n))return;const [px,py]=P(p.la,p.lo);if(px<-20||py<-20||px>b.W+20||py>b.H+20)return;if(usados.some(([a,c])=>Math.abs(a-px)<34&&Math.abs(c-py)<20))return;usados.push([px,py]);
    let t;if(CAPA==='t')t=Math.round(p.t[H])+'°';else if(CAPA==='mm'){const v=p.mm[H]/10;t=v>=0.1?F(v,v<10?1:0):'';}else if(CAPA==='sn'){const v=p.sn[H]/10;t=v>=0.1?F(v,1)+' cm':'';}else t=Math.round(p.ws[H])+'';
    if(CAPA==='ws'){x.save();x.translate(px,py-9);x.rotate((p.wd[H]+180)*Math.PI/180);x.fillStyle='#263238';x.beginPath();x.moveTo(0,-7);x.lineTo(5,4);x.lineTo(0,1);x.lineTo(-5,4);x.closePath();x.fill();x.restore();}
    if(!t&&CAPA!=='t'){if(GRANDES.includes(p.n)&&(CAPA==='mm'||CAPA==='sn')){x.font='12px system-ui';x.fillText(wxIcon(p.wc[H],horaDe(H).getHours(),1),px,py);}return;}
    x.font='bold 11.5px system-ui';const w=x.measureText(t).width+8;x.fillStyle='rgba(255,255,255,.88)';x.beginPath();x.roundRect?x.roundRect(px-w/2,py+(CAPA==='ws'?2:-8),w,16,8):x.rect(px-w/2,py-8,w,16);x.fill();
    x.fillStyle='#1d2b36';x.fillText(t,px,py+(CAPA==='ws'?10:0));});
  x.textAlign='start';x.textBaseline='alphabetic';}
function etiqueta(){const d=horaDe(H),hoy=new Date();hoy.setHours(0,0,0,0);const dd=Math.round((new Date(d).setHours(0,0,0,0)-hoy)/864e5);
  return (dd===0?'Hoy':dd===1?'Mañana':DS[d.getDay()][0].toUpperCase()+DS[d.getDay()].slice(1))+' '+String(d.getHours()).padStart(2,'0')+':00';}
function leyenda(){const P=PAL[CAPA],u={t:'°C',mm:'mm/h',sn:'cm/h',ws:'km/h'}[CAPA];
  $('tmLeg').innerHTML=`<span>${P[0][0]}</span><i style="background:linear-gradient(90deg,${P.map(p=>`rgb(${p[1]})`).join(',')})"></i><span>${P[P.length-1][0]}+ ${u}</span>`;}
function pinta(){if(!MAPA)return;$('tmHv').textContent=etiqueta();leyenda();MAPA.draw();}
function jugar(){if(PLAY){clearInterval(PLAY);PLAY=0;$('tmPlay').textContent='▶';return;}$('tmPlay').textContent='⏸';
  PLAY=setInterval(()=>{H=(H+1)%J.horas;$('tmH').value=H;pinta();if(!document.body.contains($('tmc'))||!sec.classList.contains('on')){clearInterval(PLAY);PLAY=0;}},700);}

/* ---------- 2. ¿dónde hará mejor tiempo? ---------- */
let DIA=null;
function resumenDia(dIdx){const base=new Date(J.T0);base.setHours(0,0,0,0);const d0=new Date(+base+dIdx*864e5);
  const ks=[];for(let k=0;k<J.horas;k++){const h=horaDe(k);if(h>=new Date(+d0+10*36e5)&&h<new Date(+d0+19*36e5)&&h>=new Date(Date.now()-36e5))ks.push(k);}
  if(ks.length<3)return null;
  const Z=ZONAS.map((z,i)=>{const P=J.P.filter(p=>p.z===i);if(!P.length)return null;const m=(f)=>P.reduce((s,p)=>s+ks.reduce((q,k)=>q+f(p,k),0)/ks.length,0)/P.length;
    const sol=m((p,k)=>p.wc[k]<=2?1:p.wc[k]===3?.3:0),mm=P.reduce((s,p)=>s+ks.reduce((q,k)=>q+p.mm[k]/10,0),0)/P.length,pp=m((p,k)=>p.pp[k]||0),
      t=m((p,k)=>p.t[k]),tx=Math.max(...P.map(p=>Math.max(...ks.map(k=>p.t[k])))),vto=m((p,k)=>p.ws[k]),rach=Math.max(...P.map(p=>Math.max(...ks.map(k=>p.wg[k]||0)))),
      sn=P.reduce((s,p)=>s+ks.reduce((q,k)=>q+p.sn[k]/10,0),0)/P.length;
    const nota=100-mm*6-pp*.35+sol*30-Math.max(0,12-t)*1.6-Math.max(0,t-28)*2.5-Math.max(0,vto-20)*1.2-sn*8;
    const cod=P[0].wc[ks[Math.floor(ks.length/2)]],moda={};P.forEach(p=>ks.forEach(k=>{const c=p.wc[k];moda[c]=(moda[c]||0)+1;}));
    const c=+Object.keys(moda).sort((a,b)=>moda[b]-moda[a])[0];
    return {i,n:z[0],nota,sol,mm,pp,t,tx,vto,rach,sn,ico:ico(isNaN(c)?cod:c,13)};}).filter(Boolean).sort((a,b)=>b.nota-a.nota);
  return {d0,Z};}
function pintaMejor(){const el=$('tmMejorL');if(!el||!J)return;const R=resumenDia(DIA);if(!R){el.innerHTML='<div class="note">Sin datos para ese día.</div>';return;}
  const Z=R.Z,best=Z[0],peor=Z[Z.length-1],dn=DIA===0?'Hoy':DIA===1?'Mañana':'El '+DS[R.d0.getDay()];
  const txt=z=>z.sn>=0.3?`nieve (${F(z.sn,1)} cm)`:z.mm>=1?`lluvia (${F(z.mm,z.mm<10?1:0)} mm)`:z.sol>=.6?'sol':z.sol>=.3?'sol y nubes':'nublado';
  el.innerHTML=`<div class="tmF">${dn}, lo mejor en <b>${E(best.n)}</b>: ${txt(best)}, hasta ${F(best.tx)}°.${peor.nota<best.nota-15?` Lo peor, <b>${E(peor.n)}</b>: ${txt(peor)}${peor.rach>=50?`, rachas de ${F(peor.rach)} km/h`:''}.`:' Tiempo parecido en toda Navarra.'}</div>`+
    Z.map((z,k)=>`<div class="tmZ"><span style="font-size:20px">${z.ico}</span><div><div class="n">${k===0?'🥇 ':''}${E(z.n)}</div><div class="s">${txt(z)}${z.pp>=30?` · prob. ${F(z.pp)} %`:''}${z.rach>=45?` · rachas ${F(z.rach)} km/h`:''}</div></div>
      <div class="v"><b>${F(z.tx)}°</b><br><span class="s">${z.mm>=0.2?'💧 '+F(z.mm,1)+' mm':'seco'}</span></div></div>`).join('')+
    '<div class="note" style="margin-top:6px">De 10 a 19 h. Se ordena por sol, lluvia, temperatura agradable y viento.</div>';}

/* ---------- 3. lo más destacado ---------- */
function pintaDest(){const el=$('tmDestL');if(!el||!J)return;const P=J.P,L=[],n=J.horas;let tmin=[99],gust=[0],nieve={},lluvia=[0],tmax=[-99];
  P.forEach(p=>{for(let k=0;k<n;k++){if(p.t[k]<tmin[0])tmin=[p.t[k],p,k];if(p.t[k]>tmax[0])tmax=[p.t[k],p,k];if((p.wg[k]||0)>gust[0])gust=[p.wg[k],p,k];if(p.sn[k]>0)nieve[p.n]=(nieve[p.n]||0)+p.sn[k]/10;}
    const tot=p.mm.reduce((a,b)=>a+b,0)/10;if(tot>lluvia[0])lluvia=[tot,p];});
  const cu=k=>{const d=horaDe(k),hoy=new Date();hoy.setHours(0,0,0,0);const dd=Math.round((new Date(d).setHours(0,0,0,0)-hoy)/864e5);return (dd===0?'hoy':dd===1?'mañana':'el '+DS[d.getDay()])+' a las '+d.getHours()+':00';};
  if(tmin[1])L.push(['🥶 Lo más frío',`${F(tmin[0])}° en ${E(tmin[1].n)} (${F(tmin[1].alt)} m), ${cu(tmin[2])}`]);
  if(tmin[0]<=0){const hel=new Set(P.filter(p=>p.t.some(v=>v<=0)).map(p=>p.z));L.push(['🧊 Heladas',`en ${hel.size} de ${ZONAS.length} comarcas`]);}
  if(tmax[1])L.push(['🌡️ Lo más caluroso',`${F(tmax[0])}° en ${E(tmax[1].n)}, ${cu(tmax[2])}`]);
  const nv=Object.entries(nieve).sort((a,b)=>b[1]-a[1]);if(nv.length)L.push(['❄️ Puede nevar',`en ${nv.length} sitios; más en ${nv.slice(0,3).map(([k,v])=>E(k)+' ('+F(v,1)+' cm)').join(', ')}`]);
  if(lluvia[0]>=1)L.push(['🌧️ Más lluvia (3 días)',`${F(lluvia[0],lluvia[0]<10?1:0)} mm en ${E(lluvia[1].n)}`]);
  if(gust[0]>=40)L.push(['💨 Racha más fuerte',`${F(gust[0])} km/h en ${E(gust[1].n)}, ${cu(gust[2])}`]);
  el.innerHTML=L.map(([a,b])=>`<div class="st"><b>${a}</b><span>${b}</span></div>`).join('')||'<div class="note">Nada especial: tiempo tranquilo los próximos días.</div>';}

/* ---------- montaje ----------
   8 dic. 2026 (Pedro): «¿Dónde hará mejor tiempo?» quitado; el mapa «Navarra hora a hora» se va a su propia pantalla
   (horahora), que se abre desde «Radar y satélite» con el desplegable «Mapa». «Lo más destacado» sigue en El tiempo. */
const HH=typeof svSec==='function'?svSec('horahora',''):null;
try{TITLES.horahora='🗺️ Navarra hora a hora';if(typeof PVS_ESC!=='undefined'&&PVS_ESC.radar)PVS_ESC.horahora=PVS_ESC.radar;}catch(e){}
let MONTADO=false,J0=null;
async function monta(){if(MONTADO)return;MONTADO=true;
  const div=document.createElement('div');div.innerHTML=`<div class="card" id="tmDest"><b>📌 Lo más destacado de los próximos 3 días</b><div id="tmDestL" class="note">Cargando…</div></div>`;
  sec.append(...div.children);
  if(HH){HH.insertAdjacentHTML('beforeend',`<div class="card" id="tmCard"><b>🗺️ Navarra hora a hora</b><div class="note">Las próximas 72 horas en toda Navarra. Mueve y amplía el mapa; ▶ para verlo correr.</div>
      <div class="tmBar" id="tmBar">${Object.keys(CAPAS).map(k=>`<button class="btn${k===CAPA?' on':''}" data-c="${k}">${CAPAS[k][0]}</button>`).join('')}</div>
      <canvas id="tmc" class="amMap" style="height:380px"></canvas>
      <div class="tmT"><button class="btn" id="tmPlay" style="min-width:44px">▶</button><input type="range" id="tmH" min="0" max="71" value="0"><b id="tmHv"></b></div><div class="tmLeg" id="tmLeg"></div>
      <div class="note" id="tmInfo" style="margin-top:4px">Cargando…</div></div>`);}
  const j=await datos();if(!j){$('tmDestL').textContent='La previsión de toda Navarra no está disponible ahora. Vuelve a probar en un rato.';if($('tmInfo'))$('tmInfo').textContent='El mapa no está disponible ahora. Vuelve a probar en un rato.';return;}
  J0=j;
  // la primera hora del mapa: la actual
  H=Math.max(0,Math.min(j.horas-1,Math.floor((Date.now()-j.T0)/36e5)));
  if($('tmH')){$('tmH').max=j.horas-1;$('tmH').value=H;
    const gen=new Date(j.gen*1000);$('tmInfo').textContent=`Previsión de Open‑Meteo (AROME, ICON, ECMWF) en ${j.P.length} puntos, actualizada a las ${String(gen.getHours()).padStart(2,'0')}:${String(gen.getMinutes()).padStart(2,'0')}.`;
    $('tmBar').querySelectorAll('button').forEach(b=>b.onclick=()=>{CAPA=b.dataset.c;$('tmBar').querySelectorAll('button').forEach(x=>x.classList.toggle('on',x===b));pinta();});
    $('tmH').oninput=()=>{H=+$('tmH').value;pinta();};$('tmPlay').onclick=jugar;}
  pintaDest();mapa();}
// el mapa se monta cuando su pantalla se ve (con la pantalla escondida el mapa saldría de ancho 0)
function mapa(){if(!J0||!HH||!HH.classList.contains('on')||!$('tmc'))return;
  if(!MAPA){MAPA=NavMap('tmc',dibuja,()=>{});setTimeout(()=>{MAPA.fit(41.9,43.33,-2.5,-0.75);pinta();},40);}
  else setTimeout(()=>{MAPA.draw();if(MAPA.base)MAPA.base();pinta();},40);}
if(typeof showTab==='function'){const _st=showTab;showTab=function(t){const r=_st.apply(this,arguments);
  if(t==='tiempo'||t==='horahora')setTimeout(()=>monta().then(mapa).catch(()=>{}),300);return r;};}
if(sec.classList.contains('on'))monta();
})();
