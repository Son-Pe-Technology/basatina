/* =====================================================================
   ❄️ NIEVE, SEGUNDA PARTE (30 dic. 2026, repaso con Pedro): mapa, hasta dónde baja, esquí, ir en coche y con críos
   Los datos y el boletín de aludes siguen en temas.js (nvRender → window.nvDatos, y llama a nvPlus al terminar).
   - Mapa: nieve en el suelo y nevadas de 3 días en los puntos NV_P (Open-Meteo, un CÁLCULO).
   - Hasta dónde baja: la frase es la de AEMET (predicción de montaña, hoy y mañana). De ahí se saca la cota más baja para la lista de
     puertos y pueblos (PU, PB, con su altura). Los demás días, calculados: altura de los 0 °C menos 300 m en las horas con precipitación.
   - Esquí: sin copiar el parte del día (no es nuestro y cambia cada mañana): teléfono y enlace. Precios vistos el 30 dic. 2026.
   - Colores de Tráfico: campaña 2026-2027. Repasar cada otoño.
   ===================================================================== */
(()=>{'use strict';
const $=i=>document.getElementById(i),T=t=>typeof trT==='function'?trT(t):t,E=s=>String(s==null?'':s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
if(!$('nvMapaC')||!$('nvExtra')||!window.nvDatos)return;
const miles=n=>String(Math.round(n)).replace(/\B(?=(\d{3})+$)/g,'.'),sinP=n=>n.split(' (')[0];
/* puertos y altos por los que pasa una carretera (altura: OpenStreetMap) y pueblos (altura: Copernicus DEM) */
const PU=[['Piedra de San Martín',1765],['Larrau',1573],['Laza',1129],['Ibañeta',1057],['Lizarraga',1031],['Urbasa',927],['Mezkiritz',922],['Urkiaga',911],['Belate',847],['Erro',802],['Uitzi',802],['Lerga',764],['Loiti',726],['Usategieta',694],['El Perdón',681],['Izpegi',672],['Iso',670],['Lizarrusti',621],['Azpirotz',617],['Otxondo',602]];
const PB=[['Abaurrea Alta',1053],['Roncesvalles',974],['Lapoblación',963],['Jaurrieta',938],['Villanueva de Aezkoa',920],['Burguete',897],['Goñi',885],['Espinal',868],['Uztárroz',868],['Petilla de Aragón',859],['Aria',858],['Abaurrea Baja',854],['Garralda',849],['Lezaun',816],['Izalzu',808],['Isaba',806],['Ujué',805],['Bigüézal',799],['Garaioa',786],['Aranarache',780],['Orbaizeta',777],['Vidángoz',776],['Castillonuevo',776],['Orbara',772],['Larraona',771],['Ochagavía',765],['Garde',759],['Urzainqui',746],['Eulate',742],['Ezcároz',740],['Aguilar de Codés',731],['Oronz',718],['Esparza de Salazar',717]];
const FT=[['Tráfico: niveles de nieve 2026-2027 (Mis Faltas de Conducir)','https://misfaltasdeconducir.com/articulos/niveles-dgt-nieve'],['Tráfico: cadenas y multa (Motor16)','https://www.motor16.com/legislacion/vialidad-invernal-dgt-niveles-nieve']];
const NIV=[['Amarillo','#ffd83b','#1d1d1d','Empieza a nevar. Hasta 100 por hora en autovía y 80 en las demás.'],['Naranja','#f28c1e','#1d1d1d','La nieve tapa parte de la carretera. Hasta 60 por hora. Los camiones grandes no pasan.'],['Rojo','#c62828','#fff','Carretera cubierta. Solo turismos con cadenas o ruedas de invierno, y a 30 por hora.'],['Negro','#1d1d1d','#fff','Cortada. No pasa nadie, ni con cadenas ni con todoterreno.']];

const st=document.createElement('style');st.textContent=`
#nvMapa{width:100%;height:290px;border-radius:14px;display:block;margin-top:10px}
.nvQ{display:flex;gap:8px;margin-top:10px}.nvQ button{flex:1;min-height:46px;border:1.5px solid #1565c0;border-radius:12px;background:#fff;color:#0d47a1;font:inherit;font-weight:700;cursor:pointer}.nvQ button[aria-pressed="true"]{background:#1565c0;color:#fff}
.nvG{font-size:16px;line-height:1.5;margin-top:8px}.nvC{margin-top:12px;font-size:15.5px;line-height:1.5}.nvC b.k{display:block}
.nvS7{display:flex;flex-direction:column;margin-top:6px}.nvS7>span{display:flex;justify-content:space-between;gap:12px;padding:9px 0;border-top:1px solid var(--line);font-size:15px}.nvS7>span:first-child{border-top:0}
.nvE{border-top:1px solid var(--line);padding:14px 0 4px;font-size:15.5px;line-height:1.5}.nvE:first-of-type{border-top:0}.nvE b.t{font-size:17px;display:block}.nvE p{margin:4px 0}
.nvB{display:flex;flex-wrap:wrap;gap:8px;margin:8px 0}.nvB a,.nvB button{flex:1 1 140px;box-sizing:border-box;min-height:46px;display:flex;align-items:center;justify-content:center;text-align:center;padding:8px 10px;border-radius:12px;border:1.5px solid #1565c0;background:#fff;color:#0d47a1!important;font:inherit;font-size:15px;font-weight:700;text-decoration:none;cursor:pointer}
.nvN{display:flex;gap:12px;align-items:flex-start;padding:9px 0;border-top:1px solid var(--line);font-size:15px;line-height:1.45}.nvN>i{flex:none;width:84px;text-align:center;font-style:normal;font-weight:800;border-radius:8px;padding:4px 0;font-size:14px}`;document.head.appendChild(st);

$('nvMapaC').innerHTML=`<div class="card"><b>${E(T('¿Dónde hay nieve?'))}</b><div id="nvAqui"></div>
 <div class="nvQ"><button type="button" data-q="0" aria-pressed="true">${E(T('Ahora en el suelo'))}</button><button type="button" data-q="1" aria-pressed="false">${E(T('Va a caer en 3 días'))}</button></div>
 <canvas id="nvMapa" role="img" aria-label="${E(T('Mapa de Navarra con la nieve, en centímetros'))}"></canvas><div class="note" style="margin-top:6px">${E(T('Los números son centímetros, calculados. Entre un punto y otro puede haber más o menos.'))}</div></div>`;
$('nvAqui').appendChild($('nvAhora'));
$('nvExtra').innerHTML=`<div class="card"><b>${E(T('Esquí, raquetas y trineo'))}</b>
 <div class="nvE"><b class="t">Larra-Belagua</b><p>${E(T('Isaba, en la carretera a Francia. Esquí de fondo y dos rutas de raquetas señalizadas.'))}</p><p>${E(T('Entrada: 11 €. Menores de 13 años: 7 €. Con alquiler de esquís: 23 € y 19 €. Alquilar raquetas: 14 €. Alquilar un trineo: 10 €. Son las tarifas del invierno pasado, confírmalas.'))} ${fuN([['Larra-Belagua: tarifas','https://www.esquilarrabelagua.com/tarifas/']])}</p><p>${E(T('No salgas de lo señalizado: es terreno de simas. Los perros no pueden entrar en las pistas, salvo los guía.'))} ${fuN([['Guía Rutas: raquetas de nieve en Navarra','https://guiarutas.es/guias/raquetas-nieve-navarra/']])}</p>
  <div class="nvB"><a href="https://www.esquilarrabelagua.com/" target="_blank" rel="noopener">${E(T('Parte de hoy'))}</a><a href="tel:948394062">948 394 062</a></div></div>
 <div class="nvE"><b class="t">Irati-Abodi</b><p>${E(T('En Pikatua, subiendo de Ochagavía hacia Larrau. Esquí de fondo y paseos con raquetas. No publican el parte: llama antes de ir para saber si hay nieve y si está abierto.'))} ${fuN([['Centro de Montaña Irati-Abodi','https://iratibasoa.info/abodi.html']])}</p>
  <div class="nvB"><a href="https://iratibasoa.info/abodi.html" target="_blank" rel="noopener">${E(T('Su web'))}</a><a href="tel:621275807">621 275 807</a></div></div></div>
 <div class="card"><b>${E(T('Ir en coche con nieve'))}</b><div class="nvG" id="nvVia"></div><div class="nvB"><button type="button" data-ir="incid">${E(T('Ver las carreteras'))}</button><button type="button" data-ir="vias3">${E(T('Nieve y hielo en la ruta'))}</button><a href="tel:848423500">848 423 500</a></div>
  <div class="nvC"><b class="k">${E(T('Los colores de Tráfico este invierno'))}</b>${NIV.map(n=>`<div class="nvN"><i style="background:${n[1]};color:${n[2]}">${E(T(n[0]))}</i><span>${E(T(n[3]))}</span></div>`).join('')}</div>
  <div class="note" style="margin-top:6px">${E(T('Deja libre el carril de la izquierda para las quitanieves. Ir sin cadenas cuando son obligatorias: 200 € de multa.'))} ${fuN(FT)}</div></div>
 <div class="card"><b>${E(T('Con críos y trineo'))}</b><div class="nvC"><b class="k">${E(T('Lleva'))}</b>${E(T('Ropa y guantes de repuesto, gorro, gafas de sol, crema, algo caliente de beber y una manta en el coche. Sal con el depósito lleno y las cadenas a mano, y prueba a ponerlas antes en casa.'))}</div>
  <div class="nvC"><b class="k">${E(T('Dónde tirarse'))}</b>${E(T('En una ladera corta, sin árboles ni rocas y con llano al final. Nunca hacia una carretera, un río o las pistas de esquí.'))}</div>
  <div class="nvC"><b class="k">${E(T('Mejor otro día'))}</b>${E(T('Si hay aviso por nieve o viento, si la carretera está en rojo, o si el peligro de aludes es 3 o más. Si hay hielo en el coche y no lo ves claro, quédate abajo.'))}</div></div>`;
$('nvExtra').querySelectorAll('[data-ir]').forEach(b=>b.onclick=()=>showTab(b.dataset.ir));

/* ---- mapa ---- */
let M=null,Q=0;
const val=i=>{const d=(nvDatos().D||{d:[]}).d[i];if(!d)return null;if(!Q){const v=(d.current||{}).snow_depth;return v==null?null:v*100;}const s=((d.daily||{}).snowfall_sum||[]).slice(0,3);return s.length<3||s.some(v=>v==null)?null:s.reduce((a,b)=>a+b,0);};
function dibuja(x,P){const D=nvDatos();if(!D.D)return;D.P.forEach((p,i)=>{if(p[0]==='Belagua')return;/* pegado a Larra: solo en la lista */const v=val(i);if(v==null)return;const [a,b]=P(p[1],p[2]),n=v<.5?0:Math.round(v),r=n?16:10;x.beginPath();x.arc(a,b,r,0,7);x.fillStyle=n>=30?'#0d47a1':n>=10?'#1e6fc4':n?'#64a8e6':'#ffffff';x.fill();x.lineWidth=2;x.strokeStyle=n?'#fff':'#546e7a';x.stroke();
  x.textAlign='center';x.textBaseline='middle';x.font='800 13px system-ui,sans-serif';x.fillStyle=n>=10?'#fff':'#10202e';x.fillText(String(n),a,b+1);
  x.font='700 12px system-ui,sans-serif';const t={'Piedra de San Martín':'Larra','Ori / Orhi':'Orhi','Ochagavía / Otsagabia':'Ochagavía','Roncesvalles / Orreaga':'Roncesvalles','Puerto de Velate':'Belate'}[sinP(p[0])]||sinP(p[0]),ar={'Ori / Orhi':-1,'Piedra de San Martín':-1,'Roncesvalles / Orreaga':-1}[sinP(p[0])]||1;
  const y=ar<0?b-r-8:b+r+10;x.lineWidth=3.5;x.strokeStyle='rgba(255,255,255,.95)';x.strokeText(t,a,y);x.fillStyle='#10202e';x.fillText(t,a,y);x.textAlign='start';x.textBaseline='alphabetic';});}
$('nvMapaC').querySelectorAll('.nvQ button').forEach(b=>b.onclick=()=>{Q=+b.dataset.q;$('nvMapaC').querySelectorAll('.nvQ button').forEach(o=>o.setAttribute('aria-pressed',o===b));if(M)M.draw();});

/* ---- hasta dónde baja la nieve ---- */
const frase=t=>((String(t||'').match(/(?:^|\n)Precipitaciones\n([\s\S]*?)\n(?:Tormentas|Temperaturas|Viento)\n/)||[])[1]||'').replace(/\s+/g,' ').trim();
window.nvCotaMin=function(f){if(!/cota|nieve/i.test(f)||/sin precipitaciones|no se esperan precip/i.test(f))return null;const m=f.slice(f.search(/cota|nieve/i)).match(/\d\.\d{3}|\b\d{3,4}\b/g);if(!m)return null;const n=m.map(x=>+x.replace('.','')).filter(x=>x>=200&&x<=3500);return n.length?Math.min(...n):null;};
function cota(){const {A,D}=nvDatos(),L=(A&&A.montana)||[],hoy=new Date().toDateString(),el=$('nvCota');let h='',min=null;
  const edad=A&&A.t?(new Date(new Date().toDateString())-new Date(new Date(A.t).toDateString()))/864e5:9;   // el boletín de ayer: su «mañana» es hoy
  L.forEach(x=>{const k=x.dia+(-edad),f=frase(x.txt);if(!f||k<0||k>1)return;const c=nvCotaMin(f);if(c!=null&&(min==null||c<min))min=c;h+=`<div class="nvC"><b class="k">${E(T(k?'Mañana':'Hoy'))}</b>${E(f)}</div>`;});
  if(h)h=h.replace(/<\/div>$/,' '+fuN([['AEMET: predicción de montaña, Pirineo navarro','https://www.aemet.es/es/eltiempo/prediccion/montana']])+'</div>');
  if(min!=null){const a=PU.filter(p=>p[1]>=min).map(p=>p[0]),b=PB.filter(p=>p[1]>=min).map(p=>p[0]);
    h+=`<div class="nvC" style="padding:12px;border-radius:12px;background:#e8f2fc;color:#10202e"><b class="k">${E(T('A partir de'))} ${miles(min)} ${E(T('metros'))}</b>${a.length?`${E(T('Puertos'))}: ${E(a.join(', '))}.<br>`:''}${b.length?`${E(T('Pueblos'))}: ${E(b.slice(0,14).join(', '))}${b.length>14?' '+E(T('y más')):''}.`:a.length?'':E(T('Solo en las cumbres más altas.'))}<div style="font-size:13.5px;margin-top:4px">${E(T('Que estén por encima no quiere decir que vaya a nevar en todos.'))}</div></div>`;}
  if(D&&D.d&&D.d[0]&&D.d[0].hourly&&D.d[0].hourly.precipitation){const dias=(D.d[0].daily||{}).time||[],R=dias.slice(0,7).map((f,k)=>{let m=null,hay=0;[2,5,8].forEach(i=>{const H=(D.d[i]||{}).hourly;if(!H||!H.precipitation)return;for(let q=k*24;q<k*24+24;q++){if(H.precipitation[q]!=null)hay++;if(H.precipitation[q]>=.2&&H.freezing_level_height[q]!=null){const v=H.freezing_level_height[q]-300;if(m==null||v<m)m=v;}}});
      return `<span><span>${E(k===0?T('Hoy'):k===1?T('Mañana'):new Date(f+'T12:00').toLocaleDateString('es-ES',{weekday:'long',day:'numeric'}))}</span><b>${m==null?(hay<72?'—':E(T('Sin lluvia ni nieve'))):m>2400?E(T('Lluvia, casi sin nieve')):m<=300?E(T('Hasta el fondo de los valles')):E(T('Hasta unos'))+' '+miles(Math.round(m/100)*100)+' m'}</b></span>`;});
    h+=`<details class="nvC"><summary style="cursor:pointer;font-weight:700;min-height:44px;display:flex;align-items:center">${E(T('Los próximos 7 días, calculado'))} ▾</summary><div class="nvS7">${R.join('')}</div></details>`;}
  el.innerHTML=h?`<div class="card"><b>${E(T('¿Hasta dónde baja la nieve?'))}</b>${h}</div>`:'';}
async function via(){let L=null;try{if(window.vialCarga){const v=await vialCarga();if(v&&v.t&&!v.fallo)L=v.L||[];}}catch(e){}
  if(!L){$('nvVia').innerHTML=E(T('No hemos podido mirar los avisos de Tráfico. Pregunta en el 011 o en el 848 423 500.'));return;}
  const n=(L||[]).filter(r=>/snow|ice|Chains|Tyres|Icy|frost/i.test((r.que||[]).join()));
  $('nvVia').innerHTML=n.length?`<b>❄️ ${E(T('Ahora hay carreteras con nieve o hielo'))}:</b> ${E(n.slice(0,6).map(r=>(r.car||'')+(r.mun&&r.mun[0]?' ('+r.mun[0]+')':'')).join(', '))}${n.length>6?'…':''}`:E(T('Ahora Tráfico no avisa de nieve en ninguna carretera de Navarra. Puede haberla y no salir aquí: si vas a un puerto, llama antes.'));}
let visto=false;
window.nvPlus=function(){if(!M){M=NavMap('nvMapa',dibuja,()=>{});M.la=42.93;M.lo=-1.46;M.z=(NB.e-NB.w)/1.75;}M.draw();try{cota();}catch(e){console.warn('nieve',e);}if(!visto){visto=true;setTimeout(()=>{visto=false;},6e4);via();setTimeout(()=>{M.base();M.draw();},60);}};
try{Object.assign(I18N.eu,{'¿Dónde hay nieve?':'Non dago elurra?','Ahora en el suelo':'Orain lurrean','Va a caer en 3 días':'3 egunetan eroriko dena','¿Hasta dónde baja la nieve?':'Noraino jaisten da elurra?','Esquí, raquetas y trineo':'Eskia, erraketak eta lera','Ir en coche con nieve':'Autoz elurrarekin','Con críos y trineo':'Haurrekin eta lerarekin'});
Object.assign(I18N.en,{'¿Dónde hay nieve?':'Where is there snow?','Ahora en el suelo':'On the ground now','Va a caer en 3 días':'Expected in 3 days','¿Hasta dónde baja la nieve?':'How low will it snow?','Esquí, raquetas y trineo':'Skiing, snowshoes and sledges','Ir en coche con nieve':'Driving in snow','Con críos y trineo':'With kids and a sledge'});
Object.assign(I18N.fr,{'¿Dónde hay nieve?':'Où y a-t-il de la neige ?','Ahora en el suelo':'Au sol maintenant','Va a caer en 3 días':'Attendue en 3 jours',"¿Hasta dónde baja la nieve?":"Jusqu'où descend la neige ?",'Esquí, raquetas y trineo':'Ski, raquettes et luge','Ir en coche con nieve':'En voiture par temps de neige','Con críos y trineo':'Avec les enfants et la luge'});}catch(e){}
})();
