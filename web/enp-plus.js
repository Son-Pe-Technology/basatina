/* =====================================================================
   🏞️ ESPACIOS PROTEGIDOS (30 dic. 2026)
   - Junta en una sola ficha el mismo sitio con varias figuras (la Laguna de Pitillas salía cuatro veces).
   - Ficha: qué hay, si se puede entrar, perros, decreto del sitio (LexNavarra) y de dónde sale.
   - «Cerca de mí» y qué significa cada figura.
   Los textos están en enp-textos.js (window.ENP_TX), que solo se carga al abrir la sección.
   Se apoya en servicios-ui.js: EPM, EPSEL, EPFIG, epCol, svSec, svLoad, svMapa.
   ===================================================================== */
(function(){
if(typeof epInit!=='function')return;
const $=i=>document.getElementById(i),E=s=>String(s==null?'':s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c])),T=t=>typeof trT==='function'?trT(t):t;
const LEX=r=>'https://www.lexnavarra.navarra.es/detalle.asp?r='+r;
const PRE={'Parque Natural':'PN','Reserva Integral':'RI','Reserva Natural':'RN','Enclave Natural':'EN','Área Natural Recreativa':'ANR','Paisaje Protegido':'PP','Monumento Natural':'MN','Red Natura 2000 · ZEC':'N','Red Natura 2000 · ZEPA (aves)':'N','Zona Húmeda':'ZH'};
const NOM={'Red Natura 2000 · ZEC':'Red Natura 2000','Red Natura 2000 · ZEPA (aves)':'Red Natura 2000 (aves)'};
const ORD=Object.keys(PRE);
// el mismo sitio con otro código: se junta a la figura principal
const IGUAL={N37:'PN3',N17:'PN1',N21:'PN2',N133:'RN27',N134:'RN20',N33:'RN23',N41:'RN35',N151:'RN26',N39:'EN8',N135:'EN13',N32:'PP1',N43:'PP2',
  'ZHRN-27':'RN27','ZHRN-20':'RN20','ZHRN-23':'RN23',ZH4:'RN34',ZH5:'RN35','ZHEN-8':'EN8','ZHEN-13':'EN13'};
const NOMBRE={PN2:'Urbasa y Andía',PN1:'Señorío de Bertiz',RN20:'Embalse de las Cañas',RN36:'Rincón del Bu',RN5:'Cueva Basajaun Etxea',EN13:'Laguna de Dos Reinos',N125:'Sierra de Leire y Foz de Arbaiun',N172:'Rincón del Bu-La Nasa',PP4:'Señorío de Egulbati',RI1:'Lizardoia',RN31:'Vedado de Eguaras',N122:'Aritzakun-Urritzate-Gorramendi',EN6:'Sotos López-Val',EN17:'Soto Sequero'};
const ARB={'Quercus robur':'roble','Quercus humilis':'roble peludo','Quercus petraea':'roble albar','Quercus faginea':'quejigo','Quercus ilex':'encina','Fagus sylvatica':'haya','Taxus baccata':'tejo','Ilex aquifolium':'acebo','Abies alba':'abeto','Acer monspessulanum':'arce de Montpellier','Acer campestre':'arce común','Corylus avellana':'avellano','Cedrus libani':'cedro del Líbano','Juniperus oxycedrus':'enebro','Crataegus monogyna':'espino albar','Morus nigra':'morera negra','Juglans regia':'nogal','Pyrus cordata':'peral silvestre','Pinus sylvestris':'pino royo','Salix alba':'sauce blanco','Sequoiadendron giganteum':'secuoya gigante','Sequoia sempervirens':'secuoya roja','Populus alba':'álamo blanco'};
const clave=o=>{const c=String(o.cod||'').replace(/\s+/g,'');return PRE[o.fig]==='N'||o.fig==='Zona Húmeda'?PRE[o.fig]+c:PRE[o.fig]+(c.match(/\d+$/)||[''])[0];};
let G=null;
window.epJuntos=function(){if(G)return G;const L=(window.SERVICIOS&&SERVICIOS.enp)||[];if(!L.length)return [];const M=new Map();
  [...L].sort((a,b)=>ORD.indexOf(a.fig)-ORD.indexOf(b.fig)).forEach(o=>{let k=clave(o);k=IGUAL[k]||k;const g=M.get(k);
    if(g){g.m.push(o);if(!g.eu&&o.eu)g.eu=o.eu;}else M.set(k,Object.assign({},o,{k,m:[o],n:NOMBRE[k]||o.n}));});
  return G=[...M.values()];};
const tx=o=>(window.ENP_TX||{})[o.k]||{},de=o=>o.m.filter((x,i,a)=>a.findIndex(y=>y.fig===x.fig)===i);
const conFig=o=>!EPFIG||o.m.some(x=>x.fig===EPFIG),forma=o=>(EPFIG&&o.m.find(x=>x.fig===EPFIG))||o.m[0];

/* ---- perros y paso: solo lo que dice una norma ---- */
const PERRO={no:'La norma general de las reservas no deja entrar con animales domésticos, ni atados.',prohibido:'No pueden entrar perros.','1m':'Sí, con correa de 1 metro como mucho.','3m':'Sí, identificado y con correa de 3 metros como mucho.',correa:'Sí, siempre atado.',
  bertiz:'Sí, con correa de 1,5 metros como mucho. No puede entrar en el jardín histórico, los edificios ni la campa del aparcamiento.',control:'Sí, siempre controlado y sin molestar al ganado ni a la fauna.',
  plan:'La norma general de las reservas naturales no deja, pero este sitio tiene un plan más nuevo que no hemos podido leer. Pregunta antes de ir.'};
const PNO={no:1,prohibido:1};
const EST={cerrado:['⛔','Cerrado al público','#b3401f'],reserva:['🎟️','Hace falta reserva','#9a5b00'],senda:['🚶','Solo por el camino señalado','#9a5b00'],horario:['🕗','Con horario de visita','#9a5b00']};
const arbol=o=>{const [sp,lu]=String(o.d||'').split(' · '),c=(Object.entries(ARB).find(([a])=>(sp||'').startsWith(a))||[])[1],bi=(sp||'').split(' ').slice(0,2).join(' ');return {l:lu||'',d:(c?c.charAt(0).toUpperCase()+c.slice(1)+' ('+bi+')':bi)+'. '+(/s de |^Álamos|^Encinas|^Robles|^Pinos|^Abetos/.test(o.n)&&/^\S+s /.test(o.n)?'Árboles protegidos':'Árbol protegido')+' por ley, por su tamaño, su edad o su historia.',v:['No se puede subir al árbol, cortar ramas ni coger sus frutos.','No aparques ni hagas fuego debajo.'],r:29923};};
function datos(o){if(o.fig==='Monumento Natural')return arbol(o);const t=Object.assign({},tx(o)),g=o.fig;
  if(g==='Zona Húmeda'){t.d='Uno de los humedales que Navarra tiene en su inventario, por las aves de agua que crían o pasan el invierno en ellos.'+(t.a?' '+t.a:'');t.r=28246;}
  if(g==='Reserva Natural'){t.v=[...(t.v||[])];if(!t.v.some(x=>/acampar/.test(x)))t.v.push('No se puede acampar.');t.r=t.r||16315;}
  if(g==='Enclave Natural')t.v=['No se puede acampar.'];
  if(g==='Reserva Integral')t.v=[...(t.v||[]),'No se puede hacer ninguna otra actividad sin permiso.'];return t;}
window.epFicha=function(o){const el=$('epFicha');if(!el)return;if(!o){el.innerHTML='';return;}
  const t=datos(o),e=EST[t.e],F=de(o),w=t.w||((o.m.find(x=>/espaciosnaturales\.navarra/.test(x.url||''))||{}).url);
  el.innerHTML=`<div class="epC" style="border-color:${epCol(o.fig)}"><h3>${E(o.n)}</h3>${o.eu&&o.eu!==o.n?`<div class="epEu">${E(o.eu)}</div>`:''}${t.l?`<div class="epL">📍 ${E(t.l)}${o.ha?` · ${fmtN(o.ha,0)} ha`:''}</div>`:''}
   <div class="epF">${F.map(x=>`<span style="background:${epCol(x.fig)}">${E(T(NOM[x.fig]||x.fig))}</span>`).join('')}</div>
   ${t.d?`<p>${E(T(t.d))}</p>`:''}
   ${e||t.v||t.p?`<div class="epN"><b>${E(T(o.fig==='Monumento Natural'?'Normas':'¿Se puede entrar?'))}</b>${e?`<div class="epE" style="color:${e[2]}">${e[0]} ${E(T(e[1]))}</div>`:''}${(t.v||[]).map(x=>`<span class="epV">• ${E(T(x))}</span>`).join('')}${t.p?`<span class="epV">🐕 ${E(T(PERRO[t.p]))}</span>`:''}</div>`:''}
   <div class="epB"><a class="pr" href="${svMapa(o.pt[0],o.pt[1])}" target="_blank" rel="noopener">${E(T('Cómo llegar'))}</a>${w?`<a href="${E(w)}" target="_blank" rel="noopener">${E(T('Web oficial'))}</a>`:''}${t.r?`<a href="${LEX(t.r)}" target="_blank" rel="noopener">${E(T('Ver la norma'))}</a>`:`<a href="https://www.google.com/search?q=${encodeURIComponent(o.fig+' '+o.n+' Navarra')}" target="_blank" rel="noopener">${E(T('Más información'))}</a>`}</div>
   <p class="epS">${E(T('Las normas cambian: lo que mande el cartel del sitio va por delante.'))}</p></div>`;};
window.epAbre=function(k,quieto){const o=epJuntos().find(x=>x.k===k);if(!o)return;if(!conFig(o)){EPFIG='';const s=$('epFig');if(s)s.value='';epLista();}
  EPSEL=o;epFicha(o);const f=forma(o);if(f.r){let s=90,n=-90,w=180,e=-180;f.r.forEach(r=>r.forEach(([a,b])=>{s=Math.min(s,a);n=Math.max(n,a);w=Math.min(w,b);e=Math.max(e,b);}));EPM.fit(s,n,w,e);}else EPM.fit(o.pt[0]-.02,o.pt[0]+.02,o.pt[1]-.03,o.pt[1]+.03);
  if(!quieto)$('epFicha').scrollIntoView({behavior:'smooth',block:'start'});};

/* ---- mapa: una forma por sitio ---- */
window.epDraw=function(x,P,b){for(const o of epJuntos().filter(conFig)){const f=forma(o),c=epCol(f.fig),sel=EPSEL===o;
  if(f.r)for(const r of f.r){x.beginPath();r.forEach((q,i)=>{const [px,py]=P(q[0],q[1]);i?x.lineTo(px,py):x.moveTo(px,py);});x.closePath();x.fillStyle=c;x.globalAlpha=sel?.5:.22;x.fill();x.globalAlpha=1;x.strokeStyle=c;x.lineWidth=sel?3:1.2;x.stroke();}
  else{const [px,py]=P(f.pt[0],f.pt[1]);if(px<-9||py<-9||px>b.W+9||py>b.H+9)continue;x.beginPath();x.arc(px,py,sel?8:5,0,7);x.fillStyle=c;x.fill();x.strokeStyle='#fff';x.lineWidth=1.5;x.stroke();}}};
const area=r=>{let s=0;for(let i=0;i<r.length;i++){const a=r[i],b=r[(i+1)%r.length];s+=a[1]*b[0]-b[1]*a[0];}return Math.abs(s);};
window.epTap=function(px,py,M){const b=M.box(),ll=[b.n-(b.n-b.s)*py/b.H,b.w+(b.e-b.w)*px/b.W];let best=null,bd=16,ba=1e9;
  for(const o of epJuntos().filter(conFig)){const f=forma(o);if(f.r){if(bd<16&&!(best&&forma(best).r))continue;if(f.r.some(r=>czInside(ll,r))){const a=f.r.reduce((s,r)=>s+area(r),0);if(a<ba){ba=a;best=o;}}}
    else{const [x,y]=M.P(f.pt[0],f.pt[1]),d=Math.hypot(x-px,y-py);if(d<bd){bd=d;best=o;}}}
  EPSEL=best;epFicha(best);M.draw();};

/* ---- lista, imprescindibles y cerca de mí ---- */
const fila=(o,km)=>{const t=datos(o),e=EST[t.e];return `<button type="button" class="epR" data-k="${o.k}"><i style="background:${epCol(o.fig)}"></i><span><b>${E(o.n)}</b><small>${E(T(NOM[o.fig]||o.fig))}${t.l?' · '+E(t.l):''}</small>${e?`<small style="color:${e[2]};font-weight:700">${e[0]} ${E(T(e[1]))}</small>`:''}</span>${km!=null?`<em>${km<.05?E(T('Estás dentro')):fmtN(km,km<10?1:0)+' km'}</em>`:''}</button>`;};
const pulsa=el=>el.querySelectorAll('[data-k]').forEach(b=>b.onclick=()=>epAbre(b.dataset.k));
let TODOS=false,YO=null;
window.epLista=function(){const el=$('epList');if(!el)return;const q=SV_N($('epQ').value.trim()),L=epJuntos().filter(o=>conFig(o)&&(!q||SV_N(o.n+' '+(o.eu||'')+' '+o.m.map(x=>x.n).join(' ')+' '+(datos(o).l||'')).includes(q)));
  const D=new Map();if(YO)L.forEach(o=>D.set(o,lejos(o)));L.sort((a,b)=>YO?D.get(a)-D.get(b):a.n.localeCompare(b.n,'es'));const n=TODOS||q?L.length:YO?15:20;
  el.innerHTML=(L.length?L.slice(0,n).map(o=>fila(o,YO?D.get(o):null)).join(''):`<div class="note">${E(T('No hay ningún espacio con ese nombre.'))}</div>`)+(L.length>n?`<button type="button" class="epMas">${E(T('Ver los'))} ${L.length}</button>`:'');
  pulsa(el);const m=el.querySelector('.epMas');if(m)m.onclick=()=>{TODOS=true;epLista();};};
// distancia en km al borde (0 si estás dentro)
function lejos(o){const f=o.m[0],[la,lo]=YO,cx=Math.cos(la*Math.PI/180)*111.32,X=p=>(p[1]-lo)*cx,Y=p=>(p[0]-la)*110.57;if(!f.r)return Math.hypot(X(f.pt),Y(f.pt));
  let d=1e9;for(const r of f.r){if(czInside(YO,r))return 0;for(let i=0;i<r.length;i++){const a=r[i],b=r[(i+1)%r.length],x1=X(a),y1=Y(a),dx=X(b)-x1,dy=Y(b)-y1,l=dx*dx+dy*dy,t=l?Math.max(0,Math.min(1,-(x1*dx+y1*dy)/l)):0;d=Math.min(d,Math.hypot(x1+t*dx,y1+t*dy));}}return d;}
async function cerca(b){if(YO){YO=null;TODOS=false;b.textContent=T('Cerca de mí');b.setAttribute('aria-pressed','false');$('epCM').textContent='';return epLista();}
  $('epCM').textContent=T('Buscando dónde estás…');try{const p=await(typeof myPosFresca==='function'?myPosFresca():myPos());YO=[p.la,p.lo];TODOS=false;b.textContent=T('Ver por orden alfabético');b.setAttribute('aria-pressed','true');$('epCM').textContent=T('Distancia en línea recta. No es lo que hay por carretera.');epLista();}
  catch(e){$('epCM').textContent=T(e&&e.message||'No se ha podido saber dónde estás.');}}
const TOP=['PN1','PN2','PN3','RI1','RN25','RN16','RN14','RN27','RN20','RN12','ANR1','ANR2'];
window.epRender=function(){const G=epJuntos();$('epTop').innerHTML=TOP.map(k=>G.find(o=>o.k===k)).filter(Boolean).map(o=>fila(o)).join('');pulsa($('epTop'));if(!G.length)return;
  const sel=$('epFig');if(!sel.options.length){sel.innerHTML=`<option value="">${E(T('Todos los espacios'))} (${G.length})</option>`+ORD.map(f=>[f,G.filter(o=>o.m.some(x=>x.fig===f)).length]).filter(x=>x[1]).map(([f,n])=>`<option value="${E(f)}">${E(T(NOM[f]||f))} (${n})</option>`).join('');
    sel.onchange=()=>{EPFIG=sel.value;EPSEL=null;TODOS=false;epFicha(null);epLista();EPM.draw();};$('epQ').oninput=()=>{epLista();};}
  epLista();};

/* ---- qué significa cada nombre ---- */
const QUE=[['Parque Natural','Un territorio grande y bien conservado en el que se sigue viviendo y trabajando: hay ganado, leña y visitas, con normas.'],['Reserva Integral','La protección más fuerte. Se deja el bosque a su aire y casi todo está prohibido. Solo hay tres.'],['Reserva Natural','Un sitio de mucho valor: una foz, una laguna, un bosque. Conservarlo va por delante de la visita.'],
 ['Enclave Natural','Un trozo pequeño de naturaleza que merece guardarse, casi siempre un soto de río. Se permiten algunos usos.'],['Área Natural Recreativa','Un sitio natural preparado para pasar el día, como Orgi o Leurtza.'],['Paisaje Protegido','Un paisaje bonito y cuidado, con pueblos, campos y bosques.'],['Monumento Natural','En Navarra son 47 árboles o grupos de árboles especiales.'],
 ['Red Natura 2000 · ZEC','La red de naturaleza protegida de la Unión Europea. Cuida animales, plantas y bosques, y deja seguir con los usos de siempre.'],['Red Natura 2000 · ZEPA (aves)','Lo mismo, pero elegida por sus aves.'],['Zona Húmeda','Lagunas, balsas y embalses del inventario de Navarra. Está prohibido hacerlos desaparecer.']];
function monta(){const s=$('t-enp');if(!s||$('epCerca'))return;const st=document.createElement('style');st.textContent=`
#epFicha{scroll-margin-top:100px}#t-enp .epC{border:2px solid;border-radius:16px;padding:14px;margin-top:10px;background:var(--card,#fff);scroll-margin-top:110px}#t-enp .epC h3{margin:0;font-size:20px;line-height:1.25}#t-enp .epEu{font-size:15px;opacity:.8}#t-enp .epL{font-size:15px;margin-top:4px}#t-enp .epC p{font-size:16px;line-height:1.5;margin:10px 0 0}
#t-enp .epF{display:flex;flex-wrap:wrap;gap:6px;margin-top:8px}#t-enp .epF span{color:#fff;border-radius:99px;padding:3px 10px;font-size:13px;font-weight:700;text-shadow:0 1px 2px rgba(0,0,0,.55)}
#t-enp .epN{margin-top:12px;padding-top:10px;border-top:1px solid var(--line);font-size:15.5px;line-height:1.5}#t-enp .epN>div,#t-enp .epV{display:block;margin-top:4px}#t-enp .epE{font-weight:800}
#t-enp .epB{display:flex;flex-wrap:wrap;gap:8px;margin-top:12px}#t-enp .epB a,#t-enp .epCe{flex:1 1 auto;min-height:44px;display:flex;align-items:center;justify-content:center;border:1.5px solid #2f7a3a;border-radius:12px;padding:8px 14px;font:inherit;font-weight:700;font-size:15px;color:#1f5a29;background:#fff;text-decoration:none;cursor:pointer}#t-enp .epB a.pr{background:#2f7a3a;color:#fff}#t-enp .epCe{width:100%;margin-top:8px}
#t-enp .epC p.epS{font-size:13.5px;opacity:.8}
#t-enp .epR{display:flex;align-items:center;gap:10px;width:100%;min-height:52px;text-align:left;font:inherit;color:inherit;background:none;border:0;border-bottom:1px solid var(--line);padding:9px 2px;cursor:pointer}#t-enp .epR i{flex:0 0 12px;height:12px;border-radius:50%}#t-enp .epR span{flex:1;min-width:0}#t-enp .epR b{display:block;font-size:16px}#t-enp .epR small{display:block;font-size:14px;line-height:1.35}#t-enp .epR em{font-style:normal;font-weight:700;font-size:14.5px;white-space:nowrap}
#t-enp .epMas{width:100%;min-height:46px;margin-top:8px;border:0;border-radius:12px;background:#2f7a3a;color:#fff;font:inherit;font-weight:700;cursor:pointer}
#t-enp .epQu{border-bottom:1px solid var(--line);padding:9px 0;font-size:15.5px;line-height:1.45}#t-enp .epQu b{display:flex;align-items:center;gap:8px}#t-enp .epQu b i{width:12px;height:12px;border-radius:50%}`;document.head.appendChild(st);
  $('epQ').insertAdjacentHTML('afterend',`<button type="button" id="epCerca" class="epCe" aria-pressed="false">${E(T('Cerca de mí'))}</button><div id="epCM" class="note" role="status"></div>`);$('epQ').placeholder=T('Buscar por nombre o pueblo');$('epCerca').onclick=e=>cerca(e.currentTarget);
  const c=$('epTop').closest('.card').previousElementSibling;if(c&&c.querySelector('.note')){c.querySelector('.note').textContent=T('Navarra protege sus lugares más valiosos de varias maneras. Un mismo sitio puede tener más de una.');
    c.insertAdjacentHTML('beforeend',`<details style="margin-top:8px"><summary style="font-weight:700;min-height:40px;display:flex;align-items:center;cursor:pointer">${E(T('Qué significa cada nombre'))} ▾</summary>${QUE.map(([f,d])=>`<div class="epQu"><b><i style="background:${epCol(f)}"></i>${E(T(NOM[f]||f))}</b>${E(T(d))}</div>`).join('')}</details>`);}}
window.epInit=function(){monta();svLoad('enp-textos.js','ENP_TX',()=>svLoad('servicios.js','SERVICIOS',()=>{if(!EPM){EPM=NavMap('epc',(...a)=>epDraw(...a),(...a)=>epTap(...a));mapBtns('epc',EPM);}epRender();setTimeout(()=>{EPM.draw();EPM.base();},60);}));};
try{
Object.assign(I18N.eu,{'Cerca de mí':'Nigandik gertu','¿Se puede entrar?':'Sar daiteke?','Cómo llegar':'Nola iritsi','Web oficial':'Webgune ofiziala','Ver la norma':'Araua ikusi','Qué significa cada nombre':'Zer esan nahi duen izen bakoitzak','Hace falta reserva':'Erreserba behar da','Cerrado al público':'Itxita','Solo por el camino señalado':'Markatutako bidetik bakarrik','Con horario de visita':'Bisita-ordutegiarekin','Todos los espacios':'Gune guztiak','Estás dentro':'Barruan zaude'});
Object.assign(I18N.en,{'Cerca de mí':'Near me','¿Se puede entrar?':'Can you go in?','Cómo llegar':'Directions','Web oficial':'Official website','Ver la norma':'See the regulation','Qué significa cada nombre':'What each name means','Hace falta reserva':'Booking required','Cerrado al público':'Closed to the public','Solo por el camino señalado':'Marked path only','Con horario de visita':'Visiting hours apply','Todos los espacios':'All the areas','Estás dentro':'You are inside'});
Object.assign(I18N.fr,{'Cerca de mí':'Près de moi','¿Se puede entrar?':'Peut-on entrer ?','Cómo llegar':'Y aller','Web oficial':'Site officiel','Ver la norma':'Voir la règle','Qué significa cada nombre':'Ce que signifie chaque nom','Hace falta reserva':'Réservation obligatoire','Cerrado al público':'Fermé au public','Solo por el camino señalado':'Uniquement par le sentier balisé','Con horario de visita':'Avec horaires de visite','Todos los espacios':'Tous les espaces','Estás dentro':'Vous êtes dedans'});
}catch(e){}
})();
