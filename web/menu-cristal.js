/* =====================================================================
   ☰ MENÚ DE CRISTAL (20 dic. 2026, elegido por Pedro y Sonia en el lienzo de diseño: pantallas 10, 14, 17 y 18)
   - Una sola foto de fondo y 12 botones de cristal en dos columnas.
   - Al tocar un grupo sube un panel de cristal oscuro que ocupa casi toda la pantalla; arriba queda
     una franja con la foto del grupo, su nombre, la firma «© autor» y la X para volver al menú.
   - Deporte: un botón por deporte (solo los que tienen partidos en deporte/partidos.json) y los que
     tienen pantalla propia (Montaña y escalada, Deporte rural, Deporte adaptado, Pádel).
   - Para los peques va directo (tiene una sola pantalla).
   CÓMO FUNCIONA (para no romper nada):
   - El menú de siempre (#drawer y lo que monta menu6.js) sigue existiendo, escondido. Este menú se pinta
     dentro del mismo #drawer, así menu(true)/menu(false), el botón «atrás» y la barra de abajo siguen igual.
   - Al tocar un apartado se pulsa el botón de siempre (si existe): así siguen funcionando la puerta de la
     Cuadrilla, el contador, el «atrás» que vuelve a la carpeta, etc.
   - Para quitarlo: borrar este archivo de index.html y vuelve el menú de antes.
   ===================================================================== */
(function(){
const $=id=>document.getElementById(id);
const dr=$('drawer');if(!dr)return;
const X=s=>String(s==null?'':s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));

/* ---------- los 12 grupos: [nombre, foto, autor de la foto, apartados] ---------- */
/* 20 dic. 2026 (Sonia): ni «Toca una sección» en el menú ni «Elige un apartado» en los grupos (se queda el hueco para que no se mueva nada) */
const DEP='__deporte__',SOLO='__solo__';
const GRUPOS=[
 ['Noticias','foto-menu-noticias.webp','Miren I.G.',['noticias','titulares']],   // 20 dic. 2026: la máquina de escribir, foto de Miren
 /* 20 dic. 2026 (Sonia): cada panel lleva UNA sola foto, ya grande y guardada en el móvil (foto-panel-*.webp); antes salía primero la pequeña y luego otra.
    5.º y 6.º dato: foto del panel y su autor (si no están, la 2.ª y el 3.º). La 2.ª sigue siendo la de las secciones sin foto propia (mcFotoDe). */
 ['Tiempo y ríos','foto-panel-tiempo.webp','Pedrito',['tiempo','radar','astro','energia','caudal','emb','hist','sismo','clima']],
 ['Localidades','foto-panel-localidades.webp','Sonia',['pueblos','comarcas']],
 ['Naturaleza','foto-panel-naturaleza2.webp','Pedrito',['biodiversidad','ident','enp','medic','setas']],   // 20 dic. 2026 (Sonia): la ardilla (foto-ppal-naturaleza.jpg de Drive)
 ['Rutas y Escapadas','foto-cab2-monte.webp','Sonia',['monte','camino','pedalea','moto','picnic','furgo','arte','comparteruta'],'foto-panel-rutas.webp','Sonia'],   // 20 dic. 2026 (Sonia): la pareja en el hayedo (foto-ppal-rutas-y-escapadas.jpg de Drive)
 ['Movilidad','foto-moverse-tren.webp','Pedrito',['gps','incid','camaras','vias3','gas','transp','bus'],'foto-panel-movilidad.webp','Sonia'],
 ['Día a día en Navarra','foto-menu-vivir.webp','Pedrito',['comer','dormir','cocina','super','temporada','farmacia','desa','centros','salud','voluntariado','mascotas'],'foto-panel-diaadia.webp','Pedrito'],
 /* 20 dic. 2026 (Sonia): antes «Ocio»; cada tipo de la agenda es un apartado (agenda-cultural.js) y Juegos pasa a la Cuadrilla */
 ['Agenda cultural','foto-menu-ocio.webp','Pedrito',['agcalendario','cines','agteatro','agconciertos','agexpo','agtalleres','agdanza','agfiestas','agotros'],'foto-panel-ocio.webp','Sonia'],
 ['Deporte','foto-cab2-deporte.webp','Pedrito',DEP,'foto-panel-deporte.webp','Pedrito'],
 ['Para los peques','foto-cab2-peques2.webp','Pedrito',SOLO+'peques'],
 ['Historia','foto-panel-historia.webp','Sonia',['reyno','voces','antes']],
 ['Cuadrilla BasatiNA','foto-menu-cuadrilla2.webp','Sonia',['comunidad','fotos','juegos','buzon','refranes','enviar'],'foto-panel-cuadrilla.webp','Miren I.G.']];
/* nombre y línea corta de cada apartado */
const N={noticias:['Noticias BasatiNA','Las noticias de Navarra'],titulares:['Titulares de otros medios','Periódicos y radios de Navarra'],
 tiempo:['El tiempo','Ahora y previsión, pueblo a pueblo'],radar:['Radar y satélite','La lluvia en directo'],nieve:['Nieve'],astro:['Astronomía','El cielo y las estrellas'],
 energia:['Energía','El sol y el viento, hoy'],clima:['Histórico del clima','Tu pueblo, desde 1950'],caudal:['Ríos','Caudal y previsión'],emb:['Embalses','Entradas, salidas y niveles'],hist:['Riadas','Crecidas antiguas y mapa'],
 prev:['Previsión de los ríos','Los próximos días'],sismo:['Actividad sísmica','Terremotos y fallas'],
 pueblos:['Localidades','Todos los pueblos de Navarra'],comarcas:['Comarcas y valles','Comarcas, valles y merindades'],
 biodiversidad:['Flora y fauna','Especies y temporada'],ident:['Identificar','Plantas y aves con una foto'],enp:['Espacios protegidos'],
 medic:['Plantas medicinales'],setas:['Índice setero','Cómo viene la temporada'],arte:['Cultura y arte','Iglesias, castillos, dólmenes y museos'],
 monte:['A pie'],camino:['Camino de Santiago'],pedalea:['En bici'],moto:['En moto'],picnic:['De picnic'],furgo:['En furgo'],comparteruta:['Comparte tu ruta'],
 gps:['GPS','La carretera más rápida'],incid:['Carreteras','Incidencias, obras y cortes'],radares:['Radares','Fijos y de tramo'],camaras:['Cámaras','En directo'],
 vias3:['Tiempo en carretera'],gas:['Gasolineras','Precios de hoy'],transp:['Recarga eléctrica'],bus:['Transporte público','Villavesas, autobuses y tren'],
 comer:['Restaurantes'],dormir:['Alojamientos'],cocina:['Cocina tradicional'],super:['Mercados y supermercados'],temporada:['Productos de temporada'],
 farmacia:['Farmacias'],desa:['Puntos DESA','Desfibriladores cerca de ti'],centros:['Centros de salud'],salud:['Tiempo y salud'],
 voluntariado:['Voluntariado','Echa una mano'],mascotas:['Peludos','Veterinarios y sitios'],
 cultura:['Agenda cultural','Qué hacer estos días'],cines:['Cine','La cartelera de hoy'],agteatro:['Teatro'],agconciertos:['Conciertos','Música y coros'],agexpo:['Exposiciones y charlas'],agtalleres:['Talleres'],agdanza:['Danzas'],
 agfiestas:['Navarra en fiestas'],agotros:['Otros'],agcalendario:['Calendario','Todos los eventos juntos'],juegos:['Juegos','Aitaball, trivial y más'],
 reyno:['Historia de un Reyno','Del Reino de Pamplona a la Ley Paccionada'],voces:['Historia de nuestra gente','Sabios y aprendices'],antes:['Ayer y hoy','Fotos aéreas de 1927 a hoy'],
 comunidad:['Alertas ciudadanas','Avisos de la gente'],fotos:['Fotos de la Cuadrilla'],buzon:['Buzón de sugerencias'],refranes:['Refranes de tu pueblo'],enviar:['Envía tu foto','Solo administradores']};
/* deportes con pantalla propia (van después de los de partidos) */
const DEP_PROPIOS=[['montana','Montaña y escalada'],['rural','Deporte rural'],['adaptado','Deporte adaptado'],['padel','Pádel']];
const DEP_PARTIDOS=[['futbol','Fútbol'],['sala','Fútbol sala'],['balonc','Baloncesto'],['balonm','Balonmano'],['pelota','Pelota'],['voley','Voleibol'],['natacion','Natación'],['rugby','Rugby'],['hockey','Hockey'],['atletismo','Atletismo'],['ciclismo','Ciclismo'],['hipica','Hípica'],['triatlon','Triatlón y duatlón'],['tenis','Tenis'],['judo','Judo'],['ajedrez','Ajedrez'],['tiro','Tiro olímpico'],['otros','Otros deportes']];
let DEP_CON=null;   // deportes que tienen partidos (se mira en deporte/partidos.json)

/* textos nuevos en los otros idiomas (eu.js traduce por el texto exacto) */
try{const I=window.I18N;if(I){Object.assign(I.eu||(I.eu={}),{'Naturaleza':'Natura','Rutas y Escapadas':'Ibilbideak eta ihesaldiak','Movilidad':'Mugikortasuna','Día a día en Navarra':'Egunez egun Nafarroan','Toca una sección':'Ukitu atal bat','Todos los partidos':'Partida guztiak','Deportes':'Kirolak','Cerrar':'Itxi'});
  Object.assign(I.en||(I.en={}),{'Naturaleza':'Nature','Rutas y Escapadas':'Routes and getaways','Movilidad':'Getting around','Día a día en Navarra':'Everyday life in Navarre','Toca una sección':'Tap a section','Todos los partidos':'All matches','Deportes':'Sports','Cerrar':'Close'});
  Object.assign(I.fr||(I.fr={}),{'Naturaleza':'Nature','Rutas y Escapadas':'Itinéraires et escapades','Movilidad':'Mobilité','Día a día en Navarra':'Au quotidien en Navarre','Toca una sección':'Touchez une section','Todos los partidos':'Tous les matchs','Deportes':'Sports','Cerrar':'Fermer'});}}catch(e){}

/* ---------- estilos ---------- */
const FLECHA='<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#fff" stroke-width="2.4" aria-hidden="true"><path d="M9 6l6 6-6 6"/></svg>';
const CRUZ='<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#fff" stroke-width="2.4" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg>';
const st=document.createElement('style');st.textContent=`
html body.mcOn #drawerBg{display:none!important}
html body.mcOn #drawer{border-radius:22px 22px 0 0!important;top:var(--mcTop,56px)!important;bottom:var(--mcBot,64px)!important;left:0!important;right:0!important;width:auto!important;max-width:none!important;
  padding:0!important;border:0!important;background:#14261c!important;overflow:hidden!important;transform:translateY(10px)!important;opacity:0;pointer-events:none;
  transition:opacity .18s,transform .18s!important;box-shadow:none!important}
html body.mcOn #drawer.on{transform:none!important;opacity:1;pointer-events:auto}
/* 20 dic. 2026 (Pedro): con el menú abierto, la pantalla de detrás no se mueve */
html.mcFijo,html.mcFijo body{overflow:hidden!important;overscroll-behavior:none!important}
/* 20 dic. 2026 (Sonia): la cabecera (logo, tiempo, hora y foto de perfil) siempre a la vista con el menú abierto.
   Al fijar la pantalla de detrás, la cabecera dejaba de estar pegada arriba y, si se había bajado, desaparecía. --mcCab: su alto, para que lo de detrás no se mueva */
html.mcFijo body.bna.bna.bna header{position:fixed!important;top:0!important;left:0!important;right:0!important;width:100%!important;box-sizing:border-box!important}
html.mcFijo body.bna.bna.bna{padding-top:var(--mcCab,0px)!important}
/* 20 dic. 2026 (Sonia y Pedro): con el menú abierto, la cabecera entera con la foto del Inicio (como en el Inicio, aunque se abra desde otra sección);
   el menú y los paneles suben solo hasta donde empiezan sus esquinas redondeadas, para que se vea el suelo de hojas de la foto */
html.mcFijo body.bna.bna.bna header{background:#dfe9ee var(--ifCab,url("foto-inicio-hayedo.webp")) center 62%/cover no-repeat!important;overflow:hidden!important}
html.mcFijo body.bna.bna.bna header:before{content:""!important;display:block!important;position:absolute!important;inset:0!important;pointer-events:none!important;
  background:linear-gradient(180deg,rgba(255,255,255,.93) 0%,rgba(255,255,255,.8) 34%,rgba(255,255,255,0) 66%)!important}
html.mcFijo body.bna.bna.bna header .topbar{padding-bottom:64px!important;position:relative!important;z-index:1!important}
#mcRoot .mcIn,#mcRoot .mcL{overscroll-behavior:contain}
#mcRoot{border-radius:22px 22px 0 0;touch-action:pan-y}
html body.mcOn #drawer>*:not(#mcRoot){display:none!important}
#mcRoot{position:absolute;inset:0;overflow:hidden;color:#fff;font-family:inherit}
#mcRoot .mcFondo{position:absolute;inset:0;background:#14261c center/cover no-repeat}
#mcRoot .mcVelo{position:absolute;inset:0;background:linear-gradient(180deg,rgba(10,20,14,.35) 0%,rgba(10,20,14,.68) 100%)}
#mcRoot .mcCr{position:absolute;right:12px;bottom:10px;font-size:10px;font-style:normal;color:#fff;opacity:.85;text-shadow:0 1px 3px rgba(0,0,0,.6)}
#mcRoot .mcIn{position:absolute;inset:0;overflow-y:auto;padding:22px 16px 28px;box-sizing:border-box;-webkit-overflow-scrolling:touch}
#mcRoot .mcT{margin:0;font-weight:900;font-size:42px;line-height:1;text-transform:uppercase;letter-spacing:.5px;color:#fff;font-stretch:condensed}
#mcRoot .mcS{margin:6px 0 18px;font-size:14px;color:#fff;opacity:.9}
#mcRoot .mcG{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1fr);gap:10px}
html body #mcRoot button.mcB,html body #mcRoot button.mcI{display:flex!important;align-items:center;gap:6px;width:100%;margin:0!important;box-sizing:border-box;text-align:left;cursor:pointer;
  font:inherit;color:#fff!important;border-radius:14px!important;background:rgba(255,255,255,.18)!important;border:1px solid rgba(255,255,255,.35)!important;
  -webkit-backdrop-filter:blur(10px);backdrop-filter:blur(10px);box-shadow:none!important;-webkit-tap-highlight-color:transparent}
html body #mcRoot button.mcB{min-height:64px;padding:0 14px!important}
html body #mcRoot button.mcB:active,html body #mcRoot button.mcI:active{background:rgba(255,255,255,.3)!important}
#mcRoot .mcB b{flex:1;font-size:17px;font-weight:800;line-height:1.1;text-transform:uppercase;letter-spacing:.2px;color:#fff}
#mcRoot .mcAncho{grid-column:1/-1}
html body #drawer #mcRoot .mcI>span.mcNum{flex:none!important;text-align:center!important;margin:0 10px 0 auto;min-width:26px;box-sizing:border-box;padding:3px 8px;border-radius:13px;font-style:normal;font-size:14px;line-height:20px;text-shadow:none}
/* el panel que sube */
html body #drawer #mcRoot .mcP{display:none!important;position:absolute!important;inset:0!important;margin:0!important;padding:0!important;border:0!important;background:none!important;z-index:3;flex-direction:column}
html body #drawer #mcRoot .mcP.open{display:flex!important}
#mcRoot .mcPF{position:absolute;inset:0;background:#2a3a30 center/cover no-repeat}   /* 20 dic. 2026 (Pedro): la foto del grupo, de fondo en todo el panel */
#mcRoot .mcPF:after{content:"";position:absolute;inset:0;background:linear-gradient(180deg,rgba(0,0,0,.08) 0px,rgba(0,0,0,.32) 200px,rgba(0,0,0,.32) 100%)}
/* 21 dic. 2026 (Sonia: «¿podemos aclarar un poco la foto? La original se veía mejor»): Rutas y Escapadas, casi sin velo */
#mcRoot .mcP[data-mcg="Rutas y Escapadas"] .mcPF:after{background:linear-gradient(180deg,rgba(0,0,0,.12) 0px,rgba(0,0,0,0) 170px)}
#mcRoot .mcP[data-mcg="Rutas y Escapadas"] .mcT{text-shadow:0 2px 10px rgba(0,0,0,.6)}
html body #mcRoot button.mcX{position:absolute;top:12px;right:12px;z-index:2;width:44px;height:44px;display:flex!important;align-items:center;justify-content:center;padding:0!important;margin:0!important;
  border-radius:12px!important;background:rgba(255,255,255,.2)!important;border:1px solid rgba(255,255,255,.4)!important;-webkit-backdrop-filter:blur(10px);backdrop-filter:blur(10px);cursor:pointer}
#mcRoot .mcH{position:absolute;left:0;right:0;top:124px;bottom:0;z-index:2;border-radius:24px 24px 0 0;background:none;   /* 20 dic. 2026 (Pedro): sin fondo, los botones directamente sobre la foto */
  border:0;display:flex;flex-direction:column}
#mcRoot .mcAsa{display:none}
#mcRoot .mcL{flex:1;overflow-y:auto;padding:14px 16px 24px;-webkit-overflow-scrolling:touch}
#mcRoot .mcL .mcG{gap:8px}
html body #mcRoot button.mcI{min-height:58px;padding:8px 12px!important;background:rgba(255,255,255,.18)!important;text-shadow:0 1px 3px rgba(0,0,0,.45)}
html body #drawer #mcRoot .mcI>span{display:block!important;flex:1;min-width:0;text-align:left}
html body #drawer #mcRoot .mcI>span>b,html body #drawer #mcRoot .mcI>span>small{display:block!important}
html body #drawer #mcRoot .mcI>:not(span):not(svg),html body #drawer #mcRoot .mcB>:not(b):not(svg){display:none!important}
html body #drawer #mcRoot .mcL.dsub{padding:14px 16px 24px!important;width:auto!important;box-sizing:border-box!important;display:block!important;max-height:none!important;background:none!important;border:0!important;margin:0!important}
#mcRoot .mcI b{display:block;font-size:15.5px;font-weight:800;line-height:1.15;color:#fff}
#mcRoot .mcI small{display:block;font-size:11.5px;line-height:1.25;color:#fff;opacity:.82;margin-top:2px}
html body #mcRoot button.mcI.mcFuerte{background:rgba(255,255,255,.26)!important}
#mcRoot .mcSub{margin:14px 0 8px;font-size:12px;font-weight:700;letter-spacing:1.2px;text-transform:uppercase;color:#fff;opacity:.85}
#mcRoot .mcSub:first-child{margin-top:4px}

/* 20 dic. 2026: panel como el menú */
#mcRoot .mcP>.mcIn{z-index:1}
#mcRoot .mcPT{display:flex;align-items:center;justify-content:space-between;gap:12px}
#mcRoot .mcPT .mcT{flex:1;min-width:0;font-size:38px;overflow-wrap:anywhere}
html body #mcRoot .mcPT button.mcX{position:static!important;flex:none}
html body #drawer #mcRoot .mcL.dsub{padding:0!important;margin:0!important;width:100%!important;max-width:none!important;overflow:visible!important}
html body #drawer #mcRoot .mcL button.mcI{width:100%!important;max-width:none!important;margin:0!important}
html body #mcRoot button.mcI{min-height:64px;padding:8px 14px!important;background:rgba(255,255,255,.18)!important}
#mcRoot .mcI b{font-size:16px!important;font-weight:800;text-transform:uppercase;letter-spacing:.2px;line-height:1.1}
#mcRoot .mcI small{font-size:12px!important;margin-top:3px}
#mcRoot .mcL .mcG{gap:10px}
/* 20 dic. 2026 (Pedro): letra más pequeña en los menús */
html body #mcRoot .mcT{font-size:32px!important}
html body #mcRoot .mcPT .mcT{font-size:28px!important}
html body #mcRoot .mcS{font-size:13px;text-transform:none!important;letter-spacing:0!important}
html body #mcRoot .mcB b{font-size:14px!important}
html body #mcRoot button.mcB,html body #mcRoot button.mcI{min-height:54px!important}
html body #mcRoot .mcI b{font-size:13.5px!important}
html body #mcRoot .mcI small{font-size:11px!important}
#mcRoot .mcG.mcUna{grid-template-columns:minmax(0,1fr)}
#mcRoot .na{display:inline!important;white-space:nowrap}
#mcRoot .mcI b,#mcRoot .mcB b{overflow-wrap:normal!important;word-break:normal!important;hyphens:none}
html body #mcRoot .mcIn{padding-bottom:calc(var(--mcNav,70px) + 24px)!important}
html body #mcRoot .mcCr{bottom:12px!important;z-index:2;text-transform:none}   /* 20 dic. 2026 (Sonia): la firma abajo del todo (la barra de abajo queda tapada por el menú). Sin env(safe-area-inset-bottom): en la app Android daba un hueco de más aunque la pantalla termina encima de la barra del sistema */
html body #mcRoot .mcP .mcCr{z-index:2}
html body.mcOn #drawer{border-radius:22px 22px 0 0!important}
/* 20 dic. 2026 (Pedro): Movilidad con la foto de la carretera en movimiento (acercamiento lento, niebla y lluvia) */
#mcRoot .mcP[data-mcg="Movilidad"] .mcPF{animation:mcZoom 22s ease-in-out infinite alternate;transform-origin:50% 60%}
/* 20 dic. 2026 (Sonia): fuera las rayas de lluvia, parecían un fallo de la pantalla; quedan el acercamiento lento y la niebla */
#mcRoot .mcP[data-mcg="Movilidad"]:before{content:"";position:absolute;inset:0;z-index:0;pointer-events:none;
  background:radial-gradient(ellipse at 30% 70%,rgba(255,255,255,.18),transparent 60%),radial-gradient(ellipse at 80% 40%,rgba(255,255,255,.12),transparent 55%);animation:mcNiebla 14s ease-in-out infinite alternate}
@keyframes mcZoom{from{transform:scale(1)}to{transform:scale(1.12) translateY(-2%)}}
@keyframes mcLluvia{from{transform:translateY(0)}to{transform:translateY(160px)}}
@keyframes mcNiebla{from{transform:translateX(-6%)}to{transform:translateX(6%)}}
@media (prefers-reduced-motion:reduce){#mcRoot .mcP[data-mcg="Movilidad"] .mcPF,#mcRoot .mcP[data-mcg="Movilidad"] .mcPF:before,#mcRoot .mcP[data-mcg="Movilidad"]:before{animation:none}}
@media (prefers-reduced-motion:reduce){html body.mcOn #drawer{transition:none!important}}
`;document.head.appendChild(st);

/* ---------- pintar ---------- */
const root=document.createElement('div');root.id='mcRoot';dr.appendChild(root);
/* 20 dic. 2026: grupos con nombre nuevo; las fotos puestas desde Administrador siguen con el nombre de antes */
const ANTES={'Naturaleza':'Naturaleza y salidas','Rutas y Escapadas':'Escapadas','Movilidad':'Moverse','Día a día en Navarra':'Vivir en Navarra','Agenda cultural':'Ocio'};
const fotoDe=(g,panel)=>{try{const M=window.FOTOS_PROPIAS&&FOTOS_PROPIAS.menu;const fp=M&&(M[g[0]]||M[ANTES[g[0]]]);if(fp&&fp.f)return[fp.f,fp.a||'Foto libre'];}catch(e){}return panel&&g[4]?[g[4],g[5]]:[g[1],g[2]];};
const firma=a=>/^Ilustración/.test(a)?a:'© '+a;
const btnViejo=t=>{const L=[...dr.querySelectorAll(`button[data-t="${t}"]`)].filter(b=>!b.closest('#mcRoot')&&!b.classList.contains('m6Tab'));
  return L.find(b=>b.closest('.dsub[data-m6s]'))||L[0]||null;};
const existe=t=>!!$('t-'+t)||!!btnViejo(t)||['comarcas','radares'].includes(t)||/^ag(teatro|conciertos|expo|talleres|danza|fiestas|otros|calendario)$/.test(t);
const esAdmin=()=>{const g=$('dgApp');return !!(g&&g.style.display!=='none');};
function item(t,n,l,extra){const dep=t.startsWith('dep:');return `<button class="mcI${extra||''}" data-mc="${X(t)}" data-t="${dep?'deporte':X(t)}"><span><b>${X(n)}</b>${l?`<small>${X(l)}</small>`:''}</span>${FLECHA}</button>`;}
function listaDeporte(){
  let h=`<div class="mcG">${item('dep:','Todos los partidos','','')}`.replace('class="mcI"','class="mcI mcFuerte mcAncho"');
  h+=`</div><div class="mcSub">Deportes</div><div class="mcG">`;
  DEP_PARTIDOS.forEach(([v,n])=>{if(DEP_CON&&!DEP_CON.has(v))return;if(!DEP_CON&&!['futbol','balonc','balonm','pelota'].includes(v))return;h+=item('dep:'+v,n);});
  DEP_PROPIOS.forEach(([t,n])=>{if(existe(t))h+=item(t,n);});
  return h+'</div>';}
function listaAdmin(){const g=$('dgApp'),sub=g&&g.nextElementSibling;if(!sub)return'';
  const L=[...sub.querySelectorAll('button')].filter(b=>b.style.display!=='none'&&getComputedStyle(b).display!=='none');
  // 2 ene. 2027 (Pedro): el número de pendientes salía pegado al nombre («administración0»). Va aparte, en rojo, y solo si hay algo.
  const nom=b=>{const c=b.cloneNode(true);c.querySelectorAll('.sadN').forEach(x=>x.remove());return (c.textContent||'').replace(/^[^\wÁÉÍÓÚÑáéíóúñ¿¡]+/,'').trim();};
  const num=b=>{const k=b.querySelector('.sadN'),t=k?k.textContent.trim():'';return t&&t!=='0'?`<span class="sadN mcNum">${X(t)}</span>`:'';};
  return '<div class="mcG">'+L.map((b,i)=>`<button class="mcI mcAncho" data-adm="${i}"><span><b>${X(nom(b))}</b></span>${num(b)}${FLECHA}</button>`).join('')+'</div>';}
function lista(g){if(g[3]===DEP)return listaDeporte();
  if(g[0]==='Administrador')return listaAdmin();
  const ts=g[3].filter(t=>existe(t)&&(t!=='enviar'||esAdmin())&&(t!=='comparteruta'||(window.CRX&&CRX.ve())));   // 28 dic. 2026: «Comparte tu ruta», con las demás
  return '<div class="mcG'+(ts.length<=3?' mcUna':'')+'">'+ts.map(t=>item(t,(N[t]||[t])[0],(N[t]||[])[1],t==='agcalendario'?' mcFuerte mcAncho':t==='comparteruta'?' mcFuerte':'')).join('')+'</div>';}
function panel(g){const [f,a]=fotoDe(g,true);
  /* 20 dic. 2026 (Pedro): el panel de cada grupo igual que el menú: título grande con la X en la misma fila,
     la firma de la foto debajo y los botones sobre la foto */
  return `<div class="dgroup mcP" data-mcg="${X(g[0])}" data-m6="${X(g[0])}" role="dialog" aria-label="${X(g[0])}">
    <div class="mcPF" style="background-image:url('${X(f)}')"></div>
    <em class="mcCr mcPC">${a?X(firma(a)):''}</em>
    <div class="mcIn"><div class="mcPT"><h2 class="mcT">${X(g[0])}</h2><button class="mcX" aria-label="Cerrar">${CRUZ}</button></div>
    <p class="mcS" aria-hidden="true"></p>
    <div class="mcL dsub" data-m6s="${X(g[0])}">${lista(g)}</div></div></div>`;}
let grupos=GRUPOS;
function pinta(){
  grupos=GRUPOS.slice();if(esAdmin())grupos.push(['Administrador','foto-menu-desplegable.webp','Pedrito',[]]);
  const abierto=(root.querySelector('.mcP.open')||{}).dataset;const ab=abierto&&abierto.mcg;
  root.innerHTML=`<div class="mcFondo" style="background-image:url('foto-menu-desplegable.webp')"></div><div class="mcVelo"></div><em class="mcCr">© Pedrito</em>
   <div class="mcIn"><div class="mcPT"><h1 class="mcT">Menú</h1><button class="mcX mcXInicio" aria-label="Cerrar y volver al Inicio">${CRUZ}</button></div><p class="mcS" aria-hidden="true"></p><div class="mcG">`+
   grupos.map((g,i)=>`<button class="mcB${(grupos.length%2&&i===grupos.length-1)?' mcAncho':''}" data-g="${i}"><b>${X(g[0])}</b>${FLECHA}</button>`).join('')+
   `</div></div>`+grupos.filter(g=>Array.isArray(g[3])||g[3]===DEP).map(panel).join('');
  if(ab)abre(ab);}
function abre(k){root.querySelectorAll('.mcP').forEach(p=>p.classList.toggle('open',p.dataset.mcg===k));ULT=k;
  try{const g=grupos.find(x=>x[0]===k);if(g&&window.ecLee)ecLee(Array.isArray(g[3])?g[3]:['peques','deporte']);}catch(e){}}   // 21 dic. 2026: las fotos de sus secciones, preparadas antes de entrar
function cierra(){root.querySelectorAll('.mcP.open').forEach(p=>p.classList.remove('open'));}
let ULT=null;
/* 20 dic. 2026: al entrar desde el botón de un deporte (p. ej. «Fútbol») solo sale ese deporte: sin el
   desplegable «Deporte» ni el texto general, y con su nombre de título. Desde «Todos los partidos» o desde
   cualquier otro sitio (Inicio, Novedades…) se ve todo como siempre. */
let DP_DESDE_MENU=false;
function dpSolo(v){const s=document.getElementById('t-deporte');if(!s)return;const c=document.getElementById('dpDep'),k=c&&c.closest('.card'),b=k&&k.querySelector(':scope>b'),n=k&&k.querySelector(':scope>.note');if(n)n.classList.add('dpIntro');
  if(b&&!b.dataset.orig)b.dataset.orig=b.textContent;
  const d=v&&(typeof DP_DEPS!=='undefined'?DP_DEPS.find(x=>x[0]===v):null);
  s.classList.toggle('dpSolo',!!d);if(b)b.textContent=d?d[2]+' '+d[1]:b.dataset.orig;}
if(typeof window.showTab==='function'){const _st=window.showTab;window.showTab=function(t){if(t==='deporte'&&!DP_DESDE_MENU)dpSolo('');return _st.apply(this,arguments);};}
(()=>{const st=document.createElement('style');st.textContent='#t-deporte.dpSolo .ecDpDep,#t-deporte.dpSolo #dpDep,#t-deporte.dpSolo .dpIntro{display:none!important}';document.head.appendChild(st);})();
function ir(t){
  if(t.startsWith('dep:')){const v=t.slice(4);try{DPDEP=v;DPCOMP='';DPGRP='';}catch(e){}
    DP_DESDE_MENU=true;showTab('deporte');DP_DESDE_MENU=false;dpSolo(v);try{menu(false);}catch(e){}
    setTimeout(()=>{try{if(typeof dpRender==='function')dpRender();}catch(e){}},120);return;}
  showTab(t);try{menu(false);}catch(e){}}
root.addEventListener('click',e=>{const x=e.target.closest('button');if(!x||!root.contains(x))return;
  if(x.classList.contains('mcXInicio')){try{menu(false);}catch(e){}try{showTab('mtiempo');}catch(e){}window.scrollTo(0,0);return;}
  if(x.classList.contains('mcX')){cierra();return;}
  if(x.dataset.g!=null){const g=grupos[+x.dataset.g];if(!g)return;
    if(typeof g[3]==='string'&&g[3].startsWith(SOLO)){ULT=null;ir(g[3].slice(SOLO.length));return;}
    if(g[3]===DEP||g[0]==='Administrador'){const p=root.querySelector(`.mcP[data-mcg="${g[0]}"] .mcL`);if(p)p.innerHTML=lista(g);}
    abre(g[0]);return;}
  if(x.dataset.adm!=null){const sub=$('dgApp')&&$('dgApp').nextElementSibling;const L=sub?[...sub.querySelectorAll('button')].filter(b=>b.style.display!=='none'&&getComputedStyle(b).display!=='none'):[];
    const b=L[+x.dataset.adm];if(b){b.click();try{menu(false);}catch(e){}}return;}
  if(x.dataset.mc)ir(x.dataset.mc);});

/* ---------- encender ---------- */
function medidas(){const n=$('bnaNav');
  /* 20 dic. 2026 (Pedro): el menú sube hasta justo debajo del logo y la temperatura (antes, hasta el final de la foto de arriba) */
  /* 20 dic. 2026 (Sonia y Pedro): ahora hasta el final de la cabecera, menos el redondeo de sus esquinas (22 px), que lo tapa el panel */
  const hd=document.querySelector('header'),hb=hd?hd.getBoundingClientRect():null;
  const L=['wx','m6Mio'].map($).concat([document.querySelector('header .topbar img')]).filter(Boolean).map(e=>e.getBoundingClientRect()).filter(r=>r.height>0);
  const top=hb&&hb.height>0?Math.max(0,Math.round(hb.bottom-22)):L.length?Math.max(0,Math.round(Math.max(...L.map(r=>r.bottom))+8)):0;
  const vis=n&&getComputedStyle(n).display!=='none'&&n.getBoundingClientRect().height>0;const bot=vis?Math.round(window.innerHeight-n.getBoundingClientRect().top):0;
  document.body.style.setProperty('--mcTop',top+'px');document.body.style.setProperty('--mcBot','0px');document.body.style.setProperty('--mcNav',Math.max(0,bot)+'px');}   // 20 dic. 2026 (Pedro): la foto llega hasta abajo del todo, por detrás de la barra
document.body.classList.add('mcOn');
pinta();
// deportes con partidos
(async()=>{try{if(typeof jsLoad==='function'){const G=await jsLoad('deporte/partidos.json',{partidos:[]});const S=new Set((G.partidos||[]).map(p=>p.dep));DEP_CON=S.size?S:null;
  const p=root.querySelector('.mcP[data-mcg="Deporte"] .mcL');if(p)p.innerHTML=listaDeporte();}}catch(e){}})();
// al abrir el menú: medidas, fotos al día y el panel cerrado
let estaba=dr.classList.contains('on');
new MutationObserver(()=>{const on=dr.classList.contains('on');
  if(on&&!estaba){const h=document.querySelector('header');if(h)document.body.style.setProperty('--mcCab',h.offsetHeight+'px');}
  document.documentElement.classList.toggle('mcFijo',on);if(on&&!estaba){medidas();const ab=ULT;pinta();cierra();ULT=ab;}estaba=on;})
  .observe(dr,{attributes:true,attributeFilter:['class']});
window.addEventListener('resize',()=>{if(dr.classList.contains('on'))medidas();});
// el «atrás» de atras.js vuelve a abrir la carpeta del menú de siempre: aquí se abre el panel del grupo de antes
const grid=$('bnaDGrid');
if(grid)new MutationObserver(ms=>{if(!dr.classList.contains('on'))return;
  const g=grid.querySelector('.dgroup.m6G.open');if(!g)return;g.classList.remove('open');if(ULT)abre(ULT);})
  .observe(grid,{attributes:true,subtree:true,attributeFilter:['class']});
window.mcRepinta=pinta;
/* 26 dic. 2026 (Pedro): los grupos que van directos a su pantalla (Para los peques) no tienen panel y les faltaba la X.
   Se pone dentro de la propia sección, igual que la de los paneles, y vuelve al menú. */
(()=>{const cs=document.createElement('style');cs.textContent=`
html body section>button.mcXS{position:absolute!important;top:12px;right:16px;z-index:5!important;width:44px;height:44px;display:flex;align-items:center;justify-content:center;padding:0!important;margin:0!important;cursor:pointer;
  border-radius:14px!important;background:rgba(255,255,255,.2)!important;border:1px solid rgba(255,255,255,.45)!important;box-shadow:none!important;-webkit-backdrop-filter:blur(10px);backdrop-filter:blur(10px)}
html body section.mcSolo.mcSolo.ecOn>#pvSec .cfLupa{top:19px!important;right:70px!important}`;document.head.appendChild(cs);
  GRUPOS.filter(g=>typeof g[3]==='string'&&g[3].startsWith(SOLO)).forEach(g=>{const s=$('t-'+g[3].slice(SOLO.length));if(!s||s.querySelector(':scope>.mcXS'))return;
    const b=document.createElement('button');b.type='button';b.className='mcXS';b.setAttribute('aria-label','Cerrar y volver al menú');b.innerHTML=CRUZ;
    b.onclick=()=>{ULT=null;try{menu(true);}catch(e){}};s.classList.add('mcSolo');s.appendChild(b);});})();
/* para estilo-cristal.js: la foto del grupo de cada apartado (la usan las secciones que no tienen foto propia) */
window.mcFotoDe=t=>{for(const g of GRUPOS){const L=g[3]===DEP?DEP_PROPIOS.map(x=>x[0]).concat(['deporte']):typeof g[3]==='string'?[g[3].replace(SOLO,'')]:g[3];
  if(L.includes(t))return fotoDe(g);}return null;};
})();
