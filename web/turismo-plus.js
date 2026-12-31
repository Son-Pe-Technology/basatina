/* =====================================================================
   🧺 PUEBLOS Y TURISMO, AÑADIDOS (31 dic. 2026, repaso con Pedro) · se carga después de mejoras-sonia.js y salud-plus.js
   - Mercadillos: aviso si ese día cae en festivo (window.FEST_NA, salud-plus.js).
   - Cocina y Productos de temporada: qué receta toca este mes (TU_MES: nombre de la receta → meses del producto principal, según TP_L de temas.js).
   - Dónde dormir: «¿Cuántos sois?» (plazas del Registro de Turismo; window.DON lo lee doRender en index.html).
   ===================================================================== */
(()=>{'use strict';
const $=i=>document.getElementById(i),E=s=>String(s==null?'':s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const MES=['enero','febrero','marzo','abril','mayo','junio','julio','agosto','septiembre','octubre','noviembre','diciembre'];
const TU_MES={'Menestra de verduras':[4,5],'Pochas a la navarra':[8,9,10],'Cogollos de Tudela con ajos y anchoas':[10,11,12,1,2,3,4],'Alcachofas con jamón':[11,12,1,2,3,4,5],'Borraja con patatas':[10,11,12,1,2,3,4],'Cardo con almendras':[11,12,1,2],'Pimientos del piquillo rellenos de bacalao':[9,10,11],'Melocotón con vino':[7,8,9],'Patxaran casero':[9,10,11]};
const deMes=m=>!window.CO_R?[]:CO_R.map((r,i)=>[r,i]).filter(([r])=>(TU_MES[r[0]]||[]).includes(m));
const st=document.createElement('style');st.textContent=`.tuR{display:flex;width:100%;min-height:48px;align-items:center;justify-content:space-between;gap:10px;margin-top:8px;padding:10px 14px;border-radius:14px;border:1.5px solid #2f7a3a;background:#fff;color:#1f5a29;font:inherit;font-weight:700;text-align:left;cursor:pointer;box-sizing:border-box}.tuR small{font-weight:400;color:#556471;white-space:nowrap}
#suSemana>.note{color:#fff!important;background:rgba(10,24,16,.72);border-radius:14px;padding:10px 14px!important;margin:0 0 10px!important}
#tuF{margin:10px 0;padding:12px 14px;border-radius:14px;background:#fff4d6;color:#4a3500;font-size:15px;line-height:1.45}`;document.head.appendChild(st);
const abre=i=>{showTab('cocina');setTimeout(()=>{coAbre(i);const r=document.querySelector(`#ckList [data-co="${i}"]`);if(r)r.scrollIntoView({block:'start'});},120);};
const lista=m=>deMes(m).map(([r,i])=>`<button type="button" class="tuR" data-tu="${i}"><span>${E(r[0])}</span><small>${E(r[3].replace(/ \(.*/,''))}</small></button>`).join('');
const ata=el=>el.querySelectorAll('[data-tu]').forEach(b=>b.onclick=()=>abre(+b.dataset.tu));
/* cocina: arriba, lo de este mes */
(()=>{const l=$('ckList');if(!l)return;const m=new Date().getMonth()+1,h=lista(m);if(!h)return;const c=document.createElement('div');c.className='card';c.innerHTML=`<b>De temporada en ${MES[m-1]}</b>${h}`;l.before(c);ata(c);})();
/* temporada: qué cocinar con lo de ese mes */
if($('tpL')&&$('tpM')){new MutationObserver(()=>{const L=$('tpL');if(L.querySelector('#tuT'))return;const b=$('tpM').querySelector('.on'),m=b?+b.dataset.m:new Date().getMonth()+1,h=lista(m);if(!h)return;
  L.insertAdjacentHTML('beforeend',`<div class="card" id="tuT"><b>Qué cocinar en ${MES[m-1]}</b>${h}</div>`);ata($('tuT'));}).observe($('tpL'),{childList:true});}
/* mercadillos: aviso de festivo */
if(typeof mkRender==='function'){const l=$('mkList'),pon=()=>{const a=$('tuF');if(a)a.remove();if(!l||typeof MKDIA==='undefined'||MKDIA==null||MKQ)return;const d=new Date();d.setDate(d.getDate()+((MKDIA-(d.getDay()+6)%7)+7)%7);
    const f=d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0');if((window.FEST_NA||[]).includes(f))l.insertAdjacentHTML('beforebegin',`<div id="tuF"><b>El ${d.toLocaleDateString('es-ES',{weekday:'long',day:'numeric',month:'long'})} es festivo.</b> Puede que no haya mercado o que lo cambien de día. Pregunta en el ayuntamiento.</div>`);};
  if(l)new MutationObserver(pon).observe(l,{childList:true});}
/* dónde dormir: cuántos sois */
(()=>{const z=$('doZ');if(!z)return;const s=document.createElement('select');s.id='doN';s.className='town';s.style.cssText='width:100%;box-sizing:border-box;margin-top:8px;min-height:48px';s.setAttribute('aria-label','¿Cuántos sois?');
  s.innerHTML='<option value="0">¿Cuántos sois?</option>'+[4,6,8,10,15,20,30].map(n=>`<option value="${n}">${n} o más personas</option>`).join('');s.onchange=()=>{window.DON=+s.value;doRender();};($('doQ').closest('.card')||z.parentNode).appendChild(s);})();
})();
