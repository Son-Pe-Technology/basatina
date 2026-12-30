/* =====================================================================
   🌊 RÍO BIDASOA (28 nov. 2026, lo pidió Pedro: «no tenemos nada del río Bidasoa»)
   El Bidasoa va al Cantábrico, así que el SAIH Ebro (de donde salen los demás ríos) no lo tiene.
   Sus datos son de la red del Gobierno de Navarra: el robot tools/rios_norte.py los lee cada 10 minutos
   y los deja en la rama «rios-norte» (norte.json). Aquí:
     · Botón «Bidasoa» en Ríos (al lado de Arga, Irati…): estaciones de arriba abajo (Baztan en Erratzu,
       Baztan en Oharriz, regata Zeberia, Bidasoa en Legasa y Ezkurra), con caudal, nivel, tendencia y estado.
     · Al tocar una estación, su gráfica de las últimas 24 horas (en la misma ventana que los demás ríos).
     · Previsión de los próximos días (GloFAS, Open‑Meteo), mapa del río y el Urumea en Goizueta.
   ===================================================================== */
(function(){
const $=id=>document.getElementById(id);
const seg=$('rivSeg');if(!seg||typeof rivShow!=='function')return;
const URL_J='https://raw.githubusercontent.com/Son-Pe-Technology/basatina/rios-norte/norte.json';
const X=s=>String(s==null?'':s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const fN=(v,d)=>v==null?'—':(typeof fmtN==='function'?fmtN(v,d):Number(v).toFixed(d));
const hora=h=>{const d=new Date(h),hoy=new Date();const hm=d.getHours()+':'+String(d.getMinutes()).padStart(2,'0');
  return d.toDateString()===hoy.toDateString()?hm:d.toLocaleDateString('es-ES',{day:'numeric',month:'short'})+' '+hm;};
let D=null,DT=0,GF={},MAP=null,SEL=null;

/* ---------- botón y pantalla ---------- */
seg.insertAdjacentHTML('beforeend','<button class="btn" data-r="bidasoa">Bidasoa</button>');
const vista=document.createElement('div');vista.id='cauBidView';vista.style.display='none';
vista.innerHTML=`<div class="note">Toca una estación para ver su gráfica de las últimas 24 horas.</div>
<div class="card"><b>🌊 Río Bidasoa y afluentes (de arriba abajo)</b>
 <div class="note">Nace en Baztan como río Baztan; desde Oronoz se llama Bidasoa y llega al mar entre Hondarribia y Hendaia. Es el único gran río navarro que va al Cantábrico.</div>
 <div id="bidList"><div class="note">Cargando…</div></div></div>
<div class="card"><b>🗺️ El río y sus estaciones</b><canvas id="bidMap" class="amMap" style="height:330px;margin-top:6px"></canvas><div id="bidSelI" class="note"></div></div>
<div class="card"><b>🏞️ Otros ríos navarros del Cantábrico</b><div id="bidOtros"></div></div>
<div class="note" id="bidFuente"></div>`;
const rv=$('cauRivView');(rv&&rv.parentNode||$('t-caudal')).insertBefore(vista,rv?rv.nextSibling:null);
const st=document.createElement('style');st.textContent=`
#cauBidView .st .bidEs{display:inline-block;padding:1px 8px;border-radius:9px;font-size:12px;font-weight:700;color:#fff;margin-left:4px}
#cauBidView .st .bidAfl{font-size:12px;font-weight:600;opacity:.7}`;document.head.appendChild(st);

const _rs=rivShow;
rivShow=function(r){if(r!=='bidasoa'){vista.style.display='none';return _rs.apply(this,arguments);}
  try{RIV=r;}catch(e){}
  seg.querySelectorAll('button').forEach(b=>b.classList.toggle('on',b.dataset.r===r));
  ['cauArgaView','cauRivView'].forEach(i=>{const e=$(i);if(e)e.style.display='none';});
  vista.style.display='';carga(false);};
seg.querySelector('[data-r="bidasoa"]').onclick=()=>rivShow('bidasoa');
const ref=$('cauRef');if(ref)ref.addEventListener('click',()=>{if(vista.style.display!=='none')carga(true);});

/* ---------- datos ---------- */
async function carga(fuerza){if(D&&!fuerza&&Date.now()-DT<5*60e3){pinta();return;}
  try{if(window.norteJSON)D=await norteJSON();else{const r=await fetch(URL_J+'?t='+Math.floor(Date.now()/60000),{cache:'no-store'});if(!r.ok)throw 0;D=await r.json();}DT=Date.now();}
  catch(e){if(!D){$('bidList').innerHTML='<div class="note">❌ No he podido leer los datos del Bidasoa. Prueba en un rato.</div>';return;}}
  pinta();previsión();}
async function previsión(){const L=(D&&D.est||[]).filter(e=>!GF[e.id]);if(!L.length||typeof getJSON!=='function')return;
  try{const j=await getJSON(`https://flood-api.open-meteo.com/v1/flood?latitude=${L.map(e=>e.pt[0]).join(',')}&longitude=${L.map(e=>e.pt[1]).join(',')}&daily=river_discharge&forecast_days=4`);
    const A=Array.isArray(j)?j:j?[j]:[];L.forEach((e,k)=>{const d=A[k]&&A[k].daily;if(d&&d.river_discharge)GF[e.id]=d.river_discharge;});pinta();}catch(e){}}

/* ---------- cómo está cada estación ---------- */
function estado(e){const s=e.estado||'',viejo=!e.h||Date.now()-e.h>3*3600e3;
  if(/fuera de servicio|aver/i.test(s))return ['Fuera de servicio','#9e9e9e',true];
  if(/alerta/i.test(s)&&!/pre/i.test(s))return [s,'#e53935'];
  if(/prealerta|aviso|precauci/i.test(s))return [s,'#f9a825'];
  if(viejo)return ['Sin datos recientes','#9e9e9e',true];
  return [s||'Normal','#43a047'];}
function tendencia(e){const s=(e.s||[]).filter(p=>p[1]!=null);if(s.length<4)return '';const a=s[s.length-3][1],b=s[s.length-1][1];
  if(b>a*1.05+.02)return '↗️ subiendo';if(b<a*.95-.02)return '↘️ bajando';return '➡️ estable';}
function prev(e){const g=GF[e.id];if(!g||g.length<3||!g[0])return '';const mx=Math.max(...g.slice(1,4).filter(v=>v!=null)),f=mx/Math.max(.05,g[0]);
  if(f>=2)return '🔮 Próximos días: puede crecer bastante';if(f>=1.25)return '🔮 Próximos días: subirá algo';if(f<=.8)return '🔮 Próximos días: bajará';return '🔮 Próximos días: sin grandes cambios';}
function fila(e){const [et,col,gris]=estado(e),afl=e.tipo==='afl';
  const sub=[e.nv!=null?'nivel '+fN(e.nv,2)+' m':'',gris?'':tendencia(e),e.h?(gris?'último dato ':'')+hora(e.h):''].filter(Boolean).join(' · ');
  const v=e.q!=null&&!gris?`${fN(e.q,2)} <span style="font-size:13px">m³/s</span>`:'—';
  return `<div class="st" data-b="${X(e.id)}" style="cursor:pointer"><div><b>${afl?'<span class="bidAfl">↳ afluente · </span>':''}${X(e.n)} <span class="note">📈</span></b>
    <div class="s">${X(sub)}<span class="bidEs" style="background:${col}">${X(et)}</span></div>${!gris&&prev(e)?`<div class="s">${prev(e)}</div>`:''}</div><div class="v">${v}</div></div>`;}
function pinta(){if(!D)return;const E=D.est||[];
  $('bidList').innerHTML=(D.t&&Date.now()-D.t>3*3600e3?`<div class="note"><b>⚠️ La web del Gobierno de Navarra no nos da estos datos desde el ${hora(D.t)}.</b> Volverán solos en cuanto responda.</div>`:'')+E.filter(e=>e.tipo!=='otro').map(fila).join('');
  $('bidOtros').innerHTML=E.filter(e=>e.tipo==='otro').map(fila).join('')||'<div class="note">—</div>';
  $('bidFuente').innerHTML=`Datos provisionales y sujetos a revisión ${fuTxt('Caudal y nivel: Gobierno de Navarra («El agua en Navarra» y Datos abiertos, CC BY 4.0). Previsión: GloFAS (Copernicus) vía Open-Meteo')} · leídos ${D.t?hora(D.t):''}. <b>⚠️ Ante el riesgo, haz caso siempre a los avisos oficiales.</b>`;
  mapa();}
vista.addEventListener('click',ev=>{const r=ev.target.closest('.st[data-b]');if(!r||!D)return;const e=D.est.find(x=>x.id===r.dataset.b);if(e){SEL=e.id;if(MAP)MAP.draw();grafica(e);}});

/* ---------- gráfica de 24 h (la misma ventana que los demás ríos) ---------- */
function grafica(e){const box=$('grBox'),cv=$('grC');if(!box||!cv)return;
  const S=(e.s||[]).filter(p=>p[1]!=null);box.style.display='flex';$('grTit').textContent=e.n+' · caudal';
  if(S.length<2||typeof fitCanvas!=='function'){$('grMsg').textContent=e.s&&e.s.length?'':'Esta estación no tiene la gráfica de las últimas horas'+(estado(e)[2]?' (ahora no manda datos).':'.');
    try{const x=fitCanvas(cv);x.clearRect(0,0,cv.clientWidth,LH(cv));}catch(x){}return;}
  const x=fitCanvas(cv),W=cv.clientWidth,H=LH(cv),V=S.map(p=>p[1]),mn=Math.min(...V),mx=Math.max(...V),pad=(mx-mn)*.15||Math.max(.05,mx*.1),lo=Math.max(0,mn-pad),hi=mx+pad;
  x.fillStyle='#0b1118';x.fillRect(0,0,W,H);const L=40,R=W-10,T=12,B=H-22,XX=i=>L+(R-L)*i/(S.length-1),Y=v=>B-(B-T)*(v-lo)/(hi-lo);
  x.strokeStyle='#2a3a4a';x.fillStyle='#93a4b5';x.font='10px system-ui';for(let k=0;k<=3;k++){const v=lo+(hi-lo)*k/3,y=Y(v);x.beginPath();x.moveTo(L,y);x.lineTo(R,y);x.stroke();x.fillText(fN(v,v<10?2:0),2,y+3);}
  const g=x.createLinearGradient(0,T,0,B);g.addColorStop(0,'rgba(59,167,255,.45)');g.addColorStop(1,'rgba(59,167,255,0)');
  x.beginPath();S.forEach((p,i)=>i?x.lineTo(XX(i),Y(p[1])):x.moveTo(XX(i),Y(p[1])));x.lineTo(R,B);x.lineTo(L,B);x.closePath();x.fillStyle=g;x.fill();
  x.beginPath();S.forEach((p,i)=>i?x.lineTo(XX(i),Y(p[1])):x.moveTo(XX(i),Y(p[1])));x.strokeStyle='#3ba7ff';x.lineWidth=2;x.stroke();
  const lab=h=>{const d=new Date(h);return d.getHours()+':'+String(d.getMinutes()).padStart(2,'0');};
  x.textAlign='center';x.fillStyle='#93a4b5';[0,Math.floor(S.length/2),S.length-1].forEach(i=>x.fillText(lab(S[i][0]),XX(i),H-6));x.textAlign='left';
  $('grMsg').textContent=`Ahora ${fN(V[V.length-1],2)} m³/s · mín ${fN(mn,2)} · máx ${fN(mx,2)} · últimas 24 horas (Gobierno de Navarra)`;}

/* ---------- mapa ---------- */
const PRIN=/^(r[ií]o\s+)?(bidasoa|baztan)(\s*\/\s*la bidassoa)?(\s+ibaia)?$/i,AFL=/^(r[ií]o\s+)?(ezkurra|ezcurra|zeberia|cebe?ria)(\s+ibaia)?$/i,URU=/urumea/i;
const nom=w=>[w.n,w.es,w.eu].filter(Boolean).map(s=>String(s).trim());
function mapa(){if(typeof NavMap!=='function')return;
  if(!window.RIOS_GEO&&!mapa.pide){mapa.pide=1;const s=document.createElement('script');s.src='rios.js';s.onload=()=>{if(MAP)MAP.draw();};document.body.appendChild(s);}
  if(MAP){MAP.draw();return;}
  MAP=NavMap('bidMap',(x,P,b,M)=>{
    if(window.RIOS_GEO){const W=RIOS_GEO.w||[],linea=w=>{x.beginPath();w.p.forEach((q,i)=>{const [px,py]=P(q[0],q[1]);i?x.lineTo(px,py):x.moveTo(px,py);});x.stroke();};
      x.strokeStyle='#1e88e5';x.lineWidth=1.1;x.globalAlpha=.35;W.forEach(w=>{const n=nom(w);if(!n.some(s=>PRIN.test(s)||AFL.test(s)))linea(w);});x.globalAlpha=1;
      x.lineCap='round';x.lineJoin='round';
      [['#fff',5],['#1565c0',2.6]].forEach(([c,lw])=>{x.strokeStyle=c;x.lineWidth=lw;W.forEach(w=>{if(nom(w).some(s=>AFL.test(s)||URU.test(s)))linea(w);});});
      [['#fff',7],['#0d47a1',4]].forEach(([c,lw])=>{x.strokeStyle=c;x.lineWidth=lw;W.forEach(w=>{if(nom(w).some(s=>PRIN.test(s)))linea(w);});});}
    (D&&D.est||[]).forEach(e=>{const [px,py]=P(e.pt[0],e.pt[1]),s=SEL===e.id;x.beginPath();x.arc(px,py,s?11:8,0,7);x.fillStyle=estado(e)[1];x.fill();x.strokeStyle=s?'#000':'#fff';x.lineWidth=s?3:2;x.stroke();});},
   (px,py,M)=>{let best=null,bd=24;(D&&D.est||[]).forEach(e=>{const [x,y]=M.P(e.pt[0],e.pt[1]),d=Math.hypot(x-px,y-py);if(d<bd){bd=d;best=e;}});
     const i=$('bidSelI');if(!best){SEL=null;M.draw();if(i)i.textContent='';return;}
     SEL=best.id;M.draw();const [et]=estado(best);if(i)i.innerHTML=`<b>${X(best.n)}</b> · ${best.q!=null&&!estado(best)[2]?fN(best.q,2)+' m³/s · ':''}${X(et)}`;});
  MAP.fit(43.06,43.36,-1.98,-1.36);}
})();
