/* =====================================================================
   ⛰️ MONTAÑA Y ESCALADA (20 dic. 2026, con permiso de la Federación Navarra de Deportes de Montaña y Escalada)
   Pantalla `montana`, en el grupo «Agenda deportiva» del menú (menu6.js).
   Los datos están en montana-datos.js (window.MONTANA): pruebas de 2027 pasadas de sus carteles y los clubes
   de su web. Para cambiar o añadir una prueba, se edita una línea allí.
   Cuatro partes, con botones arriba (en la misma fila, sin deslizar):
   - Calendario: todas las pruebas que quedan, con filtros (Carreras · Marchas · Escalada · Orientación ·
     Federadas · Escolares). Cada prueba se abre y enseña el sitio, «Cómo llegar» y lo que sepamos de ella.
   - Juegos escolares: el calendario solo con las de los Juegos Deportivos de Navarra.
   - Clubes: buscador y lista por pueblos. No se enseñan correos ni teléfonos (muchos son de personas):
     se manda a la web del club o a la de la federación.
   - Resultados: la federación los sube a su web después de cada campeonato.
   ===================================================================== */
(function(){
const $=id=>document.getElementById(id);
const E=s=>String(s==null?'':s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const abre=u=>{if(window.amAbre)amAbre(u);else window.open(u,'_blank');};
const D=window.MONTANA||{eventos:[],clubes:[]};
const FED='https://www.nafarmendi.org',FEDCLUB='https://www.nafarmendi.org/contenido/255/clubes-de-montana';
const MOD={carrera:['Carrera por montaña','#c2410c'],marcha:['Marcha','#2e7d32'],escalada:['Escalada','#6a4c93'],orientacion:['Orientación','#1f6fb2']};
const MESES=['enero','febrero','marzo','abril','mayo','junio','julio','agosto','septiembre','octubre','noviembre','diciembre'];
const hoy=()=>{try{return typeof hoyYmd==='function'?hoyYmd():new Date().toISOString().slice(0,10);}catch(e){return new Date().toISOString().slice(0,10);}};

const st=document.createElement('style');st.textContent=`
#t-montana .mnFed{display:flex;align-items:center;gap:12px;margin-top:10px}
#t-montana .mnFed img{width:56px;height:auto;flex:none;border-radius:8px;background:#fff}
#t-montana .mnFed small{font-size:12.5px;color:var(--mut);line-height:1.35}
#t-montana .mnF{display:flex;flex-wrap:wrap;gap:6px;margin:8px 0 2px}
#t-montana .mnF button{border:1.5px solid #d6e2d1;background:#fff;color:#2f4a2a;border-radius:10px;padding:8px 12px;font:inherit;font-size:14px;font-weight:700;cursor:pointer}
#t-montana .mnF button.on{background:#3d7031;border-color:#3d7031;color:#fff}
#t-montana .mnMes{font-size:13px;font-weight:900;letter-spacing:.08em;text-transform:uppercase;color:var(--mut);margin:14px 2px 6px}
#t-montana .mnE{border:1px solid var(--line,#e3e8e0);background:var(--card,#fff);border-radius:14px;padding:10px 12px;margin:0 0 8px}
#t-montana .mnH{display:block;width:100%;text-align:left;border:0;background:none;padding:0;font:inherit;color:inherit;cursor:pointer}
#t-montana .mnE .r{display:flex;gap:12px;align-items:center}
#t-montana .mnE .d{flex:none;width:44px;text-align:center;line-height:1.05}
#t-montana .mnE .d b{display:block;font-size:24px}#t-montana .mnE .d small{font-size:11px;text-transform:uppercase;color:var(--mut)}
#t-montana .mnE .t{font-weight:800;font-size:15.5px}
#t-montana .mnE .s{font-size:12.5px;color:var(--mut);margin-top:3px;display:flex;flex-wrap:wrap;gap:5px;align-items:center}
#t-montana .mnE .g{font-size:11px;font-weight:700;color:#fff;border-radius:9px;padding:2px 8px}
#t-montana .mnE .x{display:none;margin-top:10px;padding-top:10px;border-top:1px solid var(--line,#e3e8e0);font-size:14px;line-height:1.45}
#t-montana .mnE.abierto .x{display:block}
#t-montana .mnE .x .row{margin-top:8px;flex-wrap:wrap;gap:6px}
#t-montana .mnC{display:flex;align-items:center;gap:10px;padding:9px 2px;border-top:1px solid var(--line,#e3e8e0)}
#t-montana .mnC:first-of-type{border-top:0}
#t-montana .mnC b{display:block;font-size:14.5px}#t-montana .mnC small{color:var(--mut);font-size:12.5px}
#t-montana .mnQ{width:100%;box-sizing:border-box;border:1.5px solid #d6e2d1;border-radius:12px;padding:10px 12px;font:inherit;font-size:15px;margin:6px 0 4px}`;
document.head.appendChild(st);

(window.svSec?svSec:(id,h)=>{const s=document.createElement('section');s.id='t-'+id;s.innerHTML=h;(document.querySelector('.wrap')||document.body).appendChild(s);return s;})('montana',
`<div class="card"><b>Montaña y escalada</b><div class="note">Carreras por montaña, marchas, escalada y orientación en Navarra, los Juegos Deportivos escolares y los clubes de montaña.</div>
 <div class="mnFed"><img src="logo-fed-montana.webp" alt="Logo de la Federación Navarra de Deportes de Montaña y Escalada"><small>Con la colaboración de la Federación Navarra de Deportes de Montaña y Escalada · Mendi eta Eskalada Kirolen Nafar Federakundea</small></div></div>
<div class="mnF" id="mnV"><button data-v="cal" class="on">Calendario</button><button data-v="esc">Juegos escolares</button><button data-v="clu">Clubes</button><button data-v="res">Resultados</button></div>
<div id="mnBody"></div>`);
try{window.amNuevo('montana','Qué hacer','⛰️ Montaña y escalada','topo','i-hoja','g');}catch(e){}
try{TITLES.montana='⛰️ Montaña y escalada';}catch(e){}

let VISTA='cal',MOD_F='',CAT_F='',Q='';
function fila(e){const d=new Date(e.f+'T12:00'),m=MOD[e.m]||['',''];
  const tags=`<span class="g" style="background:${m[1]}">${E(m[0])}</span>${e.c==='esc'?'<span class="g" style="background:#44546a">Escolar</span>':''}${e.x?`<span>${E(e.x)}</span>`:''}`;
  const lugar=e.l?`<div><b>Dónde:</b> ${E(e.l)}</div>`:'<div>El sitio exacto lo publica el club organizador; si nos lo confirman, lo añadimos aquí.</div>';
  const ir=e.q?`<button class="btn pri" data-ir="${E(e.q)}">Cómo llegar</button>`:'';
  return `<div class="mnE"><button class="mnH" type="button" aria-expanded="false"><div class="r"><div class="d"><small>${d.toLocaleDateString('es-ES',{weekday:'short'}).replace('.','')}</small><b>${d.getDate()}</b></div>
    <div style="flex:1;min-width:0"><div class="t">${E(e.t)}</div><div class="s">${tags}</div></div></div></button>
    <div class="x">${lugar}${e.i?`<div style="margin-top:6px">${E(e.i)}</div>`:''}${e.c==='esc'?'<div style="margin-top:6px">Juegos Deportivos de Navarra: las fechas pueden cambiar.</div>':''}
    <div class="row">${ir}<button class="btn" data-u="${FED}">Web de la federación</button></div></div></div>`;}
function calendario(soloEsc){const h=hoy();
  let L=(D.eventos||[]).filter(e=>e.f>=h);
  if(soloEsc)L=L.filter(e=>e.c==='esc');else{if(CAT_F)L=L.filter(e=>e.c===CAT_F);}
  if(MOD_F)L=L.filter(e=>e.m===MOD_F);
  const fm=soloEsc?'':`<div class="mnF" id="mnC"><button data-c="" class="${!CAT_F?'on':''}">Todas</button><button data-c="fed" class="${CAT_F==='fed'?'on':''}">Federadas</button><button data-c="esc" class="${CAT_F==='esc'?'on':''}">Escolares</button></div>`;
  const ff=`<div class="mnF" id="mnM"><button data-m="" class="${!MOD_F?'on':''}">Todo</button>${Object.entries(MOD).map(([k,[n]])=>`<button data-m="${k}" class="${MOD_F===k?'on':''}">${n.replace(' por montaña','s').replace(/^Marcha$/,'Marchas')}</button>`).join('')}</div>`;
  let out='',mes='';
  L.forEach(e=>{const k=e.f.slice(0,7);if(k!==mes){mes=k;const[y,mm]=k.split('-');out+=`<div class="mnMes">${MESES[+mm-1]} ${y}</div>`;}out+=fila(e);});
  return ff+fm+(soloEsc?'<div class="note" style="margin:6px 2px">Carreras por montaña, escalada y orientación de los Juegos Deportivos de Navarra. Las fechas pueden cambiar.</div>':'')+
    (out||'<div class="card"><div class="note">No hay pruebas con este filtro.</div></div>')+
    '<div class="note" style="margin:10px 2px">Las copas y los campeonatos también puntúan para el ranking. Calendario de la Federación Navarra de Deportes de Montaña y Escalada.</div>';}
function clubes(){const n=s=>String(s||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase();
  const C=(D.clubes||[]).filter(c=>!Q||n(c[0]+' '+c[1]).includes(n(Q)));
  const G={};C.forEach(c=>{const k=c[1]||'Sin pueblo en la lista';(G[k]=G[k]||[]).push(c);});
  const ks=Object.keys(G).sort((a,b)=>a==='Sin pueblo en la lista'?1:b==='Sin pueblo en la lista'?-1:a.localeCompare(b,'es'));
  return `<input class="mnQ" id="mnQ" type="search" placeholder="Busca un club o un pueblo" value="${E(Q)}" aria-label="Buscar club o pueblo">
   <div class="note" style="margin:2px 2px 8px">${C.length} clubes. Para contactar con un club, entra en su web o en la de la federación.</div>`+
   ks.map(k=>`<div class="mnMes">${E(k)}</div><div class="card" style="padding:4px 12px">${G[k].map(c=>`<div class="mnC"><div style="flex:1;min-width:0"><b>${E(c[0])}</b></div>${c[2]?`<button class="btn" data-u="${E(c[2])}">Web</button>`:''}</div>`).join('')}</div>`).join('')+
   `<div class="row" style="margin:10px 0"><button class="btn" data-u="${FEDCLUB}">Contactos en la web de la federación</button></div>`;}
function resultados(){return `<div class="card"><b>Resultados y clasificaciones</b><div class="note" style="line-height:1.5">La federación sube los resultados y las clasificaciones a su web después de cada campeonato, y los logros destacados en sus noticias.</div>
  <div class="row" style="margin-top:8px"><button class="btn pri" data-u="${FED}">Ver en la web de la federación</button></div></div>`;}
function pinta(){const b=$('mnBody');if(!b)return;
  document.querySelectorAll('#mnV [data-v]').forEach(x=>x.classList.toggle('on',x.dataset.v===VISTA));
  b.innerHTML=VISTA==='cal'?calendario(false):VISTA==='esc'?calendario(true):VISTA==='clu'?clubes():resultados();
  b.querySelectorAll('#mnM [data-m]').forEach(x=>x.onclick=()=>{MOD_F=x.dataset.m;pinta();});
  b.querySelectorAll('#mnC [data-c]').forEach(x=>x.onclick=()=>{CAT_F=x.dataset.c;pinta();});
  b.querySelectorAll('.mnE>.mnH').forEach(x=>x.onclick=()=>{const o=x.parentElement.classList.toggle('abierto');x.setAttribute('aria-expanded',o);});
  b.querySelectorAll('[data-u]').forEach(x=>x.onclick=ev=>{ev.stopPropagation();abre(x.dataset.u);});
  b.querySelectorAll('[data-ir]').forEach(x=>x.onclick=ev=>{ev.stopPropagation();abre('https://www.google.com/maps/search/?api=1&query='+encodeURIComponent(x.dataset.ir+', Navarra'));});
  const q=$('mnQ');if(q)q.oninput=()=>{Q=q.value;const p=q.selectionStart;pinta();const q2=$('mnQ');if(q2){q2.focus();try{q2.setSelectionRange(p,p);}catch(e){}}};}
document.querySelectorAll('#mnV [data-v]').forEach(x=>x.onclick=()=>{VISTA=x.dataset.v;pinta();});
if(window.svHook)svHook('montana',pinta);else pinta();
pinta();
try{Object.assign(I18N.eu,{'Montaña y escalada':'Mendia eta eskalada','Juegos escolares':'Eskola jokoak','Clubes':'Klubak','Resultados':'Emaitzak','Calendario':'Egutegia'});
  Object.assign(I18N.en,{'Montaña y escalada':'Mountain and climbing','Juegos escolares':'School games','Clubes':'Clubs','Resultados':'Results','Calendario':'Calendar'});
  Object.assign(I18N.fr,{'Montaña y escalada':'Montagne et escalade','Juegos escolares':'Jeux scolaires','Clubes':'Clubs','Resultados':'Résultats','Calendario':'Calendrier'});}catch(e){}
})();
