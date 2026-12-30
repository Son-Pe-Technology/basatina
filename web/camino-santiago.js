/* =====================================================================
   🐚 CAMINO DE SANTIAGO (8 dic. 2026, lo pidió Pedro) · su propio apartado dentro de «A pie»
   Las etapas del Camino que pasan por Navarra salen de la lista general de rutas y se ordenan aquí
   por caminos (Francés, Aragonés, Baztán, Sakana, Ignaciano…), cada uno en una caja que se abre,
   con sus etapas en orden. Al tocar una etapa se abre su ficha de siempre (la de NA a Pie: mapa,
   perfil, GPX, tiempo…). Los datos son los mismos de web/rutas.js (grupo «Camino de Santiago»).
   ===================================================================== */
(function(){
if(typeof svSec!=='function')return;
const $=id=>document.getElementById(id);
const sec=svSec('camino','');if(!sec)return;
try{TITLES.camino='🐚 Camino de Santiago';if(typeof PVS_ESC!=='undefined'&&PVS_ESC.monte)PVS_ESC.camino=PVS_ESC.monte;}catch(e){}
const X=s=>String(s==null?'':s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
// cada camino: cómo se reconoce por el nombre de la etapa, su nombre y una línea que lo explica
const CAMINOS=[
  [/franc/i,'Camino Francés','El más conocido: entra por Orreaga/Roncesvalles y sale por Viana.'],
  [/arag/i,'Camino Aragonés','Entra desde Jaca por Sangüesa y se une al Francés en Puente la Reina.'],
  [/bazt[aá]n/i,'Camino del Baztán','El antiguo camino desde Baiona: Dantxarinea, Urdazubi, Baztan y Belate hasta Arre.'],
  [/asturias|sakana/i,'Camino por Sakana','Desde Álava por Ziordia y la Sakana hasta Pamplona.'],
  [/inazio|ignac/i,'Camino Ignaciano','El de San Ignacio de Loyola, por Tierra Estella.'],
  [/.*/,'Otros tramos','Variantes y trozos sueltos del Camino.']];
const css=document.createElement('style');css.textContent=`
#t-camino .csCaja{padding:0;overflow:hidden}
#t-camino .csCab{display:flex;align-items:center;gap:12px;width:100%;border:0;background:transparent;padding:14px;font:inherit;color:inherit;text-align:left;cursor:pointer}
#t-camino .csCab .csN{flex:1;min-width:0}
#t-camino .csCab .csN b{display:block;font-size:17px}
#t-camino .csCab .csN small{display:block;color:#6b7a70;font-size:13px;margin-top:2px;line-height:1.35}
#t-camino .csCab .csK{flex:none;text-align:right;font-weight:800;font-size:13px;color:#3d7031}
#t-camino .csCab .csF{flex:none;width:30px;height:30px;border-radius:15px;background:#eef4ec;color:#3d7031;display:flex;align-items:center;justify-content:center;font-size:13px;transition:transform .2s}
#t-camino .csCaja.abierta .csF{transform:rotate(180deg)}
#t-camino .csL{display:none;padding:0 10px 8px}
#t-camino .csCaja.abierta .csL{display:block}
#t-camino .csL .ruCard{margin:6px 0}`;
document.head.appendChild(css);
sec.insertAdjacentHTML('beforeend',`<div class="card"><b>🐚 El Camino de Santiago en Navarra</b><div class="note">Las etapas de cada camino, en orden. Toca un camino para ver sus etapas y una etapa para ver su ficha: mapa, perfil, desnivel, el tiempo previsto y el GPX.</div></div><div id="csL"><div class="card note">Cargando las etapas…</div></div>`);

/* 9 dic. 2026 (Pedro): repaso de las etapas. Algunas venían de OpenStreetMap repetidas o al revés del sentido del peregrino:
   - se ocultan las repetidas (el Aragonés por Ezperun y Aldunate, Los Arcos–Estella, el Sakana hasta Irurtzun —el mismo
     recorrido que el «Camino de las Asturias»—, la variante desde Saint-Jean por Luzaide —ya es la etapa 1 del Francés— y un trozo de 1,2 km);
   - se dan la vuelta las del Baztán (de Dantxarinea a Arre, como se camina hacia Santiago) y la variante del Aragonés por Javier. */
// 30 dic. 2026: se reconocen por la relación de OpenStreetMap y no por la etapa, porque el robot puede cortar las etapas por otro pueblo
const CS_REL=id=>String(id).replace(/e\d+$/,''),CS_OCULTA=new Set(['o2163937','o2163569','o18013057','o4625660','o14386699']),CS_BAZTAN='o7201036';
const CS_GIRA={o6684758:'Camino Aragonés · variante por Javier: Javier – Sangüesa/Zangoza'};
const fmt=v=>String(v).replace('.',',');
function gira(r,n){r.csGiro=1;r.n=n;const a=r.pueblo;r.pueblo=r.fin;r.fin=a;
  if(Array.isArray(r.lin))r.lin.reverse();if(Array.isArray(r.pf))r.pf.reverse();if(Array.isArray(r.pasa))r.pasa.reverse();
  if(Array.isArray(r.wp))r.wp=r.wp.map(w=>{const x=w.slice();x[0]=Math.max(0,Math.round((r.km-x[0])*10)/10);return x;}).reverse();
  const u=r.up;r.up=r.dn;r.dn=u;
  if(Array.isArray(r.ps)&&Array.isArray(r.pb)){const ps=r.ps,pb=r.pb;r.ps=[pb[0],Math.round((r.km-pb[1])*10)/10];r.pb=[ps[0],Math.round((r.km-ps[1])*10)/10];}
  if(r.lin&&r.lin[0]&&r.pt)r.pt=r.lin[0];
  const pf=r.pf||[],h0=pf.length?Math.round(pf[0]):null,h1=pf.length?Math.round(pf[pf.length-1]):null;
  r.desc=`Sale de ${r.pueblo}${h0!=null?' ('+h0+' m)':''} y llega a ${r.fin}${h1!=null?' ('+h1+' m)':''}.`+(r.pasa&&r.pasa.length?` Pasa por ${r.pasa.slice(0,-1).join(', ')}${r.pasa.length>1?' y ':''}${r.pasa[r.pasa.length-1]}.`:'')+
    (r.mx!=null?` Punto más alto: ${r.mx} m.`:'')+` Sube ${r.up} m y baja ${r.dn} m en ${fmt(r.km.toFixed(1))} km.`;}
function arregla(){const R=window.RUTAS;if(!R||!R.rutas||R._cs)return;R._cs=1;
  const nB=R.rutas.filter(r=>CS_REL(r.id)===CS_BAZTAN).length;
  R.rutas.forEach(r=>{if(CS_OCULTA.has(CS_REL(r.id)))r.csOculta=true;   // y los nombres que solo venían en euskera, en castellano
    if(/^o6076801/.test(r.id))r.n=r.n.replace(/^Inaziotar bidea/,'Camino Ignaciano');if(r.id==='o18003755')r.n='Camino del Baztán · variante este de Belate: '+r.pueblo+' – '+r.fin;
    try{if(CS_GIRA[r.id])gira(r,CS_GIRA[r.id]);
    else if(CS_REL(r.id)===CS_BAZTAN)gira(r,'Camino del Baztán · etapa '+(nB+1-(+(r.id.match(/e(\d+)$/)||[0,1])[1]))+': '+r.fin+' – '+r.pueblo);}catch(e){}});}
window.csArregla=arregla;arregla();setInterval(arregla,1500);   // por si las rutas se cargan desde otra pantalla
const etapa=n=>{const m=String(n).match(/etapa\s*(\d+)/i);return m?+m[1]:99;};
let HECHO=false,ABIERTOS=new Set([0]);
function pinta(){const el=$('csL');if(!el||!window.RUTAS)return;arregla();
  const R=(typeof RU!=='undefined'&&RU.todas.length?RU.todas:RUTAS.rutas.map((r,i)=>Object.assign(r,{i}))).filter(r=>r.grupo==='Camino de Santiago'&&!r.csOculta);
  if(!R.length){el.innerHTML='<div class="card note">No hay etapas del Camino ahora mismo.</div>';return;}
  const G=CAMINOS.map(c=>({c,L:[]}));
  R.forEach(r=>{const g=G.find(x=>x.c[0].test(r.n));g.L.push(r);});
  G.forEach(g=>g.L.sort((a,b)=>etapa(a.n)-etapa(b.n)||a.n.localeCompare(b.n,'es')));
  el.innerHTML=G.map((g,k)=>!g.L.length?'':`<div class="card csCaja${ABIERTOS.has(k)?' abierta':''}" data-k="${k}"><button type="button" class="csCab"><span class="csN"><b>${X(g.c[1])}</b><small>${X(g.c[2])}</small>${(h=>h?`<small style="color:#2e6b34!important;font-weight:700">✓ Llevas ${h} de ${g.L.length} etapas</small>`:'')(window.ruHecha?g.L.filter(ruHecha).length:0)}</span>
      <span class="csK">${g.L.length} ${g.L.length===1?'etapa':'etapas'}<br>${String(Math.round(g.L.reduce((s,r)=>s+r.km,0))).replace('.',',')} km</span><span class="csF" aria-hidden="true">▾</span></button>
      <div class="csL">${typeof ruCardHtml==='function'?g.L.map(ruCardHtml).join(''):g.L.map(r=>`<div class="card ruCard" data-i="${r.i}"><b>${X(r.n)}</b></div>`).join('')}</div></div>`).join('');
  el.querySelectorAll('.csCaja').forEach(c=>{c.querySelector('.csCab').onclick=()=>{const k=+c.dataset.k,o=!c.classList.contains('abierta');c.classList.toggle('abierta',o);if(o)ABIERTOS.add(k);else ABIERTOS.delete(k);minis(c);};});
  el.querySelectorAll('.ruCard').forEach(c=>c.onclick=()=>abreFicha(+c.dataset.i));
  el.querySelectorAll('.csCaja.abierta').forEach(minis);}
// el mapita de cada etapa, solo de los caminos abiertos (para no gastar datos)
function minis(c){if(typeof ruMini!=='function'||!window.RUTAS)return;c.querySelectorAll('canvas.ruMini').forEach(cv=>{if(cv.dataset.ok)return;cv.dataset.ok='1';const r=(typeof RU!=='undefined'&&RU.todas[+cv.dataset.i])||RUTAS.rutas[+cv.dataset.i];if(r)try{ruMini(cv,r);}catch(e){}});}
// la ficha es la de NA a Pie: se abre allí y el «atrás» vuelve aquí
function abreFicha(i){showTab('monte');setTimeout(()=>{const r=typeof RU!=='undefined'&&RU.todas.length?RU.todas[i]:null;if(r&&typeof ruFicha==='function')ruFicha(r);},350);}
function carga(){if(window.RUTAS){pinta();return;}if(typeof svLoad!=='function')return;
  svLoad('rutas.js','RUTAS',ok=>{if(!ok||!window.RUTAS){$('csL').innerHTML='<div class="card note">No se han podido cargar las etapas. Desliza hacia abajo para reintentar.</div>';return;}
    // para que la ficha funcione, la lista de NA a Pie tiene que estar preparada
    if(typeof RU!=='undefined'&&!RU.todas.length&&typeof ruInit==='function')ruInit();setTimeout(pinta,50);});}
if(typeof svHook==='function')svHook('camino',carga);
else if(typeof window.showTab==='function'){const _st=window.showTab;window.showTab=function(t){const r=_st.apply(this,arguments);if(t==='camino')carga();return r;};}
})();
