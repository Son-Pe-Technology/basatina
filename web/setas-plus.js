/* =====================================================================
   🍄 ÍNDICE SETERO, SEGUNDA PARTE (30 dic. 2026): mapa, qué se ve este mes, las que matan y permisos
   El cálculo sigue en setas.js. Reglas de esta pantalla:
   - NUNCA decir «comestible» ni dar trucos para «saber que es segura». El BOE solo dice cuáles se pueden vender (bnBoe, flora-fauna.js).
   - Mapa: cada municipio toma el color del punto de cálculo más cercano (SE_Z).
   - Qué se ve este mes: citas reales de GBIF en Navarra en este mes, de cualquier año (campo m de especies.js).
   - MATAN: con cuál se confunde y cuándo salen los síntomas, según la guía de micetismos de GU.
   - PERMISOS: leídos el 30 dic. 2026. Repasar precios cada otoño.
   ===================================================================== */
(()=>{'use strict';
const $=i=>document.getElementById(i),E=s=>String(s==null?'':s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c])),T=t=>typeof trT==='function'?trT(t):t;
if(!$('seExtra')||!window.SE_Z)return;
const GU=['Guía de actuación ante sospecha de intoxicación por setas (grupo de trabajo de hospitales)','https://www.sopeba.org/uploaded_files/links/sp_450.pdf'],BOE=['BOE: Real Decreto 30/2009, setas para la venta','https://www.boe.es/buscar/act.php?id=BOE-A-2009-1110'];
const COL={a:'#2e7d32',m:'#d08a00',b:'#8d8d8d'},NIV={a:'Alto',m:'Medio',b:'Bajo'},MES=['enero','febrero','marzo','abril','mayo','junio','julio','agosto','septiembre','octubre','noviembre','diciembre'];
/* [científico, nombre, qué hace, [[científico, nombre] con la que se confunde]] */
const MATAN=[
 ['Amanita phalloides','Oronja verde','Puede matar: destroza el hígado. Es la que más muertes causa. Las molestias tardan de 6 a 24 horas.',[['Russula virescens','Gibelurdin'],['Russula cyanoxantha','Carbonera']]],
 ['Amanita virosa','Oronja fétida, y su hermana la oronja blanca','Pueden matar igual que la oronja verde. Son blancas del todo.',[['Agaricus campestris','Champiñón de prado'],['Calocybe gambosa','Perretxiko']]],
 ['Lepiota brunneoincarnata','Lepiota marrón rojiza','Puede matar. Es pequeña. Las molestias tardan de 7 a 48 horas.',[['Macrolepiota procera','Parasol']]],
 ['Galerina marginata','Galerina rebordeada','Puede matar: su veneno es como el de la oronja verde. Crece sobre madera.',[['Kuehneromyces mutabilis','Foliota cambiante']]],
 ['Cortinarius orellanus','Cortinario mortal','Puede matar: ataca a los riñones. Las molestias tardan entre 2 y 20 días, cuando ya nadie se acuerda de las setas.',[]],
 ['Gyromitra esculenta','Falsa colmenilla','Es muy tóxica. Las molestias tardan de 6 a 12 horas.',[['Morchella esculenta','Colmenilla']]],
 ['Entoloma sinuatum','Entoloma lívido, la seta pérfida','Da una intoxicación grave del estómago y el intestino, a veces en menos de una hora.',[['Calocybe gambosa','Perretxiko'],['Clitocybe nebularis','Pardilla']]],
 ['Tricholoma equestre','Seta de los caballeros','Se comió durante años. Hoy está en la lista de setas venenosas del BOE.',[]]];
const PERM=[
 ['Ultzama',['Un día: 7 €. Fin de semana: 12 €.','Todo el año: 85 €. Solo entre semana, o solo fines de semana: 55 €.','Hasta 8 kg por persona y día.'],'https://www.parquemicologico.com/permisos/','Se saca por internet y hay que llevarlo impreso: en el móvil no vale.',[['Parque Micológico de Ultzama','https://www.parquemicologico.com/permisos/'],['Guía Rutas: permisos de setas','https://guiarutas.es/guias/setas-donde-recoger-legal/']]],
 ['Erro y Roncesvalles',['Un día: 5 €.','Del 1 de junio al 1 de junio: 80 €. Solo entre semana, o solo fines de semana y festivos: 50 €.','Hasta 8 kg por persona y día.'],'https://www.parquemicologicoerro.com/permisos/','Por internet (impreso, en el móvil no vale), en la oficina de Bizkarreta-Gerendiain o en los bares y tiendas que lo venden.',[['Parque Micológico Erro-Roncesvalles','https://www.parquemicologicoerro.com/permisos/']]],
 ['Aezkoa',['Un día: 8 €. Todo el año: 90 €.','Hasta 8 kg por persona y día.'],'','Son los precios de la ordenanza de 2014. Pregunta antes en la Junta del Valle, en Aribe.',[['Guía Rutas: permisos de setas','https://guiarutas.es/guias/setas-donde-recoger-legal/']]],
 ['Salazar',['Un día: 8 €. Todo el año: 80 €.','Hasta 8 kg por persona y día.'],'','Son los precios de la ordenanza de 2019. Pregunta antes en la Junta del Valle, en Ezcároz.',[['Guía Rutas: permisos de setas','https://guiarutas.es/guias/setas-donde-recoger-legal/']]]];
const OTROS='Roncal, Uztárroz, Bigüézal, Valcarlos, Hiriberri/Villanueva de Aezkoa, Castillonuevo, Garralda, Urraúl Alto, Abaurrea Alta, Abaurrea Baja, Azparren y Torralba del Río (trufa)';

const st=document.createElement('style');st.textContent=`
#seMap{width:100%;height:410px;border-radius:14px;display:block;margin-top:10px}
.seLey{display:flex;flex-wrap:wrap;gap:6px 16px;margin-top:8px;font-size:14px}.seLey span{display:flex;align-items:center;gap:6px}.seLey i{width:16px;height:16px;border-radius:4px;flex:none}
.seG{display:grid;grid-template-columns:repeat(auto-fill,minmax(150px,1fr));gap:12px;margin-top:12px}
.seS{min-width:0;font-size:14px;line-height:1.35}.seS button{all:unset;box-sizing:border-box;cursor:pointer;display:block;width:100%}.seS button:focus-visible{outline:3px solid #2e7d32;outline-offset:2px;border-radius:12px}
.seS img,.seS .v{width:100%;height:130px;object-fit:cover;border-radius:12px;display:block;background:rgba(0,0,0,.07)}.seS b{display:block;font-size:15.5px;margin-top:6px}.seS i{font-size:13px}
.seS small{display:block;font-size:12px;color:var(--mut);overflow-wrap:anywhere;margin-top:3px}.seS small a{color:inherit}
.seT{display:inline-block;margin-top:4px;padding:2px 8px;border-radius:8px;font-size:12.5px;font-weight:700;background:#e6f0e7;color:#1f5a29}.seT.x{background:#a02c12;color:#fff}.seT.o{background:#fff0cc;color:#5c4100}
.seM{border-top:1px solid var(--line)}.seM>summary{min-height:54px;padding:8px 2px;cursor:pointer;list-style:none;display:flex;align-items:center;gap:8px}.seM>summary::-webkit-details-marker{display:none}.seM>summary>span{flex:1;min-width:0;font-weight:700;font-size:16px}.seM>summary>span i{display:block;font-weight:400;font-size:14px}.seM>summary::after{content:"▾";font-size:17px}.seM[open]>summary::after{content:"▴"}
.seM .c{padding:0 0 16px;font-size:15.5px;line-height:1.5}.seM p{margin:0 0 6px}.seM .k{display:block;font-weight:700;margin-top:10px}
.seAv{margin-top:10px;padding:12px;border-radius:14px;background:#fdeee9;color:#5c1a0a;font-size:15px;line-height:1.5}.seAv a{color:inherit;font-weight:700}
.seBt{display:block;box-sizing:border-box;width:100%;text-align:center;padding:12px;margin-top:10px;border-radius:12px;border:1.5px solid #2f7a3a;color:#1f5a29!important;background:#fff;font:inherit;font-weight:700;text-decoration:none;cursor:pointer}`;document.head.appendChild(st);

$('seMapaC').innerHTML=`<div class="card"><b>${E(T('El mapa de hoy'))}</b><canvas id="seMap" role="img" aria-label="${E(T('Mapa de Navarra con el índice setero por zonas'))}"></canvas>
 <div class="seLey">${['a','m','b'].map(k=>`<span><i style="background:${COL[k]}"></i>${E(T(NIV[k]))}</span>`).join('')}</div><div class="note" style="margin-top:6px">${E(T('Toca el mapa para ver el porqué. El color es de toda la zona, no de un monte en concreto.'))}</div></div>`;
$('seExtra').innerHTML=`<div class="card"><b id="seMesT"></b> ${fuN([['GBIF: citas de setas en Navarra','https://www.gbif.org']])}<div class="note">${E(T('Las que más gente ha apuntado en Navarra en este mes, contando todos los años. Hay buenas y malas mezcladas, como en el monte.'))}</div><div class="seG" id="seMes"></div>
  <div class="note" style="margin-top:12px">${E(T('«Se puede vender» solo quiere decir que el BOE deja venderla a un profesional. No quiere decir que la tuya lo sea.'))} ${fuN([BOE])}</div></div>
 <div class="card"><b>☠️ ${E(T('Las que matan, y con cuál se confunden'))}</b> ${fuN([GU])}<div class="seAv">${E(T('Las fotos son para que veas cuánto se parecen, no para decidir si una se come. Una foto no basta nunca.'))}</div><div id="seMat">
  ${MATAN.map((m,i)=>`<details class="seM" data-i="${i}"><summary><span>${E(T(m[1]))}<i>${E(m[0])}</i></span></summary><div class="c"></div></details>`).join('')}</div>
  <div class="seAv"><b>${E(T('¿Has comido una y dudas? Llama ya, aunque estés bien.'))}</b> ${E(T('Las peores tardan muchas horas en dar la cara, y a veces parece que mejoras justo antes de empeorar. Cocinarlas no les quita el veneno.'))}<br><a href="tel:112">112</a> · ${E(T('Toxicología'))}: <a href="tel:915620420">91 562 04 20</a></div></div>
 <div class="card"><b>${E(T('Permisos: dónde hace falta y cuánto cuesta'))}</b>
  ${PERM.map(p=>`<details class="seM"><summary><span>${E(p[0])}<i>${E(T(p[1][0]))}</i></span></summary><div class="c">${p[1].map(x=>`<p>${E(T(x))}</p>`).join('')}<p>${E(T(p[3]))} ${fuN(p[4])}</p>${p[2]?`<a class="seBt" href="${E(p[2])}" target="_blank" rel="noopener">${E(T('Sacar el permiso'))}</a>`:''}</div></details>`).join('')}
  <details class="seM"><summary><span>${E(T('Otros montes acotados'))}</span></summary><div class="c"><p>${E(OTROS)}. ${fuN([['Noticias de Navarra, 2021','https://www.noticiasdenavarra.com']])}</p><p>${E(T('La lista es de 2021 y puede haber cambiado. Mira siempre los carteles al entrar en el monte y pregunta en el ayuntamiento.'))}</p></div></details>
  <details class="seM"><summary><span>${E(T('Fuera de los acotados'))}</span></summary><div class="c"><p>${E(T('En Navarra no hay un tope en kilos: se cuentan setas. El Reglamento de Montes permite dejarlo en 30 por persona y día para las especies que diga el Gobierno de Navarra. Si no pasas de 30, vas bien.'))} ${fuN([['Decreto Foral 59/1992, Reglamento de Montes (resumen de Guía Rutas)','https://guiarutas.es/guias/setas-donde-recoger-legal/']])}</p></div></details>
  <div class="note" style="margin-top:8px">${E(T('En Ultzama y Erro no se puede coger de noche ni llevarse las de menos de 4 cm de sombrero, y el permiso se deja a la vista en el coche. Precios vistos el 30 de diciembre de 2026.'))}</div></div>`;

/* ---- mapa ---- */
let M=null,Z=null,LV={};
const cerca=pt=>{let b=0,d=1e9;SE_Z.forEach((z,i)=>{const x=(z[1]-pt[0])**2+((z[2]-pt[1])*.735)**2;if(x<d){d=x;b=i;}});return b;};
const anillo=(x,P,r)=>{r.forEach((q,i)=>{const [a,b]=P(q[0],q[1]);i?x.lineTo(a,b):x.moveTo(a,b);});x.closePath();};
function dibuja(x,P){if(!Z)return;for(const m of Z){const c=LV[m.z];if(!c)continue;x.beginPath();m.r.forEach(r=>anillo(x,P,r));x.globalAlpha=.62;x.fillStyle=COL[c];x.fill();x.globalAlpha=1;x.strokeStyle='rgba(255,255,255,.55)';x.lineWidth=.7;x.stroke();}}
function toca(px,py){if(!Z||!M)return;const b=M.box(),p=[b.n-(b.n-b.s)*py/b.H,b.w+(b.e-b.w)*px/b.W],m=Z.find(m=>m.r.some(r=>czInside(p,r)));if(m)seAbre(m.z);}
window.sePlus=function(){const D=seDatos();if(!D)return;LV={};SE_Z.forEach((z,i)=>{const r=D.d[i]&&seCalc(D.d[i]);if(r)LV[i]=r.niv;});if(M)M.draw();};
/* ---- fotos ---- */
const especies=()=>new Promise(r=>window.ESPECIES?r():svLoad('especies.js','ESPECIES',r));
async function carta(s,n,ta){const o=(window.ESPECIES?ESPECIES.e:[]).find(e=>e.s===s),d=window.bnDetalle?await bnDetalle(s):null,p=d&&(d[1].ph||[])[0],b=o&&window.bnBoe?bnBoe(o):null;
  const et=!b?'':b.t==='tox'?'<span class="seT x">☠️ '+E(T('Tóxica'))+'</span>':b.t==='ojo'?'<span class="seT o">'+E(T('Tóxica en crudo'))+'</span>':b.t==='ven'&&/cultivada/.test(b.h)?'<span class="seT o">'+E(T('Solo se vende la cultivada'))+'</span>':b.t==='ven'&&ta?'<span class="seT">'+E(T('Se puede vender'))+'</span>':'';
  return `<div class="seS"><button type="button" data-s="${E(s)}"${o?'':' disabled'}>${p&&p.t?`<img src="${E(p.t)}" alt="${E(n)}" loading="lazy" referrerpolicy="no-referrer">`:'<span class="v"></span>'}<b>${E(n)}</b><i>${E(s)}</i></button>${et}${p?`<small>${E(T('Foto'))}: ${/^https?:/.test(p.s||'')?`<a href="${E(p.s)}" data-fuu="${E(p.s)}">${E(p.a||T('autor sin nombre'))}</a>`:E(p.a||'')}${p.l?' · '+E(p.l):''}</small>`:''}</div>`;}
$('seExtra').addEventListener('click',e=>{const b=e.target.closest('button[data-s]');if(b&&window.bnFicha)bnFicha(b.dataset.s);});
let HE=false;
window.sePlusAbre=async function(){
  if(!M)M=NavMap('seMap',dibuja,toca);
  if(!Z)window.amTerri(()=>{const G=window.TERRI;if(!G)return;Z=Object.values(G.mun).filter(m=>m.r).map(m=>({r:m.r,z:cerca(m.pt)}));sePlus();M.draw();});
  setTimeout(()=>{M.base();M.draw();},60);sePlus();
  if(HE)return;HE=true;const mm=new Date().getMonth();$('seMesT').textContent=T('Setas que se ven en '+MES[mm]);
  await especies();if(!window.ESPECIES){HE=false;return;}
  const L=ESPECIES.e.filter(o=>o.tp==='Setas'&&o.m&&o.m[mm]>=3&&/^(tox|ven|ojo)$/.test((bnBoe(o)||{}).t)).sort((a,b)=>b.m[mm]-a.m[mm]).slice(0,10);
  $('seMes').innerHTML=(await Promise.all(L.map(o=>carta(o.s,o.n,1)))).join('')||`<div class="note">${E(T('Este mes casi no hay citas.'))}</div>`;};
$('seMat').querySelectorAll('details').forEach(d=>d.ontoggle=async()=>{const c=d.querySelector('.c');if(!d.open||c.dataset.ya)return;c.dataset.ya=1;const m=MATAN[+d.dataset.i];await especies();
  const a=await carta(m[0],m[1].split(/,| y /)[0]),b=await Promise.all(m[3].map(x=>carta(x[0],x[1])));
  c.innerHTML=`<p>${E(T(m[2]))}</p>${b.length?`<span class="k">⚠️ ${E(T('Se confunde con'))}: ${m[3].map(x=>E(x[1])).join(T(' y '))}</span>`:''}<div class="seG">${a}${b.join('')}</div>`;});
try{Object.assign(I18N.eu,{'El mapa de hoy':'Gaurko mapa','Alto':'Altua','Medio':'Ertaina','Bajo':'Baxua','Tóxica':'Toxikoa','Se confunde con':'Honekin nahasten da','Las que matan, y con cuál se confunden':'Hiltzen dutenak, eta zeinekin nahasten diren','Permisos: dónde hace falta y cuánto cuesta':'Baimenak: non behar den eta zenbat balio duen','Sacar el permiso':'Baimena atera','¿Has comido una y dudas? Llama ya, aunque estés bien.':'Jan duzu eta zalantzan zaude? Deitu orain, ondo egon arren.'});
Object.assign(I18N.en,{'El mapa de hoy':"Today's map",'Alto':'High','Medio':'Medium','Bajo':'Low','Tóxica':'Poisonous','Se confunde con':'Mistaken for','Las que matan, y con cuál se confunden':'The deadly ones, and what they are mistaken for','Permisos: dónde hace falta y cuánto cuesta':'Permits: where you need one and the price','Sacar el permiso':'Get the permit','¿Has comido una y dudas? Llama ya, aunque estés bien.':'Eaten one and not sure? Call now, even if you feel fine.'});
Object.assign(I18N.fr,{'El mapa de hoy':"La carte d'aujourd'hui",'Alto':'Élevé','Medio':'Moyen','Bajo':'Faible','Tóxica':'Toxique','Se confunde con':'Confondue avec','Las que matan, y con cuál se confunden':'Les mortelles, et avec quoi on les confond','Permisos: dónde hace falta y cuánto cuesta':'Permis : où il en faut et combien ça coûte','Sacar el permiso':'Prendre le permis','¿Has comido una y dudas? Llama ya, aunque estés bien.':'Vous en avez mangé et vous doutez ? Appelez tout de suite, même si tout va bien.'});}catch(e){}
})();
