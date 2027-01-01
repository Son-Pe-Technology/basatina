/* =====================================================================
   🟢 ¿ESTÁN AL DÍA LOS DATOS? (1 ene. 2027, Pedro: que la gente vea que los datos son reales)
   Tarjeta arriba de «Fuentes oficiales»: qué datos usamos, de quién son y de cuándo es el último. Si algo va con retraso, se dice.
   Datos: estado.json, rama «estado» (tools/frescura.py, cada hora). Formato: {t, L:[[qué, de quién, fecha, límite en horas]]}.
   La fecha es la de los DATOS, no la de cuándo pasó el robot. Si la propia lista tiene más de 8 horas, no se da nada por bueno.
   ===================================================================== */
(function(){
const s=document.getElementById('t-fuentes');if(!s||typeof showTab!=='function')return;
const U='https://raw.githubusercontent.com/Son-Pe-Technology/basatina/estado/estado.json';
const E=x=>String(x==null?'':x).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c])),L0=()=>typeof LOC!=='undefined'?LOC:'es-ES';
const st=document.createElement('style');st.textContent=`
#edC table{width:100%;border-collapse:collapse;margin-top:10px;font-size:15px;line-height:1.35}#edC td{padding:10px 0;border-bottom:1px solid var(--line);vertical-align:top}#edC tr:last-child td{border-bottom:0}
#edC td:last-child{text-align:right;padding-left:12px;white-space:nowrap}#edC small{display:block;font-size:13px;opacity:.8}#edC .edS{font-weight:700;color:#1f6b2b}#edC .edS.no{color:#a34700}
body:not(.light) #edC .edS{color:#8fdc9a}body:not(.light) #edC .edS.no{color:#ffc27a}`;document.head.appendChild(st);
const C=document.createElement('div');C.className='card';C.id='edC';s.prepend(C);
let D=null,at=0;
const fecha=v=>{if(!v)return '';const c=v.length<12,d=new Date(c?v+'T12:00':v),h=new Date(),ay=new Date();ay.setDate(ay.getDate()-1);const f=d.toDateString()===h.toDateString()?'hoy':d.toDateString()===ay.toDateString()?'ayer':d.toLocaleDateString(L0(),{day:'numeric',month:'short'});
  return c?f:f+', '+d.toLocaleTimeString(L0(),{hour:'2-digit',minute:'2-digit'});};
function pinta(){const t=`<b>🟢 ¿Están al día los datos?</b>`;
  if(!D||Date.now()-Date.parse(D.t)>8*3600e3){C.innerHTML=t.replace('🟢','⚪')+`<div class="note">Ahora no podemos comprobarlo. Mira la fecha que sale en cada pantalla.</div>`;return;}
  const ok=x=>!!x[2]&&Date.parse(D.t)-Date.parse(x[2].length<12?x[2]+'T00:00Z':x[2])<=x[3]*3600e3,M=D.L.filter(x=>!ok(x)),R=[...M,...D.L.filter(ok)];
  C.innerHTML=(M.length?t.replace('🟢','🟠'):t)+`<div class="note">${M.length?`${D.L.length-M.length} de ${D.L.length} al día. Lo que va con retraso sale primero.`:`Los ${D.L.length} que vigilamos están al día.`} Comprobado ${fecha(D.t)}.</div>
   <table><tbody>${R.map(x=>`<tr><td>${E(x[0])}<small>${E(x[1])}</small></td><td><span class="edS${ok(x)?'':' no'}">${ok(x)?'Al día':'Con retraso'}</span><small>${fecha(x[2])||'sin fecha'}</small>${x[3]>=700?'<small>se renueva cada mes</small>':x[3]>=300?'<small>se renueva cada semana</small>':''}</td></tr>`).join('')}</tbody></table>
   <div class="note" style="margin-top:10px">La fecha es la del dato, no la de nuestra última consulta. Los caudales del Ebro y sus afluentes y los terremotos de estos días se piden en el momento de abrir la pantalla. ¿Ves algo mal? Escríbenos a <a href="mailto:participa@basatina.es" style="color:var(--acc)">participa@basatina.es</a>.</div>`;}
async function ve(){if(D&&Date.now()-at<10*60e3)return pinta();try{const r=await fetch(U+'?t='+Math.floor(Date.now()/300000));if(r.ok){const j=await r.json();if(j&&j.t&&Array.isArray(j.L)&&j.L.length){D=j;at=Date.now();}}}catch(e){}pinta();}
const _s=showTab;showTab=function(t){const r=_s.apply(this,arguments);if(t==='fuentes')ve();return r;};
pinta();
window.edPrueba=j=>{D=j;at=Date.now();pinta();};
})();
