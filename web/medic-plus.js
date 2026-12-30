/* =====================================================================
   🌱 PLANTAS MEDICINALES (30 dic. 2026)
   Sustituye a meRender() de servicios-ui.js (la lista ME_P sigue allí). Añade: foto con su autor, con cuál se confunde (las dos fotos),
   qué se coge este mes, quién no debe tomarla y el aviso de tóxica del Ministerio (plantas-toxicas.js).
   Q = lo que dice la ficha de la Agencia Europea de Medicamentos (EMA) de cada planta, leída el 30 dic. 2026:
     n = edad mínima (menores de n años, no) · e = embarazo y lactancia ('no' | 'manz') · x = quién más no debe · c = da sueño, no conducir ·
     h = página de la EMA · s = ficha de una planta hermana
   Sin h: no hay ficha de la EMA. No inventar: se dice que no la hay.
   ===================================================================== */
(()=>{'use strict';
if(typeof ME_P==='undefined')return;
const $=i=>document.getElementById(i),E=s=>String(s==null?'':s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c])),T=t=>typeof trT==='function'?trT(t):t;
const MA='Alergia a las margaritas y otras plantas de su familia.',HI='Problemas de vesícula, de los conductos de la bilis o de hígado.',CR='Enfermedad grave de corazón o de riñón.';
const Q={
'Manzanilla':{e:'manz',x:[MA],h:'matricariae-flos'},
'Manzanilla de Aragón':{e:'no',x:[MA]},
'Té de roca':{x:[MA]},
'Tomillo':{n:12,e:'no',x:['Alergia a plantas de su familia, como el romero o la salvia.'],h:'thymi-herba'},
'Romero':{n:12,e:'no',x:[HI,'En friegas: piel herida o irritada.'],h:'rosmarini-folium'},
'Espliego':{n:12,e:'no',c:1,h:'lavandulae-flos',s:'Lavandula angustifolia'},
'Salvia':{n:18,e:'no',h:'salviae-officinalis-folium'},
'Malva':{n:12,e:'no',h:'malvae-sylvestris-flos'},
'Ortiga':{n:18,e:'no',x:[CR],h:'urticae-herba'},
'Saúco':{n:12,e:'no',h:'sambuci-flos'},
'Tilo':{n:12,e:'no',h:'tiliae-flos'},
'Espino albar':{n:18,e:'no',x:['Problemas de corazón sin que te haya visto el médico.'],h:'crataegi-folium-cum-flore'},
'Hipérico':{n:18,e:'no',x:['Si tomas medicinas: anticonceptivos, antidepresivos, Sintrom u otros anticoagulantes, para el corazón, la epilepsia, el VIH, el cáncer o un trasplante. Puede dejarlas sin efecto o hacerte daño.','Si te van a operar: díselo al médico antes.','En la piel: menores de 12 años. No tomes el sol con el aceite puesto.'],h:'hyperici-herba'},
'Milenrama':{n:12,e:'no',x:[MA],h:'millefolii-herba'},
'Llantén':{n:12,e:'no',x:['Alergia al polen de llantén.'],h:'plantaginis-lanceolatae-folium'},
'Cola de caballo':{n:12,e:'no',x:[CR],h:'equiseti-herba'},
'Diente de león':{n:12,e:'no',x:[MA,HI,'Úlcera de estómago, diabetes, o fallo de riñón o de corazón.'],h:'taraxaci-folium'},
'Hinojo':{n:12,e:'no',x:['Alergia al apio, al anís, al cilantro o al eneldo.'],h:'foeniculi-amari-fructus'},
'Poleo':{e:'nunca',x:['Problemas de hígado.','Niños.']},
'Mastranzo':{},
'Árnica':{n:12,e:'no',x:['Heridas abiertas: solo se pone sobre la piel sana.',MA],h:'arnicae-flos'},
'Gordolobo':{n:12,e:'no',h:'verbasci-flos'},
'Melisa':{n:12,e:'no',c:1,h:'melissae-folium'},
'Valeriana':{n:12,e:'no',c:1,h:'valerianae-radix'},
'Gayuba':{n:18,e:'no',x:['Problemas de riñón.','Hombres: una infección de orina la tiene que ver el médico.'],h:'uvae-ursi-folium'},
'Genciana':{n:18,e:'no',h:'gentianae-radix'},
'Laurel':{}};
/* con cuál se confunde: [nombre científico, nombre, en qué se nota la peligrosa] */
const C={
'Hinojo':['Conium maculatum','Cicuta','Puede matar. Tallo hueco con manchas de color púrpura, flores blancas y mal olor.'],
'Genciana':['Veratrum album','Eléboro blanco','Puede matar. Vive en los mismos montes. Sin flor se parecen mucho: ha causado muertes.'],
'Saúco':['Sambucus ebulus','Yezgo','Es tóxico. No es un arbolito, sino una hierba de menos de dos metros. Huele mal y sus frutos miran hacia arriba.'],
'Cola de caballo':['Equisetum palustre','Cola de caballo de los pantanos','Es tóxica y se parece muchísimo. Si no sabes distinguirlas, no la cojas.'],
'Laurel':['Prunus laurocerasus','Laurel cerezo','Es tóxico. Se planta en setos y jardines. Hojas gruesas y brillantes que no huelen a laurel.']};
const cl=n=>Object.keys(Q).filter(k=>n.startsWith(k)).sort((a,b)=>b.length-a.length)[0];
const M=['enero','febrero','marzo','abril','mayo','junio','julio','agosto','septiembre','octubre','noviembre','diciembre'];
const NOCOGER={'Árnica':1,'Genciana':1};   // escasas o se mueren al arrancarlas
function meses(t){t=t.toLowerCase();if(/todo el año/.test(t))return M.map((_,i)=>i);if(/otoño/.test(t))return [8,9,10];const x=M.map((m,i)=>[t.indexOf(m),i]).filter(a=>a[0]>=0).sort((a,b)=>a[0]-b[0]).map(a=>a[1]);if(!x.length)return [];const r=[];for(let i=x[0];;i=(i+1)%12){r.push(i);if(i===x[x.length-1])break;}return r;}
const cie=s=>{const p=s.match(/\(([A-Z][a-z]+ [a-z-]+)\)/),b=s.split(/ (?:y|subsp\.|\()/)[0];return [b.split(' ').slice(0,2).join(' '),p&&p[1]].filter(Boolean);};
const especies=()=>new Promise(r=>window.ESPECIES?r():svLoad('especies.js','ESPECIES',r));
async function foto(ns,nom){await especies();for(const n of ns){const d=window.bnDetalle&&await bnDetalle(n);if(d){const p=(d[1].ph||[])[0];if(p&&p.t)return `<figure><img src="${E(p.t)}" alt="${E(nom)}" loading="lazy" referrerpolicy="no-referrer"><figcaption><b>${E(nom)}</b><br>${E(T('Foto'))}: ${/^https?:/.test(p.s||'')?`<a href="${E(p.s)}" data-fuu="${E(p.s)}">${E(p.a||T('autor sin nombre'))}</a>`:E(p.a||'')}${p.l?' · '+E(p.l):''}</figcaption></figure>`;}}return '';}
const quien=(k)=>{const q=Q[k]||{},L=[];
  if(q.e==='manz')L.push('Embarazo y lactancia: la infusión normal se puede tomar. Bebés de menos de 6 meses, no.');else if(q.e==='nunca')L.push('Embarazo y lactancia: nunca.');else if(q.e==='no')L.push('Embarazo y lactancia.');
  if(q.n)L.push(`Menores de ${q.n} años.`);(q.x||[]).forEach(x=>L.push(x));if(q.c)L.push('Si vas a conducir: puede dar sueño.');
  const fu=q.h?fuN([['Agencia Europea de Medicamentos: ficha de '+(q.s||k),'https://www.ema.europa.eu/en/medicines/herbal/'+q.h]]):'';
  return `<div class="meQn"><b>⛔ ${E(T('Quién no debe tomarla'))} ${fu}</b>${L.length?`<ul>${L.map(x=>`<li>${E(T(x))}</li>`).join('')}</ul>`:''}<p>${E(T(q.h?(q.s?'La ficha europea es de su hermana, la lavanda común.':''):'No hay ficha europea de esta planta. Si estás embarazada, das el pecho, es para un niño o tomas medicinas, pregunta antes en la farmacia.'))}</p></div>`;};
const tox=ns=>{const t=ns.map(n=>window.plantaToxica?plantaToxica(n):'').find(Boolean);return t&&window.PT_TX?`<div class="meTx"><b>☠️ ${E(T(PT_TX[t][0]))}</b> ${E(T(PT_TX[t][1]))} ${fuN([[PT_FTE[t],PT_URL[t]]])}</div>`:'';};
let MES=false;
window.meRender=function(){const el=$('meList');if(!el)return;monta();const q=SV_N($('meQ').value.trim()),m=new Date().getMonth(),abiertas=new Set([...el.querySelectorAll('details[open]')].map(d=>d.dataset.k));
  const L=ME_P.map((p,i)=>[p,i]).filter(([p])=>(!q||SV_N(p.join(' ')).includes(q))&&(!MES||(!NOCOGER[cl(p[0])]&&meses(p[5]).includes(m))));
  el.innerHTML=L.length?L.map(([p,i])=>{const k=cl(p[0]);return `<details class="meD" data-k="${E(k)}" data-i="${i}"><summary><span><b>${E(p[0])}</b><i>${E(p[1])}</i></span>${C[k]?`<em>⚠️ ${E(T('Se confunde'))}</em>`:''}</summary><div class="meB"></div></details>`;}).join(''):`<div class="note">${E(T(MES?'Este mes no toca recoger ninguna de la lista.':'No hay ninguna planta con eso.'))}</div>`;
  el.querySelectorAll('details').forEach(d=>{d.ontoggle=()=>{if(d.open)abre(d);};if(abiertas.has(d.dataset.k))d.open=true;});};
function abre(d){const b=d.querySelector('.meB');if(b.dataset.ya)return;b.dataset.ya=1;const p=ME_P[+d.dataset.i],k=d.dataset.k,ns=cie(p[1]),c=C[k];
  b.innerHTML=`<div class="meF"></div>${tox(ns)}${c?`<div class="meC"><b>⚠️ ${E(T('No la confundas con'))}: ${E(T(c[1]))} <i>${E(c[0])}</i></b><p>${E(T(c[2]))}</p><div class="me2"></div><p><b>${E(T('Si dudas, no la cojas.'))}</b></p></div>`:''}${quien(k)}
   <dl><dt>${E(T('Se usa'))}</dt><dd>${E(p[2])}</dd><dt>${E(T('Uso tradicional'))}</dt><dd>${E(p[3])}</dd><dt>${E(T('Dónde crece'))}</dt><dd>${E(p[4])}</dd><dt>${E(T('Cuándo'))}</dt><dd>${E(p[5])}${NOCOGER[k]?'. '+E(T('No la cojas: es escasa o se muere al arrancarla.')):''}</dd><dt>${E(T('Ojo'))}</dt><dd>${E(p[6])}</dd></dl>
   <button type="button" class="meV" hidden>${E(T('Ver su ficha y dónde se ha visto'))}</button>`;
  const nom=p[0].split(' (')[0];
  foto(ns,nom).then(async f=>{if(c){const g=await foto([c[0]],c[1]);b.querySelector('.me2').innerHTML=f+g;}else b.querySelector('.meF').innerHTML=f;
    const s=ns.find(n=>(window.ESPECIES?ESPECIES.e:[]).some(o=>o.s===n)),v=b.querySelector('.meV');if(s&&window.bnFicha){v.hidden=false;v.onclick=()=>bnFicha(s);}});}
function monta(){if($('meMes'))return;const st=document.createElement('style');st.textContent=`
#t-medic .meD{border-bottom:1px solid var(--line)}#t-medic .meD>summary{display:flex;align-items:center;justify-content:space-between;gap:8px;min-height:54px;padding:8px 2px;cursor:pointer;list-style:none}#t-medic .meD>summary::-webkit-details-marker{display:none}#t-medic .meD>summary::after{content:"▾";font-size:17px}#t-medic .meD[open]>summary::after{content:"▴"}#t-medic .meD summary span{flex:1;min-width:0}#t-medic .meD summary b{display:block;font-size:17px}#t-medic .meD summary i{font-size:14px}#t-medic .meD summary em{font-style:normal;font-weight:700;font-size:13px;color:#a02c12}
#t-medic .meB{padding:2px 0 16px;font-size:16px;line-height:1.5}#t-medic .meB p{margin:6px 0 0}#t-medic figure{margin:0}#t-medic .meF img{width:100%;height:220px;object-fit:cover;border-radius:14px;display:block}#t-medic figcaption{font-size:13px;line-height:1.35;margin-top:4px;overflow-wrap:anywhere}#t-medic figcaption a{color:inherit}
#t-medic .me2{display:grid;grid-template-columns:1fr 1fr;gap:10px;margin-top:10px}#t-medic .me2 img{width:100%;height:160px;object-fit:cover;border-radius:12px;display:block}
#t-medic .meC,#t-medic .meTx{margin-top:12px;padding:12px;border-radius:14px;background:#fdeee9;color:#5c1a0a}#t-medic .meQn{margin-top:12px;padding:12px;border-radius:14px;background:#fff6df;color:#4a3300}#t-medic .meQn ul{margin:6px 0 0;padding-left:20px}#t-medic .meQn li{background:none!important;border:0!important;padding:2px 0!important;margin:0!important;box-shadow:none!important}
#t-medic dl{margin:12px 0 0}#t-medic dt{font-weight:700;margin-top:8px}#t-medic dd{margin:0}
#t-medic .meV,#meMes{width:100%;min-height:46px;margin-top:12px;border-radius:12px;border:1.5px solid #2f7a3a;background:#fff;color:#1f5a29;font:inherit;font-weight:700;cursor:pointer}#meMes{margin-top:8px}#meMes[aria-pressed=true]{background:#2f7a3a;color:#fff}`;document.head.appendChild(st);
  $('meQ').insertAdjacentHTML('afterend',`<button type="button" id="meMes" aria-pressed="false">${E(T('Qué se coge este mes'))}</button>`);
  $('meMes').onclick=e=>{MES=!MES;e.currentTarget.setAttribute('aria-pressed',MES);meRender();};$('meQ').oninput=()=>meRender();}
try{Object.assign(I18N.eu,{'Quién no debe tomarla':'Nork ez duen hartu behar','Qué se coge este mes':'Zer biltzen den hilabete honetan','Si dudas, no la cojas.':'Zalantzarik baduzu, ez hartu.','Se confunde':'Nahas daiteke'});Object.assign(I18N.en,{'Quién no debe tomarla':'Who should not take it','Qué se coge este mes':'What to pick this month','Si dudas, no la cojas.':'If in doubt, do not pick it.','Se confunde':'Easily confused'});Object.assign(I18N.fr,{'Quién no debe tomarla':'Qui ne doit pas en prendre','Qué se coge este mes':'Que cueillir ce mois-ci','Si dudas, no la cojas.':'Dans le doute, ne la cueillez pas.','Se confunde':'À ne pas confondre'});}catch(e){}
})();
