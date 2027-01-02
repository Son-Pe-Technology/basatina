/* =====================================================================
   📱 AVISO DE LLUVIA EN EL iPHONE (y en navegadores), 18 dic. 2026
   Para quien usa BasatiNA como web (sobre todo iPhone con BasatiNA en la pantalla de inicio), no en la app Android.
   Ajustes → «🌧️ Aviso de lluvia» enseña aquí (en #llWeb, que pone lluvia-aviso.js) un botón «Activar avisos».
   Qué pasa al activarlo:
     1. El iPhone pide permiso para enviar notificaciones (Apple solo deja pedirlo al tocar un botón).
     2. Se registra web/sw-avisos.js, el trocito de código que recibe los avisos con BasatiNA cerrada.
     3. Se pide a Apple un «buzón» de avisos para este iPhone, firmado con la llave pública del servidor de casa
        («rutas_casa»/radar/vapid.json, la crea lluvia_llega.py).
     4. Se guarda en Firestore (colección «pushweb», documento con un código al azar que solo sabe este iPhone):
        el buzón, la celda de 0,1° donde está, el pueblo y los ajustes (antelación, intensidad, horas de silencio).
        Nada más: ni nombre ni cuenta. La posición va redondeada (unos cientos de metros).
   El servidor (raspberry/radar/lluvia_llega.py) mira cada 5 minutos el radar y, si llega lluvia a esa celda, manda
   el aviso con la hora de llegada. Al abrir BasatiNA se pone al día la posición y los ajustes.
   En el iPhone hace falta iOS 16.4 o más nuevo y BasatiNA añadida a la pantalla de inicio (abierta desde el icono).
   Dentro de la app Android no hace nada (allí van los avisos de LluviaPush.java).
   ===================================================================== */
(function(){
if(typeof APP!=='undefined'&&APP)return;
const $=id=>document.getElementById(id);
const FS='https://firestore.googleapis.com/v1/projects/basatina-9a8b5/databases/(default)/documents/pushweb/';
const FBK='AIzaSyBkD97y7lqjMS0sA7zClhQkqZlEgXtkeqk';   // la misma clave pública de la web que usan comunidad.js y contador-web.js
const UA=navigator.userAgent||'';
const IOS=/iPhone|iPad|iPod/i.test(UA)||(/Macintosh/.test(UA)&&navigator.maxTouchPoints>1);
const INST=(()=>{try{return navigator.standalone===true||matchMedia('(display-mode: standalone)').matches;}catch(e){return false;}})();
const PUEDE='serviceWorker' in navigator&&'PushManager' in window&&'Notification' in window;
const L=()=>Object.assign({on:false,ant:30,min:1,sil:[23,7],silOn:true,pos:null},CFG.lluvia||{});
const lsG=k=>{try{return localStorage.getItem(k);}catch(e){return null;}};
const lsS=(k,v)=>{try{v==null?localStorage.removeItem(k):localStorage.setItem(k,v);}catch(e){}};
const aviso=t=>{try{toast(t);}catch(e){}};

// código al azar de este iPhone (nombre del documento en Firestore; sin él nadie puede cambiarlo ni borrarlo)
function miId(){let id=lsG('bnPushId');if(!id||!/^[A-Za-z0-9]{32}$/.test(id)){const a=new Uint8Array(32);crypto.getRandomValues(a);
  const AB='ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789';id=Array.from(a,x=>AB[x%62]).join('');lsS('bnPushId',id);}return id;}
async function base(){try{return typeof keyGet==='function'?String((await keyGet('rutas_casa'))||'').trim().replace(/\/+$/,''):'';}catch(e){return '';}}
async function clavePub(){const b=await base();if(!b.startsWith('https://'))return null;
  try{const r=await fetch(b+'/radar/vapid.json?t='+Math.floor(Date.now()/3600e3),{cache:'no-store'});return r.ok?(await r.json()).k:null;}catch(e){return null;}}
function u8(b64){const s=atob((b64+'='.repeat((4-b64.length%4)%4)).replace(/-/g,'+').replace(/_/g,'/'));return Uint8Array.from(s,c=>c.charCodeAt(0));}
async function registro(){const r=await navigator.serviceWorker.register('sw-avisos.js',{scope:'/'});await navigator.serviceWorker.ready;return r;}
// celdas de 0,1° iguales que en lluvia_llega.py (LAT0 41,9 · LON0 −2,6 · 15 × 20)
function celda(la,lo){const i=Math.floor((la-41.9)/0.1),j=Math.floor((lo+2.6)/0.1);return i>=0&&i<15&&j>=0&&j<20?i+'_'+j:null;}
function sitio(){const l=L();if(l.pos&&l.pos.length>=2)return l.pos;try{const t=TOWNS[TOWN];return [t[1],t[2],t[0]];}catch(e){return null;}}
function posAhora(){return new Promise(res=>{const fin=()=>res(sitio());if(!navigator.geolocation)return fin();
  navigator.geolocation.getCurrentPosition(p=>{if(p.coords.accuracy>5000)return fin();const la=+p.coords.latitude.toFixed(4),lo=+p.coords.longitude.toFixed(4);
    let n='tu zona';try{let bd=1e9;TOWNS.forEach(t=>{const d=km(la,lo,t[1],t[2]);if(d<bd){bd=d;n=t[0];}});}catch(e){}
    const l=L();l.pos=[la,lo,n];CFG.lluvia=l;try{cfgSave();}catch(e){}res(l.pos);},fin,{enableHighAccuracy:false,timeout:12000,maximumAge:5*60e3});});}

// guardar en Firestore (crea o reemplaza el documento de este iPhone)
async function guarda(sub,k){const l=L(),p=sitio();if(!p)throw new Error('sin sitio');const c=celda(+p[0],+p[1]);
  const j=sub.toJSON(),I=v=>({integerValue:String(Math.round(v))}),S=v=>({stringValue:String(v)});
  const f={ep:S(j.endpoint),k:S(j.keys.p256dh),a:S(j.keys.auth),c:S(c||'fuera'),la:{doubleValue:+(+p[0]).toFixed(2)},lo:{doubleValue:+(+p[1]).toFixed(2)},
    s:S(String(p[2]||'tu zona').slice(0,40)),ant:I(l.ant),min:I(l.min),on:{booleanValue:true},t:I(Date.now()),v:I(1)};
  if(l.silOn)f.sil={arrayValue:{values:[I(l.sil[0]),I(l.sil[1])]}};
  const r=await fetch(FS+miId()+'?key='+FBK,{method:'PATCH',headers:{'Content-Type':'application/json'},body:JSON.stringify({fields:f})});
  if(!r.ok)throw new Error('Firestore '+r.status);
  lsS('bnPushH',JSON.stringify([j.endpoint,c,l.ant,l.min,l.silOn?l.sil:0,k]));lsS('bnPushT',String(Date.now()));return c;}
async function borra(){try{await fetch(FS+miId()+'?key='+FBK,{method:'DELETE'});}catch(e){}lsS('bnPushH',null);}

// buzón de avisos: si la llave del servidor cambió, se pide uno nuevo
async function buzon(r,k){let s=await r.pushManager.getSubscription();
  if(s&&lsG('bnPushK')!==k){try{await s.unsubscribe();}catch(e){}s=null;}
  if(!s)s=await r.pushManager.subscribe({userVisibleOnly:true,applicationServerKey:u8(k)});lsS('bnPushK',k);return s;}

async function activar(){
  const perm=await Notification.requestPermission();      // lo primero: Apple solo deja pedirlo justo al tocar el botón
  if(perm!=='granted'){pinta();return;}
  const b=$('lwAct');if(b){b.disabled=true;b.textContent='Activando…';}
  try{const k=await clavePub();if(!k)throw new Error('El servidor de BasatiNA no responde ahora mismo. Prueba en un rato.');
    const r=await registro(),s=await buzon(r,k);await posAhora();
    const l=L();l.on=true;CFG.lluvia=l;try{cfgSave();}catch(e){}
    const c=await guarda(s,k);
    aviso(c?'✅ Avisos de lluvia activados':'Avisos activados, pero tu sitio está fuera de Navarra: no llegará ninguno');}
  catch(e){aviso('No se han podido activar los avisos: '+(e&&e.message||e));}
  pinta();}
async function desactivar(){const l=L();l.on=false;CFG.lluvia=l;try{cfgSave();}catch(e){}
  try{const r=await navigator.serviceWorker.getRegistration('/');const s=r&&await r.pushManager.getSubscription();
    if(s&&!(window.bnAvisosWeb&&window.bnAvisosWeb.activos()))await s.unsubscribe();}catch(e){}   // 26 dic. 2026: el buzón lo comparten los demás avisos (avisos-iphone.js)
  await borra();aviso('Avisos de lluvia desactivados en este móvil');pinta();}
async function probar(){try{const r=await registro();
  await r.showNotification('🌧️ [Prueba] Lluvia moderada en unos 15 min',{body:'En '+((sitio()||[])[2]||'tu zona')+'. Así te llegará el aviso cuando venga lluvia de verdad.',icon:'icono-192.png',badge:'icono-192.png',tag:'lluvia'});}
  catch(e){aviso('No se ha podido enseñar el aviso de prueba');}}

// al abrir BasatiNA: si cambió el sitio o los ajustes (o hace más de 7 días), se pone al día
let sincroYa=false;
async function sincro(forzar){if(sincroYa||!PUEDE||!lsG('bnPushH'))return;   // bnPushH: la lluvia se activó aquí a propósito (el permiso puede venir de avisos-iphone.js)
  const l=L();if(!l.on||Notification.permission!=='granted')return;sincroYa=true;
  try{const k=await clavePub();if(!k)return;const r=await registro(),s=await buzon(r,k),p=sitio();
    const h=JSON.stringify([s.endpoint,p?celda(+p[0],+p[1]):null,l.ant,l.min,l.silOn?l.sil:0,k]);
    if(forzar||h!==lsG('bnPushH')||Date.now()-(+lsG('bnPushT')||0)>7*864e5)await guarda(s,k);}catch(e){}finally{sincroYa=false;}}

// ---------------------------------------------------------------- en Ajustes
const hrs=sel=>Array.from({length:24},(_,h)=>`<option value="${h}"${h===sel?' selected':''}>${String(h).padStart(2,'0')}:00</option>`).join('');
const aTxt=a=>'hasta '+a+' minutos antes';
function pinta(){const el=$('llWeb');if(!el)return;const l=L();
  if(!PUEDE||(IOS&&!INST)){
    el.innerHTML=IOS?`<div class="note" style="margin-top:8px;padding:10px;border-radius:12px;background:rgba(29,124,242,.08)">📱 <b>Para que te lleguen los avisos en el iPhone</b>:
      <ol style="margin:6px 0 0 18px;padding:0"><li>Añade BasatiNA a la pantalla de inicio: en Safari, <b>Compartir</b> → <b>Añadir a pantalla de inicio</b>.</li>
      <li>Ábrela desde ese icono y vuelve aquí: saldrá el botón para activar los avisos.</li></ol>
      <div style="margin-top:6px">Hace falta iOS 16.4 o más nuevo. Apple no deja mandar avisos a una web abierta en Safari, solo a la que está en la pantalla de inicio.</div></div>`
      :'<div class="note" style="margin-top:6px">Este navegador no admite avisos. En Android, instala la app de BasatiNA desde Google Play.</div>';
    return;}
  const perm=Notification.permission,on=l.on&&perm==='granted'&&!!lsG('bnPushH');
  if(perm==='denied'){el.innerHTML=`<div class="note" style="margin-top:8px;padding:10px;border-radius:12px;background:rgba(211,47,47,.08)">🔕 <b>Has bloqueado los avisos de BasatiNA.</b> Para permitirlos: ${IOS?'<b>Ajustes</b> del iPhone → <b>Notificaciones</b> → <b>BasatiNA</b> → <b>Permitir notificaciones</b>':'en los ajustes del navegador, permite las notificaciones de basatina.es'}. Después vuelve aquí.</div>`;return;}
  if(!on){el.innerHTML=`<div class="note" style="margin-top:8px">Te avisa en el móvil <b>cuántos minutos faltan</b> para que llueva donde estás, aunque tengas BasatiNA cerrada. Lo vigila el servidor de BasatiNA con el radar cada 5 minutos.</div>
    <div class="row" style="margin-top:10px"><button class="btn pri" id="lwAct">🔔 Activar avisos de lluvia</button></div>`;
    $('lwAct').onclick=activar;return;}
  el.innerHTML=`<div class="note" style="margin-top:8px">✅ <b>Avisos activados en este móvil.</b> Te llegará un aviso por cada lluvia (y otro si va a ir a más), con los minutos que faltan.</div>
    <div style="margin-top:10px"><span>Avisarme con</span>: <b id="lwAv">${aTxt(l.ant)}</b><input type="range" id="lwA" min="10" max="60" step="5" value="${l.ant}" style="width:100%"></div>
    <div style="margin-top:6px;display:flex;gap:8px;align-items:center;flex-wrap:wrap"><span>Desde</span> <select id="lwM">${[[1,'cualquier lluvia'],[2,'lluvia moderada'],[3,'lluvia fuerte']].map(([v,t])=>`<option value="${v}"${v==l.min?' selected':''}>${t}</option>`).join('')}</select></div>
    <label style="display:flex;gap:8px;align-items:center;margin-top:8px"><input type="checkbox" id="lwS" ${l.silOn?'checked':''}> <span>Horas de silencio</span></label>
    <div id="lwSh" style="display:${l.silOn?'flex':'none'};gap:8px;align-items:center;margin-top:4px"><span>de</span> <select id="lwS0">${hrs(l.sil[0])}</select> <span>a</span> <select id="lwS1">${hrs(l.sil[1])}</select></div>
    <div class="note" style="margin-top:8px">📍 Vigilando alrededor de <b>${esc(((sitio()||[])[2])||'tu zona')}</b>. Se actualiza cada vez que abres BasatiNA. Si no das permiso de ubicación, se usa el pueblo de El tiempo.</div>
    <div class="note">El aviso suena con el sonido normal de notificaciones del móvil (en iPhone no se pueden poner los sonidos de BasatiNA).</div>
    <div class="row" style="margin-top:10px;gap:8px;flex-wrap:wrap"><button class="btn" id="lwPr">▶ Probar aviso</button><button class="btn" id="lwOff">Desactivar</button></div>`;
  const g=()=>{const x=L();Object.assign(x,{ant:+$('lwA').value,min:+$('lwM').value,silOn:$('lwS').checked,sil:[+$('lwS0').value,+$('lwS1').value]});
    CFG.lluvia=x;try{cfgSave();}catch(e){}sincro(true);};
  $('lwA').oninput=()=>{$('lwAv').textContent=aTxt(+$('lwA').value);};$('lwA').onchange=g;$('lwM').onchange=g;
  $('lwS').onchange=()=>{$('lwSh').style.display=$('lwS').checked?'flex':'none';g();};$('lwS0').onchange=g;$('lwS1').onchange=g;
  $('lwPr').onclick=probar;$('lwOff').onclick=desactivar;}

if(typeof ajustesRender==='function'){const _aj=ajustesRender;window.ajustesRender=ajustesRender=function(){const r=_aj.apply(this,arguments);try{pinta();}catch(e){}return r;};}
window.bnWP={PUEDE,IOS,INST,FBK,base,clavePub,registro,buzon,sitio,posAhora};   // piezas comunes para avisos-iphone.js
// al volver de los ajustes del iPhone (por si dio permiso allí)
document.addEventListener('visibilitychange',()=>{if(!document.hidden){try{pinta();}catch(e){}setTimeout(()=>sincro(false),4000);}});
setTimeout(()=>sincro(false),6000);   // después de que lluvia-aviso.js haya mirado la ubicación
})();
