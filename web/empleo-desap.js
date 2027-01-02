/* =====================================================================
   🔎 PERSONAS DESAPARECIDAS (21 nov. 2026; la pantalla Empleo se quitó el 23 dic. 2026, Pedro) — se carga después de relax.js
   🔎 `desaparecidos`: alertas de personas desaparecidas en Navarra.
     - Titulares de los últimos 15 días sobre desapariciones y localizaciones en Navarra: los saca el robot de
       Titulares (tools/noticias.py, cada 2 h) de los MISMOS canales RSS → noticias/desaparecidos.json
       ({t, dias, items:[{t,u,f,d,e}]}, e = 'busca' o 'ok' = localizada). Solo titular + enlace + medio + hora.
     - Enlaces a las alertas oficiales (CNDES, Ministerio del Interior) y a SOS Desaparecidos, teléfonos 112
       y 116 000, y qué hacer si desaparece alguien.
     - Inicio: tarjeta roja «Se busca» (#dsCard) si hay un titular de búsqueda de las últimas 72 horas.
       Se puede cerrar (✕): no vuelve a salir para ese titular (localStorage `dsVisto`).
     - 🚫 Anular (22 dic. 2026, lo pidió Pedro: se coló una de talonarios de lotería): Pedro y Sonia quitan una alerta para
       TODOS desde el ⭐ Panel de administración, esta pantalla o la tarjeta del Inicio. Se apunta en
       noticias/desaparecidos_ocultos.json (urls + items); la app la esconde y el robot ya no la vuelve a sacar ni a avisar.
   ===================================================================== */
(function(){
const $=id=>document.getElementById(id);
const E=s=>(typeof esc==='function'?esc(s):String(s==null?'':s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c])));
const abre=u=>{if(window.amAbre)amAbre(u);else window.open(u,'_blank');};
const nrm=s=>String(s||'').normalize('NFD').replace(/[̀-ͯ]/g,'').toLowerCase();
const nuevo=(t,g,l,sc,ic,fam)=>{try{window.amNuevo(t,g,l,sc,ic,fam);}catch(e){}};
const hook=(t,fn)=>{if(window.svHook)svHook(t,fn);};
const svs=(id,h)=>(window.svSec?svSec:(i,x)=>{const s=document.createElement('section');s.id='t-'+i;s.innerHTML=x;(document.querySelector('.wrap')||document.body).appendChild(s);return s;})(id,h);
const hace=d=>{const m=Math.round((Date.now()-Date.parse(d))/60e3);if(!(m>=0))return '';if(m<60)return 'hace '+Math.max(1,m)+' min';const h=Math.round(m/60);if(h<24)return 'hace '+h+' h';const n=Math.round(h/24);return n===1?'ayer':'hace '+n+' días';};

const st=document.createElement('style');st.textContent=`
.emQb{display:flex;flex-wrap:wrap;gap:6px;margin-top:8px}
.dsIt{padding:9px 0;border-top:1px solid var(--line);cursor:pointer}.dsIt:first-child{border-top:0}
.dsIt b{font-size:15px;line-height:1.35;display:block}.dsIt .m{font-size:12px;color:var(--mut);margin-top:3px}
.dsE{display:inline-block;font-size:11.5px;font-weight:800;border-radius:8px;padding:1px 7px;margin-right:5px;vertical-align:1px}
.dsE.busca{background:#c62828;color:#fff}.dsE.ok{background:#e8f5e9;color:#2e7d32;border:1px solid #a5d6a7}
.dsTel{display:grid;grid-template-columns:1fr 1fr;gap:8px;margin-top:8px}.dsTel a,.dsTel a small{color:#fff!important}.dsTel a{display:block;text-decoration:none;border-radius:14px;padding:10px;font-weight:800;font-size:20px;text-align:center}
.dsTel a small{display:block;font-size:12px;font-weight:600;opacity:.95}
#dsCard{display:flex;align-items:center;gap:9px;background:linear-gradient(135deg,#ffebee,#fce4ec);border:1px solid #ef9a9a;border-radius:14px;padding:7px 8px 7px 10px;margin:8px 0;cursor:pointer;color:#3e0b0b}
#dsCard .i{flex:none;font-size:20px}#dsCard .x{flex:1;min-width:0}#dsCard .k{font-size:10.5px;font-weight:800;letter-spacing:.04em;text-transform:uppercase;color:#c62828}
#dsCard .t{font-size:14px;font-weight:700;line-height:1.25;margin-top:1px;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden}
#dsCard .m{font-size:11px;color:#8d4b4b;margin-top:1px}#dsCard .c{flex:none;border:0;background:none;color:#c62828;font-size:18px;padding:4px 6px;cursor:pointer}`;
document.head.appendChild(st);

try{Object.assign(BNI,{
 'i-lupa':'<g fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"><circle cx="14" cy="14" r="8" fill="currentColor" fill-opacity=".14"/><path d="M20 20l7 7"/><circle cx="14" cy="12" r="2.4"/><path d="M10 18.5c1-2 2.4-3 4-3s3 1 4 3"/></g>'});}catch(e){}

/* =================== 🔎 PERSONAS DESAPARECIDAS =================== */
const CNDES='https://cndes-web.ses.mir.es';
let DS=null;
const DS_P='noticias/desaparecidos.json',DS_OC='noticias/desaparecidos_ocultos.json';let OC=null;
async function dsLoad(force){if(DS&&!force)return DS;let D={items:[]};
  try{const r=await Promise.all([jsLoad(DS_P,{items:[]},force),jsLoad(DS_OC,{urls:[]},force)]);D=r[0]||D;OC=r[1]||{};}catch(e){}
  const no=new Set((OC&&OC.urls)||[]);DS=Object.assign({},D,{items:(D.items||[]).filter(x=>!no.has(x.u))});return DS;}
// 🚫 anular y ↩️ recuperar (solo administradores: hace falta la llave de GitHub)
async function dsAnula(x){OC=await jsEdit(DS_OC,{urls:[]},d=>{d.urls=(d.urls||[]).filter(u=>u!==x.u).concat(x.u).slice(-300);
    d.items=(d.items||[]).filter(y=>y.u!==x.u).concat({t:x.t,u:x.u,f:x.f,d:x.d,e:x.e}).slice(-30);},'Desaparecidos: anular alerta');dsTras();}
async function dsRecupera(u){let x=null;OC=await jsEdit(DS_OC,{urls:[]},d=>{x=(d.items||[]).find(y=>y.u===u);d.urls=(d.urls||[]).filter(y=>y!==u);d.items=(d.items||[]).filter(y=>y.u!==u);},'Desaparecidos: recuperar alerta');
  // si el robot ya la había quitado de la lista, se vuelve a poner
  const D=await jsLoad(DS_P,{items:[]},true);
  if(x&&!(D.items||[]).some(y=>y.u===u))await jsEdit(DS_P,{items:[]},d=>{d.items=(d.items||[]).concat(x).sort((a,b)=>a.d<b.d?1:-1);},'Desaparecidos: recuperar alerta');
  dsTras();}
function dsTras(){DS=null;dsLoad().then(()=>{dsHome();dsRender();});}
async function dsPide(x){if(!confirm('¿Anular esta alerta? Dejará de salir a todo el mundo.\n\n«'+x.t+'»'))return false;
  try{await dsAnula(x);toast('🚫 Alerta anulada para todos');return true;}catch(e){toast('❌ No se pudo anular: '+e.message);return false;}}
window.DSX={lista:async f=>(await dsLoad(f)).items,anuladas:()=>((OC&&OC.items)||[]).slice().reverse(),anula:dsPide,recupera:dsRecupera};
svs('desaparecidos',`<div class="card"><b>🔎 Desaparecidos en Navarra</b><div class="note">Si ves a alguien de estas alertas, <b>no actúes por tu cuenta: llama al 112</b> y di dónde y cuándo lo has visto. Compartir la alerta oficial también ayuda.</div>
 <div class="dsTel"><a href="tel:112" style="background:#c62828">112<small>Emergencias · SOS Navarra</small></a><a href="tel:116000" style="background:#6a1b9a">116 000<small>Menores desaparecidos</small></a></div></div>
<div class="card"><b>🚨 Alertas oficiales</b><div class="note">Las fichas con foto las publica la policía. Aquí tienes dónde verlas:</div>
 <div class="emQb"><button class="btn pri" id="dsCN">🏛️ Centro Nacional de Desaparecidos</button><button class="btn" id="dsSOS">SOS Desaparecidos</button></div></div>
<div class="card"><b>📰 En las noticias (últimos 15 días)</b><div class="note">Titulares de medios navarros sobre desapariciones y personas localizadas. Toca uno para leerlo en el medio.</div><div id="dsL" style="margin-top:6px"><div class="note">Cargando…</div></div><div class="note" style="margin-top:8px;opacity:.8">🔒 Solo mostramos lo que ya han publicado los medios o las autoridades para ayudar a encontrar a la persona, y se quita a los 15 días. Si eres la persona o su familia y quieres que lo retiremos (por ejemplo, porque ya ha aparecido), escríbenos a <a href="mailto:participa@basatina.es">participa@basatina.es</a> y lo quitamos en cuanto lo leamos.</div></div>
<div class="card"><b>🧭 Si desaparece alguien cercano</b><div class="note" style="line-height:1.55">• <b>No esperes 24 horas</b>: es un mito. Si es menor, mayor o tiene problemas de salud, llama ya al 112.<br>• Denuncia en la Policía Foral, Policía Nacional, Guardia Civil o Policía Municipal, con una foto reciente, su ropa, su móvil y los sitios a los que suele ir.<br>• Busca en casa, en casa de familiares y amigos, en parques y en los lugares donde vivió antes.<br>• Antes de difundir nada en redes, habla con la policía. Comparte solo alertas oficiales y quítalas cuando aparezca.</div></div>`);
nuevo('desaparecidos','Servicios','🔎 Desaparecidos','pueblo','i-lupa','r');

async function dsRender(force){const el=$('dsL');const D=await dsLoad(force);const L=(D.items||[]);
  el.innerHTML=L.length?L.map((x,i)=>`<div class="dsIt" data-i="${i}"><b><span class="dsE ${x.e==='ok'?'ok':'busca'}">${x.e==='ok'?'📍 Localizada':'🔎 Se busca'}</span>${E(x.t)}</b><div class="m">${E(x.f)} · ${hace(x.d)}</div>${TECH?`<button class="btn" data-an="${i}" style="margin-top:6px">🚫 Anular alerta</button>`:''}</div>`).join('')
   :'<div class="note">No hay titulares de desapariciones en Navarra estos días. Las alertas oficiales están en el Centro Nacional de Desaparecidos.</div>';
  el.querySelectorAll('[data-i]').forEach(d=>d.onclick=()=>abre(L[+d.dataset.i].u));
  el.querySelectorAll('[data-an]').forEach(b=>b.onclick=async e=>{e.stopPropagation();b.disabled=true;if(!await dsPide(L[+b.dataset.an]))b.disabled=false;});}
$('dsCN').onclick=()=>abre(CNDES);
$('dsSOS').onclick=()=>abre('https://sosdesaparecidos.es');
hook('desaparecidos',()=>dsRender(true));

// tarjeta en el Inicio: solo si hay un titular «Se busca» de las últimas 72 horas que no hayas cerrado
const visto=()=>{try{return JSON.parse(localStorage.getItem('dsVisto')||'[]');}catch(e){return [];}};
async function dsHome(force){const ini=$('t-mtiempo');if(!ini)return;let el=$('dsCard');
  const D=await dsLoad(force),V=visto();
  const x=(D.items||[]).find(x=>x.e!=='ok'&&Date.now()-Date.parse(x.d)<72*3600e3&&!V.includes(x.u));
  if(!x){if(el)el.style.display='none';return;}
  if(!el){const ref=$('nwTk');ini.insertAdjacentHTML('afterbegin','<div id="dsCard" role="button"></div>');el=$('dsCard');if(ref&&ref.parentNode===ini)ref.after(el);}
  el.style.display='';
  el.innerHTML=`<div class="i">🔎</div><div class="x"><div class="k">Alerta · Se busca en Navarra</div><div class="t">${E(x.t)}</div><div class="m">${E(x.f)} · ${hace(x.d)} · toca para ver más</div>${TECH?'<button class="btn an" style="margin-top:6px">🚫 Anular alerta</button>':''}</div><button class="c" aria-label="Cerrar">✕</button>`;
  el.onclick=e=>{if(e.target.closest('.an')){e.stopPropagation();dsPide(x);return;}if(e.target.closest('.c')){e.stopPropagation();try{const v=visto();v.push(x.u);localStorage.setItem('dsVisto',JSON.stringify(v.slice(-40)));}catch(_){}el.style.display='none';return;}showTab('desaparecidos');};}
setTimeout(()=>dsHome(),2600);
setInterval(()=>{if($('t-mtiempo')&&$('t-mtiempo').classList.contains('on'))dsHome(true);},30*60e3);

/* ---------- fuentes en el pie de cada pantalla (oficial.js) ---------- */
try{Object.assign(window.BNA_DATOS||{},{
  desaparecidos:'titulares y enlaces de los medios de Titulares de Navarra · alertas oficiales: Centro Nacional de Desaparecidos (Ministerio del Interior)'});}catch(e){}
})();
