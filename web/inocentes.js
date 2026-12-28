/* =====================================================================
   🎉 INOCENTADA DEL 28 DE DICIEMBRE (28 dic. 2026, lo pidió Pedro): «GR 28-12 · La Senda del Basajaun»
   - Una tarjeta en el Inicio anuncia una ruta imposible. Al tocarla se abre su ficha y, al «Empezar la ruta»,
     sale «¡Inocente, inocente!» con confeti y un botón para compartirla.
   - Solo está aquí: NO sale en Escapadas, ni en Noticias, ni en el buscador, ni manda avisos al móvil.
   - Se quita sola a medianoche, también si la app está abierta. Con × se cierra antes.
   - Para otro año: cambiar DIA y los textos (mejor una broma nueva; nunca con ríos, tiempo ni avisos).
   Para probarla otro día: localStorage.bnaInocente='1' (y quitarlo luego).
   ===================================================================== */
(function(){
const DIA='2026-12-28';
const toca=()=>{try{if(localStorage.getItem('bnaInocente')==='1')return true;}catch(e){}
  const d=new Date();return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0')===DIA;};
let cerrada=false;try{cerrada=localStorage.getItem('inoCerrada')===DIA;}catch(e){}
if(!toca()||cerrada)return;

const st=document.createElement('style');st.textContent=`
.inoC{position:relative;margin:10px 0 12px;border-radius:20px;overflow:hidden;background:#fbf7ea!important;color:#2c3a2f!important;box-shadow:0 6px 18px rgba(40,70,40,.22)}
.inoC .ir{display:block;width:100%;border:0;padding:0;margin:0;background:none;color:inherit;font:inherit;text-align:left;cursor:pointer}
.inoC svg,.inoF svg.ino1{display:block;width:100%;height:auto}
.inoC .it{display:block;padding:12px 16px 15px}
.inoC small{display:block;font-weight:800;font-size:12.5px;color:#a34a00}
.inoC b{display:block;font-family:Montserrat,system-ui,sans-serif;font-weight:900;font-size:20px;line-height:1.2;color:#1f4a22;margin:2px 0 5px}
.inoC .iv{display:inline-block;margin-top:10px;font-weight:800;font-size:15px;color:#1f5a22;text-decoration:underline;text-underline-offset:3px}
.inoX{position:absolute;top:8px;right:8px;width:40px;height:40px;padding:0;border:0;border-radius:50%;background:rgba(255,255,255,.92);color:#2c3a2f;font-size:22px;line-height:40px;text-align:center;box-shadow:0 1px 5px rgba(0,0,0,.28)}
.inoF{position:fixed;inset:0;z-index:9000;overflow:auto;background:#fbf7ea;color:#2c3a2f;-webkit-overflow-scrolling:touch}
.inoF .inoIn{max-width:560px;margin:0 auto;padding:0 18px calc(30px + env(safe-area-inset-bottom))}
.inoF .inoX{position:fixed;top:calc(12px + env(safe-area-inset-top));right:12px;z-index:2}
.inoF h2{font-family:Montserrat,system-ui,sans-serif;font-weight:900;font-size:26px;line-height:1.15;color:#1f4a22;margin:18px 0 8px;outline:none}
.inoF p{font-size:16px;line-height:1.5;margin:0 0 12px;color:#2c3a2f}
.inoF dl{margin:16px 0 20px}
.inoF dl div{display:flex;gap:14px;padding:11px 0;border-top:1px solid #dcd5bd}
.inoF dt{flex:0 0 116px;font-weight:800;font-size:15px;color:#1f4a22}.inoF dd{margin:0;font-size:15.5px;line-height:1.4;color:#2c3a2f}
.inoB{display:block;width:100%;min-height:54px;border-radius:16px;border:2px solid #1f5a22;background:#1f5a22;color:#fff;font:800 17px/1.2 Montserrat,system-ui,sans-serif;padding:12px;margin:0 0 10px;cursor:pointer}
.inoB.b2{background:transparent;color:#1f5a22}
.inoF .fin{min-height:100%;display:flex;flex-direction:column;justify-content:center;text-align:center;padding-top:70px;box-sizing:border-box}
.inoF .fin h2{font-size:38px;color:#b83200}
.inoK{position:fixed;inset:0;pointer-events:none;z-index:9001;overflow:hidden}
.inoK i{position:absolute;top:-24px;width:10px;height:16px;border-radius:2px;animation:inoCae 3s linear forwards}
@keyframes inoCae{to{transform:translateY(112vh) rotate(720deg)}}
@media (prefers-reduced-motion:reduce){.inoK{display:none}}`;
document.head.appendChild(st);

// dibujo propio: monte nevado, camino en zigzag, hayas y el Basajaun saludando detrás de un cartel
const haya=(x,y,e)=>`<g transform="translate(${x} ${y}) scale(${e})"><path d="M-3 0L-2-40H2L3 0Z" fill="#6b5a48"/><path d="M0-24L-13-44M0-30L12-50M0-38L-7-60M0-38L5-64" stroke="#6b5a48" stroke-width="2.4" fill="none" stroke-linecap="round"/><circle cx="-10" cy="-50" r="12" fill="#c8791f"/><circle cx="9" cy="-55" r="13" fill="#d98f2b"/><circle cx="-1" cy="-66" r="12" fill="#b96a1b"/></g>`;
const dibujo=c=>`<svg class="${c}" viewBox="0 0 400 190" aria-hidden="true"><rect width="400" height="190" fill="#bfe0ea"/><circle cx="66" cy="42" r="19" fill="#ffd257"/>
<path d="M0 130L70 78L118 112L205 26L270 92L318 62L400 124V190H0Z" fill="#7fa39b"/><path d="M205 26L176 55L192 52L203 64L217 50L236 58Z" fill="#fff"/>
<path d="M0 142Q100 108 200 134T400 122V190H0Z" fill="#5f8f4e"/><path d="M0 168Q120 140 230 162T400 152V190H0Z" fill="#3f7440"/>
<path d="M112 190Q190 176 140 164T178 146T160 133T186 122T178 108T200 92T196 74T206 56" fill="none" stroke="#f6e7bd" stroke-width="5" stroke-linecap="round" stroke-dasharray="1 9"/>
${haya(28,172,.95)}${haya(70,160,.7)}${haya(372,170,1)}
<g transform="translate(294 172)"><path class="bz" d="M24-46Q44-60 40-86" stroke="#5a3a22" stroke-width="12" fill="none" stroke-linecap="round"/><path d="M-26 6Q-36-46-18-74Q0-96 18-74Q36-46 26 6Z" fill="#6d472a"/><path d="M-20-66Q-24-98 0-100Q24-98 20-66Q18-38 0-30Q-18-38-20-66Z" fill="#5a3a22"/><ellipse cy="-72" rx="12.5" ry="13" fill="#e3b68d"/><path d="M-14-68Q0-56 14-68Q13-42 0-34Q-13-42-14-68Z" fill="#7d5533"/><circle cx="-5" cy="-75" r="2.2" fill="#221508"/><circle cx="5" cy="-75" r="2.2" fill="#221508"/><path d="M-5-62Q0-57 5-62" stroke="#fff" stroke-width="2.4" fill="none" stroke-linecap="round"/><path d="M-11-81Q-6-85-2-81M2-81Q6-85 11-81" stroke="#3c2614" stroke-width="2.6" fill="none"/></g>
<g transform="translate(236 176)"><rect x="-2.5" y="-46" width="5" height="50" fill="#7a5a36"/><path d="M-36-60H28L38-49L28-38H-36Z" fill="#fff8e2" stroke="#7a5a36" stroke-width="2.5"/><text x="-2" y="-44.5" text-anchor="middle" font-family="Montserrat,sans-serif" font-size="13" font-weight="900" fill="#b83200">GR 28-12</text></g></svg>`;

const S=document.getElementById('t-mtiempo');if(!S)return;
const el=document.createElement('div');el.className='inoC';el.id='inoCard';
el.innerHTML=`<button class="ir" type="button">${dibujo('ino0')}<span class="it"><small>Nueva ruta</small><b>GR 28-12 · La Senda del Basajaun</b><span>28,12 km de sendero que nadie ha terminado todavía.</span><br><span class="iv">Ver la ruta</span></span></button><button class="inoX" type="button" aria-label="Cerrar">×</button>`;
S.prepend(el);
el.querySelector('.inoX').onclick=()=>{el.remove();try{localStorage.setItem('inoCerrada',DIA);}catch(e){}};
el.querySelector('.ir').onclick=abre;
// otras tarjetas se ponen arriba después: esta sube, pero deja delante cumpleaños y comunicados del equipo
let n=0;const sube=setInterval(()=>{if(!el.isConnected||++n>8){clearInterval(sube);return;}
  const L=S.querySelectorAll(':scope>.znC,:scope>.cmC'),u=L[L.length-1];if((u?u.nextElementSibling:S.firstElementChild)!==el){if(u)u.after(el);else S.prepend(el);}},700);

const FI=[['Distancia','28,12 km, todos cuesta arriba. La vuelta también.'],['Dificultad','Según el humor del Basajaun.'],['Tiempo','Sales el lunes y ya veremos.'],
  ['Avituallamiento','Chistorra cada 500 metros.'],['Cobertura','Solo si se la pides en euskera.'],['Fauna','Una betizu que ya ha visto tu cara y no le convence.']];
let F=null;
function abre(){if(F)return;F=document.createElement('div');F.className='inoF';F.setAttribute('role','dialog');F.setAttribute('aria-modal','true');F.setAttribute('aria-label','La Senda del Basajaun');
  F.innerHTML=`<button class="inoX" type="button" aria-label="Cerrar">×</button>${dibujo('ino1')}<div class="inoIn"><h2 tabindex="-1">GR 28-12 · La Senda del Basajaun</h2>
   <p>Sale de donde el Basajaun aparca la furgoneta y llega, si él quiere, al mismo sitio pero más arriba.</p>
   <dl>${FI.map(f=>`<div><dt>${f[0]}</dt><dd>${f[1]}</dd></div>`).join('')}</dl><button class="inoB" type="button">Empezar la ruta</button></div>`;
  document.body.appendChild(F);F.querySelector('.inoX').onclick=cierra;F.querySelector('.inoB').onclick=fin;F.querySelector('h2').focus({preventScroll:true});
  try{history.pushState(Object.assign({},history.state,{ino:1}),'');}catch(e){}}
function quita(){if(F){F.remove();F=null;}}
function cierra(){if(history.state&&history.state.ino)history.back();else quita();}
addEventListener('popstate',quita);   // botón «atrás» del móvil
document.addEventListener('keydown',e=>{if(F&&e.key==='Escape')cierra();});
function fin(){F.innerHTML=`<button class="inoX" type="button" aria-label="Cerrar">×</button><div class="inoIn fin"><div>${dibujo('ino1')}</div><h2 tabindex="-1">¡Inocente, inocente!</h2>
   <p>Esta ruta no existe. Las de Escapadas sí: son 410 y hoy hemos estrenado 47.</p><p>Feliz 28 de diciembre de parte del equipo BasatiNA.</p>
   <button class="inoB" type="button" id="inoSh">Que pique la cuadrilla</button><button class="inoB b2" type="button" id="inoEs">Ver rutas de verdad</button></div>`;
  F.scrollTop=0;F.querySelector('.inoX').onclick=cierra;F.querySelector('h2').focus({preventScroll:true});confeti();
  F.querySelector('#inoSh').onclick=comparte;
  F.querySelector('#inoEs').onclick=()=>{cierra();setTimeout(()=>{if(typeof showTab==='function')showTab('monte');},350);};}
function comparte(){const t='¡Nueva ruta en BasatiNA! GR 28-12 · La Senda del Basajaun: 28,12 km y nadie la ha terminado todavía. Ábrela hoy en el Inicio de la app, a ver si te atreves: https://basatina.es/';
  if(typeof APP!=='undefined'&&APP&&window.AndroidNet&&window.AndroidNet.share)window.AndroidNet.share(t);
  else if(navigator.share)navigator.share({text:t}).catch(()=>{});
  else if(navigator.clipboard)navigator.clipboard.writeText(t).then(()=>{const b=document.getElementById('inoSh');if(b)b.textContent='Copiado: pégalo en el grupo';}).catch(()=>{});}
function confeti(){const C=['#b83200','#1f5a22','#ffc21a','#1f8fe0','#fff'],d=document.createElement('div');d.className='inoK';
  d.innerHTML=[...Array(60)].map((_,i)=>`<i style="left:${Math.random()*100}%;background:${C[i%5]};animation-delay:${(Math.random()*1.2).toFixed(2)}s"></i>`).join('');
  document.body.appendChild(d);setTimeout(()=>d.remove(),4500);}
const vig=setInterval(()=>{if(!toca()){el.remove();if(F)cierra();clearInterval(vig);}},20000);
})();
