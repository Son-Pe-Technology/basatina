/* =====================================================================
   📰 CARPETA «HOY»: «NOTICIAS BASATINA» Y «TITULARES DE OTROS MEDIOS» (8 dic. 2026, lo pidió Pedro)
   - «Noticias» pasa a llamarse «Noticias BasatiNA» y solo lleva las noticias de BasatiNA, todas seguidas por orden
     de publicación (las de los últimos 5 días; ver ia-noticias.js). Sin pestañas por temas, sin titulares de los
     medios y sin «Noticias curiosas». En la cabecera, sin el texto «Pueblos y ciudades de Navarra».
   - Pantalla nueva «Titulares de otros medios» (titulares): la lista de titulares de los medios que antes estaba
     dentro de Noticias (temas.js: #nwL, filtros #nwC y #nwF). Tocar un titular abre la web del medio.
   - En el menú (menu6.js), la carpeta «Hoy» queda con estas dos (fuera «Inicio» y «Qué hay cerca», que ya
     están en la barra de abajo).
   Se carga antes de menu6.js, para que el menú encuentre la pantalla nueva.
   ===================================================================== */
(function(){
const $=id=>document.getElementById(id);
const N=$('t-noticias');if(!N||typeof svSec!=='function')return;

// 0 · el bloque de las noticias de BasatiNA (y el de los borradores) se queda en Noticias: ia-noticias.js lo crea
//     junto a la tarjeta de los titulares si no existe, y esa tarjeta se va a la otra pantalla
if(!$('iaPub')){const ref=$('nwC')&&$('nwC').closest('.card');const h='<div class="card" id="iaPub" style="display:none"></div><div class="card tech" id="iaAdm"><b>🤖 Borradores de la IA</b><div class="note">Cargando…</div></div>';
  if(ref&&ref.parentNode===N)ref.insertAdjacentHTML('beforebegin',h);else N.insertAdjacentHTML('beforeend',h);}
// 1 · pantalla nueva con los titulares de los medios
const S=svSec('titulares','');   // 9 dic. 2026 (Sonia): sin la tarjeta de explicación aparte (salía dos veces); va en la tarjeta de los filtros
const tit=($('nwC')&&$('nwC').closest('.card'))||N.querySelector('.npTit');   // la tarjeta de los filtros de los titulares
[tit,$('nwL'),$('nwT')].forEach(e=>{if(e)S.appendChild(e);});
if(tit){const b=tit.querySelector('b');if(b&&/Titulares de Navarra/.test(b.textContent))b.textContent='📰 Titulares de otros medios';
  const nt=tit.querySelector(':scope>.note');if(nt)nt.innerHTML='Los titulares de los periódicos, radios y webs de Navarra, <b>sin política ni sucesos</b>. Toca uno para leer la noticia completa en la web de su medio.';}
try{TITLES.titulares='📰 Titulares de otros medios';BNL.titulares='Titulares de otros medios';PVS_ESC.titulares='pueblo';}catch(e){}
try{if(window.ICK&&ICK.noticias)ICK.titulares=ICK.noticias;if(window.ICC&&ICC.noticias)ICC.titulares=ICC.noticias;if(window.BNK&&BNK.noticias)BNK.titulares=BNK.noticias;if(window.BNF&&BNF.noticias)BNF.titulares=BNF.noticias;}catch(e){}
if(window.svHook)svHook('titulares',()=>{try{window.nwRender&&window.nwRender();}catch(e){}});   // (nwRender vive en temas.js)

// 2 · «Noticias BasatiNA»: fuera las pestañas por temas y las curiosas
const st=document.createElement('style');st.textContent='#t-noticias #npTabs,#t-noticias #msCur{display:none!important}';document.head.appendChild(st);
try{TITLES.noticias='📰 Noticias BasatiNA';BNL.noticias='Noticias BasatiNA';}catch(e){}

// 3 · cabecera de Noticias BasatiNA sin «Pueblos y ciudades de Navarra»
if(typeof pvsShow==='function'){const _p=pvsShow;pvsShow=function(t){const r=_p.apply(this,arguments);
  if(t==='noticias'||t==='titulares'){try{const sm=document.querySelector('#pvSec .pvsT small');if(sm)sm.remove();}catch(e){}}return r;};}   // 9 dic. 2026: también en Titulares

// 4 · los titulares del Inicio llevan a la pantalla de titulares
document.addEventListener('click',e=>{const tk=e.target.closest&&e.target.closest('#nwTk');if(!tk)return;e.stopPropagation();e.preventDefault();showTab('titulares');},true);
})();
