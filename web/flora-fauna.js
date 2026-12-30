/* =====================================================================
   🦋 FLORA Y FAUNA NUEVA (27 dic. 2026, Pedro)
   Diseño aprobado por Pedro el 27 dic. 2026 (lienzo «BasatiNA · Flora y fauna nueva»):
   - Portada con grupos en foto, lista con fotos en dos columnas y ficha a pantalla completa.
   - Cada ficha lleva el color de su propia foto (o.cl, lo calcula el robot).
   - Los pájaros (y ranas, grillos y algún mamífero) llevan su canto.
   - «¿Quién canta?»: acertar el pájaro. «Mi cuaderno»: lo que has visto (localStorage ffVisto; viaja con la cuenta).
   - Dos botones: Navarra y Mundo (España va dentro de Mundo). Las de fuera (docs/especies/mundo.json, robot tools/especies_mundo.py) se piden al tocarlos.
   Datos: web/especies.js (la lista) y docs/especies/N.json (fotos, textos y cantos; N = clave de GBIF mod 500), del
   robot tools/especies.py + tools/especies_media.py. El detalle se pide a basatina.es al abrir cada ficha.
   Las pantallas de antes que siguen: «Temporada» (menu6.js) y «Flores para tu jardín» (mejoras.js), desde la portada.
   Sustituye a biRender y biFicha (servicios-ui.js y los que los envuelven). Se carga después de ordenar-pantallas.js.
   ===================================================================== */
(function(){
const $=id=>document.getElementById(id),sec=$('t-biodiversidad');
if(!sec||typeof window.biRender!=='function'||typeof window.biFicha!=='function')return;
const X=s=>String(s==null?'':s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const N=s=>String(s||'').normalize('NFD').replace(/[̀-ͯ]/g,'').toLowerCase();
const T=t=>typeof window.trT==='function'?window.trT(t):t;
const FF=window.FFG||{mira:()=>Promise.resolve(false),src:u=>u,casa:()=>'',img:u=>`src="${url(u)}"`,guarda(){},guardaB(){},objeto:async()=>'',texto:async()=>null,packs:()=>({}),hay:()=>false,marcha:()=>null};   // web/flora-guardado.js
const url=u=>/^https:\/\/|^[\w-]+\.webp$/.test(u||'')?X(u):'';
const autor=a=>String(a||'').replace(/^\s*(photo(graph)?( taken)? by|foto( de)?|own work|picture by)[:\s]*/i,'').replace(/[\s,;]+$/,'')||'autor en el enlace';
// fotos de casa: van las primeras en su ficha · científico: [foto, autor, color, encuadre]
const CASA={'Milvus milvus':['foto-fondo-biodiversidad.webp','Pedrito','#a8401a'],'Sciurus vulgaris':['foto-panel-naturaleza2.webp','Pedrito','#6b3a22'],'Bellis perennis':['foto-fondo-medic.webp','Sonia','#f2c42e'],'Fagus sylvatica':['foto-ident-pedro.webp','Pedrito','#46651c']};
const M12=['E','F','M','A','M','J','J','A','S','O','N','D'],MES=['enero','febrero','marzo','abril','mayo','junio','julio','agosto','septiembre','octubre','noviembre','diciembre'];
const LOCAL=/^(localhost|127\.0\.0\.1)$/.test(location.hostname);
const BASES=LOCAL?['/docs/especies/']:[(/(^|\.)basatina\.es$/.test(location.hostname)?'/':'https://basatina.es/')+'especies/','https://raw.githubusercontent.com/Son-Pe-Technology/basatina/main/docs/especies/'];

/* ---------- grupos de la portada: [clave, nombre, foto, encuadre, ancho completo, qué especies] ---------- */
const ARB=/^(Quercus|Fagus|Betula|Castanea|Acer|Tilia|Fraxinus|Ulmus|Populus|Salix|Alnus|Sorbus|Ilex|Juglans|Prunus|Malus|Pyrus|Corylus|Carpinus|Celtis|Platanus|Aesculus|Robinia|Ailanthus|Olea|Ficus|Morus|Arbutus|Buxus|Crataegus|Cornus|Rosa|Viburnum|Ligustrum|Euonymus|Rhamnus|Frangula|Sambucus|Lonicera|Erica|Calluna|Daboecia|Cytisus|Ulex|Genista|Cistus|Pistacia|Phillyrea|Amelanchier|Berberis|Ribes|Daphne|Vaccinium|Tamarix|Laurus|Spartium|Cotoneaster|Jasminum|Elaeagnus)\b/;
const esArb=o=>o.g==='Coníferas'||!!o.arb||(o.g==='Plantas con flor'&&ARB.test(o.s));
const BICH=['Mariposas y polillas','Libélulas','Escarabajos','Saltamontes y grillos','Abejas, avispas y hormigas','Chinches y cigarras','Moscas y mosquitos','Arañas y escorpiones'];
const G=[['aves','Aves','foto-fondo-biodiversidad.webp','50% 40%',1,o=>o.g==='Aves','con su canto'],
 ['mam','Mamíferos','foto-panel-naturaleza2.webp','48% 61%/240% auto',0,o=>o.g==='Mamíferos'],
 ['flor','Flores y plantas','foto-fondo-medic.webp','50% 58%',0,o=>o.g==='Plantas con flor'&&!esArb(o)],
 ['arb','Árboles y arbustos','foto-ident-pedro.webp','50% 50%',0,esArb],
 ['seta','Setas','foto-cab2-setas.webp','54% 50%',0,o=>o.tp==='Setas'],
 ['bich','Mariposas, insectos y arañas','foto-fondo-ident.webp','50% 24%',1,o=>BICH.includes(o.g)],
 ['rept','Reptiles y anfibios','',0,0,o=>o.g==='Reptiles'||o.g==='Anfibios'],
 ['pez','Peces y cangrejos','',0,0,o=>['Peces','Cangrejos','Tiburones y rayas'].includes(o.g)],
 ['hel','Helechos y musgos','',0,0,o=>o.g==='Helechos'||o.g==='Musgos'],
 ['car','Caracoles','',0,0,o=>o.g==='Caracoles y babosas'],
 ['inv','Especies invasoras','',0,1,o=>!!o.inv,'Traídas de fuera, dañan lo de aquí'],
 ['mar','Pulpos, medusas y corales','',0,0,o=>['Pulpos y calamares','Almejas y mejillones','Medusas y corales','Estrellas y erizos de mar'].includes(o.g)]];

/* ---------- estilos ---------- */
const st=document.createElement('style');st.textContent=`
@font-face{font-family:'ffBarlow';src:url('letra-barlow-condensed.woff2') format('woff2');font-weight:700;font-display:swap}
#t-biodiversidad.ffOn>.card,#t-biodiversidad.ffOn>#biList,#t-biodiversidad.ffOn>#flBox,#t-biodiversidad.ffOn>.note{display:none!important}
#t-biodiversidad.ffOn.ffVieja>#biList,#t-biodiversidad.ffOn.ffFlor>#flBox{display:block!important}
#ffRoot{position:relative;z-index:2;margin:8px 0 14px;color:#fff;background:#14221a;border-radius:26px;padding:16px 14px 20px;box-sizing:border-box}
#ffRoot *,#ffFicha *{box-sizing:border-box}
#ffRoot h2,#ffRoot h3,#ffFicha h1,#ffFicha h2,.ffTit{font-family:'ffBarlow','Montserrat',system-ui,sans-serif!important;font-weight:700!important;letter-spacing:0;text-transform:none;margin:0}
#ffRoot button,#ffFicha button{font-family:inherit;-webkit-tap-highlight-color:transparent;cursor:pointer}
.ffBus{display:flex;align-items:center;gap:10px;min-height:54px;padding:0 16px;border-radius:27px;background:#fff}
.ffBus input{flex:1;min-width:0;border:0!important;outline:0;background:transparent!important;font-size:17px!important;color:#14221a!important;padding:12px 0!important;margin:0!important;box-shadow:none!important}
.ffBus input::placeholder{color:#4d5a50;opacity:1}
.ffBus:focus-within{outline:3px solid #f2b632;outline-offset:2px}
.ffGr{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:10px;margin-top:16px}
#ffRoot .ffG{position:relative;display:block;min-height:150px;padding:0;border:0;border-radius:20px;overflow:hidden;background:#2b4435 center/cover no-repeat;color:#fff;text-align:left}
#ffRoot .ffG.ancho{grid-column:span 2;min-height:158px}
#ffRoot .ffG:before{content:"";position:absolute;inset:0;background:linear-gradient(180deg,rgba(12,20,14,0) 35%,rgba(12,20,14,.86) 100%)}
#ffRoot .ffG.ancho:before{background:linear-gradient(90deg,rgba(16,20,28,.82) 0%,rgba(16,20,28,.45) 42%,rgba(16,20,28,0) 72%)}
#ffRoot .ffG>span{position:absolute;left:14px;right:12px;bottom:12px;font:700 25px/1.02 'ffBarlow','Montserrat',sans-serif}
#ffRoot .ffG.ancho>span{right:36%;font-size:29px}
#ffRoot .ffG small{display:block;margin-top:5px;font:600 14px/1.2 'Lato',system-ui,sans-serif;color:#fff}
.ffCaja{border-radius:22px;padding:18px;margin-top:16px}
.ffCaja h3{font-size:29px;line-height:1}.ffCaja p{margin:5px 0 0;font-size:16px;line-height:1.35}
.ffAmar{background:#f2b632;color:#231a02}.ffVerde{background:#22372b;color:#fff}
#ffRoot .ffBt{display:inline-flex;align-items:center;justify-content:center;min-height:50px;padding:10px 20px;border:0;border-radius:25px;background:#231a02;color:#fff;font-size:17px;font-weight:700;margin-top:14px}
#ffRoot .ffBt.claro{background:#fff;color:#14221a}
#ffRoot .ffFila{display:flex;align-items:center;gap:14px;width:100%;border:0;text-align:left}
#ffRoot .ffFila>div{flex:1}.ffNum{font:700 42px/1 'ffBarlow',sans-serif;color:#f2b632}
.ffCab{display:flex;align-items:center;gap:12px;margin-bottom:14px}.ffCab h2{font-size:34px;line-height:1;color:#fff}
#ffRoot .ffAt{flex:none;width:48px;height:48px;border:0;border-radius:50%;background:#22372b;color:#fff;font-size:0;display:grid;place-items:center}
.ffFil{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:10px;margin:12px 0}
.ffFil label{position:relative;display:block;border:1px solid #5d7466;border-radius:16px;background:#22372b;padding:8px 34px 8px 14px;font-size:13px;line-height:1.2;color:#c3d0c7;min-width:0}
.ffFil label.todo{grid-column:span 2}
.ffFil select{display:block;width:100%;border:0!important;background:transparent!important;color:#fff!important;font-size:17px!important;font-weight:700;padding:2px 0!important;margin:0!important;min-height:26px;appearance:none;-webkit-appearance:none;text-overflow:ellipsis;box-shadow:none!important;outline-offset:6px}
.ffFil select option{color:#14221a;background:#fff}
.ffFil label:after{content:"";position:absolute;right:15px;top:50%;width:9px;height:9px;border:solid #fff;border-width:0 2.5px 2.5px 0;transform:translateY(-70%) rotate(45deg);pointer-events:none}
.ffCnt{font-size:15px;color:#d3ddd5;margin:2px 4px 12px}
.ffMu{display:flex;gap:10px;align-items:flex-start}.ffMu>div{flex:1;min-width:0;display:flex;flex-direction:column;gap:10px}
#ffRoot .ffE{position:relative;display:block;width:100%;padding:0;border:0;border-radius:20px;overflow:hidden;text-align:left;font-size:14px;line-height:1.3}
.ffE .fo{position:relative;display:block;background:rgba(255,255,255,.12);overflow:hidden}
.ffE .fo img{display:block;width:100%;height:100%;object-fit:cover}
.ffE .tx{display:block;padding:11px 13px 13px}.ffE .tx b{display:block;font:700 23px/1.05 'ffBarlow','Montserrat',sans-serif;overflow-wrap:anywhere;hyphens:auto}.ffE .tx i,.ffE .tx em{display:block;margin-top:3px}.ffE .tx em{font-style:normal;font-weight:700}
.ffE .son,.ffE .vis{position:absolute;bottom:9px;width:40px;height:40px;border-radius:50%;display:grid;place-items:center}
.ffE .son{right:9px;background:#fff;color:#14221a}.ffE .vis{left:9px;background:#f2b632;color:#231a02}
.ffVac{padding:20px 6px;font-size:17px;line-height:1.45}
#ffFicha{position:fixed;inset:0;z-index:8000;overflow-y:auto;overscroll-behavior:contain;-webkit-overflow-scrolling:touch;color:#1c2020;font-size:17px;line-height:1.45}
#ffFicha .dentro{max-width:640px;margin:0 auto;min-height:100%;padding-bottom:calc(30px + env(safe-area-inset-bottom))}
#ffFicha .foto{position:relative;height:min(118vw,68vh,620px);background:var(--c)}
#ffFicha .foto.guia{height:min(156vw,82vh,860px)}
#ffFicha .foto:after{content:"";position:absolute;left:0;right:0;bottom:0;height:46%;background:linear-gradient(180deg,rgba(8,11,14,0),rgba(8,11,14,.82));pointer-events:none}
#ffFicha .foto:before{content:"";position:absolute;left:0;right:0;top:0;height:84px;background:linear-gradient(180deg,rgba(8,11,14,.5),rgba(8,11,14,0));pointer-events:none;z-index:1}
#ffFicha .foto.guia:after,#ffFicha .foto.guia:before{display:none}
#ffFicha .tira{display:flex;height:100%;overflow-x:auto;scroll-snap-type:x mandatory;scrollbar-width:none}#ffFicha .tira::-webkit-scrollbar{display:none}
#ffFicha .tira figure{position:relative;flex:0 0 100%;height:100%;margin:0;scroll-snap-align:start}
#ffFicha .tira img{width:100%;height:100%;object-fit:cover;display:block}
#ffFicha .tira svg{position:absolute;inset:0;width:100%;height:100%;pointer-events:none}#ffFicha .tira text{font:600 27px 'Lato',system-ui,sans-serif;fill:#11151c}
#ffFicha .cuenta{position:absolute;z-index:2;right:16px;top:calc(27px + env(safe-area-inset-top));color:#fff;font-size:14.5px;font-weight:700}
#ffFicha .volver{position:fixed;z-index:3;left:14px;top:calc(14px + env(safe-area-inset-top));width:48px;height:48px;border:0;border-radius:50%;background:#fff;color:#11151c;font-size:0;display:grid;place-items:center;box-shadow:0 1px 5px rgba(0,0,0,.28)}
#ffFicha h1{font-size:clamp(38px,14vw,60px);line-height:.94;overflow-wrap:anywhere;color:inherit}#ffFicha h1.lar{font-size:clamp(31px,10vw,46px)}
#ffFicha .foto h1{position:absolute;z-index:2;left:20px;right:20px;bottom:18px;color:#fff;pointer-events:none}
#ffFicha .foto.guia h1{color:#11151c}#ffFicha .foto.guia.otra h1,#ffFicha .foto.guia.otra .cuenta{color:#fff}#ffFicha .foto.guia .cuenta{color:#11151c}#ffFicha .foto.guia.otra:after,#ffFicha .foto.guia.otra:before{display:block}
#ffFicha .cab{padding:16px 20px 0}
#ffFicha.sinFoto .cab{padding-top:calc(84px + env(safe-area-inset-top))}#ffFicha.sinFoto h1{margin-bottom:12px}
#ffFicha .cre{font-size:12.5px;line-height:1.35;color:#4b5258;margin-bottom:12px}#ffFicha .cre a{color:inherit;text-decoration:none}
#ffFicha .sub{font-size:18px}#ffFicha .fam{margin-top:3px;font-size:16px;color:#2c3135}
#ffFicha .fuera{margin-top:3px;font-size:16px;color:#2c3135}
#ffFicha .au{display:flex;align-items:center;gap:14px;margin-top:16px;padding:8px 18px 8px 8px;border:1px solid #c5cbd0;border-radius:34px}
#ffFicha .play{flex:none;width:52px;height:52px;border:0;border-radius:50%;background:#11151c;color:#fff;display:grid;place-items:center}
#ffFicha .on2{flex:1;min-width:0}.ffOnda{display:flex;align-items:center;gap:3px;height:46px}.ffOnda i{flex:1;border-radius:1px;background:currentColor;opacity:.45}.ffOnda i.ya{opacity:1}
#ffFicha .ffOnda{height:30px;color:#8d959c}#ffFicha .ffOnda i{opacity:1}#ffFicha .ffOnda i.ya{background:var(--co)}
#ffFicha .on2 small{font-size:14px;font-weight:700}#ffFicha .on2 a{color:#4b5258;font-size:12.5px;text-decoration:none}#ffFicha .on2 .qn{display:flex;flex-wrap:wrap;gap:0 7px;align-items:baseline;line-height:1.3}
#ffFicha .cu{padding:26px 20px 0;display:flex;flex-direction:column;gap:32px}
#ffFicha h2{font-size:30px;line-height:1;color:#11151c;margin-bottom:10px}
#ffFicha p{margin:0;font-size:17px;line-height:1.5}
#ffFicha .mas{min-height:44px;padding:0;border:0;background:none;color:var(--co);font-size:16px;font-weight:700}
#ffFicha .bl{border-top:1px solid #d5d9dc;padding-top:20px}#ffFicha .bl.osc{border:0;border-radius:14px;padding:16px 18px;background:#11151c;color:#fff}#ffFicha .bl.osc h2{color:#fff}
#ffFicha .boe{border-radius:14px;padding:16px 18px;background:#e9ecec;color:#1c2020;border-left:7px solid #6b7474}#ffFicha .boe h2{color:inherit;margin:0 0 6px}#ffFicha .boe p{color:inherit}#ffFicha .boe .fte{margin-top:8px;font-size:14px}#ffFicha .boe .fte a{color:inherit;text-decoration:underline}#ffFicha .boe.tox{background:#a3210f;color:#fff;border-left-color:#5c0f05}#ffFicha .boe.ojo{background:#ffe3b0;color:#3a2600;border-left-color:#c46a00;font-weight:400}#ffFicha .boe.ven{background:#dcebdc;color:#142a17;border-left-color:#2f7a3a}.ffE .fu.tx2{background:#a3210f!important;color:#fff!important;margin-left:6px}
#ffFicha .boe.inv{background:#5a1f57;color:#fff;border-left-color:#e58adf}#ffFicha .boe.pro{background:#11151c;color:#fff;border-left-color:#f2b632}#ffFicha .boe p+p{margin-top:8px}#ffFicha .tels{display:flex;flex-wrap:wrap;gap:10px;margin-top:12px}#ffFicha .tels a{display:inline-flex;align-items:center;min-height:48px;padding:0 20px;border-radius:24px;background:#fff;color:#11151c;font-size:17px;font-weight:800;text-decoration:none}
#ffFicha .heri{width:100%;min-height:54px;padding:10px 18px;border:2px solid #c5cbd0;border-radius:27px;background:#fff;color:#11151c;font-size:16.5px;font-weight:700}
.ffE .fu.in2{background:#5a1f57!important;color:#fff!important;margin-right:6px}.ffE .fu.pr2{background:#11151c!important;color:#fff!important;margin-right:6px}
.ffHoy{margin:20px 0 4px}.ffHoy h3{font-size:29px;line-height:1;color:#fff;margin:0 2px 3px}.ffHoy>p{margin:0 2px 11px;font-size:15.5px;line-height:1.35;color:#d3ddd5}
.ffTi{display:flex;gap:10px;overflow-x:auto;margin:0 -14px;padding:0 14px 4px;scrollbar-width:none;scroll-snap-type:x proximity}.ffTi::-webkit-scrollbar{display:none}
#ffRoot .ffTi>div{position:relative;flex:0 0 156px;scroll-snap-align:start;scroll-margin-left:14px}html body #t-biodiversidad.ffOn #ffRoot .ffTi .ve{display:block!important;width:100%!important;height:206px!important;min-height:206px!important;max-height:none!important;background:#22372b!important;padding:0!important;border:0!important;border-radius:20px;overflow:hidden;text-align:left;position:relative}
.ffTi img{position:absolute;inset:0;width:100%;height:100%;object-fit:cover}.ffTi .ve:after{content:"";position:absolute;inset:0;background:linear-gradient(180deg,rgba(12,20,14,0) 42%,rgba(12,20,14,.88) 100%)}.ffTi .ve b{position:absolute;z-index:1;left:12px;right:12px;bottom:11px;color:#fff;font:700 21px/1.04 'ffBarlow','Montserrat',sans-serif;overflow-wrap:anywhere}
#ffRoot .ffTi .oi{position:absolute;z-index:2;top:8px;right:8px;width:48px;height:48px;border-radius:50%;display:grid;place-items:center;padding:0}html body #t-biodiversidad.ffOn #ffRoot .ffTi .oi{background:#fff!important;color:#11151c!important;border:0!important}
.ffHe{color:#fff}.ffHe .ffCaja{margin-top:14px}.ffHe .ffCaja p{font-size:16.5px;line-height:1.45}.ffHe .ffCaja p+p{margin-top:9px}.ffHe .tels{display:grid;gap:10px;margin-top:14px}.ffHe .tels a{display:flex;align-items:center;justify-content:space-between;gap:12px;min-height:60px;padding:8px 20px;border-radius:20px;background:#fff;color:#14221a;font-size:16.5px;font-weight:700;line-height:1.2;text-decoration:none}.ffHe .tels b{font:700 26px/1 'ffBarlow','Montserrat',sans-serif;white-space:nowrap}.ffHe ol{margin:8px 0 0;padding-left:22px;font-size:16.5px;line-height:1.45}.ffHe li+li{margin-top:7px}.ffHe .fte{margin:14px 4px 0;font-size:14px;line-height:1.45;color:#d3ddd5}
#ffFicha .ojo{background:#a3210f;color:#fff;border-radius:14px;padding:16px 18px;font-weight:600}#ffFicha .ojo+.boe{margin-top:-18px}
#ffFicha .med{display:flex;border-top:1px solid #d5d9dc;border-bottom:1px solid #d5d9dc}#ffFicha .med div{flex:1;padding:15px 0;font-size:15px;color:#4b5258}#ffFicha .med div+div{padding-left:12px}#ffFicha .med b{display:block;margin-bottom:5px;font:700 clamp(21px,6.7vw,27px)/1 'ffBarlow','Montserrat',sans-serif;color:#11151c;white-space:nowrap}
#ffFicha .cur{display:block;width:100%;height:auto;margin-top:12px;overflow:visible}#ffFicha .cur text{font:600 14px 'Lato',system-ui,sans-serif;fill:#2c3135}
#ffFicha .zo{display:grid;grid-template-columns:minmax(0,1.25fr) 1fr 46px;align-items:center;gap:11px;min-height:36px;font-size:16px;line-height:1.2}#ffFicha .zo b{text-align:right}#ffFicha .zo>i{display:block;height:3px;background:#dfe2e4}#ffFicha .zo>i>i{display:block;height:3px;background:var(--co)}
#ffFicha .cmp{display:grid;grid-template-columns:minmax(66px,.62fr) 1fr 1fr;font-size:16px;line-height:1.35}#ffFicha .cmp>*{padding:11px 10px 11px 0;border-top:1px solid #d5d9dc}#ffFicha .cmp>:nth-child(-n+3){border:0;padding-top:0;font-weight:700}#ffFicha .cmp>:nth-child(3n+1){color:#4b5258}#ffFicha .cmp button{border:0;background:none;padding:0 0 11px;min-height:0;align-self:start;text-align:left;font-weight:700;font-size:16px;line-height:1.35;color:var(--co);text-decoration:underline}
#ffFicha .pa{display:flex;gap:10px;overflow-x:auto;margin:0 -20px;padding:2px 20px 6px;scrollbar-width:none}#ffFicha .pa button{flex:0 0 132px;padding:0;border:0;background:none;color:#11151c;text-align:left;font-size:15.5px;font-weight:700;line-height:1.2}#ffFicha .pa img{display:block;width:100%;height:104px;object-fit:cover;border-radius:10px}#ffFicha .pa span{display:block;padding:8px 0 4px}
#ffFicha .vi{width:100%;min-height:58px;border:0;border-radius:29px;background:#11151c;color:#fff;font-size:18px;font-weight:800}#ffFicha .vi[aria-pressed=true]{background:#fff;color:#11151c;border:2px solid #11151c}
#ffFicha .pie{font-size:14px;line-height:1.5;color:#4b5258}#ffFicha .pie a{color:var(--co);font-weight:700}
.ffMo{margin-top:12px;padding:14px 16px;border:1px solid #5d7466;border-radius:16px;color:#fff}.ffMo b{font:700 22px/1.1 'ffBarlow','Montserrat',sans-serif}.ffMo p{margin:4px 0 0;font-size:15.5px;line-height:1.4}.ffMo>div{display:flex;flex-wrap:wrap;gap:8px;margin-top:11px}#ffRoot .ffMo .ffBt{margin:0;flex:1 1 auto}html body #t-biodiversidad.ffOn #ffRoot .ffMo .ffBt:not(.claro){background:#22372b!important}
.ffOp{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:10px;margin-top:16px}
#ffRoot .ffOp button{padding:0;border:4px solid transparent;border-radius:20px;overflow:hidden;background:#22372b;color:#fff;text-align:left}.ffOp img{display:block;width:100%;height:128px;object-fit:cover}.ffOp span{display:block;padding:10px 12px;font:700 21px/1.05 'ffBarlow','Montserrat',sans-serif}
#ffRoot .ffOp .si{border-color:#7ed957}#ffRoot .ffOp .no{border-color:#ff8a65;opacity:.8}
.ffJu{display:flex;align-items:center;gap:14px;background:#f2b632;color:#231a02;border-radius:22px;padding:16px}
#ffRoot .ffPl{flex:none;width:62px;height:62px;border:0;border-radius:50%;background:#231a02;color:#f2b632;display:grid;place-items:center}
.ffJu .ffOnda{flex:1}
.ffAmb{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:8px;margin-top:12px}
html body #t-biodiversidad.ffOn #ffRoot .ffAmb button{min-height:48px;border:1px solid #5d7466!important;border-radius:16px;background:#22372b!important;color:#fff!important;font-size:16px;font-weight:700;padding:6px}
html body #t-biodiversidad.ffOn #ffRoot .ffAmb button.on{background:#fff!important;color:#14221a!important;border-color:#fff!important}
.ffE .fu{display:inline-block;margin-top:7px;padding:2px 8px;border-radius:9px;background:rgba(255,255,255,.92);color:#1c2020;font-size:12.5px;font-weight:700}
/* el cristal de estilo-cristal.js pinta los botones que van sobre la foto: aquí no */
#t-biodiversidad.ffOn{overflow-anchor:none}
html body #t-biodiversidad.ffOn #ffRoot button{backdrop-filter:none!important;-webkit-backdrop-filter:none!important;border-color:transparent;text-shadow:none!important;box-shadow:none!important;max-width:none}
html body #t-biodiversidad.ffOn #ffRoot .ffG,html body #t-biodiversidad.ffOn #ffRoot .ffE{border:0!important;padding:0!important}
html body #t-biodiversidad.ffOn #ffRoot .ffG{color:#fff!important}
html body #t-biodiversidad.ffOn #ffRoot .ffVerde,html body #t-biodiversidad.ffOn #ffRoot .ffAt{background:#22372b!important;border:0!important}
html body #t-biodiversidad.ffOn #ffRoot .ffPl{background:#231a02!important;color:#f2b632!important;border:0!important}
html body #t-biodiversidad.ffOn #ffRoot .ffBt{background:#231a02!important;color:#fff!important;border:0!important}
html body #t-biodiversidad.ffOn #ffRoot .ffBt.claro{background:#fff!important;color:#14221a!important}
html body #t-biodiversidad.ffOn #ffRoot .ffBt.ambar{background:#f2b632!important;color:#231a02!important}
html body #t-biodiversidad.ffOn #ffRoot .ffOp button{padding:0!important;display:flex!important;flex-direction:column;justify-content:flex-start;align-items:stretch;background:#22372b!important;border:4px solid transparent!important}
html body #t-biodiversidad.ffOn #ffRoot .ffOp .si{border-color:#7ed957!important}html body #t-biodiversidad.ffOn #ffRoot .ffOp .no{border-color:#ff8a65!important;opacity:.8}
html body #t-biodiversidad.ffOn #ffRoot .ffBus input{border:0!important;box-shadow:none!important;outline:0!important;background:transparent!important;border-radius:0!important;min-height:0!important}
@media (min-width:700px){.ffMu.tres{}#ffRoot .ffG{min-height:200px}}`;
document.head.appendChild(st);
const I={at:'<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M15 5l-7 7 7 7"/></svg>',
 play:'<svg width="26" height="26" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M7 4l13 8-13 8z"/></svg>',stop:'<svg width="26" height="26" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M6 4h4v16H6zM14 4h4v16h-4z"/></svg>',
 son:'<svg width="21" height="21" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 9v6h4l5 4V5L8 9z"/><path d="M17 9a4 4 0 010 6"/></svg>',
 ok:'<svg width="21" height="21" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 13l4 4L19 7"/></svg>',
 lupa:'<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="#14221a" stroke-width="2.4" stroke-linecap="round" aria-hidden="true"><circle cx="11" cy="11" r="7"/><path d="M16.5 16.5L21 21"/></svg>'};

/* ---------- colores: el de la foto, siempre legible ---------- */
const rgb=h=>[1,3,5].map(i=>parseInt(h.slice(i,i+2),16)),lum=h=>{const c=rgb(h).map(v=>{v/=255;return v<=.03928?v/12.92:Math.pow((v+.055)/1.055,2.4);});return .2126*c[0]+.7152*c[1]+.0722*c[2];};
const osc=(h,f)=>'#'+rgb(h).map(v=>Math.round(v*f).toString(16).padStart(2,'0')).join('');
const DEF={Fauna:'#6b3a22',Flora:'#46651c',Setas:'#7a2f1d',Arbustos:'#46651c'};
function col(o){const c=/^#[0-9a-f]{6}$/i.test(o.cl||'')?o.cl:(DEF[o.tp]||'#2f5a41'),claro=1.05/(lum(c)+.05)<4.5;let co=c;for(let i=0;i<14&&1.05/(lum(co)+.05)<5.6;i++)co=osc(co,.9);
  return {c,t:claro?'#1d1a08':'#ffffff',co,f:'#'+rgb(co).map(v=>Math.round(255-(255-v)*.07).toString(16).padStart(2,'0')).join('')};}
const vars=o=>{const k=col(o);return `--c:${k.c};--ct:${k.t};--co:${k.co};background:#fff`;};

/* ---------- datos ---------- */
let L=null,P={};
/* web/flora-extra.js (robot tools/especies_extra.py): v = lo que ve la gente cada mes, inv = invasoras del catálogo oficial, pro = E en peligro / V vulnerable, fos = solo fósiles */
const EX=window.FLORA_EXTRA||{},EXV=EX.v||{},EXI=new Set(EX.inv||[]),EXP=EX.pro||{},EXF=new Set(EX.fos||[]);
// de granja y de casa: no son fauna de Navarra
const DOM=new Set(['Bos taurus','Equus caballus','Equus asinus','Ovis aries','Capra hircus','Felis catus','Cairina moschata','Pavo cristatus','Anser cygnoides']);
const sum=a=>a.reduce((s,x)=>s+x,0),orden=(a,b)=>(b.gv||0)-(a.gv||0)||b.c-a.c;
function lista(){const E=(window.ESPECIES&&ESPECIES.e)||[];if(L&&L._de===E)return L;
  // nombres repasados a mano, para las que solo tenían el científico
  if(EX.n)E.forEach(o=>{const n=EX.n[o.k];if(n){if(n[0]&&o.n===o.s)o.n=n[0];if(n[1]&&!o.eu)o.eu=n[1];}});
  // los arbustos escritos a mano se juntan con su especie, para no salir dos veces
  const nm=s=>N(s).split(' ').slice(0,2).join(' '),por=new Map();E.forEach(o=>{if(!o.arb)por.set(nm(o.s),o);});
  L=E.filter(o=>{if(!o.arb)return true;const q=por.get(nm(o.s));if(q){q.arb=o.arb;return false;}return true;});// la misma especie con dos nombres científicos (Sylvia / Curruca melanocephala): se queda la que tiene más observaciones
  const vis=new Map(),fin=s=>(s.split(' ')[1]||'').slice(0,6);L.slice().sort((a,b)=>b.c-a.c).forEach(o=>{const c=o.g+'|'+N(o.n)+'|'+fin(o.s);if(vis.has(c))o._rep=1;else vis.set(c,o);});L=L.filter(o=>!o._rep);
  L._de=E;
  L=L.filter(o=>!DOM.has(o.s)&&!EXF.has(o.k));L.forEach(o=>{const v=EXV[o.k];o.gv=v?sum(v):0;o.mg=v;o.mc=o.gv>=40?v:o.m;if(EXI.has(o.k))o.inv=1;if(EXP[o.k])o.pro=EXP[o.k];});
  P={};L.forEach(o=>{if(o.k)P[o.k]=o;const c=CASA[o.s];if(c){o.ph=c[0];o.cl=c[2];o.casa=c;}});return L;}
// las de fuera de Navarra: {t, e} de mundo.json, una vez por visita
const CONMU=true;    // docs/especies/mundo.json ya está publicado (27 dic. 2026)
let MU=null,MUp=null;
function mundo(){if(MU)return Promise.resolve(MU);if(MUp)return MUp;MUp=(async()=>{for(const b of BASES){try{const r=await fetch(b+'mundo.json');if(r.ok){const j=await r.json();j.e.forEach(o=>{o.w=1;o.z=[];if(!P[o.k])P[o.k]=o;});FF.mete&&FF.mete('d',{k:'_mundo',d:j,t:Date.now()}).catch(()=>{});return MU=j;}}catch(e){}}
  const j=await FF.texto('_mundo');if(j&&j.e){j.e.forEach(o=>{o.w=1;o.z=[];if(!P[o.k])P[o.k]=o;});return MU=j;}MUp=null;return null;})();return MUp;}
const ambito=()=>{const A=lista();return S.amb==='na'||!MU?A:A.concat(MU.e);};
const TR={};
async function detalle(o){if(!o.k)return {};const n=o.w?'m/'+o.k%1000:o.k%500;if(TR[n])return TR[n][o.k]||{};
  const red=(async()=>{for(const b of BASES){try{const r=await fetch(b+n+'.json?v='+encodeURIComponent((o.w?MU&&MU.t:(window.ESPECIES||{}).t)||''));if(r.ok){TR[n]=await r.json();return TR[n][o.k]||{};}}catch(e){}}return null;})();
  // con poca cobertura no se espera a la red si la ficha ya está guardada en el móvil
  const g=await FF.texto(idv(o));if(!g)return red;
  return await Promise.race([red,new Promise(r=>setTimeout(()=>r(null),2500))])||g;}
const visto=()=>{try{const v=JSON.parse(localStorage.getItem('ffVisto')||'{}');return v&&typeof v==='object'&&!Array.isArray(v)?v:{};}catch(e){return {};}};
const idv=o=>String(o.k||o.s);
const marcaV=o=>{const v=visto(),k=idv(o);if(v[k])delete v[k];else{const d=new Date();v[k]=[d.getFullYear(),d.getMonth()+1,d.getDate()].map(x=>String(x).padStart(2,'0')).join('-');}try{localStorage.setItem('ffVisto',JSON.stringify(v));}catch(e){}return !!v[k];};

/* ---------- sonido (uno cada vez) ---------- */
let AU=null,FIN=null;
function calla(){if(AU){const a=AU;AU=null;a.pause();a.removeAttribute('src');a.load();}if(FIN){const f=FIN;FIN=null;f();}}
function suena(u,cb){calla();const a=new Audio();AU=a;FIN=()=>cb(0,false);a.preload='auto';a.src=FF.src(u);let paso=0;
  a.ontimeupdate=()=>{if(AU===a)cb(a.duration?a.currentTime/Math.min(a.duration,60):0,true);if(a.currentTime>60)calla();};a.onended=()=>{if(AU===a)calla();};
  // casa → su web → lo guardado en el móvil
  a.onerror=async()=>{if(AU!==a||!a.src)return;if(paso===0){paso=1;if(a.src!==u&&navigator.onLine!==false){a.src=u;a.play().catch(()=>{});return;}}
    if(paso===1){paso=2;const x=await FF.objeto(u);if(AU!==a)return;if(x){a.src=x;a.play().catch(()=>{});return;}}calla();avisa('No se ha podido escuchar. Mira si tienes conexión.');};
  cb(0,true);const p=a.play();if(p&&p.catch)p.catch(e=>{if(AU===a&&e.name!=='AbortError'&&e.name!=='NotSupportedError'){calla();}});}
const avisa=t=>{if(typeof toast==='function')toast(T(t));};
function onda(k,n){let s=(+k||7)%9973+13;const v=[];for(let i=0;i<(n||38);i++){s=(s*16807)%2147483647;v.push(16+Math.round((.35+.65*Math.abs(Math.sin(i*.42+(k%7))))*(s%100)/100*84));}
  return `<div class="ffOnda" aria-hidden="true">${v.map(h=>`<i style="height:${h}%"></i>`).join('')}</div>`;}
function enchufa(bt,on,u){const pinta=(p,s)=>{if(!bt.isConnected)return;bt.innerHTML=s?I.stop:I.play;bt.setAttribute('aria-label',T(s?'Parar':'Escuchar'));bt.dataset.s=s?'1':'';const b=on.querySelectorAll('i'),k=Math.round(p*b.length);b.forEach((x,i)=>x.classList.toggle('ya',i<k));};
  bt.onclick=()=>{if(bt.dataset.s)calla();else suena(u,pinta);};}
document.addEventListener('visibilitychange',()=>{if(document.hidden)calla();});

/* ---------- pantallas ---------- */
const S={amb:'na',v:'portada',g:'',q:'',z:'',sub:'',ord:'vistas',n:60};let root=null,OBS=null;
function pon(h){if(OBS){OBS.disconnect();OBS=null;}root.innerHTML=h;}
const cab=(t)=>`<div class="ffCab"><button class="ffAt" data-at="1" aria-label="${X(T('Volver'))}">‹ Volver${I.at}</button><h2>${X(T(t))}</h2></div>`;
const bus=()=>`<label class="ffBus">${I.lupa}<input type="search" id="ffQ" aria-label="${X(T('Buscar especie'))}" placeholder="${X(T('Busca: milano, haya, Fagus…'))}" value="${X(S.q)}" autocomplete="off"></label>`;
function sube(){const y=root.getBoundingClientRect().top+scrollY-110;if(scrollY>y)scrollTo(0,Math.max(0,y));}
function modo(){sec.classList.add('ffOn');sec.classList.toggle('ffVieja',S.v==='temporada');sec.classList.toggle('ffFlor',S.v==='jardin');}
function tipo(v){const b=document.querySelector(`#biTp [data-v="${v}"]`);if(b)b.click();}
function ir(v,x){calla();const antes=S.v;Object.assign(S,{v,n:60},x||{});
  if((antes==='temporada'||antes==='jardin')&&v!==antes){PARA=1;try{tipo('');}finally{PARA=0;}}
  if(v==='temporada'){PARA=1;try{tipo('__temp');}finally{PARA=0;}}if(v==='jardin'){PARA=1;try{tipo('Flores');}finally{PARA=0;}}
  pinta();sube();setTimeout(sube,60);setTimeout(sube,250);}
let PARA=0;
function atras(){if(S.v==='portada')return;ir('portada',{q:'',g:'',z:'',sub:'',ord:'vistas'});}
const AMB=[['na','Navarra'],['mu','Mundo']];
const bAmb=()=>!CONMU?'':`<div class="ffAmb" role="group" aria-label="${X(T('Dónde'))}">${AMB.map(([k,n])=>`<button data-amb="${k}" aria-pressed="${S.amb===k}" class="${S.amb===k?'on':''}">${X(T(n))}</button>`).join('')}</div>`;
function ponAmb(){root.querySelectorAll('[data-amb]').forEach(b=>b.onclick=async()=>{const k=b.dataset.amb;if(k===S.amb)return;
  if(k!=='na'&&!MU){b.textContent=T('Cargando…');const m=await mundo();if(!b.isConnected)return;if(!m){avisa('No se han podido cargar. Mira si tienes conexión.');pinta();return;}}
  S.amb=k;S.z='';S.sub='';S.n=60;if(S.ord==='mes'&&k!=='na')S.ord='vistas';pinta();});}
function pinta(){modo();const A=ambito();
  if(!A.length){pon(`<p class="ffVac">${X(T('Las fichas se están preparando y llegarán con la próxima actualización de datos.'))}</p>`);return;}
  if(S.v==='lista')return pLista(A);if(S.v==='juego')return pJuego(A);if(S.v==='cuaderno')return pCuaderno(A);if(S.v==='herido')return pHerido();
  if(S.v==='temporada'||S.v==='jardin'){pon(cab(S.v==='temporada'?'Temporada de setas y frutos':'Flores para tu jardín').replace('margin-bottom','m'));root.querySelector('[data-at]').onclick=atras;return;}
  const nv=Object.keys(visto()).length,hay=A.filter(o=>o.au&&o.ph&&o.g==='Aves').length>=8;
  const AH=ahora(A);
  pon(`${bus()}${bAmb()}${AH.length?`<div class="ffHoy"><h3>${X(T('Ahora en Navarra'))}</h3><p>${X(T('Fáciles de ver en'))} ${X(T(MES[new Date().getMonth()]))}. ${X(T('Cada día salen otras.'))}</p><div class="ffTi">${AH.map(o=>`<div><button class="ve" data-ah="${X(idv(o))}"><img ${FF.img(o.ph,'','lista')} alt="" referrerpolicy="no-referrer"><b>${X(o.n)}</b></button>${o.au?`<button class="oi" data-oi="${X(idv(o))}" aria-label="${X(T('Escuchar'))}">${I.play}</button>`:''}</div>`).join('')}</div></div>`:''}<div class="ffGr">${G.map(([k,n,f,pos,an,fn,sub])=>{const E=A.filter(fn);if(!E.length)return '';let im=S.amb==='mu'&&k!=='aves'?'':f;const f2=im;if(!im){const W=S.amb==='mu'?E.filter(o=>o.w&&!o.es&&o.ph):[],o=(W.length?W:E.filter(o=>o.ph)).slice().sort(W.length?(a,b)=>b.c-a.c:orden)[0];im=o?o.ph:'';}
      const s=k==='aves'&&!hay?'':sub;return `<button class="ffG${an?' ancho':''}" data-g="${k}" style="${im?`background:#2b4435 url('${url(im)}') ${/\//.test(pos||'')?pos:(pos||'50% 50%')+'/cover'} no-repeat!important`:''}"><span>${X(T(n))}${s?`<small>${X(T(s))}</small>`:''}</span></button>`;}).join('')}</div>
   ${hay?`<div class="ffCaja ffAmar"><h3>${X(T('¿Quién canta?'))}</h3><p>${X(T('Escucha un canto y acierta de qué pájaro es.'))}</p><button class="ffBt" data-v="juego">${X(T('Jugar'))}</button></div>`:''}
   <button class="ffCaja ffVerde ffFila" data-v="cuaderno"><div><h3>${X(T('Mi cuaderno'))}</h3><p>${X(T('Marca lo que has visto y mira cuántas especies llevas.'))}</p></div><span class="ffNum">${nv}</span></button>
   <button class="ffCaja ffVerde ffFila" data-v="herido"><div><h3>${X(T('¿Un animal herido?'))}</h3><p>${X(T('Qué hacer y a quién llamar.'))}</p></div></button>
   <button class="ffCaja ffVerde ffFila" data-v="temporada"><div><h3>${X(T('Temporada'))}</h3><p>${X(T('Qué setas y frutos se recogen cada mes.'))}</p></div></button>
   <button class="ffCaja ffVerde ffFila" data-v="jardin"><div><h3>${X(T('Flores para tu jardín'))}</h3><p>${X(T('Cuáles van bien en tu zona y cómo cuidarlas.'))}</p></div></button>
   <p class="ffCnt" style="margin-top:18px">${A.length.toLocaleString('es-ES')} ${X(T(S.amb==='na'?'fichas de especies vistas en Navarra. No damos sitios exactos de ninguna.':'fichas de Navarra y del resto del mundo.'))}</p>`);ponAmb();
  root.querySelectorAll('[data-ah]').forEach(b=>b.onclick=()=>{const o=AH.find(x=>idv(x)===b.dataset.ah);if(o)ficha(o);});
  root.querySelectorAll('[data-oi]').forEach(b=>b.onclick=async()=>{if(b.dataset.s){calla();return;}const o=AH.find(x=>idv(x)===b.dataset.oi),d=await detalle(o),a=d&&(d.au||[]).find(x=>url(x.u));if(!b.isConnected)return;if(!a){avisa('No se ha podido escuchar. Mira si tienes conexión.');return;}
    suena(a.u,(p,s)=>{if(!b.isConnected)return;b.innerHTML=s?I.stop:I.play;b.dataset.s=s?'1':'';b.setAttribute('aria-label',T(s?'Parar':'Escuchar'));});});
  root.querySelectorAll('[data-g]').forEach(b=>b.onclick=()=>ir('lista',{g:b.dataset.g,q:'',z:'',sub:''}));
  root.querySelectorAll('[data-v]').forEach(b=>b.onclick=()=>ir(b.dataset.v));
  $('ffQ').oninput=e=>{const q=e.target.value;if(N(q).trim().length<2)return;S.q=q;S.v='lista';S.g='';S.n=60;pinta();const i=$('ffQ');i.focus();i.setSelectionRange(q.length,q.length);};}
function tarj(o,alto){const k=col(o),v=visto()[idv(o)];
  return `<button class="ffE" data-k="${X(idv(o))}" style="background:${k.c}!important;color:${k.t}!important">${o.ph?`<span class="fo" style="height:${alto}px"><img ${FF.img(o.ph,'','lista')} alt="" loading="lazy" decoding="async" referrerpolicy="no-referrer">${o.au?`<span class="son">${I.son}</span>`:''}${v?`<span class="vis">${I.ok}</span>`:''}</span>`:''}
   <span class="tx"><b>${X(o.n)}</b>${o.n!==o.s?`<i>${X(o.s)}</i>`:''}${o.eu?`<em>${X(o.eu)}</em>`:''}${o.w?`<span class="fu">${X(T(o.es?'España':o.ue?'Europa':'Mundo'))}</span>`:''}${o.inv?`<span class="fu in2">${X(T('Invasora'))}</span>`:''}${o.pro?`<span class="fu pr2">${X(T(PRO[o.pro][0]))}</span>`:''}${(boe(o)||{}).t==='tox'||/^[GL]/.test(toxP(o))?`<span class="fu tx2">${X(T('Tóxica'))}</span>`:''}</span></button>`;}
function muro(R,caja){let i=0;const C=[0,0],D=caja.children;
  const mete=()=>{const f=['',''];for(const o of R.slice(i,i+40)){const a=[178,150,216,190][(o.k||3)%4],c=C[0]<=C[1]?0:1;C[c]+=(o.ph?a:0)+90;f[c]+=tarj(o,a);}i+=40;[0,1].forEach(c=>D[c].insertAdjacentHTML('beforeend',f[c]));};mete();
  caja.onclick=e=>{const b=e.target.closest('[data-k]');if(!b)return;const o=R.find(x=>idv(x)===b.dataset.k);if(o)ficha(o);};
  if(R.length>40&&'IntersectionObserver'in window){const p=document.createElement('div');p.style.height='1px';caja.after(p);OBS=new IntersectionObserver(E=>{if(E.some(x=>x.isIntersecting)&&i<R.length){mete();OBS.unobserve(p);if(i<R.length)OBS.observe(p);}},{rootMargin:'900px'});OBS.observe(p);}
  else while(i<R.length)mete();}
const MURO='<div class="ffMu"><div></div><div></div></div>';
// al buscar: primero el nombre exacto, luego el que empieza por la palabra entera, luego el resto
const punt=(o,q)=>{const n=N(o.n),s=N(o.s);return n===q||s===q?4:n.startsWith(q+' ')||s.startsWith(q+' ')?3:(' '+n+' ').includes(' '+q+' ')?2:n.startsWith(q)?1:0;};
/* «Guardar para el monte»: textos y fotos de un apartado de Navarra en el móvil (web/flora-guardado.js) */
function monte(g,B){const c=$('ffMon');if(!c||!g||S.amb!=='na'||!FF.pack)return;
  const mb=n=>n<10?Math.max(1,Math.round(n)):Math.round(n/10)*10,ph=B.filter(o=>/^https:/.test(o.ph||'')).length,au=B.filter(o=>o.au).length,f1=mb(ph*.09+4),f2=mb(ph*.09+4+au*1.2);
  const caja=(t,x,b)=>{if(c.isConnected)c.innerHTML=`<div class="ffMo"><b>${X(T(t))}</b><p role="status">${x}</p>${b?`<div>${b}</div>`:''}</div>`;};
  const va=M=>{const p=c.querySelector('p');if(p&&c.querySelector('[data-alto]'))p.textContent=`${M.h.toLocaleString('es-ES')} ${T('de')} ${M.n.toLocaleString('es-ES')}`;else{caja('Guardando para el monte…',`${M.h} ${X(T('de'))} ${M.n}`,`<button class="ffBt claro" data-alto="1">${X(T('Parar'))}</button>`);const b=c.querySelector('[data-alto]');if(b)b.onclick=()=>{M.alto=true;};}};
  const baja=can=>{va({h:0,n:B.length});FF.pack(g[0],B,can,detalle,M=>{if(c.isConnected)va(M);}).then(M=>{if(!M)return;avisa(M.lleno?'No queda sitio en el móvil: se ha guardado lo que ha cabido.':M.red?'Se ha cortado la conexión. Vuelve a darle cuando tengas buena señal.':M.alto?'Parado. Lo guardado se queda.':'Guardado. Ya lo puedes ver sin cobertura.');pon0();}).catch(()=>pon0());};
  function pon0(){if(!c.isConnected)return;const m=FF.marcha(),p=FF.packs()[g[0]];if(m&&m.g===g[0]){va(m);return;}
    if(p&&p.n>=p.de*.9){const nue=B.length>p.de;caja('Guardado para el monte',`${p.n.toLocaleString('es-ES')} ${X(T('fichas'))} · ${p.mb} MB${p.c?' · '+X(T('con cantos')):''}`,(nue||(!p.c&&au>=B.length*.3)?`<button class="ffBt claro" data-b="1">${X(T(nue?'Poner al día':'Añadir los cantos'))}</button>`:'')+`<button class="ffBt" data-x="1">${X(T('Borrar'))}</button>`);
      const b=c.querySelector('[data-b]');if(b)b.onclick=()=>baja(nue?!!p.c:true);c.querySelector('[data-x]').onclick=async e=>{e.target.disabled=true;await FF.borra(g[0]);pon0();};return;}
    if(!FF.hay()){c.innerHTML='';return;}
    caja('Guardar para el monte',X(T('Para ver estas fichas sin cobertura. Mejor con wifi.')),`<button class="ffBt claro" data-b="0">${X(T(p?'Seguir guardando':'Fotos y textos'))} · ${f1} MB</button>${au>=B.length*.3?`<button class="ffBt" data-b="1">${X(T('También los cantos'))} · ${f2} MB</button>`:''}`);
    c.querySelectorAll('[data-b]').forEach(b=>b.onclick=()=>baja(b.dataset.b==='1'));}
  pon0();if(!FF.hay())FF.mira().then(ok=>{if(ok)pon0();});}
function pLista(A){const g=G.find(x=>x[0]===S.g),B=g?A.filter(g[5]):A,subs=[...new Set(B.map(o=>o.g))].sort((a,b)=>a.localeCompare(b,'es')),Z=S.amb!=='na'?[]:[...new Set(B.flatMap(o=>o.z.map(z=>z[0])))].sort((a,b)=>a.localeCompare(b,'es'));
  const op=(v,t,s)=>`<option value="${X(v)}"${v===s?' selected':''}>${X(T(t))}</option>`;
  pon(cab(g?g[1]:'Todas las especies')+bus()+bAmb()+`<div class="ffFil">${subs.length>1?`<label class="todo">${X(T('Grupo'))}<select id="ffS">${op('','Todos',S.sub)}${subs.map(s=>op(s,s,S.sub)).join('')}</select></label>`:''}
    ${S.amb!=='na'?'':`<label>${X(T('Zona'))}<select id="ffZ">${op('','Toda Navarra',S.z)}${Z.map(z=>op(z,z.split(' (')[0],S.z)).join('')}</select></label>`}
    <label${S.amb!=='na'?' class="todo"':''}>${X(T('Orden'))}<select id="ffO">${op('vistas','Más vistas',S.ord)}${op('az','De la A a la Z',S.ord)}${S.amb==='na'?op('mes','Se ven este mes',S.ord):''}${B.some(o=>o.au)?op('canto','Con canto',S.ord):''}</select></label></div>${S.g==='inv'?`<p class="ffCnt">${X(T('Las del catálogo español de especies exóticas invasoras que se han visto en Navarra. No sueltes ninguna en el campo ni la lleves de un sitio a otro.'))}</p>`:''}<div id="ffMon"></div><div id="ffR"></div>`);monte(g,B);
  root.querySelector('[data-at]').onclick=atras;ponAmb();
  const R=()=>{if(OBS){OBS.disconnect();OBS=null;}const q=N(S.q).trim(),mes=new Date().getMonth();
    let F=B.filter(o=>(!S.sub||o.g===S.sub)&&(!S.z||o.z.some(z=>z[0]===S.z))&&(!q||N(o.n+' '+o.s+' '+(o.eu||'')+' '+(o.f||'')).includes(q)));
    if(S.ord==='canto')F=F.filter(o=>o.au);
    if(S.ord==='mes'){const de=EX.v?'mg':'m';F=F.filter(o=>o[de]&&o[de][mes]>0&&o[de][mes]>=Math.max(...o[de])*.25).sort((a,b)=>b[de][mes]-a[de][mes]);}
    else if(S.ord==='az')F.sort((a,b)=>(a.n===a.s)-(b.n===b.s)||a.n.localeCompare(b.n,'es'));
    else F.sort((a,b)=>q?(punt(b,q)-punt(a,q)||(a.w||0)-(b.w||0)||orden(a,b)):S.amb==='mu'?((b.w&&!b.es?1:0)-(a.w&&!a.es?1:0)||b.c-a.c):orden(a,b));
    $('ffR').innerHTML=F.length?`<div class="ffCnt">${F.length.toLocaleString('es-ES')} ${X(T(F.length===1?'especie':'especies'))}</div>${MURO}`:`<p class="ffVac">${X(T('No hay fichas con esa búsqueda. Prueba con otro nombre o quita algún filtro.'))}</p>`+(CONMU&&q&&S.amb!=='mu'?`<button class="ffBt ambar" id="ffFu">${X(T('Buscar en todo el mundo'))}</button>`:'');
    if($('ffFu'))$('ffFu').onclick=()=>{const b=root.querySelector('[data-amb="mu"]');if(b)b.click();};
    if(F.length)muro(F,$('ffR').querySelector('.ffMu'));};
  R();let tm=0;$('ffQ').oninput=e=>{S.q=e.target.value;clearTimeout(tm);tm=setTimeout(R,180);};
  if($('ffZ'))$('ffZ').onchange=e=>{S.z=e.target.value;R();};$('ffO').onchange=e=>{S.ord=e.target.value;R();};if($('ffS'))$('ffS').onchange=e=>{S.sub=e.target.value;R();};}
function pCuaderno(){const v=visto(),A=MU?lista().concat(MU.e):lista();if(!MU&&CONMU&&Object.keys(v).some(k=>!A.some(o=>idv(o)===k)))mundo().then(m=>{if(m&&S.v==='cuaderno')pCuaderno();});const R=A.filter(o=>v[idv(o)]).sort((a,b)=>String(v[idv(b)]).localeCompare(String(v[idv(a)])));
  pon(cab('Mi cuaderno')+(R.length?`<div class="ffCnt">${R.length} ${X(T(R.length===1?'especie vista':'especies vistas'))}</div>${MURO}`:`<p class="ffVac">${X(T('Todavía está vacío. Cuando veas una planta o un animal, abre su ficha y pulsa «¡Lo he visto!».'))}</p>`));
  root.querySelector('[data-at]').onclick=atras;if(R.length)muro(R,root.querySelector('.ffMu'));}

/* ---------- ¿Quién canta? ---------- */
const J={b:0,t:0,ya:[]},baraja=a=>{a=a.slice();for(let i=a.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]];}return a;};
async function pJuego(){const A=lista(),C=A.filter(o=>o.g==='Aves'&&o.au&&o.ph).sort(orden).slice(0,110);
  let pos=C.filter(o=>!J.ya.includes(o.k));if(!pos.length){J.ya=[];pos=C;}
  pon(cab('¿Quién canta?')+`<p class="ffVac">${X(T('Buscando un canto…'))}</p>`);root.querySelector('[data-at]').onclick=atras;
  const marca=root.firstChild,o=baraja(pos)[0],d=await detalle(o);if(S.v!=='juego'||!marca.isConnected)return;
  const au=d&&d.au&&d.au[0];if(!au){root.querySelector('.ffVac').textContent=T('No se ha podido cargar. Mira si tienes conexión.');return;}
  J.ya.push(o.k);const op=baraja([o,...baraja(C.filter(x=>x!==o&&x.n!==o.n)).slice(0,3)]);
  root.querySelector('.ffVac').outerHTML=`<div class="ffJu"><button class="ffPl" aria-label="${X(T('Escuchar'))}">${I.play}</button>${onda(o.k,30)}</div>
   <div class="ffOp">${op.map(x=>`<button data-k="${x.k}"><img ${FF.img(x.ph)} alt="" referrerpolicy="no-referrer"><span>${X(x.n)}</span></button>`).join('')}</div><div id="ffJr" class="ffVac" role="status">${J.t?`${J.b} ${X(T('aciertos de'))} ${J.t}`:X(T('Pulsa el botón, escucha y elige.'))}</div>`;
  enchufa(root.querySelector('.ffPl'),root.querySelector('.ffJu .ffOnda'),au.u);
  let hecho=false;root.querySelectorAll('.ffOp button').forEach(b=>b.onclick=()=>{if(hecho){const x=P[b.dataset.k];if(x)ficha(x);return;}hecho=true;const si=+b.dataset.k===o.k;J.t++;if(si)J.b++;
    root.querySelectorAll('.ffOp button').forEach(x=>{if(+x.dataset.k===o.k)x.classList.add('si');else if(x===b)x.classList.add('no');});
    $('ffJr').innerHTML=`<b>${X(T(si?'¡Muy bien!':'Casi.'))}</b> ${X(T('Es'))}: <b>${X(o.n)}</b>. ${J.b} ${X(T('aciertos de'))} ${J.t}.<br><span style="font-size:13px">${X(T('Sonido'))}: ${X(au.a)} · ${X(au.l)}</span><br><button class="ffBt" id="ffOt">${X(T('Otro canto'))}</button> <button class="ffBt claro" id="ffVe">${X(T('Ver su ficha'))}</button>`;
    $('ffOt').classList.add('ambar');
    $('ffOt').onclick=()=>{calla();pJuego(A);};$('ffVe').onclick=()=>ficha(o);});}

/* ---------- ficha a pantalla completa ---------- */
const IU={CR:'En peligro crítico en el mundo',EN:'En peligro en el mundo',VU:'Vulnerable en el mundo',NT:'Casi amenazada en el mundo'};
function cierra(){calla();const f=$('ffFicha');if(f)f.remove();document.documentElement.style.overflow='';if(S.v==='cuaderno'||S.v==='portada'){const y=scrollY;pinta();scrollTo(0,y);}else marcaMuro();}
function marcaMuro(){const v=visto();root.querySelectorAll('.ffE[data-k]').forEach(b=>{const f=b.querySelector('.fo'),e=b.querySelector('.vis');if(!f)return;if(v[b.dataset.k]&&!e)f.insertAdjacentHTML('beforeend',`<span class="vis">${I.ok}</span>`);else if(!v[b.dataset.k]&&e)e.remove();});}
function tempo(o){try{const s=N(o.s),n=NREC.find(x=>x.l&&(s.startsWith(N(x.l).split(' / ')[0])||N(x.l).startsWith(s)));return n?n.m.map(m=>MES[m-1]).join(', '):'';}catch(e){return '';}}
function ficha(o){calla();lista();let f=$('ffFicha');if(f)f.remove();f=document.createElement('div');f.id='ffFicha';f.setAttribute('role','dialog');f.setAttribute('aria-modal','true');f.setAttribute('aria-label',o.n);f.style.cssText=vars(o);f.dataset.k=idv(o);
  f.innerHTML=`<button class="volver" aria-label="${X(T('Volver'))}">‹ Volver${I.at}</button><div class="dentro"></div>`;document.body.appendChild(f);document.documentElement.style.overflow='hidden';
  f.querySelector('.volver').onclick=cierra;f.querySelector('.volver').focus({preventScroll:true});
  dentro(f,o,o.k?undefined:{});if(o.k)detalle(o).then(d=>{if(f.isConnected&&f.dataset.k===idv(o))dentro(f,o,d);FF.guarda(idv(o),o,d);});}
/* ---------- setas: ¿se comen? Solo lo que dice el BOE (Real Decreto 30/2009, anexo, copiado entero el 27 dic. 2026) ----------
   D = venenosas o tóxicas · A = se pueden vender frescas · B = solo cultivadas · C = solo en conserva, tras un tratamiento.
   Entre barras, los nombres científicos de ahora de la misma seta. En D, una palabra sola es el género entero.
   X = tóxicas muy conocidas que el BOE no nombra. o.tox = tóxica según Wikidata. NUNCA poner «comestible» por otra fuente. */
const BOE='https://www.boe.es/buscar/act.php?id=BOE-A-2009-1110#an',pon2=t=>new Set(t.split(/[,|]/).map(x=>x.trim().toLowerCase()));
const SD=pon2(`Agaricus iodosmus|Agaricus pilatianus,Agaricus moelleri|Agaricus praeclaresquamosus,Agaricus placomyces,Agaricus xanthodermus|Agaricus xanthoderma,Amanita gemmata|Amanita junquillea,Amanita muscaria,Amanita pantherina,Amanita phalloides,Amanita porrinensis,Amanita proxima,Amanita verna,Amanita virosa,
Boletus lupinus|Rubroboletus lupinus,Boletus pulchrotinctus|Rubroboletus pulchrotinctus,Boletus rhodoxanthus|Rubroboletus rhodoxanthus,Boletus satanas|Rubroboletus satanas,Choiromyces meandriformis,Clitocybe acromelalga|Paralepistopsis acromelalga,Clitocybe alnetorum,Clitocybe amoenolens|Paralepistopsis amoenolens,Clitocybe candicans|Leucocybe candicans,Clitocybe cerussata,Clitocybe clavipes|Ampulloclitocybe clavipes,Clitocybe dealbata,Clitocybe diatreta,Clitocybe ericetorum,Clitocybe festiva,Clitocybe gracilipes,Clitocybe nebularis|Lepista nebularis|Collybia nebularis,Clitocybe phyllophila|Collybia phyllophila,Clitocybe rivulosa|Collybia rivulosa,
Conocybe,Coprinus atramentarius|Coprinopsis atramentaria,Coprinus romagnesianus|Coprinopsis romagnesiana,Cortinarius|Phlegmacium|Thaxterogaster|Calonarius|Cystinarius|Aureonarius|Hygronarius|Volvanarius,Entoloma lividum|Entoloma sinuatum|Entoloma eulividum,Entoloma nidorosum,Entoloma niphoides,Entoloma rhodopolium,Entoloma vernum,Galerina,Gymnopilus,Gyromitra|Paragyromitra|Discina gigas,Hebeloma crustuliniforme,Hebeloma sinapizans,Hypholoma fasciculare,Hypholoma sublateritium|Hypholoma lateritium,Hygrocybe conica|Hygrocybe nigrescens,Inocybe|Inosperma|Pseudosperma|Mallocybe,
Lactarius chrysorrheus,Lactarius helvus,Lactarius necator|Lactarius turpis,Lactarius torminosus,Lepiota|Echinoderma,Chlorophyllum brunneum|Chlorophyllum bohemicum,Macrolepiota venenata|Chlorophyllum venenatum,Mycena pura,Mycena rosea,Omphalotus illudens,Omphalotus olearius,Panaeolus|Panaeolina,Paxillus filamentosus|Paxillus rubicundulus,Paxillus involutus,Pholiota squarrosa,Pholiotina,Pleurocybella porrigens,Pluteus nigroviridis,Pluteus salicinus,Psilocybe|Deconica,Ramaria formosa,Ramaria pallida,Russula emetica,Scleroderma,
Stropharia aeruginosa,Stropharia coronilla,Stropharia cyanea|Stropharia caerulea,Stropharia semiglobata|Protostropharia semiglobata,Stropharia stercoraria|Protostropharia stercoraria,Tricholoma auratum,Tricholoma equestre,Tricholoma filamentosum,Tricholoma flavovirens,Tricholoma josserandii,Tricholoma pardinum,Tricholoma sulfureum|Tricholoma sulphureum,Tricholoma scioides|Tricholoma sciodes,Tricholoma sejunctum,Tricholoma virgatum`),
SA=pon2(`Agaricus campestris,Agaricus sylvaticus|Agaricus silvaticus,Agrocybe aegerita|Agrocybe cylindracea|Cyclocybe aegerita|Cyclocybe cylindracea,Amanita caesarea,Amanita ponderosa,Boletus aereus,Boletus edulis,Boletus pinophilus|Boletus pinicola,Boletus reticulatus|Boletus aestivalis,Calocybe gambosa,Cantharellus cibarius,Cantharellus cinereus|Craterellus cinereus,Cantharellus lutescens|Craterellus lutescens,Cantharellus tubaeformis|Craterellus tubaeformis,Cantharellus subpruinosus,Clitocybe geotropa|Infundibulicybe geotropa,Craterellus cornucopioides,Fistulina hepatica,Hygrocybe pratensis|Cuphophyllus pratensis,Hydnum albidum,Hydnum repandum,Hydnum rufescens,Hygrophorus agathosmus,Hygrophorus gliocyclus,Hygrophorus latitabundus|Hygrophorus limacinus,Hygrophorus marzuolus,Hygrophorus penarius,Hygrophorus russula,
Lactarius deliciosus,Lactarius quieticolor,Lactarius salmonicolor,Lactarius sanguifluus,Lactarius semisanguifluus,Lepista panaeolus|Lepista luscina,Lepista nuda|Collybia nuda,Lepista personata|Lepista saeva|Collybia personata,Macrolepiota procera,Marasmius oreades,Pleurotus eryngii,Pleurotus ostreatus,Rhizopogon luteolus|Rhizopogon obtextus,Rhizopogon roseolus,Russula cyanoxantha,Russula virescens,Suillus luteus,Terfezia arenaria,Terfezia claveryi,Terfezia leptoderma,Tricholoma portentosum,Tricholoma terreum,Tuber aestivum,Tuber borchii,Tuber brumale,Tuber indicum,Tuber magnatum,Tuber melanosporum|Tuber nigrum,Ustilago maydis|Mycosarcoma maydis,Xerocomus badius|Boletus badius|Imleria badia`),
SB=pon2(`Agaricus arvensis,Agaricus bisporus|Agaricus brunnescens,Agaricus bitorquis,Agaricus blazei|Agaricus subrufescens,Auricularia auricula-judae,Auricularia polytricha,Coprinus comatus,Flammulina velutipes,Grifola frondosa,Hericium erinaceus,Lentinula edodes,Hypsizygus marmoreus,Hypsizygus tessulatus|Hypsizygus tessellatus,Pholiota nameko|Pholiota microspora,Pleurotus cystidiosus,Pleurotus cornucopiae|Pleurotus citrinopileatus,Pleurotus djamor,Pleurotus fabellatus,Pleurotus nebrodensis,Pleurotus pulmonarius,Pleurotus sajor-caju,Pleurotus tuber-regium,Sparassis crispa,Stropharia rugosoannulata,Tremella fuciformis,Tremella mesenterica,Tricholoma caligatum|Tricholoma matsutake,Volvariella volvacea`),
SC=pon2('Helvella,Dissingia,Paxina,Morchella'),
SX=pon2('Amanita bisporigera,Amanita ocreata,Amanita exitialis,Amanita smithiana,Amanita regalis,Chlorophyllum molybdites,Omphalotus,Hapalopilus rutilans,Hapalopilus nidulans,Sarcosphaera coronaria');
window.bnBoe=o=>boe(o);function boe(o){if(o.tp!=='Setas'||o.g==='Líquenes')return null;if(o._boe)return o._boe;const s=o.s.toLowerCase().split(' ').slice(0,2).join(' '),g=s.split(' ')[0],es=S=>S.has(s)||S.has(g);
  return o._boe=es(SD)?{t:'tox',h:'Tóxica',x:SD.has(s)?'El BOE la tiene en su lista de setas venenosas o tóxicas: está prohibido venderla de ninguna forma.':'El BOE mete a todo su género en la lista de setas venenosas o tóxicas: está prohibido venderlas de ninguna forma.'}
   :es(SX)||(o.tox&&!es(SA)&&!es(SB)&&!es(SC))?{t:'tox',h:'Tóxica',x:'Está reconocida como tóxica. No la comas nunca.',no:1}
   :es(SC)?{t:'ojo',h:'Tóxica en crudo',x:'El BOE no deja venderla fresca al público: solo en conserva, después de un tratamiento que le quita el peligro.'}
   :es(SA)?{t:'ven',h:'Autorizada para la venta',x:'El BOE permite venderla fresca si está bien identificada. Eso no quiere decir que sea seguro cogerla: el peligro está en confundirla con otra.',mas:o.tox}
   :es(SB)?{t:'ven',h:'Autorizada para la venta solo si es cultivada',x:'El BOE permite vender fresca la cultivada, no la del monte.',mas:o.tox}
   :{t:'nos',h:'Comestibilidad sin confirmar',x:'No está entre las setas que el BOE permite vender, y por eso la ley la considera sospechosa de ser tóxica. No la comas.'};}
const cajaBoe=o=>{const b=boe(o);return b?`<div class="boe ${b.t}"><h2>${X(T(b.h))}</h2><p>${X(T(b.x))}</p>${b.mas?`<p style="margin-top:8px">${X(T('Otras fuentes avisan de que puede ser tóxica en algunos casos.'))}</p>`:''}${b.no?'':`<p class="fte">${enl(BOE,X(T('Real Decreto 30/2009, BOE')))}</p>`}</div>`:'';};
const enl=(u,t)=>url(u)?`<a href="${url(u)}" target="_blank" rel="noopener">${t}</a>`:t;
/* invasoras y protegidas: lo que dice la base oficial del Ministerio (EIDOS) */
const BOEI='https://www.boe.es/buscar/act.php?id=BOE-A-2013-8565',BOEP='https://www.boe.es/buscar/act.php?id=BOE-A-2011-3582',PRO={E:['En peligro','En peligro de extinción en España'],V:['Vulnerable','Vulnerable en España']},GUAR=['646594948','646 594 948'];
const toxP=o=>window.plantaToxica&&o.tp!=='Setas'&&o.tp!=='Fauna'?plantaToxica(o.s):'';
const cajaTox=o=>{const t=toxP(o);return t?`<div class="boe ${t==='C'?'ojo':'tox'}"><h2>${X(T(PT_TX[t][0]))}</h2><p>${X(T(PT_TX[t][1]))}</p><p class="fte">${enl(PT_URL[t],X(PT_FTE[t]))}</p></div>`:'';};
const cajaLey=o=>(o.inv?`<div class="boe inv"><h2>${X(T('Especie invasora'))}</h2><p>${X(T('Está en el catálogo español de especies exóticas invasoras: vino de fuera y daña a la naturaleza de aquí. Está prohibido tenerla, llevarla de un sitio a otro, venderla o soltarla.'))}</p>${o.s==='Vespa velutina'?`<p><b>${X(T('Si ves un nido, no te acerques ni lo toques.'))}</b> ${X(T('En el pueblo o en la ciudad, avisa al ayuntamiento. En el campo, llama al 112 o al Guarderío de Medio Ambiente.'))}</p><div class="tels"><a href="tel:112">112</a><a href="tel:${GUAR[0]}">Guarderío · ${GUAR[1]}</a></div>`:''}<p class="fte">${enl(BOEI,X(T('Real Decreto 630/2013, BOE')))}</p></div>`:'')
 +(o.pro?`<div class="boe pro"><h2>${X(T(PRO[o.pro][1]))}</h2><p>${X(T('Está en el Catálogo Español de Especies Amenazadas. No la molestes ni digas dónde está.'))}</p><p class="fte">${enl(BOEP,X(T('Real Decreto 139/2011, BOE')))}</p></div>`:'');
/* ¿un animal herido? Teléfonos y consejos del Gobierno de Navarra (navarra.es y navarramasvoluntaria.navarra.es, mirados el 30 dic. 2026) */
function pHerido(){pon(cab('¿Un animal herido?')+`<div class="ffHe"><div class="tels"><a href="tel:${GUAR[0]}"><span>${X(T('Guarderío de Medio Ambiente'))}</span><b>${GUAR[1]}</b></a><a href="tel:112"><span>${X(T('Emergencias'))}</span><b>112</b></a></div>
  <div class="ffCaja ffAmar"><h3>${X(T('Está herido'))}</h3><ol><li>${X(T('Llama y di dónde estás. Te pueden pedir la ubicación y una foto por WhatsApp.'))}</li><li>${X(T('Tápalo con una toalla o una prenda: a oscuras se calma.'))}</li><li>${X(T('Si puedes hacerlo sin peligro, mételo en una caja de cartón con agujeros y déjalo en un sitio tranquilo.'))}</li><li>${X(T('Si es grande o se defiende, no intentes cogerlo.'))}</li></ol></div>
  <div class="ffCaja ffVerde"><h3>${X(T('Un pollo caído del nido'))}</h3><p>${X(T('Si no está herido, déjalo en un árbol o en un sitio alto allí mismo. Sus padres lo siguen alimentando.'))}</p><p>${X(T('Si está herido o no puedes subirlo, llama.'))}</p></div>
  <div class="ffCaja ffVerde"><h3>${X(T('Una cría de corzo sola'))}</h3><p>${X(T('No está abandonada: su madre la deja escondida y vuelve. No la toques y aléjate.'))}</p><p>${X(T('Si alguien ya la ha tocado, llama al 112.'))}</p></div>
  <p class="fte">${X(T('Fuente'))}: Gobierno de Navarra.</p></div>`);root.querySelector('[data-at]').onclick=atras;}
/* Ahora en Navarra: fáciles de ver este mes, según lo que apunta la gente. Cambian cada día. */
function ahora(A){if(!EX.v||S.amb!=='na')return [];const h=new Date(),m=h.getMonth(),dia=Math.floor((h-new Date(h.getFullYear(),0,0))/864e5),v=visto();
  const de=(fn,n,q)=>{const C=A.filter(o=>o.mg&&o.ph&&o.n!==o.s&&!o.sens&&!o.pro&&!o.inv&&fn(o)&&o.mg[m]>=2).map(o=>[o.mg[m]*Math.pow(o.mg[m]/Math.max(...o.mg),1.5),o]).sort((a,b)=>b[0]-a[0]).slice(0,n).map(x=>x[1]);return C.length?Array.from({length:Math.min(q,C.length)},(_,i)=>C[(dia*q+i)%C.length]):[];};
  const av=de(o=>o.g==='Aves'&&o.au,24,3),r=[av[0],de(o=>o.g==='Plantas con flor'||esArb(o),12,1)[0],av[1],de(o=>o.g==='Mamíferos',8,1)[0],de(o=>o.tp==='Setas'&&o.g!=='Líquenes',10,1)[0],av[2],de(o=>BICH.includes(o.g)||/^(Reptiles|Anfibios)$/.test(o.g),12,1)[0]].filter(Boolean);
  return r.length>=4?r:[];}
/* guía de campo: marcas sobre la foto, parecidos y medidas (web/flora-guia.js) */
const GU=window.FLORA_GUIA||{marcas:{},pares:[],medidas:{}};
const marcas=o=>{const g=o.tp!=='Setas'&&o.casa&&GU.marcas[o.s];return g?`<svg viewBox="0 0 ${g.tam[0]} ${g.tam[1]}" preserveAspectRatio="xMidYMid slice" role="img" aria-label="${X(g.m.map(m=>m[4].join(' ')).join('. '))}">${g.m.map(([x,y,a,b,t])=>{const ab=b>y,w=Math.max(...t.map(l=>l.length))*13,cx=a+w/2-(ab?w*.18:0),px=x<a?a-8:x>a+w?a+w+8:cx,py=ab?b-32:x<a||x>a+w?b+8:b+42;return `<path d="M${px} ${py}L${x} ${y}" stroke="#11151c" stroke-width="2.4"/><circle cx="${x}" cy="${y}" r="7.5" fill="#fff" stroke="#11151c" stroke-width="2.4"/>${t.map((l,i)=>`<text x="${a}" y="${b+i*32}">${X(T(l))}</text>`).join('')}`;}).join('')}</svg>`:'';};
// un texto largo enseña las primeras frases y el resto, con «Leer más»
const corto=x=>{if(x.length<330)return `<p>${X(x)}</p>`;const F=x.split(/(?<=[a-záéíóú0-9)»%][.!?])\s+(?=[A-ZÁÉÍÓÚÑ¿¡])/);let a='',i=0;while(i<F.length&&(!a||a.length+F[i].length<270))a+=(a?' ':'')+F[i++];const b=F.slice(i).join(' ');return b.length<60?`<p>${X(x)}</p>`:`<p>${X(a)}<span hidden> ${X(b)}</span></p><button class="mas" aria-expanded="false">${X(T('Leer más'))}</button>`;};
const medi=o=>{const M=!o.w&&GU.medidas[o.s];return M?`<div class="med">${M.map(([v,t])=>`<div><b>${X(v)}</b>${X(T(t))}</div>`).join('')}</div>`:'';};
// curva del año, con un punto en el mes de hoy
function curva(o,mx){const nc=Math.max(o.c,o.gv||0);const x=i=>+(8+i*334/11).toFixed(1),y=v=>+(112-v/mx*94).toFixed(1),P2=o.mc.map((v,i)=>[x(i),y(v)]),h=new Date().getMonth(),pro=nc>=60?o.mc[h]/mx:-1,todo=nc>=60&&o.mc.every(v=>v>=mx*.12);let d=`M${P2[0]}`;for(let i=1;i<12;i++){const m=((P2[i-1][0]+P2[i][0])/2).toFixed(1);d+=` C${m} ${P2[i-1][1]} ${m} ${P2[i][1]} ${P2[i]}`;}
  const arb=esArb(o)||['Helechos','Musgos','Líquenes'].includes(o.g),mej=T(MES[o.mc.indexOf(mx)]),tx=arb?T('Está todo el año. Se apunta más en')+' '+mej+'.':(pro<0||(o.tp==='Flora'&&pro<.12)?'':pro>=.12?T('Ahora se puede ver.')+' ':T('Ahora es difícil de ver.')+' ')+T('El mejor mes es')+' '+mej+'.',f=h>9?'end':h<2?'start':'middle';
  return `<div><h2>${X(T(todo||arb?'Se ve todo el año':'Cuándo se ve en Navarra'))}</h2><p>${X(tx)}</p><svg class="cur" viewBox="0 0 350 146" role="img" aria-label="${X(T('Mes en que más se ve'))}: ${X(T(MES[o.mc.indexOf(mx)]))}"><path d="${d} L342 114 L8 114Z" fill="var(--co)" opacity=".13"/><path d="${d}" fill="none" stroke="var(--co)" stroke-width="2.5"/><path d="M0 114H350" stroke="#aab1b7"/><circle cx="${x(h)}" cy="${y(o.mc[h])}" r="6" fill="#11151c" stroke="#fff" stroke-width="2"/><text x="${f==='end'?350:f==='start'?0:x(h)}" y="${Math.max(10,y(o.mc[h])-13)}" text-anchor="${f}">${X(T('hoy'))}</text>${M12.map((m,i)=>`<text x="${x(i)}" y="138" text-anchor="middle">${m}</text>`).join('')}</svg></div>`;}
const parecidos=o=>o.tp==='Setas'?'':GU.pares.filter(p=>p[0]===o.s||p[1]===o.s).map(p=>{const v=p[1]===o.s,q=L.find(x=>x.s===p[v?0:1]);if(!q)return '';
  return `<div><h2>¿${X(o.n)} ${X(T('o'))} ${X(q.n[0].toLowerCase()+q.n.slice(1))}?</h2><div class="cmp"><span></span><span>${X(o.n)}</span><button data-q="${X(idv(q))}">${X(q.n)}</button>${p[2].map(([a,b,c])=>`<span>${X(T(a))}</span><span>${X(v?c:b)}</span><span>${X(v?b:c)}</span>`).join('')}</div></div>`;}).join('');
function dentro(f,o,d){const D=d||{},F=(o.casa?[{u:o.casa[0],a:o.casa[1]}]:[]).concat(D.ph&&D.ph.length?D.ph:(o.ph&&!o.casa?[{u:o.ph}]:[])),au=(D.au||[]).filter(a=>url(a.u)),a=o.arb,rev=D.rev||o.rev;
  f.classList.toggle('sinFoto',!F.length);if(o.m&&!o.mc)o.mc=o.m;const mx=o.mc?Math.max(...o.mc):0,tot=o.z.reduce((s,z)=>s+z[1],0),tm=tempo(o),v=!!visto()[idv(o)];
  const tx=(D.tx||[]).map(([t,x])=>`<div><h2>${X(T(t||'Qué es'))}</h2>${corto(x)}</div>`).join(''),gu=marcas(o),h1=`<h1${o.n.length>20?' class="lar"':''}>${X(o.n)}</h1>`;
  const pa=(o.w&&MU?L.concat(MU.e):L).filter(x=>x!==o&&x.ph&&x.s.split(' ')[0]===o.s.split(' ')[0]).sort(orden).slice(0,10);
  const cre=p=>p&&p.a?`${X(T('Foto'))}: ${p.s?enl(p.s,`${X(autor(p.a))} · ${X(p.l)}`):X(p.a)}`:'';
  f.querySelector('.dentro').innerHTML=`${F.length?`<div class="foto${gu?' guia':''}"><div class="tira">${F.map((p,i)=>`<figure><img ${FF.img(url(p.u)?p.u:'',i?'':o.ph)} alt="${X(o.n)}" ${i?'loading="lazy"':''} referrerpolicy="no-referrer">${i?'':gu}</figure>`).join('')}</div>${F.length>1?`<span class="cuenta">1 / ${F.length}</span>`:''}${h1}</div>`:''}
  <div class="cab">${F.length?`<div class="cre">${cre(F[0])}</div>`:h1}<div class="sub">${o.n!==o.s?`<i>${X(o.s)}</i>`:''}${o.eu?`${o.n!==o.s?' · ':''}<b>${X(o.eu)}</b>`:''}</div><div class="fam">${X(T(o.g))}${o.f?` · ${X(T('familia'))} ${X(o.f)}`:''}</div>${o.w?`<div class="fuera">${X(T(o.es?'Vive en España. No está entre las fichas de Navarra':o.ue?'Vive en Europa':'De otras partes del mundo'))}</div>`:''}
   ${au.map((s,i)=>`<div class="au" data-a="${i}"><button class="play" aria-label="${X(T('Escuchar'))}">${I.play}</button><div class="on2">${onda((o.k||5)+i*31)}<div class="qn"><small>${X(T(!/^(Aves|Anfibios|Saltamontes)/.test(o.g)?'Así suena':s.t==='Canto'?'Su canto':s.t==='Reclamo'?'Su reclamo':'Así suena'))}</small>${enl(s.s,`${X(autor(s.a))} · ${X(s.l)}`)}</div></div></div>`).join('')}</div>
  <div class="cu">
   ${o.tp==='Setas'?`<div class="ojo">${X(T('Nunca comas una seta solo por esta ficha. Muchas comestibles tienen gemelas mortales: consulta a un experto o a una sociedad micológica.'))}</div>`:''}
   ${cajaBoe(o)}
   ${cajaTox(o)}
   ${cajaLey(o)}
   ${a&&!/^[GL]/.test(toxP(o))&&/t[oó]xic|venen/i.test((a.usos||'')+(a.descripcion||''))?`<div class="ojo">${X(T('Planta tóxica: no la comas ni la uses como remedio.'))}</div>`:''}
   ${medi(o)}
   ${mx?curva(o,mx):''}
   ${tot?`<div><h2>${X(T('Dónde se ve'))}</h2>${o.z.map(z=>{const p=Math.round(z[1]/tot*100);return `<div class="zo"><span>${X(z[0].split(' (')[0])}</span><i><i style="width:${Math.max(2,Math.round(z[1]/o.z[0][1]*100))}%"></i></i><b>${p||'<1'} %</b></div>`;}).join('')}</div>`:''}
   ${parecidos(o)}
   ${d===undefined?`<p>${X(T('Cargando la ficha…'))}</p>`:d===null?`<p>${X(T('No se ha podido cargar la ficha entera. Mira si tienes conexión y vuelve a abrirla.'))}</p>`:tx}
   ${(D.ra||[]).length?`<div class="bl"><h2>${X(T('Rasgos'))}</h2>${D.ra.map(([k,v])=>`<p style="margin-top:9px"><b>${X(T(k))}.</b> ${X(T(v))}</p>`).join('')}<p class="pie" style="margin-top:10px">${X(T('Datos orientativos de Wikidata: no sirven para identificar una seta.'))}</p></div>`:''}
   ${a?`<div><h2>${X(T('En Navarra'))}</h2><p>${X(a.descripcion)}</p><p style="margin-top:8px">${X(a.zona)}</p></div><div><h2>${X(T('Floración'))}</h2><p>${X(a.floracion)}</p></div><div><h2>${X(T('Usos y tradición'))}</h2><p>${X(a.usos)}</p></div>`:''}
   ${rev?`<div class="bl"><h2>${X(T('Revisado por BasatiNA'))}</h2>${Object.entries(rev.campos||{}).map(([k,t])=>`<p style="margin-top:9px"><b>${X(k)}.</b> ${X(t)}</p>`).join('')}${(rev.fuentes||[]).length?`<p class="pie" style="margin-top:10px">${X(T('Fuentes'))} ${fuN(rev.fuentes)}</p>`:''}</div>`:''}
   ${tm?`<div class="bl"><h2>${X(T('Temporada de recogida'))}</h2><p>${X(tm)}</p></div>`:''}
   ${o.w&&(o.iu==='EX'||o.iu==='EW')?`<div class="bl osc"><h2>${X(T(o.iu==='EX'?'Extinguida':'Extinguida en libertad'))}</h2><p>${X(T('Solo queda su recuerdo o ejemplares en cautividad.'))}</p></div>`:''}
   ${o.sens||IU[o.iu]?`<div class="bl osc"><h2>${X(T(IU[o.iu]||'Especie delicada'))}</h2><p>${X(T('No la molestes ni digas dónde está.'))}</p></div>`:''}
   ${au.length?`<div class="bl"><p>${X(T('No pongas estos sonidos en el monte para atraer animales: los asusta y les hace gastar fuerzas.'))}</p></div>`:''}
   ${pa.length?`<div><h2>${X(T(o.w?'Parientes':'Parientes en Navarra'))}</h2><div class="pa">${pa.map(x=>`<button data-k="${X(idv(x))}"><img ${FF.img(x.ph)} alt="" loading="lazy" referrerpolicy="no-referrer"><span>${X(x.n)}</span></button>`).join('')}</div></div>`:''}
   ${/^(Aves|Mamíferos|Reptiles|Anfibios)$/.test(o.g)&&!o.w?`<button class="heri">${X(T('¿Has encontrado uno herido?'))}</button>`:''}
   <button class="vi" aria-pressed="${v}">${X(T(v?'Visto, en Mi cuaderno':'¡Lo he visto!'))}</button>
   <div class="pie">${o.c?`${o.w?'':`${o.c.toLocaleString('es-ES')} ${X(T('observaciones en Navarra'))}`}${o.w?'':' · '}`:''}${fuN([o.k&&['GBIF: '+o.s,'https://www.gbif.org/species/'+o.k],D.u&&['Wikipedia: '+decodeURIComponent(D.u.split('/wiki/')[1]||o.s).replace(/_/g,' '),D.u]])}. ${X(T(o.w?'El autor y la licencia de cada foto y sonido salen en su sitio.':'El autor y la licencia de cada foto y sonido salen en su sitio. Los meses y las zonas dependen de cuánta gente sale a mirar.'))}</div>
  </div>`;
  au.forEach((s,i)=>{const b=f.querySelector(`.au[data-a="${i}"]`);enchufa(b.querySelector('.play'),b,s.u);});
  const ti=f.querySelector('.tira'),cu=f.querySelector('.cuenta');if(cu)ti.onscroll=()=>{const n=Math.round(ti.scrollLeft/ti.clientWidth);cu.textContent=(n+1)+' / '+F.length;f.querySelector('.cre').innerHTML=cre(F[n]);ti.parentNode.classList.toggle('otra',n>0);};
  f.querySelectorAll('.mas').forEach(b=>b.onclick=()=>{const s=b.previousElementSibling.querySelector('span'),ab=s.hidden;s.hidden=!ab;b.textContent=T(ab?'Leer menos':'Leer más');b.setAttribute('aria-expanded',ab);});
  f.querySelectorAll('.cmp button').forEach(b=>b.onclick=()=>{const x=L.find(y=>idv(y)===b.dataset.q);if(x)ficha(x);});
  f.querySelectorAll('.pa button').forEach(b=>b.onclick=()=>{const x=pa.find(y=>idv(y)===b.dataset.k);if(x)ficha(x);});
  const he=f.querySelector('.heri');if(he)he.onclick=()=>{calla();f.remove();document.documentElement.style.overflow='';ir('herido');};
  f.querySelector('.vi').onclick=e=>{const s=marcaV(o);e.target.textContent=T(s?'Visto, en Mi cuaderno':'¡Lo he visto!');e.target.setAttribute('aria-pressed',s);if(s&&navigator.vibrate)try{navigator.vibrate(30);}catch(x){}};}

/* ---------- enganche con lo de siempre ---------- */
root=document.createElement('div');root.id='ffRoot';root.className='noFB';sec.querySelector(':scope>.card').before(root);root.innerHTML=`<p class="ffVac">${X(T('Cargando fichas…'))}</p>`;sec.classList.add('ffOn');
const vR=window.biRender,vF=window.biFicha;
window.biRender=function(){if(PARA||S.v==='temporada'||S.v==='jardin')return PARA&&S.v!=='temporada'&&S.v!=='jardin'?undefined:vR.apply(this,arguments);
  try{if(BITP==='Arbustos'){S.v='lista';S.g='arb';BITP='';}
    if(BIQ){S.v='lista';S.g='';S.q=BIQ;}}catch(e){}
  pinta();};
window.biFicha=function(o){if(!o){try{vF(null);}catch(e){}return;}lista();const x=(o.k&&P[o.k])||o;try{BIQ='';}catch(e){}ficha(x);};
// apuntar o mirar algo de «Mi cuaderno» desde Identificar
window.bnVisto=(k,cambia)=>{const o={k};return cambia?marcaV(o):!!visto()[idv(o)];};
window.bnDetalle=s=>{const o=lista().find(x=>N(x.s)===N(s));return o?detalle(o).then(d=>[o,d||{}]):Promise.resolve(null);};   // foto y autor, para Plantas medicinales
window.bnFicha=s=>{const o=lista().find(x=>N(x.s)===N(s));if(o)ficha(o);return !!o;};
const _st=window.showTab;window.showTab=function(t){if(t==='biodiversidad')FF.mira();const f=$('ffFicha');if(f){calla();f.remove();document.documentElement.style.overflow='';}else calla();
  if(t==='biodiversidad'&&!(typeof BIQ!=='undefined'&&BIQ)&&S.v!=='portada'){Object.assign(S,{v:'portada',q:'',g:'',z:'',sub:'',ord:'vistas'});PARA=1;try{const b=document.querySelector('#biTp button.on');if(b&&/^(Flores|__temp)$/.test(b.dataset.v))tipo('');}finally{PARA=0;}}
  return _st.apply(this,arguments);};

/* ---------- idiomas ---------- */
try{const D={
"Especies invasoras":["Espezie inbaditzaileak","Invasive species","Espèces invasives"],
"Traídas de fuera, dañan lo de aquí":["Kanpotik ekarriak, hemengoari kalte egiten diote","Brought from outside, they harm local nature","Venues d’ailleurs, elles nuisent à la nature d’ici"],
"Especie invasora":["Espezie inbaditzailea","Invasive species","Espèce invasive"],
"Invasora":["Inbaditzailea","Invasive","Invasive"],
"En peligro":["Arriskuan","Endangered","En danger"],
"Vulnerable":["Kaltebera","Vulnerable","Vulnérable"],
"En peligro de extinción en España":["Espainian galtzeko arriskuan","In danger of extinction in Spain","En danger d’extinction en Espagne"],
"Vulnerable en España":["Kaltebera Espainian","Vulnerable in Spain","Vulnérable en Espagne"],
"Las del catálogo español de especies exóticas invasoras que se han visto en Navarra. No sueltes ninguna en el campo ni la lleves de un sitio a otro.":["Espezie exotiko inbaditzaileen Espainiako katalogokoak, Nafarroan ikusiak. Ez askatu bat ere landan, ez eraman leku batetik bestera.","Those in the Spanish catalogue of invasive alien species that have been seen in Navarre. Do not release any of them or move them from place to place.","Celles du catalogue espagnol des espèces exotiques envahissantes vues en Navarre. N’en relâche aucune et ne les déplace pas."],
"Está en el catálogo español de especies exóticas invasoras: vino de fuera y daña a la naturaleza de aquí. Está prohibido tenerla, llevarla de un sitio a otro, venderla o soltarla.":["Espezie exotiko inbaditzaileen Espainiako katalogoan dago: kanpotik etorri zen eta hemengo naturari kalte egiten dio. Debekatuta dago edukitzea, garraiatzea, saltzea edo askatzea.","It is in the Spanish catalogue of invasive alien species: it came from outside and harms local nature. Keeping, moving, selling or releasing it is banned.","Elle figure au catalogue espagnol des espèces exotiques envahissantes : venue d’ailleurs, elle nuit à la nature d’ici. Il est interdit de la détenir, transporter, vendre ou relâcher."],
"Si ves un nido, no te acerques ni lo toques.":["Habia bat ikusten baduzu, ez hurbildu eta ez ukitu.","If you see a nest, do not go near it or touch it.","Si tu vois un nid, ne t’approche pas et n’y touche pas."],
"En el pueblo o en la ciudad, avisa al ayuntamiento. En el campo, llama al 112 o al Guarderío de Medio Ambiente.":["Herrian edo hirian, abisatu udalari. Mendian, deitu 112ra edo Ingurumeneko Basozaingora.","In a town or city, tell the town council. In the countryside, call 112 or the environmental rangers.","Au village ou en ville, préviens la mairie. À la campagne, appelle le 112 ou les gardes de l’environnement."],
"Está en el Catálogo Español de Especies Amenazadas. No la molestes ni digas dónde está.":["Espezie Mehatxatuen Espainiako Katalogoan dago. Ez molestatu eta ez esan non dagoen.","It is in the Spanish Catalogue of Threatened Species. Do not disturb it or say where it is.","Elle figure au Catalogue espagnol des espèces menacées. Ne la dérange pas et ne dis pas où elle est."],
"Real Decreto 630/2013, BOE":["630/2013 Errege Dekretua, BOE","Royal Decree 630/2013, BOE","Décret royal 630/2013, BOE"],
"Real Decreto 139/2011, BOE":["139/2011 Errege Dekretua, BOE","Royal Decree 139/2011, BOE","Décret royal 139/2011, BOE"],
"¿Un animal herido?":["Animalia zauritua?","An injured animal?","Un animal blessé ?"],
"Qué hacer y a quién llamar.":["Zer egin eta nori deitu.","What to do and who to call.","Que faire et qui appeler."],
"¿Has encontrado uno herido?":["Zauritutako bat aurkitu duzu?","Have you found an injured one?","Tu en as trouvé un blessé ?"],
"Guarderío de Medio Ambiente":["Ingurumeneko Basozaingoa","Environmental rangers","Gardes de l’environnement"],
"Emergencias":["Larrialdiak","Emergencies","Urgences"],
"Está herido":["Zaurituta dago","It is injured","Il est blessé"],
"Llama y di dónde estás. Te pueden pedir la ubicación y una foto por WhatsApp.":["Deitu eta esan non zauden. Kokapena eta argazki bat eska diezazkizukete WhatsAppez.","Call and say where you are. They may ask for your location and a photo by WhatsApp.","Appelle et dis où tu es. On peut te demander la position et une photo par WhatsApp."],
"Tápalo con una toalla o una prenda: a oscuras se calma.":["Estali eskuoihal edo arropa batekin: ilunpetan lasaitzen da.","Cover it with a towel or a garment: darkness calms it.","Couvre-le d’une serviette ou d’un vêtement : l’obscurité le calme."],
"Si puedes hacerlo sin peligro, mételo en una caja de cartón con agujeros y déjalo en un sitio tranquilo.":["Arriskurik gabe egin badezakezu, sartu zuloak dituen kartoizko kutxa batean eta utzi leku lasai batean.","If you can do it safely, put it in a cardboard box with holes and leave it somewhere quiet.","Si tu peux le faire sans danger, mets-le dans un carton percé de trous, au calme."],
"Si es grande o se defiende, no intentes cogerlo.":["Handia bada edo bere burua defendatzen badu, ez saiatu hartzen.","If it is big or defends itself, do not try to pick it up.","S’il est gros ou se défend, n’essaie pas de le prendre."],
"Un pollo caído del nido":["Habiatik eroritako txita","A chick fallen from the nest","Un oisillon tombé du nid"],
"Si no está herido, déjalo en un árbol o en un sitio alto allí mismo. Sus padres lo siguen alimentando.":["Zaurituta ez badago, utzi zuhaitz batean edo leku altu batean, bertan. Gurasoek elikatzen jarraituko dute.","If it is not injured, leave it in a tree or a high spot right there. Its parents keep feeding it.","S’il n’est pas blessé, pose-le dans un arbre ou en hauteur, sur place. Ses parents continuent de le nourrir."],
"Si está herido o no puedes subirlo, llama.":["Zaurituta badago edo ezin baduzu igo, deitu.","If it is injured or you cannot lift it up, call.","S’il est blessé ou si tu ne peux pas le remonter, appelle."],
"Una cría de corzo sola":["Orkatz-kume bat bakarrik","A roe deer fawn on its own","Un faon de chevreuil seul"],
"No está abandonada: su madre la deja escondida y vuelve. No la toques y aléjate.":["Ez dago abandonatuta: amak ezkutatuta uzten du eta itzultzen da. Ez ukitu eta aldendu.","It is not abandoned: its mother leaves it hidden and comes back. Do not touch it and move away.","Il n’est pas abandonné : sa mère le laisse caché et revient. N’y touche pas et éloigne-toi."],
"Si alguien ya la ha tocado, llama al 112.":["Norbaitek ukitu badu, deitu 112ra.","If someone has already touched it, call 112.","Si quelqu’un l’a déjà touché, appelle le 112."],
"Ahora en Navarra":["Orain Nafarroan","Now in Navarre","En ce moment en Navarre"],
"Fáciles de ver en":["Ikusteko errazak:","Easy to see in","Faciles à voir en"],
"Cada día salen otras.":["Egunero aldatzen dira.","They change every day.","Elles changent chaque jour."],
'Busca: milano, haya, Fagus…':['Bilatu: mirua, pagoa, Fagus…','Search: kite, beech, Fagus…','Cherche : milan, hêtre, Fagus…'],'Aves':['Hegaztiak','Birds','Oiseaux'],'con su canto':['beren kantuarekin','with their song','avec leur chant'],'Mamíferos':['Ugaztunak','Mammals','Mammifères'],'Flores y plantas':['Loreak eta landareak','Flowers and plants','Fleurs et plantes'],'Árboles y arbustos':['Zuhaitzak eta zuhaixkak','Trees and shrubs','Arbres et arbustes'],'Setas':['Perretxikoak','Mushrooms','Champignons'],'Mariposas, insectos y arañas':['Tximeletak, intsektuak eta armiarmak','Butterflies, insects and spiders','Papillons, insectes et araignées'],'Reptiles y anfibios':['Narrastiak eta anfibioak','Reptiles and amphibians','Reptiles et amphibiens'],'Peces y cangrejos':['Arrainak eta karramarroak','Fish and crayfish','Poissons et écrevisses'],'Helechos y musgos':['Iratzeak eta goroldioak','Ferns and mosses','Fougères et mousses'],'Caracoles':['Barraskiloak','Snails','Escargots'],
'¿Quién canta?':['Nor ari da kantuan?','Who is singing?','Qui chante ?'],'Escucha un canto y acierta de qué pájaro es.':['Entzun kantua eta asmatu zein txorirena den.','Listen to a song and guess the bird.','Écoute un chant et devine l’oiseau.'],'Jugar':['Jokatu','Play','Jouer'],'Mi cuaderno':['Nire koadernoa','My notebook','Mon carnet'],'Marca lo que has visto y mira cuántas especies llevas.':['Markatu ikusi duzuna eta begiratu zenbat espezie dituzun.','Mark what you have seen and see how many species you have.','Marque ce que tu as vu et regarde combien d’espèces tu as.'],'Temporada':['Sasoia','Season','Saison'],'Qué setas y frutos se recogen cada mes.':['Zer perretxiko eta fruitu biltzen diren hilero.','Which mushrooms and fruits are picked each month.','Quels champignons et fruits se cueillent chaque mois.'],'Flores para tu jardín':['Zure lorategirako loreak','Flowers for your garden','Des fleurs pour ton jardin'],
'Qué es':['Zer da','What it is','Ce que c’est'],'Cómo es':['Nolakoa da','What it looks like','À quoi il ressemble'],'Dónde vive':['Non bizi da','Where it lives','Où il vit'],'Qué come':['Zer jaten du','What it eats','Ce qu’il mange'],'Cómo se reproduce':['Nola ugaltzen da','How it reproduces','Comment il se reproduit'],'Cómo se comporta':['Nola jokatzen du','How it behaves','Comment il se comporte'],'Usos y tradición':['Erabilerak eta tradizioa','Uses and tradition','Usages et tradition'],'Cómo está':['Nola dago','How it is doing','Son état'],'De dónde viene su nombre':['Nondik datorkio izena','Where its name comes from','D’où vient son nom'],
'Su canto':['Bere kantua','Its song','Son chant'],'Su reclamo':['Bere deia','Its call','Son cri'],'Así suena':['Horrela entzuten da','How it sounds','Son bruit'],'Cuándo se ve en Navarra':['Noiz ikusten da Nafarroan','When it is seen in Navarre','Quand on le voit en Navarre'],'Dónde se ve':['Non ikusten da','Where it is seen','Où on le voit'],'Parientes en Navarra':['Ahaideak Nafarroan','Relatives in Navarre','Cousins en Navarre'],'¡Lo he visto!':['Ikusi dut!','I have seen it!','Je l’ai vu !'],'Visto, en Mi cuaderno':['Ikusia, nire koadernoan','Seen, in my notebook','Vu, dans mon carnet'],'No la molestes ni digas dónde está.':['Ez molestatu eta ez esan non dagoen.','Do not disturb it or say where it is.','Ne la dérange pas et ne dis pas où elle est.'],
'Zona':['Eremua','Area','Zone'],'Orden':['Ordena','Order','Ordre'],'Toda Navarra':['Nafarroa osoa','All of Navarre','Toute la Navarre'],'Más vistas':['Ikusienak','Most seen','Les plus vues'],'De la A a la Z':['Atik Zra','A to Z','De A à Z'],'Se ven este mes':['Hil honetan ikusten dira','Seen this month','Vues ce mois-ci'],'Con canto':['Kantuarekin','With song','Avec chant'],'Navarra':['Nafarroa','Navarre','Navarre'],'España':['Espainia','Spain','Espagne'],'Mundo':['Mundua','World','Monde'],'Buscar en todo el mundo':['Bilatu mundu osoan','Search the whole world','Chercher dans le monde entier'],'De otras partes del mundo':['Munduko beste leku batzuetakoa','From other parts of the world','D’autres régions du monde'],'Europa':['Europa','Europe','Europe'],'Vive en Europa':['Europan bizi da','Lives in Europe','Vit en Europe'],'Tóxica':['Toxikoa','Toxic','Toxique'],'Tóxica en crudo':['Toxikoa gordinik','Toxic when raw','Toxique crue'],'Comestibilidad sin confirmar':['Jangarritasuna baieztatu gabe','Edibility not confirmed','Comestibilité non confirmée'],'Autorizada para la venta':['Saltzeko baimendua','Authorised for sale','Autorisée à la vente'],'Autorizada para la venta solo si es cultivada':['Landatua bada bakarrik saltzeko baimendua','Authorised for sale only if cultivated','Autorisée à la vente seulement si cultivée'],
'El BOE la tiene en su lista de setas venenosas o tóxicas: está prohibido venderla de ninguna forma.':['BOEk perretxiko pozoitsu edo toxikoen zerrendan du: debekatuta dago saltzea.','Spanish law lists it as poisonous or toxic: selling it in any form is banned.','La loi espagnole la classe comme vénéneuse ou toxique : sa vente est interdite sous toute forme.'],'El BOE mete a todo su género en la lista de setas venenosas o tóxicas: está prohibido venderlas de ninguna forma.':['BOEk genero osoa du perretxiko pozoitsu edo toxikoen zerrendan: debekatuta dago saltzea.','Spanish law lists its whole genus as poisonous or toxic: selling them in any form is banned.','La loi espagnole classe tout son genre comme vénéneux ou toxique : vente interdite sous toute forme.'],'Está reconocida como tóxica. No la comas nunca.':['Toxikotzat hartzen da. Ez jan inoiz.','It is known to be toxic. Never eat it.','Elle est reconnue toxique. Ne la mange jamais.'],
'El BOE no deja venderla fresca al público: solo en conserva, después de un tratamiento que le quita el peligro.':['BOEk ez du uzten freskoan jendeari saltzen: kontserban bakarrik, arriskua kentzen dion tratamenduaren ondoren.','Spanish law does not allow it to be sold fresh to the public: only preserved, after a treatment that removes the danger.','La loi espagnole interdit de la vendre fraîche au public : seulement en conserve, après un traitement qui supprime le danger.'],'El BOE permite venderla fresca si está bien identificada. Eso no quiere decir que sea seguro cogerla: el peligro está en confundirla con otra.':['BOEk freskoan saltzen uzten du, ongi identifikatuta badago. Horrek ez du esan nahi biltzea segurua denik: arriskua beste batekin nahastea da.','Spanish law allows it to be sold fresh if correctly identified. That does not make it safe to pick: the danger is mistaking it for another.','La loi espagnole autorise sa vente fraîche si elle est bien identifiée. Cela ne veut pas dire qu’on peut la cueillir sans risque : le danger est de la confondre.'],
'El BOE permite vender fresca la cultivada, no la del monte.':['BOEk landatua freskoan saltzen uzten du, ez mendikoa.','Spanish law allows the cultivated one to be sold fresh, not the wild one.','La loi espagnole autorise la vente fraîche de la cultivée, pas de la sauvage.'],'No está entre las setas que el BOE permite vender, y por eso la ley la considera sospechosa de ser tóxica. No la comas.':['Ez dago BOEk saltzen uzten dituen perretxikoen artean; horregatik, legeak toxikoa izan daitekeela uste du. Ez jan.','It is not among the mushrooms Spanish law allows to be sold, so the law treats it as suspected of being toxic. Do not eat it.','Elle ne fait pas partie des champignons autorisés à la vente en Espagne : la loi la considère donc comme suspecte. Ne la mange pas.'],'Otras fuentes avisan de que puede ser tóxica en algunos casos.':['Beste iturri batzuek ohartarazten dute batzuetan toxikoa izan daitekeela.','Other sources warn that it can be toxic in some cases.','D’autres sources avertissent qu’elle peut être toxique dans certains cas.'],
'Rasgos':['Ezaugarriak','Features','Traits'],'Datos orientativos de Wikidata: no sirven para identificar una seta.':['Wikidatako datu orientagarriak: ez dute balio perretxiko bat identifikatzeko.','Indicative data from Wikidata: not enough to identify a mushroom.','Données indicatives de Wikidata : insuffisantes pour identifier un champignon.'],'Guardar para el monte':['Gorde mendirako','Save for the hills','Garder pour la montagne'],'Guardando para el monte…':['Mendirako gordetzen…','Saving for the hills…','Enregistrement…'],'Guardado para el monte':['Mendirako gordeta','Saved for the hills','Gardé pour la montagne'],'Para ver estas fichas sin cobertura. Mejor con wifi.':['Fitxa hauek estaldurarik gabe ikusteko. Hobe wifiarekin.','To see these entries without signal. Best on wifi.','Pour voir ces fiches sans réseau. Mieux en wifi.'],'Fotos y textos':['Argazkiak eta testuak','Photos and texts','Photos et textes'],'También los cantos':['Kantuak ere bai','Songs too','Les chants aussi'],'Añadir los cantos':['Gehitu kantuak','Add the songs','Ajouter les chants'],'Seguir guardando':['Jarraitu gordetzen','Keep saving','Continuer'],'Poner al día':['Eguneratu','Update','Mettre à jour'],'con cantos':['kantuekin','with songs','avec chants'],'fichas':['fitxa','entries','fiches'],'de':['/','of','sur'],'Borrar':['Ezabatu','Delete','Supprimer'],'Guardado. Ya lo puedes ver sin cobertura.':['Gordeta. Estaldurarik gabe ikus dezakezu.','Saved. You can now see it without signal.','Enregistré. Visible sans réseau.'],'Parado. Lo guardado se queda.':['Geldituta. Gordetakoa hor geratzen da.','Stopped. What was saved stays.','Arrêté. Ce qui est enregistré reste.'],'No queda sitio en el móvil: se ha guardado lo que ha cabido.':['Ez dago lekurik mugikorrean: sartu dena gorde da.','The phone is full: what fitted has been saved.','Plus de place : ce qui tenait a été enregistré.'],'Se ha cortado la conexión. Vuelve a darle cuando tengas buena señal.':['Konexioa eten da. Saiatu berriro seinale ona duzunean.','The connection dropped. Try again with a good signal.','Connexion coupée. Réessaie avec un bon signal.'],
'Leer más':['Irakurri gehiago','Read more','Lire la suite'],'Leer menos':['Irakurri gutxiago','Read less','Réduire'],'Se ve todo el año':['Urte osoan ikusten da','Seen all year round','Visible toute l’année'],'Ahora se puede ver.':['Orain ikus daiteke.','You can see it now.','On peut le voir en ce moment.'],'Ahora es difícil de ver.':['Orain zaila da ikustea.','It is hard to see now.','Difficile à voir en ce moment.'],'Está todo el año. Se apunta más en':['Urte osoan dago. Gehien apuntatzen den hilabetea:','It is there all year. Most often recorded in','Présent toute l’année. Le plus noté en'],'El mejor mes es':['Hilabete onena:','The best month is','Le meilleur mois est'],'hoy':['gaur','today','aujourd’hui'],'o':['ala','or','ou'],'de largo':['luzera','long','de long'],'de ala a ala':['hegal batetik bestera','wingspan','d’envergure'],'de peso':['pisua','weight','de poids'],'Foto':['Argazkia','Photo','Photo'],
'especies':['espezie','species','espèces'],'Otro canto':['Beste kantu bat','Another song','Un autre chant'],'Ver su ficha':['Ikusi fitxa','See its page','Voir sa fiche']};
 ['eu','en','fr'].forEach((k,i)=>{const o=I18N[k]||(I18N[k]={});for(const t in D)if(!(t in o))o[t]=D[t][i];});}catch(e){}
})();
