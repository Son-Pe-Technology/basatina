/* =====================================================================
   ⭐ PANEL DE ADMINISTRACIÓN POR GRUPOS (2 ene. 2027, propuesta 1, la eligió Sonia) — como Ajustes (ajustes-grupos.js)
     Por revisar · Contenidos · Nuestros avisos · Cómo va la app · Claves y conexiones · La app
   Cómo funciona: superadmin.js (y fotos-admin.js y voces.js) siguen pintando sus tarjetas en #sadBody, con sus botones ya
   conectados. Este, cada vez que el panel se vuelve a pintar, las guarda en #sdOrig (oculto) y pone filas: las que tienen algo
   dentro llevan su tarjeta al abrirse; las demás pulsan el botón de siempre. Una tarjeta nueva que no conozca sale en «Otros»,
   y un botón nuevo del menú Administrador, en «La app»: no se pierde nada.
   Los cuadros que se rellenan después (claves, gasto de la IA, GPS, desaparecidos) se buscan por su id: no cambiarlos.
   El aspecto (#ajN) y los dibujos son los de ajustes-grupos.js (window.ajPieza). Sustituye al plegado de retoques-28nov.js.
   ===================================================================== */
(function(){
const $=id=>document.getElementById(id);
const box=$('sadBody'),PZ=window.ajPieza;
if(!box||!PZ||typeof window.bnPend!=='function')return;
const E=s=>String(s==null?'':s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
Object.assign(PZ.IC,{noti:'M4 5h13v14H6a2 2 0 0 1-2-2zM17 9h3v8a2 2 0 0 1-2 2M7 9h7M7 12.500h7M7 16h4',refran:'M4 5h16v11H10l-5 4v-4H4zM8 9h8M8 12h5',foto:'M4 7h4l2-3h4l2 3h4v12H4zM12 9.500a3.500 3.500 0 1 0 0 7 3.500 3.500 0 0 0 0-7z',
 cal:'M4 6h16v14H4zM4 10.500h16M8 3v5M16 3v5',ok:'M4 12.500l5 5L20 6.500',flag:'M5 21V4h13l-3 4.500L18 13H5',tick:'M4 7h16v4a1.500 1.500 0 0 0 0 3v4H4v-4a1.500 1.500 0 0 0 0-3zM14 8v9',
 ruta:'M6 20a2 2 0 1 0 0-4 2 2 0 0 0 0 4zM18 8a2 2 0 1 0 0-4 2 2 0 0 0 0 4zM8 18h7a3 3 0 0 0 0-6H9a3 3 0 0 1 0-6h7',musica:'M9 18V6l10-2v11M9 18a2.500 2.500 0 1 1-5 0 2.500 2.500 0 0 1 5 0zM19 15a2.500 2.500 0 1 1-5 0 2.500 2.500 0 0 1 5 0z',
 lapiz:'M4 20l1-5L16 4l4 4L9 19zM13 7l4 4',web:'M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18zM3 12h18M12 3c3 3 3 15 0 18M12 3c-3 3-3 15 0 18',graf:'M4 20h16M7 17v-5M12 17V6M17 17V9',ia:'M6 8h12v10H6zM12 8V4M9.500 12v1.500M14.500 12v1.500M3 12v3M21 12v3',
 gps:'M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18zM15.500 8.500l-2 5-5 2 2-5z',clave:'M6 11h12v9H6zM8.500 11V8a3.500 3.500 0 0 1 7 0v3',llave:'M8 11a4 4 0 1 0 0 8 4 4 0 0 0 0-8zM11 12.500L20 4M17 7l2.500 2.500M14.500 9.500l2 2',saih:'M12 13v8M8.500 9.500a5 5 0 0 1 7 0M5.500 6.500a9 9 0 0 1 13 0M12 13h.01',
 obras:'M4 9h16v5H4zM7 14v6M17 14v6M8 9l-3 5M14 9l-3 5M20 9l-3 5',info:'M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18zM12 11v5M12 8h.01',aj:'M5 7h8M17 7h2M5 17h2M11 17h8M15 5v4M9 15v4',micro:'M12 3a3 3 0 0 0-3 3v6a3 3 0 0 0 6 0V6a3 3 0 0 0-3-3zM5 11a7 7 0 0 0 14 0M12 18v3',movil:'M7 3h10v18H7zM11 18h2'});
const st=document.createElement('style');st.textContent=`
#sdN .ajG{display:flex;align-items:center;justify-content:space-between;gap:10px}
#sdN .ajB{padding:0 14px 14px}
#sdN .sdRf{display:flex;align-items:center;gap:6px;min-height:44px;margin:-10px 0;padding:0 14px;border-radius:22px;border:1px solid rgba(255,255,255,.45);background:rgba(12,22,16,.6);color:#fff;font:700 13.5px Lato,system-ui,sans-serif;text-transform:none;letter-spacing:0;text-shadow:none;cursor:pointer}
#sdN .sdRf:disabled{opacity:.6}
#sdN .sdNum{flex:none;min-width:28px;height:28px;padding:0 8px;box-sizing:border-box;border-radius:14px;background:#c62828;color:#fff;font-weight:800;font-size:15px;display:inline-flex;align-items:center;justify-content:center}
#sdN .hay>.ajR .ajIc{background:#fde7d3;color:#a84300}
#sdN .sdT{background:none!important;box-shadow:none!important;border:0!important;padding:0!important;margin:0!important;border-radius:0!important}
#sdN .sdT>b:first-child{display:none}
#sdN .ajF[data-f=demas]>.ajB{padding:0 0 4px}#sdN .ajF[data-f=demas]>.ajB .ajF{border-top:1px solid var(--ajL)}
#sdN .sadHerr button{color:#1d2d23}#sdN .sdAv{padding:10px 14px;border-top:1px solid var(--ajL);font-size:13.5px;line-height:1.45;color:var(--ajM)}
#sdN .sdNota{margin:16px 2px 0;padding:10px 14px;border-radius:14px;background:rgba(12,22,16,.62);color:#fff;font-size:13.5px;line-height:1.4}`;
document.head.appendChild(st);

const ABI=new Set();   // filas abiertas (se acuerda mientras la app está abierta)
let FILAS=[];
/* lo que puede estar pendiente: [dato de PEND, botón de siempre (data-ir), icono, título, qué es, lista que se abre en la fila] */
const KP=[['ia','ia','noti','Noticias de la IA','Borradores sin publicar'],['refranes','rfVer','refran','Refranes','Los ha mandado la gente','sadRfL'],['eventos','evVer','tick','Eventos','Los ha mandado la gente','sadEvL'],
 ['rutas','crVer','ruta','Rutas de la gente','Sin revisar','sadCrL'],['fotos','fotosRev','foto','Fotos de la gente','Sin revisar'],['alertas','mod:Alertas','mega','Alertas ciudadanas','Esperan vuestro visto bueno'],['denuncias','mod:Denuncias','flag','Denuncias','Avisos que alguien ha denunciado'],['cal','calVer','cal','Calendarios de deporte','Han cambiado','sadCalL']];
const ORIG=()=>$('sdOrig');
const boton=ir=>{const [a,t]=ir.split(':');return [...ORIG().querySelectorAll(`.sadPend [data-ir="${a}"]`)].find(b=>!t||b.textContent.includes(t));};

/* fila: {k,ic,t,sub(),n,ir()} o con cu (nodos que se abren) y, si es un interruptor, on() y pon(v) */
function fila(f){const d=document.createElement('div');d.className='ajF'+(f.n?' hay':'');d.dataset.f=f.k;const ab=!!f.cu;
  d.innerHTML=`<div class="ajR fl"><button type="button" class="ajA"><span class="ajIc">${PZ.svg(f.ic)}</span><span class="ajX"><b>${E(f.t)}</b>${f.sub?'<small></small>':''}</span>${f.n?`<span class="sdNum">${f.n}</span>`:''}<span class="ajFl" aria-hidden="true">›</span></button>${f.on?`<button type="button" class="ajS" role="switch" aria-label="${E(f.t)}"></button>`:''}</div>`;
  const A=d.querySelector('.ajA');
  if(ab){const b=document.createElement('div');b.className='ajB';b.append(...f.cu);d.appendChild(b);const v=ABI.has(f.k);d.classList.toggle('on',v);A.setAttribute('aria-expanded',v);
    A.onclick=()=>{const o=!d.classList.contains('on');d.classList.toggle('on',o);A.setAttribute('aria-expanded',o);o?ABI.add(f.k):ABI.delete(f.k);};}
  else A.onclick=f.ir;
  const S=d.querySelector('.ajS');if(S)S.onclick=()=>{f.pon(!f.on());pon();};
  FILAS.push({d,f,S});return d;}
function pon(){FILAS.forEach(({d,f,S})=>{if(S)S.setAttribute('aria-checked',f.on()?'true':'false');
  if(f.sub){const s=d.querySelector('.ajA small');let t='';try{t=f.sub()||'';}catch(e){}if(s.dataset.t!==t){s.dataset.t=t;s.textContent=t;s.style.display=t?'':'none';}}});}

// resúmenes, leídos de las tarjetas de siempre
const kpi=(id,t)=>{const c=$(id);if(!c)return '';const s=[...c.querySelectorAll('.kpi .note')].find(x=>x.textContent.startsWith(t));return s&&s.nextElementSibling?s.nextElementSibling.textContent:'';};
const sIA=()=>{const m=kpi('sadIA','Este mes'),q=kpi('sadIA','Queda');return m?m+' este mes'+(q?' · quedan '+q:''):'Cargando…';};
const sGps=()=>{const b=$('sadGps')&&$('sadGps').querySelector('b[style]');return b?b.textContent+' de 2.000 rutas hoy':'Cargando…';};
const sDs=()=>{const c=$('sadDs');if(!c||/Cargando/.test(c.textContent))return 'Salen solas de los titulares';const n=c.querySelectorAll('[data-dsa]').length;return n?n+(n===1?' a la vista ahora':' a la vista ahora'):'Ninguna ahora mismo';};
const sCl=()=>{const c=$('sadKeys');if(!c)return '';const L=[...c.querySelectorAll('.sadFila')];if(!L.length)return /❌/.test(c.textContent)?'No se han podido leer':'Cargando…';
  const f=L.filter(x=>/❌ falta/.test(x.textContent)).length;return f?`${L.length-f} de ${L.length} guardadas`:'Todas guardadas';};

function monta(){
  const pc=$('sadPendC');if(!pc||$('sdN'))return;   // sin entrar con vuestra cuenta se queda la tarjeta de «Ir a Mi cuenta»
  const O=document.createElement('div');O.id='sdOrig';O.hidden=true;const tarj=[...box.children];tarj.forEach(c=>O.appendChild(c));
  const N=document.createElement('div');N.id='sdN';N.className='noFB';box.append(N,O);FILAS=[];
  const usadas=new Set([pc]),porB=t=>tarj.find(c=>{const b=c.firstElementChild;return b&&b.tagName==='B'&&b.textContent.includes(t);});
  const tj=c=>{if(!c)return null;usadas.add(c);c.classList.remove('card');c.classList.add('sdT');return [c];};   // la tarjeta entera, sin su marco ni su título
  const pulsa=(c,t)=>{if(!c)return null;usadas.add(c);return ()=>{const b=c.querySelector('button');if(b)b.click();};};
  const grupo=(t,F,extra)=>{F=F.filter(Boolean);if(!F.length)return;const h=document.createElement('h2');h.className='ajG';h.innerHTML=`<span>${E(t)}</span>`;const C=document.createElement('div');C.className='ajC';F.forEach(f=>C.appendChild(fila(f)));N.append(h,C);if(extra)extra(h,C);};

  // --- por revisar ---
  const P=window.bnPend(),dato=k=>P?P[k]:null;
  const fp=([k,ir,ic,t,s,lis])=>{const v=dato(k),L=lis&&$(lis);if(L)L.style.display='';
    return {k:'p-'+k,ic,t,n:v||0,sub:()=>v?s:v===0?'Nada pendiente':'No se ha podido mirar',cu:L?[L]:null,ir:()=>{const b=boton(ir);if(b)b.click();}};};
  const hay=KP.filter(x=>dato(x[0])),cero=KP.filter(x=>dato(x[0])===0),no=P?KP.filter(x=>dato(x[0])==null):[];
  const F=P?[...hay,...no].map(fp):[];
  if(cero.length){const d=document.createElement('div');cero.forEach(x=>d.appendChild(fila(fp(x))));
    const nom=cero.map(x=>x[3].replace(/ (de la gente|ciudadanas|de deporte|de la IA)$/,'').toLowerCase()).join(', ');
    F.push({k:'demas',ic:'ok',t:hay.length||no.length?'Lo demás, al día':'Todo al día',sub:()=>nom[0].toUpperCase()+nom.slice(1),cu:[d]});}
  if(!P)F.push({k:'mira',ic:'nuevo',t:'Mirando lo pendiente…',ir(){}});
  grupo('Por revisar',F,(h,C)=>{
    const b=document.createElement('button');b.type='button';b.className='sdRf';b.innerHTML=PZ.svg('nuevo').replace(/="21"/g,'="17"')+'<span>Actualizar</span>';
    b.onclick=()=>{const r=$('sadRf');if(!r)return;b.disabled=true;b.lastChild.textContent='Mirando…';r.click();};h.appendChild(b);
    if(P)pc.querySelectorAll(':scope>.note').forEach(n=>{const w=document.createElement('div');w.className='sdAv';w.textContent=n.textContent.replace('(abajo)','(en «Claves y conexiones»)');C.appendChild(w);});});

  // --- botones del menú Administrador y pantallas ---
  const usB=new Set(),men=[...document.querySelectorAll('#dgApp + .dsub button')].filter(b=>!['sadBtn','dLock','dPin'].includes(b.id));
  const mb=(id,ic,t,sub)=>{const b=$(id);if(!b)return null;usB.add(b);return {k:id,ic,t,sub,ir:()=>{b.click();try{menu(false);}catch(e){}}};};
  const pan=(tab,ic,t,sub)=>({k:tab,ic,t,sub:sub?()=>sub:null,ir:()=>showTab(tab)});
  const fo=pulsa($('sadFotos')),vo=pulsa($('vcPanel'));
  grupo('Contenidos',[pan('noticias','noti','Corregir noticias','Las ya publicadas'),fo&&{k:'fotos',ic:'foto',t:'Fotos de la app',sub:()=>'Cabeceras y menú',ir:fo},mb('dEditor','lapiz','Editar contenidos',()=>'Textos de la app'),mb('dWebAdm','web','Editar la web',()=>'basatina.es'),
    vo&&{k:'voces',ic:'micro',t:'Historia de nuestra gente',sub:()=>'Subir, ocultar o borrar historias',ir:vo},$('sadDs')&&{k:'desap',ic:'lupa',t:'Alertas de desaparecidos',sub:sDs,cu:tj($('sadDs'))}]);

  // --- nuestros avisos ---
  const pu=$('sadPu'),cp=$('sadPush');if(pu)pu.closest('label').style.display='none';
  grupo('Nuestros avisos',[cp&&{k:'push',ic:'campana',t:'Avisarme de lo pendiente',sub:()=>!pu?'Necesita la app actualizada':pu.checked?'De 23:00 a 7:00 no suena':'Desactivado',on:pu?()=>pu.checked:null,pon:v=>{pu.checked=v;pu.dispatchEvent(new Event('change'));},cu:tj(cp)},
    $('sadPA')&&{k:'probar',ic:'musica',t:'Probar avisos',sub:()=>'Escuchar cómo suena cada uno',cu:tj($('sadPA'))}]);

  grupo('Cómo va la app',[mb('dDesc','copia','Descargas'),mb('dCont','graf','Contador de visitas'),$('sadIA')&&{k:'ia',ic:'ia',t:'Gasto de la IA',sub:sIA,cu:tj($('sadIA'))},$('sadGps')&&{k:'gps',ic:'gps',t:'Uso del GPS',sub:sGps,cu:tj($('sadGps'))}]);
  const gh=porB('Llave de GitHub');
  grupo('Claves y conexiones',[$('sadKeys')&&{k:'claves',ic:'clave',t:'Claves de servicios',sub:sCl,cu:tj($('sadKeys'))},gh&&{k:'gh',ic:'llave',t:'Llave de GitHub',sub:()=>ghTok()?'Este móvil la tiene':'Este móvil no la tiene',cu:tj(gh)},mb('dSaih','saih','Conexión SAIH Ebro',()=>'Datos de los ríos')]);

  // pantallas que se quedaron en blanco en este móvil (las apunta retoques-28nov.js)
  let B=[];try{B=JSON.parse(localStorage.getItem('bnaBlanco')||'[]');
    // las de antes del 2 ene. 2027 eran de volver a la pantalla donde estabas tras una actualización, antes de que estuviera creada (arreglado en #682): fuera
    const V=B.filter(x=>x.h>='2027-01-02T05:00');if(V.length<B.length){B=V;localStorage.setItem('bnaBlanco',JSON.stringify(B));}}catch(e){}
  let bl=null;if(B.length){const d=document.createElement('div');d.id='sadBlanco';d.innerHTML='<div class="note">La app os llevó al Inicio porque no se veía ninguna pantalla. Mandad captura de esto a Claude para arreglarlo.</div>'+
    B.map(x=>`<div class="note">${E(new Date(x.h).toLocaleString('es-ES',{day:'numeric',month:'short',hour:'2-digit',minute:'2-digit'}))} · pantalla «${E(x.t)}»</div>`).join('');
    bl={k:'blanco',ic:'movil',t:'Pantallas en blanco',sub:()=>B.length+(B.length===1?' apuntada':' apuntadas')+' en este móvil',cu:[d]};}
  const obras=mb('ciBtn','obras','App en obras',()=>/ABRIR/.test($('ciBtn').textContent)?'Ahora está cerrada para los demás':'Ahora está abierta para todos'),tec=mb('dTechInfo','info','Información técnica');
  const mas=men.filter(b=>!usB.has(b)&&b.style.display!=='none').map(b=>({k:b.id||b.textContent,ic:'aj',t:b.textContent.trim(),ir:()=>{b.click();try{menu(false);}catch(e){}}}));
  const mail=window.bnSuperQ&&window.bnSuperQ();
  grupo('La app',[obras,bl,tec,...mas,pan('ajustes','aj','Ajustes y avisos'),pan('cuenta','persona','Mi cuenta',mail&&mail.mail),pan('creditos','libro','Fuentes y créditos')]);

  // lo que añada otro archivo y no esté aquí colocado
  grupo('Otros',tarj.filter(c=>!usadas.has(c)&&c.firstElementChild&&c.firstElementChild.tagName==='B').map((c,i)=>{const t=c.firstElementChild.textContent.replace(/^[^\p{L}\p{N}]+/u,'');
    return t==='Herramientas'?null:{k:'otro-'+t,ic:'aj',t,cu:tj(c)};}));
  const nt=document.createElement('div');nt.className='sdNota';nt.textContent='Solo para Pedro y Sonia. El modo Administrador se cierra al salir de vuestra cuenta.';N.appendChild(nt);
  vigila();pon();}
function todo(){try{monta();}catch(e){console.log('panel-grupos',e);const o=$('sdOrig'),n=$('sdN');   // si algo falla, el panel de siempre
  if(o){if(n){n.querySelectorAll('.sdT').forEach(c=>{c.classList.add('card');c.classList.remove('sdT');o.appendChild(c);});n.remove();}[...o.children].forEach(c=>box.appendChild(c));o.remove();MO.disconnect();}}}
const MO=new MutationObserver(todo);MO.observe(box,{childList:true});
// los cuadros que llegan después ponen al día el resumen de su fila
let tm=0;new MutationObserver(()=>{if($('sdN')&&!tm)tm=setTimeout(()=>{tm=0;pon();},50);}).observe(box,{childList:true,subtree:true});
// al girar el móvil o salir el teclado, la cabecera se vuelve a pintar con el título y el subtítulo de la escena: se repone
// #pvSec no existe hasta que se abre la primera pantalla: se vigila al montar el panel
let PV=null;
function vigila(){const pv=$('pvSec');if(!pv||pv===PV)return;PV=pv;
  new MutationObserver(()=>{if(typeof BNTAB==='undefined'||BNTAB!=='superadm'||!window.cfRepinta)return;const b=pv.querySelector('.pvsT b');if(b&&b.textContent!=='Administración')cfRepinta();}).observe(pv,{childList:true,subtree:true});}
todo();
})();
