/* =====================================================================
   Identificar: del resultado de Pl@ntNet a nuestras fichas (30 dic. 2026, Pedro)
   Sustituye a idGo() de index.html: nombre y ficha de Flora y fauna, «¡Lo he visto!», avisos de tóxica / invasora / amenazada,
   consejos para la foto y por qué no se identifican setas. En la web no se puede mandar la foto: se ofrece la app.
   ===================================================================== */
(()=>{'use strict';
const sec=document.getElementById('t-ident'),res=document.getElementById('idRes');if(!sec||!res||typeof idGo!=='function')return;
const T=s=>typeof window.trT==='function'?window.trT(s):s,E=arEsc;
const st=document.createElement('style');st.textContent=`
#t-ident .idC{margin-top:12px;padding:14px;border-radius:16px;background:#fff;color:#1b231d;border:1px solid #d5dbd6}
#t-ident .idC.uno{border:2px solid #2f7a3a}#t-ident .idC *{text-shadow:none!important}
#t-ident .idC .cb{display:flex;gap:12px;align-items:flex-start}#t-ident .idC .cb img{flex:none;width:78px;height:78px;object-fit:cover;border-radius:12px}
#t-ident .idC h3{margin:0;font-size:20px;line-height:1.15;color:#1b231d}#t-ident .idC i{font-size:14.5px;color:#4b5751}
#t-ident .idC .pc{margin-top:7px;font-size:14.5px;color:#1b231d}#t-ident .idC .ba{height:7px;margin-top:4px;border-radius:4px;background:#dfe5e0;overflow:hidden}#t-ident .idC .ba span{display:block;height:100%;border-radius:4px}
#t-ident .idC .bt{display:flex;flex-wrap:wrap;gap:8px;margin-top:12px}#t-ident .idC .bt button{flex:1 1 auto;min-height:48px;padding:0 16px;border-radius:24px;border:2px solid #2f7a3a!important;background:#fff!important;color:#1f5a29!important;font-size:16px;font-weight:700;box-shadow:none!important}
#t-ident .idC .bt button.pr,#t-ident .idC .bt button[aria-pressed=true]{background:#2f7a3a!important;color:#fff!important}
#t-ident .idA{margin-top:10px;padding:11px 13px;border-radius:12px;font-size:15.5px;line-height:1.4;color:#fff;background:#a3210f}#t-ident .idA b{display:block;font-size:17px;color:inherit}#t-ident .idA a{color:inherit;text-decoration:underline;font-size:13.5px}
#t-ident .idA.c{background:#ffe3b0;color:#3a2600}#t-ident .idA.i{background:#5a1f57}#t-ident .idA.p{background:#11151c}
#t-ident .idN{margin:12px 2px 0;font-size:15px;line-height:1.45}
#t-ident .idT{display:flex;flex-wrap:wrap;gap:8px;margin-top:12px}#t-ident .idT a{flex:1 1 110px;display:flex;align-items:center;justify-content:center;min-height:50px;padding:4px 16px;border-radius:25px;background:#a3210f;color:#fff;font-size:16px;font-weight:700;text-decoration:none;text-align:center}#t-ident .idT a+a{flex-basis:100%;white-space:nowrap;background:#fff;color:#1b231d;border:2px solid #a3210f}`;document.head.appendChild(st);

/* ---------- consejos y setas ---------- */
const c1=sec.querySelector('.card');
document.getElementById('idOrg').insertAdjacentHTML('afterend',`<div class="note" id="idCon" style="margin-top:12px"><b>${E(T('Para que acierte'))}</b><br>• ${E(T('Una sola cosa en la foto: una hoja, una flor o un fruto, de cerca y nítido.'))}<br>• ${E(T('Mejor la flor, si la tiene. Es lo que más ayuda.'))}<br>• ${E(T('Si duda, prueba con otra foto de otra parte de la misma planta.'))}</div>`);
const cards=sec.querySelectorAll(':scope>.card');(cards[1]||c1).insertAdjacentHTML('afterend',`<div class="card" id="idSe"><b>🍄 ${E(T('¿Y las setas?'))}</b><div class="note">${E(T('BasatiNA no las identifica por foto, y es a propósito. Hay setas mortales casi iguales a otras que se comen, y una foto no enseña el olor, la base del pie ni el color al cortarla. Enséñasela a un experto o a una sociedad micológica.'))}</div>
 <div class="note" style="margin-top:8px"><b>${E(T('Si alguien se encuentra mal después de comer setas o una planta, llama ya. No esperes a ver si se pasa.'))}</b></div>
 <div class="idT"><a href="tel:112">112</a><a href="tel:915620420">${E(T('Toxicología, 24 horas'))} · 91 562 04 20</a></div></div>`);

/* ---------- en la web: la app o la página de Pl@ntNet ---------- */
if(!APP){const f=c1.querySelector('.row');if(f)f.innerHTML=`<button class="btn pri" id="idApp" style="flex:1">📲 ${E(T('Descargar la app para Android'))}</button><button class="btn" id="idWeb" style="flex:1">🌿 ${E(T('Abrir la web de Pl@ntNet'))}</button>`;
  const n=c1.querySelector('.note');if(n)n.textContent=T('En la app de Android haces la foto y te dice qué planta es. En el ordenador o en el iPhone, puedes hacerlo en la web de Pl@ntNet, el proyecto científico que usamos.');
  const o=document.getElementById('idOrg');o.style.setProperty('display','none','important');document.getElementById('idCon').style.display='none';
  document.getElementById('idApp').onclick=()=>{if(typeof window.nvDescargar==='function')window.nvDescargar();};
  document.getElementById('idWeb').onclick=()=>window.open('https://identify.plantnet.org/es','_blank','noopener');
  const _s=window.showTab;window.showTab=function(t){const r=_s.apply(this,arguments);if(t==='ident'){const x=document.getElementById('idOrgT');if(x)x.style.display='none';}return r;};}

/* ---------- resultado ---------- */
const bi=s=>String(s||'').toLowerCase().split(/\s+/).slice(0,2).join(' ');
function nuestra(x){const L=((window.ESPECIES&&ESPECIES.e)||[]),k=+((x.gbif||{}).id||0),s=bi((x.species||{}).scientificNameWithoutAuthor);
  return (k&&L.find(o=>o.k===k))||L.find(o=>o.tp!=='Fauna'&&bi(o.s)===s)||null;}
const EX=window.FLORA_EXTRA||{};
function avisos(o,s){const h=[],t=window.plantaToxica?plantaToxica(s)||(o?plantaToxica(o.s):''):'';
  if(t)h.push(`<div class="idA${t==='C'?' c':''}"><b>${E(T(PT_TX[t][0]))}</b>${E(T(PT_TX[t][1]))}<br><a href="${PT_URL[t]}" target="_blank" rel="noopener">${E(PT_FTE[t])}</a></div>`);
  if(o&&(EX.inv||[]).includes(o.k))h.push(`<div class="idA i"><b>${E(T('Especie invasora'))}</b>${E(T('Está en el catálogo español de especies exóticas invasoras. No la plantes ni la lleves de un sitio a otro.'))}</div>`);
  if(o&&(EX.pro||{})[o.k])h.push(`<div class="idA p"><b>${E(T(EX.pro[o.k]==='E'?'En peligro de extinción en España':'Vulnerable en España'))}</b>${E(T('No la cortes ni digas dónde está.'))}</div>`);
  return {h:h.join(''),t};}
// la lista de especies se carga al abrir Flora y fauna: aquí hace falta antes
const lista=()=>window.ESPECIES?Promise.resolve():new Promise(ok=>{const f=setTimeout(ok,9000);try{svLoad('especies.js','ESPECIES',()=>{clearTimeout(f);ok();});}catch(e){clearTimeout(f);ok();}});
window.idPinta=async function(j,b64){await lista();const R=(j.results||[]).slice(0,5).filter((x,i)=>!i||(x.score||0)>=.02);if(!R.length){res.innerHTML=`<p class="idN">${E(T('No se ha reconocido ninguna planta. Prueba con otra foto, más cerca de una hoja o una flor.'))}</p>`;return;}
  let nTox=0;const V=[],H=R.map((x,i)=>{const s=x.species||{},sc=s.scientificNameWithoutAuthor||'',o=nuestra(x),a=avisos(o,sc),pc=Math.round((x.score||0)*100),img=(x.images||[])[0],m=o&&o.n===o.s&&((EX.n||{})[o.k]||[])[0],n=m?m:o&&o.n!==o.s?o.n:(s.commonNames||[])[0]||sc;V.push(o);
    if(a.t&&a.t!=='C')i?pc>=5&&nTox++:nTox=-9;
    const visto=o&&window.bnVisto&&bnVisto(o.k);
    return `<div class="idC${i?'':' uno'}"><div class="cb">${img&&img.url?`<img src="${E(img.url.s||img.url.m||'')}" alt="" referrerpolicy="no-referrer">`:''}<div style="flex:1;min-width:0"><h3>${E(n.charAt(0).toUpperCase()+n.slice(1))}</h3><i>${E(sc)}</i>
      <div class="pc"><b>${pc} %</b> · ${E(T(pc>=70?'Muy probable':pc>=35?'Puede ser':'Poco probable'))}</div><div class="ba"><span style="width:${Math.max(3,pc)}%;background:${pc>=70?'#2f7a3a':pc>=35?'#c98a00':'#b3401f'}"></span></div></div></div>${a.h}
      ${o?`<div class="bt"><button class="${i?'':'pr'}" data-f="${i}">${E(T('Ver su ficha'))}</button>${window.bnVisto?`<button data-v="${i}" aria-pressed="${!!visto}">${E(T(visto?'Visto, en Mi cuaderno':'¡Lo he visto!'))}</button>`:''}</div>`
        :i||!window.ESPECIES?'':`<p class="idN" style="margin:10px 0 0">${E(T('No está entre las plantas vistas en Navarra que tenemos. Puede ser de jardín, o que no sea esta.'))}</p>`}</div>`;}).join('');
  const s0=(R[0].score||0);
  res.innerHTML=`${b64?`<img src="data:image/jpeg;base64,${b64}" alt="${E(T('Tu foto'))}" style="display:block;width:100%;max-height:230px;object-fit:cover;border-radius:14px;margin-top:12px">`:''}${s0<.35?`<p class="idN"><b>${E(T('No está seguro.'))}</b> ${E(T('Haz otra foto, más cerca y de una sola hoja o flor.'))}</p>`:''}${nTox>0?`<p class="idN"><b>${E(T('Ojo: entre las posibles hay alguna tóxica.'))}</b></p>`:''}${H}
   <p class="idN"><b>${E(T('Nunca te comas una planta o un fruto por lo que diga una app.'))}</b> ${E(T('Que no salga un aviso no quiere decir que se pueda comer.'))}</p><p class="idN" style="font-size:13.5px">${E(T('Fuente'))}: Pl@ntNet.${j.remainingIdentificationRequests!=null?` ${E(T('Identificaciones que quedan hoy, entre todos:'))} ${+j.remainingIdentificationRequests}.`:''}</p>`;
  res.querySelectorAll('[data-f]').forEach(b=>b.onclick=()=>{const o=V[+b.dataset.f];if(o&&window.bnFicha)bnFicha(o.s);});
  res.querySelectorAll('[data-v]').forEach(b=>b.onclick=()=>{const o=V[+b.dataset.v],s=bnVisto(o.k,true);b.setAttribute('aria-pressed',s);b.textContent=T(s?'Visto, en Mi cuaderno':'¡Lo he visto!');});};

let N=0;
window.idGo=async function(file){const n=++N,di=t=>{if(n===N)res.innerHTML=`<p class="idN">${E(T(t))}</p>`;};
  if(!APP||!window.AndroidNet||!window.AndroidNet.postImage){di('Para identificar hace falta la app de Android puesta al día. Actualízala en Google Play.');return;}
  di('Mirando la foto…');let b64;try{b64=await pbShrink(file);}catch(e){di('No se ha podido abrir esa foto. Prueba con otra.');return;}IDLAST=b64;
  const k=(await keyGet('plantnet'))||(window.bnLlavero&&await window.bnLlavero()?'@llavero':'');if(!k){di('Ahora no se puede identificar. Vuelve a probar en un rato.');return;}
  if(n!==N)return;res.innerHTML=`<img src="data:image/jpeg;base64,${b64}" alt="" style="display:block;width:100%;max-height:230px;object-fit:cover;border-radius:14px;margin-top:12px"><p class="idN" role="status">${E(T('Preguntando a Pl@ntNet…'))}</p>`;
  const pu=PN+'identify/all?lang=es&include-related-images=true&nb-results=5&api-key=',r=await postImg(k==='@llavero'?await window.bnUrl('plantnet',pu+'{K}'):pu+encodeURIComponent(k),b64,'images','organs='+IDORG);if(n!==N)return;
  let j=null;try{j=JSON.parse(r.body);}catch(e){}
  if(!j||!j.results){di(r.code===404?'No se ha reconocido ninguna planta. Prueba con otra foto, más cerca de una hoja o una flor.':r.code===429?'Se han gastado las identificaciones gratuitas de hoy. Mañana más.':'No se ha podido identificar. Mira si tienes conexión y vuelve a probar.');return;}
  await lista();if(n===N)window.idPinta(j,b64);};
document.getElementById('idF')&&(document.getElementById('idF').onchange=e=>{const f=e.target.files&&e.target.files[0];if(f)window.idGo(f);e.target.value='';});
})();
