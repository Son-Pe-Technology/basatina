/* =====================================================================
   🎉 DÍA DE NAVARRA (3 de diciembre) · 2 dic. 2026, lo pidió Pedro
   Solo el 3 de diciembre (hora del móvil), arriba del todo en la portada:
   - La bandera de Navarra ondeando (dibujada aquí, sin imágenes de fuera): fondo rojo y el escudo de las
     cadenas con la esmeralda en el centro, SIN corona, como pidió Pedro.
   - El Himno de Navarra (Himno de las Cortes, versión instrumental de Wikimedia Commons, licencia libre).
     El móvil no deja que una app suene sola sin que la persona toque algo, así que intenta sonar al abrir
     y, si el móvil no lo deja, suena con el primer toque en la pantalla. Solo una vez al día: después
     se pone y se quita con el botón 🔊 de la bandera.
   Si la persona tiene puesto «reducir movimiento», la bandera sale quieta.
   Para probarlo otro día: localStorage.bnaDiaNavarra='1' (y quitarlo luego).
   ===================================================================== */
(function(){
const hoy=new Date();
let prueba=false;try{prueba=localStorage.getItem('bnaDiaNavarra')==='1';}catch(e){}
if(!prueba&&!(hoy.getMonth()===11&&hoy.getDate()===3))return;
const sec=document.getElementById('t-mtiempo');if(!sec)return;
const quieto=window.matchMedia&&matchMedia('(prefers-reduced-motion: reduce)').matches;

const css=document.createElement('style');css.textContent=`
.dnCaja{margin:0 0 12px;border-radius:18px;overflow:hidden;background:linear-gradient(180deg,#8fc3ea,#d9ecf8);box-shadow:0 6px 18px rgba(0,0,0,.18);position:relative}
.dnCaja canvas{display:block;width:100%}
.dnTxt{padding:10px 14px 12px;background:#fff;text-align:center}
.dnTxt b{display:block;font-size:19px;color:#b3121b}
.dnTxt small{display:block;color:#555;margin-top:2px}
.dnSon{position:absolute;right:10px;top:10px;width:46px;height:46px;border-radius:50%;border:0;background:rgba(255,255,255,.92);box-shadow:0 2px 8px rgba(0,0,0,.3);font-size:22px;line-height:46px;padding:0}
.dnCred{font-size:10.5px;color:#999;margin-top:4px}`;
document.head.appendChild(css);

/* ---------- la bandera (dibujo plano, una vez) ---------- */
const FW=900,FH=600,ROJO='#d0161e',ORO='#f5c518',ORO2='#7a5a00';
const F=document.createElement('canvas');F.width=FW;F.height=FH;
(function pintaBandera(){const x=F.getContext('2d');x.fillStyle=ROJO;x.fillRect(0,0,FW,FH);
  const cx=FW/2,cy=FH/2+4,w=285,h=350;
  // contorno del escudo: lados rectos y punta redonda (escudo español)
  function forma(ins){const x0=cx-w/2+ins,x1=cx+w/2-ins,y0=cy-h/2+ins,r=(x1-x0)/2,yb=cy+h/2-ins-r,P=[];
    const seg=(a,b,n)=>{for(let i=0;i<n;i++)P.push([a[0]+(b[0]-a[0])*i/n,a[1]+(b[1]-a[1])*i/n]);};
    seg([x0,y0],[x1,y0],60);seg([x1,y0],[x1,yb],60);for(let i=0;i<=80;i++){const t=i/80*Math.PI;P.push([cx+r*Math.cos(t),yb+r*Math.sin(t)]);}
    seg([x0,yb],[x0,y0],60);P.push([x0,y0]);return {P,x0,x1,y0,r,yb};}
  const S=forma(0);
  x.beginPath();S.P.forEach((p,i)=>i?x.lineTo(p[0],p[1]):x.moveTo(p[0],p[1]));x.closePath();
  x.fillStyle='#c4111a';x.fill();x.lineWidth=7;x.strokeStyle=ORO2;x.stroke();x.lineWidth=3.5;x.strokeStyle=ORO;x.stroke();
  // una cadena a lo largo de una línea de puntos: eslabones alternos (uno de frente, otro de canto)
  function cadena(P,L){let resto=0,n=0;for(let i=1;i<P.length;i++){const [ax,ay]=P[i-1],[bx,by]=P[i],d=Math.hypot(bx-ax,by-ay);if(!d)continue;
      const ang=Math.atan2(by-ay,bx-ax);let t=resto;while(t<d){const px=ax+(bx-ax)*t/d,py=ay+(by-ay)*t/d;eslabon(px,py,ang,L,n++%2);t+=L*.78;}resto=t-d;}}
  function eslabon(px,py,a,L,canto){x.save();x.translate(px,py);x.rotate(a);x.beginPath();
    if(canto){x.ellipse(0,0,L*.5,L*.11,0,0,7);x.fillStyle=ORO;x.fill();x.lineWidth=1.6;x.strokeStyle=ORO2;x.stroke();}
    else{x.ellipse(0,0,L*.52,L*.3,0,0,7);x.lineWidth=L*.17+2.4;x.strokeStyle=ORO2;x.stroke();x.lineWidth=L*.17;x.strokeStyle=ORO;x.stroke();}
    x.restore();}
  const L=22,O=forma(18);cadena(O.P,L);
  // cruz y aspa de cadenas desde la esmeralda hasta la orla
  const c=[cx,cy-12],ins=forma(30),fin=[[cx,ins.y0],[cx,ins.yb+ins.r],[ins.x0,c[1]],[ins.x1,c[1]],[ins.x0+4,ins.y0+4],[ins.x1-4,ins.y0+4],
    [cx+ins.r*Math.cos(Math.PI*.78),ins.yb+ins.r*Math.sin(Math.PI*.78)],[cx+ins.r*Math.cos(Math.PI*.22),ins.yb+ins.r*Math.sin(Math.PI*.22)]];
  fin.forEach(f=>{const a=Math.atan2(f[1]-c[1],f[0]-c[0]),r0=26;cadena([[c[0]+r0*Math.cos(a),c[1]+r0*Math.sin(a)],f],L);});
  // la esmeralda
  const g=x.createRadialGradient(c[0]-6,c[1]-6,2,c[0],c[1],22);g.addColorStop(0,'#9ff0b4');g.addColorStop(.45,'#1fa64a');g.addColorStop(1,'#0b5d26');
  x.beginPath();x.arc(c[0],c[1],22,0,7);x.fillStyle=g;x.fill();x.lineWidth=6;x.strokeStyle=ORO2;x.stroke();x.lineWidth=3.5;x.strokeStyle=ORO;x.stroke();
})();

/* ---------- la caja de la portada ---------- */
const caja=document.createElement('div');caja.className='dnCaja';
caja.innerHTML=`<canvas id="dnCv"></canvas><button class="dnSon" id="dnSon" type="button" aria-label="Himno de Navarra">🔊</button>
  <div class="dnTxt"><b>Zorionak, Nafarroa! · ¡Feliz Día de Navarra!</b><small>3 de diciembre · Nafarroaren Eguna</small>
  <div class="dnCred">Himno de las Cortes (versión instrumental) · Wikimedia Commons</div></div>`;
sec.insertBefore(caja,sec.firstChild);
const cv=document.getElementById('dnCv');

/* ---------- ondear: se dibuja la bandera en tiras verticales que suben y bajan ---------- */
let t0=performance.now(),raf=0;
function pinta(now){if(!cv.isConnected)return;
  const r=Math.min(2,window.devicePixelRatio||1),W=cv.clientWidth||320,H=Math.round(W*.62);
  if(cv.width!==Math.round(W*r)){cv.width=Math.round(W*r);cv.height=Math.round(H*r);cv.style.height=H+'px';}
  const x=cv.getContext('2d');x.setTransform(r,0,0,r,0,0);x.clearRect(0,0,W,H);
  const mx=Math.round(W*.09),fw=W-mx-W*.05,fh=fw*FH/FW,y0=(H-fh)/2,t=(now-t0)/1000,A=fh*.045,k=2*Math.PI/(fw*.55);
  // mástil
  const gm=x.createLinearGradient(mx-9,0,mx,0);gm.addColorStop(0,'#666');gm.addColorStop(.5,'#eee');gm.addColorStop(1,'#777');
  x.fillStyle=gm;x.fillRect(mx-8,y0-14,7,H-y0+20);x.beginPath();x.arc(mx-4.5,y0-15,6,0,7);x.fillStyle='#d4af37';x.fill();
  const tira=2;
  for(let i=0;i<fw;i+=tira){const f=i/fw,fase=k*i-t*3.2,dy=quieto?0:A*f*Math.sin(fase)*(1+.3*Math.sin(t*1.3)),
      luz=quieto?0:Math.cos(fase)*f;   // las arrugas: más claro o más oscuro según la pendiente de la ola
    x.drawImage(F,f*FW,0,FW*tira/fw+1,FH,mx+i,y0+dy,tira+.6,fh);
    if(luz){x.fillStyle=luz>0?`rgba(255,255,255,${(luz*.16).toFixed(3)})`:`rgba(0,0,0,${(-luz*.22).toFixed(3)})`;x.fillRect(mx+i,y0+dy,tira+.6,fh);}}
  if(!quieto)raf=requestAnimationFrame(pinta);}
raf=requestAnimationFrame(pinta);
window.addEventListener('resize',()=>{if(quieto)requestAnimationFrame(pinta);});

/* ---------- el himno ---------- */
const FUENTES=['https://upload.wikimedia.org/wikipedia/commons/1/13/Navarra_%28instrumental%29.ogg',
  'https://commons.wikimedia.org/wiki/Special:FilePath/Navarra_%28instrumental%29.ogg'];
const au=new Audio();au.preload='auto';let fi=0;au.src=FUENTES[0];
au.addEventListener('error',()=>{if(++fi<FUENTES.length){au.src=FUENTES[fi];}});
const bt=document.getElementById('dnSon'),pon=()=>bt.textContent=au.paused?'🔊':'⏸️';
au.addEventListener('play',pon);au.addEventListener('pause',pon);au.addEventListener('ended',pon);
bt.onclick=e=>{e.stopPropagation();if(au.paused)au.play().catch(()=>{});else au.pause();};
const clave='bnaHimno'+hoy.getFullYear();let ya=false;try{ya=localStorage.getItem(clave)==='1';}catch(e){}
function suena(){if(ya)return;au.play().then(()=>{ya=true;try{localStorage.setItem(clave,'1');}catch(e){}quita();}).catch(()=>{});}
function alToque(e){if(e&&e.target&&bt.contains(e.target))return;suena();}
function quita(){document.removeEventListener('pointerdown',alToque,true);}
if(!ya){setTimeout(suena,1200);document.addEventListener('pointerdown',alToque,true);}
// al salir de la portada, el himno se para
if(typeof showTab==='function'){const _st=showTab;showTab=function(t){if(t!=='mtiempo'&&!au.paused)au.pause();return _st.apply(this,arguments);};}
})();
