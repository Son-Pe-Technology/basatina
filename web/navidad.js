/* =====================================================================
   🎄 NAVIDAD EN EL INICIO: nieve y luces (24 dic. 2026, lo pidió Pedro)
   - Una tira de luces de colores, como las de los pinos, entre la cabecera y los titulares: se encienden y se apagan por turnos.
   - Copos que caen por la pantalla. Solo en el Inicio, para no estorbar en los mapas ni en los avisos.
   - No tapan nada: los toques pasan a través. Con el botón ❄️ de la tira se quita y se pone la nieve, y se recuerda.
   - Para gastar poca batería: pocos copos, 30 imágenes por segundo, y parada fuera del Inicio o con la app tapada.
   - Con «reducir movimiento» en el móvil: luces fijas y sin nieve. En el Modo Aitona, sin nieve.
   Del 24 de diciembre al 1 de enero (incluidos), todos los años. Se quita sola. (Hasta el 2 ene. 2027 duraba hasta Reyes; Pedro pidió quitarla ya.)
   🍇 Nochevieja y Año Nuevo (31 dic. 2026, lo pidió Pedro): el 31 de diciembre y el 1 de enero caen racimos y uvas sueltas en vez de copos.
   Para probar las uvas otro día: localStorage.bnaUvas='1'.
   Para probarlo otro día: localStorage.bnaNavidad='1' (y quitarlo luego).
   ===================================================================== */
(function(){
const toca=()=>{let p=false;try{p=localStorage.getItem('bnaNavidad')==='1';}catch(e){}
  const d=new Date(),m=d.getMonth(),n=d.getDate();return p||(m===11&&n>=24)||(m===0&&n===1);};
if(!toca())return;
const esUvas=()=>{try{if(localStorage.getItem('bnaUvas')==='1')return true;}catch(e){}const d=new Date(),m=d.getMonth(),n=d.getDate();return(m===11&&n===31)||(m===0&&n===1);};
let uvas=esUvas();
const sec=document.getElementById('t-mtiempo');if(!sec)return;
const quieto=!!(window.matchMedia&&matchMedia('(prefers-reduced-motion: reduce)').matches);
let nieve=true;try{nieve=localStorage.getItem('bnaNieve')!=='0';}catch(e){}

const css=document.createElement('style');css.textContent=`
#nvLuces{position:relative;height:42px;margin:4px 0 2px}
#nvLuces svg{display:block;width:100%;height:42px;overflow:visible;pointer-events:none}
#nvLuces .l{animation:nvLuz 2.4s ease-in-out infinite}
#nvLuces .g1{animation-delay:-.8s}#nvLuces .g2{animation-delay:-1.6s}
@keyframes nvLuz{0%,38%{opacity:1}55%,82%{opacity:.12}100%{opacity:1}}
#nvBot{position:absolute;right:14px;top:4px;width:36px;height:36px;padding:0;border:0;border-radius:50%;background:rgba(255,255,255,.92);box-shadow:0 1px 5px rgba(0,0,0,.28);font-size:18px;line-height:36px;text-align:center}
#nvBot.no{opacity:.6;filter:grayscale(1)}
#nvNieve{position:fixed;inset:0;width:100%;height:100%;pointer-events:none;z-index:40;background:none!important;border:0!important;border-radius:0!important;box-shadow:none!important;margin:0!important;max-width:none!important}
@media (prefers-reduced-motion:reduce){#nvLuces .l{animation:none}}`;
document.head.appendChild(css);

/* ---------- luces ---------- */
const caja=document.createElement('div');caja.id='nvLuces';
const COL=['#e5262f','#ffc21a','#20a84a','#1f8fe0','#ff7a1a'];
let ancho=0;
// 🍇 el 31 dic. y el 1 ene. las bombillas son racimitos (uva blanca, negra y dorada)
const COLU=['#8fbf2f','#8a35b5','#f0b21e'];
const racimito=(q,g)=>{const p=[[-6,7],[0,7],[6,7],[-3,12.2],[3,12.2],[0,17.4]],c=(o,r)=>p.map(([a,b])=>`<circle cx="${a}" cy="${b}" r="${r}" fill="${q}" opacity="${o}"/>`).join('');
  return `${c(.35,3.5)}<g class="l g${g}"><circle cy="11" r="13" fill="${q}" opacity=".24"/>${c(1,3.5)}${p.map(([a,b])=>`<circle cx="${a-1.1}" cy="${b-1.2}" r=".9" fill="#fff" opacity=".85"/>`).join('')}</g><path d="M0 3C2-2 8-2 10 1C8 5 3 5 0 3Z" fill="#3f8a35"/><rect x="-1.2" y="-1" width="2.4" height="5" rx="1" fill="#6b4c25"/>`;};
function luces(){const w=Math.round(caja.clientWidth);if(!w||w===ancho)return;ancho=w;
  const util=w-(quieto?0:58),n=Math.max(3,Math.round(util/100)),t=util/n,y0=5,c=13;let cable=`M0 ${y0}`,b='',k=0;
  for(let i=0;i<n;i++){const x=i*t;cable+=` Q${(x+t/2).toFixed(1)} ${y0+c*2} ${(x+t).toFixed(1)} ${y0}`;
    [.17,.5,.83].forEach(u=>{const px=x+t*u,py=y0+4*c*u*(1-u),q=COL[k%5];
      if(uvas){b+=`<g transform="translate(${px.toFixed(1)} ${py.toFixed(1)})">${racimito(COLU[k%3],k%3)}</g>`;k++;return;}
      b+=`<g transform="translate(${px.toFixed(1)} ${py.toFixed(1)})"><path d="M0 4C5 8 5 14 0 18C-5 14-5 8 0 4Z" fill="${q}" opacity=".3"/><g class="l g${k%3}"><circle cy="11" r="11" fill="${q}" opacity=".24"/><path d="M0 4C5 8 5 14 0 18C-5 14-5 8 0 4Z" fill="${q}"/><ellipse cx="-1.4" cy="9.5" rx="1.1" ry="2.2" fill="#fff" opacity=".75"/></g><rect x="-2.5" y="-1" width="5" height="6" rx="1.2" fill="#23502f"/></g>`;k++;});}
  const v=caja.querySelector('svg');v.setAttribute('viewBox',`0 0 ${w} 42`);v.innerHTML=`<path d="${cable}" fill="none" stroke="#23502f" stroke-width="2"/>${b}`;}
caja.innerHTML='<svg aria-hidden="true"></svg>'+(quieto?'':'<button id="nvBot" type="button">❄️</button>');
sec.parentNode.insertBefore(caja,sec);   // fuera de la pantalla de Inicio, para que siempre quede encima de los titulares

/* ---------- nieve ---------- */
const cv=document.createElement('canvas');cv.id='nvNieve';cv.setAttribute('aria-hidden','true');cv.style.display='none';
let W=0,H=0,D=1,F=[],raf=0,ant=0;const az=(a,b)=>a+Math.random()*(b-a);
const x=cv.getContext('2d');
// dos dibujos ya hechos: copo de seis puntas y bolita, con borde azulado para que se vean sobre blanco
const dib=copo=>{const c=document.createElement('canvas');c.width=c.height=48;const q=c.getContext('2d');q.translate(24,24);q.lineCap='round';
  if(!copo){q.beginPath();q.arc(0,0,13,0,7);q.fillStyle='#fff';q.fill();q.lineWidth=3;q.strokeStyle='#9cc4e2';q.stroke();return c;}
  [['#8dbbdd',6],['#fff',2.4]].forEach(([s,g])=>{q.strokeStyle=s;q.lineWidth=g;for(let i=0;i<6;i++){q.save();q.rotate(i*Math.PI/3);q.beginPath();q.moveTo(0,0);q.lineTo(0,-19);q.moveTo(-6,-16);q.lineTo(0,-10);q.lineTo(6,-16);q.stroke();q.restore();}});return c;};
const DB=[dib(true),dib(false)];
// 🍇 racimo y uva suelta, de uva blanca (la de las campanadas)
const uva=(q,a,b,R)=>{const g=q.createRadialGradient(a-R*.35,b-R*.4,R*.1,a,b,R);g.addColorStop(0,'#eef7b4');g.addColorStop(.5,'#b5d25a');g.addColorStop(1,'#7fa32f');
  q.beginPath();q.ellipse(a,b,R*.92,R,0,0,7);q.fillStyle=g;q.fill();q.lineWidth=R*.13;q.strokeStyle='#5f7f22';q.stroke();
  q.beginPath();q.ellipse(a-R*.32,b-R*.42,R*.16,R*.27,.5,0,7);q.fillStyle='rgba(255,255,255,.85)';q.fill();};
const dibUva=racimo=>{const c=document.createElement('canvas');c.width=c.height=144;const q=c.getContext('2d');q.lineCap='round';q.strokeStyle='#7a5a2e';
  if(!racimo){q.lineWidth=7;q.beginPath();q.moveTo(72,34);q.quadraticCurveTo(74,18,86,10);q.stroke();uva(q,72,84,50);return c;}
  q.lineWidth=6;q.beginPath();q.moveTo(72,36);q.quadraticCurveTo(70,18,80,5);q.stroke();
  q.beginPath();q.moveTo(74,26);q.bezierCurveTo(84,4,112,4,124,16);q.bezierCurveTo(118,34,94,40,74,26);q.fillStyle='#4f9a3a';q.fill();q.lineWidth=2.5;q.strokeStyle='#2f6b24';q.stroke();
  q.beginPath();q.moveTo(76,26);q.quadraticCurveTo(98,16,118,17);q.stroke();
  [[4,42],[3,62],[4,80],[3,98],[2,114],[1,129]].forEach(([n,b])=>{for(let i=0;i<n;i++)uva(q,72+(i-(n-1)/2)*24,b,13.5);});return c;};
const DU=[dibUva(true),dibUva(false)];
const nuevo=arr=>({x:Math.random()*W,y:arr?-20:Math.random()*H,r:az(5,11),v:az(22,52),o:az(0,6.3),a:az(8,22),g:az(-.6,.6),t:Math.random()<.6?0:1,p:az(.55,.95)});
function mide(){D=Math.min(window.devicePixelRatio||1,2);W=innerWidth;H=innerHeight;cv.width=W*D;cv.height=H*D;const n=uvas?Math.min(26,Math.round(W*H/15000)):Math.min(46,Math.round(W*H/9000));F=Array.from({length:n},()=>nuevo(false));}
function pinta(t){raf=requestAnimationFrame(pinta);const dt=t-ant;if(dt<32)return;ant=t;const s=Math.min(dt,100)/1000;
  x.setTransform(D,0,0,D,0,0);x.clearRect(0,0,W,H);
  for(let i=0;i<F.length;i++){const f=F[i];f.y+=f.v*s;f.o+=s*.9;if(f.y>H+20){F[i]=nuevo(true);continue;}
    const l=uvas?(f.t?f.r*1.9:f.r*4.2):(f.t?f.r*1.3:f.r*2);x.save();x.globalAlpha=uvas?Math.max(.85,f.p):f.p;x.translate(f.x+Math.sin(f.o)*f.a,f.y);x.rotate(uvas?Math.sin(f.o)*.35:f.o*f.g);x.drawImage((uvas?DU:DB)[f.t],-l/2,-l/2,l,l);x.restore();}}
const enInicio=()=>sec.offsetParent!==null;
function mira(){const u=esUvas();if(u!==uvas){uvas=u;F=[];ancho=0;ponBot();}const ini=enInicio()&&toca();caja.style.display=ini?'':'none';if(ini)luces();
  const si=!quieto&&nieve&&!document.hidden&&enInicio()&&!document.body.classList.contains('aitona')&&toca();
  if(si&&!raf){if(!cv.isConnected)document.body.appendChild(cv);cv.style.display='';if(!F.length||W!==innerWidth||H!==innerHeight)mide();ant=performance.now();raf=requestAnimationFrame(pinta);}
  else if(!si&&raf){cancelAnimationFrame(raf);raf=0;cv.style.display='none';}}
const bot=document.getElementById('nvBot');
function ponBot(){if(!bot)return;bot.textContent=uvas?'🍇':'❄️';bot.classList.toggle('no',!nieve);const q=uvas?'las uvas':'la nieve';bot.setAttribute('aria-label',(nieve?'Quitar ':'Poner ')+q);bot.setAttribute('aria-pressed',String(nieve));}
if(bot){ponBot();
  bot.onclick=()=>{nieve=!nieve;try{localStorage.setItem('bnaNieve',nieve?'1':'0');}catch(e){}ponBot();mira();};}
addEventListener('resize',()=>{if(raf&&(W!==innerWidth||Math.abs(H-innerHeight)>120))mide();ancho=0;mira();});
document.addEventListener('visibilitychange',mira);
if(typeof window.showTab==='function'){const _st=window.showTab;window.showTab=function(){const r=_st.apply(this,arguments);setTimeout(mira,60);return r;};}
mira();setInterval(mira,1500);
})();
