/* 🔔 6 dic. 2026: si los avisos están encendidos en BasatiNA pero Android tiene bloqueadas sus notificaciones
   (permiso denegado o apagadas en los ajustes del móvil), se avisa arriba de Ajustes con un botón que lleva directo
   a los ajustes de notificaciones de BasatiNA. Necesita la app 6.3 (AndroidNet.notifOk); con una anterior no hace nada. */
(function(){
const N=window.AndroidNet;if(!N||typeof N.notifOk!=='function'||typeof ajustesRender!=='function')return;
function pinta(){const el=document.getElementById('ajBody');if(!el)return;const v=document.getElementById('ntAv');if(v)v.remove();
  let ok=true;try{ok=N.notifOk();}catch(e){}if(ok)return;
  const d=document.createElement('div');d.id='ntAv';d.className='card';d.style.cssText='border:2px solid #d32f2f';
  d.innerHTML='<b>🔕 Android tiene bloqueadas las notificaciones de BasatiNA</b><div class="note">Aunque los avisos estén encendidos aquí, no te llegará ninguno (crecidas, lluvia, terremotos…) hasta que las permitas.</div><div class="row"><button class="btn pri" id="ntGo">Permitir notificaciones</button></div>';
  el.prepend(d);document.getElementById('ntGo').onclick=()=>{try{N.ajustesNotif();}catch(e){}};}
const _ar=ajustesRender;ajustesRender=function(){const r=_ar.apply(this,arguments);try{pinta();}catch(e){}return r;};
// al volver de los ajustes de Android, se comprueba otra vez
document.addEventListener('visibilitychange',()=>{if(!document.hidden)try{pinta();}catch(e){}});
})();
