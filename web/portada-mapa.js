/* =====================================================================
   🗺️ MAPA DEL TIEMPO DE LA PORTADA: FIJO Y CON BOTÓN DE AMPLIAR (30 nov. 2026, lo pidió Pedro) — se carga el último
   - En pequeño, el mapa se queda quieto: arrastrar el dedo encima sube y baja la pantalla, no mueve el mapa.
     Tocar un pueblo o un río sigue abriendo lo suyo. (El de «Hoy», «Lluvia», «Viento» y «Ríos» ya era quieto;
     el del «Radar» se movía y ahora también se queda quieto.)
   - Con el botón ⛶ (esquina de abajo a la derecha) se abre a pantalla completa, con sus pestañas:
       · Hoy, Lluvia, Viento y Ríos: el mapa ocupa todo el alto; se agranda y se reduce con dos dedos
         (desde el 1 dic. 2026, sin botones ＋/－) y se recorre arrastrando con un dedo.
       · Radar: se mueve y se acerca con los dedos, como en la pantalla del radar.
   - «✕ Cerrar» o el «atrás» del móvil lo devuelven a su sitio.
   ===================================================================== */
(function(){
const $=id=>document.getElementById(id);
const mw=$('mtWrap'),mtc=$('mtc');if(!mw||!mtc||typeof mtDraw!=='function'||typeof NB==='undefined')return;
const css=document.createElement('style');css.textContent=`
.ptAmp{position:absolute;right:8px;bottom:8px;z-index:6;width:44px;height:44px;border-radius:50%;border:0;background:#fff;box-shadow:0 2px 8px rgba(0,0,0,.3);font-size:20px;line-height:44px;padding:0;cursor:pointer;color:#2f4a2a}
#ptBox{position:fixed;inset:0;z-index:99990;background:#0b1118;display:flex;flex-direction:column}
#ptBox .ptCab{display:flex;align-items:center;gap:8px;padding:10px 12px;padding-top:max(10px,env(safe-area-inset-top));background:#fff;box-shadow:0 2px 8px rgba(0,0,0,.15)}
#ptBox .ptCab b{flex:1;font-size:16px;color:#1d1d1d}
#ptBox .ptZona{flex:1;overflow:auto;position:relative;-webkit-overflow-scrolling:touch;touch-action:pan-x pan-y}
#ptBox #mtWrap{border-radius:0!important;margin:0 auto}
#ptBox #mtc{border-radius:0!important;touch-action:pan-x pan-y!important}
#ptBox .ptAmp{display:none}
#ptBox #mtBar{position:fixed!important;top:calc(max(10px,env(safe-area-inset-top)) + 58px)!important;left:6px!important;right:6px!important;z-index:7}
#ptBox #mtLeg{position:fixed!important;bottom:10px!important;left:8px!important;right:8px!important;z-index:7}`;
document.head.appendChild(css);

/* ---------- en pequeño, el radar de la portada también quieto ---------- */
function radarQuieto(){const cv=$('mtr');if(!cv||cv.dataset.pt)return;cv.dataset.pt='1';const w=cv.parentElement;
  let x0=0,y0=0,mov=false;const fijo=()=>!ABIERTO;
  cv.style.touchAction='pan-y';
  w.addEventListener('pointerdown',e=>{if(e.target===cv){x0=e.clientX;y0=e.clientY;mov=false;}},true);
  w.addEventListener('pointermove',e=>{if(e.target!==cv||!fijo())return;if(Math.abs(e.clientX-x0)+Math.abs(e.clientY-y0)>8)mov=true;e.stopPropagation();},true);
  w.addEventListener('pointerup',e=>{if(e.target!==cv||!fijo()||!mov)return;e.stopPropagation();cv.dispatchEvent(new PointerEvent('pointercancel',{pointerId:e.pointerId}));},true);
  w.addEventListener('wheel',e=>{if(e.target===cv&&fijo())e.stopPropagation();},true);}
radarQuieto();setTimeout(radarQuieto,1500);

/* ---------- botón ⛶ y pantalla completa ---------- */
const b=document.createElement('button');b.className='ptAmp';b.type='button';b.textContent='⛶';b.setAttribute('aria-label','Ampliar el mapa');
b.onclick=e=>{e.stopPropagation();abrir();};mw.appendChild(b);
let ABIERTO=null,F=1;
const aspecto=()=>((NB.e-NB.w)*Math.cos(42.6*Math.PI/180))/(NB.n-NB.s);   // ancho / alto del mapa de Navarra
function ajusta(mantener){if(!ABIERTO)return;const z=ABIERTO.zona,zw=z.clientWidth,zh=z.clientHeight;
  const radar=typeof MTL!=='undefined'&&MTL==='radar';
  // centro que se está viendo, para no perderlo al acercar o alejar
  const cx=(z.scrollLeft+zw/2)/Math.max(1,z.scrollWidth),cy=(z.scrollTop+zh/2)/Math.max(1,z.scrollHeight);
  const rr=$('mtr');if(rr)rr.style.touchAction=radar?'none':'pan-y';
  if(radar){mw.style.width=zw+'px';const r=$('mtr');if(r){r.dataset.h=zh;const M=window.MTR_M;if(M){M.draw();M.base&&M.base();}}}
  else{const base=Math.max(zw,Math.round(zh*aspecto())),c=$('mtc');mw.style.width=Math.round(base*F)+'px';
    // muy grande, el lienzo no puede tener toda la nitidez del móvil (se quedaría sin memoria): tope de ~3000 puntos de ancho (así se dibuja más rápido)
    if(c)c.dataset.dpr=Math.max(1,Math.min(2.5,3000/(base*F))).toFixed(2);mtDraw();}
  if(mantener==='nada'){}
  else if(mantener){z.scrollLeft=cx*z.scrollWidth-zw/2;z.scrollTop=cy*z.scrollHeight-zh/2;}
  else{z.scrollLeft=(z.scrollWidth-zw)/2;z.scrollTop=(z.scrollHeight-zh)/2;}
}
// 1 dic. 2026 (Pedro): sin botones ＋/－: se agranda y se reduce con dos dedos sobre el mapa (de ×1 a ×4).
// Para que vaya fluido, mientras se pellizca NO se vuelve a dibujar nada: solo se «amplía la foto» con la tarjeta
// gráfica (transform: scale), que no cuesta. Al soltar los dedos se dibuja una sola vez, nítida, a ese tamaño.
function pellizco(z){let d0=0,F0=1,mx=0,my=0,ox=0,oy=0,s=1,act=false,raf=0;
  const dist=t=>Math.hypot(t[0].clientX-t[1].clientX,t[0].clientY-t[1].clientY);
  const radar=()=>typeof MTL!=='undefined'&&MTL==='radar';
  const ini=e=>{if(e.touches.length!==2||radar())return;act=true;d0=dist(e.touches);F0=F;s=1;const r=z.getBoundingClientRect();
    mx=(e.touches[0].clientX+e.touches[1].clientX)/2-r.left;my=(e.touches[0].clientY+e.touches[1].clientY)/2-r.top;
    // punto del mapa (dentro de mtWrap) que queda entre los dedos: se amplía desde ahí, así no se escapa
    ox=z.scrollLeft+mx-mw.offsetLeft;oy=z.scrollTop+my-mw.offsetTop;
    mw.style.transformOrigin=ox+'px '+oy+'px';mw.style.willChange='transform';e.preventDefault();};
  const mov=e=>{if(!act||e.touches.length!==2)return;e.preventDefault();
    s=Math.max(1/F0,Math.min(4/F0,dist(e.touches)/d0));cancelAnimationFrame(raf);raf=requestAnimationFrame(()=>{mw.style.transform='scale('+s+')';});};
  const fin=e=>{if(!act||e.touches.length>=2)return;act=false;cancelAnimationFrame(raf);
    const Fn=Math.max(1,Math.min(4,F0*s));const k=Fn/F0;mw.style.transform='';mw.style.willChange='';F=Fn;
    // se dibuja una vez al nuevo tamaño y se coloca para que lo que había entre los dedos siga ahí
    ajusta('nada');z.scrollLeft=ox*k+mw.offsetLeft-mx;z.scrollTop=oy*k+mw.offsetTop-my;};
  z.addEventListener('touchstart',ini,{passive:false});z.addEventListener('touchmove',mov,{passive:false});z.addEventListener('touchend',fin);z.addEventListener('touchcancel',fin);
  return ()=>{mw.style.transform='';z.removeEventListener('touchstart',ini);z.removeEventListener('touchmove',mov);z.removeEventListener('touchend',fin);z.removeEventListener('touchcancel',fin);};}
function abrir(){if(ABIERTO)return;F=1;
  const sitio=document.createComment('mapa portada');mw.before(sitio);
  const box=document.createElement('div');box.id='ptBox';
  box.innerHTML=`<div class="ptCab"><b>Mapa del tiempo</b><button class="btn pri" type="button">✕ Cerrar</button></div><div class="ptZona"></div>`;
  document.body.appendChild(box);const zona=box.querySelector('.ptZona');zona.appendChild(mw);
  // la barra de «pasar las horas» de la lluvia (horas-mapa.js) va con el mapa
  const mh=$('mhBar'),sitioH=document.createComment('horas');if(mh){mh.before(sitioH);box.appendChild(mh);}
  const cerrarB=box.querySelector('.ptCab button');
  const r=$('mtr'),h0=r?r.dataset.h:undefined,w0=mw.style.width;
  document.documentElement.style.overflow='hidden';
  const tabs=()=>setTimeout(()=>ajusta(false),60);
  mw.querySelectorAll('.mtb').forEach(x=>x.addEventListener('click',tabs));
  const rs=()=>ajusta(true);window.addEventListener('resize',rs);
  const pinza=pellizco(zona);
  ABIERTO={zona,cerrar(){pinza();window.removeEventListener('resize',rs);mw.querySelectorAll('.mtb').forEach(x=>x.removeEventListener('click',tabs));
    sitio.replaceWith(mw);if(mh)sitioH.replaceWith(mh);delete mtc.dataset.dpr;box.remove();if(r)r.style.touchAction='pan-y';mw.style.width=w0;if(r){if(h0===undefined)delete r.dataset.h;else r.dataset.h=h0;}
    document.documentElement.style.overflow='';ABIERTO=null;setTimeout(()=>{mtDraw();const M=window.MTR_M;if(M){M.draw();M.base&&M.base();}},40);}};
  cerrarB.onclick=()=>ABIERTO&&ABIERTO.cerrar();
  setTimeout(()=>ajusta(false),40);}
window.ptMapaAbrir=abrir;
// el «atrás» del móvil y el cambio de pantalla lo cierran
const _at=window.basatinaAtras;if(typeof _at==='function')window.basatinaAtras=function(){if(ABIERTO){ABIERTO.cerrar();return true;}return _at.apply(this,arguments);};
const _st=showTab;showTab=function(){if(ABIERTO)ABIERTO.cerrar();return _st.apply(this,arguments);};
})();
