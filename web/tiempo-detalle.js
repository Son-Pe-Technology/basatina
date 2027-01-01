/* =====================================================================
   🌦️ EL TIEMPO DE CUALQUIER PUEBLO DE NAVARRA, AL DETALLE (30 nov. 2026, lo pidió Pedro) — se carga el último
   1. Buscador con los 1.217 pueblos y lugares de Navarra (pueblos.js: Nomenclátor de IDENA), no solo los 29 de la lista.
      El pueblo elegido que no está en la lista va en un hueco extra al final de TOWNS (TOWNS_BASE, en index.html)
      y se guarda en el móvil (localStorage «townExtra»), así lo usan también el Inicio, el histórico, la lluvia…
   2. «Cerca» busca el pueblo más cercano de verdad entre los 1.217 (antes, el más cercano de los 29).
   3. Más datos de Open‑Meteo en la misma consulta (no gasta más llamadas):
      - Viento ahora: de dónde viene (flecha, punto cardinal y grados; cierzo / bochorno / viento sur), velocidad media,
        rachas y fuerza en la escala Beaufort; presión, nubes, visibilidad y cota de nieve.
      - «Hora a hora» de las próximas 48 horas: cielo, temperatura, lluvia (mm), probabilidad, viento con flecha y rachas, humedad.
      - En los 7 días, el viento máximo, las rachas y la dirección dominante.
   No toca de dónde salen los datos (Open‑Meteo, gratis y sin clave) ni el resto de la pantalla.
   ===================================================================== */
(function(){
const $=id=>document.getElementById(id);
if(!$('tNow')||typeof tiempoRender!=='function'||typeof TOWNS==='undefined'||typeof TOWNS_BASE==='undefined')return;
const V='#3d7031',M='#5b6660';
const E=s=>String(s==null?'':s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const norm=s=>String(s).normalize('NFD').replace(/[̀-ͯ]/g,'').toLowerCase();

const st=document.createElement('style');st.textContent=`
.tdBus{position:relative;margin-top:8px}
.tdBus input{width:100%;box-sizing:border-box;height:44px;border:1px solid rgba(29,45,35,.18);border-radius:22px;padding:0 16px;font:inherit;font-size:15px;background:#fff;color:#1d1d1d}
.tdRes{display:none;position:absolute;left:0;right:0;top:48px;z-index:30;background:#fff;border:1px solid rgba(29,45,35,.15);border-radius:14px;box-shadow:0 6px 20px rgba(0,0,0,.18);overflow:hidden}
.tdRes button{display:flex;justify-content:space-between;gap:8px;width:100%;border:0;border-bottom:1px solid #eef1ec;background:none;padding:11px 14px;font:inherit;font-size:15px;text-align:left;color:#1d1d1d;cursor:pointer}
.tdRes button:last-child{border-bottom:0}.tdRes button small{color:${M};flex:none}
.tdV{display:flex;align-items:center;gap:14px}
.tdFl{flex:none;width:64px;height:64px;border-radius:32px;background:#eef3ec;display:flex;align-items:center;justify-content:center}
.tdV .tdTxt{min-width:0}.tdV .tdTxt b{font-size:17px}
.tdG{display:grid;grid-template-columns:1fr 1fr;gap:8px;margin-top:10px}
.tdG>div{background:#f6f8f5;border-radius:12px;padding:8px 10px}.tdG span{display:block;font-size:12px;color:${M}}.tdG b{font-size:16px}
.tdBf{display:flex;gap:2px;margin-top:6px}.tdBf i{flex:1;height:6px;border-radius:3px;background:#e3e8e1}
.tdTab{max-height:440px;overflow:auto;margin-top:8px;border-radius:12px;border:1px solid #e6ebe4}
.tdTab table{width:100%;border-collapse:collapse;font-size:13.5px}
.tdTab th{position:sticky;top:0;background:#f1f4ef;color:${M};font-weight:600;font-size:11.5px;padding:6px 4px;text-align:center;z-index:1}
.tdTab td{padding:5px 4px;text-align:center;border-top:1px solid #eef1ec;white-space:nowrap}
.tdTab tr.dia td{background:#f6f8f5;text-align:left;font-weight:700;color:${V};padding:6px 8px}
.tdTab tr.ll td.mm{color:#1565c0;font-weight:700}.tdTab td.r1{color:#e65100;font-weight:700}.tdTab td.r2{color:#c62828;font-weight:800}
.tdW{display:inline-flex;align-items:center;gap:3px}
.tdTab tr.ar td:first-child{box-shadow:inset 4px 0 0 #3d7031}
.tdAe{margin-top:8px}.tdAe .f{display:grid;grid-template-columns:76px 1fr auto;gap:6px;align-items:center;padding:8px 2px;border-top:1px solid #eef1ec;font-size:13.5px}
.tdAe .f:first-child{border-top:0}.tdAe .f .t{font-weight:800;font-size:15px;text-align:right}`;
document.head.appendChild(st);

/* ---------- viento: dirección, nombre y fuerza ---------- */
const D8=['N','NE','E','SE','S','SO','O','NO'],DN=['norte','nordeste','este','sudeste','sur','suroeste','oeste','noroeste'];
const dirI=g=>Math.round(((g%360)+360)%360/45)%8;
// nombres de los vientos de aquí: el cierzo y el bochorno son de la Zona Media y la Ribera; el viento sur, de toda Navarra
function nombreViento(g,lat){if(g==null)return'';g=((g%360)+360)%360;
  if(g>=160&&g<=205)return'viento sur';if(lat<42.75&&g>=280&&g<=345)return'cierzo';if(lat<42.75&&g>=100&&g<=155)return'bochorno';return'';}
// escala Beaufort (km/h) con los nombres que usa AEMET
const BF=[1,6,12,20,29,39,50,62,75,89,103,118];
const BFN=['Calma','Ventolina','Flojito','Flojo','Bonancible','Fresquito','Fresco','Frescachón','Temporal','Temporal fuerte','Temporal duro','Temporal muy duro','Temporal huracanado'];
const beaufort=v=>{let b=0;while(b<BF.length&&v>=BF[b])b++;return b;};
// flecha hacia donde SOPLA el viento (el viento «del norte» va hacia el sur: la flecha apunta abajo)
const flecha=(g,s,c)=>g==null?'':`<svg width="${s}" height="${s}" viewBox="0 0 24 24" style="transform:rotate(${(g+180)%360}deg)" aria-hidden="true"><path d="M12 3l5 8h-3.5v10h-3V11H7z" fill="${c||V}"/></svg>`;

/* ---------- 1 · buscador de pueblos ---------- */
function cargaPueblos(cb){if(window.PUEBLOS)return cb();if(cargaPueblos.v){cargaPueblos.c.push(cb);return;}cargaPueblos.v=1;cargaPueblos.c=[cb];
  const s=document.createElement('script');s.src='pueblos.js';s.onload=()=>{cargaPueblos.c.forEach(f=>{try{f();}catch(e){}});cargaPueblos.c=[];};
  s.onerror=()=>{cargaPueblos.v=0;if(typeof toast==='function')toast('No se pudo cargar la lista de pueblos');};document.body.appendChild(s);}
const lista=()=>(window.PUEBLOS&&window.PUEBLOS.pueblos)||[];
function refill(){['cTown','saTown'].forEach(id=>{const s=$(id);if(s&&s.options.length&&typeof fillTowns==='function'){const v=s.value;fillTowns(s);if(id==='saTown')s.value=v;}});}
function ponPueblo(p){const nom=p.n,la=+p.pt[0],lo=+p.pt[1];
  // si es uno de la lista de siempre, se usa ese
  let i=TOWNS.slice(0,TOWNS_BASE).findIndex(t=>norm(t[0])===norm(nom)||nom.split(' / ').some(x=>norm(x)===norm(t[0]))||(Math.abs(t[1]-la)<.004&&Math.abs(t[2]-lo)<.005));
  if(i<0){TOWNS.length=TOWNS_BASE;TOWNS.push([nom,la,lo,p.m]);i=TOWNS_BASE;try{localStorage.setItem('townExtra',JSON.stringify([nom,la,lo,p.m]));}catch(e){}}
  refill();setTown(i);TW=null;tiempoFetch();}
window.bnaPonPueblo=ponPueblo;
(function buscador(){const ref=$('tTown');if(!ref||$('tdBusca'))return;const fila=ref.parentNode.classList.contains('taFila')?ref.parentNode:ref;
  const w=document.createElement('div');w.className='tdBus';
  w.innerHTML=`<input id="tdBusca" type="search" autocomplete="off" placeholder="O busca un pueblo o concejo…" aria-label="Buscar pueblo"><div class="tdRes" id="tdRes"></div>`;
  fila.after(w);const inp=$('tdBusca'),res=$('tdRes');
  const pinta=()=>{const q=norm(inp.value.trim());if(q.length<2){res.style.display='none';return;}
    const L=lista(),a=[],b=[];for(const p of L){const n=norm(p.n);if(n.startsWith(q)||n.split(' / ').some(x=>x.startsWith(q)))a.push(p);else if(n.includes(q))b.push(p);if(a.length>=8)break;}
    const r=a.concat(b).slice(0,8);
    res.innerHTML=r.length?r.map((p,k)=>`<button data-k="${k}"><span>${E(p.n)}</span><small>${p.alt!=null?Math.round(p.alt)+' m':''}</small></button>`).join(''):`<div class="note" style="padding:10px 14px">No hay ningún pueblo con ese nombre</div>`;
    res.style.display='block';res.querySelectorAll('button').forEach(bt=>bt.onclick=()=>{const p=r[+bt.dataset.k];inp.value='';res.style.display='none';inp.blur();aMano();ponPueblo(p);});};
  inp.addEventListener('focus',()=>cargaPueblos(pinta));inp.addEventListener('input',()=>cargaPueblos(pinta));
  document.addEventListener('click',e=>{if(!w.contains(e.target))res.style.display='none';});})();

/* ---------- 2 · «Cerca»: el pueblo más cercano de los 1.217 ---------- */
/* 17 dic. 2026 (Pedro: «que coja la ubicación en la que estás»): El tiempo SIGUE TU UBICACIÓN.
   · Al abrir la app y al volver a ella (como mucho cada 3 min) mira dónde estás y pone el pueblo o concejo más cercano.
     Solo si ya diste permiso de ubicación (no lo pide), y solo con una posición precisa (±3 km o mejor).
   · Si eliges un pueblo a mano (lista, buscador o municipio), se queda fijo y deja de seguirte.
   · Al pulsar «Cerca» vuelve a seguirte. Pide una posición NUEVA y precisa (antes valía una guardada de hasta 5 min:
     Pedro estaba en Pamplona y salía Caparroso). Se guarda en el móvil «townAuto» ('0' = fijo a mano). */
function aMano(){try{localStorage.setItem('townAuto','0');}catch(e){}}
(function(){const b=$('tNear');if(!b||typeof myPos!=='function')return;
  const fresca=typeof myPosFresca==='function'?myPosFresca:myPos;
  const sigo=()=>{try{return localStorage.getItem('townAuto')!=='0';}catch(e){return true;}};
  async function masCerca(la,lo){await new Promise(r=>cargaPueblos(r));let best=null,bd=1e9;
    for(const q of lista()){const dx=(q.pt[1]-lo)*Math.cos(la*Math.PI/180)*111,dy=(q.pt[0]-la)*111,d=Math.hypot(dx,dy);if(d<bd){bd=d;best=q;}}
    return [best,bd];}
  const yaEs=q=>{const t=TOWNS[TOWN];return t&&Math.abs(t[1]-q.pt[0])<0.004&&Math.abs(t[2]-q.pt[1])<0.005;};
  b.onclick=async()=>{b.disabled=true;
    try{toast('📍 Buscando dónde estás…');const p=await fresca();const [best,bd]=await masCerca(p.la,p.lo);
      if(!best||bd>25)toast('📍 Estás fuera de Navarra: busca el pueblo a mano');
      else{try{localStorage.setItem('townAuto','1');}catch(e){}ponPueblo(best);
        toast('📍 '+best.n+(bd>=1?' (a '+Math.round(bd)+' km)':'')+(p.acc>3000?' · ubicación poco precisa (±'+Math.round(p.acc/1000)+' km)':' · te sigue donde vayas'));}}
    catch(e){toast('📍 '+(e&&e.message||'No se pudo saber dónde estás'));}
    b.disabled=false;};
  const sel=$('tTown');if(sel)sel.addEventListener('change',aMano);
  // ¿ya hay permiso? (no se pide aquí: solo se usa si la persona ya lo dio alguna vez)
  async function permiso(){try{const s=JSON.parse(localStorage.getItem('bnBienv')||'{}');if(s.ok)return true;}catch(e){}
    try{if(navigator.permissions){const r=await navigator.permissions.query({name:'geolocation'});return r.state==='granted';}}catch(e){}return false;}
  let ult=0;
  async function sigue(){if(!sigo()||document.hidden||!navigator.geolocation||Date.now()-ult<3*60e3)return;
    if(!(await permiso()))return;ult=Date.now();
    navigator.geolocation.getCurrentPosition(async p=>{const c=p.coords;if(c.accuracy>3000)return;
      MYPOS={la:c.latitude,lo:c.longitude,acc:c.accuracy,t:Date.now()};
      const [best,bd]=await masCerca(c.latitude,c.longitude);if(!best||bd>25||yaEs(best)||!sigo())return;
      ponPueblo(best);toast('📍 El tiempo de '+best.n+', donde estás');},()=>{},{enableHighAccuracy:true,timeout:20000,maximumAge:60000});}
  setTimeout(sigue,3000);document.addEventListener('visibilitychange',()=>{if(!document.hidden)setTimeout(sigue,1500);});
})();

/* ---------- 3 · la consulta a Open‑Meteo, con viento, presión, nubes y visibilidad ---------- */
// AROME de Météo‑France (30 nov. 2026, lo pidió Pedro): el modelo más fino que llega a Navarra (1,5 km), unas 36‑42 horas.
// Es el que mejor saca el viento, las rachas y la lluvia en el monte. Se pide aparte y, hora a hora, sustituye a lo de
// Open‑Meteo «best match» donde tiene dato. Si falla o no tiene datos, se queda todo como estaba.
const AR_M=['meteofrance_arome_france_hd','meteofrance_arome_france'],AR_V=['temperature_2m','precipitation','wind_speed_10m','wind_gusts_10m','wind_direction_10m','relative_humidity_2m'];
function arome(j,ja){const marca={};try{if(!ja||!ja.hourly||!j.hourly)return marca;const H=j.hourly,A=ja.hourly,pos={};H.time.forEach((t,i)=>pos[t]=i);
    (A.time||[]).forEach((t,k)=>{const i=pos[t];if(i==null)return;
      for(const v of AR_V){if(!H[v])continue;for(const m of AR_M){const x=(A[v+'_'+m]||A[v]||[])[k];if(x!=null){H[v][i]=x;marca[t]=marca[t]||(m.endsWith('_hd')?'1,5':'2,5');break;}}}});}catch(e){}
  return marca;}
tiempoFetch=async function(){const t=TOWNS[TOWN]||TOWNS[0],now=$('tNow');if(!TW)now.innerHTML='<div class="note">Cargando el tiempo de '+E(t[0])+'…</div>';
  const u=`${OM}?latitude=${t[1]}&longitude=${t[2]}`+
    `&current=temperature_2m,apparent_temperature,relative_humidity_2m,wind_speed_10m,wind_gusts_10m,wind_direction_10m,weather_code,precipitation,pressure_msl,cloud_cover,visibility`+
    `&hourly=temperature_2m,precipitation,precipitation_probability,weather_code,freezing_level_height,wind_speed_10m,wind_gusts_10m,wind_direction_10m,relative_humidity_2m,snowfall`+
    `&daily=weather_code,temperature_2m_max,temperature_2m_min,precipitation_sum,precipitation_probability_max,sunrise,sunset,snowfall_sum,wind_speed_10m_max,wind_gusts_10m_max,wind_direction_10m_dominant,precipitation_hours`+
    `&past_days=1&forecast_days=7${TZ}`;
  // a la vez, el modelo AROME de Météo‑France (1,5 km y, si no llega, 2,5 km) para las próximas horas
  const ua=`${OM}?latitude=${t[1]}&longitude=${t[2]}&hourly=${AR_V.join(',')}&models=${AR_M.join(',')}&forecast_hours=48${TZ}`;
  const [j,ja]=await Promise.all([getJSON(u),getJSON(ua,0)]);if(!j||!j.current){if(!TW||TW.town!==t[0])now.innerHTML='<div class="note"><b>❌ Ahora no podemos darte el tiempo hora a hora.</b> Más abajo tienes la previsión oficial de AEMET, si está disponible. Prueba en un rato.</div>';try{aemetCard();}catch(e){}return;}   // 1 ene. 2027: si fallan Open‑Meteo y Noruega, al menos AEMET
  const ar=arome(j,ja);
  TW={j,town:t[0],la:t[1],ar};tiempoRender();
  try{if(TOWNS[TOWN]===t&&isBna())pvToma(j,t);}catch(e){}   // la tarjeta del Inicio y la cabecera, con el mismo dato
  extraRender();};

/* ---------- 4 · lo que se pinta ---------- */
function tarjetas(){let a=$('tdAhora'),h=$('tdHoras');const sec=$('t-tiempo');if(!sec)return;
  if(!a){a=document.createElement('div');a.className='card';a.id='tdAhora';const c=$('tNow').closest('.card');(c||sec.firstElementChild).after(a);}
  if(!h){h=document.createElement('div');h.className='card';h.id='tdHoras';const g=$('tH');const c=g&&g.closest('.card');(c||a).after(h);}
  return [a,h];}

function ahora(el){const {j,town}=TW,c=j.current,h=j.hourly,la=TW.la!=null?TW.la:(TOWNS[TOWN]||[0,42.8])[1];
  const g=c.wind_direction_10m,v=c.wind_speed_10m,r=c.wind_gusts_10m,bf=beaufort(v||0),nv=nombreViento(g,la),k=g==null?-1:dirI(g);
  // cota de nieve aproximada: nivel de congelación de la hora actual menos 300 m (como en los 7 días)
  const i0=h.time.indexOf(ymd(new Date())+'T'+String(new Date().getHours()).padStart(2,'0')+':00'),fl=i0>=0&&h.freezing_level_height?h.freezing_level_height[i0]:null;
  const cota=fl!=null?Math.max(0,Math.round((fl-300)/100)*100):null;
  const vis=c.visibility!=null?(c.visibility>=10000?'más de 10 km':c.visibility>=1000?fmtN(c.visibility/1000,1)+' km':Math.round(c.visibility)+' m'):'—';
  el.innerHTML=`<b><span>Viento ahora</span> · ${E(town)}</b>
  <div class="tdV" style="margin-top:8px"><div class="tdFl">${flecha(g,40)}</div>
   <div class="tdTxt">${k>=0?`<div><span>Viene del</span> <b>${DN[k]}</b> <span class="note">(${D8[k]} · ${Math.round(g)}°)</span></div>`:''}
   ${nv?`<div class="note"><b>${nv}</b></div>`:''}
   <div><b>${Math.round(v)} km/h</b> <span class="note">de media</span> ${r==null?'<span class="note">· sin dato de rachas</span>':`· <b>${Math.round(r)} km/h</b> <span class="note">en rachas</span>`}</div></div></div>
  <div class="note" style="margin-top:8px"><span>Fuerza</span> <b>${bf}</b> <span>de 12</span> · ${BFN[bf]}</div>
  <div class="tdBf">${[...Array(12).keys()].map(n=>`<i style="${n<bf?`background:${bf>=8?'#c62828':bf>=6?'#ef6c00':V}`:''}"></i>`).join('')}</div>
  <div class="tdG">
   <div><span>Presión</span><b>${c.pressure_msl!=null?Math.round(c.pressure_msl)+' hPa':'—'}</b></div>
   <div><span>Nubes</span><b>${c.cloud_cover!=null?c.cloud_cover+' %':'—'}</b></div>
   <div><span>Visibilidad</span><b>${vis}</b></div>
   <div><span>Lluvia en la última hora</span><b>${c.precipitation==null?'—':fmtN(c.precipitation,1)+' mm'}</b></div>
   ${cota!=null&&cota<2500?`<div><span>Cota de nieve aprox.</span><b>${cota} m</b></div>`:''}
  </div>`;}

function horas(el){const {j}=TW,h=j.hourly,n=new Date(),key=ymd(n)+'T'+String(n.getHours()).padStart(2,'0')+':00';let i0=h.time.indexOf(key);if(i0<0)i0=0;
  const DL=['domingo','lunes','martes','miércoles','jueves','viernes','sábado'],hoy=ymd(n);let filas='',dia='';
  for(let i=i0;i<Math.min(i0+48,h.time.length);i++){const t=h.time[i],d=t.slice(0,10),H=+t.slice(11,13);
    if(d!==dia){dia=d;const dt=new Date(d+'T12:00');const md=new Date(n);md.setDate(md.getDate()+1);
      filas+=`<tr class="dia"><td colspan="8">${d===hoy?'<span>Hoy</span> · ':d===ymd(md)?'<span>Mañana</span> · ':''}<span>${DL[dt.getDay()]}</span> ${dt.getDate()}</td></tr>`;}
    const mm=h.precipitation[i]||0,pp=h.precipitation_probability?h.precipitation_probability[i]:null,g=h.wind_direction_10m[i],v=h.wind_speed_10m[i],r=h.wind_gusts_10m[i],sn=h.snowfall?h.snowfall[i]||0:0;
    const k=g==null?-1:dirI(g),rc=r>=70?'r2':r>=50?'r1':'';
    filas+=`<tr class="${mm>=.1?'ll':''} ${TW.ar&&TW.ar[t]?'ar':''}"><td><b>${String(H).padStart(2,'0')}h</b></td><td style="font-size:18px">${wxIcon(h.weather_code[i],H)}</td><td><b>${Math.round(h.temperature_2m[i])}°</b></td>
      <td class="mm">${mm>=.1?fmtN(mm,1):'—'}${sn>=.1?` <span class="note">(${fmtN(sn,1)} cm)</span>`:''}</td><td>${pp!=null?pp+' %':'—'}</td>
      <td><span class="tdW">${flecha(g,15)}${k>=0?D8[k]:''} ${Math.round(v)}</span></td><td class="${rc}">${r==null?'—':Math.round(r)}</td><td>${h.relative_humidity_2m&&h.relative_humidity_2m[i]!=null?h.relative_humidity_2m[i]+' %':'—'}</td></tr>`;}
  el.innerHTML=`<b>Hora a hora (próximas 48 horas)</b>
  <div class="note">Lluvia en mm (litros por m²) en cada hora y, si nieva, en cm. Viento y rachas en km/h; la flecha marca hacia dónde sopla. Rachas de 50 o más en naranja y de 70 o más en rojo.</div>${Object.keys(TW.ar||{}).length?`<div class="note" style="margin-top:4px"><span style="display:inline-block;width:4px;height:12px;background:#3d7031;vertical-align:middle;margin-right:5px"></span><span>Las horas con raya verde vienen del modelo AROME de Météo‑France (1,5 km), el más fino para el viento y la lluvia en el monte.</span></div>`:''}
  <div class="tdTab"><table><thead><tr><th>Hora</th><th>Cielo</th><th>Temp.</th><th>Lluvia</th><th>Prob.</th><th>Viento</th><th>Rachas</th><th>Humedad</th></tr></thead><tbody>${filas}</tbody></table></div>`;}

// viento en los 7 días: se añade a cada fila de «Próximos 7 días»
function dias(){const d=TW.j.daily,hoy=ymd(new Date()),rows=document.querySelectorAll('#tDays .dayr');if(!d.wind_speed_10m_max)return;let n=0;
  d.time.forEach((x,i)=>{if(x<hoy)return;const row=rows[n++];if(!row||row.querySelector('.tdDw'))return;const s=row.querySelector('.s')||row;
    const g=d.wind_direction_10m_dominant[i],k=g==null?-1:dirI(g),ph=d.precipitation_hours?d.precipitation_hours[i]:0;
    const sp=document.createElement('span');sp.className='tdDw';
    sp.innerHTML=`${ph>0?` · ${Math.round(ph)} <span>h de lluvia</span>`:''}${d.wind_speed_10m_max[i]==null?'':`<br><span class="tdW">${flecha(g,13)} <span>viento</span> ${k>=0?D8[k]+' ':''}${Math.round(d.wind_speed_10m_max[i])} km/h${d.wind_gusts_10m_max[i]==null?'':` · <span>rachas</span> ${Math.round(d.wind_gusts_10m_max[i])}`}</span>`}`;
    s.appendChild(sp);});}


/* ---------- 5 · previsión oficial de AEMET del municipio (30 nov. 2026, lo pidió Pedro) ----------
   La prepara el robot tools/aemet_municipios.py tres veces al día (un archivo por municipio en la rama «aemet»):
   los móviles no preguntan nunca a AEMET, así la clave no se pasa de su límite por muchos usuarios que haya. */
const AE_URL='https://raw.githubusercontent.com/Son-Pe-Technology/basatina/aemet/m/';const AEC={};
function municipio(t,cb){if(t[3])return cb(String(t[3]));
  cargaPueblos(()=>{let best=null,bd=1e9;for(const q of lista()){const d=(q.pt[0]-t[1])**2+((q.pt[1]-t[2])*.73)**2;if(d<bd){bd=d;best=q;}}cb(best&&best.m?String(best.m):null);});}
// tildes mal guardadas por AEMET («AbÃ¡rzuza» → «Abárzuza»); el robot ya lo corrige, esto es para los archivos viejos
const fx=v=>{if(typeof v!=='string'||!/[ÃÂ]/.test(v))return v;try{return decodeURIComponent(escape(v));}catch(e){return v;}};
const per=(L,i)=>{if(!L||!L.length)return null;const a=L.find(x=>x[0]==='00-24');return a||L[0];};
async function aemetCard(){const sec=$('t-tiempo'),t=TOWNS[TOWN];if(!sec||!t)return;let el=$('tdAemet');
  if(!el){el=document.createElement('div');el.className='card';el.id='tdAemet';const d=$('tDays');const c=d&&d.closest('.card');(c||$('tdHoras')||sec.lastElementChild).after(el);}
  const quien=TOWN+'|'+t[0];el.dataset.q=quien;
  municipio(t,async m=>{if(!m||el.dataset.q!==quien){if(!m)el.style.display='none';return;}const cod='31'+m.padStart(3,'0');
    let J=AEC[cod];if(!J||Date.now()-J.at>30*60e3){const r=await getJSON(AE_URL+cod+'.json',0);if(r&&r.dias){J={r,at:Date.now()};AEC[cod]=J;}}
    if(el.dataset.q!==quien)return;if(!J){el.style.display='none';return;}el.style.display='';
    const r=J.r,hoy=ymd(new Date()),DL=['dom','lun','mar','mié','jue','vie','sáb'];
    const filas=r.dias.filter(d=>d.f>=hoy).map(d=>{const dt=new Date(d.f+'T12:00'),c=per(d.cielo),v=per(d.viento),pp=(d.pp||[]).map(x=>x[1]).filter(x=>x!=null),ra=(d.racha||[]).map(x=>x[1]).filter(x=>x!=null),co=per(d.cota);
      const extra=[pp.length?`<span>lluvia</span> ${Math.max(...pp)} %`:'',v&&v[1]&&v[1]!=='C'?`<span>viento</span> ${v[1]} ${v[2]} km/h`:v&&v[1]==='C'?'<span>calma</span>':'',ra.length?`<span>rachas</span> ${Math.max(...ra)}`:'',co&&co[1]?`<span>cota de nieve</span> ${co[1]} m`:''].filter(Boolean).join(' · ');
      return `<div class="f"><b>${d.f===hoy?'<span>Hoy</span>':`<span>${DL[dt.getDay()]}</span> ${dt.getDate()}`}</b><div><div>${E(c?fx(c[1]):'')}</div><div class="note">${extra}</div></div><div class="t">${d.tx!=null?d.tx+'°':''} <span class="note">${d.tn!=null?d.tn+'°':''}</span></div></div>`;}).join('');
    const el2=r.elab?new Date(r.elab).toLocaleString(LOC,{weekday:'short',day:'numeric',hour:'2-digit',minute:'2-digit'}):'';
    el.innerHTML=`<b><span>Previsión oficial de AEMET</span> · ${E(fx(r.n||''))}</b>
      <div class="note"><span>Es la del municipio entero, para compararla con la de arriba.</span>${el2?` <span>Elaborada:</span> ${el2}.`:''}</div>
      ${r.elab&&Date.now()-new Date(r.elab)>30*3600e3?`<div class="note"><b>⚠️ <span>AEMET no nos da una previsión más nueva. Mírala en su web antes de fiarte de esta.</span></b></div>`:''}
      <div class="tdAe">${filas}</div>
      <div class="note" style="margin-top:6px">© AEMET · <a href="#" class="bnaSrcA" data-url="https://www.aemet.es/es/eltiempo/prediccion/municipios/${norm(fx(r.n||'').split('/')[0]).replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'')}-id${cod}" style="color:var(--acc);text-decoration:underline">Ver en aemet.es ↗</a></div>`;});}

function pinta(){if(typeof TW==='undefined'||!TW||!TW.j||!TW.j.current)return;const T=tarjetas();if(!T)return;
  try{if(TW.j.current.wind_direction_10m!==undefined)ahora(T[0]);else T[0].innerHTML='';}catch(e){}
  try{if(TW.j.hourly.wind_direction_10m)horas(T[1]);}catch(e){}
  try{dias();}catch(e){}
  try{aemetCard();}catch(e){}}

/* ---------- 6 · los 272 municipios en el desplegable (30 nov. 2026, lo pidió Pedro) ----------
   Antes salían 29 pueblos. Ahora salen todos los municipios de Navarra por orden alfabético; cada uno con la posición de
   su pueblo principal (o del centro del valle si no hay ninguno con el mismo nombre). Sacado de pueblos.js (IDENA).
   El buscador de arriba sigue sirviendo para concejos y pueblos pequeños; si eliges uno, sale el primero de la lista. */
const MUNI=[["Abáigar",42.6479,-2.1425,"1"],["Abárzuza / Abartzuza",42.7268,-2.0226,"2"],["Abaurregaina / Abaurrea Alta",42.9035,-1.2047,"3"],["Abaurrepea / Abaurrea Baja",42.9099,-1.2168,"4"],["Aberin",42.6192,-2.0079,"5"],["Ablitas",41.9738,-1.6392,"6"],["Adiós",42.6875,-1.7361,"7"],["Aguilar de Codés",42.6128,-2.391,"8"],["Aibar / Oibar",42.5915,-1.3611,"9"],["Allín / Allin",42.7087,-2.0799,"11"],["Allo",42.568,-2.0203,"12"],["Altsasu / Alsasua",42.8952,-2.1693,"10"],["Améscoa Baja",42.7765,-2.1353,"13"],["Ancín / Antzin",42.6592,-2.1898,"14"],["Andosilla",42.3728,-1.9487,"15"],["Añorbe",42.6592,-1.714,"18"],["Ansoáin / Antsoain",42.8342,-1.6428,"16"],["Anue",42.9507,-1.6007,"17"],["Aoiz / Agoitz",42.7857,-1.3731,"19"],["Araitz",43.0289,-1.9984,"20"],["Arakil",42.913,-1.864,"25"],["Aranarache / Aranaratxe",42.7784,-2.2286,"21"],["Aranguren",42.7896,-1.5351,"23"],["Arano",43.1998,-1.8953,"24"],["Arantza",43.1959,-1.7252,"22"],["Aras",42.5621,-2.3545,"26"],["Arbizu",42.9149,-2.0384,"27"],["Arce / Artzi",42.8649,-1.3767,"28"],["Arellano",42.605,-2.0471,"30"],["Areso",43.0801,-1.9511,"31"],["Arguedas",42.1757,-1.5965,"32"],["Aria",42.9528,-1.2666,"33"],["Aribe",42.9428,-1.2614,"34"],["Armañanzas",42.5592,-2.284,"35"],["Arróniz",42.5881,-2.0919,"36"],["Arruazu",42.922,-1.9994,"37"],["Artajona",42.5908,-1.7638,"38"],["Artazu",42.692,-1.8398,"39"],["Atetz",42.942,-1.7058,"40"],["Auritz / Burguete",42.9904,-1.3345,"58"],["Ayegui / Aiegi",42.6571,-2.0375,"41"],["Azagra",42.3111,-1.8976,"42"],["Azuelo",42.6084,-2.3497,"43"],["Bakaiku",42.8915,-2.1035,"44"],["Barañáin / Barañain",42.8044,-1.6897,"901"],["Barásoain",42.6038,-1.6464,"45"],["Barbarin",42.6015,-2.1004,"46"],["Bargota",42.5613,-2.3127,"47"],["Barillas",41.9696,-1.6626,"48"],["Basaburua",43.0063,-1.7948,"49"],["Baztan",43.1464,-1.5236,"50"],["Beintza-Labaien",43.0862,-1.7495,"137"],["Beire",42.4545,-1.6199,"51"],["Belascoáin",42.7557,-1.8319,"52"],["Bera",43.2812,-1.6805,"250"],["Berbinzana",42.5274,-1.835,"53"],["Beriáin",42.7298,-1.6345,"905"],["Berrioplano / Berriobeiti",42.8525,-1.6922,"902"],["Berriozar",42.8356,-1.6716,"903"],["Bertizarana",43.1315,-1.625,"54"],["Betelu",43.0247,-1.9792,"55"],["Bidaurreta",42.775,-1.835,"253"],["Biurrun-Olcoz",42.6658,-1.682,"56"],["Buñuel",41.9795,-1.4467,"57"],["Burgui / Burgi",42.7209,-1.0031,"59"],["Burlada / Burlata",42.8259,-1.6161,"60"],["Cabanillas",42.0327,-1.5284,"62"],["Cabredo",42.6301,-2.4108,"63"],["Cadreita",42.2177,-1.6922,"64"],["Caparroso",42.3379,-1.6496,"65"],["Cárcar",42.3914,-1.9761,"66"],["Carcastillo",42.3779,-1.4425,"67"],["Cascante",41.9954,-1.6798,"68"],["Cáseda",42.524,-1.3671,"69"],["Castejón",42.1714,-1.69,"70"],["Castillonuevo / Gazteluberri",42.6782,-1.0447,"71"],["Cendea de Olza / Oltza Zendea",42.8233,-1.7697,"193"],["Cintruénigo",42.079,-1.8045,"72"],["Cirauqui / Zirauki",42.6757,-1.8899,"74"],["Ciriza / Ziritza",42.7908,-1.8261,"75"],["Cizur",42.7732,-1.7343,"76"],["Corella",42.1143,-1.7892,"77"],["Cortes",41.9229,-1.4198,"78"],["Desojo",42.5873,-2.2744,"79"],["Dicastillo",42.5956,-2.0286,"80"],["Donamaria",43.111,-1.6734,"81"],["Doneztebe / Santesteban",43.1315,-1.6682,"221"],["Echarri / Etxarri",42.7807,-1.8255,"83"],["El Busto",42.5485,-2.241,"61"],["Elgorriaga",43.138,-1.6887,"87"],["Enériz / Eneritz",42.6713,-1.728,"89"],["Eratsun",43.0828,-1.7953,"90"],["Ergoiena",42.8797,-2.0223,"91"],["Erro",42.9423,-1.4498,"92"],["Eslava",42.5644,-1.459,"94"],["Esparza de Salazar / Espartza Zaraitzu",42.8551,-1.0993,"95"],["Espronceda",42.5969,-2.3053,"96"],["Estella-Lizarra",42.6712,-2.031,"97"],["Esteribar",42.9074,-1.5387,"98"],["Etayo",42.617,-2.1556,"99"],["Etxalar",43.2332,-1.6368,"82"],["Etxarri Aranatz",42.9061,-2.0632,"84"],["Etxauri",42.7939,-1.7907,"85"],["Eulate",42.7772,-2.2102,"100"],["Ezcabarte",42.862,-1.6352,"101"],["Ezcároz / Ezkaroze",42.8861,-1.0966,"93"],["Ezkurra",43.085,-1.8241,"102"],["Ezprogui",42.5806,-1.4273,"103"],["Falces",42.3874,-1.7945,"104"],["Fitero",42.0592,-1.8597,"105"],["Fontellas",42.0271,-1.5762,"106"],["Funes",42.3152,-1.8012,"107"],["Fustiñana",42.0224,-1.4873,"108"],["Galar",42.7609,-1.6985,"109"],["Gallipienzo / Galipentzu",42.5241,-1.4104,"110"],["Gallués / Galoze",42.7841,-1.096,"111"],["Garaioa",42.9296,-1.2453,"112"],["Garde",42.7884,-0.9233,"113"],["Garínoain",42.6003,-1.6437,"114"],["Garralda",42.9476,-1.2846,"115"],["Genevilla",42.6436,-2.3906,"116"],["Goizueta",43.1725,-1.8647,"117"],["Güesa / Gorza",42.8063,-1.0951,"119"],["Guesálaz / Gesalatz",42.7562,-1.9137,"120"],["Guirguillano",42.718,-1.8781,"121"],["Hiriberri / Villanueva de Aezkoa",42.9459,-1.2305,"256"],["Huarte / Uharte",42.8257,-1.6015,"122"],["Ibargoiti",42.6758,-1.4456,"124"],["Igantzi",43.2249,-1.7009,"259"],["Igúzquiza",42.6445,-2.083,"125"],["Imotz",42.9536,-1.8002,"126"],["Irañeta",42.9233,-1.9451,"127"],["Irurtzun",42.9186,-1.8277,"904"],["Isaba / Izaba",42.8608,-0.9229,"128"],["Ituren",43.1289,-1.7069,"129"],["Iturmendi",42.8895,-2.1186,"130"],["Iza / Itza",42.8358,-1.729,"131"],["Izagaondoa",42.7327,-1.4197,"132"],["Izalzu / Itzaltzu",42.9132,-1.0538,"133"],["Jaurrieta",42.8875,-1.1349,"134"],["Javier",42.5932,-1.2146,"135"],["Juslapeña / Txulapain",42.9001,-1.706,"136"],["Lakuntza",42.9221,-2.0228,"138"],["Lana",42.7181,-2.2541,"139"],["Lantz",42.9984,-1.6196,"140"],["Lapoblación",42.6047,-2.4591,"141"],["Larraga",42.5578,-1.8498,"142"],["Larraona",42.7792,-2.2579,"143"],["Larraun",43.0007,-1.9088,"144"],["Lazagurría",42.4926,-2.2404,"145"],["Leache / Leatxe",42.6074,-1.4072,"146"],["Legarda",42.7114,-1.772,"147"],["Legaria",42.6485,-2.1732,"148"],["Leitza",43.0787,-1.9154,"149"],["Lekunberri",43.005,-1.9022,"908"],["Leoz / Leotz",42.6451,-1.5196,"150"],["Lerga",42.5659,-1.4997,"151"],["Lerín",42.4841,-1.9698,"152"],["Lesaka",43.2482,-1.704,"153"],["Lezaun",42.7766,-1.9946,"154"],["Liédena",42.6194,-1.275,"155"],["Lizoain-Arriasgoiti / Lizoainibar-Arriasgoiti",42.7978,-1.4674,"156"],["Lodosa",42.4221,-2.078,"157"],["Lónguida / Longida",42.776,-1.3697,"158"],["Los Arcos",42.5696,-2.1915,"29"],["Lumbier",42.6529,-1.3084,"159"],["Luquin",42.6117,-2.0995,"160"],["Luzaide / Valcarlos",43.0925,-1.3019,"248"],["Mañeru",42.6697,-1.8628,"161"],["Marañón",42.6293,-2.438,"162"],["Marcilla",42.3268,-1.738,"163"],["Mélida",42.3576,-1.5471,"164"],["Mendavia",42.4421,-2.2027,"165"],["Mendaza",42.6416,-2.2358,"166"],["Mendigorria",42.6273,-1.8377,"167"],["Metauten",42.6766,-2.1294,"168"],["Milagro",42.2425,-1.7658,"169"],["Mirafuentes",42.6221,-2.2789,"170"],["Miranda de Arga",42.4815,-1.8226,"171"],["Monreal / Elo",42.7047,-1.507,"172"],["Monteagudo",41.9618,-1.6913,"173"],["Morentin",42.6126,-2.0143,"174"],["Mues",42.6053,-2.2265,"175"],["Murchante",42.0326,-1.6575,"176"],["Murieta",42.6566,-2.1544,"177"],["Murillo el Cuende",42.398,-1.6313,"178"],["Murillo el Fruto",42.3928,-1.4629,"179"],["Muruzábal",42.688,-1.7712,"180"],["Navascués / Nabaskoze",42.7182,-1.1176,"181"],["Nazar",42.6372,-2.2797,"182"],["Obanos",42.6802,-1.787,"183"],["Ochagavía / Otsagabia",42.9057,-1.0903,"185"],["Oco",42.6386,-2.1653,"184"],["Odieta",42.9347,-1.644,"186"],["Oiz",43.11,-1.6857,"187"],["Oláibar",42.8972,-1.607,"188"],["Olazti / Olazagutía",42.8753,-2.197,"189"],["Olejua",42.6234,-2.1414,"190"],["Olite / Erriberri",42.4794,-1.6498,"191"],["Olóriz / Oloritz",42.6357,-1.6132,"192"],["Orbaizeta",42.9749,-1.2294,"195"],["Orbara",42.9663,-1.2426,"196"],["Orísoain",42.6001,-1.6038,"197"],["Orkoien",42.8234,-1.7057,"906"],["Oronz / Orontze",42.8693,-1.0979,"198"],["Oroz-Betelu / Orotz-Betelu",42.9064,-1.2967,"199"],["Orreaga / Roncesvalles",43.0094,-1.32,"211"],["Oteiza",42.619,-1.9535,"200"],["Pamplona / Iruña",42.8134,-1.6461,"201"],["Peralta / Azkoien",42.3375,-1.8068,"202"],["Petilla de Aragón",42.4617,-1.0922,"203"],["Piedramillera",42.6318,-2.2041,"204"],["Pitillas",42.4218,-1.6206,"205"],["Puente la Reina / Gares",42.6718,-1.8155,"206"],["Pueyo / Puiu",42.5652,-1.6482,"207"],["Ribaforada",41.9977,-1.5144,"208"],["Romanzado / Erromantzatua",42.6894,-1.2248,"209"],["Roncal / Erronkari",42.8085,-0.9563,"210"],["Sada",42.5866,-1.3987,"212"],["Saldias",43.0887,-1.7794,"213"],["Salinas de Oro / Jaitz",42.7756,-1.8884,"214"],["San Adrián",42.3391,-1.9336,"215"],["San Martín de Unx",42.5241,-1.5614,"217"],["Sangüesa / Zangoza",42.5762,-1.2832,"216"],["Sansol",42.5543,-2.2665,"219"],["Santacara",42.3744,-1.5542,"220"],["Sarriés / Sartze",42.8354,-1.1004,"222"],["Sartaguda",42.3824,-2.0565,"223"],["Sesma",42.4776,-2.0827,"224"],["Sorlada",42.6149,-2.2153,"225"],["Sunbilla",43.1641,-1.6717,"226"],["Tafalla",42.5263,-1.6767,"227"],["Tiebas-Muruarte de Reta",42.6942,-1.6395,"228"],["Tirapu",42.6569,-1.7025,"229"],["Torralba del Río",42.6094,-2.3311,"230"],["Torres del Río",42.5515,-2.2719,"231"],["Tudela",42.062,-1.6064,"232"],["Tulebras",41.9847,-1.678,"233"],["Úcar",42.6758,-1.7062,"234"],["Uharte Arakil",42.9204,-1.9692,"123"],["Ujué / Uxue",42.5062,-1.4995,"235"],["Ultzama",42.9861,-1.686,"236"],["Unciti",42.7478,-1.5014,"237"],["Unzué / Untzue",42.6525,-1.6263,"238"],["Urdazubi / Urdax",43.2664,-1.5032,"239"],["Urdiain",42.8868,-2.1365,"240"],["Urraúl Alto",42.7847,-1.2382,"241"],["Urraúl Bajo",42.6904,-1.3299,"242"],["Urroz",43.1003,-1.7079,"244"],["Urroz Villa / Urrotz",42.7786,-1.4594,"243"],["Urzainqui / Urzainki",42.8297,-0.9465,"245"],["Uterga",42.7076,-1.7584,"246"],["Uztárroz / Uztarroze",42.8918,-0.9407,"247"],["Val de Goñi / Goñerri",42.8307,-1.8842,"118"],["Valle de Egüés / Eguesibar",42.8249,-1.5498,"86"],["Valle de Elorz / Elortzibar",42.7277,-1.5904,"88"],["Valle de Ollo / Ollaran",42.8589,-1.8393,"194"],["Valle de Yerri / Deierri",42.7186,-1.9919,"260"],["Valtierra",42.1945,-1.6311,"249"],["Viana",42.5148,-2.3697,"251"],["Vidángoz / Bidankoze",42.8017,-1.0142,"252"],["Villafranca",42.2786,-1.7454,"254"],["Villamayor de Monjardín",42.6291,-2.1046,"255"],["Villatuerta",42.6589,-1.9928,"257"],["Villava / Atarrabia",42.8316,-1.6102,"258"],["Yesa",42.62,-1.1948,"261"],["Zabalza / Zabaltza",42.7786,-1.799,"262"],["Ziordia",42.8704,-2.2263,"73"],["Zizur Mayor / Zizur Nagusia",42.7846,-1.6893,"907"],["Zubieta",43.1243,-1.7424,"263"],["Zugarramurdi",43.2692,-1.5422,"264"],["Zúñiga",42.6937,-2.3003,"265"]];
// 3 dic. 2026 (Pedro): Zubiri con su propia previsión, aunque sea un concejo de Esteribar (la AEMET oficial es la de Esteribar, código 98).
// El 5.º dato distingue en el desplegable dos entradas con el mismo código de municipio.
MUNI.push(["Zubiri (Esteribar)",42.9306,-1.5039,"98","z"]);MUNI.sort((a,b)=>a[0].localeCompare(b[0],'es'));
const MK=x=>x[3]+(x[4]||'');
function llenaMun(){['tTown','cTown'].forEach(llenaUno);}   // cTown: histórico del clima (30 dic. 2026)
function llenaUno(id){const s=$(id);if(!s)return;const t=TOWNS[TOWN]||TOWNS[0];
  let sel=MUNI.find(x=>t[3]&&String(t[3])===x[3]&&Math.abs(x[1]-t[1])<.003&&Math.abs(x[2]-t[2])<.003)||MUNI.find(x=>Math.abs(x[1]-t[1])<.012&&Math.abs(x[2]-t[2])<.015&&(norm(x[0]).includes(norm(t[0].split(/[\/(]/)[0].trim()))||norm(t[0]).includes(norm(x[0].split('/')[0].trim()))));
  s.innerHTML=(sel?'':`<option value="x">${E(t[0])}</option>`)+MUNI.map(x=>`<option value="${MK(x)}">${E(x[0])}</option>`).join('');
  s.value=sel?MK(sel):'x';}
(function(){const s=$('tTown');if(!s)return;const c=$('cTown');
  if(c)c.onchange=e=>{const x=MUNI.find(m=>MK(m)===e.target.value);if(x){aMano();ponPueblo({n:x[0],pt:[x[1],x[2]],m:x[3]});climaFetch();}};
  s.onchange=e=>{const v=e.target.value;if(v==='x')return;const x=MUNI.find(m=>MK(m)===v);if(x){aMano();ponPueblo({n:x[0],pt:[x[1],x[2]],m:x[3]});}};
  const _st=setTown;setTown=function(i){_st(i);try{llenaMun();}catch(e){}};llenaMun();})();
const _tr=tiempoRender;tiempoRender=function(){const r=_tr.apply(this,arguments);try{pinta();}catch(e){}return r;};
// si la pantalla ya tenía datos de antes (consulta vieja, sin viento), se vuelve a pedir con todo
if(typeof TW!=='undefined'&&TW&&TW.j&&TW.j.current&&TW.j.current.wind_direction_10m===undefined)TW=null;
})();
