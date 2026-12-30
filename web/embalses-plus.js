/* =====================================================================
   💧 EMBALSES: CÓMO VAN, PARA QUÉ SIRVE CADA UNO, Y EN LA WEB (29 dic. 2026, lo pidió Pedro)
   Datos: «rutas_casa»/radar/embalses.json, del servidor de casa (raspberry/rios/cronicas_datos.py), cada hora, del SAIH Ebro.
   - App: lo de siempre (el móvil lee el SAIH) y, entre el resumen y las fichas, esta tarjeta.
   - Web e iPhone: el resumen y esta tarjeta, con lo que entra y lo que sale.
   ===================================================================== */
(function(){
const $=i=>document.getElementById(i),sum=$('emSum'),lis=$('emList');if(!sum||!lis)return;
const WEB=typeof APP==='undefined'||!APP;
const X=s=>String(s==null?'':s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const fN=(v,d)=>v==null?'—':typeof fmtN==='function'?fmtN(v,d):Number(v).toFixed(d);
const dia=t=>new Date(t).toLocaleDateString('es-ES',{day:'numeric',month:'short'});
const hora=t=>{const d=new Date(t);return (d.toDateString()===new Date().toDateString()?'':dia(t)+' ')+d.getHours()+':'+String(d.getMinutes()).padStart(2,'0');};
// río, capacidad (hm³) y para qué sirve. Fuentes: informes de embalses de la CHE, MITECO (inventario de presas), Mancomunidad de la
// Comarca de Pamplona, Plan Director del ciclo del agua de Navarra. Mairaga: portal.chebro.es/mairaga (obra acabada el 31/12/1988).
const INF=[
 [/yesa/i,'Río Aragón',447,'En marcha desde 1959. Riega las Bardenas, en Navarra y Aragón, por el canal de Bardenas, y da agua de boca a pueblos de las dos comunidades. La mayor parte del agua queda en la provincia de Zaragoza.'],
 [/itoiz/i,'Río Irati, con el Urrobi',418,'Construido a principios de este siglo. Llena el Canal de Navarra: riego y agua de boca, también para la Comarca de Pamplona y la Zona Media. Ayuda a frenar las riadas y produce electricidad.'],
 [/alloz/i,'Río Salado',65,'Se empezó a construir en 1930 y su presa fue una de las primeras de España con esa forma de bóveda. Sirve para regar y producir electricidad. También se usa para el baño, la vela y la pesca.'],
 [/eug[ui]/i,'Río Arga',21.4,'Inaugurado en 1973 para dar agua a la Comarca de Pamplona. En verano mantiene un caudal mínimo en el Arga y tiene una central eléctrica al pie de la presa.'],
 [/irabia/i,'Río Irati, en la Selva de Irati',13.8,'De 1925, y ampliado cuatro veces. Nació ligado a la explotación de la madera de Irati. Hoy sirve para producir electricidad.'],
 [/nagore/i,'Río Urrobi',4.7,'Una presa pequeña en la cola de Itoiz, junto al pueblo de Nagore. Mantiene el agua casi siempre al mismo nivel, para que no quede una franja de barro cuando Itoiz baja, y favorece a las plantas de ribera y a las aves.'],
 [/urdalur/i,'Río Altzania',5,'Terminado en 1992. Da agua de boca a Sakana.'],
 [/mairaga/i,'Regata de Mairaga, que va al Cidacos',2.35,'Terminado en 1988, en Olóriz. Da agua de boca a la Zona Media, que también la recibe de Itoiz.']];
const inf=n=>INF.find(x=>x[0].test(n))||[0,'',null,''];
let D=null,DT=0,P=null,AB=null;
async function lee(f){if(D&&!f&&Date.now()-DT<10*60e3)return D;if(P)return P;
  P=(async()=>{const c=new AbortController(),tm=setTimeout(()=>c.abort(),10000);
    try{const b=typeof keyGet==='function'?String((await keyGet('rutas_casa'))||'').trim().replace(/\/+$/,''):'';if(!b.startsWith('https://'))throw 0;
      const r=await fetch(b+'/radar/embalses.json?t='+Math.floor(Date.now()/300000),{cache:'no-store',signal:c.signal});if(!r.ok)throw 0;const j=await r.json();if(!j||!j.emb)throw 0;D=j;DT=Date.now();}catch(e){}
    clearTimeout(tm);P=null;return D;})();return P;}

/* cuánto ha cambiado en 7 días (o desde el primer dato, si hay menos) */
function cambio(e){const s=e.s||[];if(s.length<2)return null;const fin=s[s.length-1],obj=fin[0]-7*864e5;
  let a=s[0];s.forEach(p=>{if(Math.abs(p[0]-obj)<Math.abs(a[0]-obj))a=p;});const d=(fin[0]-a[0])/864e5;if(d<1)return null;
  return {v:fin[1]-a[1],t:d>=6.5?'en 7 días':'desde el '+dia(a[0])};}
function flecha(c,cap){if(!c)return '';const m=Math.max(.05,(cap||0)*.0005),dec=Math.abs(c.v)<1?2:1;
  return Math.abs(c.v)<m?`➡️ Casi igual ${c.t}`:`${c.v>0?'⬆️ Ha subido':'⬇️ Ha bajado'} ${fN(Math.abs(c.v),dec)} hm³ ${c.t}`;}
function grafica(e){const s=e.s||[];if(s.length<4)return '<div class="note">La gráfica saldrá cuando haya más días apuntados.</div>';
  const W=320,H=120,L=38,R=8,T=10,B=22,v=s.map(p=>p[1]),mn=Math.min(...v),mx=Math.max(...v),pad=Math.max((mx-mn)*.15,mx*.01,.02),lo=Math.max(0,mn-pad),hi=mx+pad,t0=s[0][0],t1=s[s.length-1][0];
  const x=t=>L+(W-L-R)*(t-t0)/(t1-t0),y=q=>T+(H-T-B)*(1-(q-lo)/(hi-lo)),pt=s.map(p=>x(p[0]).toFixed(1)+','+y(p[1]).toFixed(1)).join(' '),dc=hi-lo<1?2:hi-lo<10?1:0;
  return `<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="Agua embalsada, de ${fN(v[0],1)} a ${fN(v[v.length-1],1)} hectómetros cúbicos" style="width:100%;height:auto;display:block;margin-top:6px">
   ${[lo+(hi-lo)*.1,(lo+hi)/2,hi-(hi-lo)*.1].map(q=>`<line x1="${L}" x2="${W-R}" y1="${y(q)}" y2="${y(q)}" stroke="#d5ddd8" stroke-width="1"/><text x="${L-5}" y="${y(q)+3.5}" text-anchor="end" font-size="10" fill="#5b6b62">${fN(q,dc)}</text>`).join('')}
   <polygon points="${L},${H-B} ${pt} ${x(t1)},${H-B}" fill="#2f8fd8" opacity=".14"/><polyline points="${pt}" fill="none" stroke="#1f77b8" stroke-width="2" stroke-linejoin="round" stroke-linecap="round"/>
   <circle cx="${x(t1)}" cy="${y(v[v.length-1])}" r="3.5" fill="#1f77b8"/><text x="${L}" y="${H-6}" font-size="10" fill="#5b6b62">${dia(t0)}</text><text x="${W-R}" y="${H-6}" text-anchor="end" font-size="10" fill="#5b6b62">${dia(t1)}</text></svg>
   <div class="note" style="text-align:center">Agua embalsada, en hm³. La escala no empieza en cero, para que se vea el cambio.</div>`;}
const barra=p=>p==null?'':`<div style="height:10px;background:#dfe7e3;border-radius:5px;overflow:hidden;margin-top:6px"><div style="width:${Math.max(0,Math.min(100,p))}%;height:100%;background:#2f8fd8"></div></div>`;

const c=document.createElement('div');c.className='card';c.id='emPlus';sum.after(c);
const st=document.createElement('style');st.textContent=`#emPlus details{border-top:1px solid var(--line);padding:10px 0}#emPlus details:first-of-type{border-top:0}
#emPlus summary{list-style:none;cursor:pointer}#emPlus summary::-webkit-details-marker{display:none}
#emPlus .epT{display:flex;justify-content:space-between;align-items:baseline;gap:10px}#emPlus .epT b{font-size:16px}#emPlus .epM{color:#2e5a25;font-weight:700;font-size:13px}
#emPlus details[open] .epM{display:none}#emPlus .epD{display:flex;flex-wrap:wrap;gap:4px 16px;margin-top:8px;font-size:14px}${WEB?'#emList{display:none!important}':''}`;document.head.appendChild(st);
function pinta(){if(!D){c.innerHTML='<b>📈 Cómo van los embalses</b><div class="note">Ahora no hay datos. Prueba en un rato.</div>';if(WEB)sum.innerHTML='<b>💧 Embalses de Navarra</b><div class="note">❌ No he podido leer los embalses ahora. Prueba en un rato.</div>';return;}
  const L=Object.entries(D.emb).map(([k,e])=>({k,...e})).sort((a,b)=>b.vol-a.vol),tot=L.reduce((s,e)=>s+e.vol,0),viejo=Date.now()-D.gen*1000>4*3600e3;
  if(WEB){const cs=L.map(cambio).filter(Boolean),dt=cs.reduce((s,x)=>s+x.v,0),mis=cs.length===L.length&&new Set(cs.map(x=>x.t)).size===1;
    sum.innerHTML=`<b>💧 Embalses de Navarra</b><div class="kpi" style="margin-top:8px"><div><span class="note">Embalses</span><b>${L.length}</b></div><div><span class="note">Agua embalsada</span><b>${fN(tot,1)} hm³</b></div></div>
    ${mis?`<div style="margin-top:8px"><b>${flecha({v:dt,t:cs[0].t},tot)}</b></div>`:''}<div class="note" style="margin-top:4px">${viejo?'⚠️ Datos de hace rato: ':'Leído a las '}${hora(D.gen*1000)}. Yesa está entre Navarra y Aragón: su agua no es solo para Navarra.</div>`;}
  c.innerHTML=`<b>📈 Cómo van y para qué sirven</b><div class="note">Toca un embalse para ver su gráfica y su historia.</div>${L.map(e=>{const i=inf(e.n),ch=cambio(e),cap=i[2]||(e.pct?e.vol/e.pct*100:null);
    return `<details data-k="${X(e.k)}"${AB===e.k?' open':''}><summary><div class="epT"><b>${X(e.n)}</b><b>${e.pct!=null?fN(e.pct,0)+' %':fN(e.vol,1)+' hm³'}</b></div>${barra(e.pct)}
     <div class="note" style="margin-top:4px">${flecha(ch,cap)||'Aún no hay días suficientes para comparar'}</div><span class="epM">Ver más ▾</span></summary>
     <div class="epD"><span>💧 Guarda <b>${fN(e.vol,1)} hm³</b>${i[2]?` de ${fN(i[2],i[2]%1?1:0)}`:''}</span>${e.qin!=null?`<span>⬇️ Entran <b>${fN(e.qin,1)} m³/s</b></span>`:''}${e.qout!=null?`<span>⬆️ Salen <b>${fN(e.qout,1)} m³/s</b></span>`:e.qdeb!=null?`<span>⬆️ Bajo la presa pasan <b>${fN(e.qdeb,1)} m³/s</b>${/yesa|itoiz/i.test(e.n)?' (sin contar el canal)':''}</span>`:''}</div>
     ${grafica(e)}${i[3]?`<div style="margin-top:8px;line-height:1.5"><b>${X(i[1])}.</b> ${X(i[3])}</div>`:''}</details>`;}).join('')}
   <div class="note" style="border-top:1px solid var(--line);padding-top:8px">💡 <b>¿Qué es un hm³?</b> Un hectómetro cúbico son mil millones de litros: unas 400 piscinas olímpicas.</div>
   <div class="note" style="margin-top:6px">Datos provisionales: SAIH Ebro (Confederación Hidrográfica del Ebro). Se apuntan cada hora desde el 21 de diciembre de 2026.</div>`;
  c.querySelectorAll('details').forEach(d=>d.addEventListener('toggle',()=>{if(d.open){AB=d.dataset.k;c.querySelectorAll('details[open]').forEach(o=>{if(o!==d)o.open=false;});}else if(AB===d.dataset.k)AB=null;}));}
async function carga(f){if(!D)c.innerHTML='<b>📈 Cómo van los embalses</b><div class="note">Cargando…</div>';await lee(f);pinta();}
if(WEB)emInit=async function(){return carga(false);};
const _t=showTab;showTab=function(t){const x=_t.apply(this,arguments);if(t==='emb')carga(false);return x;};
window.embalsesPlus={carga};
})();
