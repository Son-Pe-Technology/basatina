/* =====================================================================
   🎙️ HISTORIA DE NUESTROS MAYORES (antes «Voces de Navarra»; 6 dic. 2026, lo pidieron Pedro y Sonia)
   Historias contadas por nuestros mayores, grabadas por Pedro y Sonia siguiendo la «Guía de la entrevista».
   · Pantalla «voces», pestaña de la carpeta «Historia» del menú (junto a Historia de un Reyno): lista de historias con
     filtro por tema y buscador (título, pueblo, quién la cuenta), y al tocar una, su reproductor, resumen y
     palabras del pueblo. Funciona también en el modo Aitona eta Amonak (letra grande).
   · Subir una historia (solo administradores, con la llave de GitHub): en esta misma pantalla, tarjeta
     «Subir una historia», y un acceso desde el ⭐ Panel de administración. El audio va a docs/voces/<id>.<ext>
     (se sirve en https://basatina.es/voces/) y la ficha a docs/voces/voces.json:
     {h:[{id,t,quien,nac,pueblo,epoca,tema,idioma,res,pal,fecha,a:'<archivo>',seg,pub:true|false,alta}]}
   · Ocultar / publicar y borrar cada historia desde la misma lista (administradores).
   8 dic. 2026 (Pedro): pasa a llamarse «HISTORIA DE NUESTRA GENTE», con dos pestañas: «Sabios» (nuestros mayores) y
   «Aprendices» (voces a pie de calle: entrevistas a quien no es abuelo). Cada ficha lleva grupo:'sabios'|'aprendices'
   (las que no lo llevan son de «Sabios»). Al subir una historia se elige a cuál va.
   OJO: el trozo del consentimiento grabado NO se sube: se guarda aparte (lo explica la guía).
   ===================================================================== */
(function(){
if(typeof svSec!=='function'||typeof jsLoad!=='function')return;
const $=id=>document.getElementById(id);
const X=s=>String(s==null?'':s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const IDX='docs/voces/voces.json',DEF={h:[]};
const AUD='https://basatina.es/voces/',RAW=(typeof GH_RAW!=='undefined'?GH_RAW:'https://raw.githubusercontent.com/Son-Pe-Technology/basatina/main/')+'docs/voces/';
const TEMAS=['Infancia y escuela','Trabajo y oficios','Campo, monte y animales','Fiestas, costumbres y creencias','Cocina y casa','El pueblo y los cambios','Las palabras','Otras'];
const socio=()=>{try{return !!(window.CU&&CU.ok())||adm();}catch(e){return false;}};   // 6 dic. 2026: socios = cuenta con el correo confirmado
const MUESTRA=60;   // segundos que se oyen sin ser socio
const adm=()=>{try{return typeof TECH!=='undefined'&&TECH&&typeof ghTok==='function'&&!!ghTok();}catch(e){return false;}};
const fecha=d=>{try{return new Date(d+'T12:00').toLocaleDateString('es-ES',{day:'numeric',month:'long',year:'numeric'});}catch(e){return d||'';}};
const mmss=s=>{s=Math.round(s||0);return Math.floor(s/60)+':'+String(s%60).padStart(2,'0');};
let D=null,TEMA='',Q='',ABIERTA=null,GRUPO='sabios';
const grupoDe=h=>h.grupo==='aprendices'?'aprendices':'sabios';
const GRUPOS=[['sabios','Sabios','Las historias de nuestros mayores'],['aprendices','Aprendices','Voces a pie de calle']];

const sec=svSec('voces',`<div class="card vcCab"><b style="font-size:18px">🎙️ Historia de nuestra gente</b>
  <div class="note" style="margin-top:4px;line-height:1.5">Historias contadas por la gente de Navarra: cómo eran la escuela, el trabajo, las fiestas y la vida en los pueblos. <b>Sabios</b>: nuestros mayores. <b>Aprendices</b>: voces a pie de calle. Grabadas por BasatiNA con su permiso.</div></div>
  <div class="seg vcGr" id="vcGr"></div>
  <div id="vcAdm"></div>
  <div class="seg vcTemas" id="vcTemas"></div>
  <input class="town" id="vcQ" type="search" placeholder="🔎 Buscar por título, pueblo o persona" style="width:100%;box-sizing:border-box;margin:6px 0 8px">
  <div id="vcL"><div class="card"><div class="note">Cargando…</div></div></div>`);
try{Object.assign(TITLES,{voces:'Historia de nuestra gente'});}catch(e){}
const st=document.createElement('style');st.textContent=`
#t-voces .vcTemas{display:flex;flex-wrap:nowrap;gap:6px;overflow-x:auto;padding:4px 2px 6px;scrollbar-width:none}#t-voces .vcTemas::-webkit-scrollbar{display:none}
#t-voces .vcTemas .btn{flex:none;white-space:nowrap;border-radius:99px}#t-voces .vcTemas .btn.on{background:#3d7031;color:#fff;border-color:#3d7031}
#t-voces .vcH{cursor:pointer}#t-voces .vcH .vcT{font-family:Georgia,serif;font-size:18px;font-weight:700;line-height:1.25}
#t-voces .vcH .vcK{display:inline-block;font-size:11.5px;font-weight:700;padding:2px 8px;border-radius:99px;background:rgba(61,112,49,.12);color:#3d7031;margin-right:6px}
#t-voces .vcH audio{width:100%;margin-top:10px}#t-voces .vcH .vcRes{margin-top:8px;line-height:1.5}
#t-voces .vcOcu{opacity:.55}#t-voces .vcF label{display:block;font-size:13px;font-weight:700;margin:8px 0 3px}
#t-voces .vcF input,#t-voces .vcF select,#t-voces .vcF textarea{width:100%;box-sizing:border-box}
body.aitona #t-voces .vcH .vcT{font-size:22px}
#t-voces .vcGr{display:flex;gap:8px;margin:2px 0 8px}#t-voces .vcGr .btn{flex:1;border-radius:14px;padding:9px 6px;line-height:1.2}
#t-voces .vcGr .btn{flex-direction:column!important}
#t-voces .vcGr .btn small{display:block;font-size:11.5px;font-weight:500;opacity:.8;margin-top:2px}
#t-voces .vcGr .btn.on{background:#3d7031;color:#fff;border-color:#3d7031}`;
document.head.appendChild(st);

/* ---------- datos ---------- */
async function carga(fresco){try{D=await jsLoad(IDX,DEF,fresco);}catch(e){D={h:[]};}if(!Array.isArray(D.h))D.h=[];return D;}
const visibles=()=>(D&&D.h||[]).filter(h=>(h.pub!==false||adm())&&grupoDe(h)===GRUPO).sort((a,b)=>String(b.alta||'').localeCompare(String(a.alta||'')));
const norm=s=>String(s||'').normalize('NFD').replace(/[̀-ͯ]/g,'').toLowerCase();

/* ---------- lista ---------- */
function temas(){const usados=new Set(visibles().map(h=>h.tema));const L=['',...TEMAS.filter(t=>usados.has(t))];
  $('vcTemas').style.display=L.length>2?'flex':'none';
  $('vcTemas').innerHTML=L.map(t=>`<button class="btn${t===TEMA?' on':''}" data-t="${X(t)}">${t?X(t):'Todas'}</button>`).join('');
  $('vcTemas').querySelectorAll('button').forEach(b=>b.onclick=()=>{TEMA=b.dataset.t;pinta();});}
function grupos(){const g=$('vcGr');if(!g)return;
  g.innerHTML=GRUPOS.map(([k,t,s])=>`<button class="btn${k===GRUPO?' on':''}" data-g="${k}"><b>${t}</b><small>${s}</small></button>`).join('');
  g.querySelectorAll('button').forEach(b=>b.onclick=()=>{GRUPO=b.dataset.g;TEMA='';ABIERTA=null;pinta();});}
function pinta(){if(!D)return;grupos();temas();const el=$('vcL'),q=norm(Q);
  const L=visibles().filter(h=>(!TEMA||h.tema===TEMA)&&(!q||norm([h.t,h.pueblo,h.quien,h.res].join(' ')).includes(q)));
  if(!visibles().length){el.innerHTML=`<div class="card"><div class="note" style="line-height:1.5">${GRUPO==='aprendices'?'Muy pronto, las primeras entrevistas. Estamos saliendo a la calle a hablar con la gente de Navarra.':'Muy pronto, las primeras historias. Estamos grabando con mayores de varios pueblos de Navarra.'}</div></div>`;return;}
  if(!L.length){el.innerHTML='<div class="card"><div class="note">No hay ninguna historia con ese filtro.</div></div>';return;}
  el.innerHTML=L.map(h=>{const ab=ABIERTA===h.id;
    return `<div class="card vcH${h.pub===false?' vcOcu':''}" data-id="${X(h.id)}">
      <div><span class="vcK">${X(h.tema||'Historia')}</span>${h.seg?`<span class="note">${mmss(h.seg)}</span>`:''}${!socio()&&h.seg>MUESTRA?' <span class="note">· ⭐ entera para socios</span>':''}${h.pub===false?' <span class="note">· oculta</span>':''}</div>
      <div class="vcT" style="margin-top:4px">${X(h.t)}</div>
      <div class="note" style="margin-top:2px">${X(h.quien||'')}${h.nac?` (${X(h.nac)})`:''}${h.pueblo?`, ${X(h.pueblo)}`:''}${h.epoca?` · ${X(h.epoca)}`:''}</div>
      ${ab?`<audio controls preload="metadata" src="${AUD+encodeURIComponent(h.a)}" data-raw="${RAW+encodeURIComponent(h.a)}"></audio>
        ${h.res?`<div class="vcRes">${X(h.res)}</div>`:''}
        ${h.pal?`<div class="note" style="margin-top:6px">🗣️ Palabras del pueblo: ${X(h.pal)}</div>`:''}
        <div class="note" style="margin-top:6px">${h.idioma?X(h.idioma)+' · ':''}Grabada el ${X(fecha(h.fecha))}</div>
        ${adm()?`<div class="row" style="margin-top:8px;gap:6px"><button class="btn" data-ocu="${X(h.id)}">${h.pub===false?'👁️ Publicar':'🙈 Ocultar'}</button><button class="btn" data-del="${X(h.id)}">🗑️ Borrar</button></div><div class="note" data-am="${X(h.id)}"></div>`:''}`:''}</div>`;}).join('');
  el.querySelectorAll('.vcH').forEach(c=>c.onclick=e=>{if(e.target.closest('audio,button'))return;const id=c.dataset.id;
    el.querySelectorAll('audio').forEach(a=>a.pause());ABIERTA=ABIERTA===id?null:id;pinta();
    const a=el.querySelector(`.vcH[data-id="${CSS.escape(id)}"] audio`);
    // si la web aún no tiene el audio (se publica en 1-2 min), se pide directo al repositorio
    if(a)a.onerror=()=>{if(!a.dataset.r){a.dataset.r=1;a.src=a.dataset.raw;}};
    // sin cuenta de socio: el primer minuto, y una invitación
    if(a&&!socio()){a.ontimeupdate=()=>{if(a.currentTime>=MUESTRA){a.pause();a.currentTime=MUESTRA;const c=a.closest('.vcH');
        if(c&&!c.querySelector('.vcSoc')){a.insertAdjacentHTML('afterend','<div class="card vcSoc" style="margin:10px 0 0;border:2px solid #b8860b"><b>⭐ Sigue escuchando como socio de la Cuadrilla</b><div class="note" style="margin-top:4px">Sin cuenta se oye el primer minuto. Hazte socio gratis con tu correo y escucha todas las historias enteras.</div><div class="row"><button class="btn pri" data-soc="1">Hazme socio</button></div></div>');
          c.querySelector('[data-soc]').onclick=e=>{e.stopPropagation();try{CU.ir('alta');}catch(x){}};}}};}});
  el.querySelectorAll('[data-ocu]').forEach(b=>b.onclick=async e=>{e.stopPropagation();const id=b.dataset.ocu,m=el.querySelector(`[data-am="${CSS.escape(id)}"]`);
    b.disabled=true;m.textContent='Guardando…';try{await jsEdit(IDX,DEF,G=>{const h=(G.h||[]).find(x=>x.id===id);if(h)h.pub=h.pub===false;},'Voces: publicar/ocultar');await carga(true);pinta();}catch(x){b.disabled=false;m.textContent='❌ '+x.message;}});
  el.querySelectorAll('[data-del]').forEach(b=>b.onclick=async e=>{e.stopPropagation();const id=b.dataset.del,m=el.querySelector(`[data-am="${CSS.escape(id)}"]`),h=D.h.find(x=>x.id===id);
    if(!h||!confirmar(b))return;b.disabled=true;m.textContent='Borrando…';
    try{await jsEdit(IDX,DEF,G=>{G.h=(G.h||[]).filter(x=>x.id!==id);},'Voces: borrar '+h.t);await borraArchivo('docs/voces/'+h.a);ABIERTA=null;await carga(true);pinta();}
    catch(x){b.disabled=false;m.textContent='❌ '+x.message;}});}
// sin ventanas del navegador (en la app bloquean): el primer toque pide confirmación, el segundo borra
function confirmar(b){if(b.dataset.ok)return true;b.dataset.ok=1;b.textContent='⚠️ Toca otra vez para borrar';setTimeout(()=>{delete b.dataset.ok;b.textContent='🗑️ Borrar';},4000);return false;}
async function borraArchivo(path){try{const h={Authorization:'Bearer '+ghTok(),Accept:'application/vnd.github+json'};
  const r=await fetch(GH_API+path+'?ref=main',{headers:h});if(!r.ok)return;const j=await r.json();
  await fetch(GH_API+path,{method:'DELETE',headers:Object.assign({'Content-Type':'application/json'},h),body:JSON.stringify({message:'Voces: borrar audio',sha:j.sha,branch:'main'})});}catch(e){}}

/* ---------- subir una historia (administradores) ---------- */
function formAdm(){const el=$('vcAdm');if(!el)return;if(!adm()){el.innerHTML='';return;}if(el.dataset.ok)return;el.dataset.ok=1;
  const pueblos=(()=>{try{return (window.PUEBLOS&&PUEBLOS.pueblos||[]).map(p=>p.n);}catch(e){return [];}})();
  el.innerHTML=`<div class="card vcF" id="vcForm"><b>🎙️ Subir una historia</b> <span class="note">(solo administradores)</span>
   <div class="note" style="margin-top:4px">Sube solo el trozo montado de la historia, sin la parte del consentimiento. Mejor en M4A o MP3 (un WAV pesa diez veces más). Máximo 40 MB.</div>
   <label>Audio</label><input type="file" id="vcA" accept="audio/*,.m4a,.mp3,.wav,.ogg,.aac"><div class="note" id="vcAI"></div>
   <label>¿Dónde va?</label><select class="town" id="vcG"><option value="sabios">Sabios (nuestros mayores)</option><option value="aprendices">Aprendices (voces a pie de calle)</option></select>
   <label>Título</label><input class="town" id="vcT" placeholder="La nevada del 56" maxlength="90">
   <label>Quién la cuenta (como quiera aparecer)</label><input class="town" id="vcQn" placeholder="María" maxlength="60">
   <div class="row" style="gap:8px"><div style="flex:1"><label>Pueblo</label><input class="town" id="vcP" list="vcPL" placeholder="Zubiri"><datalist id="vcPL">${pueblos.map(p=>`<option value="${X(p)}">`).join('')}</datalist></div>
     <div style="width:110px"><label>Año de nacimiento</label><input class="town" id="vcN" inputmode="numeric" placeholder="1938" maxlength="4"></div></div>
   <div class="row" style="gap:8px"><div style="flex:1"><label>Tema</label><select class="town" id="vcTe">${TEMAS.map(t=>`<option>${X(t)}</option>`).join('')}</select></div>
     <div style="width:130px"><label>Idioma</label><select class="town" id="vcI"><option>Castellano</option><option>Euskera</option><option>Castellano y euskera</option></select></div></div>
   <div class="row" style="gap:8px"><div style="flex:1"><label>Época de la que habla</label><input class="town" id="vcE" placeholder="Años 50" maxlength="40"></div>
     <div style="width:150px"><label>Fecha de la entrevista</label><input class="town" type="date" id="vcFe"></div></div>
   <label>Resumen (dos líneas)</label><textarea class="town" id="vcR" rows="3" maxlength="400" placeholder="Cómo se quedaron tres semanas incomunicados y bajaban el pan en trineo"></textarea>
   <label>Palabras del pueblo que salen (opcional)</label><input class="town" id="vcPa" placeholder="borda, sarobe" maxlength="200">
   <label style="font-weight:400;display:flex;gap:8px;align-items:flex-start;margin-top:12px"><input type="checkbox" id="vcOk" style="width:auto;margin-top:3px">
     <span>Tengo el consentimiento grabado y la hoja firmada, y he quitado lo que la guía dice que no se publica.</span></label>
   <label style="font-weight:400;display:flex;gap:8px;align-items:center"><input type="checkbox" id="vcPub" checked style="width:auto"><span>Publicarla ya (si no, queda oculta hasta que la publiques)</span></label>
   <div class="row" style="margin-top:10px"><button class="btn pri" id="vcGo">⬆️ Subir la historia</button></div><div class="note" id="vcM"></div></div>`;
  $('vcFe').value=typeof hoyYmd==='function'?hoyYmd():new Date().toISOString().slice(0,10);
  let SEG=0;
  $('vcA').onchange=()=>{const f=$('vcA').files[0];SEG=0;if(!f){$('vcAI').textContent='';return;}
    const mb=f.size/1048576;$('vcAI').textContent=`${f.name} · ${mb.toFixed(1)} MB${mb>40?' · ❌ demasiado grande':''}`;
    const u=URL.createObjectURL(f),a=new Audio();a.preload='metadata';a.onloadedmetadata=()=>{SEG=isFinite(a.duration)?a.duration:0;if(SEG)$('vcAI').textContent+=` · ${mmss(SEG)}`;URL.revokeObjectURL(u);};a.src=u;};
  $('vcGo').onclick=async()=>{const m=$('vcM'),f=$('vcA').files[0],v=id=>$(id).value.trim();
    if(!f)return m.textContent='Elige el archivo de audio.';if(f.size>40*1048576)return m.textContent='El audio pasa de 40 MB: expórtalo en M4A o MP3.';
    if(!v('vcT'))return m.textContent='Ponle un título.';if(!v('vcQn'))return m.textContent='Pon quién la cuenta.';if(!v('vcP'))return m.textContent='Pon el pueblo.';
    if(!$('vcOk').checked)return m.textContent='Marca la casilla del consentimiento: sin él no se puede publicar.';
    const ext=((f.name.match(/\.([a-z0-9]{2,4})$/i)||[])[1]||'m4a').toLowerCase();
    const base=norm(v('vcP')+'-'+v('vcT')).replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'').slice(0,50)||'historia';
    const id=base+'-'+Date.now().toString(36),archivo=id+'.'+ext;
    $('vcGo').disabled=true;
    try{m.textContent='Preparando el audio…';const b64=await new Promise((ok,ko)=>{const r=new FileReader();r.onload=()=>ok(String(r.result).split(',')[1]);r.onerror=()=>ko(new Error('no se pudo leer el archivo'));r.readAsDataURL(f);});
      m.textContent=`Subiendo el audio (${(f.size/1048576).toFixed(1)} MB)… no cierres la app.`;
      await ghPut('docs/voces/'+archivo,b64,'Voces de Navarra: audio «'+v('vcT')+'»');
      m.textContent='Guardando la ficha…';
      const ficha={id,t:v('vcT'),quien:v('vcQn'),nac:v('vcN'),pueblo:v('vcP'),epoca:v('vcE'),tema:$('vcTe').value,idioma:$('vcI').value,res:v('vcR'),pal:v('vcPa'),
        fecha:v('vcFe'),a:archivo,seg:Math.round(SEG),pub:$('vcPub').checked,alta:new Date().toISOString(),grupo:$('vcG').value};
      await jsEdit(IDX,DEF,G=>{if(!Array.isArray(G.h))G.h=[];G.h.push(ficha);},'Voces de Navarra: «'+ficha.t+'»');
      m.textContent=`✅ Subida${ficha.pub?'. En 1-2 minutos se escucha en todos los móviles.':' (oculta). Publícala desde la lista cuando quieras.'}`;
      ['vcA','vcT','vcQn','vcN','vcE','vcR','vcPa'].forEach(i=>$(i).value='');$('vcOk').checked=false;$('vcAI').textContent='';
      GRUPO=ficha.grupo;await carga(true);ABIERTA=id;pinta();}
    catch(x){m.textContent='❌ No se pudo subir: '+x.message;}
    $('vcGo').disabled=false;};}

/* ---------- montaje ---------- */
$('vcQ').oninput=()=>{Q=$('vcQ').value;pinta();};
svHook('voces',async()=>{formAdm();await carga(adm());pinta();});
// al salir de la pantalla, que se calle
const _st=showTab;showTab=function(t){if(t!=='voces')sec.querySelectorAll('audio').forEach(a=>a.pause());return _st.apply(this,arguments);};

// 5 dic. 2026 (Pedro): en el menú, «Historia» se despliega con «Historia de un Reyno» (reyno) e «Historia de nuestros mayores» (esta),
// grupo normal de menu6.js; además, dentro de cada pantalla, dos pestañas arriba para pasar de una a otra.
const stH=document.createElement('style');stH.textContent=`.hsTabs{display:flex;gap:6px;margin:2px 0 10px}.hsTabs .btn{flex:1;border-radius:99px;font-size:13.5px;padding:8px 6px}.hsTabs .btn.on{background:#5a3a1a;color:#fff;border-color:#5a3a1a}`;
document.head.appendChild(stH);
function pestanas(id){const s=$('t-'+id);if(!s||s.querySelector(':scope>.hsTabs'))return;const d=document.createElement('div');d.className='seg hsTabs';
  d.innerHTML=[['reyno','📜 Historia de un Reyno'],['voces','🎙️ Historia de nuestros mayores']].map(([k,t])=>`<button class="btn${k===id?' on':''}" data-h="${k}">${t}</button>`).join('');
  d.querySelectorAll('button').forEach(b=>b.onclick=()=>{if(b.dataset.h!==id)showTab(b.dataset.h);});s.prepend(d);}
// 8 dic. 2026 (Pedro): fuera la fila de pestañas: a cada una se llega desde la carpeta «Historia» del menú
// pestanas('voces');pestanas('reyno');setTimeout(()=>pestanas('reyno'),1500);

// ⭐ Panel de administración: acceso directo a subir una historia
function enPanel(){const b=$('sadBody');if(!b||!adm()||$('vcPanel')||!b.children.length)return;
  const c=document.createElement('div');c.className='card';c.id='vcPanel';
  c.innerHTML='<b>🎙️ Historia de nuestra gente</b><div class="note" style="margin-top:4px">Sube las historias grabadas (Sabios o Aprendices), ocúltalas o bórralas.</div><div class="row"><button class="btn pri">Subir o gestionar historias</button></div>';
  c.querySelector('button').onclick=()=>{showTab('voces');setTimeout(()=>{const f=$('vcForm');if(f)f.scrollIntoView({behavior:'smooth'});},400);};
  const k=$('sadKeys');if(k)k.before(c);else b.appendChild(c);}
const sb=$('sadBody');if(sb)new MutationObserver(enPanel).observe(sb,{childList:true});
})();
