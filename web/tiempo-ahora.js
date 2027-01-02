/* =====================================================================
   🌡️ EL TIEMPO · «AHORA» CON TARJETAS Y BARRAS (22 nov. 2026, propuesta C que eligió Pedro) — se carga el último
   - Pueblo y «El más cercano a mí» en una sola fila (el botón queda en «Cerca», verde).
   - Arriba, el icono del cielo, la temperatura grande y «estado · máx · mín».
   - Debajo, tarjetas de dos en dos, cada una con una barrita de color para verlo de un vistazo:
     lluvia hoy (probabilidad), próximas 3 h, sensación, humedad, viento, índice UV (escala de colores),
     calidad del aire y polen. Al final, una franja con el sol (salida–puesta) y la luna.
   - Iconos de línea en vez de emojis.
   No cambia de dónde salen los datos: usa lo mismo que ya pedía la pantalla (TW de Open‑Meteo y la
   calidad del aire de Copernicus CAMS, que se guarda al pedirla en window.TA_AQ).
   ===================================================================== */
(function(){
const $=id=>document.getElementById(id);
if(!$('tNow')||typeof tiempoRender!=='function')return;
const V='#3d7031',M='#5b6660';
const st=document.createElement('style');st.textContent=`
#tNow .taHero{display:flex;align-items:center;gap:16px;padding:4px 2px}
#tNow .taHero .ic{font-size:56px;line-height:1;flex:none}
#tNow .taHero .t{font-family:Montserrat,sans-serif;font-weight:800;font-size:56px;line-height:1;color:#1d1d1d}
#tNow .taHero .d{font-size:15px;color:${M}}
.taG{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:10px;margin-top:12px}
.taC{background:#fff;border:1px solid rgba(29,45,35,.07);border-radius:18px;padding:12px 14px;display:flex;flex-direction:column;gap:7px;min-width:0;box-shadow:0 1px 6px rgba(29,45,35,.06)}
.taL{display:flex;align-items:center;gap:6px;font-size:13px;color:${M};line-height:1.2}
.taL svg{color:${V};flex:none}
.taV{font-family:Montserrat,sans-serif;font-weight:800;font-size:22px;line-height:1.1;color:#1d1d1d}
.taS{font-size:12px;color:${M};line-height:1.3}
.taB{height:8px;border-radius:4px;background:#e8ede6;overflow:hidden}.taB>i{display:block;height:100%;border-radius:4px}
.taUV{position:relative;height:8px;border-radius:4px;background:linear-gradient(90deg,#4caf50,#ffeb3b,#ff9800,#e53935,#8e24aa)}
.taUV>i{position:absolute;top:-3px;width:14px;height:14px;margin-left:-7px;border-radius:7px;background:#fff;border:2px solid #1d1d1d;box-sizing:border-box}
.taSL{display:flex;gap:10px;margin-top:10px;background:#fff;border:1px solid rgba(29,45,35,.07);border-radius:18px;padding:12px 14px;box-shadow:0 1px 6px rgba(29,45,35,.06)}
.taSL>div{flex:1 1 0;display:flex;align-items:center;gap:8px;min-width:0}
.taSL b{font-weight:800;font-size:15px;color:#1d1d1d;display:block}.taSL span{font-size:12px;color:${M}}
.taMapa{position:relative;height:250px;border-radius:20px;overflow:hidden;background:linear-gradient(160deg,#8fa27a,#5f7552);box-shadow:0 2px 10px rgba(29,45,35,.18)}
.taMapa>img,.taMapa>canvas{position:absolute;inset:0;width:100%;height:100%;object-fit:cover}
.taMapa>canvas{mix-blend-mode:normal;background:transparent!important;border-radius:0!important}
/* 9 dic. 2026 (Sonia): la foto aérea salía negra porque el estilo general «canvas{background:#0b1118}» de index.html
   pintaba de casi negro el lienzo del relieve, que va encima de la foto y la tapaba entera */
.taMapa .taVel{position:absolute;inset:0;background:linear-gradient(100deg,rgba(10,18,28,.62) 0%,rgba(10,18,28,.30) 48%,rgba(10,18,28,.05) 75%),linear-gradient(0deg,rgba(10,18,28,.35),rgba(10,18,28,0) 40%)}
.taMapa .taPto{position:absolute;left:63%;top:64%;width:14px;height:14px;margin:-7px 0 0 -7px;border-radius:50%;background:#e53935;border:3px solid #fff;box-shadow:0 1px 6px rgba(0,0,0,.5)}
.taMapa .taIzq{position:absolute;left:16px;top:14px;right:44%;color:#fff;text-shadow:0 1px 6px rgba(0,0,0,.45)}
.taMapa .taIzq .ic{font-size:40px;line-height:1}
.taMapa .taIzq .t{font-family:Montserrat,sans-serif;font-weight:800;font-size:58px;line-height:1}
.taMapa .taIzq .d{font-size:14.5px;font-weight:700;margin-top:4px;line-height:1.3}
.taMapa .taIzq .d2{font-size:13px;opacity:.92;margin-top:2px}
.taMapa .taDer{position:absolute;right:12px;top:12px;display:flex;flex-direction:column;align-items:flex-end;gap:8px}
#tNow .taMapa .taC.taPill,.taMapa .taPill{flex-direction:row;align-items:center;gap:7px;padding:7px 13px;border-radius:22px;background:rgba(20,24,34,.48);border:1px solid rgba(255,255,255,.28);color:#fff;box-shadow:none;backdrop-filter:blur(3px);-webkit-backdrop-filter:blur(3px);font-weight:800;font-size:15px;min-width:0}
.taMapa .taPill .taL{display:none}
.taMapa .taPill svg{color:#fff}
.taMapa .taPill small{font-weight:600;font-size:11.5px;opacity:.85;display:block;line-height:1.1}
.taMapa .taPill b{display:block;line-height:1.1}
#tNow .taMapa .taC.taPill.taBt:after{position:static!important;margin-left:2px;border-color:#fff!important;width:6px!important;height:6px!important}
.taMapa .ta3d{position:absolute;left:12px;bottom:12px;border:0;border-radius:18px;padding:7px 12px;background:rgba(255,255,255,.92);color:#1e2a1c;font:inherit;font-weight:800;font-size:13.5px;cursor:pointer;box-shadow:0 1px 6px rgba(0,0,0,.25)}
.taMapa .taCr{position:absolute;right:8px;bottom:5px;font-size:9.5px;color:rgba(255,255,255,.85);text-shadow:0 1px 2px rgba(0,0,0,.7)}
.taFila{display:flex;gap:8px;align-items:center}
.taFila>select{flex:1 1 auto;min-width:0;margin:0!important}
.taFila>#tNear{flex:none;width:auto!important;margin:0!important;display:inline-flex;align-items:center;gap:6px;background:${V}!important;color:#fff!important;border:none!important;border-radius:23px!important;padding:0 16px!important;height:46px;font-weight:700}`;
document.head.appendChild(st);
const P={gota:'<path d="M12 3c3 4 6 7.5 6 11a6 6 0 0 1-12 0c0-3.5 3-7 6-11z"/>',paraguas:'<path d="M3 12a9 9 0 0 1 18 0zM12 12v7a2 2 0 0 0 4 0"/>',
 reloj:'<circle cx="12" cy="12" r="8.5"/><path d="M12 7v5l3 2"/>',humedad:'<path d="M12 3c3 4 6 7.5 6 11a6 6 0 0 1-12 0c0-3.5 3-7 6-11z"/><path d="M9 15h6"/>',
 viento:'<path d="M3 9h11a3 3 0 1 0-3-3M3 15h15a3 3 0 1 1-3 3M3 12h8"/>',aire:'<path d="M5 19c8 0 14-5 14-14-9 0-14 6-14 14zM5 19l7-7"/>',
 sol:'<circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M2 12h2M20 12h2M5 5l1.5 1.5M17.5 17.5L19 19M5 19l1.5-1.5M17.5 6.5L19 5"/>',
 flor:'<circle cx="12" cy="12" r="2.5"/><path d="M12 9.5a3 3 0 1 1 0-6 3 3 0 1 1 0 6zM12 14.5a3 3 0 1 0 0 6 3 3 0 1 0 0-6zM9.5 12a3 3 0 1 1-6 0 3 3 0 1 1 6 0zM14.5 12a3 3 0 1 0 6 0 3 3 0 1 0-6 0z"/>',
 amanecer:'<path d="M4 18h16M7 18a5 5 0 0 1 10 0M12 6v3M5 11l1.5 1.5M19 11l-1.5 1.5M9 4l3-2 3 2"/>',luna:'<path d="M20 14.5A8 8 0 1 1 9.5 4a6.5 6.5 0 0 0 10.5 10.5z"/>',
 termo:'<path d="M10 4a2 2 0 0 1 4 0v10a4 4 0 1 1-4 0z"/>',gps:'<circle cx="12" cy="12" r="7"/><circle cx="12" cy="12" r="2"/><path d="M12 2v3M12 19v3M2 12h3M19 12h3"/>'};
const ic=(n,s,c)=>`<svg width="${s||16}" height="${s||16}" viewBox="0 0 24 24" aria-hidden="true"><g fill="none" stroke="${c||'currentColor'}" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${P[n]}</g></svg>`;
const E=s=>typeof esc==='function'?esc(s):String(s);
const pc=v=>Math.max(0,Math.min(100,v));
const barra=(p,c)=>`<div class="taB"><i style="width:${pc(p)}%;background:${c}"></i></div>`;
const tarjeta=(i,l,v,ex,s)=>`<div class="taC"><span class="taL">${ic(i)}<span>${l}</span></span><span class="taV">${v}</span>${ex||''}${s?`<span class="taS">${s}</span>`:''}</div>`;

// 1 · pueblo y «cerca» en la misma fila
(function(){const s=$('tTown'),b=$('tNear');if(!s||!b||s.parentNode.classList.contains('taFila'))return;
  const f=document.createElement('div');f.className='taFila';s.parentNode.insertBefore(f,s);f.appendChild(s);f.appendChild(b);
  b.setAttribute('aria-label','El más cercano a mí');b.innerHTML=ic('gps',18)+'<span>Cerca</span>';})();

/* 2b · 9 dic. 2026 (Pedro): arriba, en vez del sol grande y los cuadros de lluvia, sensación y humedad, la FOTO AÉREA
   del pueblo (PNOA del IGN) con el RELIEVE (luces y sombras calculadas con las alturas Terrarium, como el mapa del
   Inicio) y, encima, el cielo y los grados, y unas pastillas con Lluvia hoy (se toca y abre su pantalla), Sensación y
   Humedad, como las del Inicio. Un botón «Ver en 3D» abre el tiempo en 3D (antes era un botón suelto en Viento). */
const MER=6378137,mx=lo=>MER*lo*Math.PI/180,my=la=>MER*Math.log(Math.tan(Math.PI/4+la*Math.PI/360));
const ANCHO=16000,FW=760,FH=420;   // unos 16 km de ancho, como se ve un pueblo y sus montes
// el pueblo no va en el centro sino a la derecha y algo abajo (PX, PY), para que el punto no tape los grados
const PX=.63,PY=.64;
const caja=(la,lo)=>{const x=mx(lo),y=my(la),k=1/Math.cos(la*Math.PI/180),W=ANCHO*k,H=W*FH/FW;return [x-PX*W,y-(1-PY)*H,x+(1-PX)*W,y+PY*H];};
// 9 dic. 2026: la foto se pinta con las TESELAS del PNOA (WMTS, las mismas del tiempo y el viento en 3D); la imagen
// suelta del WMS no llegaba en el móvil de Pedro (salía negro)
const PNOA=(z,x,y)=>`https://www.ign.es/wmts/pnoa-ma?service=WMTS&request=GetTile&version=1.0.0&format=image/jpeg&layer=OI.OrthoimageCoverage&style=default&tilematrixset=GoogleMapsCompatible&tilematrix=${z}&tilerow=${y}&tilecol=${x}`;
const FOTO={};
function fotoAerea(la,lo){const key=la.toFixed(3)+','+lo.toFixed(3);if(FOTO[key])return FOTO[key];
  const Z=13,n=2**Z,b=caja(la,lo),c=document.createElement('canvas');c.width=FW;c.height=FH;const g=c.getContext('2d');
  const tile=v=>(v/MER/Math.PI+1)/2*n,X0=Math.floor(tile(b[0])),X1=Math.floor(tile(b[2])),Y0=Math.floor(n-tile(b[3])),Y1=Math.floor(n-tile(b[1]));
  const px=X=>(X/n*2-1)*MER*Math.PI,py=Y=>(1-Y/n*2)*MER*Math.PI,sx=FW/(b[2]-b[0]),sy=FH/(b[3]-b[1]);
  const R={c,listo:false,n:0,ok:0};FOTO[key]=R;const tot=(X1-X0+1)*(Y1-Y0+1);
  const pinta=()=>{const v=document.querySelector('#tNow .taMapa canvas.taF');if(v&&v.dataset.k===key){const x=v.getContext('2d');x.clearRect(0,0,FW,FH);x.drawImage(c,0,0);}};
  for(let X=X0;X<=X1;X++)for(let Y=Y0;Y<=Y1;Y++){const im=new Image();
    im.onload=()=>{const ax=(px(X)-b[0])*sx,ay=(b[3]-py(Y))*sy,bx=(px(X+1)-b[0])*sx,by=(b[3]-py(Y+1))*sy;g.drawImage(im,ax,ay,bx-ax+.6,by-ay+.6);R.ok++;if(++R.n>=tot)R.listo=true;pinta();};
    im.onerror=()=>{if(++R.n>=tot)R.listo=true;};im.src=PNOA(Z,X,Y);}
  return R;}
const RELIEVE={};
function relieve(la,lo){const key=la.toFixed(3)+','+lo.toFixed(3);if(RELIEVE[key])return RELIEVE[key];
  const Z=12,n=2**Z,b=caja(la,lo),c=document.createElement('canvas');c.width=FW;c.height=FH;const g=c.getContext('2d');
  const tile=v=>(v/MER/Math.PI+1)/2*n,X0=Math.floor(tile(b[0])),X1=Math.floor(tile(b[2])),Y0=Math.floor(n-tile(b[3])),Y1=Math.floor(n-tile(b[1]));
  const px=X=>(X/n*2-1)*MER*Math.PI,py=Y=>(1-Y/n*2)*MER*Math.PI,sx=FW/(b[2]-b[0]),sy=FH/(b[3]-b[1]);
  const R={c,listo:false,n:0};RELIEVE[key]=R;const tot=(X1-X0+1)*(Y1-Y0+1);
  for(let X=X0;X<=X1;X++)for(let Y=Y0;Y<=Y1;Y++){const im=new Image();im.crossOrigin='anonymous';
    im.onload=()=>{try{const s=sombra(im,Y,n),ax=(px(X)-b[0])*sx,ay=(b[3]-py(Y))*sy,bx=(px(X+1)-b[0])*sx,by=(b[3]-py(Y+1))*sy;g.drawImage(s,ax,ay,bx-ax+.6,by-ay+.6);}catch(e){}
      if(++R.n>=tot){R.listo=true;const v=document.querySelector('#tNow .taMapa canvas.taR');if(v&&v.dataset.k===key)v.getContext('2d').drawImage(c,0,0);}};
    im.onerror=()=>{if(++R.n>=tot)R.listo=true;};im.src=`https://s3.amazonaws.com/elevation-tiles-prod/terrarium/${Z}/${X}/${Y}.png`;}
  return R;}
function sombra(im,Y,n){const c=document.createElement('canvas');c.width=c.height=256;const g=c.getContext('2d',{willReadFrequently:true});g.drawImage(im,0,0);
  const d=g.getImageData(0,0,256,256).data,E=new Float32Array(65536);for(let i=0;i<65536;i++)E[i]=d[i*4]*256+d[i*4+1]+d[i*4+2]/256-32768;
  const la=Math.atan(Math.sinh(Math.PI*(1-2*(Y+.5)/n))),cell=156543.03*Math.cos(la)/n,ex=1.8,azm=(360-315+90)*Math.PI/180,al=40*Math.PI/180,sa=Math.sin(al),ca=Math.cos(al);
  const o=g.createImageData(256,256),q=o.data,e=(x,y)=>E[Math.max(0,Math.min(255,y))*256+Math.max(0,Math.min(255,x))];
  for(let y=0;y<256;y++)for(let x=0;x<256;x++){const dx=((e(x+1,y-1)+2*e(x+1,y)+e(x+1,y+1))-(e(x-1,y-1)+2*e(x-1,y)+e(x-1,y+1)))/(8*cell)*ex,
      dy=((e(x-1,y+1)+2*e(x,y+1)+e(x+1,y+1))-(e(x-1,y-1)+2*e(x,y-1)+e(x+1,y-1)))/(8*cell)*ex,sl=Math.atan(Math.hypot(dx,dy)),asp=Math.atan2(dy,-dx);
    const v=sa*Math.cos(sl)+ca*Math.sin(sl)*Math.cos(azm-asp),f=v/sa-1,j=(y*256+x)*4;
    if(f<0){q[j]=15;q[j+1]=22;q[j+2]=40;q[j+3]=Math.min(150,-f*190);}else{q[j]=255;q[j+1]=246;q[j+2]=222;q[j+3]=Math.min(70,f*120);}}
  g.putImageData(o,0,0);return c;}

// 2 · arriba (temperatura) y primeras tarjetas, con los datos de tiempoRender
function taNow(){if(typeof TW==='undefined'||!TW)return;const {j,town}=TW,c=j.current,h=j.hourly,d=j.daily,n=new Date(),today=ymd(n),hh=n.getHours();
  let fell=0,rest=0;h.time.forEach((x,i)=>{if(x.slice(0,10)!==today)return;if(+x.slice(11,13)<=hh)fell+=h.precipitation[i]||0;else rest+=h.precipitation[i]||0;});
  const di=d.time.indexOf(today),pr=di>=0?d.precipitation_probability_max[di]:null;
  const i0=h.time.indexOf(today+'T'+String(hh).padStart(2,'0')+':00'),p3a=i0<0?[]:h.precipitation_probability.slice(i0+1,i0+4).filter(v=>v!=null),p3=p3a.length?Math.max(...p3a):null;
  const t=Math.round(c.temperature_2m),sen=Math.round(c.apparent_temperature),dif=t-sen;
  const hum=c.relative_humidity_2m;
  const la=+j.latitude,lo=+j.longitude,ok=isFinite(la)&&isFinite(lo),R=ok?relieve(la,lo):null,FA=ok?fotoAerea(la,lo):null,key=ok?la.toFixed(3)+','+lo.toFixed(3):'';
  const pill=(i,l,v)=>`<div class="taPill">${ic(i,16,'#fff')}<span><small>${l}</small><b>${v}</b></span></div>`;
  $('tNow').innerHTML=`<div class="taMapa">${ok?`<canvas class="taF" width="${FW}" height="${FH}" data-k="${key}"></canvas><canvas class="taR" width="${FW}" height="${FH}" data-k="${key}"></canvas>`:''}
    <div class="taVel"></div>${ok?'<span class="taPto" aria-hidden="true"></span>':''}
    <div class="taIzq"><div class="ic">${wxIcon(c.weather_code,hh)}</div><div class="t">${t}°</div><div class="d"><span>${wDesc(c.weather_code)}</span> · ${E(town)}</div>
      ${di>=0?`<div class="d2"><span>máx</span> ${Math.round(d.temperature_2m_max[di])}° · <span>mín</span> ${Math.round(d.temperature_2m_min[di])}°</div>`:''}</div>
    <div class="taDer">
      <div class="taC taPill" data-ta-k="Lluvia hoy"><span class="taL"><span>Lluvia hoy</span></span>${ic('paraguas',16,'#fff')}<span><small>Lluvia hoy</small><b>${pr!=null?pr+' %':'—'}</b></span></div>
      ${pill('termo','Sensación',sen+'°')}
      ${pill('humedad','Humedad',hum==null?'—':hum+' %')}
    </div>
    ${ok?'<button type="button" class="ta3d">🏔️ Ver en 3D</button>':''}
    <span class="taCr">PNOA © IGN · relieve: AWS Terrain</span></div>`;
  if(R&&R.listo){const v=$('tNow').querySelector('.taMapa canvas.taR');if(v)v.getContext('2d').drawImage(R.c,0,0);}
  if(FA&&FA.ok){const v=$('tNow').querySelector('.taMapa canvas.taF');if(v)v.getContext('2d').drawImage(FA.c,0,0);}
  const b3=$('tNow').querySelector('.ta3d');if(b3)b3.onclick=e=>{e.stopPropagation();const x=$('tdAhora')&&$('tdAhora').querySelector('.l3T');if(x)x.click();else if(window.bnTiempo3D)window.bnTiempo3D();};}
const _tr=tiempoRender;tiempoRender=function(){const r=_tr.apply(this,arguments);try{taNow();}catch(e){}return r;};

// 3 · aire, UV, polen, sol y luna (con la calidad del aire que pide extraRender)
const _gj=getJSON;getJSON=async function(u){const r=await _gj.apply(this,arguments);try{if(/air-quality-api/.test(u)&&/european_aqi/.test(u))window.TA_AQ=r;}catch(e){}return r;};
function taExtra(){const el=$('tExtra');if(!el)return;const q=window.TA_AQ,d=TW&&TW.j.daily,today=ymd(new Date()),di=d?d.time.indexOf(today):-1,hm=s=>s?s.slice(11,16):'—',m=moon(new Date());
  let g='';
  // el viento va aquí para que las dos rejillas tengan 4 tarjetas cada una (sin huecos)
  try{const c=TW.j.current,vi=Math.round(c.wind_speed_10m),ra=c.wind_gusts_10m==null?null:Math.round(c.wind_gusts_10m);
    g+=tarjeta('viento','Viento',vi+' km/h',barra(ra??vi,'#78909c'),ra==null?'<span>sin dato de rachas</span>':`<span>rachas de</span> ${ra} km/h`);}catch(e){}
  if(q&&q.current){const c=q.current,aqi=c.european_aqi,aq=aqi==null?['—','#9e9e9e']:aqi<=20?['Muy buena','#2e7d32']:aqi<=40?['Buena','#7cb342']:aqi<=60?['Moderada','#f9a825']:aqi<=80?['Mala','#ef6c00']:['Muy mala','#c62828'];
    const uv=Math.round((q.daily&&q.daily.uv_index_max&&q.daily.uv_index_max[0])??c.uv_index??0),uvt=uv<=2?'bajo':uv<=5?'moderado':uv<=7?'alto':uv<=10?'muy alto':'extremo';
    const P=[['Gramíneas',c.grass_pollen],['Olivo',c.olive_pollen],['Abedul',c.birch_pollen],['Aliso',c.alder_pollen],['Artemisa',c.mugwort_pollen],['Ambrosía',c.ragweed_pollen]].filter(x=>x[1]!=null);
    const mx=P.length?Math.max(...P.map(x=>x[1])):0,lv=v=>v<1?'Muy bajo':v<10?'Bajo':v<50?'Moderado':v<200?'Alto':'Muy alto',alto=P.filter(x=>x[1]>=10);
    g+=tarjeta('sol','Índice UV',`${uv} · <span>${uvt}</span>`,`<div class="taUV"><i style="left:${pc(uv/11*100)}%"></i></div>`,uv>=6?'<span>usa protección</span>':'');
    g+=tarjeta('aire','Calidad del aire',`<span style="color:${aq[1]}">${aq[0]}</span>`,barra(aqi==null?0:aqi,aq[1]),`<span>índice europeo</span> ${aqi??'—'}`);
    g+=tarjeta('flor','Polen',`<span>${lv(mx)}</span>`,barra(mx<1?2:mx/200*100,'#f9a825'),alto.length?alto.map(x=>`<span>${x[0]}</span>`).join(' · '):'<span>fuera de temporada o muy poco</span>');}
  else if(window.TA_AIRE){const a=window.TA_AIRE;   // 2 ene. 2027: reserva, la medida de la estación más cercana (MITECO)
g+=tarjeta('aire','Calidad del aire',`<span style="color:${a.c[1]}${a.c[0].length>12?';font-size:.66em;line-height:1.25;display:inline-block':''}">${a.c[0]}</span>`,barra(a.i/6*100,a.c[1]),`<span>🛟 medida en ${E(a.n)}${a.km>=2?' (a '+a.km+' km)':''}, Ministerio para la Transición Ecológica. Sin polen ni índice UV ahora</span>`);}
  else g+=`<div class="taC"><span class="taS">No se pudo leer la calidad del aire ahora.</span></div>`;
  el.innerHTML=`<div class="taG" style="margin-top:10px">${g}</div>
   <div class="taSL"><div>${ic('amanecer',22,'#f5a623')}<div><b>${di>=0?hm(d.sunrise[di])+' – '+hm(d.sunset[di]):'—'}</b><span>salida – puesta</span></div></div>
    <div>${ic('luna',22,'#f5a623')}<div><b>${E(m.n)} · ${m.ill} %</b><span><span>llena en</span> ${Math.round(m.full)} d · <span>nueva en</span> ${Math.round(m.nw)} d</span></div></div></div>`;}
const _er=extraRender;extraRender=async function(){const r=await _er.apply(this,arguments);try{taExtra();}catch(e){}return r;};
// si la pantalla ya estaba pintada al cargar este archivo
try{if(TW){taNow();if(window.TA_AQ)taExtra();}}catch(e){}
try{Object.assign(I18N.eu,{'Cerca':'Hurbil','Lluvia hoy':'Euria gaur','Próximas 3 horas':'Hurrengo 3 orduak','Sensación':'Sentsazioa','Humedad':'Hezetasuna','Viento':'Haizea','Índice UV':'UV indizea','Calidad del aire':'Airearen kalitatea','Polen':'Polena','caídos':'eroriak','más':'gehiago','menos que el aire':'aireak baino gutxiago','más que el aire':'aireak baino gehiago','igual que el aire':'airearen berdina','rachas de':'boladak','fuera de temporada o muy poco':'denboraldiz kanpo edo oso gutxi','Muy bajo':'Oso baxua','Bajo':'Baxua','Moderado':'Moderatua','Alto':'Altua','Muy alto':'Oso altua','llena en':'betea','nueva en':'berria','usa protección':'erabili babesa','máx':'max.','mín':'min.'});
  Object.assign(I18N.en,{'Cerca':'Near me','Lluvia hoy':'Rain today','Próximas 3 horas':'Next 3 hours','Sensación':'Feels like','Humedad':'Humidity','Viento':'Wind','Índice UV':'UV index','Calidad del aire':'Air quality','Polen':'Pollen','caídos':'fallen','más':'more','menos que el aire':'below air temp','más que el aire':'above air temp','igual que el aire':'same as air','rachas de':'gusts of','fuera de temporada o muy poco':'off season or very little','Muy bajo':'Very low','Bajo':'Low','Moderado':'Moderate','Alto':'High','Muy alto':'Very high','llena en':'full in','nueva en':'new in','usa protección':'use protection','máx':'max','mín':'min'});
  Object.assign(I18N.fr,{'Cerca':'Près de moi','Lluvia hoy':'Pluie aujourd’hui','Próximas 3 horas':'3 prochaines heures','Sensación':'Ressenti','Humedad':'Humidité','Viento':'Vent','Índice UV':'Indice UV','Calidad del aire':'Qualité de l’air','Polen':'Pollen','caídos':'tombés','más':'de plus','menos que el aire':'de moins que l’air','más que el aire':'de plus que l’air','igual que el aire':'comme l’air','rachas de':'rafales de','fuera de temporada o muy poco':'hors saison ou très peu','Muy bajo':'Très faible','Bajo':'Faible','Moderado':'Modéré','Alto':'Élevé','Muy alto':'Très élevé','llena en':'pleine dans','nueva en':'nouvelle dans','usa protección':'protège-toi','máx':'max','mín':'min'});}catch(e){}
})();
