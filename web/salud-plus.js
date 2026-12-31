/* =====================================================================
   🏥 SALUD, SEGUNDA PARTE (31 dic. 2026, repaso con Pedro) · se carga después de ampliacion.js, servicios-ui.js y novedades.js
   - «¿Dónde voy ahora?»: a qué urgencias ir según la hora, la edad y la zona.
   - Los puntos de urgencias de toda Navarra (antes solo salían los hospitales): 5 centros de urgencias y 45 puntos de atención continuada.
     Horarios: Portal de Salud del Gobierno de Navarra. Lista de puntos: catálogo del Ministerio de Sanidad (octubre de 2026).
     Si Salud cambia algún punto (hablaban de un reajuste a finales de 2025), se corrige aquí, en PAC.
   - Limpieza de la lista: repetidos de OpenStreetMap, clínicas dentales y similares, direcciones en mayúsculas.
   - Domicilio: en toda Navarra se pide llamando al 112 (Gobierno de Navarra, 28 nov. 2025).
   ===================================================================== */
(()=>{'use strict';
const $=i=>document.getElementById(i),E=s=>String(s==null?'':s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const N=s=>String(s||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase();
const D=(a,b)=>111.2*Math.hypot(a[0]-b[0],(a[1]-b[1])*.735);
/* festivos de Navarra (BOE, 13 oct. 2026); las fiestas de cada pueblo no están */
const FEST=['2026-12-08','2026-12-25','2027-01-01','2027-01-06','2027-03-19','2027-03-25','2027-03-26','2027-03-29','2027-05-01','2027-10-12','2027-11-01','2027-12-03','2027-12-06','2027-12-08','2027-12-25'];
window.FEST_NA=FEST;
const PAC=['Abárzuza','Allo','Altsasu/Alsasua','Zudaire','Ancín','Andosilla','Aoiz','Arribe','Auritz/burguete','Elizondo','Oronoz-Mugairi','Buñuel','Caparroso','Carcastillo','Cascante','Cintruénigo','Corella','Doneztebe/Santesteban','Etxarri-Aranatz','Ezcároz','Fustiñana','Goizueta','Huarte','Irurtzun','Isaba','Larraga','Leitza','Lesaka','Lodosa','Los Arcos','Luzaide/Valcarlos','Mendavia','Milagro','Noáin','Olite','Orkoien','Peralta','Puente la Reina','San Adrián','Sangüesa','Larraintzar','Urdazubi/Urdax','Valtierra','Viana','Villatuerta'];
const LAB='De lunes a viernes, de 15:00 a 8:00. Sábados, domingos y festivos, todo el día.';
const SNU=[
 {n:'Urgencias Doctor San Martín',p:'Pamplona',d:'Calle San Fermín, 29',pt:[42.81314,-1.63718],h:'De 15 años en adelante: de lunes a viernes, de 15:00 a 8:00; sábados, domingos y festivos, todo el día. Menores de 15: hasta las 20:00.'},
 {n:'Urgencias Buztintxuri',p:'Pamplona',d:'Avenida de Guipúzcoa, 39',pt:[42.82945,-1.66448],h:'Para personas de 15 años o más. De lunes a viernes, de 15:00 a 22:00. Sábados, domingos y festivos, de 8:00 a 22:00.'},
 {n:'Urgencias de Tafalla',p:'Tafalla',d:'Calle San Martín de Unx, 11',pt:[42.53345,-1.67422],h:LAB},
 {n:'Urgencias de Estella-Lizarra',p:'Estella-Lizarra',d:'Paseo de la Inmaculada, 39',pt:[42.6718,-2.03442],h:LAB},
 {n:'Urgencias de Tudela',p:'Tudela',d:'Calle Manresa, detrás del centro de salud Santa Ana',pt:[42.05893,-1.60207],h:LAB}];
const FUERA=/vacunaci[oó]n covid|artelogopedia|odontol|baviera|nutritoiz|quir[oó]n prevenci[oó]n|solera la vaguada|infanta elena/i;
const DOBLE=/osasun|osasaun|salud|sanitari|atenci[oó]n primaria|m[eé]dic|mediku|hospital|ospital|ambulatori|klinika|constantino|josefina/i;
const bonita=s=>{s=String(s||'').trim();if(!s||/^-+$/.test(s))return '';if(s!==s.toUpperCase())return s;
  return s.toLowerCase().replace(/(^|[\s.,/(-])([a-záéíóúñü])/g,(m,a,b)=>a+b.toUpperCase()).replace(/\b(De|Del|La|Las|Los|El|Y|A)\b/g,m=>m.toLowerCase()).replace(/\bs\/n\b/i,'sin número').replace(/^./,c=>c.toUpperCase());};
function limpia(){const T=window.TERRI;if(!T||!T.salud||T.salud._ok)return;const of=T.salud.filter(s=>s.src!=='osm');
  let L=T.salud.filter(s=>!FUERA.test(s.n)&&!(s.src==='osm'&&DOBLE.test(s.n)&&of.some(o=>D(o.pt,s.pt)<.25)));
  L.forEach(s=>{s.d=bonita(s.d);s.p=String(s.p||'').replace(/^(.*) \((Los|Las|El|La)\)$/,'$2 $1');if(s.n==='Centro médico'&&s.k==='hosp')s.k='cs';
    s.tel=String(s.tel||'').replace(/^\+34\s*/,'').replace(/\s/g,'').replace(/^(\d{3})(\d{3})(\d{3})$/,'$1 $2 $3');});
  L.filter(s=>s.k==='hosp'&&s.urg).forEach(s=>s.uh='Todo el día, todos los días.');
  L.forEach(s=>{if(s.n==='Urgencias Generales'){s.n='Urgencias del Hospital Universitario de Navarra';s.uh='Todo el día, todos los días.';}else if(/^Urgencias Materno/.test(s.n)){s.n='Urgencias infantiles y de maternidad del Hospital Universitario';s.uh='Menores de 15 años: de 20:00 a 8:00 se atienden aquí. De día, si no es grave, en tu centro de salud o en Doctor San Martín.';}});
  PAC.forEach(p=>{const q=new RegExp('de '+N(p).replace(/[^a-z]+/g,'[^a-z]+')+'($| alonso)');let s=L.find(x=>x.k==='cs'&&q.test(N(x.n)))||L.find(x=>x.k==='cons'&&q.test(N(x.n)));
    if(!s&&p==='Orkoien')L.push(s={n:'Centro de Salud de Orkoien',k:'cs',pt:[42.8238,-1.6951],q:'Centro de Salud de Orkoien, Navarra',p,d:'Carretera de Etxauri, sin número',tel:'',cita:'',h:''});
    if(!s){console.warn('salud-plus: sin centro para',p);return;}s.urg=1;s.pac=1;s.uh='Cuando el centro está cerrado: tardes, noches, fines de semana y festivos. Llama antes al 112: el equipo puede haber salido a otro aviso.';});
  SNU.forEach(s=>L.push(Object.assign({k:'urg',tel:'',cita:'',h:'',urg:1,snu:1,uh:s.h},s,{h:''})));
  const o=s=>s.snu?0:s.k==='urg'?1:s.k==='hosp'&&s.urg?2:3;L=L.map((s,i)=>[s,i]).sort((a,b)=>o(a[0])-o(b[0])||a[1]-b[1]).map(x=>x[0]);L._ok=1;T.salud=L;}
/* a qué urgencias ir, según el momento */
window.saDonde=function(d,edad,zona){const f=d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0'),h=d.getHours(),fes=[0,6].includes(d.getDay())||FEST.includes(f),dia=h>=8;
  if(dia&&!fes&&h<15)return {t:'Tu centro de salud',s:'Hasta las 15:00. Si no puedes ir al tuyo, al más cercano.',k:'cs'};
  if(zona==='tet')return {t:'Las urgencias de Tudela, Estella-Lizarra o Tafalla',s:'Están abiertas hasta las 8:00 de la mañana'+(fes&&dia?' y todo el día en festivo.':'.'),k:'snu'};
  if(zona==='pue')return {t:'El punto de urgencias de tu zona',s:'Llama antes al 112. Te dicen a cuál ir, porque el equipo puede haber salido.',k:'pac'};
  if(edad==='n')return dia&&h<20?{t:'Doctor San Martín',s:'Calle San Fermín, 29. Atienden a menores de 15 años hasta las 20:00.',k:'sm'}:{t:'Urgencias infantiles del Hospital Universitario',s:'Calle Irunlarrea, 4. De 20:00 a 8:00, las urgencias de menores de 15 años se atienden aquí.',k:'inf'};
  return dia&&h<22?{t:'Doctor San Martín o Buztintxuri',s:'Calle San Fermín, 29, o avenida de Guipúzcoa, 39. Buztintxuri cierra a las 22:00.',k:'sm'}:{t:'Doctor San Martín',s:'Calle San Fermín, 29. Abierto hasta las 8:00.',k:'sm'};};
const PT={sm:[42.81314,-1.63718],inf:[42.80598,-1.66867]};
let ED='a',ZO='pam';
const st=document.createElement('style');st.textContent=`#saD .g{display:grid;gap:8px;margin-top:10px}#saD .g.d{grid-template-columns:1fr 1fr}#saD .g.t{grid-template-columns:1fr}
#saD .g button,#saD .b{min-height:48px;border-radius:14px;border:1.5px solid #2f7a3a;background:#fff;color:#1f5a29!important;font:inherit;font-weight:700;padding:8px 12px;cursor:pointer;display:flex;align-items:center;justify-content:center;text-align:center;text-decoration:none!important;box-sizing:border-box}
#saD .g button[aria-pressed="true"]{background:#1f5a29;color:#fff!important}
#saD .r{margin-top:12px;padding:14px;border-radius:14px;background:#eaf4e6;color:#17351d;font-size:16px;line-height:1.5}#saD .r b{display:block;font-size:19px;line-height:1.3}#saD .r .b{margin-top:10px}
#saD .x{margin-top:10px;font-size:15px;line-height:1.5}#saD .rojo{background:#c62828;border-color:#c62828;color:#fff!important;margin-top:10px;width:100%}`;document.head.appendChild(st);
function pinta(){const el=$('saD');if(!el)return;const n=new Date(),r=saDonde(n,ED,ZO),B=(k,v,t,a)=>`<button type="button" data-${k}="${v}" aria-pressed="${a===v}">${t}</button>`;
  el.innerHTML=`<h3 style="margin:0">¿Dónde voy ahora si es urgente?</h3><a class="b rojo" href="tel:112">Si es grave, llama al 112</a>
   <div class="g d">${B('e','a','15 años o más',ED)}${B('e','n','Menor de 15',ED)}</div>
   <div class="g t">${B('z','pam','Pamplona y comarca',ZO)}${B('z','tet','Tudela, Estella o Tafalla',ZO)}${B('z','pue','Otro pueblo',ZO)}</div>
   <div class="r">Ahora, a las ${String(n.getHours()).padStart(2,'0')}:${String(n.getMinutes()).padStart(2,'0')}:<b>${r.t}</b>${r.s}${PT[r.k]?`<a class="b" href="https://www.google.com/maps/dir/?api=1&destination=${PT[r.k].join(',')}" target="_blank" rel="noopener">Cómo llegar</a>`:`<button type="button" class="b" id="saVer" style="width:100%">${r.k==='cs'?'Ver centros de salud':'Ver los puntos de urgencias'}</button>`}</div>
   <div class="x">¿Tienes dudas y no es grave? Llama al Consejo Sanitario, <a href="tel:948290290">948 290 290</a>. Si no puedes moverte de casa, pide la atención a domicilio en el 112. En las fiestas de tu pueblo, el centro de salud puede estar cerrado.</div>
   <div class="note" style="margin-top:6px">${typeof fuTxt==='function'?fuTxt('Servicio Navarro de Salud, Gobierno de Navarra'):''}</div>`;
  el.querySelectorAll('[data-e]').forEach(b=>b.onclick=()=>{ED=b.dataset.e;pinta();});el.querySelectorAll('[data-z]').forEach(b=>b.onclick=()=>{ZO=b.dataset.z;pinta();});
  const v=$('saVer');if(v)v.onclick=()=>{const q=document.querySelector(`#ceT button[data-k="${r.k==='cs'?'cs':'urg'}"]`);if(q)q.click();$('hsList').scrollIntoView({behavior:'smooth'});};}
const sec=$('t-centros');if(sec){const q=$('ceT').closest('.card');q.insertAdjacentHTML('beforebegin','<div class="card" id="saD"></div>');pinta();
  svHook('centros',()=>{pinta();svLoad('territorio.js','TERRI',()=>{limpia();ceRender();});});setInterval(()=>{if(sec.offsetParent)pinta();},6e4);
  const t=[...sec.querySelectorAll('.card')].find(c=>/Teléfonos útiles/.test(c.textContent));
  if(t){const c=t.querySelector('.st:last-of-type');c.insertAdjacentHTML('beforebegin','<div class="st"><b>Intoxicaciones, día y noche</b><a href="tel:915620420">91 562 04 20</a></div><div class="st"><b>Si piensas en el suicidio, o alguien cercano</b><a href="tel:024">024</a></div>');}}
/* más en Salud */
const m=document.querySelector('#t-salud [data-go="farmacia"]');if(m){[['centros','🏥 Centros y urgencias'],['desa','❤️ Desfibriladores']].forEach(([k,n])=>{const b=document.createElement('button');b.className='btn';b.textContent=n;b.onclick=()=>showTab(k);m.parentNode.appendChild(b);});}
/* farmacias: de cuándo son los datos y el buscador oficial */
const g0=gdRender;gdRender=function(){g0();const G=window.GUARDIAS,el=$('gdFte');if(!G||!el)return;let x=$('gdFec');if(!x){el.insertAdjacentHTML('beforebegin','<div id="gdFec" style="margin-top:10px;font-size:14.5px;line-height:1.5"></div>');x=$('gdFec');}
  const d=new Date(String(G.t).replace(' ','T')),v=(Date.now()-d)/864e5;
  x.innerHTML=`${v>2?`<b>Estas guardias las bajamos el ${d.toLocaleDateString('es-ES',{day:'numeric',month:'long'})}.</b> Puede haber cambiado alguna: llama antes de ir. `:''}<a href="https://administracionelectronica.navarra.es/FarmaciasGuardia/" target="_blank" rel="noopener">Buscador oficial del Gobierno de Navarra</a>`;};
})();
