/* =====================================================================
   🤖 IA DE BASATINA EN LA APP (23 nov. 2026) — se carga el último
   1. Noticias → «Noticias de BasatiNA»: las que escribió la IA y vosotros publicasteis (con las fuentes en pequeño, enlazadas, junto a «Redacción»).
   2. Noticias → «Borradores de la IA» (solo Administrador): leer, corregir, Publicar o Descartar.
      Los borradores están en un repositorio PRIVADO (Son-Pe-Technology/basatina-borradores, ia_borradores.json):
      solo los ve quien tenga una llave con acceso a él. Al Publicar, la noticia se copia a
      noticias/ia_publicadas.json (público), que es lo que ve todo el mundo.
   3. Inicio → «Navarra hoy»: el resumen de la mañana (noticias/navarra_hoy.json), arriba de «Ahora en Navarra».
   Los archivos los prepara el robot (tools/ia_noticias.py y tools/ia_hoy.py, .github/workflows/ia.yml).
   ===================================================================== */
(function(){
const $=id=>document.getElementById(id);
const PUB_PATH='noticias/ia_publicadas.json',PUB_DEF={items:[]},HOY_PATH='noticias/navarra_hoy.json';
/* borradores: repositorio privado, leído y escrito con la llave del móvil */
const BR_REPO='https://api.github.com/repos/Son-Pe-Technology/basatina-borradores',BR_API=BR_REPO+'/contents/ia_borradores.json';
const brH=()=>({Authorization:'Bearer '+ghTok(),Accept:'application/vnd.github+json'});
let BR={d:{items:[]},sha:null};
async function brLoad(){let r,j;try{r=await fetch(BR_API+'?t='+Date.now(),{headers:brH(),cache:'no-store',signal:conTope(20000)});if(r.ok)j=await r.json();}
  catch(e){throw new Error('GitHub no contesta. Mira la conexión y vuelve a probar.');}
  if(r.ok){BR={d:JSON.parse(ub64(j.content)),sha:j.sha};return BR.d;}
  if(r.status===404){const q=await fetch(BR_REPO,{headers:brH(),cache:'no-store'});
    if(!q.ok)throw new Error('La llave de este móvil no tiene acceso al repositorio basatina-borradores');
    BR={d:{items:[]},sha:null};return BR.d;}
  throw new Error('GitHub respondió '+r.status);}
async function brEdit(fn,msg){await brLoad();fn(BR.d);
  const r=await fetch(BR_API,{method:'PUT',headers:Object.assign({'Content-Type':'application/json'},brH()),
    body:JSON.stringify({message:msg+' ('+(edName()||'app')+')',content:b64u(JSON.stringify(BR.d,null,1)),sha:BR.sha||undefined})});
  if(!r.ok)throw new Error('No se pudo guardar ('+r.status+')');BR.sha=(await r.json()).content.sha;}
const X=s=>String(s==null?'':s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
/* 1 ene. 2027 (Sonia): negrita en las noticias. En el texto se escribe **Viento** (lo pone solo el botón «Negrita» al corregir)
   y en el lector sale en negrita; en los resúmenes y en el Inicio se quitan los asteriscos. */
const NEG=/\*\*(?=\S)([^*\n]*[^*\s])\*\*/g;
const iaNeg=p=>X(p).replace(NEG,'<b>$1</b>');
const iaSin=t=>String(t==null?'':t).replace(NEG,'$1');
window.iaSin=iaSin;
const NEG_B='<div class="iaNegF"><button type="button" class="btn iaNegB"><b>N</b>&nbsp; Negrita</button><span>Selecciona la palabra o la frase y toca el botón.</span></div>';
function negrita(ta){let a=ta.selectionStart,b=ta.selectionEnd;const v=ta.value;
  while(a<b&&/\s/.test(v[a]))a++;while(b>a&&/\s/.test(v[b-1]))b--;
  if(a===b)return toast('Selecciona primero la palabra o la frase');
  let s=v.slice(a,b);
  if(v.slice(a-2,a)==='**'&&v.slice(b,b+2)==='**'){a-=2;b+=2;}   // ya estaba en negrita: se quita
  else if(s.includes('**'))s=s.replace(/\*\*/g,'');
  else s=s.split('\n').map(l=>l.trim()?'**'+l.trim()+'**':l).join('\n');
  ta.value=v.slice(0,a)+s+v.slice(b);ta.focus();ta.setSelectionRange(a,a+s.length);ta.dispatchEvent(new Event('input',{bubbles:true}));}
document.addEventListener('pointerdown',e=>{if(e.target.closest&&e.target.closest('.iaNegB'))e.preventDefault();});   // que no se pierda la selección
document.addEventListener('click',e=>{const b=e.target.closest&&e.target.closest('.iaNegB');if(!b)return;
  const c=b.closest('.iaEd,.iaB'),ta=c&&c.querySelector('.iaIx');if(ta)negrita(ta);});
const abre=u=>{if(window.amAbre)amAbre(u);else if(typeof APP!=='undefined'&&APP&&window.AndroidNet&&AndroidNet.openUrl)AndroidNet.openUrl(u);else window.open(u,'_blank');};
const cuando=d=>{try{return typeof hace==='function'?hace(d):new Date(d).toLocaleString('es-ES');}catch(e){return '';}};
const st=document.createElement('style');st.textContent=`
/* 5 dic. 2026 (Pedro: «más elegantes»): tarjetas con foto, tema de color y entradilla; al tocar se abre el lector (#iaLec) */
#iaPub>b{display:block;font-size:18px;font-weight:900;margin-bottom:4px}
#iaPub .iaN{padding:10px 0;border-top:1px solid #eef2ec}#iaPub .iaN:first-of-type{border-top:none}
#iaPub .iaDia{margin:14px 0 2px;font-size:12px;font-weight:800;letter-spacing:.06em;text-transform:uppercase;color:#2e6b34}#iaPub .iaDia+.iaN{border-top:none}
#iaPub .iaDest{background:#f3f8f0;border-radius:14px;padding:12px;border:1px solid #dbe8d3}#iaPub .iaDest .iaT{font-size:1.12em}
#iaPub .iaN.iaTi{background:#e8f3fb;border:1px solid #b9dcf3!important;border-radius:16px;padding:12px;margin:8px 0 10px}#iaPub .iaN.iaTi+.iaN{border-top:none}
#iaPub .iaCard{display:flex;gap:12px;cursor:pointer;-webkit-tap-highlight-color:transparent}
#iaPub .iaCard:active{opacity:.75}
#iaPub .iaTh{flex:none;width:92px;height:92px;border-radius:14px;background:linear-gradient(135deg,var(--c1),var(--c2)) center/cover no-repeat;
 display:flex;align-items:center;justify-content:center;color:#fff;font-weight:900;font-size:30px;box-shadow:0 2px 8px rgba(0,0,0,.12)}
#iaPub .iaCt{flex:1;min-width:0}
#iaPub .iaK{font-size:11px;font-weight:900;letter-spacing:.06em;text-transform:uppercase;color:var(--c1)}
#iaPub .iaT{font-family:Georgia,'Times New Roman',serif;font-weight:700;font-size:17px;line-height:1.22;color:#1a1f1c;margin:2px 0 4px;
 display:-webkit-box;-webkit-line-clamp:3;-webkit-box-orient:vertical;overflow:hidden}
#iaPub .iaEx{font-size:13.5px;line-height:1.4;color:#4a544e;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden}
#iaPub .iaM{font-size:12px;color:#7b857f;margin-top:4px}
/* lector a pantalla completa */
#iaLec{position:fixed;inset:0;z-index:9000;background:#fbfaf7;overflow-y:auto;-webkit-overflow-scrolling:touch;animation:iaSube .25s ease-out}
@keyframes iaSube{from{transform:translateY(24px);opacity:0}to{transform:none;opacity:1}}
#iaLec .lcBar{position:sticky;top:0;z-index:2;display:flex;align-items:center;gap:10px;padding:10px 12px;background:rgba(251,250,247,.94);
 backdrop-filter:blur(8px);border-bottom:1px solid rgba(0,0,0,.06)}
#iaLec .lcBar button{border:none;background:#fff;border-radius:50%;width:38px;height:38px;font-size:20px;box-shadow:0 1px 4px rgba(0,0,0,.15);cursor:pointer}
#iaLec .lcBar span{font-weight:800;font-size:14px;color:#5b6660}
#iaLec .lcBar span{flex:1}
#iaLec .lcBar .lcLogo{width:42px;height:42px;border-radius:50%;background:#fff;box-shadow:0 1px 4px rgba(0,0,0,.15);object-fit:contain;padding:3px;box-sizing:border-box}   /* 9 dic. 2026 (Pedro): el logo de BasatiNA en nuestras noticias */
#iaLec .lcCi{display:grid;grid-template-columns:1fr 1fr;gap:8px;margin:12px 0 4px}#iaLec .lcCi div{background:#eaf3ec;border-radius:13px;padding:9px 11px;min-width:0}#iaLec .lcCi b{display:block;font-size:20px;font-weight:900;line-height:1.15;color:#1f5f38}#iaLec .lcCi span{display:block;font-size:13px;line-height:1.3;color:#3b463f;margin-top:2px}
#iaLec .lcFoto{position:relative;height:230px;background:linear-gradient(135deg,var(--c1),var(--c2)) center/cover no-repeat}
#iaLec .lcFoto small{position:absolute;right:8px;bottom:6px;font-size:10px;color:#fff;text-shadow:0 1px 3px rgba(0,0,0,.7)}
#iaLec .lcIn{max-width:680px;margin:0 auto;padding:18px 20px 40px}
#iaLec .lcK{display:inline-block;font-size:11.5px;font-weight:900;letter-spacing:.08em;text-transform:uppercase;color:#fff;
 background:linear-gradient(90deg,var(--c1),var(--c2));padding:4px 10px;border-radius:999px}
#iaLec h1{font-family:Georgia,'Times New Roman',serif;font-size:26px;line-height:1.18;font-weight:700;color:#141816;margin:12px 0 8px}
#iaLec .lcM{font-size:13px;color:#7b857f;padding-bottom:14px;border-bottom:1px solid #e7e4dc;margin-bottom:16px}
#iaLec .lcTx p{font-family:Georgia,'Times New Roman',serif;font-size:17.5px;line-height:1.62;color:#262b28;margin:0 0 14px}
#iaLec .lcTx.lcVar p:first-child{font-size:19px;line-height:1.5;color:#141816;font-weight:600}
#iaLec .lcTx p b{font-weight:800;color:#101311}#iaLec .lcTx.lcVar p.lcNg:first-child{font-weight:400}   /* si el primer párrafo lleva negrita, el resto en normal para que destaque */
.iaNegF{display:flex;align-items:center;gap:10px;margin-top:6px}.iaNegF .btn{flex:none}.iaNegF span{font-size:12.5px;color:#5b6660;line-height:1.35}
#iaLec .lcRed{font-size:11.5px;color:#8a938d;font-style:italic;margin-top:22px;line-height:1.6}
#iaLec .lcRed .lcFu{font-style:normal}
#iaLec .lcRed a{color:#3d7031;font-weight:700;text-decoration:underline;cursor:pointer}
#iaLec .lcPie{font-size:11.5px;color:#9aa29d;margin-top:18px}
#iaPub .iaPie{font-size:11.5px;color:#7b857f;margin-top:8px}
#iaAdm .iaB{border:1px solid #e3e8e1;border-radius:14px;padding:10px;margin-top:10px;background:#fff}
#iaAdm .iaB.duda{border-color:#f0b429;background:#fffaf0}
#iaAdm .iaB input,#iaAdm .iaB textarea{width:100%;box-sizing:border-box;font:inherit;font-size:14px;border:1px solid #dfe6dc;border-radius:10px;padding:8px;margin-top:6px}
#iaAdm .iaB textarea{min-height:120px}
#iaAdm .iaD{color:#9a5b00;font-size:13px;margin-top:6px}#iaAdm .iaD li{margin:2px 0}
#iaAdm .iaF{font-size:12.5px;color:#5b6660;margin-top:6px}#iaAdm .iaF a{color:#3d7031;cursor:pointer}
/* 31 dic. 2026: enlaces a la noticia en cada medio, al revisar */
.iaMes{margin:10px 0 4px;padding:10px 12px;border-radius:14px;background:#f3f8f0;border:1px solid #dbe8d3}
.iaMes>b{font-size:14.5px}.iaMes .iaMe{display:block;padding:8px 0;border-top:1px solid #dbe8d3;cursor:pointer;text-decoration:none}
.iaMes .note+.iaMe{margin-top:6px}.iaMes .iaMeF{display:block;font-size:12px;font-weight:800;color:#2e6b34}.iaMes .iaMeF i{font-style:normal;font-weight:400;color:#5b6660}
.iaMes .iaMeT{display:block;font-size:14px;line-height:1.35;color:#1a1f1c;text-decoration:underline;text-decoration-color:#9dbb95;text-underline-offset:2px}
.iaMes .iaMeS{font-size:12px;font-weight:800;color:#8a5a00;margin:8px 0 4px}.iaMes .iaMeB{width:100%;margin-top:8px}
.iaMeD summary{cursor:pointer;font-size:14px;font-weight:700;color:#2e6b34;padding:10px 0 2px}
.iaDat .iaDt{font-size:13px;font-weight:800;color:#8a5a00;margin:14px 0 2px}.iaDat .iaDf{padding:7px 0;border-top:1px solid #dbe8d3}.iaDat .iaDt+.iaDf{border-top:none}
.iaDat .iaDf b{display:block;font-size:13.5px;color:#1f5f38}.iaDat .iaDf span{display:block;font-size:14px;line-height:1.4;color:#1a1f1c}
#iaAdm .iaBt{display:flex;gap:8px;flex-wrap:wrap;margin-top:8px}
/* 28 nov. 2026: Corregir y Retirar, dos botones iguales debajo de quién la publicó */
#iaPub .iaBt.iaBt2{display:grid!important;grid-template-columns:1fr 1fr;gap:8px;margin-top:8px}#iaPub .iaBt.iaBt2 .iaM{grid-column:1/-1}#iaPub .iaBt.iaBt2 .iaRv{grid-column:1/-1}#iaPub .iaBt.iaBt2 .btn{width:100%;margin:0;justify-content:center;text-align:center}
#iaHoy{background:#fff;border-radius:20px;border:1px solid rgba(29,45,35,.06);box-shadow:0 4px 16px rgba(29,45,35,.08);padding:14px 16px;margin:0 0 12px}
#iaHoy .iaHk{display:flex;align-items:center;gap:8px;color:#b26a00;font-weight:900;font-size:14px}
#iaHoy .iaHt{font-weight:900;font-size:17px;margin:4px 0 6px;line-height:1.25}
#iaHoy ul{margin:0;padding-left:18px}#iaHoy li{font-size:14px;line-height:1.4;margin:3px 0;color:#2a302c}
#iaHoy .iaPie{font-size:11px;color:#7b857f;margin-top:6px}`;
document.head.appendChild(st);

/* 31 dic. 2026 (Sonia): al revisar una noticia (borrador o ya publicada, solo Administrador), un recuadro con los enlaces
   a la misma noticia en cada medio, para comparar cómo está contada y distanciarse más del original:
   1) los medios con los que se hizo, 2) otros titulares de noticias.json que parecen contar lo mismo (los busca el móvil
   por palabras en común, sin IA) y 3) un botón que la busca en Google Noticias (para los medios que no leemos). */
const VACM=new Set('sobre entre desde hasta tras ante para como esta este estos estas sera seran segun contra donde cuando navarra navarro navarros navarras pamplona iruna gobierno foral anos nueva nuevo nuevos nuevas primera primer hace ultima ultimo personas todo toda todos todas durante mejor mejores dice millones euros'.split(' '));
const palM=t=>new Set((String(t||'').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').match(/[a-z0-9]+/g)||[])
  .filter(w=>w.length>3&&!VACM.has(w)).map(w=>w.replace(/(es|s)$/,'').slice(0,7)));
let TIT=[];   // titulares de los medios (los mismos de «Titulares de Navarra», último día)
async function titLoad(){try{TIT=(await jsLoad('noticias/noticias.json',{items:[]})).items||[];}catch(e){TIT=[];}return TIT;}
function otrosMedios(x){const us=new Set((x.fuentes||[]).map(f=>f.u)),df={},P=TIT.map(n=>palM(n.t));
  P.forEach(a=>a.forEach(w=>df[w]=(df[w]||0)+1));const peso=w=>Math.log((TIT.length+1)/((df[w]||0)+1));
  const T=[x.titulo_es||x.titulo].concat((x.fuentes||[]).map(f=>f.t||(TIT.find(n=>n.u===f.u)||{}).t)).filter(Boolean).map(palM);
  return TIT.map((n,i)=>{let s=0;if(!us.has(n.u))T.forEach(b=>{let k=0,q=0,ta=0,tb=0;P[i].forEach(w=>{ta+=peso(w);if(b.has(w)){k++;q+=peso(w);}});b.forEach(w=>tb+=peso(w));
      if(k>=3)s=Math.max(s,q/Math.max(1,Math.min(ta,tb)));});return {n,s};})
    .filter(r=>r.s>=.45).sort((a,b)=>b.s-a.s).slice(0,6).map(r=>r.n);}
function mediosHTML(x){if(iaDatos(x))return '';   // El tiempo y el empleo salen de datos, no de otros medios
  const fila=(f,t,u,et)=>`<a class="iaMe" data-u="${X(u)}"><span class="iaMeF">${X(f)}${et?` <i>${et}</i>`:''}</span><span class="iaMeT">${X(t||'Abrir la noticia')}</span></a>`;
  const vis=new Set(),F=(x.fuentes||[]).filter(f=>f.u&&!vis.has(f.u)&&vis.add(f.u)),O=otrosMedios(x);
  return `<div class="iaMes"><b>📰 La misma noticia en los medios</b><div class="note">Ábrelas para comparar la estructura y los datos con la nuestra.</div>
    ${F.map(f=>fila(f.f,f.t||(TIT.find(n=>n.u===f.u)||{}).t,f.u,x.leidas?(x.leidas.includes(f.f)?'texto leído por la IA':'solo el titular'):'')).join('')}
    ${O.length?`<div class="iaMeS">Parecen contar lo mismo (no se usaron)</div>${O.map(n=>fila(n.f,n.t,n.u,'')).join('')}`:''}
    <button class="btn iaMeB" data-u="https://news.google.com/search?q=${encodeURIComponent((x.titulo_es||x.titulo||'')+(/navarra|pamplona/i.test(x.titulo||'')?'':' Navarra'))}&hl=es&gl=ES&ceid=ES:es">🔎 Buscar en más medios</button></div>`;}

/* 1 ene. 2027 (Sonia): en las noticias hechas con datos (el tiempo y el agua) los enlaces van a la portada de cada fuente y no
   sirven para contrastar. El robot guarda en x.tabla los datos que usó ([[título, [[nombre, texto], …]], …]) y aquí se
   enseñan, solo a los administradores. Los borradores de antes solo traen x.datos (una lista corta). */
function datosHTML(x,abierto){const T=(Array.isArray(x.tabla)&&x.tabla.length)?x.tabla:iaDatos(x)&&(x.datos||[]).length?[['',x.datos.map(d=>{const m=String(d.dato||'').match(/^([^:]+): (.+)$/);return m?[m[1],m[2]]:[d.dato||'',''];})]]:null;
  if(!T)return '';
  return `<details class="tech iaMeD iaDat"${abierto?' open':''}><summary>📊 Datos que usó el robot</summary><div class="iaMes"><div class="note">Son los datos tal cual, sin pasar por la IA. ${x.tabla?'Si una cifra del texto no está aquí, o es de otro sitio, corrígela o quítala.':'Esta noticia solo trae una lista corta: puede haber cifras bien puestas en el texto que aquí no salgan.'}</div>${
    T.map(([t,F])=>`${t?`<div class="iaDt">${X(t)}</div>`:''}${(F||[]).map(([a,b])=>`<div class="iaDf"><b>${X(a)}</b><span>${X(b)}</span></div>`).join('')}`).join('')}</div></details>`;}

/* ---------- 1 y 2 · en Noticias ---------- */
/* 4 dic. 2026 (revisión legal): cada noticia dice quién la ha redactado. Lo pide el art. 50.4 del Reglamento europeo de IA
   para textos de interés público publicados sin revisión humana. No quitarlo.
   5 dic. 2026 (Pedro): más discreto, en pequeño al final de la noticia, a la vista al abrirla (no escondido tras otro toque):
   22 dic. 2026 (Pedro): la firma es «Redacción BasatiNA». Si salió sola y nadie la ha revisado, añade «hecha con IA» y de
   dónde salen los datos (no quitar: es lo que pide el 50.4). Con el botón «Revisada» (x.rev) o publicada a mano desde los
   borradores queda «Redacción BasatiNA» a secas: una persona la ha leído y responde de ella. */
const iaSola=x=>!!x.auto&&!x.rev;
/* ¿la noticia del tiempo sirve ahora? La de hoy sí; la de «tarde y noche» de ayer, también hasta las 6 de la mañana */
const tiFecha=d=>`tiempo-${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`;
const tiVale=x=>{if(!x||!x.titulo)return false;const h=new Date();if(x.id===tiFecha(h))return true;
  const a=new Date(h);a.setDate(a.getDate()-1);return h.getHours()<6&&x.id===tiFecha(a)&&/-tarde$/.test(x.clave||'');};
window.tiVale=tiVale;
const iaDatos=x=>/^(tiempo|empleo)-/.test(x.id||'')||!!x.clave;   // hecha con datos, no con lo que cuentan los medios
function iaFirma(x){const F=[...new Set((x.fuentes||[]).map(g=>g.f))],lista=F.length>1?F.slice(0,-1).join(', ')+' y '+F[F.length-1]:F[0]||'';
  return 'Redacción BasatiNA'+(iaSola(x)?', hecha con IA'+(iaDatos(x)?(lista?', con datos de '+lista:''):', contrastada con varios medios'):x.titulo_es?' · traducida al euskera con IA':'');}
window.iaSola=iaSola;
/* 25 dic. 2026 (Pedro): el logo de BasatiNA, solo en las noticias que publica el equipo (a mano o con «Revisada») o que
   retoca con «Corregir». Las que salen solas y nadie ha tocado, sin logo. La firma con IA no cambia: va por iaSola. */
const iaNuestra=x=>!!x&&!x.med&&(!iaSola(x)||!!x.corregida);
window.iaNuestra=iaNuestra;
function sitio(){const sec=$('t-noticias'),nc=$('nwC');if(!sec||!nc)return null;const ref=nc.closest('.card')||sec.querySelector('.card');
  if(!$('iaPub')){ref.insertAdjacentHTML('beforebegin','<div class="card" id="iaPub" style="display:none"></div><div class="card tech" id="iaAdm"><b>🤖 Borradores de la IA</b><div class="note">Cargando…</div></div>');}
  return true;}
const adminOk=()=>typeof TECH!=='undefined'&&TECH&&typeof ghTok==='function'&&!!ghTok();
/* colores por tema (los mismos que en el Inicio) y foto del tema (temas-fotos: window.tfFoto) */
const IA_CAT={'Deportes':['#0d47a1','#42a5f5'],'Economía':['#1b5e20','#66bb6a'],'Sociedad':['#ad1457','#f06292'],'Cultura':['#5b1f8a','#ab47bc'],
 'Salud':['#006064','#26c6da'],'Educación':['#e65100','#ffa726'],'Medio ambiente':['#33691e','#9ccc65'],'Navarra':['#b71c1c','#ef5350'],
 'Pamplona':['#b71c1c','#ef5350'],'Sucesos':['#37474f','#78909c'],'El tiempo':['#01579b','#4fc3f7'],'Navarros por el mundo':['#bf360c','#ff8a65']};
const iaCol=c=>IA_CAT[c]||['#2e6b2a','#7cb342'];
const iaFoto=x=>{try{return window.tfFoto?tfFoto(x.titulo_es||x.titulo,x.id,x.cat):null;}catch(e){return null;}};
// el texto viene en párrafos separados por una línea en blanco (las antiguas, en un solo bloque)
const iaParr=t=>String(t||'').split(/\n\s*\n|\n/).map(p=>p.trim()).filter(Boolean);
let IA_PUB=[];
// «hace 20 min», «hace 3 h», «ayer», «hace 4 días» (como en el Inicio)
const iaHace=d=>{const m=Math.round((Date.now()-Date.parse(d))/60e3);if(!(m>=0))return '';
  if(m<60)return 'hace '+Math.max(1,m)+' min';if(m<24*60)return 'hace '+Math.round(m/60)+' h';
  const dd=Math.round(m/1440);return dd<=1?'ayer':'hace '+dd+' días';};
function iaCierra(){const L=$('iaLec');if(L)L.remove();document.body.style.overflow='';}
const iaEU=x=>window.iaEU?window.iaEU(x):x;   // 21 dic. 2026: en euskera si la noticia lo tiene
function iaLeer(id){const x=iaEU(IA_PUB.find(y=>y.id===id));if(!x)return;iaCierra();
  const c=iaCol(x.cat),f=iaFoto(x),k=f&&window.tfCred?tfCred(f):null;
  const fu=(x.fuentes||[]).filter((g,i,a)=>a.findIndex(y=>y.f===g.f)===i);
  const L=document.createElement('div');L.id='iaLec';L.style.cssText=`--c1:${c[0]};--c2:${c[1]}`;
  L.innerHTML=`<div class="lcBar"><button aria-label="Volver">‹</button><span>Noticias de BasatiNA</span>${iaNuestra(x)?`<img class="lcLogo" src="logo.png" alt="BasatiNA" onerror="this.style.display='none'">`:''}</div>
   <div class="lcFoto"${f?` style="background-image:url('${X(f)}')"`:''}>${k?`<small>${X(k.txt)}</small>`:''}</div>
   <div class="lcIn"><span class="lcK">${X(x.cat||'Navarra')}</span><h1>${X(x.titulo)}</h1>
    <div class="lcM">${X([x.pueblo,x.pub?iaHace(x.pub):''].filter(Boolean).join(' · '))}</div>
    ${Array.isArray(x.cifras)&&x.cifras.length?`<div class="lcCi">${x.cifras.map(c=>`<div><b>${X(c[0])}</b><span>${X(c[1])}</span></div>`).join('')}</div>`:''}
    <div class="lcTx${iaParr(x.texto).length>1?' lcVar':''}">${iaParr(x.texto).map(p=>{const h=iaNeg(p);return `<p${h.includes('<b>')?' class="lcNg"':''}>${h}</p>`;}).join('')}</div>
    <div class="lcRed">${fu.length?`<span class="lcFu">Fuentes: ${fu.map(g=>`<a data-u="${X(g.u)}">${X(g.f)}</a>`).join(' · ')}</span><br>`:''}${X(iaFirma(x))}</div>
    <div class="lcPie">${iaDatos(x)?'':'La noticia completa está en cada medio. '}¿Ves un error? Escríbenos a participa@basatina.es y lo corregimos.</div></div>`;
  document.body.appendChild(L);document.body.style.overflow='hidden';
  L.querySelectorAll('a[data-u]').forEach(a=>a.onclick=()=>abre(a.dataset.u));
  try{history.pushState({t:'noticias',lector:1},'');}catch(e){}
  L.querySelector('.lcBar button').onclick=()=>{if(history.state&&history.state.lector)history.back();else iaCierra();};
  if(window.bnCuenta)try{bnCuenta('noticia-leida');}catch(e){}}
window.iaLeer=async id=>{if(!IA_PUB.length){try{IA_PUB=(await jsLoad(PUB_PATH,PUB_DEF)).items||[];}catch(e){}}iaLeer(id);};
// botón «atrás» del móvil: cierra el lector
window.addEventListener('popstate',()=>{if($('iaLec'))iaCierra();});
async function pinta(fresh){if(!sitio())return;pintaAdm();const PD=await jsLoad(PUB_PATH,PUB_DEF,fresh);if(adminOk())await titLoad();
  try{if(window.tfListo)await tfListo;}catch(e){}   // 9 dic. 2026: esperar a la lista de fotos por temas
  // 8 dic. 2026 (Pedro, «Noticias BasatiNA»): sin apartados ni destacada; todas por orden de publicación (las más
  // nuevas arriba) y cada una desaparece a los 5 días.
  const npC='Todo',CINCO=5*864e5;
  const tiX=(PD.items||[]).find(tiVale),tiH=tiX?tiX.id:'';
  // 22 dic. 2026 (Pedro): «El tiempo hoy», fija la primera todo el día y en su recuadro; la de otro día no se enseña
  const P=(PD.items||[]).filter(x=>{const t=Date.parse(x.pub);return !isNaN(t)&&Date.now()-t<CINCO&&(!/^tiempo-/.test(x.id||'')||x.id===tiH);})
    .sort((a,b)=>(b.id===tiH)-(a.id===tiH)||String(b.pub).localeCompare(String(a.pub))),pub=$('iaPub');
  pub.style.display=(P.length||npC!=='Todo')?'':'none';
  pub.innerHTML=`<b>📰 Noticias de BasatiNA</b>`+(P.length?'':'<div class="note" style="margin-top:6px">Ahora mismo no hay noticias de BasatiNA de los últimos 5 días.</div>')+P.map(x0=>{const x=iaEU(x0),c=iaCol(x.cat),f=iaFoto(x),par=iaParr(x.texto);
    return `<div class="iaN${x.id===tiH?' iaTi':''}" data-id="${X(x.id)}" style="--c1:${c[0]};--c2:${c[1]}">
    <div class="iaCard" data-leer="${X(x.id)}"><span class="iaTh${f?'':' sin'}"${f?` style="background-image:url('${X(f)}')"`:''}>${f?'':X((x.cat||'N')[0])}</span>
     <div class="iaCt"><div class="iaK">${X(x.cat||'Navarra')}</div><div class="iaT">${X(x.titulo)}</div>
      <div class="iaEx">${X(iaSin(par[0]))}</div><div class="iaM">${X([x.pueblo,x.pub?iaHace(x.pub):''].filter(Boolean).join(' · '))}</div></div></div>
    ${adminOk()?`<div class="iaBt tech iaBt2"><span class="iaM">${iaSola(x)?'Publicada sola por la IA, sin revisar':x.rev?'Revisada'+(x.rev.q?' por '+X(x.rev.q):''):'Publicada a mano'}</span>${iaSola(x)?`<button class="btn pri iaRv" data-rev="${X(x.id)}">Revisada</button>`:''}<button class="btn" data-cor="${X(x.id)}">Corregir</button><button class="btn" data-ret="${X(x.id)}">Retirar</button></div>${iaDatos(x)?datosHTML(x0):`<details class="tech iaMeD"><summary>📰 Ver la noticia en los medios</summary>${mediosHTML(x0)}</details>`}`:''}</div>`;}).join('')+
    `<div class="iaPie">Noticias redactadas con inteligencia artificial a partir de lo que cuentan al menos dos medios o de datos públicos. Si nadie del equipo la ha revisado, la noticia lo indica al final («hecha con IA»). Los sucesos graves se revisan siempre a mano. La noticia completa está en cada medio. ¿Ves un error? Escríbenos a participa@basatina.es y lo corregimos.</div>`;
  IA_PUB=PD.items||[];pub.querySelectorAll('[data-leer]').forEach(e=>e.onclick=()=>iaLeer(e.dataset.leer));
  // Revisada (22 dic. 2026, Pedro): alguien del equipo la ha leído y responde de ella; deja de poner «hecha con IA»
  pub.querySelectorAll('button[data-rev]').forEach(b=>b.onclick=async()=>{const id=b.dataset.rev;
    if(!confirm('¿La has leído entera y has comprobado las cifras? Pasará a firmarse solo como «Redacción BasatiNA».'))return;b.disabled=true;
    try{await jsEdit(PUB_PATH,PUB_DEF,d=>{const it=(d.items||[]).find(y=>y.id===id);if(!it)throw new Error('ya no está publicada');
        it.rev={t:new Date().toISOString().slice(0,16)+'Z',q:(typeof edName==='function'&&edName())||''};},'Noticia revisada por el equipo');
      toast('✅ Revisada');pinta(true);}
    catch(e){b.disabled=false;toast('❌ '+e.message);}});
  // ↩️ Retirar (solo Administrador): la quita de lo público y la marca como «retirada» en los borradores
  pub.querySelectorAll('button[data-ret]').forEach(b=>b.onclick=async()=>{const id=b.dataset.ret;
    if(!confirm('¿Retirar esta noticia? Dejará de verse en la app.'))return;b.disabled=true;
    try{await jsEdit(PUB_PATH,PUB_DEF,d=>{d.items=(d.items||[]).filter(y=>y.id!==id);},'IA: noticia retirada');
      try{await brEdit(d=>{const it=(d.items||[]).find(y=>y.id===id);if(it){it.estado='retirada';it.retirada=new Date().toISOString().slice(0,16)+'Z';}},'IA: noticia retirada');}catch(e){}
      toast('↩️ Retirada');pinta(true);}
    catch(e){b.disabled=false;toast('❌ '+e.message);}});
  pub.querySelectorAll('[data-u]').forEach(a=>a.onclick=()=>abre(a.dataset.u));
  // ✏️ Corregir (24 nov. 2026, Pedro): cambiar titular y texto de una noticia ya publicada (erratas, datos…)
  pub.querySelectorAll('button[data-cor]').forEach(b=>b.onclick=()=>{const id=b.dataset.cor,n=b.closest('.iaN'),x=P.find(y=>y.id===id);if(!x||n.querySelector('.iaEd'))return;
    n.classList.add('abierta');const ed=document.createElement('div');ed.className='iaEd';
    ed.innerHTML=`<input class="iaIt" value="${X(x.titulo)}" aria-label="Titular" style="width:100%;box-sizing:border-box;margin-top:8px">
      <textarea class="iaIx" aria-label="Texto" style="width:100%;box-sizing:border-box;min-height:140px;margin-top:6px">${X(x.texto)}</textarea>${NEG_B}
      <div class="iaBt"><button class="btn pri" data-g="1">💾 Guardar</button><button class="btn" data-c="1">Cancelar</button></div><div class="iaM" data-m="1"></div>`;
    n.querySelector('.iaCard').style.display='none';b.closest('.iaBt').before(ed);
    ed.querySelector('[data-c]').onclick=()=>pinta(false);
    ed.querySelector('[data-g]').onclick=async e=>{const t=ed.querySelector('.iaIt').value.trim(),tx=ed.querySelector('.iaIx').value.trim(),m=ed.querySelector('[data-m]');
      if(!t||!tx)return m.textContent='El titular y el texto no pueden quedar vacíos.';e.target.disabled=true;m.textContent='Guardando…';
      try{await jsEdit(PUB_PATH,PUB_DEF,d=>{const it=(d.items||[]).find(y=>y.id===id);if(!it)throw new Error('ya no está publicada');it.titulo=t;it.texto=tx;it.corregida=new Date().toISOString().slice(0,16)+'Z';},'Noticia corregida a mano');
        try{await brEdit(d=>{const it=(d.items||[]).find(y=>y.id===id);if(it){it.titulo=t;it.texto=tx;}},'Noticia corregida a mano');}catch(x){}
        toast('✏️ Noticia corregida');pinta(true);}
      catch(x){e.target.disabled=false;m.textContent='❌ '+x.message;}};});
}
// administrador: va aparte (23 dic. 2026) para que los borradores salgan aunque la lista pública tarde
async function pintaAdm(){
  /* 8 dic. 2026 (Pedro): frases que se parecen a las de un medio, marcadas (la IA guarda en x.copias los trozos de
     8 palabras iguales, el medio y su frase). Se ve tu frase y la del medio con lo igual en amarillo, y se vuelve a
     comprobar mientras escribes: cuando ya no se parece, la frase sale en verde. */
  const nrmW=w=>w.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g,'');
  const toks=t=>{const r=[];const re=/[\p{L}\p{N}]+/gu;let m;while((m=re.exec(t)))r.push({i:m.index,f:m.index+m[0].length,w:nrmW(m[0])});return r;};
  const marcaHTML=(t,gs)=>{const T=toks(t),on=new Array(T.length).fill(false);
    for(const g of gs){const G=g.split(' ');for(let k=0;k+G.length<=T.length;k++){let ok=true;for(let j=0;j<G.length;j++)if(T[k+j].w!==G[j]){ok=false;break;}if(ok)for(let j=0;j<G.length;j++)on[k+j]=true;}}
    let h='',p=0,k=0;while(k<T.length){if(!on[k]){k++;continue;}let e=k;while(e+1<T.length&&on[e+1])e++;
      h+=X(t.slice(p,T[k].i))+'<mark>'+X(t.slice(T[k].i,T[e].f))+'</mark>';p=T[e].f;k=e+1;}
    return {h:h+X(t.slice(p)),n:on.filter(Boolean).length};};
  const frases=t=>(t.match(/[^.!?…]+[.!?…]*/g)||[]).map(z=>z.trim()).filter(Boolean);
  function copiasHTML(x,titulo,texto){const C=x.copias||[];if(!C.length)return '';
    const porFrase=new Map();C.forEach(c=>{const k=c.f+'|'+c.fm;if(!porFrase.has(k))porFrase.set(k,{c,gs:[]});porFrase.get(k).gs.push(c.g);});
    const mias=frases(titulo+'. '+texto);let quedan=0;
    const filas=[...porFrase.values()].map(({c,gs})=>{
      const mia=mias.map(fz=>marcaHTML(fz,gs)).filter(r=>r.n>0);quedan+=mia.length;
      return `<div class="iaCp${mia.length?'':' ok'}"><div class="iaCpL">${mia.length?'Tu frase':'✅ Ya no se parece'}</div>
        ${mia.length?mia.map(r=>`<div class="iaCpT">${r.h}</div>`).join(''):''}
        <div class="iaCpL">${X(c.f)}${c.tm?' · «'+X(c.tm)+'»':''}</div><div class="iaCpT med">${c.fm?marcaHTML(c.fm,gs).h:'—'}</div></div>`;}).join('');
    return `<div class="iaCps"><b>${quedan?'🟡 Frases que se parecen a un medio':'✅ Ya no se parece a ningún medio'}</b>
      <div class="note">En amarillo, las palabras iguales seguidas. Cámbialas con otras palabras u otro orden; esto se vuelve a comprobar mientras escribes.</div>${filas}</div>`;}
  if(!document.getElementById('iaCpCss')){const st=document.createElement('style');st.id='iaCpCss';st.textContent=`
    .iaCps{margin:8px 0;padding:10px;border-radius:12px;background:#fffdf3;border:1px solid #f3e3a1}
    .iaCp{margin-top:8px;padding-top:8px;border-top:1px dashed #eadb9a}.iaCp.ok .iaCpL:first-child{color:#2e7d32}
    .iaCpL{font-size:11.5px;font-weight:800;color:#8a6d00;text-transform:uppercase;letter-spacing:.03em;margin-top:4px}
    .iaCpT{font-size:14px;line-height:1.45;color:#1d1d1d}.iaCpT.med{color:#5b4b1a;font-style:italic}
    .iaCpT mark{background:#ffe066;color:inherit;border-radius:3px;padding:0 1px}`;document.head.appendChild(st);}
  const adm=$('iaAdm');if(!adm)return;
  if(!(typeof TECH!=='undefined'&&TECH)||!ghTok()){adm.innerHTML='<b>🤖 Borradores de la IA</b><div class="note">Hace falta la llave de GitHub en este móvil.</div>';return;}
  let D;try{D=await brLoad();}catch(e){adm.innerHTML=`<b>🤖 Borradores de la IA</b><div class="note">❌ ${X(e.message)}</div><button class="btn" id="iaOtra" style="margin-top:8px">🔄 Volver a probar</button>`;
    $('iaOtra').onclick=()=>{adm.innerHTML='<b>🤖 Borradores de la IA</b><div class="note">Cargando…</div>';pinta(true);};return;}
  await titLoad();
  const L=D.items||[],Pd=L.filter(x=>x.estado==='borrador'||x.estado==='duda');
  adm.innerHTML=`<b>🤖 Borradores de la IA</b><div class="note">${Pd.length?`${Pd.length} pendiente(s) de revisar. Corrige lo que haga falta y dale a Publicar. Las de sucesos, siempre revisadas a mano.`:'No hay borradores pendientes.'}${D.t?' · Última pasada del robot: '+X(cuando(D.t)):''}</div>`+
    Pd.map(x=>`<div class="iaB ${x.estado==='duda'?'duda':''}" data-id="${X(x.id)}">
      <div class="iaM" style="font-size:12.5px;color:#5b6660">${x.auto_motivo?'✋ No publicada sola: '+X(x.auto_motivo)+' · ':''}${x.estado==='duda'?'⚠️ CON DUDAS · ':''}${X([x.cat,x.pueblo].filter(Boolean).join(' · '))} · ${X(cuando(x.creada))}</div>
      <input class="iaIt" value="${X(x.titulo)}" aria-label="Titular"><textarea class="iaIx" aria-label="Texto">${X(x.texto)}</textarea>${NEG_B}
      ${(x.dudas||[]).length?`<ul class="iaD">${x.dudas.map(d=>`<li>${X(d)}</li>`).join('')}</ul>`:''}
      <div class="iaCpBox">${copiasHTML(x,x.titulo||'',x.texto||'')}</div>
      ${datosHTML(x,true)||((x.datos||[]).length?`<div class="iaF">Datos comparados: ${x.datos.map(d=>`${d.coinciden===false?'❌':'✅'} ${X(d.dato)}`).join(' · ')}</div>`:'')}
      ${mediosHTML(x)||`<div class="iaF">Fuentes (texto leído: ${X((x.leidas||[]).join(', ')||'—')}):<br>${(x.fuentes||[]).map(f=>`<a data-u="${X(f.u)}">${X(f.f)}: ${X(f.t)}</a>`).join('<br>')}</div>`}
      <div class="iaBt"><button class="btn pri" data-a="pub">✅ Publicar</button><button class="btn" data-a="gua">💾 Guardar cambios</button><button class="btn" data-a="des">🗑️ Descartar</button></div></div>`).join('');
  adm.querySelectorAll('[data-u]').forEach(a=>a.onclick=()=>abre(a.dataset.u));
  // al escribir, se vuelve a comprobar qué frases siguen pareciéndose
  adm.querySelectorAll('.iaB').forEach(c=>{const it=Pd.find(y=>y.id===c.dataset.id);if(!it||!(it.copias||[]).length)return;let tm=null;
    const re=()=>{const b=c.querySelector('.iaCpBox');if(b)b.innerHTML=copiasHTML(it,c.querySelector('.iaIt').value,c.querySelector('.iaIx').value);};
    c.querySelectorAll('.iaIt,.iaIx').forEach(e=>e.addEventListener('input',()=>{clearTimeout(tm);tm=setTimeout(re,350);}));});
  adm.querySelectorAll('.iaB button[data-a]').forEach(b=>b.onclick=async()=>{const c=b.closest('.iaB'),id=c.dataset.id,a=b.dataset.a;
    const t=c.querySelector('.iaIt').value.trim(),x=c.querySelector('.iaIx').value.trim();
    if(a==='des'&&!confirm('¿Descartar esta noticia?'))return;
    // 23 dic. 2026 (Pedro): publicar a mano es dar el visto bueno; se guarda quién y cuándo (x.rev), igual que con «Revisada»
    if(a==='pub'&&!confirm('¿La has leído entera y has comprobado los datos con las fuentes? Saldrá firmada como «Redacción BasatiNA» y quedará guardado quién la ha aprobado.'))return;
    b.disabled=true;
    try{const pubF=new Date().toISOString().slice(0,16)+'Z',rev={t:pubF,q:edName()||''};
      if(a==='pub'){const it=((BR.d||{}).items||[]).find(y=>y.id===id);if(!it)throw new Error('No encuentro el borrador; recarga');
        // 1) se copia al archivo público (solo lo que se ve en la app)
        await jsEdit(PUB_PATH,PUB_DEF,d=>{d.items=(d.items||[]).filter(y=>y.id!==id);
          d.items.unshift(Object.assign({id,pub:pubF,titulo:t,texto:x,pueblo:it.pueblo||'',cat:it.cat||'',fuentes:(it.fuentes||[]).map(f=>({f:f.f,u:f.u})),rev},it.clave?{clave:it.clave}:{},it.cifras?{cifras:it.cifras}:{},it.tabla?{tabla:it.tabla}:{},it.hasta?{hasta:it.hasta}:{}));
          d.items=d.items.slice(0,120);},'IA: noticia publicada');}
      // 2) se marca en los borradores (privado)
      await brEdit(d=>{const it=(d.items||[]).find(y=>y.id===id);if(!it)return;it.titulo=t;it.texto=x;
        if(a==='pub'){it.estado='publicada';it.pub=pubF;it.rev=rev;}if(a==='des')it.estado='descartada';},
        a==='pub'?'IA: noticia publicada':a==='des'?'IA: noticia descartada':'IA: noticia corregida');
      toast(a==='pub'?'✅ Publicada':a==='des'?'🗑️ Descartada':'💾 Guardado');pinta(true);}
    catch(e){b.disabled=false;toast('❌ '+e.message);}});}
window.iaPinta=pinta;
if(typeof hook==='function')hook('noticias',()=>pinta());
else{const _s=showTab;showTab=function(t){_s.apply(this,arguments);if(t==='noticias')setTimeout(pinta,60);};}

/* ---------- 3 · Navarra hoy en el Inicio ---------- */
let HOY=null,HOYt=0;
const NAVARRA_HOY_ON=false;   // 4 dic. 2026: «Navarra hoy» quitado del Inicio (ponlo a true para volver)
async function hoy(){if(!NAVARRA_HOY_ON)return;const H=$('bnaHome');if(!H)return;const now=H.querySelector('.bnaNow');if(!now)return;
  if(!HOY||Date.now()-HOYt>30*60e3){HOYt=Date.now();try{const r=await fetch((typeof GH_RAW!=='undefined'?GH_RAW:'')+HOY_PATH+'?t='+Math.floor(Date.now()/600000),{cache:'no-store'});HOY=r.ok?await r.json():null;}catch(e){HOY=null;}}
  let c=$('iaHoy');const d=new Date(),hoyS=`${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`;
  if(!HOY||HOY.f!==hoyS||!(HOY.lineas||[]).length){if(c)c.remove();return;}
  if(!c){c=document.createElement('article');c.id='iaHoy';}
  if(now.firstElementChild!==c)now.prepend(c);
  const h=`<div class="iaHk"><svg width="18" height="18" viewBox="0 0 24 24" aria-hidden="true"><g fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M2 12h2M20 12h2M5 5l1.5 1.5M17.5 17.5L19 19M5 19l1.5-1.5M17.5 6.5L19 5"/></g></svg><span>Navarra hoy</span></div>
    <div class="iaHt">${X(HOY.titulo)}</div><ul>${HOY.lineas.map(l=>`<li>${X(l)}</li>`).join('')}</ul><div class="iaPie">Resumen hecho por BasatiNA con ayuda de IA, con datos de Open‑Meteo, la agenda y los titulares de los medios.</div>${adminOk()?'<div class="iaBt"><button class="btn" id="iaHoyCor">✏️ Corregir</button></div>':''}`;
  if(c.dataset.h!==h){c.innerHTML=h;c.dataset.h=h;
    const cb=$('iaHoyCor');if(cb)cb.onclick=()=>{   // ✏️ corregir «Navarra hoy» (24 nov. 2026): una línea por renglón
      c.querySelector('ul').outerHTML=`<div class="iaEd"><input id="iaHoyT" value="${X(HOY.titulo)}" aria-label="Titular" style="width:100%;box-sizing:border-box;margin-top:4px">
        <textarea id="iaHoyL" aria-label="Líneas" style="width:100%;box-sizing:border-box;min-height:160px;margin-top:6px">${X(HOY.lineas.join('\n'))}</textarea>
        <div class="iaPie">Una línea por renglón.</div><div class="iaBt"><button class="btn pri" id="iaHoyG">💾 Guardar</button><button class="btn" id="iaHoyC">Cancelar</button></div><div class="iaPie" id="iaHoyM"></div></div>`;
      c.querySelector('.iaHt').style.display='none';cb.style.display='none';
      $('iaHoyC').onclick=()=>{c.dataset.h='';hoy();};
      $('iaHoyG').onclick=async()=>{const t=$('iaHoyT').value.trim(),L=$('iaHoyL').value.split('\n').map(x=>x.trim()).filter(Boolean);
        if(!t||!L.length)return $('iaHoyM').textContent='No puede quedar vacío.';$('iaHoyG').disabled=true;$('iaHoyM').textContent='Guardando…';
        try{await jsEdit(HOY_PATH,{},d=>{d.titulo=t;d.lineas=L.slice(0,8);d.corregido=new Date().toISOString().slice(0,16)+'Z';},'Navarra hoy corregido a mano');
          HOY=Object.assign({},HOY,{titulo:t,lineas:L.slice(0,8)});c.dataset.h='';toast('✏️ «Navarra hoy» corregido');hoy();}
        catch(x){$('iaHoyG').disabled=false;$('iaHoyM').textContent='❌ '+x.message;}};};}}
const H=$('bnaHome');if(H)new MutationObserver(()=>{if(!$('iaHoy')||!H.querySelector('.bnaNow')||H.querySelector('.bnaNow').firstElementChild!==$('iaHoy'))hoy();}).observe(H,{childList:true,subtree:true});
setTimeout(hoy,1200);setInterval(()=>{if(!document.hidden)hoy();},30*60e3);
})();
