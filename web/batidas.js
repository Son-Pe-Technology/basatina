/* =====================================================================
   🐗 ZONAS DE CAZA Y BATIDAS EN ESCAPADAS (13 dic. 2026, lo pidieron Sonia y Pedro)
   Para avisar a quien va al monte o con perros de las «zonas calientes» de caza mayor.
   - Mapa con las zonas oficiales de caza mayor de los Planes de Ordenación Cinegética
     (IDENA, Gobierno de Navarra): resaques de caza mayor (donde se hacen las batidas) y monterías.
     Salen en ROJO los días en que se puede cazar el jabalí en batida (jueves, sábados, domingos
     y festivos, Orden Foral 195E/2026) y en gris el resto. Es donde SE PUEDE cazar, no una batida confirmada.
   - 📍 «¿Estoy en zona de caza?»: mira si tu posición está dentro de una zona o a menos de 500 m.
   - 📅 Batidas anunciadas: las que publica un coto (p. ej. el calendario de las Bardenas) o nos cuentan.
     Las metemos los administradores desde aquí mismo → avisos/batidas.json = {batidas:[{id,f,coto,sitio,pt,fuente}]}.
     El día de la batida salen arriba, en «Antes de salir hoy».
   - 📯 Alertas ciudadanas de «Cacería o batida en curso» (comunidad.js), en el mismo mapa.
   - 🐕 Consejos para ir con perro.
   Los resaques los descarga tools/caza.py (GitHub Actions). Hasta que lleguen, el mapa usa solo las monterías.
   ===================================================================== */
(function(){
const $=id=>document.getElementById(id);
const sec=$('t-monte');if(!sec||typeof NavMap!=='function')return;
const BT_PATH='avisos/batidas.json',BT_DEF={batidas:[]};
// festivos nacionales y forales de la temporada que no caen ya en jueves, sábado o domingo (los locales no se pueden saber)
const BT_FEST=['2026-12-08','2026-12-25','2027-01-01','2027-01-06','2027-03-19','2027-03-25','2027-03-26','2027-03-29'];
const CAPAS=[['CAZAPE_Pol_ResaqueCazaM','Resaque de caza mayor (batidas)'],['CAZAPE_Pol_Monterias','Montería de caza mayor']];
const E=s=>(typeof esc==='function'?esc(s):String(s==null?'':s));

/* ---------- ¿hoy se puede cazar el jabalí en batida? ---------- */
function jabali(){return (typeof CAZA_CAL!=='undefined'?CAZA_CAL:[]).find(c=>/Jabal/.test(c.sp));}
function habil(day){const c=jabali();if(!c||typeof cazaEstado!=='function')return false;const t=ymd(day);if(t<c.a||t>c.b)return false;
  return cazaEstado(c,day)[0]==='si'||(c.f&&BT_FEST.includes(t));}
window.btHabil=habil;   // lo usa rutas-plus.js (30 dic. 2026)
function proxHabil(){const d=new Date();for(let i=1;i<10;i++){d.setDate(d.getDate()+1);if(habil(d))return new Date(d);}return null;}

/* ---------- datos ---------- */
let BT=[],CM=[],SEL=null,MAP=null,POS=null;
const hoy=()=>ymd(new Date());
async function cargaBt(fresh){try{const G=await jsLoad(BT_PATH,BT_DEF,fresh);BT=(G.batidas||[]).filter(b=>b.f>=hoy()).sort((a,b)=>a.f<b.f?-1:1);}catch(e){BT=[];}}
async function cargaCm(){try{CM=window.cmAvisosTipo?await window.cmAvisosTipo('caceria'):[];}catch(e){CM=[];}}
function zonas(){const G=window.CAZA_GEO||{},L=[];for(const [k,n] of CAPAS)(G[k]?G[k].f:[]).forEach(f=>L.push({k,n,f}));return L;}
const hayResaques=()=>!!(window.CAZA_GEO&&window.CAZA_GEO.CAZAPE_Pol_ResaqueCazaM);
const cotoHoy=()=>new Set(BT.filter(b=>b.f===hoy()).map(b=>(b.coto||'').toUpperCase()));

/* ---------- tarjeta ---------- */
const css=document.createElement('style');css.textContent=`
#btCard summary{cursor:pointer;list-style:none}#btCard summary::-webkit-details-marker{display:none}
#btCard .btPill{display:inline-block;border-radius:999px;padding:3px 9px;font-size:12.5px;font-weight:700;color:#fff;margin-top:4px}
#btCard .btLey{display:inline-flex;align-items:center;gap:5px;margin:2px 10px 2px 0}
#btCard .btLey i{display:inline-block;width:12px;height:12px;border-radius:3px}
#btCard .btConsejos li{margin:3px 0}
#btCard>summary{display:flex;flex-wrap:wrap;align-items:center;gap:0 8px;list-style:none;cursor:pointer}
#btCard>summary::-webkit-details-marker{display:none}
#btCard>summary>b{flex:1;min-width:0}
#btCard>summary>.note{margin-left:auto;font-size:18px;transition:transform .2s}
#btCard[open]>summary>.note{transform:rotate(180deg)}
#btCard>summary>#btEst{flex-basis:100%}`;   // 20 dic. 2026 (Pedro): la flecha del desplegable, al final del botón
document.head.appendChild(css);
const card=document.createElement('details');card.className='card';card.id='btCard';card.style.borderLeft='5px solid #d32f2f';
card.innerHTML=`<summary><b>🐗 Zonas de caza y batidas</b> <span class="note">▾</span><div id="btEst"></div></summary>
 <div class="note" style="margin-top:6px;line-height:1.5">Zonas oficiales de caza mayor de los cotos de Navarra. En rojo, los días en que <b>se puede</b> cazar el jabalí en batida.
  No quiere decir que haya una batida seguro: para eso mira las batidas anunciadas y los avisos de la gente.</div>
 <div class="row" style="margin-top:8px;flex-wrap:wrap;gap:6px"><button class="btn pri" id="btYo">📍 ¿Estoy en zona de caza?</button><button class="btn" id="btAv">📯 Avisar de una cacería</button></div>
 <div id="btRes"></div>
 <div style="position:relative;margin-top:8px"><canvas id="btMap" height="320" style="width:100%;border-radius:10px;touch-action:none"></canvas>
  <div style="position:absolute;right:8px;top:8px;display:flex;flex-direction:column;gap:6px"><button class="btn mtb" id="btIn">＋</button><button class="btn mtb" id="btOut">－</button></div></div>
 <div class="note" id="btLey" style="margin-top:6px"></div>
 <div id="btFicha"></div>
 <div id="btLista" style="margin-top:8px"></div>
 <details style="margin-top:8px"><summary style="cursor:pointer;font-weight:700">🐕 Si vas con perro o al monte en día de caza</summary>
  <ul class="note btConsejos" style="padding-left:20px;line-height:1.5">
   <li>Lleva <b>ropa de colores vivos</b> (naranja o amarillo); al perro, un <b>chaleco o collar de color</b> y, si puedes, un cascabel.</li>
   <li>En zona de batida, el <b>perro atado</b>: los perros de caza siguen el rastro y el tuyo se puede meter en medio o pelearse con ellos.</li>
   <li><b>No salgas de los caminos</b> ni atravieses el monte cerrado, y no vayas por las líneas de puestos.</li>
   <li>Si ves carteles de <b>«Cacería en curso»</b> o «Batida», cambia de ruta. Si oyes disparos o perros, <b>habla alto</b> para que sepan que estás.</li>
   <li>Las batidas suelen ser por la <b>mañana</b>, hasta primera hora de la tarde.</li>
   <li>Si un cazador te pide que esperes o te apartes, hazle caso. Ante cualquier peligro, <b>112</b>.</li></ul></details>
 <div class="note" style="margin-top:6px">Los festivos locales no los conocemos: esos días también puede haber batidas. ${fuTxt('Planes de Ordenación Cinegética (© Gobierno de Navarra · IDENA) y Orden Foral 195E/2026 de vedas')}</div>
 <div class="tech" style="display:none;margin-top:8px;border:1px dashed #d32f2f;border-radius:10px;padding:8px 10px" id="btAdm"></div>`;
const ref=$('ruBox')||$('moViejo');if(ref)ref.before(card);else sec.appendChild(card);

function estado(){const el=$('btEst');if(!el)return;const h=habil(new Date()),n=BT.filter(b=>b.f===hoy()).length+CM.length,p=proxHabil();
  el.innerHTML=(h?`<span class="btPill" style="background:#d32f2f">Hoy se puede cazar el jabalí en batida</span>`:`<span class="btPill" style="background:#78909c">Hoy no es día de batidas${p?' · próximo: '+DSEMC[p.getDay()].toLowerCase()+' '+p.getDate():''}</span>`)+
    (n?` <span class="btPill" style="background:#b71c1c">${n} aviso${n>1?'s':''} de cacería hoy</span>`:'');}

/* ---------- mapa ---------- */
function dibuja(x,P,b,M){const h=habil(new Date()),ch=cotoHoy();
  for(const z of zonas()){const anun=ch.has(String(z.f.a.COTO||'').toUpperCase()),sel=SEL&&SEL.f===z.f;
    const col=anun?'#b71c1c':h?'#e53935':'#90a4ae';
    for(const ring of z.f.r){czRing(x,P,ring);x.closePath();x.fillStyle=col;x.globalAlpha=sel?.5:anun?.45:h?.28:.18;x.fill();x.globalAlpha=1;x.strokeStyle=col;x.lineWidth=sel?3:anun?2.2:1;x.stroke();}}
  x.textAlign='center';x.textBaseline='middle';
  for(const bt of BT.filter(b=>b.f===hoy()&&b.pt)){const [px,py]=P(bt.pt[0],bt.pt[1]);x.font='24px system-ui';x.fillText('🐗',px,py);}
  for(const a of CM){const [px,py]=P(a.lat,a.lon);x.beginPath();x.arc(px,py,14,0,7);x.fillStyle='#fff';x.fill();x.lineWidth=2.5;x.strokeStyle='#b71c1c';x.stroke();x.font='15px system-ui';x.fillText('📯',px,py+1);}
  if(POS){const [px,py]=P(POS.la,POS.lo);x.beginPath();x.arc(px,py,7,0,7);x.fillStyle='#1e88e5';x.fill();x.strokeStyle='#fff';x.lineWidth=2;x.stroke();}}
function toca(px,py,M){const b=M.box(),ll=[b.n-(b.n-b.s)*py/b.H,b.w+(b.e-b.w)*px/b.W];
  for(const a of CM){const [qx,qy]=M.P(a.lat,a.lon);if(Math.hypot(qx-px,qy-py)<20){SEL={cm:a};M.draw();ficha();return;}}
  const z=zonas().find(z=>z.f.r.some(r=>czInside(ll,r)));SEL=z||null;M.draw();ficha();}
function ficha(){const el=$('btFicha');if(!el)return;if(!SEL){el.innerHTML='';return;}
  if(SEL.cm){const a=SEL.cm;el.innerHTML=`<div class="card" style="margin-top:8px;border-color:#b71c1c"><b>📯 Cacería o batida en curso</b><div class="note">Aviso de la gente · ${a.apodo?'👤 '+E(a.apodo)+' · ':''}${new Date(a.creado).toTimeString().slice(0,5)}</div>${a.texto?`<div style="margin-top:4px;white-space:pre-line">${E(a.texto)}</div>`:''}<div class="note" style="margin-top:4px">Lo ve en <a href="#" id="btIrCm">📣 Alertas ciudadanas</a> para votar si sigue.</div></div>`;
    $('btIrCm').onclick=e=>{e.preventDefault();showTab('comunidad');};return;}
  const {n,f}=SEL,a=f.a,anun=BT.filter(b=>b.f>=hoy()&&String(b.coto||'').toUpperCase()===String(a.COTO||'').toUpperCase());
  el.innerHTML=`<div class="card" style="margin-top:8px;border-color:#d32f2f"><b>${n}</b>${a.TOPONIMO?`<div>📍 ${E(a.TOPONIMO)}</div>`:''}<div class="note">Coto: <b>${E(a.COTO||'?')}</b></div>
    <div class="note" style="margin-top:4px">${habil(new Date())?'🔴 Hoy es día hábil de batidas de jabalí: puede haber cacería aquí.':'⚪ Hoy no es día de batidas de jabalí.'}</div>
    ${anun.length?`<div style="margin-top:4px"><b>📅 Batidas anunciadas en este coto:</b><br>${anun.map(b=>`${fLarga(b.f)}${b.sitio?' · '+E(b.sitio):''}`).join('<br>')}</div>`:''}</div>`;}

/* ---------- ¿estoy en zona de caza? ---------- */
function distRing(p,ring){let d=1e9;const k=Math.cos(p[0]*Math.PI/180);
  for(let i=1;i<ring.length;i++){const ay=ring[i-1][0],ax=ring[i-1][1]*k,by=ring[i][0],bx=ring[i][1]*k,py=p[0],px=p[1]*k,dx=bx-ax,dy=by-ay,l=dx*dx+dy*dy||1e-12,t=Math.max(0,Math.min(1,((px-ax)*dx+(py-ay)*dy)/l));
    d=Math.min(d,Math.hypot(px-ax-t*dx,py-ay-t*dy)*111.2);}return d;}
function compruebaPunto(la,lo){const p=[la,lo];let dentro=null,cerca=null,dc=1e9;
  for(const z of zonas()){if(z.f.r.some(r=>czInside(p,r))){dentro=z;break;}for(const r of z.f.r){const d=distRing(p,r);if(d<dc){dc=d;cerca=z;}}}
  const anun=BT.filter(b=>b.f===hoy()&&b.pt&&km(la,lo,b.pt[0],b.pt[1])<5),gente=CM.filter(a=>km(la,lo,a.lat,a.lon)<5);
  return {dentro,cerca:dc<=.5?cerca:null,dc,anun,gente};}
async function yo(){const el=$('btRes');el.innerHTML='<div class="note" style="margin-top:6px">Buscando dónde estás…</div>';
  try{await myPos();}catch(e){el.innerHTML=`<div class="note" style="margin-top:6px">⚠️ ${E(e.message)}</div>`;return;}
  POS={la:MYPOS.la,lo:MYPOS.lo};await new Promise(r=>svLoad('caza.js','CAZA_GEO',r));
  const R=compruebaPunto(POS.la,POS.lo),h=habil(new Date()),z=R.dentro||R.cerca;let tit,col;
  if(R.anun.length||R.gente.length){tit='🚨 Hay avisos de cacería a menos de 5 km';col='#b71c1c';}
  else if(R.dentro){tit=h?'🔴 Estás dentro de una zona de caza mayor y hoy es día de batidas':'🟠 Estás dentro de una zona de caza mayor (hoy no es día de batidas)';col=h?'#c62828':'#ef6c00';}
  else if(R.cerca){tit=`${h?'🔴':'🟠'} Tienes una zona de caza mayor a ${Math.max(50,Math.round(R.dc*1000/50)*50)} m${h?' y hoy es día de batidas':''}`;col=h?'#c62828':'#ef6c00';}
  else{tit='🟢 No estás en ninguna zona de caza mayor señalada';col='#2e7d32';}
  el.innerHTML=`<div class="card" style="margin-top:8px;border-left:5px solid ${col}"><b>${tit}</b>
    ${z?`<div class="note">${z.n}${z.f.a.TOPONIMO?' «'+E(z.f.a.TOPONIMO)+'»':''} · coto ${E(z.f.a.COTO||'?')}</div>`:''}
    ${R.anun.map(b=>`<div class="note">🐗 Batida anunciada hoy: <b>${E(b.coto)}</b>${b.sitio?' · '+E(b.sitio):''}</div>`).join('')}
    ${R.gente.map(a=>`<div class="note">📯 Aviso de la gente${a.texto?': '+E(a.texto):''}</div>`).join('')}
    <div class="note" style="margin-top:4px">${z||R.anun.length||R.gente.length?(h||R.anun.length||R.gente.length?'Perro atado, ropa de colores vivos y no salgas de los caminos.':'Otro día de caza ten cuidado: perro atado y ropa de colores vivos.'):'Aun así, en cualquier coto puede haber caza menor o esperas: mira los carteles.'}</div></div>`;
  if(MAP){MAP.fit(POS.la-.06,POS.la+.06,POS.lo-.08,POS.lo+.08);}}

/* ---------- lista de batidas anunciadas ---------- */
function lista(){const el=$('btLista');if(!el)return;const fd=s=>fLarga(s).replace(/^./,c=>c.toUpperCase());
  el.innerHTML=BT.length?`<b>📅 Batidas anunciadas</b>`+BT.slice(0,30).map(b=>`<div class="st" style="align-items:flex-start"><div><b>${fd(b.f)}</b>${b.f===hoy()?' <span class="btPill" style="background:#b71c1c">Hoy</span>':''}<div class="s">🐗 ${E(b.coto)}${b.sitio?' · '+E(b.sitio):''}${b.fuente?'<br>Fuente: '+E(b.fuente):''}</div></div>${TECH?`<button class="btn" data-bx="${E(b.id)}">🗑️</button>`:''}</div>`).join('')
    :'<div class="note">📅 No tenemos batidas anunciadas en los próximos días. Pocos cotos las publican: si ves carteles, <a href="#" id="btAv2">avisa a los demás</a>.</div>';
  if($('btAv2'))$('btAv2').onclick=e=>{e.preventDefault();avisar();};
  el.querySelectorAll('[data-bx]').forEach(b=>b.onclick=async()=>{const id=b.dataset.bx;try{await jsEdit(BT_PATH,BT_DEF,G=>{G.batidas=(G.batidas||[]).filter(x=>x.id!==id);},'Batidas: quitar');await cargaBt();todo();}catch(x){alert(x.message);}});}
function leyenda(){const el=$('btLey');if(!el)return;const h=habil(new Date());
  el.innerHTML=`<span class="btLey"><i style="background:${h?'#e53935':'#90a4ae'}"></i>Zona de caza mayor (${h?'hoy se puede cazar':'hoy no se caza'})</span><span class="btLey"><i style="background:#b71c1c"></i>Coto con batida anunciada hoy</span><span class="btLey">📯 Aviso de la gente</span>`+
    (window.CAZA_GEO&&!hayResaques()?'<br>De momento solo las monterías; los resaques de batida llegan con la próxima actualización de datos.':'');}
function avisar(){if(window.cmAvisar)window.cmAvisar('caceria');else showTab('comunidad');}

/* ---------- administradores: añadir batida anunciada ---------- */
function admin(){const el=$('btAdm');if(!el||!TECH){if(el)el.style.display='none';return;}el.style.display='';
  if(el.dataset.ok)return;el.dataset.ok='1';
  const cotos=[...new Set(Object.values(window.CAZA_GEO||{}).flatMap(v=>v&&v.f?v.f.map(f=>f.a&&f.a.COTO).filter(Boolean):[]))].sort();
  el.innerHTML=`<details><summary style="cursor:pointer;font-weight:700">🔧 Añadir batida anunciada</summary><div class="note">Solo las que publica el coto o un organismo (calendarios, bandos, carteles). Sale en el mapa y, ese día, en «Antes de salir hoy».</div>
   <label class="note" style="display:block;margin-top:6px">Día *<input id="baF" type="date" class="town" style="width:100%;box-sizing:border-box"></label>
   <label class="note" style="display:block;margin-top:6px">Coto *<input id="baC" class="town" list="baCL" maxlength="80" placeholder="p. ej. BARDENAS REALES/ERREGE BARDEA" style="width:100%;box-sizing:border-box"><datalist id="baCL">${cotos.map(c=>`<option value="${E(c)}">`).join('')}</datalist></label>
   <label class="note" style="display:block;margin-top:6px">Sitio (opcional)<input id="baS" class="town" maxlength="120" placeholder="p. ej. Zona Sur, La Negra" style="width:100%;box-sizing:border-box"></label>
   <label class="note" style="display:block;margin-top:6px">Fuente *<input id="baO" class="town" maxlength="120" placeholder="p. ej. Comunidad de Bardenas, normas 2026-2027" style="width:100%;box-sizing:border-box"></label>
   <label class="note" style="display:flex;gap:8px;align-items:center;margin-top:6px"><input type="checkbox" id="baP"> Marcar con 🐗 el centro del mapa de arriba</label>
   <div class="row" style="margin-top:8px"><button class="btn pri" id="baG">💾 Guardar</button></div><div class="note" id="baM"></div></details>`;
  $('baG').onclick=async()=>{const m=$('baM'),f=$('baF').value,c=$('baC').value.trim(),o=$('baO').value.trim();if(!f||!c||!o){m.textContent='Faltan el día, el coto o la fuente.';return;}
    const b={id:'b'+Date.now().toString(36),f,coto:c,sitio:$('baS').value.trim(),fuente:o};if($('baP').checked&&MAP)b.pt=[+MAP.la.toFixed(4),+MAP.lo.toFixed(4)];
    m.textContent='💾 Guardando…';try{await jsEdit(BT_PATH,BT_DEF,G=>{G.batidas=(G.batidas||[]).filter(x=>x.f>=hoy());G.batidas.push(b);},'Batidas: '+c+' '+f);m.textContent='✅ Guardada.';await cargaBt();todo();if(typeof moAvisos==='function')moAvisos();}catch(x){m.textContent='❌ '+x.message;}};}

function todo(){estado();leyenda();lista();ficha();if(MAP)MAP.draw();}
async function abre(){if(!MAP){MAP=NavMap('btMap',dibuja,toca);MAP.fit(41.9,43.32,-2.5,-0.72);$('btIn').onclick=()=>MAP.zoom(1.6);$('btOut').onclick=()=>MAP.zoom(1/1.6);}
  svLoad('caza.js','CAZA_GEO',()=>{todo();admin();});await Promise.all([cargaBt(),cargaCm()]);todo();}
card.addEventListener('toggle',()=>{if(card.open)setTimeout(abre,30);});
$('btYo').onclick=e=>{e.stopPropagation();if(!card.open)card.open=true;yo();};
$('btAv').onclick=e=>{e.stopPropagation();avisar();};

/* ---------- «Antes de salir hoy»: batidas anunciadas y avisos de la gente de hoy ---------- */
if(typeof moAvisos==='function'){const _m=moAvisos;moAvisos=async function(){const r=await _m.apply(this,arguments);
  try{await Promise.all([cargaBt(),cargaCm()]);estado();const el=$('moAv');if(!el)return r;const h=el.querySelector('b');const L=[];
    BT.filter(b=>b.f===hoy()).forEach(b=>L.push(avDet(`🐗 <b>Batida anunciada hoy: ${E(b.coto)}</b>`,[b.sitio?E(b.sitio):'',b.fuente?'Fuente: '+E(b.fuente):'','Perro atado y ropa de colores vivos. Mira el mapa de «Zonas de caza y batidas».'].filter(Boolean).join('<br>'))));
    if(CM.length)L.push(avDet(`📯 <b>${CM.length} aviso${CM.length>1?'s':''} de cacería en curso (de la gente)</b>`,'Míralos en el mapa de «Zonas de caza y batidas», más abajo.'));
    if(L.length&&h){h.insertAdjacentHTML('afterend',L.join(''));const ok=[...el.querySelectorAll('.note')].find(n=>/no tenemos avisos/i.test(n.textContent));if(ok)ok.remove();}
    // el aviso general de batidas: que lleve al mapa
    const g=[...el.querySelectorAll('.avd')].find(a=>/día de batidas/.test(a.textContent));
    if(g&&!g.dataset.bt){g.dataset.bt='1';const s=g.querySelector('.s');if(s)s.insertAdjacentHTML('beforeend',' <a href="#" class="btIr">Ver las zonas en el mapa</a>');}
    el.querySelectorAll('.btIr').forEach(a=>a.onclick=e=>{e.preventDefault();card.open=true;card.scrollIntoView({behavior:'smooth',block:'start'});});}
  catch(e){console.log('batidas',e);}return r;};}
estado();

/* ---------- pantalla de Caza: también la capa de resaques ---------- */
try{if(typeof CZL!=='undefined'&&!CZL.some(l=>l[0]==='CAZAPE_Pol_ResaqueCazaM')){CZL.splice(4,0,['CAZAPE_Pol_ResaqueCazaM','Resaques de caza mayor (batidas)','#d84315','pl',1,/Jabalí|Ciervo|Gamo|Corzo/]);CZON.CAZAPE_Pol_ResaqueCazaM=true;}}catch(e){}
})();
