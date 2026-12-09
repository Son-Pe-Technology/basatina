/* =====================================================================
   📊 CONTADOR DE LA PORTADA basatina.es (5 dic. 2026, lo pidió Pedro: «visitas y visitas nuevas»)
   Va al mismo sitio que el contador de la app: Firestore contador/AAAA-MM-DD (mapa v), y se ve en
   la app → Administrador → 📊 Contador de visitas.
   - v.web-portada = VISITAS: +1 cada vez que se abre la portada. No se guarda NADA en el navegador
     (ni cookie ni localStorage), así que no hace falta pedir permiso. Anónimo: no se manda ningún dato de quien entra.
   - v.web-nuevas = VISITAS NUEVAS: +1 la primera vez que entra un navegador. Para saberlo, el navegador tiene que
     recordar «ya estuve aquí» (localStorage bnWebVisto), y eso necesita permiso: solo cuenta si la persona dice que sí
     en el aviso (el mismo permiso que la versión web de la app: bnaSiUso / bnaNoUso). Si dice que no, no se guarda nada.
   La regla de seguridad (firestore.rules, bloque «contador») solo deja sumar, en el día de hoy, sin entrar con cuenta.
   Política de privacidad: docs/privacidad.html, apartado 3.5.
   9 dic. 2026: basatina.es abre directamente la app en versión web (web/index.html) y la portada informativa quedó en
   /portada.html, así que solo se contaban las visitas a /portada.html (casi nadie). Ahora este archivo vive en web/ y lo
   cargan las dos: la app web y la portada. En la app Android (APP) no hace nada. En la app web no saca su propio aviso:
   usa el de legal.js («¿Contamos tu visita?»), que al decir que sí llama a window.bnWebNueva().
   ===================================================================== */
(function(){
// en la app Android no cuenta (esto es solo para la web)
try{if(typeof APP!=='undefined'&&APP)return;}catch(e){}
// Pedro y Sonia no cuentan (si ya han entrado con su cuenta de administración)
try{if(typeof window.bnSuper==='function'&&window.bnSuper())return;}catch(e){}
const DOCS='projects/basatina-9a8b5/databases/(default)/documents';
const URL='https://firestore.googleapis.com/v1/'+DOCS+':commit?key=AIzaSyBkD97y7lqjMS0sA7zClhQkqZlEgXtkeqk';
const p2=n=>String(n).padStart(2,'0'),d=new Date(),dia=`${d.getFullYear()}-${p2(d.getMonth()+1)}-${p2(d.getDate())}`;
const lee=k=>{try{return localStorage.getItem(k);}catch(e){return null;}};
const pon=(k,v)=>{try{v==null?localStorage.removeItem(k):localStorage.setItem(k,v);}catch(e){}};
// los robots de buscadores no cuentan
if(/bot|crawl|spider|slurp|lighthouse|headless/i.test(navigator.userAgent||''))return;

function suma(k){
  fetch(URL,{method:'POST',keepalive:true,headers:{'Content-Type':'application/json'},
    body:JSON.stringify({writes:[{transform:{document:DOCS+'/contador/'+dia,
      fieldTransforms:[{fieldPath:'v.`'+k+'`',increment:{integerValue:'1'}}]}}]})}).catch(()=>{});}

// ¿es la primera vez de este navegador? (solo con permiso)
function nueva(){if(lee('bnaSiUso')!=='1'||lee('bnWebVisto'))return;pon('bnWebVisto','1');suma('web-nuevas');}
window.bnWebNueva=nueva;   // legal.js la llama cuando alguien acepta su aviso en la app web

// 1 · la visita, siempre
suma('web-portada');
// 2 · la visita nueva, si ya dio permiso antes
nueva();

// 3 · el aviso, si todavía no ha contestado (en la app web ya lo saca legal.js: no se repite)
if(lee('bnaSiUso')||lee('bnaNoUso'))return;
if(typeof window.bnaUsoOk==='function'||document.querySelector('script[src*="legal.js"]'))return;
const st=document.createElement('style');st.textContent=`
#ctWeb{position:fixed;left:12px;right:12px;bottom:12px;z-index:9999;max-width:560px;margin:0 auto;background:#fffdf7;color:#1d2a22;
 border:1px solid rgba(0,0,0,.1);border-radius:16px;box-shadow:0 8px 28px rgba(0,0,0,.18);padding:14px 16px;font:15px/1.45 system-ui,sans-serif}
#ctWeb b{display:block;font-size:16px;margin-bottom:4px}
#ctWeb a{color:#3d7031;font-weight:700}
#ctWeb .ctB{display:flex;gap:8px;margin-top:10px}
#ctWeb button{flex:1;padding:10px;border-radius:12px;border:1px solid rgba(0,0,0,.14);background:#fff;font:inherit;font-weight:700;cursor:pointer;color:inherit}
#ctWeb button.si{background:#3d7031;border-color:#3d7031;color:#fff}`;
document.head.appendChild(st);
const el=document.createElement('div');el.id='ctWeb';el.setAttribute('role','dialog');el.setAttribute('aria-label','Contador de visitas');
el.innerHTML=`<b>🍪 ¿Contamos tu visita?</b>Para saber cuánta gente nueva conoce BasatiNA, tu navegador recordaría que ya has entrado. Es <b style="display:inline;font-size:inherit">anónimo</b>: no sabemos quién eres. <a href="privacidad.html#contador">Más información</a>
 <div class="ctB"><button class="si" type="button">Sí, contadla</button><button class="no" type="button">No, gracias</button></div>`;
const fuera=()=>el.remove();
el.querySelector('.si').onclick=()=>{pon('bnaNoUso',null);pon('bnaSiUso','1');nueva();fuera();};
el.querySelector('.no').onclick=()=>{pon('bnaSiUso',null);pon('bnaNoUso','1');fuera();};
const mete=()=>document.body.appendChild(el);
if(document.body)mete();else document.addEventListener('DOMContentLoaded',mete);
})();
