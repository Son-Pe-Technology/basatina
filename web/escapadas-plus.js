/* =====================================================================
   🐚🏍️ ESCAPADAS, AÑADIDOS (30 dic. 2026, repaso con Pedro)
   - Camino de Santiago: «¿Dónde dormir en esta etapa?» en la ficha de cada etapa, con los albergues del Registro de Turismo (web/abiertos.js).
     El registro no da el sitio exacto: el punto es el centro del pueblo, así que se agrupan por pueblo y nunca se dice a cuántos metros están.
   - En moto: window.escVia(el, ruta?) → qué avisa ahora Tráfico en las carreteras (vialCarga, radares-ui.js), en general o en esa ruta.
   ===================================================================== */
(()=>{'use strict';
const $=i=>document.getElementById(i),E=s=>String(s==null?'':s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const D=(a,b)=>111.2*Math.hypot(a[0]-b[0],(a[1]-b[1])*.735);
const st=document.createElement('style');st.textContent=`#moL .kpi{grid-template-columns:repeat(auto-fit,minmax(96px,1fr))}
#esDor .p{margin-top:12px;font-weight:700}#esDor .a{padding:10px 0;border-top:1px solid var(--line);font-size:15px;line-height:1.45}#esDor .a small{display:block;font-size:13.5px;color:#556471}
#esDor .r{display:flex;gap:8px;margin-top:6px}#esDor .r button{min-height:44px;padding:8px 14px;border-radius:12px;border:1.5px solid #2f7a3a;background:#fff;color:#1f5a29;font:inherit;font-weight:700}`;document.head.appendChild(st);

/* ---- Camino: dónde dormir ---- */
if(typeof ruFicha==='function'){const f0=ruFicha;ruFicha=function(r){f0(r);if(r.grupo!=='Camino de Santiago')return;const a=$('rpMas')||$('ruAcc');if(!a)return;a.insertAdjacentHTML('beforebegin','<div class="card" id="esDor"></div>');const el=$('esDor');
  el.innerHTML='<h3 class="ruSec">¿Dónde dormir en esta etapa?</h3><div class="note">Buscando albergues…</div>';
  svLoad('abiertos.js','ABIERTOS',()=>{if(!el.isConnected)return;const A=window.ABIERTOS;if(!A){el.remove();return;}
    let k=0;const K=r.lin.map((p,i)=>i?k+=D(r.lin[i-1],p):0),esc_=r.km/(k||1),G={},V=new Set();
    A.aloj.filter(x=>x[0]==='albergue').forEach(x=>{const id=x[1]+'|'+x[4];if(V.has(id))return;V.add(id);let m=99,j=0;r.lin.forEach((p,i)=>{const d=D(p,[x[7],x[8]]);if(d<m){m=d;j=i;}});if(m<1.5)(G[x[4]]=G[x[4]]||{k:K[j]*esc_,L:[]}).L.push(x);});
    const P=Object.entries(G).sort((a,b)=>a[1].k-b[1].k);
    el.innerHTML=`<h3 class="ruSec">¿Dónde dormir en esta etapa?</h3>${P.map(([n,g])=>`<div class="p">${E(n)} · ${g.k<.8?'a la salida':g.k>r.km-.8?'a la llegada':'hacia el km '+Math.round(g.k)}</div>${g.L.sort((a,b)=>/camino/i.test(b[2])-/camino/i.test(a[2])).map(x=>`<div class="a"><b>${E(x[1])}</b><small>${[/camino/i.test(x[2])?'Albergue del Camino':'Albergue',x[6]?x[6]+' plazas':'',abDir(x[3])].filter(Boolean).map(E).join(' · ')}</small><span class="r"><button type="button" data-url="${E(abMaps(x[1]+' '+x[3]+' '+x[4]+' Navarra'))}">Cómo llegar</button>${x[9]?`<button type="button" data-url="${E(abWeb(x[9]))}">Web</button>`:''}${x[10]?`<button type="button" data-tel="${E(x[10])}">Llamar</button>`:''}</span></div>`).join('')}`).join('')||'<p>No hay ningún albergue del Registro de Turismo en los pueblos de esta etapa. Mira hoteles y casas rurales en «Dónde dormir».</p><div class="r"><button type="button" id="esDoB">Ver «Dónde dormir»</button></div>'}
      <div class="note" style="margin-top:8px">Llama antes de ir: en invierno cierran muchos. ${fuTxt('Registro de Turismo de Navarra')}</div>`;abBtns(el);if($('esDoB'))$('esDoB').onclick=()=>showTab('dormir');});};}

/* ---- Moto: cómo están las carreteras ---- */
window.escVia=async function(el,r){if(!el)return;let L=null;try{const v=window.vialCarga&&await vialCarga();L=v&&v.t&&!v.fallo?v.L||[]:null;}catch(e){}
  if(!el.isConnected)return;const Q=L&&(r?L.filter(x=>(x.pts||[]).some(p=>r.line.some(q=>D(p,q)<.6))):L);
  el.style.cssText=r?'margin-top:10px;font-size:15px;line-height:1.45':'';
  el.innerHTML=`<b>${r?'¿Cómo está ahora esta ruta?':'¿Cómo están ahora las carreteras?'}</b><div style="margin-top:4px;line-height:1.45">${!Q?'No hemos podido mirar los avisos de Tráfico. Pregunta en el 011 o en el 848 423 500.':
    Q.length?Q.slice(0,8).map(x=>`<span style="display:block;padding:5px 0">${vialIco(x)} <b>${E(x.car||'Carretera')}</b>${x.mun&&x.mun.length?' ('+E(x.mun.slice(0,2).join(', '))+')':''}: ${E(vialTxt(x).toLowerCase())}</span>`).join('')+(Q.length>8?`<span style="display:block">Y ${Q.length-8} avisos más.</span>`:''):
    'Tráfico no avisa de nieve, hielo ni niebla '+(r?'en esta ruta':'en Navarra')+'. Puede haber algo y no salir aquí: si vas a un puerto, llama antes al 848 423 500.'}</div>`;};
})();
