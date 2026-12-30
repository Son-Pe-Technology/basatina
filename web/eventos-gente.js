/* =====================================================================
   🎭 EVENTOS QUE MANDA LA GENTE (23 dic. 2026, lo pidió Pedro)
   - En el Buzón, al elegir «🎭 Evento» (o desde la Agenda, «📨 Avisar de un evento») sale un formulario con sus casillas:
     qué es, pueblo, lugar, día, hora, enlace y detalles. Sin lo obligatorio no se envía.
   - Se guarda en Firestore «eventos_gente» con estado «pendiente» y además llega el correo de siempre a participa@.
     Si una de las dos cosas falla, vale con la otra. No se guarda quién lo mandó.
   - Pedro y Sonia lo ven en el ⭐ Panel de administración (superadmin.js llama a EVG.pinta): lo corrigen y pulsan
     «Publicar en la Agenda» (va a agenda/cultura.json, hace falta la llave de GitHub) o «Eliminar».
     Al publicar o eliminar se borra de Firestore.
   - El aviso al móvil lo manda tools/admin_pendientes.py. Reglas: bloque «eventos_gente» de firestore.rules.
   ===================================================================== */
(function(){
const $=id=>document.getElementById(id);
const TIPO='Evento cultural',COL='eventos_gente';
const S='width:100%;box-sizing:border-box;margin-top:4px;font:inherit',L='class="note" style="display:block;margin-top:10px"',R='<b style="color:var(--bad)">*</b>';
const C=()=>{if(!window.CMX)throw new Error('Sin conexión con la base de datos');return window.CMX;};
const v=id=>($(id)?$(id).value:'').trim();
const enlace=u=>!u?'':/^https?:\/\//i.test(u)?u:'https://'+u;
const enlaceOk=u=>!u||/^https?:\/\/[^\s"'<>]+\.[^\s"'<>]+$/i.test(u);

/* ---------- formulario de la gente ---------- */
const lab=$('bzM')&&$('bzM').closest('label');
if(lab){lab.insertAdjacentHTML('afterend',`<div id="bzEv" style="display:none">
 <label ${L}>¿Qué es? ${R}<input id="beT" type="text" class="town" maxlength="120" placeholder="p. ej. Gigantes txikis" style="${S}"></label>
 <label ${L}>Pueblo ${R}<input id="beP" type="text" class="town" maxlength="60" placeholder="p. ej. Ansoáin" style="${S}"></label>
 <label ${L}>Lugar ${R}<input id="beL" type="text" class="town" maxlength="100" placeholder="p. ej. Plaza Consistorial" style="${S}"></label>
 <div style="display:flex;gap:8px"><label class="note" style="flex:1;min-width:0;margin-top:10px">Día ${R}<input id="beF" type="date" class="town" style="${S}"></label>
 <label class="note" style="flex:1;min-width:0;margin-top:10px">Hora<input id="beH" type="time" class="town" style="${S}"></label></div>
 <label ${L}>Enlace o cartel (si lo hay)<input id="beU" type="text" inputmode="url" class="town" maxlength="300" placeholder="https://…" style="${S}"></label>
 <label ${L}>Algo más que haya que saber<textarea id="beD" class="town" rows="3" maxlength="400" placeholder="p. ej. Es gratis. Si llueve, en el frontón." style="${S}"></textarea></label>
 <div class="note" style="margin-top:8px">Lo revisamos y, si encaja, lo publicamos en la Agenda.</div></div>`);
 const ver=()=>{const on=BZT===TIPO;$('bzEv').style.display=on?'':'none';lab.style.display=on?'none':'block';if(on)$('beF').min=hoyYmd();};
 document.querySelectorAll('#bzT button').forEach(b=>b.addEventListener('click',()=>{ver();$('bzMsg').textContent='';}));ver();
 const antes=$('bzS').onclick;
 $('bzS').onclick=async function(){if(BZT!==TIPO)return antes.apply(this,arguments);
  const m=$('bzMsg'),e={t:v('beT'),p:v('beP'),l:v('beL'),f:v('beF'),h:v('beH'),u:enlace(v('beU')).slice(0,300),d:v('beD')};
  if($('bzH').checked)return;
  const falta=e.t.length<3?['beT','qué es']:e.p.length<2?['beP','el pueblo']:e.l.length<2?['beL','el lugar']:!e.f?['beF','el día']:null;
  if(falta){m.textContent=`❌ Falta ${falta[1]}.`;$(falta[0]).focus();return;}
  if(e.f<hoyYmd()){m.textContent='❌ Ese día ya ha pasado.';return;}
  if(!enlaceOk(e.u)){m.textContent='❌ El enlace no parece correcto. Revísalo o déjalo vacío.';return;}
  if(![...document.querySelectorAll('.bzOk')].every(c=>c.checked)){m.textContent='❌ Marca las dos casillas para poder enviarlo.';return;}
  if(Date.now()-(+(lsGet('bzUlt',0)||0))<60000){m.textContent='⏳ Espera un minuto antes de mandar otro.';return;}
  const b=$('bzS');b.disabled=true;m.textContent='Enviando…';
  const [a,c]=await Promise.allSettled([enviar(e),correo(e)]);
  if(a.status==='rejected')console.log('eventos_gente',a.reason);
  if(a.status==='fulfilled'||(c.status==='fulfilled'&&c.value)){m.textContent='✅ ¡Gracias! Hemos recibido el evento.';lsSet('bzUlt',Date.now());
   ['beT','beP','beL','beF','beH','beU','beD'].forEach(i=>$(i).value='');document.querySelectorAll('.bzOk').forEach(x=>x.checked=false);}
  else m.textContent='❌ No se pudo enviar. Revisa la conexión e inténtalo de nuevo.';
  b.disabled=false;};}
async function correo(e){const k=await keyGet('web3forms');if(!k)return false;
 return w3Send(k,{subject:'BasatiNA · '+TIPO+' (anónimo)',tipo:TIPO,evento:e.t,pueblo:e.p,lugar:e.l,cuando:e.f+(e.h?' a las '+e.h:''),enlace:e.u||'—',detalles:e.d||'—',casillas:'14 años o más · sin datos personales',app:APP?'Android':'Web',botcheck:false});}
async function enviar(e){const u=await C().cmTok(),hora={fieldPath:'creado',setToServerValue:'REQUEST_TIME'};
 await C().fsCommit([{update:{name:C().nom(COL,C().rnd(20)),fields:C().encF(Object.assign({estado:'pendiente'},e))},currentDocument:{exists:false},updateTransforms:[hora]},
  {update:{name:C().nom('limites_ev',u.uid),fields:{}},updateTransforms:[{fieldPath:'ultimo',setToServerValue:'REQUEST_TIME'}]}],u.it);}

/* ---------- administradores ---------- */
async function tokAdm(){if(!(window.bnSuper&&bnSuper()))throw new Error('Entra en «Mi cuenta» con vuestra cuenta de administrador');return (await C().cmTok()).it;}
async function pendientes(){return (await C().fsQuery(COL,'estado','pendiente',await tokAdm())).sort((a,b)=>(a.f||'').localeCompare(b.f||''));}
async function quitar(id){await C().fsDel(COL,id,await tokAdm());}
// primero a la Agenda y después se borra de lo pendiente. El id sale del suyo: si se repite, no se duplica.
async function publicar(id,o){await jsEdit(AG_PATH,AG_DEF,G=>{G.eventos=(G.eventos||[]).filter(x=>x.id!==o.id);G.eventos.push(o);},'Agenda: '+o.t);await quitar(id);}
const deGrupo=t=>/concierto|m[uú]sica|orquesta|banda|jota/i.test(t)?'concierto':/teatro|mon[oó]logo|circo|magia|t[ií]teres/i.test(t)?'teatro':/charla|conferencia|presentaci[oó]n/i.test(t)?'charla':/exposici[oó]n/i.test(t)?'expo':/\bcoro|coral/i.test(t)?'coro':/\bcine|pel[ií]cula|documental/i.test(t)?'cine':/danza|dantza|baile/i.test(t)?'danza':/taller/i.test(t)?'taller':'otros';
// caja: donde se pinta; lista: los pendientes; hecho(): volver a mirar lo pendiente
function pinta(caja,lista,hecho){if(!caja)return;
 if(!lista){caja.innerHTML='<div class="note" style="margin-top:6px">No se han podido mirar.</div>';return;}
 if(!lista.length){caja.innerHTML='<div class="note" style="margin-top:6px">No hay ninguno esperando. 👍</div>';return;}
 caja.innerHTML='<style>#sadEvC input,#sadEvC textarea{padding:11px!important;border-radius:10px;font-size:15px!important}</style>'+lista.map((r,i)=>`<div class="sadFila" style="display:block" data-ev="${i}">
  <div style="font-weight:800;font-size:16px">${esc(r.t)}</div><div class="note">📅 ${esc(fLarga(r.f))}${r.h?' · '+esc(r.h)+' h':''}${r.f<hoyYmd()?' · <b style="color:var(--bad)">ya ha pasado</b>':''}</div><div class="note">📍 ${esc(r.l)}, ${esc(r.p)}</div>
  ${r.d?`<div class="note">${esc(r.d)}</div>`:''}${r.u&&enlaceOk(r.u)?`<div class="note" style="word-break:break-all">🔗 ${esc(r.u)}</div>`:''}
  <div class="row" style="gap:6px;margin-top:6px;flex-wrap:wrap"><button class="btn pri" data-a="ver">✏️ Revisar y publicar</button>${r.u&&enlaceOk(r.u)?'<button class="btn" data-a="enl">🔗 Abrir enlace</button>':''}<button class="btn" data-a="no">🗑️ Eliminar</button></div><div data-f></div></div>`).join('');
 caja.querySelectorAll('[data-ev]').forEach(F=>{const r=lista[+F.dataset.ev],q=a=>F.querySelector(`[data-a="${a}"]`);
  if(q('enl'))q('enl').onclick=()=>C().abre(r.u);
  q('no').onclick=async()=>{if(!confirm('¿Eliminar «'+r.t+'»? No se publicará.'))return;q('no').disabled=true;try{await quitar(r.id);toast('🗑️ Evento eliminado');}catch(x){toast('❌ '+x.message);}hecho();};
  q('ver').onclick=()=>{const D=F.querySelector('[data-f]');if(D.innerHTML){D.innerHTML='';return;}
   const cat=deGrupo(r.t+' '+r.d),i=(k,t,val,ex)=>`<label ${L}>${t}<input data-k="${k}" class="town" value="${esc(val)}" ${ex} style="${S}"></label>`;
   D.innerHTML=i('t','Título *',r.t,'type="text" maxlength="120"')+`<label ${L}>Tipo<select data-k="cat" class="town" style="width:100%">${AG_CATS.slice(1).map(c=>`<option value="${c[0]}"${c[0]===cat?' selected':''}>${c[2]} ${c[1]}</option>`).join('')}</select></label>
    <label ${L}>Dónde sale<select data-k="pq" class="town" style="width:100%">${AG_DEST.map(c=>`<option value="${c[0]}">${c[1]}</option>`).join('')}</select></label>`
    +i('f','Día *',r.f,'type="date"')+i('ff','Hasta (si dura varios días)','','type="date"')+i('h','Hora',r.h,'type="time"')+i('lugar','Lugar *',r.l,'type="text" maxlength="100"')+i('pueblo','Pueblo *',r.p,'type="text" maxlength="60"')+i('url','Enlace',r.u,'type="text" maxlength="300"')
    +`<label ${L}>Descripción<textarea data-k="desc" class="town" rows="2" maxlength="400" style="${S}">${esc(r.d)}</textarea></label>
    <div class="row" style="margin-top:8px"><button class="btn pri" data-a="ok" style="flex:1">✅ Publicar en la Agenda</button></div><div class="note" data-m></div>`;
   q('ok').onclick=async()=>{const o={id:'evg'+r.id},m=t=>{D.querySelector('[data-m]').textContent=t;};D.querySelectorAll('[data-k]').forEach(x=>o[x.dataset.k]=x.value.trim());o.pq=+o.pq;o.url=enlace(o.url);
    if(o.t.length<3||!o.f||o.lugar.length<2||o.pueblo.length<2)return m('❌ Rellena título, día, lugar y pueblo.');
    if(!enlaceOk(o.url))return m('❌ El enlace no es correcto.');if(o.ff&&o.ff<o.f)return m('❌ «Hasta» no puede ser antes del día.');
    if((o.ff||o.f)<hoyYmd())return m('❌ Ese día ya ha pasado.');
    q('ok').disabled=true;m('💾 Publicando…');
    try{await publicar(r.id,o);toast('✅ Publicado en la Agenda');hecho();}catch(x){m('❌ '+x.message);q('ok').disabled=false;}};};});}
// para otros formularios (San Silvestres): manda el evento por los dos caminos; vale con que llegue uno
async function manda(e){const [a,c]=await Promise.allSettled([enviar(e),correo(e)]);if(a.status==='rejected')console.log('eventos_gente',a.reason);
 return a.status==='fulfilled'||(c.status==='fulfilled'&&!!c.value);}
window.EVG={pendientes,pinta,manda,enlace,enlaceOk};
})();
