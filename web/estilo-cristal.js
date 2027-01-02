/* =====================================================================
   🪟 ESTILO DE CRISTAL EN LAS SECCIONES (20 dic. 2026, Pedro: «¿podríamos poner así toda la aplicación?»)
   Lo mismo que el menú de cristal (menu-cristal.js), dentro de cada sección:
   - La foto de la sección arriba, a todo lo ancho, con el título grande y la firma «© autor».
   - Debajo, un panel verde oscuro que sube por encima de la foto (esquinas redondeadas).
   - Las tarjetas siguen claras, para que mapas, gráficas y tablas se lean bien (lienzo, pantalla 21).
   - Los desplegables (☰ de cada pantalla y los filtros) en cristal; sus listas se abren en oscuro.
   - Deporte: Deporte, Equipos y Categoría en desplegables, como en el lienzo (pantallas 19 y 20).
   Solo se aplica a las secciones que tienen foto de cabecera (#pvSec.cfFoto); el Inicio no se toca.
   Para quitarlo: borrar este archivo de index.html.
   ===================================================================== */
(function(){
const $=id=>document.getElementById(id);
const FUERA=new Set(['t-mtiempo','t-reyno']);   // el Inicio y la Historia de un Reyno (papel viejo) se quedan como están
const st=document.createElement('style');st.textContent=`
html body section.ecOn{position:relative;padding-bottom:24px;min-height:calc(100vh - 140px)}
/* 21 dic. 2026 (Sonia: «las fotos se redimensionan»): la entrada de cada sección (pvEntra, 0,35 s, en index.html) mueve la sección entera, y mientras algo se mueve
   el navegador mide la foto fija de fondo con el alto de TODA la página (62.000 px en Localidades) y al acabar la encoge de golpe. Con foto de fondo, sin esa entrada.
   NO poner transform, filter ni animaciones con transform en section.ecOn: vuelve el salto. */
html body.bna section.ecOn,html body section.ecOn{animation:none!important}
html body section.ecOn>#pvSec.cfFoto{position:relative;z-index:0;margin:0 calc(-1 * var(--ecPadR,0px)) 0 calc(-1 * var(--ecPadL,0px))!important;border-radius:0!important;height:210px!important;min-height:0!important;box-shadow:none!important;border:0!important}
html body section.ecOn>#pvSec.cfFoto .pvsT{bottom:38px!important;left:16px!important;right:16px!important}
html body section.ecOn>#pvSec.cfFoto .pvsT b{font-size:30px!important;font-weight:900!important;line-height:1.02!important;text-transform:uppercase;letter-spacing:.3px;text-shadow:0 1px 8px rgba(0,0,0,.5)}
html body section.ecOn>#pvSec.cfFoto .pvsT small{font-size:12.5px!important;margin-top:4px!important;opacity:.95}
html body section.ecOn>#pvSec .cfFirma{top:auto!important;bottom:32px!important;right:14px!important}
html body section.ecOn>#pvSec .cfLupa{top:12px!important;right:12px!important;bottom:auto!important}
html body section.ecOn>*:not(#pvSec):not(.ecFondo){position:relative;z-index:2}
html body section.ecOn>#pvSec+*{margin-top:8px!important}
/* 20 dic. 2026 (Pedro): como los paneles del menú, la foto de la sección de fondo en toda la pantalla y el contenido encima */
html body section.ecOn:before{content:"";position:fixed;left:0;right:0;top:0;bottom:0;z-index:1;pointer-events:none;
  background:linear-gradient(180deg,rgba(0,0,0,.12) 0,rgba(0,0,0,.38) 240px,rgba(0,0,0,.42) 100%),var(--ecFoto,none) center/cover no-repeat,#14261c}
html body section.ecOn.ecBlur:before{background:linear-gradient(180deg,rgba(0,0,0,.18) 0,rgba(0,0,0,.42) 240px,rgba(0,0,0,.46) 100%)}
html body section.ecOn.ecBlur{background:#14261c}
html body section.ecOn.ecBlur>.ecFondo{position:fixed;inset:-20px;z-index:0;pointer-events:none;background:var(--ecFoto,none) center/cover no-repeat;filter:blur(5px)}
/* 20 dic. 2026 (Sonia): Comarcas y valles. La foto de Txus, más alejada y arriba, para que se vea el valle; por debajo sigue la misma foto difuminada */
html body section.ecOn.ecValle:after{content:"";position:fixed;left:0;right:0;top:0;height:66vh;z-index:0;pointer-events:none;background:var(--ecFoto,none) 50% 0/cover no-repeat;
  -webkit-mask-image:linear-gradient(#000 70%,transparent);mask-image:linear-gradient(#000 70%,transparent)}
html body section.ecOn>#pvSec.cfFoto{background:none!important;z-index:2}
html body section.ecOn>#pvSec.cfFoto:before,html body section.ecOn>#pvSec.cfFoto:after{display:none!important}
html body section.ecOn>#pvSec.cfFoto .pvsT{bottom:22px!important}
html body section.ecOn>#pvSec .cfFirma{bottom:18px!important}
html body section.ecOn>.note,html body section.ecOn>p,html body section.ecOn>h2,html body section.ecOn>h3,html body section.ecOn>.cfCred,html body section.ecOn>.cfCred a,html body section.ecOn>.fsCred{color:rgba(255,255,255,.82)!important}
/* 21 dic. 2026 (Sonia: «los textos de final de página, casi siempre fuentes, no suelen verse»): el pie (fuente oficial, datos,
   proyecto independiente y crédito de la foto) en letra blanca sobre una franja oscura, para que se lea con cualquier foto detrás */
html body section.ecOn>.note:not(:empty),html body section.ecOn>.bnaPie,html body section.ecOn>.bnaLeg,html body section.ecOn>.cfCred,html body section.ecOn>.fsCred{color:#fff!important;opacity:1!important;background:rgba(12,22,16,.62)!important;border:0!important;border-radius:14px!important;padding:10px 12px!important;margin-left:0!important;margin-right:0!important;text-shadow:0 1px 2px rgba(0,0,0,.5)}
html body section.ecOn>.bnaPie *,html body section.ecOn>.bnaLeg *,html body section.ecOn>.cfCred *{color:#fff!important;opacity:1!important}
html body section.ecOn>.bnaPie .na,html body section.ecOn>.bnaLeg .na,html body section.ecOn>.note .na{color:#ff9d80!important}
/* 21 dic. 2026 (Sonia): las notas y los rótulos sueltos que van directamente sobre la foto (no dentro de un cuadro), en blanco */
html body section.ecOn>.note a,html body #t-montana.ecOn .mnMes,html body #t-montana.ecOn #mnBody>.note,html body #t-monte.ecOn #ruN,html body #t-sismo.ecOn>.row>.note,
html body #t-pueblos.ecOn #pbList>.note,html body #t-pueblos.ecOn #pbList>.note *,html body #t-super.ecOn #suSemana>.note,html body #t-cines.ecOn #ciL>.note,html body #t-padel.ecOn #pdV1>.note,html body #t-padel.ecOn #pdV1>.note a,html body #t-padel.ecOn #pdL>.note,
html body #t-gps.ecOn>.noFB>.note{color:#fff!important;opacity:1!important;text-shadow:0 1px 3px rgba(0,0,0,.75)}
html body section.ecOn>.note,html body section.ecOn>p{text-shadow:0 1px 3px rgba(0,0,0,.6)}
/* 21 dic. 2026 (Sonia): dentro de los cuadros claros, la segunda línea de cada fila (fecha, sitio…) era un gris muy flojo */
html body section.ecOn .st .s,html body section.ecOn .st .s>*:not(a):not(.pill){color:#556471!important}
/* 21 dic. 2026: los botones de cristal que van sobre la foto, con la foto difuminada detrás (como en el menú), para que la letra blanca se lea también con fotos claras o muy recargadas */
html body section.ecOn .ruHm .bnHm>.bnHmB,html body section.ecOn>.seg>button:not(.on),html body section.ecOn>div:not(.card)>.seg>button:not(.on),html body section.ecOn>div:not(.card):not(#pvSec):not(.m6Tabs):not(.bnHm)>button:not(.bnHmB):not(.on),html body section.ecOn>div:not(.card):not(#pvSec):not(.m6Tabs):not(.mapm)>div:not(.card):not(.bnHmL):not(.fbFila):not(.mapm)>button:not(.on){-webkit-backdrop-filter:blur(10px) brightness(.8);backdrop-filter:blur(10px) brightness(.8);text-shadow:0 1px 3px rgba(0,0,0,.5)}
html body #t-noticias.ecOn .iaPie{color:#556471!important}
/* ☰ de cada pantalla y filtros fuera de las tarjetas: cristal */
html body section.ecOn>.m6Tabs.m6Hm>.m6HmB,html body section.ecOn>.bnHm>.bnHmB,html body section.ecOn .ruHm .bnHm>.bnHmB{background:rgba(255,255,255,.14)!important;border:1px solid rgba(255,255,255,.38)!important;color:#fff!important;box-shadow:none!important;border-radius:14px!important;min-height:50px}
html body section.ecOn>.m6Tabs.m6Hm{margin-left:14px!important;margin-right:14px!important}
html body section.ecOn>.m6Tabs.m6Hm .m6HmI{display:none!important}
html body section.ecOn>.m6Tabs.m6Hm .m6HmT{padding-left:6px}
html body section.ecOn>.m6Tabs.m6Hm .m6HmF{color:#fff!important}
/* filtros dentro de las tarjetas claras: botón verde oscuro */
html body section.ecOn .card .bnHm>.bnHmB{background:#1f3a2a!important;border:0!important;color:#fff!important;box-shadow:none!important;border-radius:14px!important;min-height:50px}
html body section.ecOn .bnHm .bnHmT small{color:rgba(255,255,255,.75)!important;text-transform:uppercase;letter-spacing:.8px;font-size:10.5px!important}
html body section.ecOn .bnHm .bnHmT b{color:#fff!important}
html body section.ecOn .bnHm .bnHmF{background:rgba(255,255,255,.16)!important;color:#fff!important}
html body section.ecOn .bnHm.on>.bnHmB{background:#2e5a25!important}
/* las listas que se despliegan: en oscuro */
html body section.ecOn .m6Tabs.m6Hm>.m6HmL,html body section.ecOn .bnHm>.bnHmL{opacity:1!important;-webkit-backdrop-filter:none!important;backdrop-filter:none!important;background:#183024!important;border:1px solid rgba(255,255,255,.3)!important;box-shadow:0 12px 30px rgba(0,0,0,.4)!important}
html body section.ecOn .m6Tabs.m6Hm>.m6HmL>button,html body section.ecOn .bnHm>.bnHmL>button{color:#fff!important;background:transparent!important}
html body section.ecOn .m6Tabs.m6Hm>.m6HmL>button.on,html body section.ecOn .bnHm>.bnHmL>button.on{background:rgba(255,255,255,.18)!important;color:#fff!important}
html body section.ecOn .m6Tabs.m6Hm>.m6HmL>button b,html body section.ecOn .bnHm>.bnHmL>button b{color:#fff!important}
html body section.ecOn .bnHm:has(>.bnHmL:empty){display:none!important}
/* filas de botones fuera de las tarjetas (p. ej. Agenda cultural · Navarra en fiestas): cristal */
html body section.ecOn>.seg>button,html body section.ecOn>div:not(.card)>.seg>button,html body section.ecOn>div:not(.card):not(#pvSec):not(.m6Tabs):not(.bnHm)>button:not(.bnHmB),html body section.ecOn>div:not(.card):not(#pvSec):not(.m6Tabs):not(.mapm)>div:not(.card):not(.bnHmL):not(.fbFila):not(.mapm)>button{background:rgba(255,255,255,.14)!important;border:1px solid rgba(255,255,255,.38)!important;color:#fff!important;box-shadow:none!important}
html body section.ecOn>.seg>button.on,html body section.ecOn>div:not(.card)>.seg>button.on,html body section.ecOn>div:not(.card):not(#pvSec):not(.m6Tabs):not(.bnHm)>button.on,html body section.ecOn>div:not(.card):not(#pvSec):not(.m6Tabs):not(.mapm)>div:not(.card):not(.bnHmL):not(.fbFila):not(.mapm)>button.on{background:rgba(255,255,255,.92)!important;color:#14261c!important;border-color:transparent!important}
/* 20 dic. 2026 (Pedro): sin el desplegable de pantallas (☰ «Ahora», «Caudal»…): esas pantallas ya están en el panel del menú */
html body section.ecOn:not(#t-about):not(#t-fuentes):not(#t-creditos)>.m6Tabs{display:none!important}
/* los desplegables abiertos, por encima de las tarjetas de debajo (antes se abrían pero quedaban tapados) */
html body section.ecOn>*:focus-within,html body section.ecOn>*:has(.bnHm.abierto),html body section.ecOn>*:has(.m6Hm.abierto),html body section.ecOn>.bnHm.abierto{z-index:30!important}
/* Noticias BasatiNA: la firma de la foto solo al ampliarla */
html body #t-noticias.ecOn>#pvSec .cfFirma{display:none!important}
/* El tiempo: solo el buscador de pueblos (sin la lista desplegable) */
html body #t-tiempo select#tTown{display:none!important}
/* Embalses: cada embalse abierto, con sus recuadros a la vista (como en Ríos) */
html body #emList>.card.msPl .msMas,html body #emList>.card.msPl .msFl{display:none!important}
/* Ríos: el acceso a la previsión de los próximos días */
html body #t-caudal .card.ecSinEmb{display:none!important}
html body #ecPrev{display:flex;align-items:center;gap:12px;cursor:pointer}
html body #ecPrev .ecPrevT{flex:1;min-width:0}
html body #ecPrev .ecPrevT b{display:block;font-size:17px}
html body #ecPrev .ecPrevT small{display:block;font-size:13px;color:#5b6660;margin-top:3px;line-height:1.35}
html body #ecPrev .ecPrevF{flex:none;width:36px;height:36px;border-radius:50%;background:#1f3a2a;color:#fff;display:flex;align-items:center;justify-content:center}
/* 20 dic. 2026 (Pedro): las tarjetas blancas, un poco transparentes para que se integren con la foto (los mapas no cambian) */
html body section.ecOn>.card,html body section.ecOn>details.card,html body section.ecOn #tExtra .taC,html body section.ecOn #tNow~* .taC{background:rgba(255,255,255,.9)!important;-webkit-backdrop-filter:blur(8px);backdrop-filter:blur(8px)}
/* Carreteras: los radares, siempre a la vista debajo de la lista de incidencias */
html body #t-incid #radCard{display:block!important}
/* Deporte: los desplegables */
html body #t-deporte .ecDp{display:grid;grid-template-columns:minmax(0,1fr);gap:8px;margin-top:10px}
html body #t-deporte .ecDp .bnHm{margin:0;min-width:0}
html body #t-deporte .ecDp .bnHm.ecAncho{grid-column:1/-1}
`;document.head.appendChild(st);

/* ---------- qué secciones llevan el estilo ---------- */
/* secciones sin foto propia: la foto de su grupo del menú, con su firma */
function prestada(s){const pv=$('pvSec');if(!pv)return;
  if(pv.dataset.ecF&&(!s||pv.parentElement!==s||pv.dataset.ecF!==s.id)){pv.classList.remove('cfFoto');pv.style.backgroundImage='';const e=pv.querySelector(':scope>.cfFirma.ecF');if(e)e.remove();delete pv.dataset.ecF;}
  if(!s||FUERA.has(s.id)||pv.parentElement!==s||pv.classList.contains('cfFoto')||typeof window.mcFotoDe!=='function')return;
  const f=window.mcFotoDe(s.id.slice(2));if(!f)return;
  pv.dataset.ecF=s.id;pv.classList.add('cfFoto');pv.style.backgroundImage=`url('${f[0]}')`;
  if(f[1]&&!pv.querySelector(':scope>.cfFirma')){const e=document.createElement('em');e.className='cfFirma ecF';e.textContent=/^Ilustración/.test(f[1])?f[1]:'© '+f[1];pv.appendChild(e);}}
const NITIDA=new Set(['noticias']);   // fotos de cabecera que ya son grandes (no hace falta difuminarlas)
/* 20 dic. 2026 (Sonia): Localidades y Comarcas y valles, con su foto grande guardada en el móvil (sin esperar a otra) */
const PROPIA={pueblos:'foto-fondo-localidades.webp',comarcas:'foto-fondo-comarcas.webp'};
['setas','transp','ident','gas','moto','furgo','pedalea','emb','camino','camaras'].forEach(k=>{PROPIA[k]='foto-fondo-'+k+'.webp';});   // fotos «foto-subcarpeta-…» de Drive, ya con la forma del móvil
PROPIA.camaras='foto-fondo-camaras2.webp';   // 20 dic. 2026 (Sonia): el poste más a la derecha, que no quede debajo del título
/* 20 dic. 2026 (Sonia): Astronomía salía primero con la foto pequeña difuminada y al rato cambiaba a la grande (parecía que se redimensionaba): ahora la grande va guardada en el móvil.
   Plantas medicinales: foto-subcarpeta-plantas-medicinales de Drive, entera */
PROPIA.astro='foto-fondo-astro.webp';PROPIA.medic='foto-fondo-medic.webp';
/* 20 dic. 2026 (Sonia): El tiempo (foto-subcarpeta-eltiempo-Pedrito.jpg) y Energía (foto-subcarpeta-energia-Miren-IG.jpg), enteras y guardadas en el móvil */
PROPIA.tiempo='foto-fondo-tiempo.webp';PROPIA.energia='foto-fondo-energia.webp';
/* 21 dic. 2026 (Sonia): Para los peques salía primero con la rayuela y al momento saltaba a la foto antigua (el parque de noche): ahora solo la rayuela, girada para que se vea entera a lo alto.
   A pie: foto-a-pie.jpg de Drive. Historia de nuestra gente y Ayer y hoy: la foto nueva del apartado Historia (foto-ppal-historia.jpg de Drive) */
PROPIA.peques='foto-fondo-peques2.webp';   // 21 dic. 2026, noche (Sonia): foto-subcarpeta-juegos.jpg de Drive, la rayuela de frente
PROPIA.caudal='foto-fondo-rios.webp';   // 21 dic. 2026 (Sonia): Ríos, foto-subcarpeta-rios.jpg de Drive
PROPIA.monte='foto-fondo-monte.webp';PROPIA.voces=PROPIA.antes='foto-panel-historia.webp';
PROPIA.cultura='foto-panel-ocio.webp';
PROPIA.superadm='foto-fondo-comarcas.webp';   // 2 ene. 2027 (Sonia): panel de administración, con el valle de Txus
PROPIA.ajustes='foto-fondo-sismo.webp';   // 31 dic. 2026 (Sonia): Ajustes, con la Foz de Lumbier
window.ecPropia=Object.assign({},PROPIA);   // la lupa de la cabecera: estas se amplían tal cual; las de abajo están recortadas y la lupa sigue enseñando la entera
/* 21 dic. 2026 (Sonia: «sale una antes y luego otra»): estas enseñaban la pequeña difuminada mientras bajaban la grande de GitHub. Ahora TODAS las grandes van guardadas
   en el móvil y cada sección enseña una sola foto desde el principio. Para una sección nueva: su foto-fondo-*.webp en web/ y una línea aquí. */
Object.assign(PROPIA,{clima:'foto-panel-tiempo.webp',deporte:'foto-panel-deporte.webp',vias3:'foto-panel-movilidad.webp',buzon:'foto-panel-cuadrilla.webp'});
['biodiversidad','cerca','cines','mascotas','nieve','prev','radar','sismo'].forEach(k=>{PROPIA[k]='foto-fondo-'+k+'.webp';});
/* En la app las fotos ya están en el móvil: se van leyendo de una en una, con calma, para que al abrir la sección salgan al momento. En la web no (gastaría datos): solo las del grupo del menú que se abre */
const LEIDAS={};const lee=u=>LEIDAS[u]||(LEIDAS[u]=new Promise(ok=>{const i=new Image();i.onload=i.onerror=()=>ok(i);i.src=u;}));
if(location.protocol==='file:')setTimeout(async()=>{for(const u of new Set(Object.values(PROPIA))){await lee(u);await new Promise(r=>setTimeout(r,120));}},5000);
window.ecLee=L=>(L||[]).forEach(t=>{if(PROPIA[t])lee(PROPIA[t]);});
const fotoAdmin=t=>{const x=window.FOTOS_PROPIAS&&FOTOS_PROPIAS.cab&&FOTOS_PROPIAS.cab[t];return !!(x&&x.f);};
function fondo(s){const pv=$('pvSec');if(!pv)return;
  const m=(pv.style.backgroundImage||getComputedStyle(pv).backgroundImage||'').match(/url\((['"]?)([^'")]+)\1\)(?!.*url\()/);
  if(!m)return;const peq=m[2];let t=s.id.slice(2);if(t==='pueblos'&&document.querySelector('#pbTabs button.on[data-v="c"]'))t='comarcas';
  const valle=t==='comarcas'&&!fotoAdmin(t);if(s.classList.contains('ecValle')!==valle)s.classList.toggle('ecValle',valle);
  let fd=s.querySelector(':scope>.ecFondo');if(!fd){fd=document.createElement('div');fd.className='ecFondo';s.prepend(fd);}
  /* 20 dic. 2026: solo se toca si cambia. Escribir la clase aunque sea la misma despertaba al vigilante de abajo, que volvía a llamar aquí, sin parar (Comarcas y valles no dejaba bajar) */
  const pon=(u,nitida)=>{const v=`url('${u}')`;if(s.style.getPropertyValue('--ecFoto')!==v)s.style.setProperty('--ecFoto',v);if(s.classList.contains('ecBlur')===!!nitida)s.classList.toggle('ecBlur',!nitida);};
  if(PROPIA[t]&&!fotoAdmin(t)){pon(PROPIA[t],t!=='comarcas');return;}
  if(NITIDA.has(t)){pon(peq,true);return;}
  pon(peq,false);}
function marca(){try{prestada(document.querySelector('section.on'));}catch(e){}document.querySelectorAll('section.ecOn').forEach(s=>{if(!s.classList.contains('on')||!s.querySelector(':scope>#pvSec.cfFoto'))s.classList.remove('ecOn');});
  const s=document.querySelector('section.on');if(!s||FUERA.has(s.id))return;
  if(s.querySelector(':scope>#pvSec.cfFoto')){if(!s.classList.contains('ecOn'))s.classList.add('ecOn');try{fondo(s);}catch(e){}const c=getComputedStyle(s);s.style.setProperty('--ecPadL',c.paddingLeft);s.style.setProperty('--ecPadR',c.paddingRight);}}

/* ---------- Deporte: Deporte, Equipos y Categoría en desplegables ---------- */
function deporte(){const hm=window.bnHmFiltro;if(typeof hm!=='function')return;
  const d=$('dpDep'),g=$('dpGen'),c=$('dpComp'),gr=$('dpGrp');if(!d||!g||!c||d.dataset.bnHm)return;
  if(!d.querySelector('button'))return;   // aún sin pintar
  const box=document.createElement('div');box.className='ecDp';d.before(box);
  const f1=hm(d,'Deporte'),f2=hm(g,'Equipos'),f3=hm(c,()=>window.DP_CONCAT?'Categoría':'Liga'),f4=gr?hm(gr,'Liga'):null;
  if(f1)f1.classList.add('ecDpDep');[f1,f2,f3,f4].forEach(f=>{if(f)box.appendChild(f);});if(f3)f3.classList.add('ecAncho');if(f4)f4.classList.add('ecAncho');
  /* los desplegables de categoría y de liga solo se ven cuando tienen algo que elegir */
  [[f3,c],[f4,gr]].forEach(([f,o])=>{if(!f)return;const ve=()=>{f.style.display=o.querySelector('button')?'':'none';};ve();new MutationObserver(ve).observe(o,{childList:true});});}

/* ---------- Agenda cultural: el tipo (Conciertos, Teatro…) en un desplegable ---------- */
function agenda(){const hm=window.bnHmFiltro,c=$('agCat');if(typeof hm!=='function'||!c||c.dataset.bnHm||c.querySelectorAll('button').length<5)return;hm(c,'Tipo');}
/* «Todo» / «Todos» vuelve a salir como primera opción de los desplegables (ampliacion.js lo escondía en las filas de botones) */
const todo=id=>{const b=document.querySelector('#'+id+'>button[data-v=""]');if(b&&b.style.display==='none')b.style.display='';};
try{if(typeof agRender==='function'){const _a=agRender;agRender=async function(){const r=await _a.apply(this,arguments);todo('agCat');return r;};}}catch(e){}
try{if(typeof dpRender==='function'){const _d=dpRender;dpRender=async function(){const r=await _d.apply(this,arguments);todo('dpDep');return r;};}}catch(e){}
/* ---------- Embalses abiertos ---------- */
function embalses(){document.querySelectorAll('#emList>.card.msPl:not(.abierto)').forEach(c=>c.classList.add('abierto'));}
/* ---------- Ríos: sin los embalses (tienen su pestaña) y con la previsión de los próximos días ---------- */
function rios(){const s=$('t-caudal');if(!s)return;
  s.querySelectorAll('.card').forEach(c=>{if(c.id==='ecPrev')return;const b=c.querySelector(':scope>b,:scope>.msCab b');const t=(b&&b.textContent||'').trim();
    if(/^🏔️/.test(t)||/^Embalse/i.test(t.replace(/^\W+/,'')))c.classList.add('ecSinEmb');});
  if(!$('ecPrev')){const c=document.createElement('div');c.className='card';c.id='ecPrev';c.setAttribute('role','button');c.tabIndex=0;
    c.innerHTML='<span class="ecPrevT"><b>🔮 Previsión de los próximos días</b><small>El Arga y sus afluentes, con la lluvia que se espera para los próximos 3 días</small></span><span class="ecPrevF" aria-hidden="true">›</span>';
    c.onclick=()=>showTab('prev');c.onkeydown=e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();showTab('prev');}};
    const pv=s.querySelector(':scope>#pvSec');const ref=s.querySelector(':scope>.m6Tabs')||pv;if(ref)ref.after(c);else s.prepend(c);}
  else{const pv=s.querySelector(':scope>#pvSec');const e=$('ecPrev');if(pv&&e.previousElementSibling!==pv&&!(e.previousElementSibling&&e.previousElementSibling.classList.contains('m6Tabs')))pv.after(e);}}
function repasa(){try{embalses();}catch(e){}try{rios();}catch(e){}todo('agCat');todo('dpDep');try{marca();}catch(e){}try{deporte();}catch(e){}try{agenda();}catch(e){}}
let tm=0;const pide=()=>{if(!tm)tm=setTimeout(()=>{tm=0;repasa();},60);};
if(typeof window.showTab==='function'){const _st=window.showTab;window.showTab=function(){const r=_st.apply(this,arguments);try{marca();}catch(e){}pide();setTimeout(repasa,400);setTimeout(repasa,1200);return r;};}
// la foto de cabecera se pone un poco después de abrir la sección
const pv=$('pvSec');if(pv)new MutationObserver(()=>{try{marca();}catch(e){}pide();}).observe(pv,{attributes:true,attributeFilter:['class','style']});
const wrap=document.querySelector('.wrap');if(wrap)new MutationObserver(pide).observe(wrap,{childList:true});
document.querySelectorAll('section').forEach(s=>new MutationObserver(pide).observe(s,{attributes:true,attributeFilter:['class']}));
['t-deporte','t-cultura','t-caudal','emList'].forEach(k=>{const x=$(k);if(x)new MutationObserver(pide).observe(x,{childList:true,subtree:true});});
try{const I=window.I18N;if(I){Object.assign(I.eu||(I.eu={}),{'Deporte':'Kirola','Equipos':'Taldeak'});Object.assign(I.en||(I.en={}),{'Deporte':'Sport','Equipos':'Teams','Categoría':'Category'});Object.assign(I.fr||(I.fr={}),{'Deporte':'Sport','Equipos':'Équipes','Categoría':'Catégorie'});}}catch(e){}
repasa();
})();
