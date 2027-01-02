/* =====================================================================
   🌦️ EL TIEMPO DE LAS PANTALLAS 3D, DESDE EL SERVIDOR DE CASA (7 dic. 2026)
   El HP pide cada 3 horas a Open‑Meteo el tiempo de toda Navarra (raspberry/tiempo3d/tiempo3d.py) y lo deja en
   «rutas_casa»/radar/tiempo3d.json. Así «El tiempo en 3D» (lluvia3d.js) y «Viento en 3D» (viento3d.js) no gastan
   el cupo gratis de Open‑Meteo desde cada móvil.
   window.tiempoCasa(b, cols, filas, horas) → {times, H:[{P,C,T,U,V,S,N}], modelo} para la caja b (rejilla cols×filas,
   interpolando entre los puntos del servidor), o null si no hay servidor, el archivo tiene más de 4 horas, no
   cubre la zona o le faltan horas. Con null, cada pantalla pide a Open‑Meteo como antes.
   ===================================================================== */
(function(){
let J=null,JT=0,PIDE=null;
async function archivo(){
  if(J&&Date.now()-JT<10*60e3)return J;
  if(PIDE)return PIDE;
  PIDE=(async()=>{
    // 9 dic. 2026: primero el que prepara GitHub (.github/workflows/tiempo-casa.yml; no necesita llave y no gasta el
    // cupo de casa); si no llega o es viejo, el del HP como antes
    const vale=j=>j&&j.t&&j.P&&Date.now()/1000-j.gen<4*3600;
    try{const r=await fetch('https://raw.githubusercontent.com/Son-Pe-Technology/basatina/tiempo-casa/tiempo3d.json?t='+Math.floor(Date.now()/600000));if(r.ok){const j=await r.json();if(vale(j)){J=j;JT=Date.now();return J;}}}catch(e){}
    let base='';
    try{base=typeof keyGet==='function'?String((await keyGet('rutas_casa'))||'').trim().replace(/\/+$/,''):'';}catch(e){}
    if(!base)return J;
    try{const r=await fetch(base+'/radar/tiempo3d.json?t='+Math.floor(Date.now()/600000));if(r.ok){const j=await r.json();if(j&&j.t&&j.P&&(!J||j.gen>J.gen)){J=j;JT=Date.now();}}}catch(e){}
    return J;})();
  try{return await PIDE;}finally{PIDE=null;}}

const hoyH=()=>{const d=new Date(),p=n=>String(n).padStart(2,'0');return `${d.getFullYear()}-${p(d.getMonth()+1)}-${p(d.getDate())}T${p(d.getHours())}:00`;};

window.tiempoCasa=async function(b,cols,filas,horas){
  const j=await archivo();if(!j)return null;
  if(Date.now()/1000-j.gen>4*3600)return null;                                    // viejo: mejor pedirlo
  const B=j.b,tol=.001;if(b.w<B.w-tol||b.e>B.e+tol||b.s<B.s-tol||b.n>B.n+tol)return null;   // fuera de la zona
  const ah=hoyH();let h0=j.t.findIndex(t=>t>=ah);if(h0<0)return null;
  const hs=Math.min(horas,j.t.length-h0);if(hs<Math.min(horas,6))return null;
  const gc=j.cols,gf=j.filas,dlo=(B.e-B.w)/(gc-1),dla=(B.n-B.s)/(gf-1),n=cols*filas;
  // para cada punto pedido: los 4 puntos del servidor que lo rodean y sus pesos
  const PT=[];for(let r=0;r<filas;r++)for(let c=0;c<cols;c++){
    const lo=b.w+(b.e-b.w)*c/Math.max(1,cols-1),la=b.s+(b.n-b.s)*r/Math.max(1,filas-1);
    const fx=Math.min(gc-1.0001,Math.max(0,(lo-B.w)/dlo)),fy=Math.min(gf-1.0001,Math.max(0,(la-B.s)/dla)),i=Math.floor(fx),k=Math.floor(fy),dx=fx-i,dy=fy-k;
    PT.push([k*gc+i,k*gc+i+1,(k+1)*gc+i,(k+1)*gc+i+1,(1-dx)*(1-dy),dx*(1-dy),(1-dx)*dy,dx*dy]);}
  const mez=(A,p,def)=>{let s=0,w=0;for(let q=0;q<4;q++){const v=A[p[q]];if(v!=null){s+=v*p[4+q];w+=p[4+q];}}return w?s/w:def;};
  const H=[];
  for(let h=h0;h<h0+hs;h++){const P=new Float32Array(n),C=new Float32Array(n),T=new Float32Array(n).fill(10),U=new Float32Array(n),V=new Float32Array(n),S=new Float32Array(n),N=new Float32Array(n);
    // el viento se mezcla como flecha (u, v) y no como grados, para que 350° y 10° no den 180°
    const u=j.S[h].map((s,k)=>s==null||j.D[h][k]==null?null:-(s/3.6)*Math.sin(j.D[h][k]*Math.PI/180)),
          v=j.S[h].map((s,k)=>s==null||j.D[h][k]==null?null:-(s/3.6)*Math.cos(j.D[h][k]*Math.PI/180)),
          nb=j.W[h].map(c=>c==null?null:(c===45||c===48?1:0));
    PT.forEach((p,k)=>{P[k]=mez(j.P[h],p,0);C[k]=mez(j.C[h],p,0);T[k]=mez(j.T[h],p,10);U[k]=mez(u,p,0);V[k]=mez(v,p,0);S[k]=mez(j.S[h],p,0);N[k]=mez(nb,p,0);});
    H.push({P,C,T,U,V,S,N});}
  return {times:j.t.slice(h0,h0+hs),H,modelo:(j.modelo||'AROME')+' · servidor de casa'};};
})();
