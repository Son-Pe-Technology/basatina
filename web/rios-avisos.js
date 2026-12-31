/* =====================================================================
   🌊 AVISOS DE CRECIDA DE TODOS LOS RÍOS (21 dic. 2026, lo pidió Pedro) — necesita la app 6.7 / código 47
   - Los manda el servidor de casa (raspberry/rios/rios_avisos.py) cada 10 minutos con los umbrales oficiales de
     la Confederación: 🟡🟠🔴 aviso amarillo, naranja o rojo · 📈 sube rápido · 🟢 vuelve a la normalidad.
   - Cada uno marca en Ajustes los ríos que le interesan (CFG.rios; de serie, el Arga). Se mandan a Android con
     AndroidNet.setRios, que apunta el móvil a los temas de Firebase «rio_<río>» (RiosPush.java).
   - Con la app vieja (sin setRios) se queda todo como antes: aviso del Arga en Burlada calculado por el móvil.
   ===================================================================== */
(function(){
const RA_RIOS=[['arga','Arga','y afluentes (Ulzama, Arakil, Elorz…)'],['irati','Irati','con Urrobi, Erro, Areta y Salazar'],
  ['aragon','Aragón','con el Esca y el Cidacos'],['ega','Ega','con el Urederra'],['ebro','Ebro','en Navarra, con Queiles y Alhama'],
  ['bidasoa','Bidasoa','con el Baztan y el Urumea']];
const nat=()=>typeof APP!=='undefined'&&APP&&window.AndroidNet&&typeof window.AndroidNet.setRios==='function';
const lista=()=>Array.isArray(CFG.rios)?CFG.rios:['arga'];
function manda(){try{if(nat())window.AndroidNet.setRios(JSON.stringify(lista()));}catch(e){}}
// al abrir la app, vuelve a mandar la elección (por si Android la perdió)
setTimeout(manda,3500);

if(typeof ajustesRender==='function'){const _aj=ajustesRender;window.ajustesRender=ajustesRender=function(){_aj.apply(this,arguments);
  const am=document.getElementById('ajAma');if(!am)return;const card=am.closest('.card');if(!card||card.querySelector('#raRios'))return;
  if(!nat()){am.closest('.st').insertAdjacentHTML('beforebegin','<div class="note" style="margin:6px 0">🌊 Los avisos de todos los ríos, con los niveles oficiales, llegan con la app actualizada (versión 6.7 o más).</div>');return;}
  // la nota vieja («…te avisa si el Arga en Burlada:») y las cifras a mano ya no hacen falta
  card.querySelectorAll('.note').forEach(n=>{if(/Arga en Burlada/.test(n.textContent))n.style.display='none';});
  ['ajAma','ajRoj','ajSub'].forEach(id=>{const i=document.getElementById(id);const r=i&&i.closest('.st');if(r)r.style.display='none';});
  const on=new Set(lista());
  const h=`<div id="raRios" style="margin-top:8px"><b>🌊 Crecidas de los ríos</b>
    <div class="note">Te avisamos en cuanto un río que marques pasa a aviso amarillo, naranja o rojo (los niveles oficiales de la Confederación), cuando sube rápido y cuando vuelve a la normalidad. Llega aunque tengas la app cerrada.</div>
    ${RA_RIOS.map(([k,n,d])=>`<label style="display:flex;gap:8px;align-items:flex-start;margin-top:8px"><input type="checkbox" data-ra="${k}" ${on.has(k)?'checked':''} style="margin-top:3px"><span><b>${n}</b> <span class="note">${d}</span></span></label>`).join('')}
    <div class="note" style="margin-top:6px">⚠️ Ante el riesgo, haz caso siempre a los avisos oficiales (112).</div></div>`;
  const seg=card.querySelector('.seg');if(seg)seg.insertAdjacentHTML('afterend',h);else am.closest('.st').insertAdjacentHTML('beforebegin',h);
  const caja=card.querySelector('#raRios');   // ajustes-grupos.js la cambia de tarjeta: se mira siempre dentro de la caja, no de la tarjeta
  caja.querySelectorAll('[data-ra]').forEach(c=>c.onchange=()=>{
    CFG.rios=[...caja.querySelectorAll('[data-ra]')].filter(x=>x.checked).map(x=>x.dataset.ra);cfgSave();manda();});};}
})();
