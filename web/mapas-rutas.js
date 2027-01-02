/* =====================================================================
   🗺️ PLANOS DE RUTA MEJORES (5 dic. 2026) — se carga justo después de ampliacion.js
   Los mapas de las rutas (Escapadas, Mis rutas y NA Pedalea) pasan de pedir una imagen entera al IGN cada vez
   que se mueven (WMS, 1-3 s y borrosa al ampliar) a teselas (WMTS) que salen del servidor de casa y de la
   memoria del móvil, como el mapa base:
     · 🥾 Topo: el Mapa Topográfico Nacional 1:25.000 (curvas de nivel, caminos, fuentes, bordas…).
     · 🛰️ Satélite: ortofoto PNOA.   · 🏙️ Mapa: el mapa base del IGN.
     · ⛰️ Relieve: sombreado del terreno calculado en el móvil (alturas abiertas de AWS, ~30 m) encima del fondo,
       para ver de un vistazo valles, collados y laderas. Se enciende y apaga; el móvil recuerda lo elegido.
   window.bnFondo(M, fondo, relieve) pone un fondo en un NavMap; window.bnFondoChips(M, canvasId) añade los botones.
   ===================================================================== */
(function(){
const $=id=>document.getElementById(id);
const DEM=(z,x,y)=>`https://s3.amazonaws.com/elevation-tiles-prod/terrarium/${z}/${x}/${y}.png`;
const HC=new Map();let HFAIL=0;
// cada tesela de alturas → luces y sombras (sol al noroeste); más suave que el del radar porque va sobre mapas con texto
function hillTile(z,X,Y,redraw){const k=z+'/'+X+'/'+Y;let h=HC.get(k);if(h)return h;h={ok:false};HC.set(k,h);if(HC.size>300)HC.delete(HC.keys().next().value);
  const im=new Image();im.crossOrigin='anonymous';
  im.onload=()=>{try{const c=document.createElement('canvas');c.width=c.height=256;const g=c.getContext('2d',{willReadFrequently:true});g.drawImage(im,0,0);
      const d=g.getImageData(0,0,256,256).data,E=new Float32Array(65536);for(let i=0;i<65536;i++)E[i]=d[i*4]*256+d[i*4+1]+d[i*4+2]/256-32768;
      const n=2**z,lat=Math.atan(Math.sinh(Math.PI*(1-2*(Y+.5)/n))),cell=156543.03*Math.cos(lat)/n,ex=z<=9?2.6:z<=11?1.9:z<=13?1.5:1.3;
      const azm=(360-315+90)*Math.PI/180,al=40*Math.PI/180,sa=Math.sin(al),ca=Math.cos(al),o=g.createImageData(256,256),q=o.data,
        e=(x,y)=>E[Math.max(0,Math.min(255,y))*256+Math.max(0,Math.min(255,x))];
      for(let y=0;y<256;y++)for(let x=0;x<256;x++){
        const dx=((e(x+1,y-1)+2*e(x+1,y)+e(x+1,y+1))-(e(x-1,y-1)+2*e(x-1,y)+e(x-1,y+1)))/(8*cell)*ex,
              dy=((e(x-1,y+1)+2*e(x,y+1)+e(x+1,y+1))-(e(x-1,y-1)+2*e(x,y-1)+e(x+1,y-1)))/(8*cell)*ex;
        const sl=Math.atan(Math.hypot(dx,dy)),asp=Math.atan2(dy,-dx),f=(sa*Math.cos(sl)+ca*Math.sin(sl)*Math.cos(azm-asp))/sa-1,j=(y*256+x)*4;
        if(f<0){q[j]=20;q[j+1]=25;q[j+2]=45;q[j+3]=Math.min(170,-f*190);}else{q[j]=255;q[j+1]=250;q[j+2]=230;q[j+3]=Math.min(70,f*120);}}
      g.putImageData(o,0,0);h.c=c;h.ok=true;HFAIL=0;redraw&&redraw();}catch(err){HFAIL++;}};
  im.onerror=()=>{HFAIL++;setTimeout(()=>HC.delete(k),20000);};im.src=DEM(z,X,Y);return h;}
function relieve(x,P,b,redraw){if(HFAIL>8)return;const dpr=Math.min(2,window.devicePixelRatio||1);
  const z=Math.max(6,Math.min(14,Math.round(Math.log2(360*b.W*dpr*.6/(256*(b.e-b.w)))))),n=2**z;
  const tx=lo=>Math.floor((lo+180)/360*n),ty=la=>{const r=la*Math.PI/180;return Math.floor((1-Math.log(Math.tan(r)+1/Math.cos(r))/Math.PI)/2*n);};
  const lon=X=>X/n*360-180,lat=Y=>{const k=Math.PI-2*Math.PI*Y/n;return 180/Math.PI*Math.atan(.5*(Math.exp(k)-Math.exp(-k)));};
  const x0=tx(b.w),x1=tx(b.e),y0=ty(b.n),y1=ty(b.s);if((x1-x0+1)*(y1-y0+1)>60)return;
  x.save();x.globalCompositeOperation='multiply';x.globalAlpha=1;
  for(let X=x0;X<=x1;X++)for(let Y=y0;Y<=y1;Y++){const h=hillTile(z,X,Y,redraw);if(!h.ok)continue;const [ax,ay]=P(lat(Y),lon(X)),[bx,by]=P(lat(Y+1),lon(X+1)),r=Math.round;x.drawImage(h.c,r(ax),r(ay),r(bx)-r(ax),r(by)-r(ay));}
  x.globalCompositeOperation='screen';x.globalAlpha=.6;
  for(let X=x0;X<=x1;X++)for(let Y=y0;Y<=y1;Y++){const h=HC.get(z+'/'+X+'/'+Y);if(!h||!h.ok)continue;const [ax,ay]=P(lat(Y),lon(X)),[bx,by]=P(lat(Y+1),lon(X+1)),r=Math.round;x.drawImage(h.c,r(ax),r(ay),r(bx)-r(ax),r(by)-r(ay));}
  x.restore();}
window.bnRelieve=relieve;

/* ---------- preferencia y fondo ---------- */
const pref=()=>{try{return Object.assign({b:'topo',r:1},JSON.parse(localStorage.getItem('bnaFondoRuta')||'{}'));}catch(e){return {b:'topo',r:1};}};
const guarda=p=>{try{localStorage.setItem('bnaFondoRuta',JSON.stringify(p));}catch(e){}};
window.bnFondoPref=pref;
window.bnFondo=function(M,b,r){if(!M||!window.IGN_T)return false;const p=pref();b=b||p.b;r=r==null?p.r:r;
  M.wms=null;M.img=null;M.tile=b==='mapa'?IGN_T.base:IGN_T[b]||IGN_T.topo;M.tileFilter=b==='sat'?'contrast(1.05) saturate(1.1)':null;
  M.overTiles=r&&b!=='mapa'?relieve:null;M.fondo=b;M.rel=!!r;try{M.base();}catch(e){}return true;};
const CSS=document.createElement('style');CSS.textContent=`.bnFr{position:absolute;left:8px;top:8px;right:56px;display:flex;gap:4px;z-index:3;flex-wrap:wrap}
.bnFr button{padding:5px 9px;font-size:12px;border-radius:99px;box-shadow:0 1px 4px rgba(0,0,0,.25)}.bnFr button.on{background:#2e7d32;color:#fff;border-color:#2e7d32}`;
document.head.appendChild(CSS);
// botones sobre el mapa: Topo · Satélite · Mapa · ⛰️ (relieve)
window.bnFondoChips=function(M,id){const cv=$(id);if(!cv||!M)return;let w=cv.parentElement;
  if(getComputedStyle(w).position==='static'){const d=document.createElement('div');d.style.position='relative';cv.before(d);d.appendChild(cv);w=d;}
  const old=w.querySelector('.bnFr');if(old)old.remove();const p=pref(),bar=document.createElement('div');bar.className='bnFr';
  const pinta=()=>{bar.innerHTML=[['topo','🥾 Topo'],['sat','🛰️ Satélite'],['mapa','🏙️ Mapa']].map(([k,t])=>`<button class="btn${M.fondo===k?' on':''}" data-b="${k}">${t}</button>`).join('')+
    (M.fondo!=='mapa'?`<button class="btn${M.rel?' on':''}" data-r="1" title="Relieve">⛰️</button>`:'');
    bar.querySelectorAll('button').forEach(x=>x.onclick=e=>{e.stopPropagation();const q=pref();if(x.dataset.b)q.b=x.dataset.b;else q.r=q.r?0:1;guarda(q);bnFondo(M,q.b,q.r);pinta();});};
  w.appendChild(bar);bnFondo(M,p.b,p.r);pinta();};
})();
