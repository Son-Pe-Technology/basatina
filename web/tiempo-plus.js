/* =====================================================================
   ➕ EL TIEMPO · CINCO DATOS MÁS (29 dic. 2026, lo pidió Pedro) — se carga después de tiempo-cuadros.js
   1. Una frase debajo de la foto: «Hoy, 4° menos que ayer · 3° más de lo habitual» (desde las 18 h, la de mañana).
      Lo habitual = media de las máximas de los últimos 10 años en estas fechas (archivo de Open‑Meteo). Se baja UNA vez
      por pueblo y se guarda resumido en el móvil (localStorage «tpNorm»).
   2. Cuadro «Tender la ropa»: las mejores horas para secar, con lluvia, humedad, viento y sol de cada hora (los datos
      que la pantalla ya tiene: no pide nada más).
   3. Cuadro «Medido ayer»: lo que midió de verdad la estación de Meteo Navarra más cercana.
   4. «Mar de nubes»: solo sale los días en que es posible, con los miradores.
   3 y 4 salen de estaciones.json (rama «estaciones»; robot tools/estaciones_mar.py). Si no hay datos, no se enseña nada.
   ===================================================================== */
(function(){
const $=id=>document.getElementById(id);
const sec=$('t-tiempo');if(!sec||!$('tNow')||!$('tExtra')||typeof tiempoRender!=='function')return;
const URL_E='https://raw.githubusercontent.com/Son-Pe-Technology/basatina/estaciones/estaciones.json';
const E=s=>String(s==null?'':s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const F=(v,d=0)=>Number(v).toLocaleString('es-ES',{minimumFractionDigits:d,maximumFractionDigits:d});
const h2=h=>String(h).padStart(2,'0');
const mas=(d,n)=>{const x=new Date(d);x.setDate(x.getDate()+n);return x;};
const DL=['domingo','lunes','martes','miércoles','jueves','viernes','sábado'];

const st=document.createElement('style');st.textContent=`
#tpFrase{margin:10px 2px 0;font-size:15px;line-height:1.4;color:#1d1d1d}
/* la foto de arriba: el estilo de cristal pintaba «Sensación» y «Humedad» de blanco sobre blanco (29 dic. 2026) */
html body section#t-tiempo#t-tiempo #tNow#tNow .taMapa .taDer .taPill{background:rgba(20,24,34,.58)!important;border:1px solid rgba(255,255,255,.28)!important;color:#fff!important;border-radius:22px!important;padding:7px 13px!important;box-shadow:none!important}
html body section#t-tiempo#t-tiempo #tNow#tNow .taMapa .taDer .taPill *{color:#fff!important;background:none!important;border:0!important;box-shadow:none!important}
#tpFrase:empty,#tpMar:empty{display:none}
html body #t-tiempo #tpMar,html body #t-tiempo #tpFrase{background:none!important;border:0!important;box-shadow:none!important;padding:0!important}
html body #t-tiempo #tpMar{margin:10px 0 0!important}
#tpMar button{display:flex;width:100%;gap:12px;align-items:center;text-align:left;background:#eaf2f8;border:1px solid #c5d9e8;border-radius:18px;padding:12px 14px;font:inherit;color:#1d1d1d;cursor:pointer}
#tpMar .e{font-size:28px;line-height:1;flex:none}
#tpMar small{display:block;font-size:12.5px;color:#4b5a66;margin-top:2px;line-height:1.35}
.tpH{display:flex;align-items:center;gap:10px;padding:6px 0;border-bottom:1px solid #e8ede6;font-size:14px}
.tpH>b{flex:none;width:42px}.tpH .taB{flex:1}.tpH>span{flex:none;width:112px;text-align:right;font-size:12.5px;color:#5b6660}`;
document.head.appendChild(st);

/* ---------- 1 · comparado con ayer y con lo habitual ---------- */
let NORM={};try{NORM=JSON.parse(localStorage.getItem('tpNorm')||'{}')||{};}catch(e){}
const ANO=()=>new Date().getFullYear();
const kP=t=>(+t[1]).toFixed(2)+','+(+t[2]).toFixed(2);
const diaAno=s=>{const [y,m,d]=s.split('-').map(Number);return Math.min(364,Math.round((Date.UTC(2023,m-1,Math.min(d,m===2?28:31))-Date.UTC(2023,0,1))/864e5));};
// resume 10 años de máximas en 73 trozos de 5 días, suavizados con los de al lado (unas 150 máximas por trozo)
function resume(D){const s=Array(73).fill(0),n=Array(73).fill(0);D.time.forEach((t,i)=>{const v=D.temperature_2m_max[i];if(v==null)return;const k=Math.min(72,Math.floor(diaAno(t)/5));s[k]+=v;n[k]++;});
  if(n.some(x=>x<20))return null;return s.map((_,k)=>{const L=[(k+72)%73,k,(k+1)%73];return Math.round(L.reduce((a,j)=>a+s[j],0)/L.reduce((a,j)=>a+n[j],0)*10)/10;});}
const pidiendo={};
async function normal(t){const k=kP(t),g=NORM[k];if(g&&g.a===ANO())return g.v;if(pidiendo[k])return g?g.v:null;pidiendo[k]=1;
  const j=await getJSON(`${OMA}?latitude=${t[1]}&longitude=${t[2]}&start_date=${ANO()-10}-01-01&end_date=${ANO()-1}-12-31&daily=temperature_2m_max${TZ}`,0);
  const v=j&&j.daily&&j.daily.temperature_2m_max?resume(j.daily):null;if(!v)return g?g.v:null;
  const ks=Object.keys(NORM);if(ks.length>=12)delete NORM[ks[0]];NORM[k]={a:ANO(),v};try{localStorage.setItem('tpNorm',JSON.stringify(NORM));}catch(e){}return v;}
function textoFrase(d,ahora,nor){const man=ahora.getHours()>=18,f=ymd(man?mas(ahora,1):ahora),ref=ymd(man?ahora:mas(ahora,-1));
  const i=d.time.indexOf(f),r=d.time.indexOf(ref);if(i<0||r<0||d.temperature_2m_max[i]==null||d.temperature_2m_max[r]==null)return '';
  const a=Math.round(d.temperature_2m_max[i]),dif=a-Math.round(d.temperature_2m_max[r]),q=man?'que hoy':'que ayer';
  let s=`<b>${man?'Mañana':'Hoy'}</b>, `+(Math.abs(dif)<=1?`parecido a ${man?'hoy':'ayer'}`:`<b>${Math.abs(dif)}° ${dif>0?'más':'menos'}</b> ${q}`);
  if(nor){const n=nor[Math.min(72,Math.floor(diaAno(f)/5))],x=Math.round(a-n);
    s+=Math.abs(x)<3?' · normal para estas fechas':` · <b>${Math.abs(x)}° ${x>0?'más':'menos'}</b> de lo habitual en estas fechas`;}
  return s;}
function frase(){let el=$('tpFrase');if(!el){el=document.createElement('div');el.id='tpFrase';$('tNow').after(el);}
  const t=TOWNS[TOWN],j=TW&&TW.j;if(!t||!j||!j.daily||TW.town!==t[0]){el.innerHTML='';return;}
  const pon=n=>{if(TOWNS[TOWN]===t&&TW&&TW.j===j)el.innerHTML=textoFrase(j.daily,new Date(),n);};
  const g=NORM[kP(t)];pon(g&&g.v);if(!g||g.a!==ANO())setTimeout(()=>normal(t).then(n=>{if(n)pon(n);}).catch(()=>{}),2500);}

/* ---------- 2 · ¿tiendo la ropa? ----------
   Lo que seca es el aire con sitio para más agua (déficit de vapor), ayudado por el viento y el sol. 0–100 cada hora. */
const LIM=.1;
function seca(h,i){const T=h.temperature_2m[i],R=h.relative_humidity_2m&&h.relative_humidity_2m[i],w=h.wind_speed_10m[i]||0,wc=h.weather_code[i],H=+h.time[i].slice(11,13);
  if(T==null||R==null)return null;const moja=(h.precipitation[i]||0)>=LIM||((h.precipitation_probability||[])[i]||0)>=50||wc===45||wc===48;if(moja)return 0;
  const vpd=.6108*Math.exp(17.27*T/(T+237.3))*(1-R/100),sol=H>=10&&H<=17?(wc<=1?.35:wc===2?.2:0):0;
  return Math.round(Math.min(100,(vpd+sol)*(1+Math.min(w,35)/22)*48));}
function ropa(h,ahora,dd){const hoy=ymd(ahora),man=ymd(mas(ahora,1)),hh=ahora.getHours();
  for(const [f,ini] of [[hoy,Math.max(9,hh)],[man,9]]){const L=[],k=dd?dd.time.indexOf(f):-1,fin=k>=0&&dd.sunset&&dd.sunset[k]?Math.min(20,+dd.sunset[k].slice(11,13)):19;   // de noche no se cuenta
    h.time.forEach((t,i)=>{if(t.slice(0,10)!==f)return;const H=+t.slice(11,13);if(H<ini||H>=fin)return;const s=seca(h,i);if(s!=null)L.push({H,s,i});});
    if(L.length<4){if(f===hoy)continue;return null;}
    // el tramo seco más bueno: al menos 3 horas seguidas sin lluvia
    let mejor=null;for(let a=0;a<L.length;a++){let sum=0;for(let b=a;b<L.length;b++){if(L[b].s<=0)break;sum+=L[b].s;const n=b-a+1;if(n>=3&&(!mejor||sum>mejor.sum))mejor={a:L[a].H,b:L[b].H+1,sum,m:sum/n};}}
    const moja=L.some(x=>x.s===0);
    const nota=!mejor?0:mejor.sum>=200&&mejor.m>=40?3:mejor.sum>=85?2:1;
    return {f,hoy:f===hoy,L,mejor,nota,moja};}
  return null;}
// 29 dic. 2026: la previsión oficial de AEMET del municipio también cuenta. Si da lluvia de día (60 % o más) y Open‑Meteo no,
// se dice y no se da por «buen día»: con dos previsiones que no coinciden, mejor avisar.
const AE={};
function aemetPide(t){const k=t[0];if(AE[k]&&Date.now()-AE[k].at<30*60e3)return;AE[k]={at:Date.now(),d:AE[k]&&AE[k].d};
  const va=m=>{if(m)getJSON('https://raw.githubusercontent.com/Son-Pe-Technology/basatina/aemet/m/31'+String(m).padStart(3,'0')+'.json',0).then(r=>{if(r&&r.dias){AE[k].d=r.dias;cuadros();}}).catch(()=>{});};
  if(t[3])return va(t[3]);
  if(typeof pbLoad==='function'){const f=()=>{const L=window.PUEBLOS&&PUEBLOS.pueblos;if(!L)return;let b=null,bd=1e9;for(const q of L){const d=(q.pt[0]-t[1])**2+((q.pt[1]-t[2])*.73)**2;if(d<bd){bd=d;b=q;}}va(b&&b.m);};pbLoad(f);}}
// probabilidad de lluvia de AEMET entre la hora «de» y las 18 h, con los tramos más finos que traiga ese día
function aemetPp(dias,f,de){const d=(dias||[]).find(x=>x.f===f);if(!d||!d.pp)return null;const L=d.pp.map(([p,v])=>{const [a,b]=p.split('-').map(Number);return {a,b:b||24,v};}).filter(x=>x.v!=null&&x.b>de&&x.a<18);
  if(!L.length)return null;const w=Math.min(...L.map(x=>x.b-x.a));return Math.max(...L.filter(x=>x.b-x.a===w).map(x=>x.v));}
const RT=['Mejor dentro','Seca despacio','Se puede','Buen día'],RC=['#b0483a','#c98a1b','#7cb342','#2e7d32'];
function ropaTxt(R){if(!R)return '';if(R.ae&&R.nota)return `de ${R.mejor.a} a ${R.mejor.b} h, pero AEMET da lluvia (${R.ae} %)`;if(!R.nota)return 'lluvia, niebla o humedad casi todo el día';return `de ${R.mejor.a} a ${R.mejor.b} h`+(R.moja?' · fuera de ahí puede mojarse':'');}
function ropaDet(R,h){return `<div class="card"><b>${R.hoy?'Hoy':'Mañana'}: ${(R.ae&&R.nota?'Con cuidado':RT[R.nota]).toLowerCase()}</b><div class="note" style="margin:4px 0 8px">${R.nota?`Las mejores horas son ${ropaTxt(R)}.`:'No hay tres horas seguidas en las que compense tender fuera.'}${R.ae&&R.nota?' Ojo: las dos previsiones no coinciden, así que no la dejes fuera sin mirar el cielo.':''}</div>
  ${R.L.map(x=>`<div class="tpH"><b>${h2(x.H)} h</b><div class="taB"><i style="width:${Math.max(3,x.s)}%;background:${x.s===0?'#b0483a':x.s<17?'#c98a1b':x.s<40?'#7cb342':'#2e7d32'}"></i></div><span>${(h.precipitation[x.i]||0)>=LIM?'lluvia':((h.precipitation_probability||[])[x.i]||0)>=50?'puede llover':[45,48].includes(h.weather_code[x.i])?'niebla':Math.round(h.relative_humidity_2m[x.i])+' % · '+Math.round(h.wind_speed_10m[x.i])+' km/h'}</span></div>`).join('')}
  <div class="note" style="margin-top:8px">Cuanto más larga la barra, antes seca. A la derecha, la humedad y el viento. Es un cálculo de BasatiNA con la previsión de Open‑Meteo.</div></div>`;}

/* ---------- 3 y 4 · estaciones y mar de nubes ---------- */
let ES=null,ESt=0;
async function estaciones(){if(ES&&Date.now()-ESt<60*60e3)return ES;const j=await casaDatos('estaciones',URL_E,9*3600);/* si GitHub va tarde, del HP (casa-datos.js) */if(j&&(j.est||j.mar)){ES=j;ESt=Date.now();}return ES;}
const altPueblo=t=>{const j=TW&&TW.j;return j&&j.elevation!=null?j.elevation:null;};
// la más cercana, contando la altura: 100 m de desnivel «alejan» 2 km (una cumbre no representa al pueblo de abajo)
function cercana(t){if(!ES||!ES.est||!ES.dia)return null;const lim=ymd(mas(new Date(),-1));if(ES.dia<lim)return null;
  const al=altPueblo(t);let b=null;for(const e of ES.est){if(e.p==null&&e.tx==null)continue;const km=Math.hypot((e.la-t[1])*111.2,(e.lo-t[2])*111.2*Math.cos(t[1]*Math.PI/180)),c=km+(al!=null?Math.abs(e.a-al)/50:0);if(!b||c<b.c)b={e,km,c,dh:al!=null?e.a-al:0};}
  return b&&b.km<=25&&Math.abs(b.dh)<=450?b:null;}
const fechaL=f=>{const d=new Date(f+'T12:00');return DL[d.getDay()]+' '+d.getDate();};
const lluviaTxt=p=>p==null?null:p<.1?'no llovió':(p<10?F(p,1):F(p))+' l/m²';
function medDet(b){const e=b.e,fila=(l,v)=>v?`<div class="st"><span>${l}</span><b>${v}</b></div>`:'';
  const T=ES.est,top=(k,n)=>T.filter(x=>x[k]!=null).sort((a,c)=>n*(c[k]-a[k]))[0],pm=top('p',1),rm=top('r',1),fm=top('tn',-1);
  return `<div class="card"><b>${E(e.n)}</b><div class="note">${e.a} m de altitud · a ${b.km<1?'menos de 1':F(b.km)} km · ${fechaL(ES.dia)}</div>
   ${fila('💧 Lluvia',e.p==null?null:e.p<.1?'nada':F(e.p,1)+' l/m²')}${fila('🌡️ Máxima',e.tx==null?null:F(e.tx,1)+'°')}${fila('❄️ Mínima',e.tn==null?null:F(e.tn,1)+'°')}${fila('💨 Racha más fuerte',e.r==null?null:F(e.r)+' km/h')}</div>
   <div class="card"><b>Lo más destacado en Navarra</b>${pm&&pm.p>=.1?fila('💧 Donde más llovió',`${E(pm.n)}: ${F(pm.p,1)} l/m²`):fila('💧 Lluvia','nada en ninguna estación')}${rm?fila('💨 Más viento',`${E(rm.n)}: ${F(rm.r)} km/h`):''}${fm?fila('❄️ Más frío',`${E(fm.n)}: ${F(fm.tn,1)}°`):''}</div>
   <div class="note">Medidas de las estaciones automáticas de Meteo Navarra (meteo.navarra.es). Son provisionales y pueden corregirse. En las cumbres suele llover más de lo que se mide.</div>`;}
function marHoy(){if(!ES||!ES.mar||!ES.hecho||Date.now()-new Date(ES.hecho)>30*36e5)return [];const n=new Date(),hoy=ymd(n),man=ymd(mas(n,1));
  const L=ES.mar.filter(x=>x.f===hoy&&x.h>n.getHours());return L.length?L:ES.mar.filter(x=>x.f===man);}
function marPinta(){let el=$('tpMar');if(!el){el=document.createElement('div');el.id='tpMar';($('tpFrase')||$('tNow')).after(el);}
  const L=marHoy();if(!L.length){el.innerHTML='';return;}const hoy=L[0].f===ymd(new Date()),ns=L.slice(0,2).map(x=>E(x.n)).join(' y ');
  const h=`<button type="button"><span class="e">☁️</span><span><b>Posible mar de nubes ${hoy?'hoy':'mañana'}</b><small>Desde ${ns}, de ${Math.min(...L.map(x=>x.de))} a ${Math.max(...L.map(x=>x.h))}\u00a0h</small></span></button>`;
  if(el.dataset.h===h&&el.firstChild)return;el.innerHTML=h;el.dataset.h=h;
  el.firstChild.onclick=()=>abre('☁️ Mar de nubes',`<div class="card"><b>${hoy?'Hoy':'Mañana'} puede haber niebla abajo y sol arriba</b>${L.map(x=>`<div class="st"><div><b>${E(x.n)}</b><div class="s">${x.a} m · sobre ${E(x.v)}</div></div><b>${x.de}–${x.h} h</b></div>`).join('')}</div>
   <div class="note">Es una previsión experimental de BasatiNA: compara la humedad del aire a distintas alturas (modelo ICON, por Open‑Meteo). Puede fallar. Si subes, mira antes el estado de la carretera: con niebla en el valle puede haber hielo.</div>`);}

/* ---------- pantalla de detalle (la misma de los otros cuadros: #taPant, la cierran también «atrás» y el menú) ---------- */
function abre(tit,html){const v=$('taPant');if(v)v.remove();const y=window.scrollY,P=document.createElement('div');P.id='taPant';P.setAttribute('role','dialog');
  P.innerHTML=`<div class="taPC"><button type="button">← Volver</button><b>${tit}</b></div><div class="taPB">${html}</div>`;
  const hd=document.querySelector('header');P.style.setProperty('--taTop',Math.max(0,hd?Math.round(hd.getBoundingClientRect().bottom):0)+'px');
  document.body.appendChild(P);document.documentElement.style.overflow='hidden';
  P.querySelector('button').onclick=()=>{P.remove();document.documentElement.style.overflow='';window.scrollTo(0,y);};}

/* ---------- los dos cuadros ---------- */
const svg=p=>`<svg width="16" height="16" viewBox="0 0 24 24" aria-hidden="true"><g fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${p}</g></svg>`;
const IR=svg('<path d="M8 4 3 7l2 4 2-1v10h10V10l2 1 2-4-5-3a4 4 0 0 1-8 0z"/>'),IM=svg('<path d="M12 21v-9M8 21h8M5 9a7 7 0 0 1 14 0M8.500 10a3.500 3.500 0 0 1 7 0"/>');
function cuadro(g,k,html,go){let c=g.querySelector(`[data-tp="${k}"]`);if(!html){if(c)c.remove();return;}
  if(!c){c=document.createElement('div');c.className='taC tcBt';c.dataset.tp=k;c.setAttribute('role','button');c.tabIndex=0;g.appendChild(c);
    c.addEventListener('click',()=>c._go&&c._go());c.addEventListener('keydown',e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();c._go&&c._go();}});}
  c._go=go;if(c.dataset.h!==html){c.innerHTML=html;c.dataset.h=html;}}
let ocupado=false;
function cuadros(){if(ocupado)return;ocupado=true;try{const g=$('tExtra').querySelector('.taG'),t=TOWNS[TOWN];if(!g||!TW||!TW.j||!t||TW.town!==t[0])return;
    const h=TW.j.hourly,R=h&&h.relative_humidity_2m?ropa(h,new Date(),TW.j.daily):null;aemetPide(t);
    if(R&&AE[t[0]]&&AE[t[0]].d){const p=aemetPp(AE[t[0]].d,R.f,R.L[0].H);if(p>=60){R.ae=p;R.nota=Math.min(R.nota,1);}}
    cuadro(g,'ropa',R?`<span class="taL">${IR}<span>Tender la ropa</span></span><span class="taV" style="font-size:18px;color:${RC[R.nota]}">${R.ae&&R.nota?'Con cuidado':RT[R.nota]}</span><span class="taS">${R.hoy?'hoy':'mañana'}, ${ropaTxt(R)}</span>`:'',()=>abre('👕 Tender la ropa',ropaDet(R,h)));
    const b=cercana(t);
    cuadro(g,'med',b?`<span class="taL">${IM}<span>Medido ayer</span></span><span class="taV" style="font-size:18px">${lluviaTxt(b.e.p)||F(b.e.tx,1)+'°'}</span><span class="taS">${[b.e.tx!=null&&b.e.p!=null?'máx '+F(b.e.tx)+'°':'',b.e.r!=null?'racha '+F(b.e.r)+' km/h':''].filter(Boolean).join(' · ')}<br>${E(b.e.n)}</span>`:'',()=>abre('📏 Medido ayer',medDet(b)));
  }catch(e){console.error('tiempo-plus',e);}finally{ocupado=false;}}
function todo(){try{frase();}catch(e){console.error('tiempo-plus',e);}cuadros();estaciones().then(()=>{marPinta();cuadros();}).catch(()=>{});}
const _tr=tiempoRender;tiempoRender=function(){const r=_tr.apply(this,arguments);todo();return r;};
// la rejilla se rehace al llegar el aire y el polen: se vuelven a poner los dos cuadros
let tm=null;new MutationObserver(()=>{if(!tm)tm=setTimeout(()=>{tm=null;cuadros();},150);}).observe($('tExtra'),{childList:true,subtree:true});
if(typeof TW!=='undefined'&&TW&&TW.j)todo();
try{const T={'Tender la ropa':['Arropa zabaldu','Drying clothes','Étendre le linge'],'Medido ayer':['Atzo neurtua','Measured yesterday','Mesuré hier'],'Mejor dentro':['Hobe barruan','Better indoors','Plutôt à l’intérieur'],'Seca despacio':['Poliki lehortzen da','Dries slowly','Sèche lentement'],'Se puede':['Egin daiteke','You can','C’est possible'],'Buen día':['Egun ona','Good day','Bonne journée']};
  ['eu','en','fr'].forEach((l,i)=>Object.keys(T).forEach(k=>{I18N[l][k]=T[k][i];}));}catch(e){}
window.tpPrueba={aemetPp,textoFrase,resume,ropa,seca,diaAno};
})();
