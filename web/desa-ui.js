/* =====================================================================
   ❤️ PUNTOS DESA (21 dic. 2026, lo pidió Sonia) · se carga después de voluntariado.js
   Pantalla `desa` (Día a día en Navarra): dónde hay un desfibrilador, con «Cerca de mí» y mapa, para usarlo si hace falta.
   Datos: web/desa.js (tools/desa.py, cada lunes): IDENA (foro de entidades locales) + OpenStreetMap. No hay un registro
   oficial público con todos los de Navarra: puede faltar alguno (se puede avisar por el buzón).
   23 dic. 2026 (Sonia): primero el recuadro del 112, luego el mapa con el aviso de que puede no estar disponible, y después
   los desfibriladores cerca. Al tocar un punto del mapa, su ficha sale justo debajo del mapa (deSel).
   ===================================================================== */
(function(){
const $=id=>document.getElementById(id);
const E=s=>(typeof esc==='function'?esc(s):String(s==null?'':s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c])));
const nrm=s=>String(s||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase();
let POS=null,Q='',MAP=null,SEL=null,VIS=[];
svSec('desa',`<div class="card" style="border-left:4px solid #009640"><b style="display:flex;align-items:center;gap:8px"><img src="desa-icono.svg" alt="" style="width:30px;height:30px;border-radius:6px">Puntos DESA</b>
  <div class="note">Dónde hay un desfibrilador (DESA) cerca. Se puede usar sin formación: el aparato te dice en voz alta qué hacer y solo da descarga si hace falta.</div>
  <div class="row" style="margin-top:8px"><a class="btn pri" href="tel:112" style="background:#c62828;border-color:#c62828;flex:1;justify-content:center">📞 Llama al 112</a></div>
  <div class="note" style="margin-top:8px;line-height:1.55">Si alguien cae y no responde ni respira bien:<br><b>1.</b> Llama al 112 (pon el altavoz: te van guiando).<br><b>2.</b> Empieza el masaje en el centro del pecho, fuerte y rápido.<br><b>3.</b> Que otra persona traiga el DESA más cercano, lo encienda y siga sus instrucciones.</div></div>
 <div class="card" style="padding:6px"><div style="position:relative"><canvas id="dec" height="360"></canvas><div style="position:absolute;right:8px;top:8px;display:flex;flex-direction:column;gap:6px"><button class="btn mtb" id="decIn">＋</button><button class="btn mtb" id="decOut">－</button></div></div>
  <div class="note" style="margin:4px 4px 0">Toca un punto rojo para ver el desfibrilador.</div><div id="deSel"></div>
  <div style="margin:8px 4px 4px;padding:10px 12px;border-radius:12px;background:#fff4d6;border:1px solid #e0b040;color:#4a3500;line-height:1.5"><b>⚠️ Puede que ahora no esté disponible.</b> Muchos están dentro de edificios y solo se pueden coger cuando están abiertos. Comprueba el horario antes de ir.</div></div>
 <div class="card"><b>📍 Desfibriladores cerca</b><div class="row" style="margin-top:6px"><button class="btn pri" id="deCerca">📍 Cerca de mí</button></div>
  <input class="town" id="deQ" type="search" placeholder="🔎 Buscar por pueblo o sitio (p. ej. polideportivo)" style="width:100%;box-sizing:border-box;margin-top:8px">
  <div id="deMsg" class="note"></div><div id="deL" style="margin-top:6px"><div class="note">Cargando…</div></div></div>
 <div class="card"><b>✍️ ¿Falta alguno?</b><div class="note" style="line-height:1.55">Puede faltar alguno, haber cambiado de sitio o estar fuera de servicio.<br>¿Conoces uno que no sale o que no funciona? <a href="#" id="deAvisa">Avísanos por el buzón</a>.</div></div>
 <div class="note" style="margin:0 6px 12px">Fuentes ${fuTxt('IDENA, Gobierno de Navarra (CC BY 4.0), © colaboradores de OpenStreetMap (ODbL), Ayuntamiento de Pamplona, BOE y app RÁPIDA (Gobierno de Navarra)')}</div>`);
try{window.amNuevo('desa','Servicios','❤️ Puntos DESA','pueblo','i-hosp','r');}catch(e){}
const L=()=>(window.DESA&&DESA.p)||[];
function fila(p,d){const h=[p.h||'Horario sin confirmar',p.ac,p.dentro?'Está dentro de un edificio':''].filter(Boolean).join(' · ');
  return `<div class="st" style="align-items:flex-start"><div style="flex:1;min-width:0"><b>❤️ ${E(p.n)}</b><div class="s">📍 ${E([p.d,p.m].filter(Boolean).join(', ')||'Navarra')}</div>${p.w?`<div class="s">👀 ${E(p.w)}</div>`:''}${h?`<div class="s">🕐 ${E(h)}</div>`:''}${p.tp?`<div class="s">${E(p.tp)}</div>`:''}
   <div class="row" style="margin-top:4px"><a class="btn" href="${svMapa(p.pt[0],p.pt[1])}" target="_blank" rel="noopener">🧭 Cómo llegar</a></div></div>${d!=null?`<span class="note">${d<1?Math.round(d*1000)+' m':fmtN(d,1)+' km'}</span>`:''}</div>`;}
function pinta(){const el=$('deL');if(!el)return;
  if(!window.DESA){svLoad('desa.js','DESA',ok=>{if(ok)pinta();else el.innerHTML='<div class="note">⏳ La lista de desfibriladores llega con la próxima actualización de datos.</div>';});return;}
  const q=nrm(Q);let A=L();
  if(q)A=A.filter(p=>nrm([p.n,p.m,p.d,p.w].join(' ')).includes(q));
  if(POS)A=A.map(p=>Object.assign({_k:km(POS.la,POS.lo,p.pt[0],p.pt[1])},p)).sort((a,b)=>a._k-b._k);
  VIS=A;
  if(!q&&!POS){el.innerHTML=`<div class="note">${L().length} desfibriladores en el mapa. Toca «Cerca de mí» o busca tu pueblo.</div>`;}
  else el.innerHTML=A.length?A.slice(0,POS&&!q?8:40).map(p=>fila(p,p._k)).join(''):'<div class="note">No hay ninguno apuntado con ese nombre o pueblo. Mira en el mapa o pregunta en el ayuntamiento.</div>';
  mapa();}
function mapa(){if(!$('dec'))return;
  if(!MAP){MAP=NavMap('dec',(x,P,b,M)=>{for(const p of L()){const [px,py]=P(p.pt[0],p.pt[1]);if(px<-9||py<-9||px>b.W+9||py>b.H+9)continue;
        x.beginPath();x.arc(px,py,SEL===p?9:Math.max(4,Math.min(7,3+M.z*.3)),0,7);x.fillStyle='#c62828';x.fill();x.strokeStyle='#fff';x.lineWidth=1.5;x.stroke();}
      if(POS){const [px,py]=P(POS.la,POS.lo);x.beginPath();x.arc(px,py,7,0,7);x.fillStyle='#1e88e5';x.fill();x.strokeStyle='#fff';x.lineWidth=3;x.stroke();}},
    (px,py,M)=>{let best=null,bd=20;for(const p of L()){const [x,y]=M.P(p.pt[0],p.pt[1]),d=Math.hypot(x-px,y-py);if(d<bd){bd=d;best=p;}}SEL=best;M.draw();
      $('deSel').innerHTML=best?fila(best,POS?km(POS.la,POS.lo,best.pt[0],best.pt[1]):null):'';});
    mapBtns('dec',MAP);setTimeout(()=>{MAP.draw();MAP.base&&MAP.base();},60);}
  if(POS)MAP.fit(POS.la-.015,POS.la+.015,POS.lo-.02,POS.lo+.02);
  MAP.draw();}
function init(){const c=$('deCerca');if(!c)return;if(c.dataset.ok){auto();pinta();return;}c.dataset.ok=1;
  $('deQ').oninput=e=>{Q=e.target.value;pinta();};
  c.onclick=async()=>{$('deMsg').textContent='Buscando tu posición…';try{POS=await myPos();$('deMsg').textContent='';c.textContent='📍 Ordenados por cercanía';}catch(e){$('deMsg').textContent='❌ '+e.message;}pinta();};
  $('deAvisa').onclick=e=>{e.preventDefault();if(typeof bzIr==='function')bzIr('Punto DESA','Dónde está el desfibrilador: \nHorario o acceso: ');else showTab('buzon');};
  auto();pinta();}
/* al venir de un acceso rápido (Inicio o Cerca), se busca ya la posición: en una emergencia, un toque menos */
function auto(){if(!window.deAuto)return;window.deAuto=false;if(!POS)$('deCerca').click();}
svHook('desa',init);
/* 22 dic. 2026 (Sonia y Pedro): accesos rápidos a los puntos DESA, con su símbolo (desa-icono.svg, dibujado para BasatiNA):
   un botón fino y verde en Inicio, debajo de los titulares, y una tarjeta en «Qué hay cerca de mí». Sin el 112, para no llamar sin querer. */
const ir=e=>{if(e)e.preventDefault();window.deAuto=true;showTab('desa');setTimeout(()=>{window.scrollTo(0,0);init();},120);};
const css=document.createElement('style');css.textContent=`
.deIr{display:flex;align-items:center;gap:10px;width:100%;box-sizing:border-box;background:#009640;color:#fff;border:0;border-radius:14px;padding:6px 14px 6px 6px;margin:8px 0;font-weight:700;font-size:15px;font-family:inherit;text-align:left;box-shadow:0 2px 8px rgba(0,0,0,.18);cursor:pointer}
.deIr img{width:34px;height:34px;border-radius:7px;border:2px solid #fff;box-sizing:border-box;flex:none}.deIr span{flex:1}.deIr i{font-style:normal;font-size:22px;line-height:1}
.deCard{display:flex!important;align-items:center;gap:12px;cursor:pointer}.deCard img{width:52px;height:52px;border-radius:10px;flex:none}
.deCard b{color:#00843a}.deCard i{font-style:normal;font-size:26px;color:#00843a;line-height:1}`;document.head.appendChild(css);
function pon(){
  const ini=$('t-mtiempo'),tk=$('nwTk');
  if(ini&&!$('deIrIni')){const b=document.createElement('button');b.id='deIrIni';b.className='deIr';b.type='button';
    b.innerHTML='<img src="desa-icono.svg" alt=""><span>Desfibrilador (DESA) más cercano</span><i>›</i>';b.onclick=ir;
    if(tk)tk.after(b);else ini.insertBefore(b,ini.firstElementChild);}
  const ce=$('t-cerca');
  if(ce&&!$('deIrCerca')){const k=[...ce.querySelectorAll(':scope>.card')].find(x=>/Qué hay cerca de mí|Zer dago|What.s near|Ce qu.il y a/.test(x.textContent));if(!k)return;
    const d=document.createElement('div');d.id='deIrCerca';d.className='card deCard';d.setAttribute('role','button');
    d.innerHTML='<img src="desa-icono.svg" alt=""><div style="flex:1;min-width:0"><b>Desfibrilador (DESA) más cercano</b><div class="note" style="margin-top:2px">Los puntos DESA cerca de ti, con la distancia y cómo llegar.</div></div><i>›</i>';
    d.onclick=ir;k.after(d);}
  // el botón de Inicio, justo debajo de los titulares (que se pintan más tarde)
  const b=$('deIrIni'),t2=$('nwTk');if(b&&t2&&b.previousElementSibling!==t2)t2.after(b);}
pon();setTimeout(pon,1500);setTimeout(pon,5000);
(function(){const s=$('t-mtiempo');if(s)new MutationObserver(()=>{const b=$('deIrIni'),k=$('nwTk');if(b&&k&&b.previousElementSibling!==k)k.after(b);}).observe(s,{childList:true});})();
if(typeof window.showTab==='function'){const _st=window.showTab;window.showTab=function(t){const r=_st.apply(this,arguments);if(t==='mtiempo'||t==='cerca'||t==='inicio')setTimeout(pon,200);return r;};}
try{Object.assign(I18N.eu,{'❤️ Puntos DESA':'❤️ DEA guneak','Puntos DESA':'DEA guneak'});Object.assign(I18N.en,{'❤️ Puntos DESA':'❤️ Defibrillators','Puntos DESA':'Defibrillators'});Object.assign(I18N.fr,{'❤️ Puntos DESA':'❤️ Défibrillateurs','Puntos DESA':'Défibrillateurs'});}catch(e){}
})();
