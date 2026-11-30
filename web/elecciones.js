/* =====================================================================
   🗳️ ELECCIONES GENERALES 29-N · NAVARRA (29 nov. 2026, lo pidió Pedro)
   Excepción puntual a la regla de «sin política»: solo datos oficiales, sin opiniones.
   Tarjeta en el Inicio (encima de «La Historia de un Reyno») del 29 nov. al 1 dic. 2026; después desaparece sola.
     · De día: participación en Navarra y en España a las 14:00 y a las 18:00, comparada con 2023.
     · Desde el cierre: escrutinio provisional de Navarra (Congreso: votos, % y escaños; Senado: candidatos).
   Neutralidad: todas las candidaturas, ordenadas por votos, todas del mismo color y sin comentarios.
   De dónde salen los datos (ver tools/elecciones.py, mismo formato):
     1. En la app, el móvil lee él mismo la web pública de resultados de Interior con netGet (al minuto).
     2. Si no puede (o en la web), lee lo que deja el robot elecciones.yml en la rama «elecciones».
   ===================================================================== */
(function(){
const DESDE=Date.parse('2026-11-29T00:00:00+01:00'),HASTA=Date.parse('2026-12-02T00:00:00+01:00');
if(Date.now()>=HASTA)return;
const $=id=>document.getElementById(id);
const E=s=>String(s==null?'':s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const OFICIAL='https://resultados.29neleccionesgenerales.es';
const BASES=['https://resultados.29neleccionesgenerales.com/','https://resultados.29neleccionesgenerales.es/'];
const RUTA='backend-difu/scope/data/getScopeData/';
const ESP='00000000000000000000000b',NAV='000000000000000000000c3a';   // España «1»+1 · Navarra «31»+30, en hexadecimal
const ROBOT='https://raw.githubusercontent.com/Son-Pe-Technology/basatina/elecciones/elecciones.json';
/* Catálogo de candidaturas de Interior (getPartidosColorAgrup v12, 28/11/2026): código → [sigla, nombre] */
const CAT={"c":{"1":["PSOE","PARTIDO SOCIALISTA OBRERO ESPAÑOL"],"2":["FO","FRENTE OBRERO"],"3":["SALF","SE ACABÓ LA FIESTA"],"4":["ADELANTE ANDALUCÍA","ADELANTE ANDALUCÍA"],"5":["PACMA","PARTIDO ANIMALISTA CON EL MEDIO AMBIENTE"],"6":["VOX","VOX"],"7":["PP","PARTIDO POPULAR"],"9":["MUNDO+JUSTO","POR UN MUNDO MAS JUSTO"],"10":["ESCAÑOS EN BLANCO","ESCAÑOS EN BLANCO PARA DEJAR ESCAÑOS VACÍOS"],"11":["PCTE","PARTIDO COMUNISTA DE LOS TRABAJADORES DE ESPAÑA"],"12":["PODEMOS","PODEMOS"],"13":["FA","FRENTE AMPLIO"],"14":["FA","FRENTE AMPLIO ANDALUZ"],"15":["FE de las JONS","FALANGE ESPAÑOLA DE LAS J.O.N.S."],"16":["PSOE","PARTIDO SOCIALISTA DE HUELVA"],"17":["29","ALTERNATIVA MALAGUEÑA"],"20":["F.I.A.","FEDERACION DE LOS INDEPENDIENTES DE ARAGON"],"21":["TERUEL EXISTE","TERUEL EXISTE"],"22":["PUEDE","PARTIDO UNIONISTA ESTADO DE ESPAÑA"],"23":["FA","FRENTE AMPLIU POR ASTURIES"],"24":["PSIB-PSOE","PARTIDO SOCIALISTA DE LAS ISLAS BALEARES"],"25":["ARAMÉS-EU-MS","ARAMÉS-FRONT AMPLI"],"26":["LIB","LIBERACIÓN CANARIA"],"27":["D.R.G","PARTIDO DRAGO CANARIAS"],"28":["CCa-1ºCAN","COALICIÓN CANARIA-MUNICIPALISTAS PRIMERO CANARIAS"],"30":["NC-BC, PODEMOS, IU, SUMAR","UNIDAD DEL PUEBLO CANARIO UPC"],"32":["PCPC","PARTIDO COMUNISTA DEL PUEBLO CANARIO"],"34":["PARTIDO AUTÓNOMOS","PARTIDO AUTÓNOMOS"],"36":["P.D.S.J.E.","PARTIDO DEMÓCRATA SOCIAL JUBILADOS EUROPEOS"],"37":["P. ALANTRE","PROYECTO ALANTRE"],"38":["PREPAL","PARTIDO REGIONALISTA DEL PAIS LEONES"],"39":["SY","SORIA ¡YA!"],"40":["PANCAL-URCI","PARTIDO NACIONALISTA DE CASTILLA Y LEÓN - UNION REFORMISTA CIUDADANA"],"41":["PSC","PARTIT DELS SOCIALISTES DE CATALUNYA (PSC-PSOE)"],"42":["JxCat","JUNTS PER CATALUNYA"],"43":["ERC","ESQUERRA REPUBLICANA DE CATALUNYA"],"44":["PCTC","PARTIT COMUNISTA DELS TREBALLADORS DE CATALUNYA"],"45":["COMUNS-FRONT AMPLI","COMUNS-FRONT AMPLI"],"46":["PP","PARTIT POPULAR / PARTIDO POPULAR"],"47":["D21","DEMOCRACIA PARA EL SIGLO 21"],"48":["ALHORA","ALHORA"],"49":["PACMA","PARTIT ANIMALISTA AMB EL MEDI AMBIENT"],"50":["CNV","CONVERGENTS"],"51":["NEX","NUEVO EXTREMEÑISMO - ADELANTE EXTREMADURA"],"54":["PSdeG-PSOE","PARTIDO DOS SOCIALISTAS DE GALICIA-PSOE"],"55":["PCTG","PARTIDO COMUNISTA DOS TRABALLADORES DA GALIZA"],"56":["B.N.G.","BLOQUE NACIONALISTA GALEGO"],"57":["FRENTE AMPLIO-FRONTE AMPLA","FRENTE AMPLIO-FRONTE AMPLA"],"60":["PH","PARTIDO HUMANISTA"],"61":["IE","IUSTITIA EUROPA"],"64":["PSN-PSOE","PARTIDO SOCIALISTA DE NAVARRA-PSOE"],"65":["EGUZKILORE","EGUZKILORE"],"66":["GBAI","GEROA BAI"],"67":["UPN-PP","UNIÓN DEL PUEBLO NAVARRO EN COALICIÓN CON EL PARTIDO POPULAR"],"68":["PSE-EE (PSOE)","PARTIDO SOCIALISTA DE EUSKADI-EUSKADIKO EZKERRA (PSOE)"],"69":["EH Bildu","EUSKAL HERRIA BILDU"],"70":["EAJ-PNV","EUZKO ALDERDI JELTZALEA-PARTIDO NACIONALISTA VASCO"],"71":["PCTE/ELAK","PARTIDO COMUNISTA DE LOS TRABAJADORES DE EUSKADI/EUSKADIKO LANGILEEN ALDERDI KOMUNISTA"],"72":["FRENTE AMPLIO-FRONTE ZABALA","FRENTE AMPLIO-FRONTE ZABALA"],"73":["PFAC","FEMINISTAS AL CONGRESO"],"75":["3e","TERCERA EDAD EN ACCIÓN"],"77":["COMPROMIS-EUPV-PODEM-ERPV","COMPROMÍS: FRONT VALENCIÀ"],"78":["VLC","VALENCIA UNIDA"],"80":["RRB","RENACER RENAIXER"],"81":["AGENDA VALENCIANA","AGENDA VALENCIANA"],"102":["FE de las JONS","FALANGE ESPAÑOLA DE LAS JONS"],"104":["MUNDO+JUSTO","POR UN MUNDO MÁS JUSTO"],"109":["BNG","BLOQUE NACIONALISTA GALEGO"],"111":["FIA","FEDERACION DE LOS INDEPENDIENTES DE ARAGON"],"130":["CHA-IU-MS-FRENTE AMPLIO","CHUNTA ARAGONESISTA-FRENTE AMPLIO ARAGÓN"],"133":["EH BILDU","EUSKAL HERRIA BILDU"],"137":["1.ºCAN-CCa","MUNICIPALISTAS PRIMERO CANARIAS-COALICIÓN CANARIA"],"145":["MUNDO+JUSTO","POR UN MUNDO MAIS XUSTO"],"148":["ELAK/PCTE","EUSKADIKO LANGILEEN ALDERDI KOMUNISTA/PARTIDO COMUNISTA DE LOS TRABAJADORES DE EUSKADI"],"149":["SALF","SE ACABO LA FIESTA"],"150":["ESCAÑOS EN BLANCO","ESCAÑOS EN BLANCO PARA DEJAR ESCAÑOS VACIOS"],"152":["PAZ,CASA Y TRABAJO","PODEMOS"],"153":["ESCAÑOS EN BLANCO","ESCANOS EN BRANCO PARA DEIXAR ESCANOS BALEIROS"],"154":["FRENTE AMPLIO - FRONTE AMPLA","FRENTE AMPLIO - FRONTE AMPLA"],"155":["FRENTE OBRERO","FRENTE OBRERO"]},"s":{"1":["PSOE","PARTIDO SOCIALISTA OBRERO ESPAÑOL"],"4":["ADELANTE ANDALUCÍA","ADELANTE ANDALUCÍA"],"5":["PACMA","PARTIDO ANIMALISTA CON EL MEDIO AMBIENTE"],"6":["VOX","VOX"],"7":["PP","PARTIDO POPULAR"],"9":["MUNDO+JUSTO","POR UN MUNDO MAS JUSTO"],"10":["ESCAÑOS EN BLANCO","ESCAÑOS EN BLANCO PARA DEJAR ESCAÑOS VACÍOS"],"11":["PCTE","PARTIDO COMUNISTA DE LOS TRABAJADORES DE ESPAÑA"],"12":["PODEMOS","PODEMOS"],"15":["FE de las JONS","FALANGE ESPAÑOLA DE LAS J.O.N.S."],"17":["29","ALTERNATIVA MALAGUEÑA"],"20":["F.I.A.","FEDERACION DE LOS INDEPENDIENTES DE ARAGON"],"21":["TERUEL EXISTE","TERUEL EXISTE"],"22":["PUEDE","PARTIDO UNIONISTA ESTADO DE ESPAÑA"],"28":["CCa-1ºCAN","COALICIÓN CANARIA-MUNICIPALISTAS PRIMERO CANARIAS"],"29":["1ºCAN-CCa","MUNICIPALISTAS PRIMERO CANARIAS-COALICIÓN CANARIA"],"30":["NC-BC, PODEMOS, IU, SUMAR","UNIDAD DEL PUEBLO CANARIO UPC"],"32":["PCPC","PARTIDO COMUNISTA DEL PUEBLO CANARIO"],"36":["P.D.S.J.E.","PARTIDO DEMÓCRATA SOCIAL JUBILADOS EUROPEOS"],"38":["PREPAL","PARTIDO REGIONALISTA DEL PAIS LEONES"],"39":["SY","SORIA ¡YA!"],"40":["PANCAL-URCI","PARTIDO NACIONALISTA DE CASTILLA Y LEÓN - UNION REFORMISTA CIUDADANA"],"41":["PSC","PARTIT DELS SOCIALISTES DE CATALUNYA (PSC-PSOE)"],"42":["JxCat","JUNTS PER CATALUNYA"],"44":["PCTC","PARTIT COMUNISTA DELS TREBALLADORS DE CATALUNYA"],"46":["PP","PARTIT POPULAR / PARTIDO POPULAR"],"50":["CNV","CONVERGENTS"],"51":["NEX","NUEVO EXTREMEÑISMO - ADELANTE EXTREMADURA"],"55":["PCTG","PARTIDO COMUNISTA DOS TRABALLADORES DA GALIZA"],"56":["B.N.G.","BLOQUE NACIONALISTA GALEGO"],"60":["PH","PARTIDO HUMANISTA"],"61":["IE","IUSTITIA EUROPA"],"62":["ERC-EH BILDU","ESQUERRA REPUBLICANA DE CATALUNYA-EUSKAL HERRIA BILDU"],"63":["EH BILDU-ERC","EUSKAL HERRIA BILDU-ESQUERRA REPUBLICANA DE CATALUNYA"],"66":["GBAI","GEROA BAI"],"67":["UPN-PP","UNIÓN DEL PUEBLO NAVARRO EN COALICIÓN CON EL PARTIDO POPULAR"],"70":["EAJ-PNV","EUZKO ALDERDI JELTZALEA-PARTIDO NACIONALISTA VASCO"],"71":["PCTE/ELAK","PARTIDO COMUNISTA DE LOS TRABAJADORES DE EUSKADI/EUSKADIKO LANGILEEN ALDERDI KOMUNISTA"],"75":["3e","TERCERA EDAD EN ACCIÓN"],"81":["AGENDA VALENCIANA","AGENDA VALENCIANA"],"84":["SDP (PSOE, IU, MS, MM, COMPROMIS, CHA, BATZARRE)","SENADO DE PROGRESO"],"85":["SDP (PSOE-IU-MS)","SENADO DE PROGRESO"],"86":["SDP (PSOE-CHA-IU-MS)","SENADO DE PROGRESO DE ARAGÓN"],"87":["PSIB-PSOE-MÉS PER MALLORCA-SUMAR-EUIB","ACORD DE PROGRÉS PER MALLORCA"],"88":["PSOE-MÉS PER MENORCA-EM-EU-PODEMOS","MENORCA AL SENAT"],"89":["PSOE-SUMAR-EUIB-ARA EIVISSA-PODEM","EIVISSA AL SENAT"],"90":["PSOE-GxF-M.SUMAR","FORMENTERA AL SENAT"],"91":["FV","FORMENTERA VIVA"],"92":["SA UNIÓ","SA UNIÓ DE FORMENTERA (PP-COMPROMÍS)"],"93":["IxLG","INICIATIVA POR LA GOMERA"],"94":["ASG","AGRUPACION SOCIALISTA GOMERA"],"95":["A.H.I.","AGRUPACION HERREÑA INDEPENDIENTE"],"96":["ASAMBLEA HERREÑA","ASAMBLEA HERREÑA"],"97":["C-DEM","COMUNS-FRONT AMPLI PER LA DEMOCRÀCIA"],"98":["SDP (PSOE-MS)","SENADO DE PROGRESO"],"99":["SDP (PSOE-EZAN IU-MS)","SENADO DE PROGRESO / AURRERA DOAN SENATUA"],"100":["SDP (PSOE-COMPROMIS-EUPV)","SENADO DE PROGRESO"],"102":["FE de las JONS","FALANGE ESPAÑOLA DE LAS JONS"],"104":["MUNDO+JUSTO","POR UN MUNDO MÁS JUSTO"],"109":["BNG","BLOQUE NACIONALISTA GALEGO"],"110":["SDP (PSOE-EZAN IU-MS)","SENADO DE PROGRESO/AURRERA DOAN SENATUA"],"111":["FIA","FEDERACION DE LOS INDEPENDIENTES DE ARAGON"],"126":["PSOE-MS","COALICIÓN ELECTORAL SENADO DE PROGRESO SDP"],"145":["MUNDO+JUSTO","POR UN MUNDO MAIS XUSTO"],"146":["SDP (PSOE-MM-IU-MS)","SENADO DE PROGRESO"],"147":["SDP (PSOE-IUN NEB-MS-BATZARRE)","SENADO DE PROGRESO"],"148":["ELAK/PCTE","EUSKADIKO LANGILEEN ALDERDI KOMUNISTA/PARTIDO COMUNISTA DE LOS TRABAJADORES DE EUSKADI"],"151":["SENADO DE PROGRESO","SENADO DE PROGRESO"],"152":["PAZ,CASA Y TRABAJO","PODEMOS"],"153":["ESCAÑOS EN BLANCO","ESCANOS EN BRANCO PARA DEIXAR ESCANOS BALEIROS"],"156":["ESCAÑOS EN BLANCO PARA DEJAR ESCAÑOS VACIOS","ESCAÑOS EN BLANCO PARA DEJAR ESCAÑOS VACIOS"]}};

let D=null,ULT=0,BASE=null,PIDIENDO=false;
const num=x=>{if(x==null)return 0;if(typeof x==='number')return x;if(typeof x==='object')return num(x.pro!=null&&(x.pro||x.def==null)?x.pro:x.def);
  const v=Number(String(x).replace(',','.'));return isFinite(v)?v:0;};
const ambitos=d=>!d||typeof d!=='object'?[]:[d.scope||d,...(Array.isArray(d.mapa)?d.mapa:[])];
const busca=(d,cod,niv)=>ambitos(d).find(s=>s&&String(s.codigo||'').replace(/^0+/,'')===String(cod)&&num(s.nivel)===niv)||null;
function avances(s){const a=s&&s.avances&&Array.isArray(s.avances.avances)?s.avances.avances:[];
  return a.slice().sort((x,y)=>num(x.orden)-num(y.orden)).map(x=>{const ant=(x.avancesAnt||[]).find(y=>y&&y.participacion!=null);
    return [String(x.hora||''),num(x.participacion),ant?num(ant.participacion):null,num(x.porcentajeMesas)];});}
function escrutinio(s,cat){const e=s&&s.escrutinio;if(!e)return null;
  const val=num(e.votosValidos),cens=num(e.censoNocheEscrutado)||num(e.censoEscrutado),tot=num(e.votosTotales);
  const partidos=(e.partidos||[]).map(p=>{const cod=String(p.codigo),v=num(p.votos),c=num(p.cargos);if(!v&&!c)return null;
    const k=CAT[cat][cod]||[p.siglas||('Candidatura '+cod),p.nombre||''];return [k[0],k[1],v,val?100*v/val:0,c];})
    .filter(Boolean).sort((a,b)=>b[2]-a[2]||String(a[0]).localeCompare(b[0]));
  const cand=(e.candidaturas||[]).filter(c=>c&&c.partido).map(c=>[[c.nombre,c.apellido1,c.apellido2].filter(Boolean).join(' '),
    (CAT.s[String(c.partido.codigo)]||['Candidatura '+c.partido.codigo])[0],num(c.votos),c.cargo===true||c.electo||c.elegido?1:0]).sort((a,b)=>b[2]-a[2]);
  return {pctEsc:num(e.porcMesasEscrutadas),mesasEsc:num(e.mesasEscrutadas),mesas:num(s.numMesas),votantes:tot,validos:val,
    blancos:num(e.votosBlancos),nulos:num(e.votosNulos),part:cens?100*tot/cens:null,partidos,cand};}

/* ---------- 1) el móvil lee directamente la web de Interior ---------- */
async function pide(ruta){
  for(const b of BASE?[BASE,...BASES.filter(x=>x!==BASE)]:BASES){
    try{const r=await netGet(b+RUTA+ruta);if(r&&r.code===200){const j=JSON.parse(r.body);BASE=b;return j;}}catch(e){}}
  return null;}
async function directo(){
  const out={t:new Date().toISOString(),directo:1};
  const a=await pide(ESP+'/1/2/0/1/30');
  if(a){out.partNav=avances(busca(a,31,30));out.partEsp=avances(busca(a,1,1)||(a.scope||a));}
  let c=await pide(NAV+'/1/2/1/0'),nav=busca(c,31,30);
  if(!nav&&c){const m=await pide(ESP+'/1/2/1/1/30');nav=busca(m,31,30);}
  out.cong=escrutinio(nav,'c');
  let s=await pide(NAV+'/2/3/1/0'),sn=busca(s,31,30);
  if(!sn){const m=await pide(ESP+'/2/3/1/1/30');sn=busca(m,31,30);}
  out.sen=escrutinio(sn,'s');
  return (a||c||s)?out:null;}
/* ---------- 2) lo que deja el robot ---------- */
async function robot(){try{const r=await fetch(ROBOT+'?t='+Date.now(),{cache:'no-store'});if(!r.ok)return null;return await r.json();}catch(e){return null;}}

const enApp=()=>typeof APP!=='undefined'&&APP===true&&!!window.AndroidNet&&typeof netGet==='function';
let FALLO_DIR=0;   // si leer directo falla, 10 min tirando del robot antes de volver a probar
async function actualiza(forzar){
  if(PIDIENDO)return;const ahora=Date.now(),cada=horaLocal()>=20.9||horaLocal()<1?60e3:150e3;
  if(!forzar&&ahora-ULT<cada)return;PIDIENDO=true;ULT=ahora;
  try{let d=null;
    if(enApp()&&ahora-FALLO_DIR>10*60e3){d=await directo();if(!d)FALLO_DIR=ahora;}
    if(!d)d=await robot();
    if(d){D=d;D._leido=d.directo?Date.now():(Date.parse(d.t)||Date.now());}
  }catch(e){}finally{PIDIENDO=false;pinta();}}

/* ---------- la tarjeta ---------- */
const css=document.createElement('style');
css.textContent=`
#elHome{display:block;position:relative;margin:0 0 12px;padding:14px 14px 12px;background:#fff;border:1px solid #d9e2ec;border-radius:16px;box-shadow:0 2px 10px rgba(20,35,60,.07);color:#1d2733;font-size:14px;line-height:1.35}
#elHome .elTop{display:flex;align-items:center;gap:10px;margin:0 0 8px}
#elHome .elIco{flex:none;width:38px;height:38px;border-radius:11px;background:#eef2f7;display:flex;align-items:center;justify-content:center;font-size:21px}
#elHome .elT{font-weight:800;font-size:16px}
#elHome .elS{color:#5d6b7a;font-size:12.5px}
#elHome .elVivo{display:inline-block;width:8px;height:8px;border-radius:50%;background:#2e7d32;margin-right:5px;vertical-align:1px;animation:elP 1.6s infinite}
@keyframes elP{0%,100%{opacity:1}50%{opacity:.25}}
#elHome .elBox{background:#f6f8fb;border-radius:12px;padding:9px 10px;margin:8px 0 0}
#elHome .elH{font-weight:700;font-size:13px;color:#33414f;margin:0 0 6px;display:flex;justify-content:space-between;gap:8px}
#elHome .elH small{font-weight:600;color:#6a7886}
#elHome table{width:100%;border-collapse:collapse;font-size:13px}
#elHome td,#elHome th{padding:4px 3px;text-align:right}
#elHome th{font-weight:600;color:#6a7886;font-size:11.5px}
#elHome td:first-child,#elHome th:first-child{text-align:left}
#elHome .elFila{margin:0 0 7px}
#elHome .elFila .elN{display:flex;justify-content:space-between;gap:8px;font-size:13.5px}
#elHome .elFila .elN b{overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
#elHome .elFila .elN span{flex:none;color:#33414f}
#elHome .elBar{height:7px;border-radius:4px;background:#e3e8ee;margin-top:3px;overflow:hidden}
#elHome .elBar i{display:block;height:100%;background:#5b6f86;border-radius:4px}
#elHome .elEsc{display:inline-block;min-width:22px;text-align:center;font-weight:800;color:#fff;background:#3b4b5e;border-radius:6px;padding:0 5px;margin-left:6px;font-size:12px}
#elHome .elProg{height:10px;border-radius:6px;background:#e3e8ee;overflow:hidden;margin:4px 0 2px}
#elHome .elProg i{display:block;height:100%;background:#2e7d32}
#elHome .elPie{margin-top:9px;font-size:11.5px;color:#6a7886}
#elHome .elPie a{color:#2b5c9e;font-weight:600}
#elHome .elBtn{border:1px solid #cfd8e3;background:#fff;color:#2b3a4a;border-radius:10px;padding:6px 10px;font-weight:600;font-size:12.5px;margin-top:6px}
`;document.head.appendChild(css);

const fmt=(x,d=0)=>Number(x||0).toLocaleString('es-ES',{minimumFractionDigits:d,maximumFractionDigits:d});
const hhmm=t=>new Date(t).toLocaleTimeString('es-ES',{hour:'2-digit',minute:'2-digit'});
function horaLocal(){const p=new Intl.DateTimeFormat('es-ES',{timeZone:'Europe/Madrid',hour:'numeric',minute:'numeric',hourCycle:'h23'}).formatToParts(new Date());
  return Number(p.find(x=>x.type==='hour').value)+Number(p.find(x=>x.type==='minute').value)/60;}
const esHoy=()=>Date.now()<Date.parse('2026-11-30T00:00:00+01:00');
let VER_TODO=false,VER_SEN=false;

function partTabla(){const pn=(D&&D.partNav)||[],pe=(D&&D.partEsp)||[];
  const filas=pn.filter(x=>x[1]>0).map(x=>{const e=pe.find(y=>y[0]===x[0]);
    const dif=x[2]!=null?x[1]-x[2]:null;
    return `<tr><td>${E(x[0])}</td><td><b>${fmt(x[1],2)} %</b></td><td>${x[2]!=null?fmt(x[2],2)+' %':'–'}</td><td>${dif==null?'–':(dif>0?'+':'')+fmt(dif,2)}</td><td>${e&&e[1]>0?fmt(e[1],2)+' %':'–'}</td></tr>`;}).join('');
  if(!filas)return '';
  return `<div class="elBox"><div class="elH">Participación en Navarra</div>
   <table><tr><th>Hora</th><th>Hoy</th><th>2023</th><th>Dif.</th><th>España</th></tr>${filas}</table></div>`;}

function congreso(c){if(!c||!(c.mesasEsc>0||c.pctEsc>0))return '';
  const max=Math.max(1,...c.partidos.map(p=>p[3]));const lista=VER_TODO?c.partidos:c.partidos.slice(0,7);
  const filas=lista.map(p=>`<div class="elFila"><div class="elN"><b>${E(p[0])}</b><span>${fmt(p[3],2)} % · ${fmt(p[2])}${p[4]?`<span class="elEsc">${p[4]}</span>`:''}</span></div>
     <div class="elBar"><i style="width:${Math.max(1,100*p[3]/max).toFixed(1)}%"></i></div></div>`).join('');
  return `<div class="elBox"><div class="elH">Congreso · Navarra (5 escaños)<small>${fmt(c.pctEsc,2)} % escrutado</small></div>
    <div class="elProg"><i style="width:${Math.min(100,c.pctEsc).toFixed(1)}%"></i></div>
    <div class="elS" style="margin:0 0 8px">Participación ${c.part!=null?fmt(c.part,2)+' %':'–'} · en blanco ${fmt(c.blancos)} · nulos ${fmt(c.nulos)}</div>
    ${filas}${c.partidos.length>7?`<button class="elBtn" data-el="todo">${VER_TODO?'Ver menos':'Ver las '+c.partidos.length+' candidaturas'}</button>`:''}
    <div class="elS" style="margin-top:6px">El número en el cuadro son los escaños provisionales.</div></div>`;}

function senado(s){if(!s||!(s.mesasEsc>0||s.pctEsc>0)||!s.cand.length)return '';
  const lista=VER_SEN?s.cand:s.cand.slice(0,8);
  return `<div class="elBox"><div class="elH">Senado · Navarra (4 senadores)<small>${fmt(s.pctEsc,2)} % escrutado</small></div>
   <table><tr><th>Candidato/a</th><th>Votos</th><th></th></tr>${lista.map(c=>`<tr><td>${E(c[0])} <span class="elS">(${E(c[1])})</span></td><td>${fmt(c[2])}</td><td>${c[3]?'✓':''}</td></tr>`).join('')}</table>
   ${s.cand.length>8?`<button class="elBtn" data-el="sen">${VER_SEN?'Ver menos':'Ver todos'}</button>`:''}
   <div class="elS" style="margin-top:6px">✓ = sale elegido/a con los datos provisionales.</div></div>`;}

function estado(){const h=horaLocal(),c=D&&D.cong;
  if(!esHoy())return c&&c.pctEsc>0?'Resultados provisionales':'';
  if(h<9)return 'Hoy se vota · colegios abiertos de 9:00 a 20:00';
  if(h<20)return '<span class="elVivo"></span>Colegios abiertos hasta las 20:00';
  if(!(c&&c.pctEsc>0))return '<span class="elVivo"></span>Colegios cerrados · los primeros resultados salen hacia las 21:00';
  return c.pctEsc>=100?'Escrutinio terminado (datos provisionales)':'<span class="elVivo"></span>Recuento en directo';}

function aviso(){const h=horaLocal(),pn=((D&&D.partNav)||[]).filter(x=>x[1]>0);
  if(!esHoy()||h>=20)return '';
  if(!pn.length)return `<div class="elBox elS">Primer dato de participación: a partir de las 14:00. El segundo, a partir de las 18:00.</div>`;
  if(pn.length===1)return `<div class="elBox elS">Siguiente dato de participación: a partir de las 18:00.</div>`;
  return `<div class="elBox elS">Los resultados del recuento empiezan a salir hacia las 21:00.</div>`;}

function pinta(){const H=$('bnaHome');if(!H)return;const now=H.querySelector('.bnaNow');if(!now)return;
  let c=$('elHome');
  if(!c){c=document.createElement('article');c.id='elHome';c.className='noFB';
    c.addEventListener('click',e=>{const b=e.target.closest('[data-el]');if(!b)return;e.stopPropagation();
      if(b.dataset.el==='todo')VER_TODO=!VER_TODO;if(b.dataset.el==='sen')VER_SEN=!VER_SEN;pinta();});}
  const leido=D&&D._leido?'Actualizado a las '+hhmm(D._leido):'Cargando datos…';
  const html=`<div class="elTop"><div class="elIco">🗳️</div><div style="flex:1;min-width:0"><div class="elT">Elecciones generales · Navarra</div>
     <div class="elS">${estado()}</div></div></div>
    ${partTabla()}${aviso()}${congreso(D&&D.cong)}${senado(D&&D.sen)}
    <div class="elPie">${leido} · Datos provisionales del Ministerio del Interior, sin comentarios ni valoraciones. BasatiNA es un proyecto independiente, sin relación con ningún organismo público.
     <br><a href="${OFICIAL}" target="_blank" rel="noopener">Ver los resultados oficiales</a></div>`;
  if(c.dataset.h!==html){c.innerHTML=html;c.dataset.h=html;}
  // encima de «La Historia de un Reyno» (o del título «Ahora en Navarra» si no está)
  const tit=now.previousElementSibling&&now.previousElementSibling.classList.contains('bnaH')?now.previousElementSibling:now;
  const ref=$('ryHome')&&$('ryHome').parentElement===tit.parentElement?$('ryHome'):tit;
  if(c.nextElementSibling!==ref||c.parentElement!==ref.parentElement)ref.parentElement.insertBefore(c,ref);}

function enInicio(){const t=$('t-mtiempo');return t&&t.classList.contains('on')&&!document.hidden;}
setInterval(()=>{try{if(Date.now()>=HASTA){const c=$('elHome');if(c)c.remove();return;}if(enInicio()){pinta();actualiza(false);}}catch(e){}},5000);
const _st=showTab;showTab=function(t){const r=_st.apply(this,arguments);if(t==='mtiempo')setTimeout(()=>{pinta();actualiza(false);},300);return r;};
document.addEventListener('visibilitychange',()=>{if(!document.hidden&&enInicio())actualiza(true);});
setTimeout(()=>{pinta();actualiza(true);},1800);
})();
