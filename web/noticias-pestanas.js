/* =====================================================================
   📑 PESTAÑAS EN NOTICIAS (4 dic. 2026, lo pidió Pedro: «que tengan las pestañas
   para seleccionar deportes, cultura, accidentes…»)
   - Una fila de pestañas arriba del todo de Noticias: Todo, Navarra, Deportes, Cultura,
     Sucesos (accidentes, incendios, rescates…), Economía… y Curiosas.
   - Cada pestaña filtra a la vez las «Noticias de BasatiNA» (ia-noticias.js, campo «cat»)
     y los «Titulares de Navarra» (temas.js, campo «c»). Solo salen las pestañas que tienen algo.
   - «Curiosas» enseña solo el recuadro de noticias curiosas (mejoras-sonia.js, #msCur).
   - Se carga después de ia-noticias.js e inicio-vivo.js. Usa window.iaPinta y window.nwSetCat.
   - La pestaña elegida se recuerda en el móvil (npCat) para la próxima vez.
   ===================================================================== */
(function(){
const $=id=>document.getElementById(id);
const sec=$('t-noticias');if(!sec)return;
// orden de las pestañas; las categorías de la IA y de los titulares se juntan aquí
const NP_ORDEN=['Todo','Navarra','Deportes','Cultura','Sucesos','Economía','Sociedad','Medio ambiente','Salud','Educación','El tiempo','Navarros por el mundo','Curiosas'];
// «Navarra» también recoge lo de Pamplona (la IA a veces pone «Pamplona» como categoría)
window.npEs=(c,tab)=>tab==='Navarra'?(c==='Navarra'||c==='Pamplona'):c===tab;
let cat='Todo';try{cat=localStorage.getItem('npCat')||'Todo';}catch(e){}
window.npCat=cat;

const st=document.createElement('style');st.textContent=`
#npTabs{padding:10px 12px}
#npTabs .tmChips{margin:0;padding:0}
#t-noticias.npSoloCur #iaPub,#t-noticias.npSoloCur .npTit,#t-noticias.npSoloCur #nwL,#t-noticias.npSoloCur #nwT{display:none!important}
#t-noticias.npFiltro #msCur{display:none!important}
#nwC{display:none!important}`;
document.head.appendChild(st);

function sitio(){if($('npTabs'))return $('npTabs');
  const ref=$('iaPub')||($('nwC')&&$('nwC').closest('.card'));if(!ref)return null;
  ref.insertAdjacentHTML('beforebegin','<div class="card noFB" id="npTabs"><div class="tmChips" id="npC"></div></div>');
  const tc=$('nwC')&&$('nwC').closest('.card');if(tc)tc.classList.add('npTit');
  return $('npTabs');}

async function hay(){const H=new Set(['Todo','Curiosas']);
  try{const A=await jsLoad('noticias/ia_publicadas.json',{items:[]});(A.items||[]).forEach(x=>x.cat&&H.add(x.cat==='Pamplona'?'Navarra':x.cat));}catch(e){}
  try{const B=await jsLoad('noticias/noticias.json',{items:[]});(B.items||[]).forEach(x=>x.c&&H.add(x.c));}catch(e){}
  if(!H.has(cat))H.add(cat);return H;}

function aplica(){window.npCat=cat;try{localStorage.setItem('npCat',cat);}catch(e){}
  sec.classList.toggle('npSoloCur',cat==='Curiosas');
  sec.classList.toggle('npFiltro',cat!=='Todo'&&cat!=='Curiosas');
  if(cat==='Curiosas'){const c=$('msCur');if(c){c.classList.add('abierto');if(window.cuRender)cuRender(true);}}
  else{if(window.nwSetCat)nwSetCat(cat);if(window.iaPinta)iaPinta();}}

async function pinta(){if(!sitio())return;const H=await hay();
  const L=NP_ORDEN.filter(c=>H.has(c)).concat([...H].filter(c=>!NP_ORDEN.includes(c)));
  if(!L.includes(cat))cat='Todo';
  const box=$('npC');
  box.innerHTML=L.map(c=>`<button class="${c===cat?'on':''}" data-c="${c}"><span>${c}</span></button>`).join('');
  box.querySelectorAll('button').forEach(b=>b.onclick=()=>{cat=b.dataset.c;
    box.querySelectorAll('button').forEach(x=>x.classList.toggle('on',x===b));aplica();});
  aplica();}

// después de que ia-noticias.js y temas.js hayan pintado lo suyo
const _s=showTab;showTab=function(t){_s.apply(this,arguments);if(t==='noticias')setTimeout(pinta,120);};
})();
