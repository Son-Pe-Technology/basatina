/* =====================================================================
   🎉 DÍA DE NAVARRA (3 de diciembre) · 2 dic. 2026, lo pidió Pedro
   Solo el 3 de diciembre (hora del móvil), arriba del todo en la portada:
   - La bandera de Navarra ondeando (dibujada aquí, sin imágenes de fuera): fondo rojo y el escudo de las
     cadenas por toda la tela (como la bandera del Reino de Navarra) con la esmeralda en el centro, SIN corona.
   - El Himno de Navarra, versión coral «Himno de Navarra Coral.wav» de Gmendii (Wikimedia Commons, CC BY-SA 4.0),
     guardado en el servidor de casa como /radar/himno.ogg; si no está, se coge el original de Wikimedia.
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
.dnCaja{margin:0 0 12px;border-radius:18px;overflow:hidden;background:#5fa2dc;box-shadow:0 6px 18px rgba(0,0,0,.18);position:relative}
.dnCaja canvas{display:block;width:100%}
.dnTxt{padding:10px 14px 12px;background:#fff;text-align:center}
.dnTxt b{display:block;font-size:clamp(26px,8vw,38px);line-height:1.1;font-weight:900;color:#b3121b;letter-spacing:.3px;text-shadow:0 2px 0 rgba(245,197,24,.55)}
.dnTxt small{font-size:15px}
.dnTxt small{display:block;color:#555;margin-top:2px}
.dnSon{position:absolute;right:10px;top:10px;width:46px;height:46px;border-radius:50%;border:0;background:rgba(255,255,255,.92);box-shadow:0 2px 8px rgba(0,0,0,.3);font-size:22px;line-height:46px;padding:0}
.dnCred{font-size:10.5px;color:#999;margin-top:4px}`;
document.head.appendChild(css);

/* ---------- la bandera (dibujo plano, una vez): tela con trama, cadenas doradas con brillo de metal ---------- */
const FW=1200,FH=800,ROJO='#c8141c';
const F=document.createElement('canvas');F.width=FW;F.height=FH;
function pintaBandera(F,nuevo){const x=F.getContext('2d');
  // tela: rojo con un poco de degradado y la trama del tejido (hilos finos horizontales y verticales)
  const gr=x.createLinearGradient(0,0,0,FH);gr.addColorStop(0,'#d0161f');gr.addColorStop(1,'#bb1119');x.fillStyle=gr;x.fillRect(0,0,FW,FH);
  const tr=nuevo(8,8),q=tr.getContext('2d');q.fillStyle='rgba(0,0,0,.10)';q.fillRect(0,0,8,1);q.fillRect(0,4,8,1);q.fillStyle='rgba(255,255,255,.06)';q.fillRect(0,0,1,8);q.fillRect(4,0,1,8);
  x.fillStyle=x.createPattern(tr,'repeat');x.fillRect(0,0,FW,FH);
  const ru=nuevo(128,128),rq=ru.getContext('2d'),im=rq.createImageData(128,128);let sd=7;const rnd=()=>(sd=(sd*16807)%2147483647)/2147483647;
  for(let i=0;i<im.data.length;i+=4){const v=rnd()<.5?0:255;im.data[i]=im.data[i+1]=im.data[i+2]=v;im.data[i+3]=Math.round(rnd()*14);}rq.putImageData(im,0,0);
  x.fillStyle=x.createPattern(ru,'repeat');x.fillRect(0,0,FW,FH);
  // cadenas por toda la bandera (como la del Reino): orla junto al borde, cruz y aspa hasta la esmeralda del centro
  const cx=FW/2,cy=FH/2,m=FH*.075,x0=m,x1=FW-m,y0=m,y1=FH-m,c=[cx,cy];
  const oro=(a,b)=>{const g=x.createLinearGradient(a[0],a[1],b[0],b[1]);g.addColorStop(0,'#fff6b0');g.addColorStop(.4,'#f7d81c');g.addColorStop(.75,'#e0b40c');g.addColorStop(1,'#9a7300');return g;};
  const GOLD='#f4d41a',OSC='#6e5200';
  function anillo(px,py,r,gr){x.save();x.beginPath();x.arc(px+1.5,py+2.5,r,0,7);x.lineWidth=gr+3;x.strokeStyle='rgba(0,0,0,.3)';x.stroke();
    x.beginPath();x.arc(px,py,r,0,7);x.lineWidth=gr+3;x.strokeStyle=OSC;x.stroke();x.lineWidth=gr;x.strokeStyle=oro([px-r,py-r],[px+r,py+r]);x.stroke();
    x.beginPath();x.arc(px,py,r,Math.PI*1.05,Math.PI*1.45);x.lineWidth=1.5;x.strokeStyle='rgba(255,255,230,.9)';x.stroke();x.restore();}
  function eslabon(px,py,a,L){x.save();x.translate(px,py);x.rotate(a);const rx=L/2,ry=L*.1;
    // eslabón largo y estrecho con los extremos en gancho
    const forma=()=>{x.beginPath();x.moveTo(-rx+ry,-ry);x.lineTo(rx-ry,-ry);x.arc(rx-ry,0,ry,-Math.PI/2,Math.PI/2);x.lineTo(-rx+ry,ry);x.arc(-rx+ry,0,ry,Math.PI/2,Math.PI*1.5);};
    x.save();x.translate(1.5,2.5);forma();x.lineWidth=8;x.strokeStyle='rgba(0,0,0,.28)';x.stroke();x.restore();
    forma();x.lineWidth=11;x.strokeStyle=OSC;x.stroke();x.lineWidth=7.5;x.strokeStyle=oro([0,-ry],[0,ry]);x.stroke();
    x.beginPath();x.moveTo(-rx+ry*1.2,-ry);x.lineTo(rx-ry*1.2,-ry);x.lineWidth=1.3;x.strokeStyle='rgba(255,255,225,.85)';x.stroke();
    x.restore();}
  // una cadena entre dos puntos: eslabones largos unidos por argollas pequeñas, ajustada para que encaje justa
  function cadena(A,B,ini,fin){const d=Math.hypot(B[0]-A[0],B[1]-A[1])-ini-fin,ang=Math.atan2(B[1]-A[1],B[0]-A[0]),ux=Math.cos(ang),uy=Math.sin(ang);
    const n=Math.max(1,Math.round(d/86)),U=d/n,ar=7.5;
    for(let k=0;k<n;k++){const m0=ini+U*k,mc=m0+U/2;
      eslabon(A[0]+ux*mc,A[1]+uy*mc,ang,U-ar*1.3);
      if(k>0)anillo(A[0]+ux*m0,A[1]+uy*m0,ar,4);}}
  const R1=21;   // argollas grandes de las esquinas y de los cruces de la orla
  const esq=[[x0,y0],[cx,y0],[x1,y0],[x1,cy],[x1,y1],[cx,y1],[x0,y1],[x0,cy]];
  for(let i=0;i<8;i++){const A=esq[i],B=esq[(i+1)%8];cadena(A,B,R1+4,R1+4);}
  const RE=48;esq.forEach(P=>cadena(c,P,RE+6,R1+4));
  esq.forEach(P=>anillo(P[0],P[1],R1,6));
  // esmeralda tallada en su engaste, rodeada de una argolla
  const R=34;anillo(c[0],c[1],RE,7);
  x.save();x.shadowColor='rgba(0,0,0,.45)';x.shadowBlur=8;x.shadowOffsetY=3;x.beginPath();x.arc(c[0],c[1],R+7,0,7);x.fillStyle=oro([c[0]-R,c[1]-R],[c[0]+R,c[1]+R]);x.fill();x.restore();
  x.beginPath();x.arc(c[0],c[1],R+7,0,7);x.lineWidth=2;x.strokeStyle=OSC;x.stroke();
  const ge=x.createRadialGradient(c[0]-10,c[1]-11,3,c[0],c[1],R);ge.addColorStop(0,'#c8ffd8');ge.addColorStop(.35,'#2fbf5f');ge.addColorStop(.8,'#0c6b2c');ge.addColorStop(1,'#053d18');
  const oct=r=>{x.beginPath();for(let i=0;i<8;i++){const a=Math.PI/8+i*Math.PI/4;x.lineTo(c[0]+r*Math.cos(a),c[1]+r*Math.sin(a));}x.closePath();};
  oct(R);x.fillStyle='#138a3c';x.fill();oct(R);x.fillStyle=ge;x.fill();oct(R*.55);x.fillStyle='rgba(120,255,160,.25)';x.fill();x.lineWidth=1.2;x.strokeStyle='rgba(220,255,230,.6)';x.stroke();
  for(let i=0;i<8;i++){const a=Math.PI/8+i*Math.PI/4;x.beginPath();x.moveTo(c[0]+R*.55*Math.cos(a),c[1]+R*.55*Math.sin(a));x.lineTo(c[0]+R*Math.cos(a),c[1]+R*Math.sin(a));x.strokeStyle='rgba(0,40,10,.35)';x.stroke();}
  x.beginPath();x.ellipse(c[0]-10,c[1]-12,8,4.5,-.6,0,7);x.fillStyle='rgba(255,255,255,.8)';x.fill();
}
pintaBandera(F,(w,h)=>{const c=document.createElement('canvas');c.width=w;c.height=h;return c;});

/* ---------- ondear: la tela se dibuja en tiras verticales; cada tira sube o baja, se estrecha cuando la
   ola la gira (como un pliegue visto de lado) y se aclara o se oscurece según le dé la luz ---------- */
let TELA=null,PX=1;
function dibuja(x,W,H,t,F,quieto,nuevo,px){PX=px||1;
  // cielo con dos nubes que pasan despacio
  const gc=x.createLinearGradient(0,0,0,H);gc.addColorStop(0,'#5fa2dc');gc.addColorStop(1,'#cfe6f7');x.fillStyle=gc;x.fillRect(0,0,W,H);
  [[.25,.22,.22],[.75,.12,.16],[.55,.82,.2]].forEach(([u,v,r],i)=>{const cx=((u+t*.004*(i+1))%1.3-.15)*W,cy=v*H,R=r*W;
    const g=x.createRadialGradient(cx,cy,0,cx,cy,R);g.addColorStop(0,'rgba(255,255,255,.75)');g.addColorStop(1,'rgba(255,255,255,0)');x.fillStyle=g;x.fillRect(cx-R,cy-R,2*R,2*R);});
  const mx=Math.round(W*.085),fw=W*.86,fh=fw*F.height/F.width*.92,y0=H*.13;
  // mástil metálico con su bola dorada
  const gm=x.createLinearGradient(mx-10,0,mx,0);gm.addColorStop(0,'#5d6166');gm.addColorStop(.35,'#f4f6f8');gm.addColorStop(.6,'#a9adb2');gm.addColorStop(1,'#4a4d51');
  x.fillStyle=gm;x.fillRect(mx-10,y0-12,9,H);
  const gb=x.createRadialGradient(mx-8,y0-21,1,mx-5.5,y0-17,9);gb.addColorStop(0,'#fff6c8');gb.addColorStop(.5,'#e0b030');gb.addColorStop(1,'#7a5508');
  x.beginPath();x.arc(mx-5.5,y0-17,8,0,7);x.fillStyle=gb;x.fill();
  // la ola: dos ondas que viajan hacia el extremo libre; cerca del mástil apenas se mueve
  const N=Math.round(fw/2),Z=[],X=[0];
  const z=u=>{const a=Math.pow(u,.85);return quieto?a*fw*.03*Math.sin(u*9+1):a*fw*(.055*Math.sin(u*10.5-t*3.1)+.025*Math.sin(u*19-t*4.7+1.7)+.012*Math.sin(u*33-t*6.3));};
  for(let i=0;i<=N;i++)Z.push(z(i/N));
  for(let i=1;i<=N;i++){const dz=Z[i]-Z[i-1],dx=fw/N;X.push(X[i-1]+dx*dx/Math.hypot(dx,dz));}   // pliegues: lo girado se ve más estrecho
  const escX=fw/X[N]*.97;
  // 1) la tela deformada, en un lienzo aparte  2) la luz y las sombras encima, en un solo degradado (sin rayas)
  const T=TELA&&TELA.width===Math.ceil(W*PX)&&TELA.height===Math.ceil(H*PX)?TELA:(TELA=nuevo(Math.ceil(W*PX),Math.ceil(H*PX)));
  const y=T.getContext('2d');y.setTransform(PX,0,0,PX,0,0);y.globalCompositeOperation='source-over';y.clearRect(0,0,W,H);
  const g=y.createLinearGradient(mx,0,mx+fw,0),paso=Math.max(1,Math.round(N/90));
  for(let i=0;i<N;i++){const u=i/N,sx=mx-1+X[i]*escX,sw=(X[i+1]-X[i])*escX+.9,dy=Z[i]*.3+u*u*fh*.04,esc=1-.07*u*u+Z[i]/fw*.3;
    y.drawImage(F,u*F.width,0,F.width/N+1,F.height,sx,y0+dy,sw,fh*esc);
    if(i%paso===0){const dz=(Z[i+1]-Z[i])/(fw/N),b=-dz/Math.hypot(1,dz)*1.7,pos=Math.min(1,Math.max(0,(sx-mx)/fw));
      let c;if(b>=0){const sp=Math.pow(Math.max(0,b-.3),2)*.9;c=`rgba(255,${Math.round(235+20*sp)},${Math.round(230+25*sp)},${Math.min(.3,b*.24+sp*.25).toFixed(3)})`;}
      else c=`rgba(35,0,4,${Math.min(.5,-b*.4).toFixed(3)})`;g.addColorStop(pos,c);}}
  y.globalCompositeOperation='source-atop';y.fillStyle=g;y.fillRect(0,0,W,H);
  const gv=y.createLinearGradient(0,y0,0,y0+fh);gv.addColorStop(0,'rgba(255,255,255,.06)');gv.addColorStop(1,'rgba(0,0,0,.12)');y.fillStyle=gv;y.fillRect(0,0,W,H);
  x.save();x.shadowColor='rgba(0,0,0,.25)';x.shadowBlur=12;x.shadowOffsetY=6;x.setTransform(1,0,0,1,0,0);x.drawImage(T,0,0);x.restore();
}

/* ---------- la caja de la portada ---------- */
const caja=document.createElement('div');caja.className='dnCaja';
caja.innerHTML=`<canvas id="dnCv"></canvas><button class="dnSon" id="dnSon" type="button" aria-label="Himno de Navarra">🔊</button>
  <div class="dnTxt"><b>Nafarroaren Egun zoriontsua!</b><small>¡Feliz Día de Navarra! · 3 de diciembre</small>
  <div class="dnCred">Himno de Navarra (versión coral) · Gmendii · CC BY-SA 4.0 · Wikimedia Commons</div></div>`;
sec.insertBefore(caja,sec.firstChild);
const cv=document.getElementById('dnCv');

/* ---------- animación (unos 30 fotogramas por segundo, que sobra y gasta menos batería) ---------- */
let t0=performance.now(),ult=0;
function pinta(now){if(!cv.isConnected)return;
  if(!quieto)requestAnimationFrame(pinta);if(now-ult<30)return;ult=now;
  const r=Math.min(2,window.devicePixelRatio||1),W=cv.clientWidth||320,H=Math.round(W*.66);
  if(cv.width!==Math.round(W*r)){cv.width=Math.round(W*r);cv.height=Math.round(H*r);cv.style.height=H+'px';}
  const x=cv.getContext('2d');x.setTransform(r,0,0,r,0,0);dibuja(x,W,H,(now-t0)/1000,F,quieto,(w,h)=>{const c=document.createElement('canvas');c.width=w;c.height=h;return c;},r);}
requestAnimationFrame(pinta);
window.addEventListener('resize',()=>{if(quieto){ult=0;requestAnimationFrame(pinta);}});

/* ---------- el himno ---------- */
const FUENTES=['https://upload.wikimedia.org/wikipedia/commons/0/04/Himno_de_Navarra_Coral.wav'];
const au=new Audio();au.preload='auto';let fi=0;au.src=FUENTES[0];
// primero el que está guardado en el servidor de casa (rutas_casa/radar/himno.ogg); si no, el de Wikimedia
(async()=>{try{const b=typeof keyGet==='function'?String((await keyGet('rutas_casa'))||'').trim().replace(/\/+$/,''):'';
  if(b){FUENTES.unshift(b+'/radar/himno.ogg');fi=0;if(au.paused)au.src=FUENTES[0];}}catch(e){}})();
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
