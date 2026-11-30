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
.tdW{display:inline-flex;align-items:center;gap:3px}`;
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
function refill(){['tTown','cTown','saTown'].forEach(id=>{const s=$(id);if(s&&s.options.length&&typeof fillTowns==='function'){const v=s.value;fillTowns(s);if(id==='saTown')s.value=v;}});}
function ponPueblo(p){const nom=p.n,la=+p.pt[0],lo=+p.pt[1];
  // si es uno de la lista de siempre, se usa ese
  let i=TOWNS.slice(0,TOWNS_BASE).findIndex(t=>norm(t[0])===norm(nom)||nom.split(' / ').some(x=>norm(x)===norm(t[0]))||(Math.abs(t[1]-la)<.004&&Math.abs(t[2]-lo)<.005));
  if(i<0){TOWNS.length=TOWNS_BASE;TOWNS.push([nom,la,lo]);i=TOWNS_BASE;try{localStorage.setItem('townExtra',JSON.stringify([nom,la,lo]));}catch(e){}}
  refill();setTown(i);TW=null;tiempoFetch();}
window.bnaPonPueblo=ponPueblo;
(function buscador(){const ref=$('tTown');if(!ref||$('tdBusca'))return;const fila=ref.parentNode.classList.contains('taFila')?ref.parentNode:ref;
  const w=document.createElement('div');w.className='tdBus';
  w.innerHTML=`<input id="tdBusca" type="search" autocomplete="off" placeholder="Busca cualquier pueblo de Navarra…" aria-label="Buscar pueblo"><div class="tdRes" id="tdRes"></div>`;
  fila.after(w);const inp=$('tdBusca'),res=$('tdRes');
  const pinta=()=>{const q=norm(inp.value.trim());if(q.length<2){res.style.display='none';return;}
    const L=lista(),a=[],b=[];for(const p of L){const n=norm(p.n);if(n.startsWith(q)||n.split(' / ').some(x=>x.startsWith(q)))a.push(p);else if(n.includes(q))b.push(p);if(a.length>=8)break;}
    const r=a.concat(b).slice(0,8);
    res.innerHTML=r.length?r.map((p,k)=>`<button data-k="${k}"><span>${E(p.n)}</span><small>${p.alt!=null?Math.round(p.alt)+' m':''}</small></button>`).join(''):`<div class="note" style="padding:10px 14px">No hay ningún pueblo con ese nombre</div>`;
    res.style.display='block';res.querySelectorAll('button').forEach(bt=>bt.onclick=()=>{const p=r[+bt.dataset.k];inp.value='';res.style.display='none';inp.blur();ponPueblo(p);});};
  inp.addEventListener('focus',()=>cargaPueblos(pinta));inp.addEventListener('input',()=>cargaPueblos(pinta));
  document.addEventListener('click',e=>{if(!w.contains(e.target))res.style.display='none';});})();

/* ---------- 2 · «Cerca»: el pueblo más cercano de los 1.217 ---------- */
(function(){const b=$('tNear');if(!b||typeof myPos!=='function')return;
  b.onclick=async()=>{b.disabled=true;
    try{const p=await myPos();await new Promise(r=>cargaPueblos(r));let best=null,bd=1e9;
      for(const q of lista()){const dx=(q.pt[1]-p.lo)*Math.cos(p.la*Math.PI/180)*111,dy=(q.pt[0]-p.la)*111,d=Math.hypot(dx,dy);if(d<bd){bd=d;best=q;}}
      if(!best||bd>25)toast('📍 Estás fuera de Navarra: busca el pueblo a mano');
      else{ponPueblo(best);toast('📍 '+best.n+(bd>=1?' (a '+Math.round(bd)+' km)':''));}}
    catch(e){toast('📍 '+(e&&e.message||'No se pudo saber dónde estás'));}
    b.disabled=false;};})();

/* ---------- 3 · la consulta a Open‑Meteo, con viento, presión, nubes y visibilidad ---------- */
tiempoFetch=async function(){const t=TOWNS[TOWN]||TOWNS[0],now=$('tNow');if(!TW)now.innerHTML='<div class="note">Cargando el tiempo de '+E(t[0])+'…</div>';
  const u=`${OM}?latitude=${t[1]}&longitude=${t[2]}`+
    `&current=temperature_2m,apparent_temperature,relative_humidity_2m,wind_speed_10m,wind_gusts_10m,wind_direction_10m,weather_code,precipitation,pressure_msl,cloud_cover,visibility`+
    `&hourly=temperature_2m,precipitation,precipitation_probability,weather_code,freezing_level_height,wind_speed_10m,wind_gusts_10m,wind_direction_10m,relative_humidity_2m,snowfall`+
    `&daily=weather_code,temperature_2m_max,temperature_2m_min,precipitation_sum,precipitation_probability_max,sunrise,sunset,snowfall_sum,wind_speed_10m_max,wind_gusts_10m_max,wind_direction_10m_dominant,precipitation_hours`+
    `&past_days=1&forecast_days=7${TZ}`;
  const j=await getJSON(u);if(!j||!j.current){now.innerHTML='<div class="note">❌ No se pudo cargar el tiempo ahora. Prueba en un rato.</div>';return;}
  TW={j,town:t[0],la:t[1]};tiempoRender();extraRender();};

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
   <div><b>${Math.round(v)} km/h</b> <span class="note">de media</span> · <b>${Math.round(r)} km/h</b> <span class="note">en rachas</span></div></div></div>
  <div class="note" style="margin-top:8px"><span>Fuerza</span> <b>${bf}</b> <span>de 12</span> · ${BFN[bf]}</div>
  <div class="tdBf">${[...Array(12).keys()].map(n=>`<i style="${n<bf?`background:${bf>=8?'#c62828':bf>=6?'#ef6c00':V}`:''}"></i>`).join('')}</div>
  <div class="tdG">
   <div><span>Presión</span><b>${c.pressure_msl!=null?Math.round(c.pressure_msl)+' hPa':'—'}</b></div>
   <div><span>Nubes</span><b>${c.cloud_cover!=null?c.cloud_cover+' %':'—'}</b></div>
   <div><span>Visibilidad</span><b>${vis}</b></div>
   <div><span>Lluvia en la última hora</span><b>${fmtN(c.precipitation||0,1)} mm</b></div>
   ${cota!=null&&cota<2500?`<div><span>Cota de nieve aprox.</span><b>${cota} m</b></div>`:''}
  </div>`;}

function horas(el){const {j}=TW,h=j.hourly,n=new Date(),key=ymd(n)+'T'+String(n.getHours()).padStart(2,'0')+':00';let i0=h.time.indexOf(key);if(i0<0)i0=0;
  const DL=['domingo','lunes','martes','miércoles','jueves','viernes','sábado'],hoy=ymd(n);let filas='',dia='';
  for(let i=i0;i<Math.min(i0+48,h.time.length);i++){const t=h.time[i],d=t.slice(0,10),H=+t.slice(11,13);
    if(d!==dia){dia=d;const dt=new Date(d+'T12:00');const md=new Date(n);md.setDate(md.getDate()+1);
      filas+=`<tr class="dia"><td colspan="8">${d===hoy?'<span>Hoy</span> · ':d===ymd(md)?'<span>Mañana</span> · ':''}<span>${DL[dt.getDay()]}</span> ${dt.getDate()}</td></tr>`;}
    const mm=h.precipitation[i]||0,pp=h.precipitation_probability?h.precipitation_probability[i]:null,g=h.wind_direction_10m[i],v=h.wind_speed_10m[i],r=h.wind_gusts_10m[i],sn=h.snowfall?h.snowfall[i]||0:0;
    const k=g==null?-1:dirI(g),rc=r>=70?'r2':r>=50?'r1':'';
    filas+=`<tr class="${mm>=.1?'ll':''}"><td><b>${String(H).padStart(2,'0')}h</b></td><td style="font-size:18px">${wxIcon(h.weather_code[i],H)}</td><td><b>${Math.round(h.temperature_2m[i])}°</b></td>
      <td class="mm">${mm>=.1?fmtN(mm,1):'—'}${sn>=.1?` <span class="note">(${fmtN(sn,1)} cm)</span>`:''}</td><td>${pp!=null?pp+' %':'—'}</td>
      <td><span class="tdW">${flecha(g,15)}${k>=0?D8[k]:''} ${Math.round(v)}</span></td><td class="${rc}">${Math.round(r)}</td><td>${h.relative_humidity_2m?h.relative_humidity_2m[i]+' %':'—'}</td></tr>`;}
  el.innerHTML=`<b>Hora a hora (próximas 48 horas)</b>
  <div class="note">Lluvia en mm (litros por m²) en cada hora y, si nieva, en cm. Viento y rachas en km/h; la flecha marca hacia dónde sopla. Rachas de 50 o más en naranja y de 70 o más en rojo.</div>
  <div class="tdTab"><table><thead><tr><th>Hora</th><th>Cielo</th><th>Temp.</th><th>Lluvia</th><th>Prob.</th><th>Viento</th><th>Rachas</th><th>Humedad</th></tr></thead><tbody>${filas}</tbody></table></div>`;}

// viento en los 7 días: se añade a cada fila de «Próximos 7 días»
function dias(){const d=TW.j.daily,hoy=ymd(new Date()),rows=document.querySelectorAll('#tDays .dayr');if(!d.wind_speed_10m_max)return;let n=0;
  d.time.forEach((x,i)=>{if(x<hoy)return;const row=rows[n++];if(!row||row.querySelector('.tdDw'))return;const s=row.querySelector('.s')||row;
    const g=d.wind_direction_10m_dominant[i],k=g==null?-1:dirI(g),ph=d.precipitation_hours?d.precipitation_hours[i]:0;
    const sp=document.createElement('span');sp.className='tdDw';
    sp.innerHTML=`${ph>0?` · ${Math.round(ph)} <span>h de lluvia</span>`:''}<br><span class="tdW">${flecha(g,13)} <span>viento</span> ${k>=0?D8[k]+' ':''}${Math.round(d.wind_speed_10m_max[i])} km/h · <span>rachas</span> ${Math.round(d.wind_gusts_10m_max[i])}</span>`;
    s.appendChild(sp);});}

function pinta(){if(typeof TW==='undefined'||!TW||!TW.j||!TW.j.current)return;const T=tarjetas();if(!T)return;
  try{if(TW.j.current.wind_direction_10m!==undefined)ahora(T[0]);else T[0].innerHTML='';}catch(e){}
  try{if(TW.j.hourly.wind_direction_10m)horas(T[1]);}catch(e){}
  try{dias();}catch(e){}}
const _tr=tiempoRender;tiempoRender=function(){const r=_tr.apply(this,arguments);try{pinta();}catch(e){}return r;};
// si la pantalla ya tenía datos de antes (consulta vieja, sin viento), se vuelve a pedir con todo
if(typeof TW!=='undefined'&&TW&&TW.j&&TW.j.current&&TW.j.current.wind_direction_10m===undefined)TW=null;
})();
