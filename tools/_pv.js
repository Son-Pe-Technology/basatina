const fs=require('fs');const ruKm=(a,b)=>{const k=Math.PI/180,x=(b[1]-a[1])*k*Math.cos((a[0]+b[0])/2*k),y=(b[0]-a[0])*k;return Math.hypot(x,y)*6371;};
const largo=L=>{let d=0;for(let i=1;i<L.length;i++)d+=ruKm(L[i-1],L[i]);return d;};
const FUERA=new Set(['track','path','footway','sidewalk','cycleway','mountain_bike','steps','bridleway','pedestrian','pedestrian_crossing']);
function cod6(L){let o='',a=0,b=0;const n=v=>{v=v<0?~(v<<1):v<<1;let s='';while(v>=32){s+=String.fromCharCode((32|(v&31))+63);v>>=5;}return s+String.fromCharCode(v+63);};
  for(const p of L){const x=Math.round(p[0]*1e6),y=Math.round(p[1]*1e6);o+=n(x-a)+n(y-b);a=x;b=y;}return o;}
function trozos(L){const P=[L[0]];for(let i=1;i<L.length;i++){const a=L[i-1],b=L[i],n=Math.max(1,Math.ceil(ruKm(a,b)/.08));for(let k=1;k<=n;k++)P.push([a[0]+(b[0]-a[0])*k/n,a[1]+(b[1]-a[1])*k/n]);}
  const Q=[P[0]];for(const p of P)if(ruKm(Q[Q.length-1],p)>=.04)Q.push(p);const T=[];for(let i=0;i<Q.length-1;i+=400)T.push(Q.slice(i,i+401));return T;}
async function fueraDeCarretera(L,pide){let f=0;
  for(const Q of trozos(L)){if(Q.length<3)continue;let J;
    try{J=await pide({encoded_polyline:cod6(Q),costing:'auto',shape_match:'map_snap',units:'kilometers',filters:{action:'include',attributes:['edge.use','edge.unpaved','edge.length','matched.type','matched.distance_from_trace_point']}});}
    catch(e){if(/suitable|map match/i.test(e.message)){f+=largo(Q);continue;}return null;}
    if(!J||!J.edges||!J.matched_points)return null;
    J.edges.forEach(x=>{if(FUERA.has(x.use)||x.unpaved===true)f+=+x.length||0;});
    const paso=largo(Q)/(Q.length-1);J.matched_points.forEach(m=>{if(m.type==='unmatched'||+m.distance_from_trace_point>35)f+=paso;});}
  return Math.round(f*10)/10;}

const J=f=>{const t=fs.readFileSync(f,'utf8');return JSON.parse(t.slice(t.indexOf('{'),t.lastIndexOf('}')+1));};
let una=0;const pide=async d=>{await new Promise(r=>setTimeout(r,1500));const r=await fetch('https://valhalla1.openstreetmap.de/trace_attributes',{method:'POST',headers:{'Content-Type':'application/json','User-Agent':'BasatiNA prueba'},body:JSON.stringify(d)});const j=await r.json();
 if(!una++)console.log('muestra',JSON.stringify(j).slice(0,500));if(!r.ok){console.log('error',r.status,JSON.stringify(j).slice(0,200));throw new Error(j.error||r.status);}return j;};
(async()=>{const O=J('web/ocio.js').moto;
 for(const r of O.slice(7))console.log('MOTO',r.n,r.km,'fuera:',await fueraDeCarretera(r.line,pide));
 const r=O[2];console.log('VIA',JSON.stringify(r.via),JSON.stringify(r.wp));
 for(const Q of trozos(r.line)){const j=await pide({encoded_polyline:cod6(Q),costing:'auto',shape_match:'map_snap',units:'kilometers',filters:{action:'include',attributes:['edge.use','edge.unpaved','edge.surface','edge.names','edge.length','edge.begin_shape_index','shape','matched.type','matched.distance_from_trace_point']}});
  const S=(t=>{let i=0,a=0,b=0;const L=[];const n=()=>{let r=0,h=0,c;do{c=t.charCodeAt(i++)-63;r|=(c&31)<<h;h+=5;}while(c>=32);return r&1?~(r>>1):r>>1;};while(i<t.length){a+=n();b+=n();L.push([a/1e6,b/1e6]);}return L;})(j.shape);
  j.edges.forEach(e=>{if(FUERA.has(e.use)||e.unpaved)console.log('TRAMO',e.use,e.unpaved,e.surface,e.length,(e.names||[]).join('/'),S[e.begin_shape_index].join(','));});
  let u=0;j.matched_points.forEach(m=>{if(m.type==='unmatched'||m.distance_from_trace_point>35)u++;});console.log('TRAMO sin casar',u,'de',j.matched_points.length);}
})();