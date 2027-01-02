/* =====================================================================
   🛟 RESERVA DEL RADAR (2 ene. 2027, Pedro: «una principal y dos de reserva»)
   1. RainViewer, como siempre. 2. Si no contesta o va con más de una hora de retraso: radar de Kapildui, directo de Euskalmet
   (eusLoad, index.html; solo en la app, el navegador no puede). 3. Las mismas imágenes guardadas en el servidor de casa:
   «rutas_casa»/radar/radar-kapildui.json (raspberry/reserva/espejo.py). Más de 100 minutos de retraso no vale.
   Kapildui usa otros colores y no ve el extremo este (Roncal y Salazar): se dice en pantalla y se cambia la leyenda.
   La previsión de 4 horas (radar-central.js) se sigue viendo detrás. Se carga después de radar-central.js y radar-viva.js.
   ===================================================================== */
(function(){
if(typeof rdLoad!=='function'||typeof eusDraw!=='function')return;
const $=i=>document.getElementById(i),MAX=100*60,ya=()=>Date.now()/1000,hm=t=>new Date(t*1000).toTimeString().slice(0,5);
const LE=[['#73ff20','0,1',1],['#00aa00','0,3'],['#00ffff','0,5',1],['#00aaff','1',1],['#0055ff','1,5'],['#3030c0','2–3'],['#7a2fd0','3–5'],['#e02020','7–10'],['#ff9020','10+',1]];
const st=document.createElement('style');st.textContent=`.rkB{display:none}body.rk .rkB{display:block}body.rk .rdBar:not(.rkL),body.rk .rdBarT:not(.rkT){display:none}body.rk #mtrLey{display:none!important}
.rkA{border-radius:12px;background:#fff3cd;color:#4a3b00;padding:9px 11px;font-size:13.5px;line-height:1.35;margin-bottom:8px}`;document.head.appendChild(st);
const w=$('rdWrap')||($('rdc')&&$('rdc').parentElement);if(!w)return;
w.insertAdjacentHTML('beforebegin','<div class="rkA" id="rkA" style="display:none"></div>');
w.insertAdjacentHTML('afterend',`<div class="rkB"><div class="rdBar rkL">${LE.map(l=>`<span style="background:${l[0]};color:${l[2]?'#06121d;text-shadow:none':'#fff'}">${l[1]}</span>`).join('')}</div><div class="rdBarT rkT"><span>mm/h · débil</span><span>moderada</span><span>fuerte</span></div></div>`);
function aviso(t,k){document.body.classList.toggle('rk',!!k);const a=$('rkA');a.style.display=t?'':'none';a.textContent=t||'';}
async function casa(){try{let b=String(await Promise.race([keyGet('rutas_casa'),new Promise(r=>setTimeout(r,1500))]).catch(()=>'')||'').trim().replace(/\/+$/,'');if(!b.startsWith('https://'))b='https://basatina-rutas.tail90d42d.ts.net';
    const r=await fetch(b+'/radar/radar-kapildui.json?t='+Math.floor(Date.now()/120000),{signal:AbortSignal.timeout(8000)});if(!r.ok)return [];
    return (await r.json()).f.filter(x=>/^rk-\d{12}\.png$/.test(x[1])).map(x=>({time:x[0],src:b+'/radar/'+x[1]}));}catch(e){return [];}}
const vale=L=>L&&L.length&&ya()-L[L.length-1].time<MAX?L:null;
// eusLoad espera lo que tarde Euskalmet: aquí, 9 segundos como mucho
const eus=()=>Promise.race([Promise.resolve(eusLoad()).catch(()=>[]),new Promise(r=>setTimeout(()=>r([]),9000))]);
const _l=rdLoad;
rdLoad=async function(){await _l.apply(this,arguments);
  const P=RDF.filter(f=>!f.nc&&!f.ek),u=P[P.length-1];if(u&&ya()-u.time<3600){if(RDF.some(f=>f.ek)){RDF=RDF.filter(f=>!f.ek);RDI=RDF.indexOf(u);const s=$('rdT');if(s){s.max=RDF.length-1;s.value=RDI;}if(RDM)rdShow();}aviso('');return;}
  let de='directo de Euskalmet',K=vale(typeof APP!=='undefined'&&APP?await eus():[]);if(!K){K=vale(await casa());de='guardado en el servidor de BasatiNA';}
  if(!K){const F=u?'El radar general va con retraso: la última imagen es de las '+hm(u.time)+'.':'El radar de lluvia no contesta ahora. Prueba en unos minutos.';aviso('⚠️ '+F);return;}
  const z=K[K.length-1].time;RDF=K.map(f=>({time:f.time,ek:f})).concat(RDF.filter(f=>f.nc&&f.time>z));
  const s=$('rdT');RDI=K.length-1;if(s){s.max=RDF.length-1;s.value=RDI;}
  aviso(`🛟 El radar general ${u?'va con retraso':'no contesta'}. Se ve el de Kapildui (Euskalmet), ${de}, de las ${hm(z)}. No llega al extremo este de Navarra (Roncal y Salazar): ahí, que no haya color no quiere decir que no llueva.`,1);
  if(RDM){rdShow();RDM.draw();}try{if(MTL==='radar')mtDraw();}catch(e){}};
const _p=rdPaint;
rdPaint=function(x,P,b,path,cache,redraw){const f=path&&path.ek?path:null;if(f)return eusDraw(x,P,f.ek,redraw);if(!path)return;return _p.apply(this,arguments);};
})();
