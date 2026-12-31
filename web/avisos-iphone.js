/* =====================================================================
   📱 LOS DEMÁS AVISOS EN EL iPHONE (y en navegadores), 26 dic. 2026 (Pedro: «vamos a llevar todo lo posible»)
   Crecidas de los ríos, viento, helada, calor, niebla, desaparecidos y avisos de BasatiNA, para quien usa la web
   (iPhone con BasatiNA en la pantalla de inicio). La lluvia va aparte, en lluvia-web.js; de allí se toman las piezas
   comunes (window.bnWP: el buzón de avisos, la llave del servidor y la ubicación).
   - Los ajustes son de ESTE móvil: localStorage «bnAvW» (no van en CFG, que con cuenta se comparte entre móviles).
   - Se guardan en Firestore «pushavisos/<código al azar>»: el buzón y los avisos elegidos. El sitio (redondeado a
     1 km) solo si hay algún aviso del tiempo marcado.
   - Los manda el servidor de casa: raspberry/avisos/avisos_iphone.py. La tarjeta de Ajustes solo sale si ese programa
     está en marcha («rutas_casa»/radar/avisos_iphone.json de hace menos de 1 hora) o si ya hay avisos marcados aquí.
   - Al tocar un aviso se abre su pantalla: «/?ver=caudal», o un mensaje de sw-avisos.js si BasatiNA ya estaba abierta.
   Dentro de la app Android no hace nada.
   ===================================================================== */
(function(){
if(typeof APP!=='undefined'&&APP)return;
const W=window.bnWP;

// pantalla que abre un aviso
function abrir(t){try{if(/^[a-z0-9_-]{1,30}$/i.test(t||'')&&document.getElementById('t-'+t)){if(typeof menu==='function')menu(false);showTab(t);}}catch(e){}}
try{const v=new URLSearchParams(location.search).get('ver');if(v){history.replaceState(history.state,'',location.pathname+location.hash);setTimeout(()=>abrir(v),1800);}}catch(e){}
if('serviceWorker' in navigator)navigator.serviceWorker.addEventListener('message',e=>{if(e.data&&e.data.ver)abrir(e.data.ver);});

if(!W)return;
const $=id=>document.getElementById(id);
const FS='https://firestore.googleapis.com/v1/projects/basatina-9a8b5/databases/(default)/documents/pushavisos/';
const RIOS=[['arga','Arga','y afluentes (Ulzama, Arakil, Elorz…)'],['irati','Irati','con Urrobi, Erro, Areta y Salazar'],
  ['aragon','Aragón','con el Esca y el Cidacos'],['ega','Ega','con el Urederra'],['ebro','Ebro','en Navarra, con Queiles y Alhama'],
  ['bidasoa','Bidasoa','con el Baztan y el Urumea']];
const TEMAS=[['desaparecidos','🔎 Desaparecidos en Navarra','Cuando sale una alerta de «se busca» (personas o animales) en los medios navarros.'],
  ['avisos','📢 Avisos importantes de BasatiNA','Los avisos de AEMET en Navarra (nieve, viento, lluvia…), una vez cada uno, y muy de vez en cuando alguna novedad.']];
const lsG=k=>{try{return localStorage.getItem(k);}catch(e){return null;}};
const lsS=(k,v)=>{try{v==null?localStorage.removeItem(k):localStorage.setItem(k,v);}catch(e){}};
const D=()=>({rios:[],temas:[],viento:{on:false,kmh:60,r:10,silOn:true,sil:[23,7]},helada:{on:false,t:0,h:20},calor:{on:false,t:35,uv:true,h:9},niebla:{on:false,m:500,h:7}});
function A(){const d=D();let g={};try{g=JSON.parse(lsG('bnAvW')||'{}')||{};}catch(e){}
  ['viento','helada','calor','niebla'].forEach(k=>Object.assign(d[k],g[k]||{}));
  if(Array.isArray(g.rios))d.rios=g.rios;if(Array.isArray(g.temas))d.temas=g.temas;return d;}
const TIEMPO=['viento','helada','calor','niebla'];
const conSitio=a=>TIEMPO.some(k=>a[k].on);
const alguno=a=>a.rios.length>0||a.temas.length>0||conSitio(a);
const permiso=()=>W.PUEDE&&Notification.permission==='granted';
window.bnAvisosWeb={activos:()=>alguno(A())&&permiso()};   // lluvia-web.js: no cerrar el buzón si aquí se usa

function cfgDe(a){const o={};if(a.rios.length)o.rios=a.rios;if(a.temas.length)o.temas=a.temas;
  if(a.viento.on)o.viento=Object.assign({kmh:a.viento.kmh,r:a.viento.r},a.viento.silOn?{sil:a.viento.sil}:{});
  if(a.helada.on)o.helada={t:a.helada.t,h:a.helada.h};
  if(a.calor.on)o.calor={t:a.calor.t,uv:a.calor.uv,h:a.calor.h};
  if(a.niebla.on)o.niebla={m:a.niebla.m,h:a.niebla.h};return JSON.stringify(o);}

// código al azar de este móvil: distinto del de la lluvia, para no poder relacionarlos
function miId(){let id=lsG('bnAvId');if(!id||!/^[A-Za-z0-9]{32}$/.test(id)){const u=new Uint8Array(32);crypto.getRandomValues(u);
  const AB='ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789';id=Array.from(u,x=>AB[x%62]).join('');lsS('bnAvId',id);}return id;}

async function escribe(s,a){const j=s.toJSON(),S=v=>({stringValue:String(v)}),on=alguno(a);
  const f={ep:S(j.endpoint),k:S(j.keys.p256dh),a:S(j.keys.auth),cfg:S(on?cfgDe(a):'{}'),on:{booleanValue:on},t:{integerValue:String(Date.now())},v:{integerValue:'1'}};
  let h='';
  if(conSitio(a)){const p=W.sitio();if(p){const la=+(+p[0]).toFixed(2),lo=+(+p[1]).toFixed(2);
    if(la>40&&la<45&&lo>-4&&lo<1){f.la={doubleValue:la};f.lo={doubleValue:lo};f.s=S(String(p[2]||'tu zona').slice(0,40));h=la+','+lo;}}}
  const r=await fetch(FS+miId()+'?key='+W.FBK,{method:'PATCH',headers:{'Content-Type':'application/json'},body:JSON.stringify({fields:f})});
  if(!r.ok)throw new Error(r.status===403?'el servidor no lo ha aceptado. Mira que el móvil tenga bien la fecha y la hora':'código '+r.status);
  lsS('bnAvH',JSON.stringify([j.endpoint,cfgDe(a),h]));lsS('bnAvT',String(Date.now()));}

let cola=Promise.resolve();
const enCola=fn=>(cola=cola.then(fn,fn));
// guarda lo elegido. Si ya no queda nada marcado, el servidor borra lo de este móvil
function guarda(pedirSitio){return enCola(async()=>{const a=A();
  const k=await W.clavePub();if(!k)throw new Error('el servidor de BasatiNA no responde ahora mismo. Prueba en un rato');
  const r=await W.registro(),s=await W.buzon(r,k);
  if(pedirSitio&&conSitio(a))await W.posAhora();
  await escribe(s,a);
  if(!alguno(a)&&!lsG('bnPushH')){try{await s.unsubscribe();}catch(e){}}});}

// al abrir BasatiNA: si ha cambiado el buzón, el sitio o los ajustes (o hace más de 7 días), se pone al día
function sincro(){if(!alguno(A())||!permiso())return;enCola(async()=>{try{const a=A(),k=await W.clavePub();if(!k)return;
  const r=await W.registro(),s=await W.buzon(r,k);if(conSitio(a))await W.posAhora();
  const p=conSitio(a)?W.sitio():null,h=JSON.stringify([s.endpoint,cfgDe(a),p?+(+p[0]).toFixed(2)+','+(+(+p[1]).toFixed(2)):'']);
  if(h!==lsG('bnAvH')||Date.now()-(+lsG('bnAvT')||0)>7*864e5)await escribe(s,a);}catch(e){}});}

// ¿está en marcha el programa del servidor?
let VIVO=null,vivoT=0;
async function vivo(){if(VIVO!==null&&Date.now()-vivoT<10*60e3)return VIVO;let v=false;
  try{const b=await W.base();if(b.startsWith('https://')){const r=await fetch(b+'/radar/avisos_iphone.json?t='+Math.floor(Date.now()/300e3),{cache:'no-store'});
    if(r.ok){const j=await r.json();v=Date.now()/1000-j.gen<3600;}}}catch(e){}VIVO=v;vivoT=Date.now();return v;}

// ---------------------------------------------------------------- tarjeta en Ajustes
const hr=h=>String(h).padStart(2,'0')+':00';
const opt=(L,sel,f)=>L.map(v=>`<option value="${v}"${v==sel?' selected':''}>${f(v)}</option>`).join('');
const horas=Array.from({length:24},(_,h)=>h);
const casilla=(at,on,t,d)=>`<label style="display:flex;gap:8px;align-items:flex-start;margin-top:8px"><input type="checkbox" ${at} ${on?'checked':''} style="margin-top:3px"><span><b>${t}</b> <span class="note">${d}</span></span></label>`;
const raya='margin-top:12px;padding-top:10px;border-top:1px solid rgba(128,128,128,.25)';
const fila='display:flex;gap:8px;align-items:center;flex-wrap:wrap;margin-top:6px';
function cuerpo(){const a=A(),v=a.viento;
  if(!W.PUEDE||(W.IOS&&!W.INST))return W.IOS?'<div class="note">Añade BasatiNA a la pantalla de inicio (en Safari, <b>Compartir</b> → <b>Añadir a pantalla de inicio</b>), ábrela desde ese icono y vuelve aquí. Hace falta iOS 16.4 o más nuevo.</div>'
    :'<div class="note">Este navegador no admite avisos.</div>';
  if(Notification.permission==='denied')return `<div class="note">🔕 <b>Has bloqueado los avisos de BasatiNA.</b> Para permitirlos: ${W.IOS?'<b>Ajustes</b> del iPhone → <b>Notificaciones</b> → <b>BasatiNA</b> → <b>Permitir notificaciones</b>':'en los ajustes del navegador, permite las notificaciones de basatina.es'}. Después vuelve aquí.</div>`;
  const op=(k,h)=>`<div data-op="${k}" style="${a[k].on?'':'display:none'}">${h}</div>`;
  return `<div class="note">Marca los que quieras. Te llegan aunque tengas BasatiNA cerrada. El aviso de lluvia va aparte, en «Aviso de lluvia».</div>
   <div id="awEst" class="note" role="status" style="margin-top:6px;font-weight:700"></div>
   <div style="margin-top:8px"><b>🌊 Crecidas de los ríos</b><div class="note">Cuando un río pasa a aviso amarillo, naranja o rojo (los niveles oficiales), cuando sube rápido y cuando vuelve a la normalidad.</div>
    ${RIOS.map(([k,n,d])=>casilla(`data-rio="${k}"`,a.rios.includes(k),n,d)).join('')}
    <div class="note" style="margin-top:6px">⚠️ Ante el riesgo, haz caso siempre a los avisos oficiales (112).</div></div>
   <div style="${raya}">${casilla('data-on="viento"',v.on,'💨 Viento','Si en la próxima hora va a haber rachas fuertes cerca de ti.')}
    ${op('viento',`<div style="${fila}"><span>Rachas de</span> <select id="awVk">${opt([40,50,60,70,80,90,100],v.kmh,x=>x+' km/h o más')}</select></div>
     <div style="${fila}"><span>Zona</span> <select id="awVr">${opt([0,5,10,20,30,50],v.r,x=>x?x+' km a mi alrededor':'solo donde estoy')}</select></div>
     <label style="display:flex;gap:8px;align-items:center;margin-top:8px"><input type="checkbox" id="awVs" ${v.silOn?'checked':''}> <span>Horas de silencio</span></label>
     <div style="${fila}"><span>de</span> <select id="awV0">${opt(horas,v.sil[0],hr)}</select> <span>a</span> <select id="awV1">${opt(horas,v.sil[1],hr)}</select></div>`)}</div>
   <div style="${raya}">${casilla('data-on="helada"',a.helada.on,'🥶 Helada','Por la tarde, si esta noche o mañana temprano va a helar.')}
    ${op('helada',`<div style="${fila}"><span>Si baja de</span> <select id="awHt">${opt([3,2,1,0,-2,-4,-6],a.helada.t,x=>x+' °C')}</select> <span>· avisar a las</span> <select id="awHh">${opt([16,17,18,19,20,21],a.helada.h,hr)}</select></div>`)}</div>
   <div style="${raya}">${casilla('data-on="calor"',a.calor.on,'🥵 Calor y sol fuerte','Por la mañana, si hoy va a hacer mucho calor.')}
    ${op('calor',`<div style="${fila}"><span>Si llega a</span> <select id="awCt">${opt([30,32,34,35,36,38,40],a.calor.t,x=>x+' °C')}</select> <span>· avisar a las</span> <select id="awCh">${opt([7,8,9,10,11],a.calor.h,hr)}</select></div>
     <label style="display:flex;gap:8px;align-items:center;margin-top:8px"><input type="checkbox" id="awCu" ${a.calor.uv?'checked':''}> <span>Avisar también si el sol pega muy fuerte (índice UV de 8 o más)</span></label>`)}</div>
   <div style="${raya}">${casilla('data-on="niebla"',a.niebla.on,'🌫️ Niebla','Antes de salir, si en las próximas 3 horas va a haber niebla.')}
    ${op('niebla',`<div style="${fila}"><span>Si se ve a menos de</span> <select id="awNm">${opt([200,500,1000],a.niebla.m,x=>x<1000?x+' m':'1 km')}</select> <span>· avisar a las</span> <select id="awNh">${opt([5,6,7,8,9],a.niebla.h,hr)}</select></div>`)}</div>
   <div style="${raya}">${TEMAS.map(([k,n,d])=>casilla(`data-tema="${k}"`,a.temas.includes(k),n,d)).join('')}</div>
   <div class="note" style="margin-top:12px">📍 Los del tiempo miran el último sitio donde abriste BasatiNA. Suenan con el sonido normal del móvil.</div>
   <div class="note" id="awCod">${alguno(a)?'Código de este móvil, para pruebas: <b>'+miId().slice(0,8)+'</b>':''}</div>`;}

let espera=null;
const estado=t=>{const e=$('awEst');if(e)e.textContent=t;};
async function cambia(card,e){
  const a=D(),q=s=>[...card.querySelectorAll(s)],on=k=>card.querySelector(`[data-on="${k}"]`).checked;
  a.rios=q('[data-rio]').filter(x=>x.checked).map(x=>x.dataset.rio);a.temas=q('[data-tema]').filter(x=>x.checked).map(x=>x.dataset.tema);
  a.viento={on:on('viento'),kmh:+$('awVk').value,r:+$('awVr').value,silOn:$('awVs').checked,sil:[+$('awV0').value,+$('awV1').value]};
  a.helada={on:on('helada'),t:+$('awHt').value,h:+$('awHh').value};a.calor={on:on('calor'),t:+$('awCt').value,uv:$('awCu').checked,h:+$('awCh').value};
  a.niebla={on:on('niebla'),m:+$('awNm').value,h:+$('awNh').value};
  TIEMPO.forEach(k=>{card.querySelector(`[data-op="${k}"]`).style.display=a[k].on?'':'none';});
  const antes=lsG('bnAvW');
  // lo primero: Apple solo deja pedir el permiso justo al tocar
  if(alguno(a)&&Notification.permission!=='granted'){const p=await Notification.requestPermission();if(p!=='granted'){pinta(card);return;}}
  lsS('bnAvW',JSON.stringify(a));estado('Guardando…');
  const sitio=!!(e.target.dataset.on&&e.target.checked);
  clearTimeout(espera);espera=setTimeout(()=>guarda(sitio||(conSitio(a)&&!W.sitio())).then(()=>{estado(alguno(A())?'✅ Guardado: avisos activados en este móvil':'Avisos quitados');
    const c=$('awCod');if(c)c.innerHTML=alguno(A())?'Código de este móvil, para pruebas: <b>'+miId().slice(0,8)+'</b>':'';})
    .catch(x=>{lsS('bnAvW',antes);pinta(card);estado('⚠️ No se ha guardado: '+(x&&x.message||x));}),700);}
function pinta(card){const caja=card.querySelector('.awB');if(caja){caja.innerHTML=cuerpo();caja.querySelectorAll('input,select').forEach(x=>x.onchange=e=>cambia(card,e));}}

if(typeof ajustesRender==='function'){const _aj=ajustesRender;window.ajustesRender=ajustesRender=function(){const r=_aj.apply(this,arguments);
  (async()=>{if(!alguno(A())&&!(await vivo()))return;const el=$('ajBody');if(!el||$('awCard'))return;
    // estas tarjetas en la web solo decían «llega con la app de Android»: las sustituye esta
    ['ajVi','ajTi','puCard'].forEach(id=>{const c=$(id);if(c)c.remove();});
    const c=document.createElement('div');c.className='card';c.id='awCard';c.innerHTML='<b>📱 Más avisos en este móvil</b><div class="awB"></div>';
    const ll=$('ajLl');if(ll)ll.after(c);else el.appendChild(c);pinta(c);})();return r;};}

document.addEventListener('visibilitychange',()=>{if(!document.hidden)setTimeout(sincro,6000);});
setTimeout(sincro,9000);   // después de la lluvia, para no pedir la ubicación dos veces a la vez
})();
