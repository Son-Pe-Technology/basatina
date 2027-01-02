/* =====================================================================
   🏞️ TARJETA DEL TIEMPO CON FOTO 3D DE TU ZONA (7 dic. 2026, PRUEBA)
   Pedro: «que la tarjeta del tiempo del Inicio tenga una imagen como la del tiempo en 3D, con la ubicación».
   De momento es solo una PRUEBA para los administradores: en «El tiempo en 3D» → «📸 Probar en el Inicio» se
   saca una foto de la vista (sin nubes ni lluvia) y se guarda en ESTE móvil (localStorage «bnTarjeta3d»).
   Si existe, la tarjeta «Navarra viva» (pvBox, index.html) pone esa foto en lugar de las sierras dibujadas.
   El cielo, el sol o la luna, las nubes, la lluvia, la niebla y la luz de cada hora siguen saliendo como siempre,
   y la foto se oscurece de noche, se dora al amanecer y al atardecer y se apaga con el cielo cubierto.
   «Quitar del Inicio» (en la misma pantalla 3D) la borra y la tarjeta vuelve a ser la de siempre.
   Nadie más lo ve hasta que se decida ponerlo para todos (entonces la foto se sacaría sola, ver COMO_CONTINUAR).
   ===================================================================== */
(function(){
/* 8 dic. 2026 (Pedro): «que mantenga el dibujo, la imagen desde el radar queda fea» → prueba descartada.
   Se borra la foto guardada en el móvil y no se hace nada más (la tarjeta queda con su dibujo de siempre). */
try{localStorage.removeItem('bnTarjeta3d');}catch(e){}
window.tarjeta3d=function(){};
if(true)return;
const css=document.createElement('style');
css.textContent=`#pvBox .pv3dF{position:absolute;inset:0;z-index:3;pointer-events:none;background-position:center 62%;background-size:cover;
  -webkit-mask-image:linear-gradient(180deg,transparent 0%,rgba(0,0,0,.35) 22%,#000 46%);mask-image:linear-gradient(180deg,transparent 0%,rgba(0,0,0,.35) 22%,#000 46%);
  transition:filter 1.5s}
#pvBox.pv3d svg.pvMts{display:none}
#pvBox.pv3d .pvSun{transform:translateY(-28px)}   /* en la foto el horizonte queda más alto que en el dibujo */
#pvBox.pv3d .pvMist{z-index:4}
#pvBox.pv3d .pvTxt{text-shadow:0 1px 3px rgba(0,0,0,.55),0 1px 14px rgba(0,0,0,.35)}`;
document.head.appendChild(css);

const lee=()=>{try{const j=JSON.parse(localStorage.getItem('bnTarjeta3d')||'null');return j&&j.img?j:null;}catch(e){return null;}};

// la luz de la foto según la hora y el tiempo (los mismos datos con los que index.html pinta el cielo: PVfx)
function luz(){const f=window.PVfx||(typeof PVfx!=='undefined'?PVfx:null);if(!f)return '';
  const gris={cubierto:'saturate(.75) brightness(.85)',lluvia:'saturate(.65) brightness(.75)',tormenta:'saturate(.55) brightness(.6)',
    niebla:'saturate(.5) contrast(.65) brightness(1.08)',nieve:'saturate(.6) brightness(.95)'}[f.k]||'';
  const hora={noche:'brightness(.32) saturate(.5) hue-rotate(10deg)',alba:'brightness(.82) sepia(.3)',ocaso:'brightness(.78) sepia(.35) saturate(1.1)'}[f.ph]||'';
  return (hora+' '+gris).trim()||'none';}

function pon(){const B=document.getElementById('pvBox');if(!B)return;const j=lee();let F=B.querySelector('.pv3dF');
  if(!j){B.classList.remove('pv3d');if(F)F.remove();return;}
  if(!F){F=document.createElement('div');F.className='pv3dF';const sv=B.querySelector('svg.pvMts');B.insertBefore(F,sv||null);}
  F.style.backgroundImage=`url("${j.img}")`;F.style.filter=luz();B.classList.add('pv3d');}
window.tarjeta3d=pon;

// cada vez que index.html pinta la tarjeta (al cargar, al cambiar el tiempo o la hora), se repone la foto y su luz
if(typeof pvPaint==='function'){const _p=pvPaint;window.pvPaint=pvPaint=function(){const r=_p.apply(this,arguments);try{pon();}catch(e){}return r;};}
try{pon();}catch(e){}
})();
