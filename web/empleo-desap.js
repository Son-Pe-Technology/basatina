/* =====================================================================
   💼 EMPLEO EN NAVARRA y 🔎 PERSONAS DESAPARECIDAS (21 nov. 2026) — se carga después de relax.js
   Las dos pantallas van en el grupo «Servicios».

   💼 `empleo`: dónde están las ofertas de trabajo abiertas en Navarra.
     - Arriba: botón grande a las ofertas del Servicio Navarro de Empleo (SNE–Nafar Lansare) y un buscador
       (palabra + pueblo) que abre la búsqueda en Indeed, Jooble o Google.
     - Lista EM_L: portales y bolsas de empleo. Para añadir uno: una línea más en EM_L →
         {n:'Nombre', c:['temas'], d:'Qué es', w:'web', t:'teléfono'}
       Temas (EM_T): ofi (oficial), portal, publico (oposiciones), joven, social, emprende.
       Si no hay web comprobada, no se pone `w`: sale «🔎 Buscar».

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
.emChips{display:flex;gap:6px;overflow-x:auto;padding:2px 0 6px}.emChips button{flex:none;border:1px solid var(--line);background:none;color:inherit;border-radius:18px;padding:6px 12px;font:inherit;font-size:14px;cursor:pointer}
.emChips button.on{background:#303f9f;color:#fff;border-color:transparent}
.emCo{border-top:1px solid var(--line);padding:8px 0}.emCo>summary{cursor:pointer;font-weight:800;font-size:15px}.emCo .note{line-height:1.55;margin-top:6px}
.emIt{padding:10px 0;border-top:1px solid var(--line)}.emIt:first-child{border-top:0}.emIt b{font-size:15.5px}
.emIt .d{font-size:14px;line-height:1.45;margin-top:4px}.emIt .a{display:flex;flex-wrap:wrap;gap:6px;margin-top:7px}
.emIt .a button,.emIt .a a{border:1px solid var(--line);background:none;color:var(--acc);border-radius:10px;padding:5px 9px;font:inherit;font-size:13px;cursor:pointer;text-decoration:none}
.emBig{display:block;width:100%;margin-top:8px;border:0;border-radius:14px;padding:13px 12px;font:inherit;font-size:16px;font-weight:800;color:#fff;background:linear-gradient(150deg,#7986cb,#303f9f);cursor:pointer;text-align:left}
.emBig small{display:block;font-size:12.5px;font-weight:500;opacity:.9;margin-top:2px}
.emQ{display:grid;grid-template-columns:1fr 1fr;gap:6px;margin-top:8px}.emQ input{width:100%;box-sizing:border-box}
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
 'i-maletin':'<g fill="none" stroke="currentColor" stroke-width="2.2" stroke-linejoin="round"><rect x="5" y="11" width="22" height="15" rx="3" fill="currentColor" fill-opacity=".14"/><path d="M12 11V8.5A2.5 2.5 0 0 1 14.5 6h3A2.5 2.5 0 0 1 20 8.5V11M5 17h22"/></g>',
 'i-lupa':'<g fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"><circle cx="14" cy="14" r="8" fill="currentColor" fill-opacity=".14"/><path d="M20 20l7 7"/><circle cx="14" cy="12" r="2.4"/><path d="M10 18.5c1-2 2.4-3 4-3s3 1 4 3"/></g>'});}catch(e){}

/* =================== 💼 EMPLEO =================== */
const SNE='https://administracionelectronica.navarra.es/EmpleoIntermediacion/listadodeofertas';
// 9 dic. 2026 (Pedro): menos pestañas repetidas → Oficial, Portales, Contactos de interés y Consejos
const EM_T=[['todo','✨ Todo'],['ofi','🏛️ Oficial'],['portal','🌐 Portales'],['contacto','📇 Contactos de interés']];
const EM_L=[
 {n:'Servicio Navarro de Empleo – Nafar Lansare (SNE–NL)',c:['ofi'],d:'Las ofertas de trabajo de toda Navarra que gestiona el servicio público de empleo. En cada oferta pone cómo apuntarse (muchas, con el botón «Inscribirme»).',w:SNE},
 {n:'Agencia de Empleo de Tudela (SNE–NL)',c:['ofi','contacto'],d:'Ofertas, orientación y cursos para la Ribera. Calle Díaz Bravo, 20 (Tudela).',t:'948 82 18 70'},
 {n:'Indeed · empleo en Navarra',c:['portal'],d:'Buscador que junta ofertas de muchas webs y empresas.',w:'https://es.indeed.com/browsejobs/in/Navarra-provincia'},
 {n:'InfoJobs · ofertas en Navarra',c:['portal'],d:'El portal de empleo más usado en España. Hace falta cuenta para apuntarse a las ofertas.',w:'https://www.infojobs.net/ofertas-trabajo/navarra'},
 {n:'Jooble · Comunidad Foral de Navarra',c:['portal'],d:'Buscador de ofertas de muchas webs. Puedes recibir las nuevas en tu correo.',w:'https://es.jooble.org/trabajo/Comunidad-Foral-de-Navarra'},
 {n:'Cámara de Comercio de Navarra · ofertas de empleo',c:['portal'],d:'Ofertas que publican empresas navarras a través de la Cámara (también en pueblos como Andosilla).'},
 {n:'Empleo público del Gobierno de Navarra (oposiciones)',c:['ofi'],d:'Convocatorias de oposiciones y listas de contratación temporal de la Administración foral.'},
 {n:'Universidad Pública de Navarra (UPNA) · empleo público',c:['ofi'],d:'Convocatorias de plazas de la UPNA (personal técnico, de gestión y de servicios).',w:'https://www.unavarra.es/sede/tablon-electronico/empleo-publico/convocatorias-pas?submenu=yes&opcion=3'},
 {n:'Boletín Oficial de Navarra (BON) · oposiciones de ayuntamientos',c:['ofi'],d:'Ahí salen las convocatorias de ayuntamientos, mancomunidades y concejos de Navarra.'},
 {n:'Garantía Juvenil en Navarra (SEPE)',c:['contacto'],d:'Para jóvenes de 16 a 29 años: boletines con ofertas sin experiencia, escuelas taller y cursos con contrato.'},
 {n:'Escuelas taller (formación + contrato)',c:['contacto'],d:'Programas de 16 a 30 años en los que aprendes un oficio cobrando (hostelería en Tudela, comercio y almacén en Pamplona…).'},
 {n:'Red Navarra de Lucha contra la Pobreza · ofertas de entidades sociales',c:['contacto'],d:'Trabajo en el ámbito educativo y social: educadores, orientadores, atención directa…'},
 {n:'Navarra Emprende · Bolsa de relevo de negocios',c:['contacto'],d:'Negocios que buscan a alguien que los continúe, y asesoramiento gratis para emprender.'},
 {n:'Ruta 31 (CEIN)',c:['contacto'],d:'Programa gratuito para validar tu idea y poner en marcha tu negocio en Navarra.'}
];
let EMT='todo';
svs('empleo',`<div class="card"><b>💼 Empleo en Navarra</b><div class="note">Ofertas de trabajo abiertas ahora mismo. BasatiNA no gestiona ofertas: te lleva a las webs donde se publican.</div>
 <button class="emBig" id="emSNE">🏛️ Ofertas del Servicio Navarro de Empleo<small>Todas las ofertas públicas de Navarra, al día</small></button></div>
<div class="card" id="emOfC"><b>🆕 Ofertas del SNE abiertas ahora</b><div class="note" id="emOfN">Cargando…</div>
 <div class="emQ"><select id="emOfZ" class="town"><option value="">Toda Navarra</option></select><input id="emOfK" class="town" placeholder="Puesto o pueblo"></div>
 <div class="emQb"><label><input type="checkbox" id="emOfS"> Sin experiencia</label><label><input type="checkbox" id="emOfJ"> Jornada completa</label></div>
 <div id="emOfL" style="margin-top:6px"></div></div>
<div class="card"><b>🔎 Buscar un trabajo</b><div class="emQ"><input id="emK" class="town" placeholder="¿De qué? (camarero, soldador…)"><input id="emP" class="town" placeholder="¿Dónde? (Navarra)"></div>
 <div class="emQb"><button class="btn pri" data-q="indeed">Buscar en Indeed</button><button class="btn" data-q="jooble">En Jooble</button><button class="btn" data-q="google">En Google</button></div></div>
<div class="card"><div class="emChips" id="emT"></div><div id="emL" style="margin-top:6px"></div></div>
<div class="card"><b>💡 Consejos</b><div class="note">Para el currículum, la carta y la entrevista. Toca cada apartado para abrirlo.</div>
 <details class="emCo"><summary>📄 El currículum</summary><div class="note">• Una página (dos como mucho si tienes mucha experiencia). Arriba: nombre, teléfono, correo y pueblo; la foto, opcional.<br>• Empieza por lo más reciente y pon lo que hiciste en cada trabajo, no solo el puesto: «atendía a 80 clientes al día», «llevaba el almacén»…<br>• Cámbialo un poco para cada oferta: pon arriba lo que más se parece a lo que piden y usa sus mismas palabras.<br>• Carnés (de conducir, de carretillero, manipulador de alimentos…), idiomas y programas que sabes usar, en su apartado.<br>• Sin faltas de ortografía: que lo lea otra persona antes. Guárdalo en PDF con tu nombre («CV-Ane-Goñi.pdf»).</div></details>
 <details class="emCo"><summary>✉️ La carta o el correo de presentación</summary><div class="note">• Corto: 5 o 6 líneas. Di a qué oferta te apuntas, por qué encajas (una o dos cosas concretas) y cuándo puedes empezar.<br>• Escribe a la empresa por su nombre: se nota cuando es una carta para todas.<br>• En el asunto del correo, el puesto y tu nombre: «Camarero fin de semana – Iker Ruiz».<br>• Si llevas el currículum en mano, pregunta por la persona que contrata y deja tu teléfono bien claro.</div></details>
 <details class="emCo"><summary>🗣️ La entrevista</summary><div class="note">• Antes: mira la web de la empresa y relee la oferta. Prepara 3 cosas que hayas hecho bien y cuéntalas con ejemplos.<br>• Preguntas que casi siempre salen: «háblame de ti», «por qué quieres este trabajo», «un punto fuerte y uno débil», «qué horario puedes hacer».<br>• Llega 10 minutos antes, con el móvil en silencio y ropa limpia y adecuada al puesto.<br>• Al final, pregunta tú algo (horario, cómo es el día a día, cuándo dirán algo): demuestra interés.<br>• Si es por videollamada: buena luz de frente, sin ruido y prueba la cámara antes.</div></details>
 <details class="emCo"><summary>🛡️ Ofertas falsas</summary><div class="note">• Ninguna oferta seria te pide dinero, los datos del banco o que llames a números de pago (los que empiezan por 803, 806 o 807).<br>• Desconfía de sueldos muy altos por poco trabajo y de las empresas que no dicen su nombre.<br>• No mandes copia del DNI hasta que te contraten.</div></details>
 <details class="emCo"><summary>✅ Antes de empezar a buscar</summary><div class="note">• Inscríbete como demandante de empleo en el SNE–NL: muchas ofertas lo piden y te pueden avisar a ti.<br>• Ten tu currículum en PDF en el móvil para enviarlo enseguida.<br>• Apúntate a las alertas de los portales con el puesto y la zona que buscas.<br>• ¿Conoces una bolsa de empleo navarra que falte? Cuéntanoslo en el <a href="#" id="emBuz">buzón de sugerencias</a>.</div></details></div>`);
nuevo('empleo','Servicios','💼 Empleo','pueblo','i-maletin','b');

function emRender(){
  $('emT').innerHTML=EM_T.map(([k,l])=>`<button class="${k===EMT?'on':''}" data-k="${k}">${l}</button>`).join('');
  $('emT').querySelectorAll('button').forEach(b=>b.onclick=()=>{EMT=b.dataset.k;emRender();});
  const L=EM_L.filter(x=>EMT==='todo'||x.c.includes(EMT)),el=$('emL');
  el.innerHTML=L.map((x,i)=>`<div class="emIt"><b>${E(x.n)}</b><div class="d">${E(x.d)}</div><div class="a">${x.w?`<button data-w="${E(x.w)}">🌐 Ver ofertas</button>`:`<button data-s="${i}">🔎 Buscar</button>`}${x.t?`<a href="tel:${E(x.t.replace(/\s/g,''))}">📞 ${E(x.t)}</a>`:''}</div></div>`).join('');
  el.querySelectorAll('[data-w]').forEach(b=>b.onclick=()=>abre(b.dataset.w));
  el.querySelectorAll('[data-s]').forEach(b=>b.onclick=()=>abre('https://www.google.com/search?q='+encodeURIComponent(L[+b.dataset.s].n+' Navarra')));}
$('emSNE').onclick=()=>abre(SNE);
/* 🆕 21 dic. 2026 (Pedro): las ofertas del SNE dentro de la app. Las lee tools/empleo_sne.py cada 3 horas (rama «empleo»)
   y aquí se enseñan TAL CUAL las publica el SNE, sin IA. Para apuntarse, el botón abre la oferta oficial. */
const OF_URL='https://raw.githubusercontent.com/Son-Pe-Technology/basatina/empleo/ofertas.json';
let OF=null,OFn=30;
const ofDia=s=>{const m=/(\d\d)\/(\d\d)\/(\d{4})/.exec(s||'');return m?new Date(+m[3],+m[2]-1,+m[1]):null;};
async function ofCarga(){if(OF)return OF;try{const r=await fetch(OF_URL+'?t='+Math.floor(Date.now()/1800e3));if(r.ok)OF=await r.json();}catch(e){}return OF;}
function ofPinta(){const J=OF,el=$('emOfL');if(!el)return;
  if(!J||!(J.ofertas||[]).length){$('emOfN').textContent='Ahora no se pueden cargar las ofertas. Míralas en la web del SNE con el botón de arriba.';el.innerHTML='';return;}
  const zs=[...new Set(J.ofertas.map(o=>o.z).filter(Boolean))].sort(),sel=$('emOfZ');
  if(sel.options.length<2)sel.insertAdjacentHTML('beforeend',zs.map(z=>`<option>${E(z)}</option>`).join(''));
  const z=sel.value,k=nrm($('emOfK').value.trim()),sin=$('emOfS').checked,com=$('emOfJ').checked,hoy=new Date();hoy.setHours(0,0,0,0);
  const L=J.ofertas.filter(o=>{const f=o.f||{},h=ofDia(o.hasta);if(h&&h<hoy)return false;if(z&&o.z!==z)return false;
    if(sin&&!/sin experiencia/i.test(f.exp||''))return false;if(com&&!/completa/i.test(f.jornada||''))return false;
    return !k||nrm(o.t+' '+o.pueblo+' '+(f.cat||'')).includes(k);});
  const hh=Math.round((Date.now()/1000-J.gen)/3600);
  $('emOfN').innerHTML=`${L.length} de ${J.ofertas.length} ofertas · actualizado ${hh<1?'hace menos de una hora':'hace '+hh+' h'}. Toca una para ver los detalles. Fuente: Servicio Navarro de Empleo – Nafar Lansare.`;
  const fila=(l,v)=>v?`<div><b style="font-size:13px">${l}:</b> ${E(v)}</div>`:'';
  el.innerHTML=L.slice(0,OFn).map(o=>{const f=o.f||{};return `<details class="emIt"><summary><b>${E(o.t)}</b><div class="d">📍 ${E(o.pueblo)}${o.plazas>1?' · '+o.plazas+' plazas':''}${f.jornada?' · '+E(f.jornada):''}${o.hasta?' · hasta el '+E(o.hasta.slice(0,5)):''}</div></summary>
    <div class="d">${fila('Sueldo',f.salario)}${fila('Horario',f.horario)}${fila('Experiencia',f.exp)}${fila('Estudios',f.est)}${fila('Contrato',f.contrato)}${fila('Duración',f.dur)}${fila('Carnet',f.carnet)}${fila('Vehículo propio',f.veh)}${fila('Funciones',f.func)}${fila('Otros requisitos',f.otros)}${fila('Empresa',f.empresa)}<div class="note">Oferta ${E(o.num)}</div></div>
    <div class="a"><button data-of="${E(o.url)}">✍️ Ver y apuntarse en el SNE</button></div></details>`;}).join('')+
    (L.length>OFn?`<button class="btn" id="emOfM" style="margin-top:8px">Ver ${Math.min(30,L.length-OFn)} más</button>`:'')+(L.length?'':'<div class="note">No hay ofertas con esos filtros.</div>');
  el.querySelectorAll('[data-of]').forEach(b=>b.onclick=()=>abre(b.dataset.of));
  const m=$('emOfM');if(m)m.onclick=()=>{OFn+=30;ofPinta();};}
['emOfZ','emOfS','emOfJ'].forEach(i=>$(i).addEventListener('change',()=>{OFn=30;ofPinta();}));
$('emOfK').addEventListener('input',()=>{OFn=30;ofPinta();});
hook('empleo',async()=>{await ofCarga();ofPinta();});
document.querySelectorAll('#t-empleo [data-q]').forEach(b=>b.onclick=()=>{const k=$('emK').value.trim(),p=$('emP').value.trim()||'Navarra';
  const u={indeed:'https://es.indeed.com/jobs?q='+encodeURIComponent(k)+'&l='+encodeURIComponent(p),
    jooble:'https://es.jooble.org/SearchResult?ukw='+encodeURIComponent(k)+'&rgns='+encodeURIComponent(p),
    google:'https://www.google.com/search?q='+encodeURIComponent((k?k+' ':'')+'ofertas de empleo '+p)}[b.dataset.q];abre(u);});
$('emBuz').onclick=e=>{e.preventDefault();showTab('buzon');};
hook('empleo',emRender);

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
  empleo:'ofertas: Servicio Navarro de Empleo – Nafar Lansare (Gobierno de Navarra), tal cual se publican, cada 3 horas · enlaces a las webs de cada portal de empleo',
  desaparecidos:'titulares y enlaces de los medios de Titulares de Navarra · alertas oficiales: Centro Nacional de Desaparecidos (Ministerio del Interior)'});}catch(e){}
window.EM_L=EM_L;
})();
