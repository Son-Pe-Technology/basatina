/* =====================================================================
   🔢 FUENTES CON NÚMERO (30 dic. 2026, idea de Pedro)
   En los textos solo va un número pequeño. Al tocarlo sale quién es la fuente, su licencia y su enlace, sin salir de donde estás.
   La lista entera, con los mismos números, está en Menú → «Fuentes y créditos».
   - Los números son FIJOS: no reordenar ni borrar. Una fuente nueva va al final de FU, con el número siguiente.
   - fuTxt('Fuente: …')  busca en ese texto las fuentes conocidas y devuelve sus números; el texto sale entero al tocar.
   - fuN([[nombre,url],…], nota)  para webs concretas (un artículo, un decreto…): usa el número de su fuente, o el 1 si no está en la lista.
   Siguen a la vista, a propósito: la línea «Fuente oficial» de cada pantalla (Google Play), el © de los mapas, el autor de cada foto o
   sonido, Pl@ntNet y los medios de las noticias.
   ===================================================================== */
(()=>{'use strict';
const E=s=>String(s==null?'':s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c])),T=t=>typeof trT==='function'?trT(t):t;
const BY='CC BY 4.0',SA='CC BY-SA 4.0',OD='ODbL';
// [nombre, web, para qué, licencia, cómo se reconoce en un texto]
const FU=[null,
 ['Webs consultadas para un texto','','Ayuntamientos, museos, libros, decretos y otras webs que hemos mirado para escribir una ficha. Al tocar el número en la ficha sale cuáles.','',/$^/],
 ['Wikipedia','https://es.wikipedia.org','Textos de animales, plantas, historia y lugares. Están resumidos o cambiados por nosotros.',SA,/wikipedia/i],
 ['Wikimedia Commons','https://commons.wikimedia.org','Fotos y sonidos. El autor y la licencia salen junto a cada uno.','La de cada autor',/wikimedia commons/i],
 ['Wikidata','https://www.wikidata.org','Datos de pueblos y monumentos.','CC0 (dominio público)',/wikidata/i],
 ['Gobierno de Navarra · Datos abiertos','https://datosabiertos.navarra.es','Farmacias, carreteras, turismo, cámaras, ríos y otros datos públicos.',BY,/gobierno de navarra|farmacias de navarra|meteo navarra|turismo de navarra/i],
 ['IDENA · Gobierno de Navarra','https://geoportal.navarra.es/es/idena','Mapas, municipios, espacios naturales, caza, pesca, rutas y fotos aéreas.',BY,/idena/i],
 ['LexNavarra','https://www.lexnavarra.navarra.es','Decretos y leyes de Navarra, para las normas de caza, pesca y espacios naturales.','Textos legales',/lexnavarra|orden foral|ordenación cinegética/i],
 ['AEMET','https://www.aemet.es','Avisos, récords, nieve y predicción de montaña.','© AEMET, citando la fuente',/aemet/i],
 ['Open-Meteo','https://open-meteo.com','El tiempo de ahora y de los próximos días, y el histórico.',BY,/open.meteo/i],
 ['Copernicus (Unión Europea)','https://www.copernicus.eu','Clima pasado (ERA5), aire y polen (CAMS), previsión de ríos (GloFAS), relieve y Sentinel-2.','Libre, citando la fuente',/copernicus|era5|glofas|\bcams\b|sentinel/i],
 ['Meteoalarm · EUMETNET','https://www.meteoalarm.org','Avisos del tiempo en Europa.','',/meteoalarm/i],
 ['RainViewer','https://www.rainviewer.com','Radar de lluvia de las últimas dos horas.','',/rainviewer/i],
 ['Rainbow.ai','https://www.rainbow.ai','Previsión de lluvia para las próximas horas.','',/rainbow/i],
 ['EUMETSAT','https://www.eumetsat.int','Satélite Meteosat y rayos.','© EUMETSAT',/eumetsat/i],
 ['Euskalmet · Gobierno Vasco','https://www.euskalmet.euskadi.eus','Radar de Kapildui.',BY,/euskalmet/i],
 ['NASA','https://worldview.earthdata.nasa.gov','Fotos de satélite del día y de la Tierra entera.','Dominio público',/nasa/i],
 ['NOAA · aviationweather.gov','https://aviationweather.gov','El cielo observado en los aeropuertos.','Dominio público',/metar|aviationweather/i],
 ['SAIH Ebro · Confederación Hidrográfica del Ebro','https://www.chebro.es','Caudal y nivel de ríos y embalses, y notas de prensa.','Citando la fuente',/saih|\bche\b|hidrográfica del ebro/i],
 ['Ministerio para la Transición Ecológica','https://www.miteco.gob.es','Embalses, precio de los carburantes, aire medido en las estaciones y medio ambiente.','Citando la fuente',/miteco|transición ecológica|geoportal de gasolineras/i],
 ['Instituto Geográfico Nacional · CNIG','https://www.ign.es','Mapas, relieve, foto aérea (PNOA) y terremotos.',BY,/\bign\b|geográfico nacional|pnoa|cnig/i],
 ['OpenStreetMap','https://www.openstreetmap.org/copyright','Calles, caminos, tiendas, parques infantiles, puertos y puntos de recarga. © colaboradores de OpenStreetMap.',OD,/openstreetmap/i],
 ['EMSC · Centro Sismológico Euromediterráneo','https://www.emsc-csem.org','Terremotos.','',/emsc/i],
 ['IGME-CSIC · base QAFI','https://www.igme.es','Fallas activas.','',/qafi|igme/i],
 ['Red Eléctrica','https://www.ree.es','Producción de electricidad y precio de la luz.','Citando la fuente',/red eléctrica|esios|redata/i],
 ['DGT','https://www.dgt.es','Radares e incidencias de tráfico.','Datos abiertos',/\bdgt\b/i],
 ['Ayuntamiento de Pamplona','https://www.pamplona.es','Agenda, historia de las riadas y servicios de la ciudad.','Citando la fuente',/ayuntamiento de pamplona/i],
 ['GBIF','https://www.gbif.org','Dónde y cuándo se ha visto cada especie.','CC0 y CC BY 4.0',/gbif/i],
 ['iNaturalist','https://www.inaturalist.org','Fotos y sonidos de naturaleza. El autor sale junto a cada uno.','La de cada autor',/inaturalist/i],
 ['xeno-canto','https://xeno-canto.org','Cantos de aves. El autor sale junto a cada uno.','La de cada autor',/xeno-canto/i],
 ['Lista Roja de la UICN','https://www.iucnredlist.org','Qué especies están en peligro.','',/uicn/i],
 ['EIDOS · Ministerio para la Transición Ecológica','https://www.miteco.gob.es/es/biodiversidad/temas/inventarios-nacionales/inventario-especies-terrestres.html','Especies protegidas e invasoras.','Citando la fuente',/eidos|catálogo español/i],
 ['Ministerio de Sanidad · Guía «Plantas Tóxicas» (2022)','https://www.sanidad.gob.es/ciudadanos/saludAmbLaboral/agenBiologicos/pdfs/1_PlantasToxicas_libro.pdf','Avisos de planta tóxica.','Citando la fuente',/plantas tóxicas/i],
 ['BOE','https://www.boe.es','Leyes y órdenes del Estado.','Textos legales',/\bboe\b|sco\/190/i],
 ['Agencia Europea de Medicamentos','https://www.ema.europa.eu/en/human-regulatory-overview/herbal-medicinal-products','Quién no debe tomar cada planta medicinal. Resumido y traducido por nosotros.','Citando la fuente',/agencia europea de medicamentos/i],
 ['Prensa y otras webs de las riadas','','Noticias de Navarra, Onda Vasca, Plan de inundaciones de Huarte, Consorcio de Compensación de Seguros y Universidad de Zaragoza.','',/onda vasca|prensa de esos días|consorcio de compensación/i],
 ['Cultura Navarra','https://www.culturanavarra.es/es/agenda','Agenda cultural.','Citando la fuente',/cultura navarra/i],
 ['Vías Verdes y EuroVelo','https://viasverdes.com','Rutas en bici.','',/vías verdes|eurovelo/i],
 ['OSRM','https://project-osrm.org','Cálculo de recorridos por carretera.','Con datos de OpenStreetMap',/osrm/i],
 ['Centro Nacional de Desaparecidos','https://cndes-web.ses.mir.es','Alertas oficiales de personas desaparecidas.','Citando la fuente',/desaparecidos/i],
 ['Mancomunidad de la Comarca de Pamplona','https://www.mcp.es','Autobuses de la comarca.',BY,/mancomunidad de la comarca/i],
 ['CARTO','https://carto.com/attributions','Fondo de algunos mapas.','© CARTO',/carto\b/i],
 ['Gran Enciclopedia de Navarra','http://www.enciclopedianavarra.com','Historia de algunos pueblos.','Con derechos de autor: solo se cita',/enciclopedia de navarra/i],
 ['Instituto Meteorológico de Noruega · MET Norway','https://www.met.no/en','El tiempo de reserva, si Open-Meteo no contesta. Adaptado por nosotros.',BY,/noruega|met norway/i]];
const busca=t=>FU.map((f,i)=>f&&f[4].test(t)?i:0).filter(Boolean);
const G=[];                                     // lo que se enseña al tocar cada número: {n:[números], t:texto, l:[[nombre,url]]}
const pon=(N,t,l)=>{const s=JSON.stringify([N,t,l]);let i=G.findIndex(x=>x.s===s);if(i<0)i=G.push({n:N,t,l,s})-1;return N.map(n=>`<button type="button" class="fuN" style="color:#1f5a29!important;background:#e3efe4!important" data-fu="${n}" data-g="${i}" aria-label="${E(T('Fuente'))} ${n}">${n}</button>`).join('');};
window.fuTxt=function(t){const p=String(t).replace(/<[^>]+>/g,''),N=busca(p);return `<span class="fuS" data-no-tr>${N.length?pon(N,p,null):pon([1],p,null)}</span>`;};
// historia de un pueblo: el apartado «FUENTES» del final (separado por «;») se cambia por sus números. fte = [[nombre,url]] del propio pueblo
window.fuPie=function(t,fte){const p=String(t||'').split(/\n\s*FUENTES\s*\n/),L=[];
  if(p[1])p[1].trim().replace(/\.$/,'').split(';').map(x=>x.trim()).filter(Boolean).forEach(x=>L.push([x,/^[a-z0-9.-]+\.[a-z]{2,}$/.test(x)?'https://'+x:'']));
  return E(p[0].trim())+(L.length||(fte||[]).length?' '+fuN([...L,...(fte||[])]):'');};
window.fuN=function(L,nota){L=(L||[]).filter(x=>x&&x[0]);const M=new Map();L.forEach(x=>{const n=busca(x[0]+' '+String(x[1]||'').replace(/[/.-]/g,' '))[0]||1;M.set(n,[...(M.get(n)||[]),[x[0],x[1]||'']]);});
  return `<span class="fuS">${[...M].sort((a,b)=>a[0]-b[0]).map(([n,l])=>pon([n],nota||'',l)).join('')}</span>`;};
const abre=u=>{const A=window.AndroidNet;if(A&&A.openUrl)A.openUrl(u);else window.open(u,'_blank','noopener');};
const enl=(u,t)=>/^https?:\/\//i.test(u||'')?`<a href="${E(u)}" data-fuu="${E(u)}">${E(t)} ↗</a>`:E(t);
let caja=null,vuelve=null;
function cierra(){if(caja){caja.remove();caja=null;}if(vuelve&&vuelve.isConnected)vuelve.focus({preventScroll:true});vuelve=null;}
function muestra(n,g,b){cierra();const f=FU[n];if(!f)return;vuelve=b;const x=G[g]||{};
  caja=document.createElement('div');caja.id='fuCaja';caja.innerHTML=`<div role="dialog" aria-modal="true" aria-label="${E(T('Fuente'))} ${n}"><p class="fuCn">${E(T('Fuente'))} ${n}</p><h3>${E(T(f[0]))}</h3><p>${E(T(f[2]))}</p>
   ${x.l&&x.l.length?`<ul>${x.l.map(([a,u])=>`<li>${enl(u,a)}</li>`).join('')}</ul>`:''}${x.t?`<p class="fuCt">${E(x.t)}</p>`:''}${f[3]?`<p>${E(T('Licencia'))}: ${lic(f[3])}</p>`:''}${f[1]?`<p>${enl(f[1],f[1].replace(/^https?:\/\/(www\.)?/,'').split('/')[0])}</p>`:''}
   <div class="fuCb"><button type="button" data-c>${E(T('Cerrar'))}</button><button type="button" data-t>${E(T('Ver todas las fuentes'))}</button></div></div>`;
  document.body.appendChild(caja);caja.querySelector('[data-c]').focus();caja.querySelector('[data-t]').onclick=()=>{vuelve=null;cierra();document.querySelectorAll('#ffFicha').forEach(x=>x.remove());showTab('creditos');setTimeout(()=>{const e=document.getElementById('fuL'+n);if(e){e.scrollIntoView({block:'center'});e.classList.add('fuAq');}},250);};}
const LI={'CC BY 4.0':'https://creativecommons.org/licenses/by/4.0/deed.es','CC BY-SA 4.0':'https://creativecommons.org/licenses/by-sa/4.0/deed.es','ODbL':'https://opendatacommons.org/licenses/odbl/'};
const lic=l=>LI[l]?enl(LI[l],l):E(T(l));
document.addEventListener('click',e=>{const t=e.target.closest?e.target:null;if(!t)return;const u=t.closest('[data-fuu]');if(u){e.preventDefault();e.stopPropagation();return abre(u.dataset.fuu);}
  const b=t.closest('.fuN');if(b){e.preventDefault();e.stopPropagation();return muestra(+b.dataset.fu,+b.dataset.g,b);}
  if(caja&&(t===caja||t.closest('#fuCaja [data-c]'))){e.stopPropagation();cierra();}},true);
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&caja){e.stopPropagation();cierra();}},true);
/* ---- la lista entera, en «Fuentes y créditos» ---- */
window.fuLista=()=>`<div class="card" id="fuTodas"><b>📚 ${E(T('Fuentes, con su número'))}</b><div class="note">${E(T('En la app verás números pequeños al final de algunos textos. Aquí está a quién corresponde cada uno.'))}</div><ol>${FU.map((f,i)=>f?`<li id="fuL${i}" value="${i}"><b>${E(T(f[0]))}</b><br>${E(T(f[2]))}${f[3]?`<br>${E(T('Licencia'))}: ${lic(f[3])}`:''}${f[1]?`<br>${enl(f[1],f[1].replace(/^https?:\/\/(www\.)?/,'').split('/')[0])}`:''}</li>`:'').join('')}</ol></div>`;
const st=document.createElement('style');st.textContent=`
.fuS{white-space:nowrap}.fuN{font:700 12px/1 system-ui,sans-serif;min-width:24px;height:24px;padding:0 5px;margin:0 1px 0 3px;vertical-align:super;border:0;border-radius:12px;background:#e3efe4!important;color:#1f5a29!important;text-shadow:none!important;cursor:pointer;position:relative}.fuN::after{content:"";position:absolute;inset:-9px -2px}.fuN:focus-visible{outline:2px solid #2f7a3a;outline-offset:2px}
#fuCaja{position:fixed;inset:0;z-index:100000;background:rgba(0,0,0,.5);display:flex;align-items:flex-end;justify-content:center}#fuCaja>div{width:100%;max-width:560px;max-height:80vh;overflow:auto;background:#fff;color:#1b2a1e;border-radius:20px 20px 0 0;padding:18px 18px calc(18px + env(safe-area-inset-bottom));font-size:16px;line-height:1.5}
#fuCaja h3{margin:2px 0 6px;font-size:20px;line-height:1.25}#fuCaja p{margin:8px 0 0}#fuCaja .fuCn{margin:0;font-weight:700;color:#2f7a3a}#fuCaja .fuCt{padding:10px 12px;border-radius:12px;background:#f1f6f1;font-size:15px}#fuCaja ul{margin:8px 0 0;padding-left:20px}#fuCaja a,#fuTodas a{color:#1f5a29;text-decoration:underline;overflow-wrap:anywhere}
#fuCaja .fuCb{display:flex;flex-wrap:wrap;gap:8px;margin-top:16px}#fuCaja .fuCb button{flex:1 1 auto;min-height:46px;border-radius:12px;border:1.5px solid #2f7a3a;background:#fff;color:#1f5a29;font:inherit;font-weight:700;padding:8px 14px;cursor:pointer}#fuCaja .fuCb [data-c]{background:#2f7a3a;color:#fff}
#fuTodas ol{margin:8px 0 0;padding-left:34px}#fuTodas li{padding:9px 6px;border-bottom:1px solid var(--line);font-size:15px;line-height:1.45;scroll-margin-top:110px}#fuTodas li.fuAq{background:#fff3cf;border-radius:10px}`;document.head.appendChild(st);
function monta(){const s=document.getElementById('t-creditos');if(!s||document.getElementById('fuTodas'))return;const c=s.querySelector('.card');if(c)c.insertAdjacentHTML('afterend',window.fuLista());}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',monta);else monta();setTimeout(monta,1500);
try{Object.assign(I18N.eu,{'Fuente':'Iturria','Licencia':'Lizentzia','Ver todas las fuentes':'Iturri guztiak ikusi'});Object.assign(I18N.en,{'Fuente':'Source','Licencia':'Licence','Ver todas las fuentes':'See all sources'});Object.assign(I18N.fr,{'Fuente':'Source','Licencia':'Licence','Ver todas las fuentes':'Voir toutes les sources'});}catch(e){}
})();
