/* =====================================================================
   ♿ DEPORTE ADAPTADO NAVARRO (10 dic. 2026, lo pidió Pedro) — se carga después de deporte-rural.js
   1. «Deporte adaptado» como deporte nuevo de Deporte navarro (DP_DEPS, clave `adaptado`): los administradores
      apuntan partidos y campeonatos en Deporte navarro con ese deporte y salen aquí y en Deporte navarro.
   2. Pantalla `adaptado`, pestaña de la familia «Deporte» (M6_FAM.deporte en menu6.js, grupo «Ocio»):
      - Próximas citas: las de Deporte navarro con dep='adaptado' + las de la Agenda cultural que tengan
        palabras de AD_KW (deporte adaptado, inclusivo, silla de ruedas, goalball, boccia…).
      - Últimos resultados (Deporte navarro, dep='adaptado').
      - Modalidades y clubes de Navarra: lista AD_M (añadir uno = una línea: [emoji, modalidad, quién, explicación]).
   Datos de los clubes: noticias del Ayuntamiento de Pamplona, ONCE, Parlamento de Navarra y prensa (dic. 2026).
   ===================================================================== */
(function(){
const $=id=>document.getElementById(id);
const E=s=>(typeof esc==='function'?esc(s):String(s==null?'':s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c])));
const abre=u=>{if(window.amAbre)amAbre(u);else window.open(u,'_blank');};
const hook=(t,fn)=>{if(window.svHook)svHook(t,fn);};
const urlOk=u=>/^https?:\/\//.test(u||'');

/* ---------- 1. deporte nuevo en Deporte navarro ---------- */
try{if(!DP_DEPS.some(x=>x[0]==='adaptado')){const i=DP_DEPS.findIndex(x=>x[0]==='otros');DP_DEPS.splice(i<0?DP_DEPS.length:i,0,['adaptado','Deporte adaptado','♿']);}}catch(e){}

try{Object.assign(BNI,{'i-adaptado':'<g fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><circle cx="15" cy="5.5" r="2.6" fill="currentColor" fill-opacity=".2"/><path d="M14.5 9.5v8h7l3 7"/><path d="M14.5 13.5h6"/><path d="M11 13.2a7.5 7.5 0 1 0 10.4 9.6" fill="currentColor" fill-opacity=".1"/></g>'});}catch(e){}

const AD_M=[
 ['🏀','Baloncesto en silla de ruedas','CD Baloncesto en Silla de Ruedas Navarra (BSR Navarra), Pamplona','El primer club navarro dedicado solo al deporte adaptado. Nació para que quien juega en Navarra no tuviera que irse a entrenar a otras comunidades. Organiza campus inclusivos.'],
 ['🔔','Goalball','Goalball Navarra · Club Deportivo para Ciegos de Navarra','Deporte para personas con discapacidad visual: con los ojos tapados, se lanza y se para un balón con cascabel. El equipo navarro juega la Liga Nacional de la Federación Española de Deportes para Ciegos y tiene escuela para los más jóvenes.'],
 ['🎯','Boccia','Club Deportivo Aspace (ASPACE Navarra)','Lanzar bolas lo más cerca posible de una bola blanca, parecido a la petanca. Lo practican sobre todo personas con parálisis cerebral o grandes discapacidades físicas.'],
 ['🦽','Eslalon en silla de ruedas','Club Deportivo Aspace (ASPACE Navarra)','Recorrido con puertas, rampas y giros en silla de ruedas, contra reloj. Es una buena forma de empezar a competir.'],
 ['🎾','Pádel adaptado','Club Deportivo El Molino','Pádel para personas con discapacidad intelectual. Sus deportistas compiten en el Campeonato de España FEDDI.'],
 ['🤿','Buceo adaptado','Federación Navarra de Actividades Subacuáticas, en la UPNA','Bautizos de buceo, buceo adaptado e hidroterapia en la piscina de la Universidad Pública de Navarra.'],
 ['🏅','Natación, atletismo, esquí nórdico, tiro, tiro con arco, hípica y paraescalada','Federación Navarra de Deportes Adaptados y federaciones con modalidad adaptada','Deportistas navarros que suben al podio en los campeonatos de España de cada modalidad.'],
 ['🏫','Escuelas deportivas','Federación Navarra de Deportes Adaptados','Escuelas para empezar en el deporte adaptado, con el apoyo del Ayuntamiento de Pamplona.']
];
const AD_KW=/deporte adaptado|deportes adaptados|deporte inclusivo|juego inclusivo|silla de ruedas|goalball|boccia|eslalon|slalom en silla|paral[ií]mpic|para-?atletismo|para-?natación|paraescalada|discapacidad/i;

const st=document.createElement('style');st.textContent=`
.adM{display:grid;grid-template-columns:1fr;gap:6px;margin-top:8px}.adM div{border:1px solid var(--line);border-radius:12px;padding:8px 10px}
.adM b{font-size:15px}.adM i{display:block;font-style:normal;font-size:12.5px;color:var(--mut);margin-top:2px}.adM p{margin:3px 0 0;font-size:13.5px;line-height:1.4}
.adC{display:flex;gap:10px;align-items:flex-start;padding:8px 0;border-top:1px solid var(--line)}.adC:first-child{border-top:0}
.adC .d{flex:none;width:44px;text-align:center;border-radius:10px;background:rgba(9,123,164,.1);padding:3px 0;line-height:1.1}.adC .d b{display:block;font-size:18px}.adC .d small{font-size:11px}
.adC .s{font-size:12.5px;color:var(--mut);margin-top:2px}.adC .r{flex:none;font-weight:800;color:var(--acc)}
.adC .adP{min-width:34px;text-align:center;border-radius:10px;padding:4px 6px;background:rgba(127,127,127,.12);color:inherit}.adC .adP.po{background:#f4c430;color:#3a2a00}`;
document.head.appendChild(st);

(window.svSec?svSec:(id,h)=>{const s=document.createElement('section');s.id='t-'+id;s.innerHTML=h;(document.querySelector('.wrap')||document.body).appendChild(s);return s;})('adaptado',
`<div class="card"><b>♿ Deporte adaptado navarro</b><div class="note">Deporte para personas con discapacidad física, visual o intelectual, y deporte inclusivo, en el que se juega todos juntos. Aquí tienes las próximas citas en Navarra y los clubes donde empezar.</div>
 <div class="row" style="margin-top:8px;flex-wrap:wrap"><button class="btn pri" id="adDep">🏆 Ver en Deporte navarro</button></div></div>
<div class="card"><b>📅 Próximas citas</b><div id="adP" style="margin-top:6px"><div class="note">Cargando…</div></div></div>
<div class="card"><b>🏁 Últimos resultados</b><div id="adR" style="margin-top:6px"></div></div>
<div class="card"><b>🏆 Ligas y competiciones</b><div class="note">Donde compiten los equipos y deportistas navarros.</div><div class="adM" id="adL"></div></div>
<div class="card"><b>🥇 Resultados de navarros en campeonatos</b><div class="note">Mundiales, campeonatos de España y ligas. Se actualiza solo cada semana.</div><div id="adF" style="margin-top:6px"><div class="note">Cargando…</div></div></div>
<div class="card"><b>⭐ Logros navarros</b><div class="adM" id="adO"></div></div>
<div class="card"><b>📖 Modalidades y clubes</b><div class="adM" id="adM"></div></div>
<div class="card"><b>🙋 ¿Quieres empezar?</b><div class="note" style="line-height:1.5">Pregunta en el club de la modalidad que te guste o en el servicio de deportes de tu ayuntamiento. Muchos clubes dejan probar antes de apuntarse. ¿Conoces un club o una cita que falte? Cuéntanoslo en el Buzón de sugerencias.</div></div>`);
try{window.amNuevo('adaptado','Qué hacer','♿ Deporte adaptado','fiesta','i-adaptado','b');}catch(e){}

const fila=x=>{const dt=new Date(x.f+'T12:00');return `<div class="adC"><div class="d"><small>${dt.toLocaleDateString('es-ES',{weekday:'short'}).replace('.','')}</small><b>${dt.getDate()}</b><small>${dt.toLocaleDateString('es-ES',{month:'short'}).replace('.','')}</small></div>
  <div style="flex:1;min-width:0"><b>${E(x.t)}</b><div class="s">${[x.h&&'🕛 '+x.h,x.lugar&&'📍 '+x.lugar].filter(Boolean).map(E).join(' · ')}</div>${urlOk(x.url)?`<div class="s"><a href="#" data-u="${E(x.url)}">Más información ›</a></div>`:''}</div>${x.res?`<div class="r">${E(x.res)}</div>`:''}</div>`;};

async function adRender(){
  $('adM').innerHTML=AD_M.map(m=>`<div><b>${m[0]} ${E(m[1])}</b><i>${E(m[2])}</i><p>${E(m[3])}</p></div>`).join('');
  const hoy=typeof hoyYmd==='function'?hoyYmd():new Date().toISOString().slice(0,10);
  let G={partidos:[]},A={eventos:[]};
  try{G=await jsLoad(DP_PATH,DP_DEF)||G;}catch(e){}
  try{A=await jsLoad('agenda/cultura.json',{eventos:[]})||A;}catch(e){}
  let D={ligas:[],logros:[]};try{D=await jsLoad('deporte/adaptado.json',D)||D;}catch(e){}
  $('adL').innerHTML=(D.ligas||[]).map(l=>`<div><b>${E(l.n)}</b><i>${E(l.quien)} · ${E(l.org)}</i><p>${E(l.d)}</p>${urlOk(l.url)?`<p><a href="#" data-u="${E(l.url)}">Más información ›</a></p>`:''}</div>`).join('')||'<div class="note">Pronto.</div>';
  $('adO').innerHTML=(D.logros||[]).map(l=>`<div><b>${E(l.t)}</b><i>${E(l.cuando)}</i><p>${E(l.d)}</p></div>`).join('')||'<div class="note">Pronto.</div>'
  /* resultados oficiales (robot tools/deporte_adaptado.py): Gobierno de Navarra y Fundación Miguel Induráin */
  let F={res:[]};try{F=await jsLoad('deporte/adaptado_resultados.json',F)||F;}catch(e){}
  const FR=(F.res||[]).filter(x=>x.puesto&&x.puesto!=='—'&&!/^\*/.test(x.texto||''));
  const filaF=x=>{const dt=new Date(x.f+'T12:00');const q=[x.quienes.join(', '),x.clubes.filter(c=>!x.quienes.includes(c)).join(', ')].filter(Boolean).join(' · ');
    return `<div class="adC"><div class="d"><small>${dt.toLocaleDateString('es-ES',{month:'short'}).replace('.','')}</small><b>${dt.getDate()}</b><small>${dt.getFullYear()}</small></div>
    <div style="flex:1;min-width:0"><b>${E(x.texto)}</b><div class="s">${E(q)}</div><div class="s">${[x.fecha,x.lugar].filter(Boolean).map(E).join(' · ')}</div></div><div class="r adP${x.podio?' po':''}">${E(String(x.puesto).replace(/\s*selec\.?/,''))}</div></div>`;};
  let verF=12;const pintaF=()=>{$('adF').innerHTML=FR.length?FR.slice(0,verF).map(filaF).join('')+(FR.length>verF?`<div class="row" style="margin-top:6px"><button class="btn" id="adFm">Ver más resultados (${FR.length-verF}) ›</button></div>`:'')
      +(urlOk(F.fuente)?`<div class="note" style="margin-top:6px">${fuTxt('Registro «Mejores resultados» del Gobierno de Navarra y la Fundación Miguel Induráin')} <a href="#" data-u="${E(F.fuente)}">Ver todos ›</a></div>`:''):'<div class="note">Pronto.</div>';
    const b=$('adFm');if(b)b.onclick=()=>{verF+=20;pintaF();};
    $('adF').querySelectorAll('[data-u]').forEach(a=>a.onclick=e=>{e.preventDefault();abre(a.dataset.u);});};
  pintaF();
  const P=(G.partidos||[]).filter(x=>x.dep==='adaptado').map(x=>({t:[x.comp,[x.loc,x.vis].filter(Boolean).join(' – ')].filter(Boolean).join(': '),f:x.f,h:x.h,lugar:x.lugar,url:x.url,res:x.res}));
  const Ag=(A.eventos||[]).filter(e=>(e.ff||e.f)>=hoy&&AD_KW.test((e.t||'')+' '+(e.desc||''))).map(e=>({t:e.t,f:e.f<hoy?hoy:e.f,h:e.h,lugar:[e.lugar,e.pueblo].filter(Boolean).join(', '),url:e.url}));
  const asc=(a,b)=>(a.f+(a.h||'99')).localeCompare(b.f+(b.h||'99'));
  const prox=P.filter(x=>x.f>=hoy).concat(Ag).sort(asc),res=P.filter(x=>x.f<hoy&&x.res).sort((a,b)=>asc(b,a));
  $('adP').innerHTML=prox.length?prox.slice(0,30).map(fila).join(''):'<div class="note">Ahora mismo no hay citas confirmadas. En cuanto los clubes publiquen fechas, saldrán aquí.</div>'+(TECH?'<div class="note">👉 Apúntalas en Deporte navarro con el deporte «♿ Deporte adaptado».</div>':'');
  $('adR').innerHTML=res.length?res.slice(0,15).map(fila).join(''):'<div class="note">Aún no hay resultados.</div>';
  document.querySelectorAll('#t-adaptado [data-u]').forEach(a=>a.onclick=e=>{e.preventDefault();abre(a.dataset.u);});}

$('adDep').onclick=()=>{try{DPDEP='adaptado';DPCOMP='';}catch(e){}showTab('deporte');setTimeout(()=>{const b=document.querySelector('#dpDep button.on');if(b)b.scrollIntoView({inline:'center',block:'nearest'});},500);};
hook('adaptado',adRender);
try{(window.BNA_DATOS||{}).adaptado='citas: Deporte navarro (apuntadas por BasatiNA) y Agenda cultural';}catch(e){}
try{Object.assign(I18N.eu,{'Deporte adaptado':'Kirol egokitua','Deporte adaptado navarro':'Nafarroako kirol egokitua','Modalidades y clubes':'Modalitateak eta klubak','¿Quieres empezar?':'Hasi nahi duzu?','Ligas y competiciones':'Ligak eta lehiaketak','Logros navarros':'Nafarroako lorpenak','Resultados de navarros en campeonatos':'Nafarroarren emaitzak txapelketetan','Partidos':'Partidak','Pádel':'Padela'});
  Object.assign(I18N.en,{'Deporte adaptado':'Adapted sport','Deporte adaptado navarro':'Adapted sport in Navarre','Modalidades y clubes':'Sports and clubs','¿Quieres empezar?':'Want to start?','Ligas y competiciones':'Leagues and competitions','Logros navarros':'Navarre achievements','Resultados de navarros en campeonatos':'Navarre athletes in championships','Partidos':'Matches','Pádel':'Padel'});
  Object.assign(I18N.fr,{'Deporte adaptado':'Sport adapté','Deporte adaptado navarro':'Sport adapté en Navarre','Modalidades y clubes':'Disciplines et clubs','¿Quieres empezar?':'Envie de commencer ?','Ligas y competiciones':'Ligues et compétitions','Logros navarros':'Réussites navarraises','Resultados de navarros en campeonatos':'Navarrais en championnats','Partidos':'Matchs','Pádel':'Padel'});}catch(e){}
window.AD_M=AD_M;
})();
