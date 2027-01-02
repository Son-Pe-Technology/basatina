/* =====================================================================
   👵👴 MODO AITONA ETA AMONAK (5 dic. 2026, lo pidió Pedro): BasatiNA fácil para la gente mayor.
   Un solo interruptor arriba del todo de Ajustes (se guarda en el móvil: localStorage bnaAitona = '1').
   Al activarlo:
   1. Letra más grande en toda la app: en la app de Android, zoom de texto al 150 % (AndroidNet.setTextZoom);
      en la web, la página entera un 20 % más grande. Al quitarlo vuelve el tamaño que hubiera en «Tamaño de letra».
   2. Más contraste: textos grises → casi negros; letra de las notas más gruesa.
   3. Botones más grandes y separados, para no tocar el de al lado.
   4. Inicio más sencillo: se quitan los titulares que corren, el mapa con pestañas, la noticia curiosa, la semana
      en Navarra y el carrusel «Ahora en Navarra» (cosas que se mueven o son liosas). Quedan el tiempo, las noticias,
      Historia de un Reyno, «Tal día como hoy», la palabra y el refrán.
   5. 🔊 Leer en voz alta: botón «Escuchar el tiempo» en el Inicio y «Escuchar la noticia» en el lector de noticias
      (este último sale siempre, también sin el modo). Usa la voz del móvil (AndroidVoz.habla, la misma del GPS)
      y, en la web, la del navegador (speechSynthesis).
   Se carga casi al final (antes de contador.js). Envuelve cfgApply y ajustesRender de index.html.
   ===================================================================== */
(function(){
const $=id=>document.getElementById(id);
const on=()=>{try{return localStorage.getItem('bnaAitona')==='1';}catch(e){return false;}};
const APPN=()=>typeof APP!=='undefined'&&APP&&window.AndroidNet&&window.AndroidNet.setTextZoom;

const st=document.createElement('style');st.textContent=`
/* 1 · letra (en la web; en la app lo hace el zoom de texto del móvil) */
html.aitWeb body.aitona{zoom:1.2}
/* 2 · contraste */
body.aitona .note,body.aitona small,body.aitona .s,body.aitona .iaM,body.aitona .iaEx,body.aitona .inM{color:#1d1f1e!important;font-weight:600}
body.aitona .card{border-width:2px}
/* 3 · botones grandes y separados */
body.aitona .btn,body.aitona .seg button,body.aitona .tmChips button,body.aitona .row>button{min-height:48px!important;padding:11px 16px!important;font-weight:800!important}
body.aitona .seg,body.aitona .row,body.aitona .tmChips{gap:10px!important}
body.aitona #bnaBottom button,body.aitona .bnaNav button{min-height:56px}
/* 4 · Inicio sencillo */
body.aitona #nwTk,body.aitona #mtBox,body.aitona #cuCard,body.aitona #seHome,body.aitona #bnaHome .bnaH,body.aitona #bnaHome .anWrap{display:none!important}
/* 5 · leer en voz alta */
.aitVoz{display:flex;align-items:center;justify-content:center;gap:8px;width:100%;margin:10px 0 2px;padding:12px;border-radius:14px;border:2px solid #3d7031;
 background:#f1f7ee;color:#24461d;font:inherit;font-weight:800;font-size:16px;cursor:pointer}
.aitVoz.hablando{background:#3d7031;color:#fff}
#aitCard .seg button{flex:1}
#aitCard .aitTit{display:flex;align-items:center;gap:10px}
#aitCard .aitTit span{font-size:30px;line-height:1}`;
document.head.appendChild(st);

/* ---------- voz ---------- */
let HABLA=false;
function calla(){HABLA=false;try{window.speechSynthesis&&speechSynthesis.cancel();}catch(e){}
  try{if(window.AndroidVoz&&AndroidVoz.habla)AndroidVoz.habla(' ');}catch(e){}
  document.querySelectorAll('.aitVoz.hablando').forEach(b=>{b.classList.remove('hablando');b.innerHTML=b.dataset.txt;});}
function habla(t,btn){if(HABLA){calla();return;}
  t=String(t||'').replace(/\s+/g,' ').trim().slice(0,3900);if(!t)return;
  HABLA=true;if(btn){btn.classList.add('hablando');btn.innerHTML='⏹️ Parar';}
  const fin=()=>{if(btn&&btn.classList.contains('hablando'))calla();};
  try{if(window.AndroidVoz&&AndroidVoz.habla){AndroidVoz.habla(t);setTimeout(fin,Math.max(4000,t.length*75));return;}}catch(e){}
  try{if(window.speechSynthesis){speechSynthesis.cancel();const u=new SpeechSynthesisUtterance(t);u.lang='es-ES';u.rate=.95;u.onend=fin;u.onerror=fin;speechSynthesis.speak(u);return;}}catch(e){}
  HABLA=false;if(btn){btn.classList.remove('hablando');btn.innerHTML=btn.dataset.txt;}
  try{toast('Este móvil no puede leer en voz alta');}catch(e){}}
window.bnHabla=habla;
const boton=(txt,fn)=>{const b=document.createElement('button');b.type='button';b.className='aitVoz';b.dataset.txt=txt;b.innerHTML=txt;b.onclick=e=>{e.stopPropagation();fn(b);};return b;};

/* 🔊 en el lector de noticias (ia-noticias.js crea #iaLec al abrir una noticia): siempre */
new MutationObserver(()=>{const L=$('iaLec');if(!L||L.querySelector('.aitVoz'))return;
  const h=L.querySelector('h1'),tx=L.querySelector('.lcTx');if(!h||!tx)return;
  h.insertAdjacentElement('afterend',boton('🔊 Escuchar la noticia',b=>habla(h.innerText+'. '+tx.innerText,b)));
}).observe(document.body,{childList:true});
// al cerrar el lector o cambiar de pantalla, se calla
window.addEventListener('popstate',()=>{if(HABLA)calla();});

/* 🔊 «Escuchar el tiempo» en el Inicio: solo con el modo */
function vozTiempo(){const pv=$('pvBox');if(!pv)return;let b=$('aitVozT');
  if(!on()){if(b)b.remove();return;}
  if(!b){b=boton('🔊 Escuchar el tiempo',x=>habla(pv.innerText.replace(/[▾›⤢]/g,' '),x));b.id='aitVozT';pv.insertAdjacentElement('afterend',b);}}

/* ---------- aplicar ---------- */
function aplica(){const a=on();document.body.classList.toggle('aitona',a);
  document.documentElement.classList.toggle('aitWeb',a&&!APPN());
  try{if(APPN())window.AndroidNet.setTextZoom(a?150:(+(typeof CFG!=='undefined'&&CFG.letra)||100));}catch(e){}
  vozTiempo();}
// 12 dic. 2026: al quitar el modo se guarda '0' (no se borra), y se apunta también en la copia nativa
// (AndroidNet.setPref). Antes se borraba solo de localStorage y, al volver a abrir la app, la copia
// de seguridad de index.html (BN_COPIA) lo recuperaba con el '1' viejo: el modo volvía a encenderse solo.
window.bnAitona={on,pon:v=>{const x=v?'1':'0';try{localStorage.setItem('bnaAitona',x);}catch(e){}
  try{if(window.AndroidNet&&typeof AndroidNet.setPref==='function')AndroidNet.setPref('bnaAitona',x);}catch(e){}aplica();}};

// cfgApply (index.html) vuelve a poner el zoom de «Tamaño de letra»: después, el del modo
try{const _ca=cfgApply;cfgApply=function(){const r=_ca.apply(this,arguments);aplica();return r;};}catch(e){}

/* ---------- interruptor en Ajustes, arriba del todo ---------- */
function tarjeta(){const el=$('ajBody');if(!el||$('aitCard'))return;const a=on();
  el.insertAdjacentHTML('afterbegin',`<div class="card" id="aitCard"><div class="aitTit"><span>👵👴</span><b>Modo Aitona eta Amonak</b></div>
   <div class="note" style="margin:6px 0 8px">BasatiNA más fácil: letra más grande, más contraste, botones grandes, un Inicio más sencillo y un botón para escuchar el tiempo y las noticias en voz alta.</div>
   <div class="seg"><button class="btn${a?' on':''}" data-ait="1">Activado</button><button class="btn${a?'':' on'}" data-ait="0">Desactivado</button></div></div>`);
  $('aitCard').querySelectorAll('[data-ait]').forEach(b=>b.onclick=()=>{window.bnAitona.pon(b.dataset.ait==='1');
    $('aitCard').querySelectorAll('[data-ait]').forEach(x=>x.classList.toggle('on',x===b));
    try{toast(b.dataset.ait==='1'?'👵👴 Modo Aitona eta Amonak activado':'Modo Aitona eta Amonak desactivado');}catch(e){}});}
try{const _ar=ajustesRender;ajustesRender=function(){const r=_ar.apply(this,arguments);tarjeta();return r;};}catch(e){}

// al cambiar de pantalla, se calla; al volver al Inicio, el botón del tiempo
try{const _s=showTab;showTab=function(t){if(HABLA)calla();const r=_s.apply(this,arguments);if(t==='mtiempo')setTimeout(vozTiempo,300);if(t==='ajustes')setTimeout(tarjeta,50);return r;};}catch(e){}
aplica();setTimeout(aplica,2500);
})();
