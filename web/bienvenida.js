/* =====================================================================
   💚 BIENVENIDA AL ENTRAR EN NAVARRA (13 dic. 2026, Sonia y Pedro)
   Cuando el móvil vuelve a Navarra desde fuera, sale una tarjeta arriba del Inicio:
     - quien vuelve (o vive aquí):  «Respira hondo, ya estás en casa.» · «Ongi etorri 💚»
     - la primera vez que la app ve entrar a alguien que se la instaló fuera (visita):
                                     «Ongi etorri a Navarra.» · «Aquí estás en tu casa 💚»
   Normas para que no sea intrusiva:
     - NUNCA pide el permiso de ubicación. Solo usa la ubicación si la persona ya se la ha dado a la app
       para otra cosa (el tiempo, el GPS, rutas, avisos de lluvia…).
     - Solo al pasar de fuera a dentro, y como mucho una vez al día.
     - Tarjeta discreta que se cierra con ✕, y se puede quitar en Ajustes («💚 Bienvenida a Navarra»).
     - No habla de la ubicación: solo saluda.
   Privacidad: en el móvil (localStorage «bnBienv») solo se guarda si la última vez estaba dentro o fuera,
   si ya ha estado alguna vez en Navarra y el día de la última bienvenida. Nunca la posición.
   Dentro o fuera: silueta de Navarra de web/navarra-silueta.js (con Bardenas y Petilla), se carga al necesitarla.
   ===================================================================== */
(function(){
const KEY='bnBienv';
const est=()=>{try{return Object.assign({d:null,v:false,f:'',ok:false},JSON.parse(localStorage.getItem(KEY)||'{}'));}catch(e){return {d:null,v:false,f:'',ok:false};}};
const guarda=s=>{try{localStorage.setItem(KEY,JSON.stringify(s));}catch(e){}};
const activa=()=>{try{return !CFG||CFG.bienvenida!==false;}catch(e){return true;}};
const hoy=()=>{const d=new Date();return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0');};

// ---------- silueta de Navarra ----------
let SIL=null;
function silueta(){if(window.NAV_SIL)return Promise.resolve(window.NAV_SIL);
  if(SIL)return SIL;
  SIL=new Promise(ok=>{const s=document.createElement('script');s.src='navarra-silueta.js';s.onload=()=>ok(window.NAV_SIL||null);s.onerror=()=>{SIL=null;ok(null);};document.head.appendChild(s);});
  return SIL;}
// punto dentro de algún trozo de la silueta (puntos [lat, lon])
function dentro(S,la,lo){let d=false;
  S.forEach(P=>{for(let i=0,j=P.length-1;i<P.length;j=i++){const a=P[i],b=P[j];
    if(((a[1]>lo)!==(b[1]>lo))&&(la<(b[0]-a[0])*(lo-a[1])/(b[1]-a[1])+a[0]))d=!d;}});
  return d;}

// ---------- cada vez que la app sabe dónde está el móvil ----------
let ultima=0;
async function posicion(p){
  try{const c=p&&p.coords;if(!c)return;
    const s0=est();if(!s0.ok){s0.ok=true;guarda(s0);}           // la persona ya ha dado permiso de ubicación
    if(c.accuracy&&c.accuracy>3000)return;                     // posición demasiado imprecisa para saber de qué lado de la muga está
    const t=Date.now();if(t-ultima<60e3)return;ultima=t;       // con el GPS encendido llegan muchas: basta con una por minuto
    const S=await silueta();if(!S)return;
    const ahora=dentro(S,c.latitude,c.longitude),s=est();
    if(ahora&&s.d===false&&activa()&&s.f!==hoy()){muestra(!s.v);s.f=hoy();}
    if(ahora)s.v=true;                                          // si la primera vez ya está dentro, es de aquí: nunca verá la de visita
    s.d=ahora;guarda(s);
  }catch(e){}}
function denegado(e){try{if(e&&e.code===1){const s=est();s.ok=false;guarda(s);}}catch(x){}}

// escucha las posiciones que piden las demás pantallas, sin pedir nada nuevo
try{const G=navigator.geolocation;
  if(G&&!G._bnBienv){G._bnBienv=true;
    const gcp=G.getCurrentPosition.bind(G),wp=G.watchPosition.bind(G);
    const envuelve=(ok,ko)=>[p=>{posicion(p);if(ok)return ok(p);},e=>{denegado(e);if(ko)return ko(e);}];
    G.getCurrentPosition=function(ok,ko,o){const w=envuelve(ok,ko);return gcp(w[0],w[1],o);};
    G.watchPosition=function(ok,ko,o){const w=envuelve(ok,ko);return wp(w[0],w[1],o);};}}catch(e){}

// al abrir la app y al volver a ella: solo si ya hay permiso
async function hayPermiso(){
  if(typeof APP!=='undefined'&&APP)return est().ok;          // en la app: solo si alguna vez ya se consiguió la ubicación
  try{if(navigator.permissions){const r=await navigator.permissions.query({name:'geolocation'});return r.state==='granted';}}catch(e){}
  return false;}
async function mira(){
  try{if(!activa()||!navigator.geolocation)return;
    const s=est();if(s.f===hoy()&&s.d===true)return;          // hoy ya ha saludado y sigue dentro: no hace falta preguntar
    if(!(await hayPermiso()))return;
    navigator.geolocation.getCurrentPosition(()=>{},()=>{},{enableHighAccuracy:false,timeout:15000,maximumAge:10*60e3});
  }catch(e){}}
setTimeout(mira,5000);
document.addEventListener('visibilitychange',()=>{if(!document.hidden)setTimeout(mira,1500);});

// ---------- la tarjeta ----------
const TX={
  casa:{es:['Respira hondo, ya estás en casa.','Ongi etorri 💚'],eu:['Hartu arnasa sakon, etxean zaude jada.','Ongi etorri 💚'],
        en:['Take a deep breath, you’re home.','Ongi etorri 💚'],fr:['Respire profondément, tu es chez toi.','Ongi etorri 💚']},
  visita:{es:['Ongi etorri a Navarra.','Aquí estás en tu casa 💚'],eu:['Ongi etorri Nafarroara.','Hemen zure etxean zaude 💚'],
        en:['Ongi etorri to Navarre.','Make yourself at home 💚'],fr:['Ongi etorri en Navarre.','Ici, tu es chez toi 💚']}};
function muestra(visita){
  try{const sec=document.getElementById('t-mtiempo');if(!sec)return;
    const viejo=document.getElementById('bnBienv');if(viejo)viejo.remove();
    const L=(window.LANG||'es'),t=(visita?TX.visita:TX.casa)[L]||(visita?TX.visita:TX.casa).es;
    if(!document.getElementById('bnBienvCss')){const st=document.createElement('style');st.id='bnBienvCss';
      st.textContent='#bnBienv{position:relative;display:flex;gap:12px;align-items:center;padding:12px 40px 12px 14px;margin:8px 0 10px;border-radius:14px;'
        +'background:linear-gradient(120deg,rgba(46,125,50,.16),rgba(198,40,40,.10));border:1px solid rgba(46,125,50,.45);animation:bnBvIn .5s ease-out}'
        +'#bnBienv i{font-style:normal;font-size:26px;line-height:1}#bnBienv b{display:block;font-size:16px}#bnBienv span{display:block;font-size:14px;opacity:.85;margin-top:2px}'
        +'#bnBienv button{position:absolute;top:6px;right:6px;width:32px;height:32px;border:0;border-radius:50%;background:transparent;color:inherit;font-size:16px;opacity:.6;cursor:pointer}'
        +'@keyframes bnBvIn{from{opacity:0;transform:translateY(-6px)}to{opacity:1;transform:none}}';
      document.head.appendChild(st);}
    const div=document.createElement('div');div.id='bnBienv';div.setAttribute('role','status');div.setAttribute('translate','no');
    div.innerHTML='<i aria-hidden="true">🏔️</i><div><b></b><span></span></div><button aria-label="Cerrar">✕</button>';
    div.querySelector('b').textContent=t[0];div.querySelector('span').textContent=t[1];
    div.querySelector('button').onclick=()=>div.remove();
    const tk=document.getElementById('nwTk');if(tk&&tk.parentNode===sec)tk.after(div);else sec.prepend(div);
  }catch(e){}}
window.bnBienvPrueba=v=>muestra(!!v);   // para probar desde la consola: bnBienvPrueba() o bnBienvPrueba(1)

// ---------- Ajustes: interruptor ----------
if(typeof ajustesRender==='function'){const _aj=ajustesRender;window.ajustesRender=ajustesRender=function(){_aj.apply(this,arguments);
  try{const el=document.getElementById('ajBody');if(!el||document.getElementById('ajBv'))return;
    el.insertAdjacentHTML('beforeend',`<div class="card" id="ajBv"><label style="display:flex;gap:8px;align-items:center"><input type="checkbox" id="bvOn" ${activa()?'checked':''}> <b>💚 <span>Bienvenida a Navarra</span></b></label>
     <div class="note"><span>Un saludo en el Inicio cuando vuelves a Navarra. Solo si ya has dado permiso de ubicación a la app; no se guarda dónde estás.</span></div></div>`);
    document.getElementById('bvOn').onchange=e=>{CFG.bienvenida=e.target.checked;cfgSave();if(!e.target.checked){const c=document.getElementById('bnBienv');if(c)c.remove();}};
  }catch(e){}};}
try{const T={"Bienvenida a Navarra":["Ongi etorri Nafarroara","Welcome to Navarre","Bienvenue en Navarre"],
  "Un saludo en el Inicio cuando vuelves a Navarra. Solo si ya has dado permiso de ubicación a la app; no se guarda dónde estás.":
   ["Agur bat Hasieran Nafarroara itzultzen zarenean. Aplikazioari kokapen-baimena eman badiozu bakarrik; ez da gordetzen non zauden.",
    "A greeting on the Home screen when you come back to Navarre. Only if you have already given the app location permission; where you are is never saved.",
    "Un petit mot sur l’Accueil quand tu reviens en Navarre. Seulement si tu as déjà donné l’accès à la position à l’app ; on ne garde pas où tu es."]};
  Object.entries(T).forEach(([k,[eu,en,fr]])=>{I18N.eu[k]=eu;I18N.en[k]=en;I18N.fr[k]=fr;});}catch(e){}
})();
