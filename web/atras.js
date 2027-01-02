/* =====================================================================
   ◀ BOTÓN «ATRÁS» DEL MÓVIL (24 nov. 2026, lo pidió Pedro)
   El botón o el gesto «atrás» del móvil ya no depende del historial de la WebView
   (que a veces se saltaba pasos o cerraba la app). Ahora la app Android pregunta a la
   página con basatinaAtras() y la página decide, en este orden:
     1. Si hay una ventana abierta encima (foto, aviso, idioma, cuenta…), la cierra.
     2. Si el menú está abierto: si hay una carpeta desplegada, la pliega; si no, cierra el menú.
        (8 dic. 2026) Si la pantalla se abrió desde una carpeta del menú, al salir de ella con «atrás»
        vuelve a abrir el menú con esa carpeta desplegada, en vez de quedarse en la pantalla de antes.
     3. Si dentro de la pantalla hay una ficha abierta con botón «‹ Volver» (ruta, localidad,
        árbol…), pulsa ese botón.
     4. Si no, vuelve a la pantalla anterior.
     5. Si no hay pantalla anterior y no estás en el Inicio, va al Inicio.
     6. En el Inicio, sin nada abierto, devuelve false y la app se va al fondo (como siempre).
   Necesita la APK 36 (5.6) o posterior. Con APKs viejas sigue funcionando el historial de antes.
   ===================================================================== */
(function(){
const HOME='mtiempo';
const STK=[];            // pantallas anteriores
let MV=null;             // 8 dic. 2026: {g: carpeta del menú, f: familia} de la pantalla que se abrió desde el menú
const raiz=t=>((window.M6_FAM_DE||{})[t])||t;   // las pestañas de una familia (El tiempo: Ahora, Radar, Satélite…) cuentan como una
let cur=(typeof NAVCUR!=='undefined'&&NAVCUR)||null,POP=false;
const vis=el=>{if(!el||!el.isConnected)return false;const cs=getComputedStyle(el);
  return cs.display!=='none'&&cs.visibility!=='hidden'&&(el.offsetWidth>0||el.offsetHeight>0);};

// apuntar cada pantalla que se abre
const _st=showTab;
showTab=function(t){
  const prev=cur,vuelta=POP||(typeof NAVPOP!=='undefined'&&NAVPOP);
  const r=_st.apply(this,arguments);
  if(!vuelta&&MV&&raiz(t)!==MV.f)MV=null;             // se fue a otra cosa sin pasar por el menú
  if(vuelta){if(STK[STK.length-1]===t)STK.pop();}
  else if(t===HOME)STK.length=0;                       // al Inicio: desde ahí «atrás» sale
  else if(prev&&t!==prev){STK.push(prev);if(STK.length>40)STK.shift();}
  cur=t;return r;
};

// 1. ventanas encima de la pantalla
const VENTANAS='#ffFicha,#foBox,#grBox,#pinBox,#bnaAccBox,#nvLang,#nvDl,#bnaOfiModal,.nvMu';
const CERRAR=/^(✕|×|✖|❌|x|cerrar|ahora no|no, gracias|cancelar|entendido|aceptar|vale|ok|volver|‹|◀)/i;
function cierraVentana(){
  const vs=[...document.querySelectorAll(VENTANAS)].filter(vis);
  if(!vs.length)return false;
  const o=vs[vs.length-1];
  if(o.id==='pinBox'&&typeof pinClose==='function'){pinClose();return true;}
  const b=[...o.querySelectorAll('button')].filter(vis).find(x=>CERRAR.test(x.textContent.trim()));
  if(b){b.click();if(!vis(o))return true;}
  o.dispatchEvent(new MouseEvent('click',{bubbles:true}));   // muchas se cierran tocando el fondo
  if(!vis(o))return true;
  if(o.id==='foBox'||o.id==='grBox'||o.id==='pinBox')o.style.display='none';else o.remove();
  return true;
}

// 3. fichas dentro de la pantalla con su botón «‹ Volver»
// Solo cuenta como «volver» una flecha CON texto detrás («‹ Volver», «‹ Todas las localidades»…).
// Una flecha sola («‹», «◀») es pasar de mes, de foto o mover en un juego: NO se pulsa
// (25 nov. 2026: en Cartelera/Agenda, «atrás» cambiaba el mes del calendario).
// 8 dic. 2026: además, solo palabras de «volver» de verdad: en Satélite, «‹ Día antes» (foto del día) se tomaba por volver
// y el botón atrás iba pasando días en vez de salir.
const VOLVER=/^(‹|◀|←|⬅)\s*(volver|atrás|todas|todos|zonas|mi diario|back|itzuli|retour)/iu;
function volverDentro(){
  const rv=document.getElementById('ruVolver');
  if(vis(rv)){rv.click();return true;}
  const secs=[...document.querySelectorAll('section[id^="t-"]')].filter(vis);
  for(const s of secs){
    const b=[...s.querySelectorAll('button')].find(x=>vis(x)&&(VOLVER.test(x.textContent.trim())||/(Volver|Back)$/.test(x.id||'')));
    if(b){b.click();return true;}
  }
  return false;
}

function ir(t){POP=true;try{showTab(t);}finally{POP=false;}
  try{history.replaceState({t},'');}catch(e){}
  if(typeof NAVCUR!=='undefined')try{NAVCUR=t;}catch(e){}
  try{window.scrollTo(0,0);}catch(e){}}

// apuntar desde qué carpeta del menú se abre cada pantalla (antes de que el botón cierre el menú)
document.addEventListener('click',e=>{try{const b=e.target.closest&&e.target.closest('#drawer .dsub[data-m6s] button[data-t]');
  if(b)MV={g:b.closest('.dsub').dataset.m6s,f:raiz(b.dataset.t)};}catch(x){}},true);

window.basatinaAtras=function(){
  try{
    if(document.getElementById('ciOv'))return false;          // «en obras»: nada que hacer
    if(cierraVentana())return true;
    const dr=document.getElementById('drawer');
    if(dr&&dr.classList.contains('on')){
      const g=dr.querySelector('.dgroup.open');if(g){g.classList.remove('open');return true;}   // primero pliega la carpeta
      menu(false);return true;}
    if(volverDentro())return true;
    // ¿a dónde iría ahora?
    while(STK.length&&(!STK[STK.length-1]||STK[STK.length-1]===cur))STK.pop();
    const sig=STK.length?STK[STK.length-1]:(cur&&cur!==HOME?HOME:null);
    // si esta pantalla se abrió desde una carpeta del menú y ahora se sale de ella → al menú, con la carpeta abierta
    if(MV&&cur&&raiz(cur)===MV.f&&(!sig||raiz(sig)!==MV.f)){
      const g=MV.g;MV=null;
      if(sig){if(STK.length)STK.pop();ir(sig);}
      try{menu(true);}catch(e){}
      const abre=()=>{try{dr.querySelectorAll('.dgroup').forEach(x=>x.classList.toggle('open',x.dataset.m6===g));
        const gg=[...dr.querySelectorAll('.dgroup')].find(x=>x.dataset.m6===g);if(gg)gg.scrollIntoView({block:'nearest'});}catch(e){}};
      abre();setTimeout(abre,80);setTimeout(abre,300);   // el menú repinta al abrirse y pliega las carpetas
      return true;}
    if(sig){if(STK.length)STK.pop();ir(sig);return true;}
    return false;
  }catch(e){return false;}
};
})();
