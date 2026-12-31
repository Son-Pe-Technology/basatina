/* =====================================================================
   🥂 VÍDEO DE AÑO NUEVO (31 dic. 2026, lo pidió Pedro): tarjeta en el Inicio con la felicitación de Pedro y Sonia.
   - Sale el 31 de diciembre y el 1 de enero, y se quita sola a medianoche del 1. Con × se cierra antes.
   - El vídeo (docs/video/feliz-2027.mp4, unos 6 MB) se pide a basatina.es solo al tocar la tarjeta: no gasta datos antes.
   - Para otro año: cambiar DIAS, el vídeo, la foto y los textos. Para probarla otro día: localStorage.bnaFeliz='1'.
   ===================================================================== */
(function(){
const DIAS=['2026-12-31','2027-01-01'],VIDEO='https://basatina.es/video/feliz-2027.mp4';
const toca=()=>{try{if(localStorage.getItem('bnaFeliz')==='1')return true;}catch(e){}
  const d=new Date();return DIAS.includes(d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0'));};
let cerrada=false;try{cerrada=localStorage.getItem('fzCerrada')==='2027';}catch(e){}
if(!toca()||cerrada)return;
const S=document.getElementById('t-mtiempo');if(!S)return;

const st=document.createElement('style');st.textContent=`
.fzC{position:relative;margin:10px 0 12px;border-radius:20px;overflow:hidden;box-shadow:0 6px 18px rgba(20,40,50,.3)}
.fzC .fa{position:relative;display:flex;align-items:flex-end;width:100%;min-height:210px;border:0;padding:16px;margin:0;color:#fff;font:inherit;text-align:left;cursor:pointer;box-sizing:border-box;
  background:linear-gradient(180deg,rgba(8,22,32,.1) 20%,rgba(8,22,32,.86)),#20343f url(foto-feliz-2027.webp) center/cover no-repeat}
.fzC .fp{position:absolute;left:50%;top:40%;width:66px;height:66px;margin:-33px 0 0 -33px;border-radius:50%;background:rgba(255,255,255,.94);box-shadow:0 3px 14px rgba(0,0,0,.4)}
.fzC .fp:after{content:"";position:absolute;left:26px;top:20px;border-left:21px solid #1f5a22;border-top:13px solid transparent;border-bottom:13px solid transparent}
.fzC b{display:block;font-family:Montserrat,system-ui,sans-serif;font-weight:900;font-size:22px;line-height:1.2;color:#ffd23f}
.fzC .ft{display:block;font-size:15.5px;line-height:1.4;margin-top:4px;color:#fff}
.fzX{position:absolute;top:8px;right:8px;width:44px;height:44px;padding:0;border:0;border-radius:50%;background:rgba(255,255,255,.94);color:#22313a;font-size:24px;line-height:44px;text-align:center;box-shadow:0 1px 5px rgba(0,0,0,.35);cursor:pointer}
.fzV{position:fixed;inset:0;z-index:9000;background:#000;display:flex;align-items:center;justify-content:center}
.fzV video{width:100%;height:100%;object-fit:contain;background:#000}
.fzV .fzX{top:calc(12px + env(safe-area-inset-top));right:12px;z-index:2}
.fzV p{position:absolute;left:24px;right:24px;top:50%;margin:0;transform:translateY(-50%);color:#fff;font-size:17px;line-height:1.5;text-align:center}`;
document.head.appendChild(st);

const el=document.createElement('div');el.className='fzC';el.id='fzCard';
el.innerHTML=`<button class="fa" type="button" aria-label="Ver el vídeo de Año Nuevo de Pedro y Sonia"><span class="fp" aria-hidden="true"></span><span><b>¡Feliz 2027! Urte berri on!</b><span class="ft">Pedro y Sonia os felicitan el año. Vídeo de 38 segundos, con sonido.</span></span></button><button class="fzX" type="button" aria-label="Cerrar">×</button>`;
S.prepend(el);
el.querySelector('.fzX').onclick=()=>{el.remove();try{localStorage.setItem('fzCerrada','2027');}catch(e){}};
el.querySelector('.fa').onclick=abre;
// otras tarjetas se ponen arriba después: esta sube, pero deja delante cumpleaños y comunicados del equipo
let n=0;const sube=setInterval(()=>{if(!el.isConnected||++n>8){clearInterval(sube);return;}
  const L=S.querySelectorAll(':scope>.znC,:scope>.cmC'),u=L[L.length-1];if((u?u.nextElementSibling:S.firstElementChild)!==el){if(u)u.after(el);else S.prepend(el);}},700);

let F=null;
function abre(){if(F)return;F=document.createElement('div');F.className='fzV';F.setAttribute('role','dialog');F.setAttribute('aria-modal','true');F.setAttribute('aria-label','Vídeo de Año Nuevo');
  F.innerHTML='<video controls playsinline preload="auto"></video><button class="fzX" type="button" aria-label="Cerrar">×</button>';
  const v=F.querySelector('video');
  v.onerror=()=>{if(!F)return;v.remove();const p=document.createElement('p');p.textContent='No se ha podido cargar el vídeo. Comprueba la conexión y vuelve a intentarlo.';F.appendChild(p);};
  v.onended=()=>{if(F)cierra();};
  v.src=VIDEO;document.body.appendChild(F);F.querySelector('.fzX').onclick=cierra;F.querySelector('.fzX').focus({preventScroll:true});
  const pl=v.play();if(pl&&pl.catch)pl.catch(()=>{});   // si el móvil no deja arrancarlo solo, quedan los mandos
  try{history.pushState(Object.assign({},history.state,{fz:1}),'');}catch(e){}}
function quita(){if(F){const v=F.querySelector('video');if(v){v.onerror=null;v.pause();v.removeAttribute('src');v.load();}F.remove();F=null;}}
function cierra(){if(history.state&&history.state.fz)history.back();else quita();}
addEventListener('popstate',quita);   // botón «atrás» del móvil
document.addEventListener('keydown',e=>{if(F&&e.key==='Escape')cierra();});
const vig=setInterval(()=>{if(!toca()){el.remove();clearInterval(vig);}},20000);
})();
