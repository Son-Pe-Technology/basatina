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
.dnCaja{margin:0 0 12px;border-radius:18px;overflow:hidden;background:#5fa2dc;box-shadow:0 6px 18px rgba(0,0,0,.18);position:relative}
.dnCaja canvas{display:block;width:100%}
.dnTxt{padding:10px 14px 12px;background:#fff;text-align:center}
.dnTxt b{display:block;font-size:19px;color:#b3121b}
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
  const cx=FW/2,cy=FH/2+4,w=380,h=466;
  function forma(ins){const x0=cx-w/2+ins,x1=cx+w/2-ins,y0=cy-h/2+ins,r=(x1-x0)/2,yb=cy+h/2-ins-r,P=[];
    const seg=(a,b,n)=>{for(let i=0;i<n;i++)P.push([a[0]+(b[0]-a[0])*i/n,a[1]+(b[1]-a[1])*i/n]);};
    seg([x0,y0],[x1,y0],60);seg([x1,y0],[x1,yb],60);for(let i=0;i<=80;i++){const t=i/80*Math.PI;P.push([cx+r*Math.cos(t),yb+r*Math.sin(t)]);}
    seg([x0,yb],[x0,y0],60);P.push([x0,y0]);return {P,x0,x1,y0,r,yb};}
  const camino=P=>{x.beginPath();P.forEach((p,i)=>i?x.lineTo(p[0],p[1]):x.moveTo(p[0],p[1]));x.closePath();};
  // escudo: campo rojo algo más oscuro, sombra suave y borde de oro
  const S=forma(0);x.save();x.shadowColor='rgba(0,0,0,.35)';x.shadowBlur=14;x.shadowOffsetY=4;camino(S.P);x.fillStyle='#b80f17';x.fill();x.restore();
  const gs=x.createRadialGradient(cx-60,cy-90,20,cx,cy,h*.7);gs.addColorStop(0,'rgba(255,255,255,.10)');gs.addColorStop(1,'rgba(0,0,0,.12)');camino(S.P);x.fillStyle=gs;x.fill();
  const oro=(a,b)=>{const g=x.createLinearGradient(a[0],a[1],b[0],b[1]);g.addColorStop(0,'#fff4b8');g.addColorStop(.35,'#f2c63a');g.addColorStop(.7,'#c8941a');g.addColorStop(1,'#7a5508');return g;};
  camino(S.P);x.lineWidth=11;x.strokeStyle='#6b4a06';x.stroke();x.lineWidth=7;x.strokeStyle=oro([cx-w/2,cy-h/2],[cx+w/2,cy+h/2]);x.stroke();
  // eslabones: uno de frente (anillo) y otro de canto, con luz arriba a la izquierda y sombra debajo
  function eslabon(px,py,a,L,canto){x.save();x.translate(px,py);x.rotate(a);
    x.save();x.translate(1.5,2.5);x.beginPath();canto?x.ellipse(0,0,L*.5,L*.12,0,0,7):x.ellipse(0,0,L*.53,L*.31,0,0,7);x.lineWidth=canto?3:L*.2;x.strokeStyle='rgba(0,0,0,.35)';canto?(x.fillStyle='rgba(0,0,0,.35)',x.fill()):x.stroke();x.restore();
    const g=x.createLinearGradient(0,-L*.35,0,L*.35);g.addColorStop(0,'#fff6c4');g.addColorStop(.3,'#f4c83c');g.addColorStop(.65,'#c38f16');g.addColorStop(1,'#6e4c06');
    x.beginPath();
    if(canto){x.ellipse(0,0,L*.5,L*.12,0,0,7);x.fillStyle=g;x.fill();x.lineWidth=1.2;x.strokeStyle='#5a3d04';x.stroke();}
    else{x.ellipse(0,0,L*.52,L*.3,0,0,7);x.lineWidth=L*.2+2;x.strokeStyle='#5a3d04';x.stroke();x.lineWidth=L*.2;x.strokeStyle=g;x.stroke();
      x.beginPath();x.ellipse(0,-L*.02,L*.42,L*.22,0,Math.PI*1.1,Math.PI*1.7);x.lineWidth=1.6;x.strokeStyle='rgba(255,255,240,.85)';x.stroke();}
    x.restore();}
  function cadena(P,L){let resto=0,n=0;for(let i=1;i<P.length;i++){const [ax,ay]=P[i-1],[bx,by]=P[i],d=Math.hypot(bx-ax,by-ay);if(!d)continue;
      const ang=Math.atan2(by-ay,bx-ax);let t=resto;while(t<d){eslabon(ax+(bx-ax)*t/d,ay+(by-ay)*t/d,ang,L,n++%2);t+=L*.74;}resto=t-d;}}
  const L=27,O=forma(24);cadena(O.P,L);
  const c=[cx,cy-16],ins=forma(42),fin=[[cx,ins.y0],[cx,ins.yb+ins.r],[ins.x0,c[1]],[ins.x1,c[1]],[ins.x0+5,ins.y0+5],[ins.x1-5,ins.y0+5],
    [cx+ins.r*Math.cos(Math.PI*.78),ins.yb+ins.r*Math.sin(Math.PI*.78)],[cx+ins.r*Math.cos(Math.PI*.22),ins.yb+ins.r*Math.sin(Math.PI*.22)]];
  fin.forEach(f=>{const a=Math.atan2(f[1]-c[1],f[0]-c[0]),r0=34;cadena([[c[0]+r0*Math.cos(a),c[1]+r0*Math.sin(a)],f],L);});
  // esmeralda tallada en un engaste de oro
  const R=30;x.save();x.shadowColor='rgba(0,0,0,.45)';x.shadowBlur=8;x.shadowOffsetY=3;x.beginPath();x.arc(c[0],c[1],R+7,0,7);x.fillStyle=oro([c[0]-R,c[1]-R],[c[0]+R,c[1]+R]);x.fill();x.restore();
  x.beginPath();x.arc(c[0],c[1],R+7,0,7);x.lineWidth=2;x.strokeStyle='#5a3d04';x.stroke();
  const ge=x.createRadialGradient(c[0]-9,c[1]-10,3,c[0],c[1],R);ge.addColorStop(0,'#c8ffd8');ge.addColorStop(.35,'#2fbf5f');ge.addColorStop(.8,'#0c6b2c');ge.addColorStop(1,'#053d18');
  const oct=r=>{x.beginPath();for(let i=0;i<8;i++){const a=Math.PI/8+i*Math.PI/4;x.lineTo(c[0]+r*Math.cos(a),c[1]+r*Math.sin(a));}x.closePath();};
  oct(R);x.fillStyle='#138a3c';x.fill();oct(R);x.fillStyle=ge;x.fill();oct(R*.55);x.fillStyle='rgba(120,255,160,.25)';x.fill();x.lineWidth=1.2;x.strokeStyle='rgba(220,255,230,.6)';x.stroke();
  for(let i=0;i<8;i++){const a=Math.PI/8+i*Math.PI/4;x.beginPath();x.moveTo(c[0]+R*.55*Math.cos(a),c[1]+R*.55*Math.sin(a));x.lineTo(c[0]+R*Math.cos(a),c[1]+R*Math.sin(a));x.strokeStyle='rgba(0,40,10,.35)';x.stroke();}
  x.beginPath();x.ellipse(c[0]-9,c[1]-11,7,4,-.6,0,7);x.fillStyle='rgba(255,255,255,.8)';x.fill();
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
  <div class="dnTxt"><b>Zorionak, Nafarroa! · ¡Feliz Día de Navarra!</b><small>3 de diciembre · Nafarroaren Eguna</small>
  <div class="dnCred">Himno de las Cortes (versión instrumental) · Wikimedia Commons</div></div>`;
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
