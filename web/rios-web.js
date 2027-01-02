/* =====================================================================
   🌊 LOS RÍOS EN LA WEB + RESUMEN DE UN VISTAZO (29 dic. 2026, lo pidió Pedro)
   - La web (y el iPhone) no puede leer el SAIH Ebro directamente. El servidor de casa ya lee todas las estaciones
     cada 10 minutos para los avisos de crecida (raspberry/rios/rios_avisos.py) y deja un resumen en
     «rutas_casa»/radar/rios_avisos.json: aquí se pinta eso. En la app se siguen leyendo del SAIH, como siempre.
   - Resumen (web y app): si hay algún río en aviso, arriba del todo en Ríos.
   La CHE autoriza a reproducir sus datos citando el origen (chebro.es, aviso legal): no quitar la fuente.
   ===================================================================== */
(function(){
const $=i=>document.getElementById(i),sec=$('t-caudal'),seg=$('rivSeg');if(!sec||!seg)return;
const WEB=typeof APP==='undefined'||!APP;
const X=s=>String(s==null?'':s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const fN=(v,d)=>typeof fmtN==='function'?fmtN(v,d):Number(v).toFixed(d);
const hora=h=>{const d=new Date(h),hm=d.getHours()+':'+String(d.getMinutes()).padStart(2,'0');
  return d.toDateString()===new Date().toDateString()?hm:d.toLocaleDateString('es-ES',{day:'numeric',month:'short'})+' '+hm;};
const VIEJO=3*3600e3;
// de arriba abajo: [el río, sus afluentes]. Las estaciones que no estén aquí salen al final.
const ORD={arga:[['A152','A159','A313','A323','A324','A069','A004'],['A067','A355','A356','A322','A321','A068','A358','A270']],
 irati:[['A066','A349','A277','A264','A065'],['A326','A079','A368','A259','A325','A064']],
 ega:[['A006','A328','A329','A071','A376','A003'],['A330','A070','A375']],
 aragon:[['A282','A101','A005'],['A268','A063','A073','A086','A327']],
 ebro:[['A120','A002','A284'],['A354','A353','A185','A175']]};
const NOM={arga:'Río Arga',irati:'Río Irati',ega:'Río Ega',aragon:'Río Aragón',ebro:'Río Ebro',bidasoa:'Río Bidasoa'};
// nombres como los usa la app
const NM={A313:'Arga en Burlada',A067:'Ultzama en Olave',A270:'Elorz en Pamplona',A321:'Arakil en Etxarren',A068:'Arakil en Asiain',A006:'Ega en Marañón',A079:'Erro en Urroz-Villa',
 A086:'Cidacos en Garínoain',A327:'Cidacos en Olite',A284:'Ebro en Tudela',A185:'Alhama en Cintruénigo',A349:'Irati en Oroz-Betelu',A101:'Aragón en Yesa (bajo la presa)',A330:'Urederra en Barindano'};
// para hacerse una idea: crecidas ya contadas en «Riadas» (rios-plus.js)
const REF={A323:'En la riada de diciembre de 2021 pasaron 608 m³/s',A284:'En la crecida de diciembre de 2021 pasaron 2.679 m³/s',A002:'En febrero de 2003 pasaron 2.847 m³/s',
 A003:'En diciembre de 2021 llegó a unos 4,6 m',A063:'Récord: 300 m³/s y 4,15 m, en diciembre de 2019',A069:'En enero de 2013 pasaron más de 1.000 m³/s'};
const EST=[['Sin aviso','#43a047'],['Aviso amarillo','#f9a825'],['Aviso naranja','#ef6c00'],['Aviso rojo','#e53935']];
let D=null,DT=0,R='arga',P=null;

async function lee(fuerza){if(D&&!fuerza&&Date.now()-DT<5*60e3)return D;if(P)return P;
  P=(async()=>{const t='?t='+Math.floor(Date.now()/60000);let j=null;
    const pide=async u=>{const c=new AbortController(),tm=setTimeout(()=>c.abort(),8000);try{const r=await fetch(u+t,{cache:'no-store',signal:c.signal});if(!r.ok)return null;const x=await r.json();return x&&x.est&&x.gen?x:null;}catch(e){return null;}finally{clearTimeout(tm);}};
    try{const b=typeof keyGet==='function'?String((await keyGet('rutas_casa'))||'').trim().replace(/\/+$/,''):'';if(b.startsWith('https://'))j=await pide(b+'/radar/rios_avisos.json');}catch(e){}
    // 2 ene. 2027: si el servidor de casa no contesta o lleva más de 30 minutos parado, la copia de fuera (tools/rios_saih.py). Manda la más nueva
    if(!j||Date.now()/1000-j.gen>1800){const k=await pide('https://raw.githubusercontent.com/Son-Pe-Technology/basatina/saih/saih.json');if(k&&(!j||k.gen>j.gen))j=k;}
    if(j&&(!D||j.gen>=D.gen)){D=j;DT=Date.now();}P=null;return D;})();return P;}
const fresca=e=>e.t&&Date.now()-e.t<VIEJO;
const nom=(k,e)=>NM[k]||e.n;

/* ---------- resumen de un vistazo ---------- */
const res=document.createElement('div');res.id='rwRes';res.className='card';res.style.display='none';seg.parentNode.insertBefore(res,seg);
function resumen(){if(!D){res.style.display='none';return;}
  const L=Object.entries(D.est).filter(([,e])=>fresca(e)),av=L.filter(([,e])=>e.lv>=1).sort((a,b)=>b[1].lv-a[1].lv);
  if(!L.length){res.style.display='none';return;}
  const nb=L.some(([,e])=>e.r==='bidasoa')?'':' Del Bidasoa no llegan datos ahora.';
  res.style.display='';res.style.borderLeft='6px solid '+EST[av.length?Math.min(3,Math.floor(av[0][1].lv)):0][1];
  res.innerHTML=av.length?`<b>⚠️ ${av.length===1?'Una estación en aviso':av.length+' estaciones en aviso'}</b>${av.map(([k,e])=>{const s=EST[Math.min(3,Math.floor(e.lv))];
      return `<div class="note" style="margin-top:4px"><span style="display:inline-block;width:11px;height:11px;border-radius:50%;background:${s[1]};margin-right:6px"></span><b>${X(nom(k,e))}</b> · ${s[0].toLowerCase()} · ${fN(e.v,2)} ${e.u==='m'?'m':'m³/s'}</div>`;}).join('')}<div class="note" style="margin-top:4px">Haz caso siempre a los avisos oficiales y al 112.${nb}</div>`
    :`<b>🟢 Ahora no hay ningún río en aviso</b><div class="note">${L.length} estaciones miradas a las ${hora(D.gen*1000)}.${nb}</div>`;}

/* ---------- la lista de la web ---------- */
let vis=null;
function fila(k,e,afl){const ok=fresca(e),s=EST[Math.min(3,Math.max(0,Math.floor(e.lv||0)))],niv=e.u==='m'&&e.v!=null?'nivel '+fN(e.v,2)+' m':'';
  const q=e.q!=null?e.q:e.u!=='m'?e.v:null;
  return `<div class="st"><div><b>${X(nom(k,e))}</b><div class="s">${X([niv,(ok?'':'último dato ')+hora(e.t)].filter(Boolean).join(' · '))} <span class="rwEs" style="background:${ok?s[1]:'#9e9e9e'}">${ok?s[0]:'Sin datos recientes'}</span></div>${REF[k]?`<div class="s">${X(REF[k])}</div>`:''}</div>
    <div class="v">${ok&&q!=null?`${fN(q,q<10?1:0)} <span style="font-size:13px">m³/s</span>`:'—'}</div></div>`;}
function pinta(){if(!vis)return;
  if(!D){vis.innerHTML='<div class="card note">❌ No he podido leer los ríos ahora. Prueba en un rato.</div>';return;}
  const E=D.est,O=ORD[R]||[[],[]],todas=Object.keys(E).filter(k=>E[k].r===R),usa=new Set(O.flat());
  const a=O[0].filter(k=>E[k]),b=O[1].filter(k=>E[k]).concat(todas.filter(k=>!usa.has(k)));
  vis.innerHTML=`<div class="card"><b>🌊 ${NOM[R]} (de arriba abajo)</b>${a.map(k=>fila(k,E[k])).join('')||'<div class="note">Sin datos ahora.</div>'}</div>
   ${b.length?`<div class="card"><b>🏞️ Afluentes</b>${b.map(k=>fila(k,E[k],1)).join('')}</div>`:''}
   <div class="note">Datos provisionales: SAIH Ebro (Confederación Hidrográfica del Ebro), leídos a las ${hora(D.gen*1000)}. Se miran cada 10 minutos.<br>📱 En la app de Android, además: la gráfica de cada estación y la previsión.</div>`;}
async function carga(f){if(vis&&!D)vis.innerHTML='<div class="card note">Cargando los ríos…</div>';await lee(f);resumen();pinta();}

if(WEB){
  vis=document.createElement('div');vis.id='rwRios';const av=$('cauArgaView');av.parentNode.insertBefore(vis,av);
  const st=document.createElement('style');st.textContent='#cauArgaView,#cauRivView,#ecPrev{display:none!important}html body #rwRios .st .s .rwEs{display:inline-block;padding:1px 8px;border-radius:9px;font-size:12px;font-weight:700;color:#fff!important;-webkit-text-fill-color:#fff}';document.head.appendChild(st);
  if($('cauInfo'))$('cauInfo').textContent='';
  const _r=rivShow;
  rivShow=function(r){if(r==='bidasoa'){vis.style.display='none';return _r.apply(this,arguments);}
    R=r;try{RIV=r;}catch(e){}const bv=$('cauBidView');if(bv)bv.style.display='none';
    seg.querySelectorAll('button').forEach(b=>b.classList.toggle('on',b.dataset.r===r));vis.style.display='';carga(false);};
  seg.querySelectorAll('button').forEach(b=>b.onclick=()=>rivShow(b.dataset.r));
  const ref=$('cauRef');if(ref)ref.onclick=()=>carga(true);
}
const _t=showTab;showTab=function(t){const x=_t.apply(this,arguments);if(t==='caudal')carga(false);return x;};
document.addEventListener('visibilitychange',()=>{if(!document.hidden&&sec.classList.contains('on'))carga(false);});
setInterval(()=>{if(!document.hidden&&sec.classList.contains('on'))carga(false);},5*60e3);
window.riosWeb={carga,lee,ORD};
})();
