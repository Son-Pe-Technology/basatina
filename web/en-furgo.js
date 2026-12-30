/* =====================================================================
   🚐 EN FURGO (9 dic. 2026, lo pidió Pedro) — pestaña nueva de Escapadas
   Sitios para pasar la noche en furgoneta o autocaravana: áreas de autocaravanas, campings
   y puntos de vaciado de aguas. Datos: © colaboradores de OpenStreetMap (ODbL), web/furgo.js,
   que genera tools/furgo.py (GitHub Actions, .github/workflows/furgo.yml, cada mes).
   ===================================================================== */
(function(){
const $=id=>document.getElementById(id);
const N=s=>String(s||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase();
if(typeof svSec!=='function')return;
let FUS='',FUV='todo',FUQ='',FUC=false,FUN=40;
const FU_T={area:['🚐','Área de autocaravanas'],camping:['⛺','Camping'],vaciado:['🚿','Vaciado de aguas']};
const FU_S={a:'💧 Agua',v:'🚽 Vaciado',l:'🔌 Luz',d:'🚿 Duchas',w:'📶 Wifi'};
svSec('furgo',`<div class="card"><b>🚐 En furgo</b><div class="note">Sitios para pasar la noche en furgoneta o autocaravana: áreas de autocaravanas, campings y puntos para vaciar aguas.</div>
  <div class="seg" id="fuSeg" style="margin-top:8px"><button class="btn on" data-v="todo">Todo</button><button class="btn" data-v="area">Áreas</button><button class="btn" data-v="camping">Campings</button><button class="btn" data-v="vaciado">Vaciado</button></div>
  <div class="seg" id="fuS" style="margin-top:6px"><button class="btn" data-s="g">Gratis</button><button class="btn" data-s="l">Con luz</button><button class="btn" data-s="v">Con vaciado</button><button class="btn" data-s="d">Con duchas</button></div>
  <div style="display:flex;gap:6px;margin-top:8px"><input id="fuQ" class="town bnBusca" type="search" placeholder="🔎 Pueblo o nombre" style="flex:1;min-width:0;margin:0!important"><button class="btn" id="fuC">📍 Cerca de mí</button></div></div>
  <div class="card" id="fuList"><div class="note">Cargando…</div></div>
  <div class="card" style="border-color:#ffb020"><div class="note">⚠️ Fuera de estos sitios, pasar la noche puede estar prohibido por el ayuntamiento, y en los espacios naturales protegidos no se suele poder acampar. Mira siempre las señales y las normas de cada sitio. Precios, plazas y servicios cambian: confírmalos antes de ir.</div></div>`);
try{nuevo('furgo','Qué hacer','🚐 En furgo','bosque','i-moto','g');}catch(e){}
try{TITLES.furgo='🚐 En furgo';BNL.furgo='En furgo';}catch(e){}
const kmA=(la,lo)=>FUC&&MYPOS?km(MYPOS.la,MYPOS.lo,la,lo):null;
function fuRender(){const el=$('fuList');$('fuSeg').querySelectorAll('button').forEach(b=>b.classList.toggle('on',b.dataset.v===FUV));
  svLoad('furgo.js','FURGO',ok=>{const F=window.FURGO;
    if(!ok||!F||!F.sitios){el.innerHTML='<div class="note">Los sitios para dormir en furgoneta llegarán con la próxima actualización de datos.</div>';return;}
    const q=N(FUQ);let L=F.sitios.filter(s=>(!FUS||(FUS==='g'?s[5]===0:(s[7]||'').includes(FUS)))&&(FUV==='todo'||s[0]===FUV)&&(!q||N(s[1]+' '+s[4]).includes(q))).map(s=>({s,k:kmA(s[2],s[3])}));
    if(FUC&&MYPOS)L.sort((a,b)=>a.k-b.k);
    const n=k=>F.sitios.filter(s=>s[0]===k).length;
    el.innerHTML=`<div class="note">${fmtN(L.length,0)} sitios · ${n('area')} áreas, ${n('camping')} campings y ${n('vaciado')} vaciados sueltos en Navarra</div>`+
      L.slice(0,FUN).map(({s,k})=>{const [ic,tn]=FU_T[s[0]]||['📍',''],nom=s[1]&&N(s[1])!==N(tn)?s[1]:tn+' de '+s[4];
        const sv=[...(s[7]||'')].map(c=>FU_S[c]).filter(Boolean).join(' · ');
        return `<div class="st" style="align-items:flex-start"><div style="font-size:24px">${ic}</div><div style="flex:1;min-width:0"><b>${esc(nom)}</b>
          <div class="s">📍 ${esc(s[4])}${k!=null?` · <b>${fmtN(k,k<10?1:0)} km</b>`:''} · ${esc(tn)}${s[5]===1?' · de pago':s[5]===0?' · gratis':''}${s[6]?' · '+esc(s[6])+' plazas':''}</div>
          ${sv?`<div class="s">${sv}</div>`:''}${s[10]?`<div class="s">🕒 ${esc(s[10])}</div>`:''}
          <div class="row" style="margin-top:4px"><button class="btn" data-url="${esc(abMapsPt(s[2],s[3]))}">🧭 Cómo llegar</button><button class="btn" data-fuw="${s[2]},${s[3]}" data-n="${esc(nom)}" aria-expanded="false">🌦️ El tiempo</button>${s[8]?`<button class="btn" data-url="${esc(s[8])}">🌐 Web</button>`:''}${s[9]?`<button class="btn" data-url="tel:${esc(String(s[9]).replace(/\s/g,''))}">📞 Llamar</button>`:''}</div></div></div><div class="fuW" style="display:none;padding:4px 0 10px"></div>`;}).join('')+
      (L.length>FUN?`<div class="row"><button class="btn" id="fuMas">Ver más (${fmtN(L.length-FUN,0)})</button></div>`:'')+
      `<div class="note" style="margin-top:6px">Actualizado ${esc(F.t||'')} ${fuTxt('© colaboradores de OpenStreetMap (ODbL)')}</div>`;
    // 26 dic. 2026 (Pedro): el tiempo por horas de cada sitio; se pide solo al tocar el botón (son muchos sitios)
    el.querySelectorAll('[data-fuw]').forEach(b=>b.onclick=()=>{const c=b.closest('.st').nextElementSibling,ab=c.style.display==='none';c.style.display=ab?'':'none';b.classList.toggle('on',ab);b.setAttribute('aria-expanded',ab);
      if(ab&&typeof ruHorasLugar==='function'){const [la,lo]=b.dataset.fuw.split(',');ruHorasLugar(c,[[b.dataset.n,la,lo]],b.dataset.n);}});
    try{abBtns(el);}catch(e){}const mb=$('fuMas');if(mb)mb.onclick=()=>{FUN+=40;fuRender();};});}
$('fuSeg').querySelectorAll('button').forEach(b=>b.onclick=()=>{FUV=b.dataset.v;FUN=40;fuRender();});
$('fuS').querySelectorAll('button').forEach(b=>b.onclick=()=>{FUS=FUS===b.dataset.s?'':b.dataset.s;FUN=40;$('fuS').querySelectorAll('button').forEach(x=>{x.classList.toggle('on',x.dataset.s===FUS);x.setAttribute('aria-pressed',x.dataset.s===FUS);});fuRender();});
$('fuQ').oninput=e=>{FUQ=e.target.value;FUN=40;clearTimeout(fuRender.t);fuRender.t=setTimeout(fuRender,250);};
$('fuC').onclick=e=>{try{abCerca(e.target,()=>{FUC=true;fuRender();});}catch(x){}};
svHook('furgo',fuRender);
})();
