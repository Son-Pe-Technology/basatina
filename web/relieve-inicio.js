/* =====================================================================
   ⛰️ MAPA DEL INICIO CON RELIEVE (8 dic. 2026, lo pidió Pedro: «que el mapa sea vista relieve, en 3D»)
   Encima del mapa del IGN se pintan las luces y sombras del terreno, con el sol al noroeste como en los mapas
   de relieve de toda la vida, para que el Pirineo, Urbasa, el Moncayo o las Bardenas se vean con volumen.
   - Alturas: teselas «Terrarium» de los datos abiertos de AWS (SRTM y otros, ~30 m), las mismas del tiempo en 3D
     y del radar. Se piden una sola vez (nivel 9: unas 12-16 teselas) y el sombreado se calcula en el móvil.
   - El sombreado se guarda ya calculado en un lienzo del tamaño del recuadro de Navarra (NB) y mtDraw (index.html)
     lo pinta justo después del mapa base: vale para todas las pestañas (Hoy, Lluvia, Horas, Radar, Viento, Ríos)
     y para el mapa ampliado.
   - Si las alturas no llegan (sin internet), el mapa sale como antes.
   ===================================================================== */
(function(){
if(typeof NB==='undefined')return;
const Z=9,DEM=(x,y)=>`https://s3.amazonaws.com/elevation-tiles-prod/terrarium/${Z}/${x}/${y}.png`;
const n=2**Z,tx=lo=>Math.floor((lo+180)/360*n),ty=la=>{const r=la*Math.PI/180;return Math.floor((1-Math.log(Math.tan(r)+1/Math.cos(r))/Math.PI)/2*n);};
const lon=X=>X/n*360-180,lat=Y=>{const k=Math.PI-2*Math.PI*Y/n;return 180/Math.PI*Math.atan(.5*(Math.exp(k)-Math.exp(-k)));};
const X0=tx(NB.w),X1=tx(NB.e),Y0=ty(NB.n),Y1=ty(NB.s),TOT=(X1-X0+1)*(Y1-Y0+1);
// lienzo final, en la misma proyección que el mapa del Inicio (grados de longitud y latitud lineales)
const CW=Math.round((X1-X0+1)*256*.9),CH=Math.round(CW*(NB.n-NB.s)/((NB.e-NB.w)*Math.cos(42.6*Math.PI/180)));
let LZ=null,listos=0,fallos=0,pedido=false;

function sombra(im,X,Y){const c=document.createElement('canvas');c.width=c.height=256;const g=c.getContext('2d',{willReadFrequently:true});g.drawImage(im,0,0);
  const d=g.getImageData(0,0,256,256).data,E=new Float32Array(65536);
  for(let i=0;i<65536;i++)E[i]=d[i*4]*256+d[i*4+1]+d[i*4+2]/256-32768;
  const la=Math.atan(Math.sinh(Math.PI*(1-2*(Y+.5)/n))),cell=156543.03*Math.cos(la)/n,ex=2.6;   // exageración para que se note el volumen
  const azm=(360-315+90)*Math.PI/180,al=40*Math.PI/180,sa=Math.sin(al),ca=Math.cos(al);
  const o=g.createImageData(256,256),q=o.data,e=(x,y)=>E[Math.max(0,Math.min(255,y))*256+Math.max(0,Math.min(255,x))];
  for(let y=0;y<256;y++)for(let x=0;x<256;x++){
    const dx=((e(x+1,y-1)+2*e(x+1,y)+e(x+1,y+1))-(e(x-1,y-1)+2*e(x-1,y)+e(x-1,y+1)))/(8*cell)*ex,
          dy=((e(x-1,y+1)+2*e(x,y+1)+e(x+1,y+1))-(e(x-1,y-1)+2*e(x,y-1)+e(x+1,y-1)))/(8*cell)*ex;
    const sl=Math.atan(Math.hypot(dx,dy)),asp=Math.atan2(dy,-dx);
    const v=sa*Math.cos(sl)+ca*Math.sin(sl)*Math.cos(azm-asp),f=v/sa-1,j=(y*256+x)*4;   // <0 sombra, >0 luz
    if(f<0){q[j]=20;q[j+1]=28;q[j+2]=48;q[j+3]=Math.min(140,-f*175);}
    else{q[j]=255;q[j+1]=248;q[j+2]=228;q[j+3]=Math.min(80,f*130);}}
  g.putImageData(o,0,0);return c;}

function pide(){if(pedido)return;pedido=true;
  LZ=document.createElement('canvas');LZ.width=CW;LZ.height=CH;const g=LZ.getContext('2d');
  const P=(la,lo)=>[CW*(lo-NB.w)/(NB.e-NB.w),CH*(NB.n-la)/(NB.n-NB.s)];
  for(let X=X0;X<=X1;X++)for(let Y=Y0;Y<=Y1;Y++){const im=new Image();im.crossOrigin='anonymous';
    im.onload=()=>{try{const c=sombra(im,X,Y),[ax,ay]=P(lat(Y),lon(X)),[bx,by]=P(lat(Y+1),lon(X+1));g.drawImage(c,ax,ay,bx-ax+.6,by-ay+.6);listos++;}catch(e){fallos++;}fin();};
    im.onerror=()=>{fallos++;fin();};im.src=DEM(X,Y);}}
let tm=null;
function fin(){clearTimeout(tm);tm=setTimeout(()=>{try{if(typeof mtDraw==='function')mtDraw();}catch(e){}},listos+fallos>=TOT?0:400);}

// lo llama mtDraw (index.html) justo después de pintar el mapa base
window.mtRelieve=function(x,W,H){if(!pedido){pide();return;}
  if(!LZ||listos===0||fallos>TOT/2)return;
  try{x.save();x.imageSmoothingEnabled=true;x.drawImage(LZ,0,0,W,H);x.restore();}catch(e){}};
// se empieza a pedir al poco de abrir la app (sin esperar a que se vuelva a pintar el mapa); al terminar, se repinta
setTimeout(pide,1200);
})();
