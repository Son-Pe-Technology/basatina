/* =====================================================================
   🚵 RUTAS EN BICI CON MÁS DATOS (5 dic. 2026)
   Se engancha a la ficha de cada ruta de NA Pedalea (ocio-ui.js → peFicha llama a window.btPlus(r, mapa)).
   Añade:
   · Perfil de altitud de la ruta (Open‑Meteo Elevation, modelo de 90 m) con las rampas en colores y el punto más alto.
   · El tiempo EN LA RUTA para el día y la hora que elijas: en la salida y arriba del todo (con su altitud),
     durante las horas que vas a estar pedaleando; luz del día; viento de cara; barro por la lluvia de los últimos días.
   · La mejor hora para salir ese día.
   · «Cómo prepararte»: ropa, agua, comida, luces, neumáticos… sacado de esa previsión.
   · En el mapa: kilómetros, fuentes, aseos, talleres y puntos peligrosos que hay a menos de 150 m de la ruta.
   Todo se calcula en el móvil; no hace falta clave ni servidor.
   ===================================================================== */
(function(){
const $=id=>document.getElementById(id);
const E=s=>String(s==null?'':s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const F=(v,d=0)=>(v==null||isNaN(v))?'—':Number(v).toLocaleString('es-ES',{minimumFractionDigits:d,maximumFractionDigits:d});
const KM=(a,b,c,d)=>{const x=(d-b)*Math.PI/180*Math.cos((a+c)/2*Math.PI/180),y=(c-a)*Math.PI/180;return Math.hypot(x,y)*6371;};
const HH=d=>String(d.getHours()).padStart(2,'0')+':'+String(d.getMinutes()).padStart(2,'0');
const css=`#btX .btDias{display:flex;gap:6px;flex-wrap:wrap;margin:6px 0}#btX .btDias .btn.on{background:#2e7d32;color:#fff;border-color:#2e7d32}
#btX .btHora{display:flex;align-items:center;gap:8px;margin:4px 0 8px}#btX .btHora input{flex:1}
#btX .btPer{width:100%;height:150px;display:block;touch-action:none;background:rgba(127,127,127,.06)}
#btX .btG{display:grid;grid-template-columns:1fr 1fr;gap:6px;margin:6px 0}#btX .btG>div{background:rgba(127,127,127,.09);border-radius:10px;padding:7px 9px}
#btX .btG b{display:block;font-size:17px}#btX .btG .note{font-size:12px}
#btX .btAv{border-left:4px solid #ffb020;padding:6px 9px;margin:6px 0;background:rgba(255,176,32,.09);border-radius:6px}
#btX .btAv.r{border-color:#d32f2f;background:rgba(211,47,47,.08)}#btX .btAv.v{border-color:#2e7d32;background:rgba(46,125,50,.08)}
#btX .btI{margin:6px 0;line-height:1.4}#btX .btDias .btn.on .note{color:#fff;opacity:.85}
#btX .btLey{display:flex;gap:10px;flex-wrap:wrap;font-size:12px;opacity:.8;margin-top:4px}`;
const st=document.createElement('style');st.textContent=css;document.head.appendChild(st);

/* ---------- geometría ---------- */
// une los tramos de la ruta en una sola línea y la remuestrea a N puntos equidistantes
function linea(R){const L=[];R.forEach(r=>r.forEach(p=>L.push(p)));return L;}
function acum(L){const d=[0];for(let i=1;i<L.length;i++)d.push(d[i-1]+KM(L[i-1][0],L[i-1][1],L[i][0],L[i][1]));return d;}
function remuestrea(L,N){const d=acum(L),T=d[d.length-1],out=[];let j=0;
  for(let k=0;k<N;k++){const t=T*k/(N-1);while(j<d.length-2&&d[j+1]<t)j++;const f=d[j+1]>d[j]?(t-d[j])/(d[j+1]-d[j]):0;
    out.push([L[j][0]+(L[j+1]?L[j+1][0]-L[j][0]:0)*f,L[j][1]+(L[j+1]?L[j+1][1]-L[j][1]:0)*f,t]);}return out;}
const rumbo=(a,b)=>{const y=Math.sin((b[1]-a[1])*Math.PI/180)*Math.cos(b[0]*Math.PI/180),x=Math.cos(a[0]*Math.PI/180)*Math.sin(b[0]*Math.PI/180)-Math.sin(a[0]*Math.PI/180)*Math.cos(b[0]*Math.PI/180)*Math.cos((b[1]-a[1])*Math.PI/180);return (Math.atan2(y,x)*180/Math.PI+360)%360;};

/* ---------- altitudes (con caché en el móvil) ---------- */
async function altitudes(id,P){const k='btEle:'+id+':'+P.length;try{const c=JSON.parse(localStorage.getItem(k)||'null');if(c&&c.length===P.length)return c;}catch(e){}
  const out=[];for(let i=0;i<P.length;i+=100){const s=P.slice(i,i+100);
    const r=await fetch(`https://api.open-meteo.com/v1/elevation?latitude=${s.map(p=>p[0].toFixed(5)).join(',')}&longitude=${s.map(p=>p[1].toFixed(5)).join(',')}`);
    if(!r.ok)throw 0;const j=await r.json();out.push(...j.elevation);}
  try{localStorage.setItem(k,JSON.stringify(out.map(Math.round)));}catch(e){}return out;}

/* ---------- previsión en la salida y en el punto más alto ---------- */
const PREV={};
async function prevision(pts){const key=pts.map(p=>p.join(',')).join('|');if(PREV[key]&&Date.now()-PREV[key].t<20*60e3)return PREV[key].d;
  const q=i=>pts.map(p=>(+p[i]).toFixed(i<2?4:0)).join(',');
  const conAlt=pts.every(p=>p[2]!==''&&!isNaN(+p[2]));
  const u=`https://api.open-meteo.com/v1/forecast?latitude=${q(0)}&longitude=${q(1)}${conAlt?'&elevation='+q(2):''}`+
    '&hourly=temperature_2m,apparent_temperature,precipitation_probability,precipitation,weather_code,wind_speed_10m,wind_gusts_10m,wind_direction_10m,snowfall'+
    '&daily=sunrise,sunset,precipitation_sum&past_days=2&forecast_days=4&timezone=Europe%2FMadrid';
  const r=await fetch(u);if(!r.ok)throw 0;let d=await r.json();if(!Array.isArray(d))d=[d];PREV[key]={t:Date.now(),d};return d;}

/* ---------- estado de la ficha ---------- */
let S=null;
window.btPlus=function(r,M){const host=$('peF');if(!host)return;
  const tieneTraza=!!(r.r&&r.r.length&&r.r[0].length>1),ini=r.pt||(tieneTraza&&r.r[0][0]);if(!ini)return;
  const durTxt=String(r.dur||''),m=durTxt.match(/(\d+)[:h,.](\d+)/),durOf=m?(+m[1]+ +m[2]/60):(parseFloat(durTxt)||null);
  const vel=r.t==='carretera'?20:r.t==='vv'?14:11;   // km/h medios por terreno (llano); se suma 1 h por cada 500-600 m de subida
  const dur=durOf||Math.max(1,(r.km||20)/vel+(r.des||0)/(r.t==='carretera'?700:500));
  const ahora=new Date(),h0=Math.min(Math.max(ahora.getHours()+1,8),17);
  S={r,M,ini,dur,traza:tieneTraza,dia:ahora.getHours()>=16?1:0,hora:h0,P:null,ele:null,top:null,ex:[],sel:null};
  const div=document.createElement('div');div.id='btX';
  div.innerHTML=`<div class="card"><b>🌦️ El tiempo en la ruta</b><div class="note">Para el día y la hora a la que sales. Previsión en el punto exacto de salida${tieneTraza?' y en lo más alto, a su altitud':''}.</div>
      <select class="town" id="btD" aria-label="Día" style="width:100%;margin:6px 0 0"></select><div class="btHora"><span class="note">Salgo a las</span><input type="range" id="btH" min="6" max="20" step="1"><b id="btHv"></b></div>
      <div id="btW" class="note">Cargando previsión…</div></div>
    ${tieneTraza?`<div class="card"><b>⛰️ Perfil de la ruta</b><div id="btPerI" class="note">Calculando altitudes…</div><canvas class="btPer" id="btPer"></canvas>
      <div class="btLey"><span>🟩 &lt;4 %</span><span>🟨 4‑8 %</span><span>🟧 8‑12 %</span><span>🟥 &gt;12 %</span><span>· toca el perfil para verlo en el mapa</span></div></div>`:''}
    <div class="card"><b>🎒 Cómo prepararte</b><div id="btP" class="note">…</div></div>
    ${tieneTraza?'<div class="card"><b>📍 Por el camino</b><div id="btC" class="note">…</div></div>':''}`;
  host.appendChild(div);
  // 26 dic. 2026 (Pedro): el tiempo por horas, arriba del todo, como en las rutas a pie (rutas-ui.js)
  if(typeof ruHorasCard==='function'){const hc=document.createElement('div');hc.className='card';hc.id='btHr';hc.innerHTML=ruHorasTit(r.n)+'<div class="note" style="min-height:190px">Cargando la previsión…</div>';host.prepend(hc);}
  const dias=['Hoy','Mañana','Pasado',''],wd=['dom.','lun.','mar.','mié.','jue.','vie.','sáb.'];
  $('btD').innerHTML=dias.map((t,i)=>{const d=new Date(Date.now()+i*864e5);return `<option value="${i}"${i===S.dia?' selected':''}>${t?t+' · ':''}${wd[d.getDay()]} ${d.getDate()}</option>`;}).join('');
  $('btD').onchange=()=>{S.dia=+$('btD').value;tiempo();};
  const H=$('btH');H.value=S.hora;$('btHv').textContent=S.hora+':00';H.oninput=()=>{S.hora=+H.value;$('btHv').textContent=S.hora+':00';tiempo(true);};
  if(tieneTraza)mapaExtra();
  if(M&&window.bnFondoChips)bnFondoChips(M,'peMap');   // fondo topográfico con relieve (mapas-rutas.js)
  (async()=>{if(tieneTraza){const L=linea(r.r),T=acum(L).pop(),N=Math.max(40,Math.min(200,Math.round(T/0.25)));S.P=remuestrea(L,N);
      try{S.ele=await altitudes(r.id+':'+r.n,S.P);perfil();}catch(e){S.ele=null;$('btPerI').textContent='No se ha podido calcular el perfil ahora.';}
      porCamino();}
    tiempo();})();};

/* ---------- perfil ---------- */
function stats(){const P=S.P,A=S.ele;let sub=0,baj=0,mx=-1e9,mn=1e9,imx=0;const sm=A.map((v,i)=>(A[Math.max(0,i-1)]+v+A[Math.min(A.length-1,i+1)])/3);
  for(let i=0;i<A.length;i++){if(A[i]>mx){mx=A[i];imx=i;}mn=Math.min(mn,A[i]);if(i){const d=sm[i]-sm[i-1];d>0?sub+=d:baj-=d;}}
  // rampa más dura: pendiente media sobre ~500 m
  let rp=0,rk=0;const w=Math.max(1,Math.round(0.5/(P[1][2]-P[0][2]||0.5)));
  for(let i=w;i<A.length;i++){const dd=(P[i][2]-P[i-w][2])*1000;if(dd>50){const g=(sm[i]-sm[i-w])/dd*100;if(g>rp){rp=g;rk=P[i-w][2];}}}
  return {sub,baj,mx,mn,imx,rp,rk,sm};}
function colorPend(g){return g<4?'#43a047':g<8?'#fdd835':g<12?'#fb8c00':'#e53935';}
function perfil(){const c=$('btPer'),P=S.P,A=S.ele;if(!c||!A)return;const s=S.st=stats();S.top=[P[s.imx][0],P[s.imx][1],s.mx];
  const dpr=Math.min(2,window.devicePixelRatio||1),W=c.clientWidth,Hh=150;c.width=W*dpr;c.height=Hh*dpr;const x=c.getContext('2d');x.scale(dpr,dpr);
  const T=P[P.length-1][2],pad={l:34,r:6,t:14,b:18},y0=Math.floor((s.mn-20)/50)*50,y1=Math.ceil((s.mx+20)/50)*50;
  const X=d=>pad.l+(W-pad.l-pad.r)*d/T,Y=a=>pad.t+(Hh-pad.t-pad.b)*(1-(a-y0)/(y1-y0));S.pX=X;S.pW=W;
  x.font='10px system-ui';x.fillStyle=getComputedStyle(document.body).color;x.globalAlpha=.6;
  for(let a=y0;a<=y1;a+=Math.max(50,Math.ceil((y1-y0)/4/50)*50)){x.fillText(a,2,Y(a)+3);x.fillRect(pad.l,Y(a),W-pad.l-pad.r,.5);}
  const paso=T>60?20:T>25?10:T>10?5:2;for(let k=0;k<=T;k+=paso)x.fillText(k+' km',Math.min(X(k)-8,W-30),Hh-4);x.globalAlpha=1;
  for(let i=1;i<P.length;i++){const dd=(P[i][2]-P[i-1][2])*1000,g=dd>0?(s.sm[i]-s.sm[i-1])/dd*100:0;
    x.beginPath();x.moveTo(X(P[i-1][2])-.5,Y(y0));x.lineTo(X(P[i-1][2])-.5,Y(s.sm[i-1]));x.lineTo(X(P[i][2])+.5,Y(s.sm[i]));x.lineTo(X(P[i][2])+.5,Y(y0));x.closePath();
    x.fillStyle=g>0?colorPend(g<1?0:g):'#a5d6a7';x.fill();}
  x.globalAlpha=1;x.beginPath();P.forEach((p,i)=>i?x.lineTo(X(p[2]),Y(s.sm[i])):x.moveTo(X(p[2]),Y(s.sm[i])));x.strokeStyle='#33691e';x.lineWidth=1.5;x.stroke();
  x.fillStyle='#d32f2f';x.beginPath();x.arc(X(P[s.imx][2]),Y(s.sm[s.imx]),3.5,0,7);x.fill();
  if(S.sel!=null){const i=S.sel;x.strokeStyle='#1565c0';x.lineWidth=1.5;x.beginPath();x.moveTo(X(P[i][2]),pad.t);x.lineTo(X(P[i][2]),Hh-pad.b);x.stroke();
    x.fillStyle='#1565c0';x.fillText(`km ${F(P[i][2],1)} · ${Math.round(A[i])} m`,Math.min(X(P[i][2])+4,W-90),pad.t+10);}
  $('btPerI').innerHTML=`<div class="btG"><div><span class="note">Punto más alto</span><b>${F(s.mx)} m</b><span class="note">km ${F(P[s.imx][2],1)}</span></div>
    <div><span class="note">Punto más bajo</span><b>${F(s.mn)} m</b></div>
    <div><span class="note">Subida acumulada</span><b>${F(S.r.des||s.sub)} m</b><span class="note">${S.r.des&&!S.r.gente?'dato oficial':'calculada'}</span></div>
    <div><span class="note">Rampa más dura</span><b>${F(s.rp)} %</b><span class="note">${s.rp?'hacia el km '+F(s.rk,0):''}</span></div></div>`;
  const toca=e=>{const b=c.getBoundingClientRect(),px=(e.touches?e.touches[0].clientX:e.clientX)-b.left,d=(px-pad.l)/(W-pad.l-pad.r)*T;let bi=0,bd=1e9;P.forEach((p,i)=>{const k=Math.abs(p[2]-d);if(k<bd){bd=k;bi=i;}});S.sel=bi;perfil();S.M&&S.M.draw();};
  c.onpointerdown=c.onpointermove=e=>{if(e.type==='pointermove'&&!e.buttons&&e.pointerType==='mouse')return;toca(e);};}

/* ---------- capa extra en el mapa ---------- */
function mapaExtra(){const M=S.M;if(!M||M.__bt)return;M.__bt=1;const d0=M.draw,cv=$('peMap');
  M.draw=function(){d0.apply(this,arguments);if(!S||S.M!==M||!M.P)return;const x=cv.getContext('2d'),P=M.P,R=S.r.r;
    // fin de la ruta y kilómetros
    const L=linea(R),fin=L[L.length-1],d=acum(L),T=d[d.length-1],paso=T>60?10:T>20?5:T>8?2:1;
    x.font='bold 10px system-ui';x.textAlign='center';x.textBaseline='middle';
    for(let k=paso,j=0;k<T;k+=paso){while(j<d.length-1&&d[j+1]<k)j++;const [px,py]=P(L[j][0],L[j][1]);x.beginPath();x.arc(px,py,8,0,7);x.fillStyle='#fff';x.fill();x.strokeStyle='#2e7d32';x.lineWidth=1.5;x.stroke();x.fillStyle='#1b5e20';x.fillText(k,px,py+.5);}
    if(KM(fin[0],fin[1],L[0][0],L[0][1])>0.3){const [px,py]=P(fin[0],fin[1]);x.font='16px system-ui';x.fillText('🏁',px+6,py-8);}
    x.font='13px system-ui';S.ex.forEach(o=>{const [px,py]=P(o.pt[0],o.pt[1]);x.fillText(o.ic,px,py);});
    if(S.top){const [px,py]=P(S.top[0],S.top[1]);x.font='15px system-ui';x.fillText('⛰️',px,py-9);}
    if(S.sel!=null&&S.P){const p=S.P[S.sel],[px,py]=P(p[0],p[1]);x.beginPath();x.arc(px,py,7,0,7);x.fillStyle='#1565c0';x.fill();x.strokeStyle='#fff';x.lineWidth=2.5;x.stroke();}
    x.textAlign='start';x.textBaseline='alphabetic';};
  M.draw();}

/* ---------- lo que hay a menos de 150 m de la ruta ---------- */
function porCamino(){const B=window.BICI,el=$('btC');if(!el)return;if(!B||!B.idena){el.textContent='Sin datos.';return;}
  const P=S.P,b=P.reduce((o,p)=>({s:Math.min(o.s,p[0]),n:Math.max(o.n,p[0]),w:Math.min(o.w,p[1]),e:Math.max(o.e,p[1])}),{s:90,n:-90,w:180,e:-180});
  const cerca=pt=>{if(pt[0]<b.s-.003||pt[0]>b.n+.003||pt[1]<b.w-.004||pt[1]>b.e+.004)return null;let bd=1e9,bk=0;for(const p of P){const k=KM(p[0],p[1],pt[0],pt[1]);if(k<bd){bd=k;bk=p[2];}}return bd<=0.15?bk:null;};
  const tipos={'Fuente':['💧','Fuentes'],'Aseo público':['🚻','Aseos'],'Auto reparación':['🔧','Puntos de autorreparación'],'Tienda':['🛒','Tiendas de bici'],'Merendero':['🧺','Merenderos'],'Estación de limpieza':['🚿','Limpieza de bicis']};
  const G={},ex=[];(B.idena.serv||[]).forEach(o=>{const t=tipos[o.a.N];if(!t)return;const k=cerca(o.pt);if(k==null)return;(G[o.a.N]=G[o.a.N]||[]).push(k);if(o.a.N!=='Merendero')ex.push({pt:o.pt,ic:t[0]});});
  const RG=[];(B.idena.riesgo||[]).forEach(o=>{const k=cerca(o.pt);if(k!=null){RG.push([k,o.a.N]);ex.push({pt:o.pt,ic:'⚠️'});}});
  S.ex=ex;S.M&&S.M.draw();
  const uni=L=>L.sort((a,c)=>a-c).filter((k,i,a)=>!i||k-a[i-1]>.3),kms=L=>uni(L).map(k=>'km '+F(k,k<10?1:0)).join(' · ');
  let h=Object.keys(tipos).filter(k=>G[k]).map(k=>`<div class="st"><b>${tipos[k][0]} ${tipos[k][1]}</b><span style="text-align:right">${kms(G[k])}</span></div>`).join('');
  if(RG.length)h+=`<div class="btAv r"><b>⚠️ Puntos peligrosos señalados</b>${RG.sort((a,c)=>a[0]-c[0]).map(([k,n])=>`<div class="btI">km ${F(k,1)}: ${E(n)}</div>`).join('')}</div>`;
  S.fuentes=uni(G['Fuente']||[]).length;
  el.innerHTML=h||'No hay fuentes ni servicios registrados junto a esta ruta: lleva toda el agua desde casa.';
  if(G['Fuente'])el.innerHTML+='<div class="note" style="margin-top:4px">💧 Las fuentes no siempre tienen agua potable ni corren todo el año: no cuentes solo con ellas.</div>';
  if(S.w)prepara();}

/* ---------- el tiempo ---------- */
async function tiempo(soloPinta){const el=$('btW');if(!el)return;
  if(!soloPinta||!S.w){const top=S.top&&S.top[2]-(S.ele?Math.min(...S.ele):0)>150?S.top:null;   // solo si arriba hay 150 m más que abajo
    const ini=[S.ini[0],S.ini[1],S.ele?S.ele[0]:''];const pts=top?[ini,top]:[ini];
    if(S.traza&&!S.ele&&$('btPerI')&&/Calculando/.test($('btPerI').textContent))return;   // espera a tener el perfil
    try{const d=await prevision(pts);S.w=d;S.wTop=!!top;}catch(e){if($('btHr'))ruHorasCard([],[],$('btHr'),S.r.n);el.textContent='No se ha podido cargar la previsión ahora.';return;}}
  const d=S.w,a=d[0].hourly,t0=new Date();t0.setHours(0,0,0,0);const dia=new Date(+t0+S.dia*864e5),ds=dia.toISOString().slice(0,10);
  const fecha=a.time.map(s=>new Date(s)),dIdx=d[0].daily.time.indexOf(new Date(+dia+12*36e5).toISOString().slice(0,10));
  const sr=new Date(d[0].daily.sunrise[dIdx]),ss=new Date(d[0].daily.sunset[dIdx]);
  const ini=new Date(+dia+S.hora*36e5),fin=new Date(+ini+S.dur*36e5);
  if($('btHr'))ruHorasCard(d,[['Salida'],['Punto más alto']],$('btHr'),S.r.n,{dia:S.dia,de:S.hora,a:S.hora+S.dur,alDia:i=>{S.dia=i;$('btD').value=i;tiempo(true);}});   // en verde, las horas en ruta
  const idx=fecha.map((f,i)=>[f,i]).filter(([f])=>f>=new Date(+ini-36e5+1)&&f<fin).map(x=>x[1]);if(!idx.length){el.textContent='Sin previsión para ese día.';return;}
  const vals=(D,k)=>idx.map(i=>D.hourly[k][i]).filter(v=>v!=null);
  const tIni=a.temperature_2m[idx[0]],top=S.wTop?d[1].hourly:null;
  const tTop=top?Math.min(...idx.map(i=>top.temperature_2m[i])):null;
  const fl=[...vals(d[0],'apparent_temperature'),...(top?vals(d[1],'apparent_temperature'):[])];
  const W={tIni,tTop,tMax:Math.max(...vals(d[0],'temperature_2m')),sens:Math.min(...fl),sensMax:Math.max(...fl),
    pp:Math.max(...vals(d[0],'precipitation_probability'),...(top?vals(d[1],'precipitation_probability'):[0])),
    mm:vals(d[0],'precipitation').reduce((s,v)=>s+v,0),nieve:[...vals(d[0],'snowfall'),...(top?vals(d[1],'snowfall'):[])].reduce((s,v)=>s+v,0),
    vto:Math.max(...vals(top?d[1]:d[0],'wind_speed_10m')),rach:Math.max(...vals(d[0],'wind_gusts_10m'),...(top?vals(d[1],'wind_gusts_10m'):[0])),
    dir:a.wind_direction_10m[idx[Math.floor(idx.length/2)]],cod:a.weather_code[idx[0]],sr,ss,ini,fin,
    // lluvia de los 2 días anteriores a la salida → barro
    antes:fecha.reduce((s,f,i)=>f<ini&&f>=new Date(+ini-48*36e5)?s+(a.precipitation[i]||0):s,0),
    tMin:Math.min(tIni,tTop==null?99:tTop)};
  // viento de cara: proporción de la ruta en la que el viento viene de frente (±60°)
  if(S.P&&W.vto>=12){let cara=0,tot=0;for(let i=1;i<S.P.length;i++){const r=rumbo(S.P[i-1],S.P[i]),dd=Math.abs(((W.dir-r)%360+540)%360-180),l=S.P[i][2]-S.P[i-1][2];tot+=l;if(dd<60)cara+=l;}W.cara=tot?cara/tot:0;}
  S.W=W;
  // mejor hora para salir ese día (entre amanecer y la última que vuelve con luz)
  let best=null;for(let h=6;h<=20;h++){const s=new Date(+dia+h*36e5),e=new Date(+s+S.dur*36e5);if(s<new Date(+sr-30*6e4)||e>new Date(+ss+15*6e4)||s<new Date())continue;
    const ii=fecha.map((f,i)=>[f,i]).filter(([f])=>f>=new Date(+s-36e5+1)&&f<e).map(x=>x[1]);if(!ii.length)continue;
    const pp=Math.max(...ii.map(i=>a.precipitation_probability[i]||0)),gu=Math.max(...ii.map(i=>a.wind_gusts_10m[i]||0)),te=ii.map(i=>a.apparent_temperature[i]);
    const p=pp*1.2+Math.max(0,gu-30)*1.5+te.reduce((q,v)=>q+Math.max(0,8-v)*3+Math.max(0,v-27)*3,0)/te.length;if(!best||p<best.p)best={h,p};}
  const dirTx=['norte','nordeste','este','sudeste','sur','suroeste','oeste','noroeste'][Math.round(W.dir/45)%8];
  const luzOk=fin<=ss,luzJ=fin>new Date(+ss-45*6e4);
  el.innerHTML=`<div class="btG">
    <div><span class="note">En la salida (${S.hora}:00)</span><b>${F(tIni)}°</b><span class="note">${E(typeof wDesc==='function'?wDesc(W.cod):'')}</span></div>
    ${top?`<div><span class="note">Arriba (${F(S.top[2])} m)</span><b>${F(tTop)}°</b><span class="note">la más baja mientras ruedas</span></div>`:`<div><span class="note">Máxima en la ruta</span><b>${F(W.tMax)}°</b></div>`}
    <div><span class="note">Sensación térmica</span><b>${F(W.sens)}° a ${F(W.sensMax)}°</b><span class="note">con el viento</span></div>
    <div><span class="note">Lluvia</span><b>${F(W.pp)} %</b><span class="note">${W.mm>=0.2?F(W.mm,1)+' mm en esas horas':W.pp>=30?'poca cantidad':'casi seca'}</span></div>
    <div><span class="note">Viento ${top?'arriba':''}</span><b>${F(W.vto)} km/h</b><span class="note">del ${dirTx}${W.rach>W.vto+10?' · rachas '+F(W.rach):''}</span></div>
    <div><span class="note">Vuelta prevista</span><b>${HH(fin)}</b><span class="note">${F(S.dur,1)} h · anochece ${HH(ss)}</span></div></div>
    ${!luzOk?`<div class="btAv r">🌙 Volverías de noche: anochece a las ${HH(ss)}. Sal antes o lleva luces potentes.</div>`:luzJ?`<div class="btAv">🌇 Vas justo de luz (anochece a las ${HH(ss)}). Lleva luces por si acaso.</div>`:''}
    ${W.cara>.35?`<div class="btAv">💨 Llevarás el viento de cara en ${F(W.cara*100)} % de la ruta.</div>`:''}
    ${best&&best.h!==S.hora?`<div class="btAv v">⏰ Mejor hora para salir ese día: <b>${best.h}:00</b> <button class="btn" id="btBest" style="margin-left:6px">Ponerla</button></div>`:best?'<div class="btAv v">⏰ Es la mejor hora para salir ese día.</div>':'<div class="btAv">⏰ Ese día no da tiempo a hacerla entera con luz desde ahora.</div>'}
    <div class="note" style="margin-top:4px">Previsión en el punto exacto${top?' y a su altitud':''} ${fuTxt('Open-Meteo, modelos AROME y ECMWF')}. Duración ${S.r.dur?'oficial':'estimada por distancia y desnivel'}.</div>`;
  const bb=$('btBest');if(bb)bb.onclick=()=>{S.hora=best.h;$('btH').value=best.h;$('btHv').textContent=best.h+':00';tiempo(true);};
  prepara();}

/* ---------- cómo prepararte ---------- */
function prepara(){const el=$('btP'),W=S.W;if(!el||!W)return;const L=[],av=[];const s=W.sens,r=S.r;
  // seguridad primero
  if(W.rach>=70)av.push(['r',`💨 Rachas de ${F(W.rach)} km/h: no es día para salir, sobre todo por crestas y pistas con árboles.`]);
  else if(W.rach>=50)av.push(['',`💨 Rachas de ${F(W.rach)} km/h: evita crestas y zonas despejadas; cuidado con ramas caídas.`]);
  if(W.nieve>0.2)av.push(['r','❄️ Puede nevar en la ruta: pistas tapadas y mucho frío. Mejor otro día o una ruta más baja.']);
  else if(W.tMin<=1)av.push(['r','🧊 Riesgo de hielo en zonas de sombra y charcos, sobre todo a primera hora y arriba. Baja con mucho cuidado.']);
  if(W.pp>=70)av.push(['',`🌧️ Lluvia casi segura (${F(W.pp)} %). Si sales, rutas cortas y con escapatorias.`]);
  if(W.tMax>=32)av.push(['r',`🥵 Hasta ${F(W.tMax)}°: sal muy temprano, busca sombra y lleva el doble de agua.`]);
  // ropa
  if(s<3)L.push('🧥 Ropa de invierno: camiseta térmica, chaqueta cortavientos, culotte largo, guantes largos, buff y cubrezapatillas.');
  else if(s<10)L.push('🧥 Por capas: térmica fina, manguitos y perneras (o culotte largo), cortavientos y guantes largos.');
  else if(s<17)L.push('👕 Maillot de manga corta con manguitos o chaleco cortavientos para las bajadas.');
  else L.push('👕 Ropa ligera y transpirable. Gafas y crema solar.');
  if(W.tTop!=null&&W.tIni-W.tTop>=4)L.push(`🏔️ Arriba hará unos ${F(W.tIni-W.tTop)}° menos que en la salida: guarda una capa de abrigo para la bajada.`);
  if(W.pp>=35)L.push('🧥 Chubasquero o chaqueta impermeable en la mochila.');
  // barro
  if(r.t!=='carretera'){if(W.antes>=15)L.push(`🟫 Han caído ${F(W.antes)} mm en los dos días anteriores: habrá mucho barro. Neumáticos con taco, un poco menos de presión y guardabarros; evita senderos estrechos para no destrozarlos.`);
    else if(W.antes>=4)L.push(`🟫 Algo de barro por la lluvia de estos días (${F(W.antes)} mm). Baja un poco la presión de las ruedas.`);
    else L.push('🟤 Terreno seco: pista rápida pero cuidado con la gravilla suelta en las curvas.');}
  // agua y comida
  const lt=Math.max(.5,Math.round(S.dur*(W.tMax>27?.9:W.tMax>20?.7:.5)*2)/2);
  L.push(`💧 Agua: unos ${F(lt,1)} litros para ${F(S.dur,1)} h${S.fuentes?` (hay ${S.fuentes} fuente${S.fuentes>1?'s':''} junto a la ruta)`:''}.`);
  if(S.dur>=1.5)L.push(`🍌 Comida: algo cada 45 min (barrita, plátano, frutos secos). Para esta ruta, unas ${Math.max(2,Math.round(S.dur*60/45))} tomas.`);
  if(W.fin>new Date(+W.ss-45*6e4)||W.ini<new Date(+W.sr+20*6e4))L.push('🔦 Luces delantera y trasera (vas cerca del amanecer o del anochecer).');
  if(S.st&&S.st.rp>=12)L.push(`⛰️ Hay rampas de hasta ${F(S.st.rp)} %: desarrollo corto y, si hace falta, a pie sin problema.`);
  L.push('🔧 Kit básico: cámara o mechas, bomba, desmontables, multiherramienta y eslabón rápido.');
  L.push('📱 Móvil cargado, la ruta descargada (sin cobertura en muchos valles) y di a alguien por dónde vas. Emergencias: 112.');
  el.innerHTML=av.map(([c,t])=>`<div class="btAv ${c}">${t}</div>`).join('')+L.map(t=>`<div class="btI">${t}</div>`).join('');}
})();
