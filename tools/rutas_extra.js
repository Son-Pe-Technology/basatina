/* 🥾 Lo que cruza cada ruta a pie (30 dic. 2026, repaso de «A pie» con Pedro)
   node tools/rutas_extra.js  →  web/rutas-extra.js   (después de tools/rutas.py; la clave es «nombre|km», porque los códigos cambian en cada pasada)
   Por cada ruta: r = espacios protegidos con norma de perros o de entrada [[clave, nombre, perros, entrada, km dentro]…]
                  c = km por zonas de batida o montería · b = [nombre, metros] de la parada de autobús más cercana a la llegada (solo lineales) */
const fs=require('fs'),vm=require('vm'),W={};W.window=W;const C=vm.createContext(W);
for(const f of ['servicios','caza','rutas','enp-textos'])vm.runInContext(fs.readFileSync('web/'+f+'.js','utf8'),C);
const plus=fs.readFileSync('web/enp-plus.js','utf8'),saca=(a,b)=>{const i=plus.indexOf(a),j=plus.indexOf(b,i);if(i<0||j<0)throw new Error('falta '+a);return plus.slice(i,j);};
vm.runInContext(saca('const PRE={','const ARB=')+saca('const clave=','const tx=')+';window.JUNTOS=epJuntos();',C);
const CLA=r=>/^o/.test(r.id)?r.id:r.n+'|'+Math.round(r.km);   // los «o…» son fijos; los «i…» cambian en cada pasada
const km=(a,b)=>{const r=Math.PI/180,x=(b[1]-a[1])*r*Math.cos((a[0]+b[0])/2*r),y=(b[0]-a[0])*r;return 6371*Math.hypot(x,y);};
const den=(p,r)=>{let c=false;for(let i=0,j=r.length-1;i<r.length;j=i++){const [ay,ax]=r[i],[by,bx]=r[j];if((ay>p[0])!==(by>p[0])&&p[1]<(bx-ax)*(p[0]-ay)/(by-ay)+ax)c=!c;}return c;};
const caja=R=>{let a=99,b=-99,c=99,d=-99;R.forEach(r=>r.forEach(q=>{a=Math.min(a,q[0]);b=Math.max(b,q[0]);c=Math.min(c,q[1]);d=Math.max(d,q[1]);}));return [a,b,c,d];};
const en=(p,o)=>p[0]>=o.x[0]&&p[0]<=o.x[1]&&p[1]>=o.x[2]&&p[1]<=o.x[3]&&o.r.reduce((c,r)=>den(p,r)?!c:c,false);
const TX=W.ENP_TX||{},EP=[];W.JUNTOS.forEach(g=>{const t=TX[g.k]||{};if(!t.p&&!/^(cerrado|reserva)$/.test(t.e||''))return;const m=g.m.find(x=>x.r&&x.r.length);if(m)EP.push({k:g.k,n:g.n,p:t.p||'',e:t.e||'',r:m.r,x:caja(m.r)});});
const CZ=[];for(const k of ['CAZAPE_Pol_ResaqueCazaM','CAZAPE_Pol_Monterias'])((W.CAZA_GEO[k]||{}).f||[]).forEach(f=>f.r&&f.r.length&&CZ.push({r:f.r,x:caja(f.r)}));
const BU=W.SERVICIOS.bus.filter(o=>/^(tuc|bus|nbus)$/.test(o.k)&&o.pt),PASO=.05,out={};
for(const r of W.RUTAS.rutas){const M=[];for(let i=1;i<r.lin.length;i++){const a=r.lin[i-1],b=r.lin[i],n=Math.max(1,Math.round(km(a,b)/PASO));for(let k=0;k<n;k++)M.push([a[0]+(b[0]-a[0])*k/n,a[1]+(b[1]-a[1])*k/n]);}
  const f=r.km/M.length,o={},E=EP.map(e=>[e,M.filter(p=>en(p,e)).length*f]).filter(x=>x[1]>=.1).map(([e,k])=>[e.k,e.n,e.p,e.e,+k.toFixed(1)]);if(E.length)o.r=E;
  const c=M.filter(p=>CZ.some(z=>en(p,z))).length*f;if(c>=.2)o.c=+c.toFixed(1);
  if(!r.circ)[['b',r.lin[r.lin.length-1]],['a',r.lin[0]]].forEach(([q,u])=>{if(q==='a'&&!/^o(7201036|6684758)/.test(r.id))return;   // «a»: el otro extremo, para las etapas que camino-santiago.js da la vuelta
    const b=BU.map(s=>[s,km(u,s.pt)]).sort((x,y)=>x[1]-y[1])[0];if(b&&b[1]<2)o[q]=[b[0].k==='tuc'?'villavesa':'autobús',Math.round(b[1]*100)*10];});
  if(Object.keys(o).length)out[CLA(r)]=o;}
fs.writeFileSync('web/rutas-extra.js','// Lo que cruza cada ruta a pie. Generado por tools/rutas_extra.js\nwindow.RUTAS_X='+JSON.stringify(out)+';\n');
const V=Object.values(out);console.log(W.RUTAS.rutas.length,'rutas · con espacios',V.filter(o=>o.r).length,'· sin perro',V.filter(o=>(o.r||[]).some(e=>/^(no|prohibido)$/.test(e[2]))).length,'· caza',V.filter(o=>o.c).length,'· lineales con parada',V.filter(o=>o.b).length,'de',W.RUTAS.rutas.filter(r=>!r.circ).length,'· sitios',EP.length,'zonas',CZ.length);
W.RUTAS.rutas.filter(r=>((out[CLA(r)]||{}).r||[]).some(e=>/^(no|prohibido)$/.test(e[2]))).slice(0,40).forEach(r=>console.log(r.n,JSON.stringify(out[CLA(r)].r)));
