/* =====================================================================
   🌊 RIADAS: AHORA MISMO, CUÁNTO FALTA Y QUÉ HACER (29 dic. 2026, lo pidió Pedro)
   - Caudal del Arga en Pamplona ahora (servidor de casa, rios_avisos.json, por riosWeb.lee de rios-web.js) y cuánto le falta para
     mojar el primer sitio del mapa (HOTS de index.html: son estimaciones nuestras).
   - Botón «Ahora» en el mapa de riadas.
   - Consejos: guías oficiales de Comunidad de Madrid (112) y Ayuntamiento de Madrid. Mapa oficial: SNCZI (MITECO).
   ===================================================================== */
(function(){
const $=i=>document.getElementById(i),sec=$('t-hist');if(!sec||typeof HOTS==='undefined')return;
const X=s=>String(s==null?'':s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const fN=q=>typeof fmtN==='function'?fmtN(q,0):String(Math.round(q));
const abre=u=>{if(typeof APP!=='undefined'&&APP&&window.AndroidNet&&window.AndroidNet.openUrl)window.AndroidNet.openUrl(u);else window.open(u,'_blank','noopener');};
let Q0=null;
async function ahora(){Q0=null;try{const D=await window.riosWeb.lee();const F=['A323','A313'].map(k=>D&&D.est&&D.est[k]).find(e=>e&&e.q!=null&&Date.now()-e.t<3*3600e3);if(F)Q0={q:Number(F.q),t:F.t,n:/burlada/i.test(F.n)?'Burlada':'Pamplona'};}catch(e){}return Q0;}
const ver=()=>{showTab('libre');setTimeout(()=>{try{stopPlay();fitView();animateQ(Math.max(1,Math.round(Q0.q)));}catch(e){}},200);};

const c=document.createElement('div');c.className='card';c.id='riAhora';c.style.display='none';
const hio=$('hiO');if(hio)hio.after(c);else sec.prepend(c);
const min=q=>q>=10?q:Math.round(q*10)/10;
function pinta(){const b=$('riBt');if(b){b.style.display=Q0?'':'none';if(Q0)b.textContent=`📍 Ahora (${fN(min(Q0.q))})`;}
  if(!Q0){c.innerHTML='';c.dataset.no='1';c.style.display='none';return;}delete c.dataset.no;
  const L=HOTS.slice().sort((a,b)=>a[2]-b[2]),moj=L.filter(h=>Q0.q>=h[2]),sig=L.find(h=>Q0.q<h[2]),f=phaseOf(Q0.q),d=new Date(Q0.t),hm=d.getHours()+':'+String(d.getMinutes()).padStart(2,'0');
  c.innerHTML=`<b>📍 Ahora mismo en ${Q0.n}</b><div class="row" style="align-items:center;justify-content:space-between"><div class="big">${fN(Q0.q)} <span style="font-size:15px">m³/s</span></div><span class="pill" style="background:${f[1]};color:#1b1b1b">${X(f[0])}</span></div>
   ${sig?`<div style="height:10px;background:#dfe7e3;border-radius:5px;overflow:hidden;margin:6px 0"><div style="width:${Math.max(1.5,Math.min(100,Q0.q/sig[2]*100))}%;height:100%;background:#2f8fd8"></div></div>
   <div style="line-height:1.5">${moj.length?`Con este caudal, nuestro mapa ya da ${moj.length===1?'un sitio mojado':moj.length+' sitios mojados'}. El siguiente sería`:'Lo primero en mojarse sería'} <b>${X(sig[3])}</b>, con unos ${fN(sig[2])} m³/s. Faltan unos <b>${fN(sig[2]-Q0.q)} m³/s</b>.</div>`:'<div>Con este caudal, nuestro mapa da mojados todos los sitios de la lista.</div>'}
   <div class="note" style="margin-top:4px">Dato provisional del SAIH Ebro, de las ${hm}. Los límites son estimaciones de BasatiNA, no un aviso oficial.</div>
   <div class="row"><button class="btn pri" id="riVer">Verlo en el mapa</button></div>`;
  $('riVer').onclick=ver;const on=document.querySelector('#hiR button.on');c.style.display=!on||on.dataset.r==='arga'?'':'none';}
const _t=showTab;showTab=function(t){const x=_t.apply(this,arguments);if(t==='hist'||t==='libre'||t==='mapa')ahora().then(pinta);return x;};
// al volver al Arga, la tarjeta solo sale si hay dato
document.querySelectorAll('#hiR button').forEach(b=>b.addEventListener('click',()=>{if(c.dataset.no)c.style.display='none';}));
// botón en el mapa
const q=document.querySelector('#freeCtl [data-q]');if(q){const b=document.createElement('button');b.className='btn';b.id='riBt';b.style.display='none';b.onclick=()=>{if(!Q0)return;stopPlay();animateQ(Math.max(1,Math.round(Q0.q)));};q.before(b);}

/* ---------- qué hacer y mapa oficial (para todos los ríos: con la clase rwMsg no se esconden al cambiar de río) ---------- */
const bl=(t,L)=>`<div style="margin-top:10px"><b>${t}</b><ul style="margin:4px 0 0;padding-left:20px;line-height:1.5">${L.map(x=>`<li>${x}</li>`).join('')}</ul></div>`;
const k=document.createElement('div');k.className='card rwMsg';k.id='riQue';
k.innerHTML=`<b>🆘 Qué hacer si viene una riada</b><div class="note">En una emergencia, llama al <a href="tel:112"><b>112</b></a>.</div>
 ${bl('Antes',['Saca el coche del garaje y de las zonas que se inundan mucho antes de que llegue el agua.','Limpia desagües y canalones.','Sube a un sitio alto lo de valor y los productos tóxicos.','Ten a mano la documentación, un botiquín, una linterna, agua, comida y el móvil cargado.','Sigue los avisos de tu ayuntamiento y de SOS Navarra 112.'])}
 ${bl('Mientras dura',['<b>No bajes al garaje ni al sótano</b>, tampoco a por el coche. Sube a una planta alta.','Corta la luz, el gas y el agua, si puedes hacerlo sin pisar agua.','<b>No cruces una carretera, un vado o un puente cubiertos de agua</b>, ni a pie ni en coche. Da la vuelta.','No te acerques al río ni a verlo ni a hacer fotos.','Si el agua atrapa el coche, llama al 112 y busca un sitio seguro sin meterte en la corriente. Si no lo hay, sube al techo y espera allí.'])}
 ${bl('Después',['No entres en casa si puede haber riesgo de derrumbe.','Comprueba la luz, el gas y el agua antes de usarlos.','No bebas agua del grifo hasta que digan que es segura.','Haz fotos de los daños para el seguro.'])}
 <div class="note" style="margin-top:8px">Resumen hecho a partir de las guías ante inundaciones de la Comunidad de Madrid (112) y del Ayuntamiento de Madrid. Haz caso siempre a lo que te digan los servicios de emergencia.</div>`;
const m=document.createElement('div');m.className='card rwMsg';m.id='riOfi';
m.innerHTML=`<b>🗺️ El mapa oficial de zonas inundables</b><div class="note" style="line-height:1.5">Nuestro mapa de riadas es solo del Arga y es una estimación. Para saber si una casa o un terreno está en zona inundable, en cualquier río, mira el del Ministerio.</div><div class="row"><button class="btn pri" id="riSn">Abrir el mapa oficial</button></div>`;
const cs=[...sec.children].filter(e=>e.classList.contains('card'));const ult=cs[cs.length-1];if(ult){ult.after(k);k.after(m);}else{sec.append(k,m);}
$('riSn').onclick=()=>abre('https://sig.miteco.gob.es/snczi/');
})();
