/* =====================================================================
   🥾 A PIE, SEGUNDA PARTE (30 dic. 2026, repaso con Pedro) · se carga después de rutas-ui.js y batidas.js
   - En la ficha: «¿Se puede hoy?» (luz, nieve, viento y batidas), «¿Puedo ir con perro?» y «¿Y para volver?».
   - En la lista: «¿Qué te apetece?» y «Mis rutas» (Quiero hacerla / Hecha). Lo guardado se queda en el móvil (localStorage «ruGuard»,
     por nombre de ruta: los códigos cambian en cada pasada del robot). No se sube a la cuenta: antes habría que ponerlo en la política de privacidad.
   - Lo que cruza cada ruta (reservas, zonas de batida, paradas) lo calcula tools/rutas_extra.js → web/rutas-extra.js.
   - Perros: si no hay norma conocida NO se dice «puedes»: se dice que no la conocemos.
   ===================================================================== */
(()=>{'use strict';
if(typeof ruFicha!=='function'||typeof RU==='undefined')return;
const $=i=>document.getElementById(i),T=(t,v)=>ruT(t,v),E=ruE;
const X=r=>{const o=(window.RUTAS_X||{})[/^o/.test(r.id)?r.id:r.n+'|'+Math.round(r.km)]||{};return r.csGiro?Object.assign({},o,{b:o.a}):o;},carga=f=>window.RUTAS_X?f():svLoad('rutas-extra.js','RUTAS_X',f);
const PERRO={no:'no puede entrar, ni atado',prohibido:'no puede entrar','1m':'atado, con correa de 1 metro como mucho','3m':'atado, con correa de 3 metros como mucho',correa:'siempre atado',bertiz:'atado, con correa de 1,5 metros como mucho',control:'controlado y sin molestar al ganado'};
const NOP=/^(no|prohibido)$/;
const tiene=(r,...k)=>(r.wp||[]).some(w=>k.includes(w[1]));
const APE=[['','Todas'],['cascada','Cascada',r=>tiene(r,'cascada')],['cima','Una cima',r=>tiene(r,'cima')],['mirador','Mirador',r=>tiene(r,'mirador')],['cueva','Cueva',r=>tiene(r,'cueva')],['historia','Con historia',r=>tiene(r,'historia')],
 ['corta','Corta, 2 horas',r=>r.h<=2],['crios','Con críos',r=>/Senderos|verdes/.test(r.grupo)&&r.dif==='Fácil'&&r.km<=6&&r.up<=200&&!(r.sac>1)&&r.ps&&r.ps[0]<=25&&!(r.hue&&r.hue.length)],['perro','Con perro',r=>!(X(r).r||[]).some(e=>NOP.test(e[2]))]];
let AP='',MIAS='';
const lee=()=>{try{return JSON.parse(localStorage.getItem('ruGuard')||'{}')||{};}catch(e){return {};}};
let DUP=null;const cla=r=>{if(!DUP){const c={};RU.todas.forEach(x=>c[x.n]=(c[x.n]||0)+1);DUP=c;}return DUP[r.n]>1?r.n+' · '+Math.round(r.km)+' km':r.n;};   // cinco vías comparten nombre
const pon=o=>{try{localStorage.setItem('ruGuard',JSON.stringify(o));return true;}catch(e){return false;}};

const st=document.createElement('style');st.textContent=`
#rpAp{margin:2px 0 8px}#rpAp>b{display:block;font-size:15px;margin:4px 0 6px}
.rpC{display:flex;gap:7px;overflow-x:auto;padding-bottom:6px;scrollbar-width:none}.rpC::-webkit-scrollbar{display:none}
.rpC button{flex:none;min-height:44px;padding:8px 14px;border-radius:22px;border:1.5px solid #2f7a3a;background:#fff;color:#1f5a29;font:inherit;font-size:14.5px;font-weight:700;cursor:pointer}.rpC button[aria-pressed="true"]{background:#1f5a29;color:#fff}
#rpNo{font-size:14px;line-height:1.45;margin:2px 2px 0}#rpNo:empty{display:none}
.rpB{font-size:15.5px;line-height:1.5}.rpB b.k{display:block;margin-top:10px}.rpB p{margin:4px 0 0}
.rpF{display:flex;gap:10px;align-items:flex-start;padding:9px 0;border-top:1px solid var(--line);font-size:15px;line-height:1.45}.rpF:first-of-type{border-top:0}.rpF>i{flex:none;font-style:normal;font-size:19px;line-height:1.2;width:26px;text-align:center}
.rpG{display:grid;grid-template-columns:1fr 1fr;gap:8px;margin:8px 0 12px}.rpG button,.rpA{min-height:48px;box-sizing:border-box;border-radius:14px;border:1.5px solid #2f7a3a;background:#fff;color:#1f5a29!important;font:inherit;font-weight:700;cursor:pointer;display:flex;align-items:center;justify-content:center;text-align:center;padding:8px 10px;text-decoration:none}.rpG button[aria-pressed="true"]{background:#1f5a29;color:#fff!important}.rpA{width:100%;margin-top:10px}`;document.head.appendChild(st);

/* ---- lista: qué te apetece y mis rutas ---- */
const g=$('ruG');if(g)g.insertAdjacentHTML('beforebegin',`<div id="rpAp"><b>${E(T('¿Qué te apetece?'))}</b><div class="rpC" id="rpC1">${APE.map(a=>`<button type="button" data-a="${a[0]}" aria-pressed="${a[0]===''}">${E(T(a[1]))}</button>`).join('')}</div><div class="rpC" id="rpC2"></div><div id="rpNo" class="note"></div></div>`);
function mias(){const el=$('rpC2');if(!el)return;const G=Object.values(lee()),q=G.filter(x=>x.q).length,h=G.filter(x=>x.h);el.style.display=q||h.length?'':'none';if(MIAS==='q'&&!q||MIAS==='h'&&!h.length)MIAS='';
  el.innerHTML=`<button type="button" data-m="q" aria-pressed="${MIAS==='q'}">${E(T('Quiero hacerla'))} · ${q}</button><button type="button" data-m="h" aria-pressed="${MIAS==='h'}">${E(T('Hechas'))} · ${h.length}</button>`;}
function nota(){const el=$('rpNo');if(!el)return;const H=Object.values(lee()).filter(x=>x.h);
  el.textContent=MIAS==='h'?T(H.length===1?'Llevas 1 ruta y {k} km a pie. Se guarda solo en este móvil.':'Llevas {n} rutas y {k} km a pie. Se guarda solo en este móvil.',{n:H.length,k:ruF(H.reduce((a,x)=>a+(x.km||0),0))}):AP==='crios'?T('Cortas, fáciles y con poca cuesta. Mira antes la ficha: puede haber barrancos o agua cerca del camino.'):AP==='perro'?T('Quitamos las que entran en una reserva donde no dejan pasar perros. En las demás, mira la ficha y las señales.'):'';}
const de0=ruFiltra;ruFiltra=function(){let L=de0();const a=APE.find(x=>x[0]===AP);if(a&&a[2])L=L.filter(a[2]);if(MIAS){const G=lee();L=L.filter(r=>(G[cla(r)]||{})[MIAS]);}return L;};
const vuelve=()=>{RU.n=25;nota();ruLista();};
if($('rpC1'))$('rpC1').onclick=e=>{const b=e.target.closest('button');if(!b)return;AP=b.dataset.a;$('rpC1').querySelectorAll('button').forEach(x=>x.setAttribute('aria-pressed',x===b));if(AP==='perro')carga(vuelve);else vuelve();};
if($('rpC2'))$('rpC2').onclick=e=>{const b=e.target.closest('button');if(!b)return;MIAS=MIAS===b.dataset.m?'':b.dataset.m;mias();vuelve();};
mias();
window.ruHecha=r=>!!(lee()[cla(r)]||{}).h;
const ca0=ruCardHtml;ruCardHtml=function(r){const h=ca0(r);return ruHecha(r)?h.replace('</b>',' <span style="color:#2e7d32">✓</span></b>'):h;};

/* ---- ficha ---- */
const HM=d=>String(d.getHours()).padStart(2,'0')+':'+String(d.getMinutes()).padStart(2,'0');
function guardar(r){const el=$('rpG');if(!el)return;const o=lee()[cla(r)]||{};el.innerHTML=`<button type="button" data-k="q" aria-pressed="${!!o.q}">${E(T(o.q?'✓ Quiero hacerla':'Quiero hacerla'))}</button><button type="button" data-k="h" aria-pressed="${!!o.h}">${E(T(o.h?'✓ Hecha':'Ya la he hecho'))}</button>`;
  el.querySelectorAll('button').forEach(b=>b.onclick=()=>{const G=lee(),c=G[cla(r)]||{},k=b.dataset.k;if(c[k])delete c[k];else{c[k]=k==='h'?new Date().toISOString().slice(0,10):1;if(k==='h')delete c.q;}c.km=r.km;if(c.q||c.h)G[cla(r)]=c;else delete G[cla(r)];
    if(!pon(G)&&typeof toast==='function')toast(T('No se ha podido guardar en este móvil'));guardar(r);mias();nota();});}
function perro(r){const L=(X(r).r||[]).filter(e=>e[2]),no=L.filter(e=>NOP.test(e[2])),EP=(X(r).r||[]).filter(e=>e[3]);
  return `<div class="card rpB"><h3 class="ruSec">${E(T('¿Puedo ir con perro?'))}</h3>${no.length?`<p><b>${E(T('No por todo el recorrido.'))}</b> ${E(T('Entra en una reserva donde no dejan pasar perros.'))}</p>`:L.length?`<p><b>${E(T('Sí, pero con normas.'))}</b></p>`:`<p>${E(T('No conocemos ninguna norma que lo prohíba en este recorrido. Llévalo atado donde haya ganado y haz caso a las señales.'))}</p>`}
   ${L.map(e=>`<div class="rpF"><i>🐕</i><span><b>${E(e[1])}</b> (${ruF(e[4])} km): ${E(T(PERRO[e[2]]||'mira la norma'))}.</span></div>`).join('')}${EP.map(e=>`<div class="rpF"><i>${e[3]==='cerrado'?'⛔':'🎟️'}</i><span><b>${E(e[1])}</b>: ${E(T(e[3]==='cerrado'?'cerrado al público':'hace falta reserva para entrar'))}.</span></div>`).join('')}
   ${(X(r).r||[]).length?`<button type="button" class="rpA" id="rpEnp">${E(T('Ver las normas en Espacios protegidos'))}</button>`:''}</div>`;}
function volver(r){if(r.circ)return '';const b=X(r).b,f=r.lin[r.lin.length-1],s=r.lin[0];
  return `<div class="card rpB"><h3 class="ruSec">${E(T('¿Y para volver?'))}</h3><p>${E(r.fin&&r.fin!==r.pueblo?T('Esta ruta no es circular: acaba en {f}, y el coche se queda en {p}.',{f:r.fin,p:r.pueblo}):T('Esta ruta no es circular: acaba en un sitio distinto del que sales.'))}</p>
   <p>${b?E(T('Hay una parada de {t} a unos {m} metros de la llegada. Mira antes si ese día hay servicio y a qué hora es el último.',{t:T(b[0]),m:b[1]})):E(T('No tenemos ninguna parada de autobús cerca de la llegada. Deja otro coche allí, vuelve andando o llama a un taxi.'))}</p>
   ${b?`<button type="button" class="rpA" id="rpVol" data-u="https://www.google.com/maps/dir/?api=1&origin=${f[0]},${f[1]}&destination=${s[0]},${s[1]}&travelmode=transit">${E(T('Ver horarios de vuelta'))}</button>`:''}</div>`;}
async function hoy(r){const el=$('rpHoy');if(!el)return;const k=r.pf.indexOf(r.mx),q=ruPunto(r,k/(r.pf.length-1)),x=X(r);let j=null;
  try{j=await getJSON(`https://api.open-meteo.com/v1/forecast?latitude=${q[0].toFixed(4)}&longitude=${q[1].toFixed(4)}&elevation=${r.mx}&hourly=snow_depth&daily=sunset,snowfall_sum,wind_gusts_10m_max&timezone=Europe%2FMadrid&forecast_days=2`);}catch(e){}
  if(RU.sel!==r||!$('rpHoy'))return;const n=new Date(),F=(i,t)=>`<div class="rpF"><i>${i}</i><span>${t}</span></div>`;
  const dia=i=>{const d=new Date(n);d.setDate(d.getDate()+i);const L=[];let mal=0;
    if(j&&j.daily&&j.daily.sunset&&j.daily.sunset[i]){const ss=new Date(j.daily.sunset[i]),tope=new Date(+ss-(r.h+.5)*36e5),am=new Date(d);am.setHours(8,0,0,0);
      if(r.h>9){L.push(F('🌙',E(T('Es muy larga para un solo día: dura unas {t} sin paradas.',{t:ruH(r.h)}))));if(+ss-am<(r.h+.5)*36e5)mal=1;}
      else if(!i&&n>tope){L.push(F('🌙',`<b>${E(T('Hoy ya no da tiempo con luz.'))}</b> ${E(T('Anochece a las {h} y la ruta dura unas {t}.',{h:HM(ss),t:ruH(r.h)}))}`));mal=1;}
      else L.push(F('🌇',`${E(T('Anochece a las {h}.',{h:HM(ss)}))} <b>${E(T('Sal antes de las {s}',{s:HM(tope)}))}</b> ${E(T('para volver con luz, sin contar paradas largas.'))}`));}
    if(j&&j.hourly&&j.hourly.snow_depth){const v=(j.hourly.snow_depth[i*24+(i?12:Math.min(23,n.getHours()))]||0)*100,c=(j.daily.snowfall_sum||[])[i]||0;
      if(v>=2)L.push(F('❄️',`<b>${E(T('Puede haber nieve arriba'))}</b>: ${E(T('unos {c} cm a {m} m, calculados.',{c:Math.round(v),m:r.mx}))}`));if(c>=1)L.push(F('🌨️',E(T('Pueden caer unos {c} cm de nieve arriba.',{c:Math.round(c)}))));}
    const w=j&&j.daily&&(j.daily.wind_gusts_10m_max||[])[i];if(w>=60)L.push(F('💨',E(T('Rachas de hasta {v} km/h en la parte más alta.',{v:Math.round(w)}))));
    if(x.c&&window.btHabil&&btHabil(d))L.push(F('🐗',`<b>${E(T('Puede haber batidas de jabalí.'))}</b> ${E(T('Es día permitido y {k} km de la ruta van por zonas donde se hacen. Ponte ropa de color vivo y mira los carteles.',{k:ruF(x.c)}))}`));
    return `<b class="k">${E(T(i?'Mañana':'Hoy'))}</b>${L.join('')||(j&&j.daily&&j.hourly&&(j.daily.snowfall_sum||[])[i]!=null&&(j.daily.wind_gusts_10m_max||[])[i]!=null?F('👍',E(T('Nada especial que avisar.'))):F('⚠️',E(T('Sin datos ahora: mira la previsión antes de salir.'))))}`;};
  el.innerHTML=`<h3 class="ruSec">${E(T('¿Se puede hoy?'))}</h3>${dia(0)}${dia(1)}<div class="note" style="margin-top:6px">${E(T(j?'Mira también los avisos oficiales y los carteles del camino.':'No hemos podido mirar la luz, la nieve ni el viento. Prueba en un rato.'))} ${fuTxt('Open-Meteo')}</div>`;}
const fi0=ruFicha;ruFicha=function(r){fi0(r);const a=$('ruAcc');if(!a)return;
  a.insertAdjacentHTML('beforebegin','<div class="rpG" id="rpG"></div>');guardar(r);a.insertAdjacentHTML('afterend','<div class="card rpB" id="rpHoy"></div><div id="rpMas"></div>');
  $('rpHoy').innerHTML=`<h3 class="ruSec">${E(T('¿Se puede hoy?'))}</h3><div class="note">${E(T('Mirando la luz, la nieve y las batidas…'))}</div>`;
  carga(()=>{if(RU.sel!==r||!$('rpMas'))return;$('rpMas').innerHTML=window.RUTAS_X?perro(r)+volver(r):'';if($('rpEnp'))$('rpEnp').onclick=()=>showTab('enp');if($('rpVol'))$('rpVol').onclick=()=>ruOpen($('rpVol').dataset.u);hoy(r);});};
try{const D={'¿Qué te apetece?':['Zer nahi duzu?','What do you fancy?','De quoi avez-vous envie ?'],'Todas':['Denak','All','Toutes'],'Cascada':['Ur-jauzia','Waterfall','Cascade'],'Una cima':['Gailur bat','A summit','Un sommet'],'Mirador':['Begiratokia','Viewpoint','Belvédère'],'Cueva':['Kobazuloa','Cave','Grotte'],'Con historia':['Historiarekin','With history','Avec de l’histoire'],'Corta, 2 horas':['Laburra, 2 ordu','Short, 2 hours','Courte, 2 heures'],'Con críos':['Haurrekin','With kids','Avec des enfants'],'Con perro':['Txakurrarekin','With a dog','Avec un chien'],'Quiero hacerla':['Egin nahi dut','I want to do it','Je veux la faire'],'Hechas':['Eginak','Done','Faites'],'Ya la he hecho':['Egin dut','I have done it','Je l’ai faite'],'✓ Quiero hacerla':['✓ Egin nahi dut','✓ I want to do it','✓ Je veux la faire'],'✓ Hecha':['✓ Egina','✓ Done','✓ Faite'],'¿Puedo ir con perro?':['Txakurrarekin joan naiteke?','Can I bring my dog?','Puis-je venir avec mon chien ?'],'¿Se puede hoy?':['Gaur egin daiteke?','Can I go today?','Peut-on y aller aujourd’hui ?'],'¿Y para volver?':['Eta itzultzeko?','And to get back?','Et pour revenir ?']};
  ['eu','en','fr'].forEach((l,i)=>{if(window.I18N_RU&&I18N_RU[l])for(const k in D)I18N_RU[l][k]=I18N_RU[l][k]||D[k][i];});}catch(e){}
})();
