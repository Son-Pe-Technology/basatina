/* =====================================================================
   💡 ENERGÍA · PRECIO DE LA LUZ POR HORAS (29 dic. 2026, lo pidió Pedro)
   Tarjeta en «Energía»: precio de ahora, las horas más baratas y las 24 horas de hoy o de mañana (sale hacia las 20:15).
   Datos: luz.json, rama «luz» (robot tools/luz.py): PVPC de Red Eléctrica, sin impuestos. Los móviles no piden nada a REE.
   ===================================================================== */
(function(){
const s0=document.getElementById('t-energia'),sum=document.getElementById('enSum');if(!s0||!sum||typeof showTab!=='function')return;
const U='https://raw.githubusercontent.com/Son-Pe-Technology/basatina/luz/luz.json';
const st=document.createElement('style');st.textContent=`
#luzC .lzH{display:grid;grid-template-columns:44px 1fr 66px;gap:8px;align-items:center;font-size:13px;padding:2px 0}
#luzC .lzH i{display:block;height:14px;border-radius:7px;min-width:4px}#luzC .lzH span{text-align:right;font-variant-numeric:tabular-nums}
#luzC .lzH.ya{opacity:.45}#luzC .lzH.on{font-weight:800}
#luzC .lzL{display:flex;gap:14px;flex-wrap:wrap;font-size:12.5px;margin:8px 0 6px}#luzC .lzL b{display:inline-block;width:11px;height:11px;border-radius:3px;margin-right:5px;vertical-align:-1px}`;
document.head.appendChild(st);
const C=document.createElement('div');C.className='card';C.id='luzC';C.style.display='none';sum.after(C);
let D=null,at=0,V=0;const h2=h=>String(h).padStart(2,'0'),ct=p=>(p*100).toLocaleString('es-ES',{minimumFractionDigits:1,maximumFractionDigits:1});
const dia=n=>{const d=new Date();d.setDate(d.getDate()+n);return ymd(d);};
// las «n» horas seguidas más baratas entre las horas de ini a fin
function barato(L,n,ini,fin){let m=null;const M=L.filter(x=>x[0]>=ini&&x[0]<fin);for(let i=0;i+n<=M.length;i++){const a=M.slice(i,i+n).reduce((s,x)=>s+x[1],0)/n;if(!m||a<m.p-1e-9)m={de:M[i][0],a:M[i+n-1][0]+1,p:a};}return m;}
const COL=['#2e7d32','#f0a020','#c0392b'];
// barata, normal o cara según el propio día: ocho horas de cada
function grupo(L){const o=L.map(x=>x[1]).sort((a,b)=>a-b),a=o[Math.floor(o.length/3)-1],b=o[Math.floor(o.length*2/3)-1];return p=>p<=a?0:p<=b?1:2;}
function pinta(){const H=D&&D.dias,man=H&&H[dia(1)],hoy=H&&H[dia(0)];if(!hoy&&!man){C.style.display='none';return;}C.style.display='';if(V&&!man||!hoy)V=man&&!hoy?1:0;
  const L=V?man:hoy,h=new Date().getHours(),g=grupo(L),mx=Math.max(...L.map(x=>x[1])),mn=Math.min(...L.map(x=>x[1])),aho=!V&&L.find(x=>x[0]===h),ini=V?0:h,b=barato(L,2,Math.max(8,ini),23),n=barato(L,2,ini,24),hmn=L.find(x=>x[1]===mn)[0],hmx=L.find(x=>x[1]===mx)[0];
  const kp=(t,v,s)=>`<div><span class="note">${t}</span><b>${v}</b><span class="note">${s}</span></div>`;
  C.innerHTML=`<b>💡 Precio de la luz</b><div class="note">Tarifa regulada (PVPC), en céntimos por kWh, sin impuestos. Si tienes un precio fijo en tu contrato, no te afecta.</div>
   <div class="row" style="margin-top:8px"><button class="btn${V?'':' pri'}" data-v="0">Hoy</button><button class="btn${V?' pri':''}" data-v="1"${man?'':' disabled style="opacity:.55"'}>Mañana${man?'':' (sale a las 20:15)'}</button></div>
   <div class="kpi" style="margin-top:8px">${aho?kp('Ahora, de '+h+' a '+(h+1)+' h',ct(aho[1]),['Hora barata','Hora normal','Hora cara'][g(aho[1])]):kp('La hora más barata',ct(mn),'de '+hmn+' a '+(hmn+1)+' h')}
    ${b?kp('🧺 Para la lavadora',`${b.de}–${b.a} h`,ct(b.p)+' céntimos de media'):n?kp('Lo más barato que queda',`${n.de}–${n.a} h`,ct(n.p)+' céntimos de media'):''}</div>
   <div class="lzL"><span><b style="background:${COL[0]}"></b>Barata</span><span><b style="background:${COL[1]}"></b>Normal</span><span><b style="background:${COL[2]}"></b>Cara</span></div>
   ${L.map(x=>`<div class="lzH${!V&&x[0]<h?' ya':!V&&x[0]===h?' on':''}"><span style="text-align:left">${h2(x[0])} h</span><i style="width:${Math.max(3,x[1]/mx*100)}%;background:${COL[g(x[1])]}"></i><span>${ct(x[1])}</span></div>`).join('')}
   <div class="note" style="margin-top:8px">Para hacerte una idea: una lavadora que gaste 1 kWh cuesta ${ct(mn)} céntimos a las ${hmn} h y ${ct(mx)} a las ${hmx} h, más impuestos. «Barata» y «cara» es comparando las horas del mismo día. «Para la lavadora» son las dos horas seguidas más baratas entre las 8 y las 23 h. ${fuTxt('Red Eléctrica (PVPC, sin impuestos)')}</div>`;
  C.querySelectorAll('[data-v]').forEach(b=>b.onclick=()=>{V=+b.dataset.v;pinta();});}
async function ve(){if(D&&Date.now()-at<20*60e3)return pinta();const j=await casaDatos('luz',U,j=>{const n=new Date();return !!(j.dias&&j.dias[dia(0)]&&(n.getHours()*60+n.getMinutes()<20*60+40||j.dias[dia(1)]));});   // si GitHub va tarde, del HP (casa-datos.js)
  if(j&&j.dias){D=j;at=Date.now();}pinta();}
const _s=showTab;showTab=function(t){const r=_s.apply(this,arguments);if(t==='energia')ve().catch(()=>{});return r;};
window.luzPrueba={barato,grupo};
})();
