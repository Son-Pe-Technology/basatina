/* =====================================================================
   ⚙️ AJUSTES POR GRUPOS (31 dic. 2026, propuesta 1, la eligió Sonia)
   Antes cada archivo añadía su tarjeta a Ajustes en el orden en que se cargaba y salía todo mezclado. Ahora:
     Avisos del tiempo y los ríos · Avisos importantes · Para el día a día · Cómo se ve la app · Mis datos · La app
   Cada fila lleva su interruptor a la vista y, al tocarla, se abre lo que se puede elegir.
   Cómo funciona: los otros archivos siguen pintando su tarjeta como siempre (con sus botones ya conectados); este, que
   se carga EL ÚLTIMO, coge de cada una sus controles y los coloca en su fila. Las tarjetas vacías se quedan guardadas
   en #ajOrig (oculto), porque otros archivos las buscan por su id. Una tarjeta nueva que no conozca sale en «Otros».
   Los textos de los avisos salen en su fila; aquí solo están los títulos y el resumen de cada una.
   En la web (iPhone) solo salen los avisos que allí funcionan: lluvia y «Más avisos en este móvil» (avisos-iphone.js).
   Sustituye a ajustes-plegable.js.
   ===================================================================== */
(function(){
const $=id=>document.getElementById(id);
if(typeof ajustesRender!=='function'||!$('ajBody'))return;
const NAT=()=>typeof APP!=='undefined'&&APP&&!!window.AndroidNet&&!!window.AndroidNet.setAlerts;
const RIOS_SRV=()=>NAT()&&typeof window.AndroidNet.setRios==='function';
const E=s=>String(s==null?'':s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const IC={rio:'M2 7c3 0 3 2 6 2s3-2 6-2 3 2 6 2M2 12c3 0 3 2 6 2s3-2 6-2 3 2 6 2M2 17c3 0 3 2 6 2s3-2 6-2 3 2 6 2',lluvia:'M7 15a4.5 4.5 0 0 1 .4-9A6 6 0 0 1 19 8a3.6 3.6 0 0 1-1 7M8 18l-1 3M12.500 17l-1 3M17 18l-1 3',
 viento:'M3 9h11a3 3 0 1 0-3-3M3 13h16a3 3 0 1 1-3 3M3 17h8a2 2 0 1 1-2 2',temp:'M10 14V5a2 2 0 1 1 4 0v9a4 4 0 1 1-4 0zM12 10v7',nieve:'M12 2v20M3.500 7l17 10M20.500 7l-17 10M9 4l3 2 3-2M9 20l3-2 3 2',
 sismo:'M2 12h4l2-6 4 13 3-10 2 3h5',lupa:'M11 4a7 7 0 1 0 0 14 7 7 0 0 0 0-14zM16 16l5 5',mega:'M4 10v4h3l8 5V5l-8 5zM18 9a4 4 0 0 1 0 6',libro:'M5 4h12a2 2 0 0 1 2 2v14H7a2 2 0 0 1-2-2zM5 18a2 2 0 0 1 2-2h12M9 8h6',
 monte:'M2 20l7-13 4 7 2-3 7 9z',letra:'M3 19l5-13 5 13M5 14h6M15 19l3-8 3 8M16 16.500h4',paleta:'M12 3a9 9 0 1 0 0 18c2 0 1.500-2 1-3s.500-2 2-2h3a3 3 0 0 0 3-3c0-6-4-10-9-10zM7.500 11h.01M11 7.500h.01M15.500 8.500h.01',
 persona:'M12 4a4 4 0 1 0 0 8 4 4 0 0 0 0-8zM4 21c0-4 3-6 8-6s8 2 8 6',iconos:'M4 4h6v6H4zM14 4h6v6h-6zM4 14h6v6H4zM14 14h6v6h-6z',corazon:'M12 20S4 15 4 9.500A4 4 0 0 1 12 8a4 4 0 0 1 8 1.500C20 15 12 20 12 20z',
 copia:'M12 3v11M8 10l4 4 4-4M4 16v4h16v-4',campana:'M6 17V11a6 6 0 1 1 12 0v6l2 2H4zM10 21h4',carretera:'M8 3L4 21M16 3l4 18M12 4v3M12 11v3M12 18v3',nuevo:'M20 12a8 8 0 1 1-2.500-5.800M20 3v5h-5'};
const svg=n=>`<svg width="21" height="21" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${IC[n]}"/></svg>`;
window.ajPieza={IC,svg};

const st=document.createElement('style');st.textContent=`
#ajN{--ajT:#1d2d23;--ajM:#55625a;--ajF:rgba(255,255,255,.92);--ajL:rgba(29,45,35,.1);--ajI:#e6f0e2;--ajV:#2f6b34;color:var(--ajT)}
html body:not(.light) #ajN{--ajT:#eef3ee;--ajM:#b4c1b8;--ajF:rgba(20,32,26,.94);--ajL:rgba(255,255,255,.14);--ajI:#24402c;--ajV:#a9d8a2}
#ajN .ajG{font:800 13.5px/1.2 Montserrat,Lato,system-ui,sans-serif;letter-spacing:.05em;text-transform:uppercase;margin:20px 4px 8px;color:var(--txt)}
html body section.ecOn #ajN .ajG{color:#fff;text-shadow:0 1px 6px rgba(0,0,0,.75)}
#ajN .ajC{background:var(--ajF);border-radius:20px;overflow:hidden;box-shadow:0 4px 16px rgba(0,0,0,.13)}
#ajN .ajF+.ajF{border-top:1px solid var(--ajL)}
#ajN .ajR{display:flex;align-items:center;min-height:62px;position:relative;padding-right:12px}#ajN .ajR.fl{padding-right:28px}
#ajN .ajA{flex:1;min-width:0;display:flex;align-items:center;gap:12px;padding:11px 8px 11px 14px;margin:0;border:0;background:none;box-shadow:none;color:inherit;font:inherit;text-align:left;border-radius:0;min-height:62px;-webkit-tap-highlight-color:transparent}
#ajN button.ajA{cursor:pointer}
#ajN .ajIc{flex:none;width:38px;height:38px;border-radius:12px;background:var(--ajI);color:var(--ajV);display:flex;align-items:center;justify-content:center}
#ajN .ajX{flex:1;min-width:0}#ajN .ajX b{display:block;font-size:15.5px;line-height:1.2;font-weight:700;color:var(--ajT)}
#ajN .ajX small{display:block;font-size:13px;line-height:1.3;margin-top:2px;color:var(--ajM);font-weight:400}
#ajN .ajFl{position:absolute;right:12px;top:50%;margin-top:-10px;color:var(--ajM);font-size:20px;line-height:1;width:12px;text-align:center;transition:transform .2s}#ajN .ajF.on .ajFl{transform:rotate(90deg)}
/* interruptor: el dibujo mide 46×27, pero se toca en 58×48 */
#ajN .ajS{flex:none;order:2;width:58px;height:48px;padding:0;margin:0;border:0;background:none!important;box-shadow:none;position:relative;cursor:pointer;min-height:0!important;-webkit-tap-highlight-color:transparent}
#ajN .ajS:before{content:"";position:absolute;left:6px;top:10.5px;width:46px;height:27px;border-radius:99px;background:#929e96;transition:background .15s}
#ajN .ajS:after{content:"";position:absolute;left:9px;top:13.5px;width:21px;height:21px;border-radius:50%;background:#fff;box-shadow:0 1px 3px rgba(0,0,0,.3);transition:transform .15s}
#ajN .ajS[aria-checked=true]:before{background:#3d7031}#ajN .ajS[aria-checked=true]:after{transform:translateX(19px)}
#ajN button:focus-visible{outline:3px solid #2b7bbb;outline-offset:-3px;border-radius:14px}
#ajN .ajB{display:none;padding:0 14px 14px 64px;font-size:14.5px}#ajN .ajF.on>.ajB,#ajN .ajB.ver{display:block}#ajN .ajB.ver{padding-left:14px}
#ajN .ajB .note,#ajN .ajB .s{color:var(--ajM)!important}#ajN .ajB .row{flex-wrap:wrap}
#ajN .ajB input[type=checkbox]{width:19px;height:19px;flex:none;accent-color:#3d7031}
#ajN .ajB .seg{margin-top:0}#ajN .ajB b{color:var(--ajT)}
#ajN .ajNo{display:none!important}
#ajBody>#ntAv{margin-bottom:4px}`.replace(/#ajN/g,':is(#ajN,#sdN)');   // #sdN: el panel de administración (panel-grupos.js) lleva el mismo aspecto
document.head.appendChild(st);

const ABI=new Set();   // filas abiertas (se acuerda mientras la app está abierta)
let FILAS=[];
const cambia=(e,v)=>{if(!e)return;e.checked=v;e.dispatchEvent(new Event('change',{bubbles:true}));};
const n1=(n,uno,mas)=>n+' '+(n===1?uno:mas);
/* «Avisos en el móvil: Activados/Desactivados» (CFG.avisos) mandaba a la vez sobre ríos, nieve, finde y carreteras. Ya no tiene
   botón: cada fila lleva el suyo. A quien lo tuviera apagado, al encender uno se le dejan apagados los otros. */
function despierta(cual){if(CFG.avisos)return;CFG.avisos=true;
  if(cual!=='rios'&&RIOS_SRV()){CFG.riosG=Array.isArray(CFG.rios)?CFG.rios:['arga'];CFG.rios=[];cajas('ra').forEach(c=>c.checked=false);mandaRios();}
  if(cual!=='nieve'&&(CFG.snow||[]).length){CFG.snowG=CFG.snow;CFG.snow=[];}
  if(cual!=='finde')CFG.finde=false;}
const cajas=k=>[...document.querySelectorAll('#ajN [data-'+k+']')];
function mandaRios(){try{window.AndroidNet.setRios(JSON.stringify(Array.isArray(CFG.rios)?CFG.rios:['arga']));}catch(e){}}
const nombresRios=()=>cajas('ra').filter(c=>c.checked).map(c=>{const b=c.parentElement.querySelector('b');return b?b.textContent:'';});
function marcaNieve(){const on=new Set((CFG.snow||[]).map(x=>x[0]));document.querySelectorAll('#ajSnow input[data-i]').forEach(i=>{const l=i.parentElement.cloneNode(true);const nt=l.querySelector('.note');if(nt)nt.remove();i.checked=on.has(l.textContent.trim());});}

/* cada fila: [clave, icono, título, resumen(), ¿encendido?() (null = sin interruptor), poner(v), cuerpo (nodos o null)] */
function monta(){
  const box=$('ajBody');if(!box||$('ajN'))return;
  const O=document.createElement('div');O.id='ajOrig';O.hidden=true;
  const tarj=[...box.children].filter(c=>c.id!=='ntAv');tarj.forEach(c=>O.appendChild(c));
  const N=document.createElement('div');N.id='ajN';N.className='noFB';   // noFB: que filas-botones.js no la meta en sus recuadros
  box.append(N,O);
  const nat=NAT(),usadas=new Set();
  const porB=t=>tarj.find(c=>{const b=c.querySelector('b');return b&&b.textContent.includes(t);});
  // lo de dentro de una tarjeta, sin su título
  const dentro=c=>{if(!c)return [];usadas.add(c);const b=c.firstElementChild;return [...c.childNodes].filter(n=>n!==b);};
  const quita=e=>{if(e)e.classList.add('ajNo');};
  const G=[];const grupo=(t,F)=>{F=F.filter(Boolean);if(F.length)G.push([t,F]);};

  // --- piezas ---
  const av=porB('Avisos en el móvil');if(av)usadas.add(av);
  const caja=id=>{const e=$(id);return e?e.closest('div[style*="border-top"]'):null;};
  let rios=null,nieve=null,finde=null;
  if(nat&&av){
    const cR=document.createElement('div'),ra=av.querySelector('#raRios'),tst=av.querySelector('#ajTest');
    if(ra){quita(ra.querySelector(':scope>b'));cR.appendChild(ra);}
    else ['ajAma','ajRoj','ajSub'].forEach(id=>{const i=$(id);if(i&&i.closest('.st'))cR.appendChild(i.closest('.st'));});
    if(tst)cR.appendChild(tst.closest('.row'));
    if(!RIOS_SRV())cR.insertAdjacentHTML('afterbegin','<div class="note">Con esta versión de la app solo avisa el Arga en Burlada, y este interruptor apaga también la nieve, el finde y las carreteras. Actualiza la app para elegir los ríos.</div>');
    rios=['rios','rio','Crecidas de los ríos',()=>!CFG.avisos?'Desactivado':RIOS_SRV()?(nombresRios().join(', ')||'Desactivado'):'El Arga en Burlada',
      ()=>!!CFG.avisos&&(!RIOS_SRV()||nombresRios().length>0),
      v=>{if(!RIOS_SRV()){CFG.avisos=v;cfgSave();return;}
        if(v)despierta('rios');const T=cajas('ra');
        if(v){const g=nombresRios().length?null:((CFG.riosG||[]).length?CFG.riosG:['arga']);if(g)T.forEach(c=>c.checked=g.includes(c.dataset.ra));}
        else{CFG.riosG=T.filter(c=>c.checked).map(c=>c.dataset.ra);T.forEach(c=>c.checked=false);}
        CFG.rios=T.filter(c=>c.checked).map(c=>c.dataset.ra);cfgSave();mandaRios();},[cR]];
    const sn=$('ajSnow');if(sn){sn.style.display='';const cS=document.createElement('div');cS.innerHTML='<div class="note">Te avisa la víspera si se espera nieve en los puertos que marques.</div>';cS.appendChild(sn);
      nieve=['nieve','nieve','Nieve en puertos',()=>CFG.avisos&&(CFG.snow||[]).length?n1(CFG.snow.length,'puerto marcado','puertos marcados'):'Desactivado',()=>!!CFG.avisos&&(CFG.snow||[]).length>0,
        v=>{if(v){despierta('nieve');if(!(CFG.snow||[]).length)CFG.snow=CFG.snowG||[];if(!CFG.snow.length){abre('nieve',true);try{toast('Marca los puertos que quieras');}catch(e){}}}
          else{CFG.snowG=CFG.snow;CFG.snow=[];}cfgSave();marcaNieve();},[cS]];}
    if($('ajFinde')){const d=caja('ajFinde'),nt=d&&d.querySelector('.note');
      finde=['finde','monte','Buen finde para el monte',()=>CFG.avisos&&CFG.finde?'Los jueves por la tarde':'Desactivado',()=>!!(CFG.avisos&&CFG.finde),v=>{if(v)despierta('finde');CFG.finde=v;cfgSave();},nt?[nt]:null];}
  }
  // interruptor que ya existe como casilla dentro de su tarjeta
  const casilla=(id,k,ic,t,sub,c)=>{const e=$(id);if(!c)return null;const B=dentro(c);if(!e)return nat?[k,ic,t,()=>'Necesita la app actualizada',null,null,B]:null;
    const l=e.closest('label');quita(l);return [k,ic,t,()=>e.checked?sub():'Desactivado',()=>e.checked,v=>cambia(e,v),B];};
  const val=(id,d)=>{const e=$(id);return e?+e.value:d;};
  let llu=casilla('llOn','lluvia','lluvia','Lluvia',()=>$('llA')?`Hasta ${val('llA',30)} minutos antes`:'Media hora antes',$('ajLl'));
  if(!llu&&$('ajLl'))llu=['lluvia','lluvia','Lluvia',()=>'Te decimos cuántos minutos faltan',null,null,dentro($('ajLl'))];
  const vie=casilla('viOn','viento','viento','Viento',()=>`Rachas de ${val('viK',60)} km/h o más`,$('ajVi'));
  let tie=null;const TI=['tiHeOn','tiCaOn','tiNiOn'],TN=['Helada','Calor','Niebla'];
  if($('ajTi')){const B=dentro($('ajTi')),on=()=>TI.map(i=>!!($(i)&&$(i).checked));
    if($('tiHeOn'))tie=['tiempo','temp','Helada, calor y niebla',()=>TN.filter((_,i)=>on()[i]).join(', ')||'Desactivado',()=>on().some(Boolean),
      v=>{const g=v?((CFG.tiempoG||[]).some(Boolean)?CFG.tiempoG:[true,true,true]):[false,false,false];if(!v)CFG.tiempoG=on();TI.forEach((id,i)=>{if($(id).checked!==!!g[i])cambia($(id),!!g[i]);});cfgSave();if(v)abre('tiempo',true);},B];
    else if(nat)tie=['tiempo','temp','Helada, calor y niebla',()=>'Necesita la app actualizada',null,null,B];}
  grupo(nat?'Avisos del tiempo y los ríos':'Avisos',[rios,llu,vie,tie,nieve]);

  let sis=null;const cs=porB('Aviso de terremotos');if(cs){const B=dentro(cs);B.forEach(n=>{if(n.classList&&n.classList.contains('seg'))quita(n);});
    if(nat)sis=['sismo','sismo','Terremotos',()=>CFG.sismo!==false?'Desde magnitud '+String(+CFG.sismoM||2.5).replace('.',','):'Desactivado',()=>CFG.sismo!==false,v=>{CFG.sismo=v;cfgSave();},B];}
  let P1=null,P2=null;const pc=$('puCard');
  if(pc){usadas.add(pc);const c1=pc.querySelector('[data-pu="desaparecidos"]'),c2=pc.querySelector('[data-pu="avisos"]');
    const fila=(c,k,ic,t,sub,extra)=>{const l=c.closest('label'),nt=l.querySelector('.note'),d=document.createElement('div');quita(l);d.append(nt||'',l,...extra);
      return [k,ic,t,()=>c.checked?sub:'Desactivado',()=>c.checked,v=>cambia(c,v),[d]];};
    if(c1)P1=fila(c1,'desap','lupa','Desaparecidos en Navarra','Personas y animales',[]);
    if(c2)P2=fila(c2,'bna','mega','Avisos de BasatiNA','Muy pocos: novedades grandes',[...pc.children].filter(x=>x.classList.contains('row')||(x.classList.contains('note')&&/Firebase/.test(x.textContent))));
    // un tema nuevo que se añada en push.js y no esté arriba, para que no se pierda
    if(!c1&&!c2&&nat)P1=['push','campana','Avisos al momento',()=>'Necesita la app actualizada',null,null,[...pc.children].slice(1)];}
  grupo('Avisos importantes',[sis,P1,P2]);

  const cd=porB('Dato del día'),dato=casilla('ajDato','dato','libro','Dato del día',()=>`Cada mañana, a las ${val('ajDatoH',9)}:00`.replace('Cada mañana, a las',val('ajDatoH',9)>12?'Cada tarde, a las':'Cada mañana, a las'),cd);if(cd)usadas.add(cd);
  const nr=()=>(CFG.roads||[]).length;
  grupo('Para el día a día',[finde,dato,['vias','carretera','Mis carreteras',()=>nr()?CFG.roads.slice(0,4).join(', ')+(nr()>4?'…':''):'Se eligen en Mi Espacio',null,null,()=>showTab('mivias')]]);

  // --- cómo se ve ---
  const ca=$('aitCard');if(ca)usadas.add(ca);
  const as=porB('Aspecto'),segT=as&&as.querySelector('[data-k="tema"]')&&as.querySelector('[data-k="tema"]').closest('.seg'),segI=as&&as.querySelector('[data-k="iconos"]')&&as.querySelector('[data-k="iconos"]').closest('.seg');if(as)usadas.add(as);
  const le=porB('Tamaño de letra');const bv=$('bvOn');
  if($('ajBv'))usadas.add($('ajBv'));
  if(segI&&!CFG.iconos){const b=segI.querySelector('[data-v="pro"]');if(b)b.classList.add('on');}   // de serie, los profesionales
  const TEM={bna:'BasatiNA (nuevo)',alegre:'Alegre',claro:'Claro',oscuro:'Oscuro',auto:'Como el móvil'};
  grupo('Cómo se ve la app',[
    window.bnAitona&&ca?['aitona','persona','Modo Aitona eta Amonak',()=>'Más grande y más sencillo',()=>window.bnAitona.on(),v=>{window.bnAitona.pon(v);},[...ca.querySelectorAll(':scope>.note')]]:null,
    le&&nat?['letra','letra','Tamaño de letra',null,null,null,dentro(le),1]:(le&&usadas.add(le),null),
    segT?['aspecto','paleta','Aspecto',()=>TEM[CFG.tema]||'',null,null,[segT]]:null,
    segI?['iconos','iconos','Iconos del menú',null,null,null,[segI],1]:null,
    bv?['bienv','corazon','Bienvenida a Navarra',()=>'Un saludo al volver a casa',()=>bv.checked,v=>cambia(bv,v),[$('ajBv').querySelector('.note')].filter(Boolean)]:null]);
  const mu=$('muCard');if(mu)grupo('Mis datos',[['copia','copia','Copia de mis datos',()=>'Para cambiar de móvil sin perder nada',null,null,dentro(mu)]]);
  if(typeof APP!=='undefined'&&APP&&window.AndroidNet&&window.AndroidNet.updateWeb&&typeof checkUpdate==='function')
    grupo('La app',[['upd','nuevo','Buscar nueva versión',()=>'La app se actualiza sola; esto la pone ya',null,null,()=>checkUpdate(true)]]);
  // lo que añada otro archivo y no esté aquí colocado
  const cu=c=>/Noticia curiosa/.test(c.textContent.slice(0,40));
  grupo('Otros',tarj.filter(c=>!usadas.has(c)&&c.classList.contains('card')&&c.id!=='awCard'&&c.id!=='ajUpd'&&!cu(c)).map((c,i)=>{const b=c.querySelector('b');return b?['otro'+i,'campana',b.textContent.replace(/^[^\p{L}\p{N}]+/u,''),null,null,null,[...c.childNodes].filter(n=>n!==b)]:null;}));

  // --- pintar ---
  FILAS=[];
  G.forEach(([t,F])=>{const h=document.createElement('h2');h.className='ajG';h.textContent=t;const C=document.createElement('div');C.className='ajC';F.forEach(f=>C.appendChild(fila(f)));N.append(h,C);if(F.includes(llu))C.id='ajCav';});
  if(!nat){const n=document.createElement('div');n.id='ajWeb';n.className='ajF';n.innerHTML='<div class="ajB ver" style="padding-top:12px"><div class="note">Los avisos de ríos, viento, terremotos y demás llegan con la app de Android.</div></div>';const c=$('ajCav');if(c)c.appendChild(n);
    // «Más avisos en este móvil» (avisos-iphone.js) llega un poco después
    const mas=()=>{const a=O.querySelector('#awCard');if(!a||!c)return;const w=$('ajWeb');if(w)w.remove();const b=a.querySelector(':scope>b');if(b)b.classList.add('ajNo');a.classList.remove('card');
      c.appendChild(fila(['masav','campana','Más avisos en este móvil',()=>'Ríos, viento, helada, desaparecidos…',null,null,[a]]));pon();};
    new MutationObserver(mas).observe(O,{childList:true,subtree:true});mas();}
  pon();}

function fila([k,ic,t,sub,on,set,cu,fijo]){const d=document.createElement('div');d.className='ajF';d.dataset.f=k;
  const ir=typeof cu==='function',ab=!ir&&!fijo&&cu&&cu.length;
  d.innerHTML=`<div class="ajR${ir||ab?' fl':''}"><${ir||ab?'button type="button"':'div'} class="ajA"><span class="ajIc">${svg(ic)}</span><span class="ajX"><b>${E(t)}</b>${sub?'<small></small>':''}</span>${ir||ab?'<span class="ajFl" aria-hidden="true">›</span>':''}</${ir||ab?'button':'div'}>${on?`<button type="button" class="ajS" role="switch" aria-label="${E(t)}"></button>`:''}</div>`;
  if(!ir&&cu&&cu.length){const b=document.createElement('div');b.className='ajB'+(fijo?' ver':'');b.append(...cu);d.appendChild(b);}
  const A=d.querySelector('.ajA');if(ir)A.onclick=cu;else if(ab){A.onclick=()=>abre(k);d.classList.toggle('on',ABI.has(k));A.setAttribute('aria-expanded',ABI.has(k));}
  const S=d.querySelector('.ajS');if(S)S.onclick=()=>{set(!on());pon();};
  FILAS.push({d,sub,on,S});return d;}
function abre(k,v){const d=document.querySelector(`#ajN .ajF[data-f="${k}"]`);if(!d)return;const o=v===undefined?!d.classList.contains('on'):v;d.classList.toggle('on',o);o?ABI.add(k):ABI.delete(k);const a=d.querySelector('.ajA');if(a)a.setAttribute('aria-expanded',o);}
// pone al día interruptores y resúmenes
const titulo=()=>{try{if(typeof BNTAB!=='undefined'&&BNTAB==='ajustes'&&window.cfRepinta)cfRepinta();}catch(e){}};   // cfgSave vuelve a pintar la cabecera con el título viejo
function pon(){titulo();FILAS.forEach(f=>{if(f.S)f.S.setAttribute('aria-checked',f.on()?'true':'false');if(f.sub){const s=f.d.querySelector('.ajA small'),t=f.sub();if(s.dataset.t!==t){s.dataset.t=t;s.textContent=t;}}});}
// al cambiar algo dentro de una fila. Marcar un río o un puerto con los avisos apagados, los enciende (solo ese)
const caj=$('ajBody');
caj.addEventListener('change',e=>{const x=e.target;if(!CFG.avisos&&x.checked&&x.matches&&(x.matches('[data-ra]')&&RIOS_SRV()||x.closest('#ajSnow'))){despierta(x.matches('[data-ra]')?'rios':'nieve');cfgSave();if(x.matches('[data-ra]'))mandaRios();}setTimeout(pon,0);});
caj.addEventListener('input',()=>setTimeout(pon,0));

const _r=ajustesRender;window.ajustesRender=ajustesRender=function(){const r=_r.apply(this,arguments);try{monta();}catch(e){console.log('ajustes-grupos',e);const o=$('ajOrig'),b=$('ajBody'),n=$('ajN');if(n)n.remove();if(o){[...o.children].forEach(c=>b.appendChild(c));o.remove();}}return r;};

try{const T={
 'Avisos del tiempo y los ríos':['Eguraldiaren eta ibaien abisuak','Weather and river alerts','Alertes météo et rivières'],'Avisos importantes':['Abisu garrantzitsuak','Important alerts','Alertes importantes'],'Avisos':['Abisuak','Alerts','Alertes'],
 'Para el día a día':['Egunerokorako','Day to day','Au quotidien'],'Cómo se ve la app':['Aplikazioaren itxura','How the app looks','Apparence de l’app'],'Mis datos':['Nire datuak','My data','Mes données'],'La app':['Aplikazioa','The app','L’app'],'Otros':['Besteak','Other','Autres'],
 'Crecidas de los ríos':['Ibaien uraldiak','River floods','Crues des rivières'],'Lluvia':['Euria','Rain','Pluie'],'Viento':['Haizea','Wind','Vent'],'Helada, calor y niebla':['Izotza, beroa eta lainoa','Frost, heat and fog','Gel, chaleur et brouillard'],'Nieve en puertos':['Elurra mendateetan','Snow on mountain passes','Neige aux cols'],
 'Terremotos':['Lurrikarak','Earthquakes','Séismes'],'Avisos de BasatiNA':['BasatiNAren abisuak','BasatiNA alerts','Alertes de BasatiNA'],'Buen finde para el monte':['Mendirako asteburu ona','Good weekend for the hills','Bon week-end pour la montagne'],'Dato del día':['Eguneko datua','Fact of the day','L’info du jour'],
 'Buscar nueva versión':['Bilatu bertsio berria','Check for a new version','Chercher une nouvelle version'],'Desactivado':['Desaktibatuta','Off','Désactivé'],'El Arga en Burlada':['Arga Burlatan','The Arga at Burlada','L’Arga à Burlada'],'Los jueves por la tarde':['Ostegun arratsaldeetan','Thursday afternoons','Le jeudi après-midi'],
 'Media hora antes':['Ordu erdi lehenago','Half an hour ahead','Une demi-heure avant'],'Personas y animales':['Pertsonak eta animaliak','People and animals','Personnes et animaux'],'Muy pocos: novedades grandes':['Oso gutxi: berrikuntza handiak','Very few: big news only','Très peu : grandes nouveautés'],
 'Se eligen en Mi Espacio':['Nire Txokoan aukeratzen dira','Chosen in My Space','À choisir dans Mon espace'],'Más grande y más sencillo':['Handiagoa eta errazagoa','Bigger and simpler','Plus grand et plus simple'],'Un saludo al volver a casa':['Agur bat etxera itzultzean','A greeting when you come home','Un petit mot en rentrant'],
 'Para cambiar de móvil sin perder nada':['Mugikorra aldatzeko, ezer galdu gabe','Change phones without losing anything','Changer de téléphone sans rien perdre'],'La app se actualiza sola; esto la pone ya':['Aplikazioa bere kabuz eguneratzen da; honekin, orain','The app updates itself; this does it now','L’app se met à jour seule ; ici, tout de suite'],
 'Avisos, letra, aspecto y tus datos':['Abisuak, letra, itxura eta zure datuak','Alerts, text, look and your data','Alertes, texte, apparence et tes données']};
 Object.entries(T).forEach(([k,[eu,en,fr]])=>{[['eu',eu],['en',en],['fr',fr]].forEach(([l,v])=>{if(I18N[l]&&!(k in I18N[l]))I18N[l][k]=v;});});}catch(e){}
})();
