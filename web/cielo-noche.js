/* =====================================================================
   🌙🪐 ASTRONOMÍA · A QUÉ HORA SALE LA LUNA Y QUÉ PLANETAS SE VEN (29 dic. 2026, lo pidió Pedro)
   En «El cielo de Navarra» (#asHoy), para el pueblo elegido en El tiempo:
   1. Salida y puesta de la Luna de hoy y su tamaño (si está cerca de la Tierra).
   2. Planetas que se ven a simple vista esta noche, con las horas y hacia dónde mirar.
   Todo se calcula en el móvil, sin pedir nada (método de P. Schlyter, «How to compute planetary positions»;
   comprobado con PyEphem en 28 fechas de 2026 a 2029: la Luna, menos de medio minuto; los planetas, centésimas de grado). No cuenta los montes.
   Los eclipses de Luna están en AS_FIJOS (servicios-ui.js).
   ===================================================================== */
(function(){
const R=Math.PI/180,s=x=>Math.sin(x*R),c=x=>Math.cos(x*R),at=(y,x)=>Math.atan2(y,x)/R,rev=x=>((x%360)+360)%360;
const dia=t=>t/864e5+2440587.5-2451543.5;   // días desde el 0 ene. 2000
const kepler=(M,e)=>{let E=M+e/R*s(M)*(1+e*c(M));for(let i=0;i<6;i++)E-=(E-e/R*s(E)-M)/(1-e*c(E));return E;};
function sol(d){const w=282.9404+4.70935e-5*d,e=.016709-1.151e-9*d,M=rev(356.0470+.9856002585*d),E=kepler(M,e),x=c(E)-e,y=Math.sqrt(1-e*e)*s(E);
  const r=Math.hypot(x,y),lo=at(y,x)+w;return {x:r*c(lo),y:r*s(lo),r,L:rev(M+w),M};}
const oblicua=d=>23.4393-3.563e-7*d;
const ecu=(x,y,z,d)=>{const o=oblicua(d),Y=y*c(o)-z*s(o),Z=y*s(o)+z*c(o);return {ra:rev(at(Y,x)),de:at(Z,Math.hypot(x,Y))};};
function orbita(N,i,w,a,e,M){const E=kepler(M,e),x=a*(c(E)-e),y=a*Math.sqrt(1-e*e)*s(E),v=at(y,x),r=Math.hypot(x,y),u=v+w;
  return {x:r*(c(N)*c(u)-s(N)*s(u)*c(i)),y:r*(s(N)*c(u)+c(N)*s(u)*c(i)),z:r*s(u)*s(i),r};}
function luna(d){const S=sol(d),N=125.1228-.0529538083*d,w=318.0634+.1643573223*d,M=rev(115.3654+13.0649929509*d),o=orbita(N,5.1454,w,60.2666,.0549,M);
  let lo=at(o.y,o.x),la=at(o.z,Math.hypot(o.x,o.y)),r=o.r;const L=N+w+M,D=L-S.L,F=L-N,Ms=S.M;
  lo+=-1.274*s(M-2*D)+.658*s(2*D)-.186*s(Ms)-.059*s(2*M-2*D)-.057*s(M-2*D+Ms)+.053*s(M+2*D)+.046*s(2*D-Ms)+.041*s(M-Ms)-.035*s(D)-.031*s(M+Ms)-.015*s(2*F-2*D)+.011*s(M-4*D);
  la+=-.173*s(F-2*D)-.055*s(M-F-2*D)-.046*s(M+F-2*D)+.033*s(F+2*D)+.017*s(2*M+F);r+=-.58*c(M-2*D)-.46*c(2*D);
  return {...ecu(r*c(lo)*c(la),r*s(lo)*c(la),r*s(la),d),r};}
const P={Mercurio:d=>[48.3313+3.24587e-5*d,7.0047+5e-8*d,29.1241+1.01444e-5*d,.387098,.205635+5.59e-10*d,168.6562+4.0923344368*d],
 Venus:d=>[76.6799+2.46590e-5*d,3.3946+2.75e-8*d,54.8910+1.38374e-5*d,.72333,.006773-1.302e-9*d,48.0052+1.6021302244*d],
 Marte:d=>[49.5574+2.11081e-5*d,1.8497-1.78e-8*d,286.5016+2.92961e-5*d,1.523688,.093405+2.516e-9*d,18.6021+.5240207766*d],
 'Júpiter':d=>[100.4542+2.76854e-5*d,1.3030-1.557e-7*d,273.8777+1.64505e-5*d,5.20256,.048498+4.469e-9*d,19.8950+.0830853001*d],
 Saturno:d=>[113.6634+2.38980e-5*d,2.4886-1.081e-7*d,339.3939+2.97661e-5*d,9.55475,.055546-9.499e-9*d,316.9670+.0334442282*d]};
function planeta(n,d){const S=sol(d),q=P[n](d),o=orbita(q[0],q[1],q[2],q[3],q[4],rev(q[5]));let {x,y,z}=o;
  if(n==='Júpiter'||n==='Saturno'){const Mj=19.8950+.0830853001*d,Ms=316.9670+.0334442282*d;let lo=at(y,x),la=at(z,Math.hypot(x,y));
    if(n==='Júpiter')lo+=-.332*s(2*Mj-5*Ms-67.6)-.056*s(2*Mj-2*Ms+21)+.042*s(3*Mj-5*Ms+21)-.036*s(Mj-2*Ms)+.022*c(Mj-Ms)+.023*s(2*Mj-3*Ms+52)-.016*s(Mj-5*Ms-69);
    else{lo+=.812*s(2*Mj-5*Ms-67.6)-.229*c(2*Mj-4*Ms-2)+.119*s(Mj-2*Ms-3)+.046*s(2*Mj-6*Ms-69)+.014*s(Mj-3*Ms+32);la+=-.020*c(2*Mj-4*Ms-2)+.018*s(2*Mj-6*Ms-49);}
    x=o.r*c(lo)*c(la);y=o.r*s(lo)*c(la);z=o.r*s(la);}
  // de la época de la fecha: los elementos ya van referidos al equinoccio del día
  return ecu(x+S.x,y+S.y,z,d);}
// altura y dirección en el cielo desde un sitio
function mira(e,t,la,lo){const d=dia(t),H=rev(sol(d).L+180+(t/36e5%24)*15+lo-e.ra),h=Math.asin(s(la)*s(e.de)+c(la)*c(e.de)*c(H))/R,az=rev(at(s(H),c(H)*s(la)-Math.tan(e.de*R)*c(la))+180);return {h,az};}
const altSol=(t,la,lo)=>{const d=dia(t),S=sol(d);return mira(ecu(S.x,S.y,0,d),t,la,lo).h;};
const altLuna=(t,la,lo)=>{const e=luna(dia(t)),m=mira(e,t,la,lo),p=Math.asin(1/e.r)/R;return {h:m.h-p*c(m.h),az:m.az,r:e.r,sd:.2725*p};};
const cero=(f,a,b)=>{let fa=f(a);for(let i=0;i<22;i++){const m=(a+b)/2,fm=f(m);if((fa<0)===(fm<0)){a=m;fa=fm;}else b=m;}return (a+b)/2;};
// salidas y puestas de la Luna entre dos momentos
function salePone(t0,t1,la,lo){const f=t=>{const m=altLuna(t,la,lo);return m.h+m.sd+.566;},L=[],p=12*6e4;let a=t0,fa=f(a);
  for(let b=t0+p;b<=t1+1;b+=p){const fb=f(b);if((fa<0)!==(fb<0)){const t=cero(f,a,b);L.push({q:fa<0?'sale':'pone',t,az:altLuna(t,la,lo).az});}a=b;fa=fb;}return L;}
// planetas visibles entre el anochecer y el amanecer
const DIR=['norte','noreste','este','sureste','sur','suroeste','oeste','noroeste'];
function planetas(t0,la,lo){const p=10*6e4,out=[];const N=[];for(let t=t0;t<t0+24*36e5;t+=p)N.push([t,altSol(t,la,lo)]);
  for(const n of Object.keys(P)){const bajo=n==='Mercurio'?5:8,osc=n==='Venus'?-4:n==='Júpiter'?-6:n==='Mercurio'?-7:-9;
    const V=N.filter(x=>x[1]<osc).map(x=>[x[0],mira(planeta(n,dia(x[0])),x[0],la,lo)]).filter(x=>x[1].h>=bajo);if(V.length<3)continue;
    const mejor=V.reduce((a,b)=>b[1].h>a[1].h?b:a);out.push({n,de:V[0][0],a:V[V.length-1][0],ini:DIR[Math.round(V[0][1].az/45)%8],fin:DIR[Math.round(V[V.length-1][1].az/45)%8],alto:Math.round(mejor[1].h)});}
  return out.sort((a,b)=>a.de-b.de);}
window.bnCielo={luna,planeta,sol,mira,altSol,altLuna,salePone,planetas,dia};
if(typeof document==='undefined'||typeof asRender!=='function')return;

const hm=t=>{const d=new Date(t);return String(d.getHours()).padStart(2,'0')+':'+String(d.getMinutes()).padStart(2,'0');};
const QUE={Mercurio:'pequeño y muy bajo, hay que buscarlo',Venus:'el punto más brillante, no parpadea',Marte:'rojizo','Júpiter':'muy brillante y blanco',Saturno:'amarillento, sin parpadear'};
const ICO={Mercurio:'🔸',Venus:'✨',Marte:'🔴','Júpiter':'🟠',Saturno:'🪐'};
function pinta(){const el=document.getElementById('asHoy');if(!el)return;const t=(typeof TOWNS!=='undefined'&&TOWNS[TOWN])||['Pamplona',42.8125,-1.6458],la=+t[1],lo=+t[2];
  let b=document.getElementById('cnBox');if(!b){b=document.createElement('div');b.id='cnBox';el.after(b);}
  const n=new Date(),d0=new Date(n);d0.setHours(0,0,0,0);const d1=new Date(d0);d1.setDate(d1.getDate()+1);
  const L=salePone(+d0,+d1,la,lo),S=L.find(x=>x.q==='sale'),Q=L.find(x=>x.q==='pone'),km=Math.round(luna(dia(+n)).r*6378.14/1000)*1000;
  // la noche que toca: de madrugada, la que está acabando; si no, la que viene
  const med=new Date(d0);med.setHours(12);if(n.getHours()<8)med.setDate(med.getDate()-1);const PL=planetas(+med,la,lo);
  const fila=(i,a,s,v)=>`<div class="st" style="align-items:flex-start"><div style="font-size:22px;line-height:1.1">${i}</div><div style="flex:1"><b>${a}</b>${s?`<div class="s">${s}</div>`:''}</div>${v?`<b style="white-space:nowrap">${v}</b>`:''}</div>`;
  b.innerHTML=`<div style="margin-top:12px"><b>🌙 La Luna hoy en ${esc(t[0])}</b>
    ${fila('⬆️','Sale',S?'por el '+DIR[Math.round(S.az/45)%8]:'hoy no sale: lo hace pasada la medianoche',S?hm(S.t):'')}${fila('⬇️','Se pone',Q?'por el '+DIR[Math.round(Q.az/45)%8]:'hoy no se pone: lo hace pasada la medianoche',Q?hm(Q.t):'')}
    <div class="note">Está a unos ${km.toLocaleString('es-ES')} km${km<362000?': más cerca de lo normal, se ve algo más grande':km>402000?': más lejos de lo normal':''}.</div></div>
   <div style="margin-top:12px"><b>🪐 Planetas que se ven ${n.getHours()<8?'esta madrugada':'esta noche'}</b>
    ${PL.length?PL.map(p=>fila(ICO[p.n],p.n,QUE[p.n]+' · '+(p.ini===p.fin?'mira al '+p.ini:'del '+p.ini+' al '+p.fin),hm(p.de)+'–'+hm(p.a))).join(''):'<div class="note">Ninguno a simple vista esta noche.</div>'}
    <div class="note">Si no hay nubes. Horas para un horizonte despejado: con montes alrededor, la Luna y los planetas salen más tarde y se esconden antes.</div></div>`;}
const _a=asRender;asRender=async function(){try{pinta();}catch(e){console.error('cielo-noche',e);}return _a.apply(this,arguments);};
try{svHook('astro',pinta);}catch(e){}
})();
