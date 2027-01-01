/* =====================================================================
   ✨ INICIO CON VIDA (26 nov. 2026, lo pidió Pedro) — se carga después de ia-noticias.js
   1. «Últimas noticias de BasatiNA» en el Inicio, justo debajo del carrusel de titulares
      (que sigue arriba del todo). Sale SIEMPRE: las últimas que escribió la IA y se publicaron
      (noticias/ia_publicadas.json), SOLO de las últimas 24 h, con como mucho 2 Sucesos; si no llegan a 8, se completa con titulares
      de los medios de las últimas 24 h (cambio del 7 dic. 2026, Sonia). Sin Sucesos, como en los titulares.
      - Una noticia grande con foto vuestra del tema (la misma de los titulares: tfFoto de
        titulares-fotos.js) que se acerca despacio; si el tema no tiene foto, fondo de color
        del tema con brillo que se mueve.
      - Cada 10 s pasa a la siguiente (con barrita de progreso); debajo, las otras 3 en fila.
      - Al tocar una, se abre Noticias y se despliega esa misma noticia.
   2. Palabra del día en euskera: franja verde con un lauburu que gira despacio y hojas que caen;
      la palabra entra letra a letra.
   3. Refrán del día: franja lila con comillas grandes que flotan; el refrán aparece palabra a palabra
      y la chincheta del pueblo da un saltito.
   (El HTML de la palabra y el refrán lo pinta temas.js; aquí van los estilos.)
   Si el móvil tiene activado «reducir movimiento», no se anima nada.
   ===================================================================== */
(function(){
const $=id=>document.getElementById(id);
const X=s=>String(s==null?'':s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const S='body.bna #t-mtiempo';

/* colores por tema (el primero, fuerte; el segundo, claro) */
const CAT={'Deportes':['#0d47a1','#42a5f5'],'Economía':['#1b5e20','#66bb6a'],'Sociedad':['#ad1457','#f06292'],'Cultura':['#5b1f8a','#ab47bc'],
 'Salud':['#006064','#26c6da'],'Educación':['#e65100','#ffa726'],'Medio ambiente':['#33691e','#9ccc65'],'Laboral':['#4e342e','#a1887f'],
 'Administración':['#37474f','#78909c'],'Navarra':['#b71c1c','#ef5350'],'El tiempo':['#01579b','#4fc3f7'],'Sucesos':['#424242','#9e9e9e']};
const col=c=>CAT[c]||['#2e6b2a','#7cb342'];
const haceT=d=>{const m=Math.round((Date.now()-Date.parse(d))/60e3);if(!(m>=0))return '';
  if(m<60)return 'hace '+Math.max(1,m)+' min';if(m<24*60)return 'hace '+Math.round(m/60)+' h';
  const dd=Math.round(m/1440);return dd<=1?'ayer':'hace '+dd+' días';};
// 4 dic. 2026 (revisión legal): aviso de IA (Reglamento europeo de IA, art. 50.4).
// 5 dic. 2026 (Pedro): ya no va en cada noticia; una sola línea pequeña al final del bloque, a la vista (ver «inRed»), si alguna la ha publicado la IA sola
const meta=x=>[x.med?x.fuente:x.pueblo,haceT(x.pub)].filter(Boolean).map(t=>`<span>${X(t)}</span>`).join(' · ');
const foto=x=>{try{return window.tfFoto?tfFoto(x.titulo_es||x.titulo,x.id,x.cat):null;}catch(e){return null;}};

/* lauburu (decoración de la palabra en euskera) */
const LAU=(()=>{const arm='<path d="M0 0A5 5 0 0 1 10 0A5 5 0 0 0 20 0A10 10 0 0 0 0 0Z"/>';
  return `<svg class="vvLau" viewBox="-21 -21 42 42" aria-hidden="true"><g fill="currentColor">${[0,90,180,270].map(r=>`<g transform="rotate(${r})">${arm}</g>`).join('')}</g></svg>`;})();

const st=document.createElement('style');st.textContent=`
/* ---------- 1 · Últimas noticias ---------- */
#inNw{display:block;margin:4px 0 6px}
#inNw .inH{display:flex;align-items:center;gap:8px;margin:6px 2px 8px}
#inNw .inH b{font-size:19px;font-weight:900;line-height:1.1;color:#1d1d1d;white-space:nowrap}
#inNw .inH .inHt{flex:1;min-width:0;display:flex;flex-direction:column;gap:2px}   /* 9 dic. 2026: el título en una línea y «Redacción BasatiNA» debajo */
#inNw .inH .inNA{color:#d9481c}
#inNw .inH small{font-size:12.5px;color:#5b6660;font-weight:700;white-space:nowrap}
#inNw .inPulso{position:relative;flex:none;width:10px;height:10px;border-radius:50%;background:#e53935}
#inNw .inPulso:after{content:"";position:absolute;inset:-5px;border-radius:50%;border:2px solid #e53935;animation:inPul 1.8s ease-out infinite}
#inNw .inTodas{margin-left:auto;flex:none;white-space:nowrap;border:1.5px solid #2e6b2a;background:#fff;color:#2e6b2a;border-radius:999px;padding:5px 12px;font:inherit;font-size:13px;font-weight:800;cursor:pointer}
/* 22 dic. 2026 (Pedro): «El tiempo hoy», en su propio recuadro fijo todo el día, encima de «Últimas noticias» */
#inNw .inTi{position:relative;overflow:hidden;border-radius:20px;padding:13px 15px 14px;margin:4px 0 14px;color:#fff;cursor:pointer;
  background:linear-gradient(135deg,#01426e,#01579b 45%,#1f7fc0);box-shadow:0 6px 20px -6px rgba(1,66,110,.5)}
#inNw .inTi:active{transform:scale(.985)}
/* 23 dic. 2026 (Sonia): la nube, detrás del texto y transparente. La transparencia va en el color y no en «opacity»,
   porque con «Quitar animaciones» en el móvil la regla de abajo (prefers-reduced-motion) pone opacity:1 y salía blanca encima */
#inNw .inTi>svg{position:absolute;z-index:0;right:-10px;top:-14px;width:112px;height:112px;color:rgba(255,255,255,.15);pointer-events:none}
#inNw .inTi .tiK{position:relative;font-size:13px;font-weight:900;opacity:.95}
#inNw .inTi .tiT{position:relative;font-size:18px;font-weight:900;line-height:1.24;margin-top:4px}
#inNw .inTi .tiX{position:relative;font-size:14px;line-height:1.42;margin-top:6px;opacity:.96;display:-webkit-box;-webkit-line-clamp:3;-webkit-box-orient:vertical;overflow:hidden}
#inNw .inTi .tiM{position:relative;font-size:13px;font-weight:800;margin-top:8px}
/* 23 dic. 2026 (Pedro, «quiero dar más imagen a lo nuestro»): la crónica con NUESTROS datos (balance del agua, borrascas),
   en su recuadro debajo de «El tiempo hoy», con sus cifras en grande (campo «cifras» de la noticia: [[cifra, qué es],…]) */
#inNw .inCro{position:relative;overflow:hidden;border-radius:20px;padding:13px 15px 14px;margin:0 0 14px;color:#fff;cursor:pointer;
  background:linear-gradient(135deg,#123f26,#1f5f38 50%,#2f7d4c);box-shadow:0 6px 20px -6px rgba(18,63,38,.5)}
#inNw .inCro:active{transform:scale(.985)}
#inNw .crK{display:flex;align-items:center;gap:8px;font-size:13px;font-weight:900}
#inNw .crK img{width:26px;height:26px;border-radius:50%;background:#fff;object-fit:contain;padding:2px;box-sizing:border-box;flex:none}
#inNw .crK span *{color:inherit!important}
#inNw .inLg{display:inline-block;width:1.25em;height:1.25em;border-radius:50%;background:#fff;object-fit:contain;padding:1px;box-sizing:border-box;margin-right:.35em;vertical-align:-.28em;box-shadow:0 0 0 1px rgba(29,45,35,.12)}
#inNw .crT{font-size:18px;font-weight:900;line-height:1.24;margin-top:7px}
#inNw .crG{display:grid;grid-template-columns:1fr 1fr;gap:8px;margin-top:10px}
#inNw .crG div{background:rgba(255,255,255,.13);border-radius:13px;padding:8px 10px;min-width:0}
#inNw .crG b{display:block;font-size:20px;font-weight:900;line-height:1.15}
#inNw .crG span{display:block;font-size:12.5px;line-height:1.3;margin-top:2px;opacity:.95}
/* 23 dic. 2026 (Pedro): los especiales de BasatiNA (Olentzero, cabalgata…), fijos hasta la fecha de su campo «hasta» */
#inNw .inEsp{position:relative;border-radius:20px;overflow:hidden;margin:0 0 14px;cursor:pointer;color:#fff;background:linear-gradient(135deg,var(--c1),var(--c2));box-shadow:0 6px 20px -6px rgba(29,45,35,.4)}
#inNw .inEsp:active{transform:scale(.985)}
#inNw .esF{height:190px;background:center/cover no-repeat}
#inNw .esX{padding:11px 15px 14px}
#inNw .inEsp .crT{margin-top:5px}
#inNw .crM{font-size:13px;font-weight:800;margin-top:10px}
#inNw .inL{position:relative;display:block;border-radius:20px;overflow:hidden;cursor:pointer;background:#fff;
  box-shadow:0 6px 20px -6px rgba(29,45,35,.28);border:1px solid rgba(29,45,35,.06);animation:inIn .55s cubic-bezier(.2,.8,.2,1)}
#inNw .inF{position:relative;height:168px;overflow:hidden;background:linear-gradient(135deg,var(--c1),var(--c2))}
#inNw .inF>i{position:absolute;inset:0;background:center/cover no-repeat;animation:inZoom 14s ease-in-out infinite alternate}
#inNw .inF.sin>i{background:radial-gradient(circle at 20% 30%,rgba(255,255,255,.35),transparent 45%),radial-gradient(circle at 80% 70%,rgba(255,255,255,.22),transparent 40%);
  background-size:200% 200%;animation:inBrillo 9s ease-in-out infinite alternate}
#inNw .inF:after{content:"";position:absolute;inset:0;background:linear-gradient(180deg,rgba(0,0,0,0) 30%,rgba(0,0,0,.72))}
#inNw .inF .inTx{position:absolute;left:0;right:0;bottom:0;z-index:1;padding:12px 14px;color:#fff}
#inNw .inChip{display:inline-flex;align-items:center;gap:5px;background:var(--c1);color:#fff;border-radius:999px;padding:3px 10px;font-size:11.5px;font-weight:900;letter-spacing:.02em;box-shadow:0 2px 6px rgba(0,0,0,.25)}
#inNw .inChip:before{content:"";width:6px;height:6px;border-radius:50%;background:#fff;opacity:.9}
#inNw .inF .inT{display:-webkit-box;-webkit-line-clamp:3;-webkit-box-orient:vertical;overflow:hidden;margin-top:6px;font-size:18px;font-weight:900;line-height:1.22;text-shadow:0 1px 8px rgba(0,0,0,.45)}
#inNw .inF .inM{font-size:12px;opacity:.92;margin-top:4px}
#inNw .inX{padding:10px 14px 13px;font-size:14px;line-height:1.42;color:#2a302c}#inNw .inX>span{display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden}
#inNw .inCr{padding:0 14px 9px;margin-top:-6px;font-size:10.5px;color:#8a938d;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
#inNw .inBar{position:absolute;left:0;bottom:0;height:3px;width:100%;background:rgba(0,0,0,.06)}
#inNw .inBar>i{display:block;height:100%;width:0;background:linear-gradient(90deg,var(--c1),var(--c2));animation:inProg 10s linear forwards}
#inNw .inLs{display:flex;flex-direction:column;gap:8px;margin-top:10px}
#inNw .inR{position:relative;display:flex;align-items:center;gap:11px;padding:9px 12px 9px 9px;border-radius:16px;background:#fff;cursor:pointer;
  border:1px solid rgba(29,45,35,.06);box-shadow:0 3px 12px -6px rgba(29,45,35,.22);overflow:hidden;opacity:0;animation:inSube .5s ease forwards}
#inNw .inR:before{content:"";position:absolute;left:0;top:0;bottom:0;width:4px;background:linear-gradient(180deg,var(--c1),var(--c2))}
#inNw .inR .inMin{flex:none;width:60px;height:60px;border-radius:12px;background:linear-gradient(135deg,var(--c1),var(--c2)) center/cover no-repeat;margin-left:4px;
  display:flex;align-items:center;justify-content:center;color:#fff;font-weight:900;font-size:22px}
#inNw .inR>div{flex:1;min-width:0}
#inNw .inR .inK{font-size:11.5px;font-weight:900;color:var(--c1)}
#inNw .inR b{display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden;font-size:14.5px;font-weight:800;line-height:1.25;color:#1d1d1d;margin-top:1px}
#inNw .inR small{display:block;font-size:12px;color:#5b6660;margin-top:2px}
#inNw .inR{transition:box-shadow .5s,background .5s}
#inNw .inRed{font-size:11px;color:#8a938d;font-style:italic;text-align:right;margin:6px 4px 0}
#inNw .inR.inOn{background:#f3f8f4;box-shadow:0 0 0 2px var(--c1) inset}
#inNw .inL:active,#inNw .inR:active{transform:scale(.985);transition:transform .12s}
#t-noticias .iaN.inVer{animation:inVer 2.2s ease}
@keyframes inPul{0%{transform:scale(.4);opacity:1}100%{transform:scale(1.6);opacity:0}}
@keyframes inIn{from{opacity:0;transform:translateY(8px) scale(.985)}to{opacity:1;transform:none}}
@keyframes inSube{from{opacity:0;transform:translateY(10px)}to{opacity:1;transform:none}}
@keyframes inZoom{from{transform:scale(1)}to{transform:scale(1.09) translate(-1.5%,-1%)}}
@keyframes inBrillo{from{background-position:0% 0%}to{background-position:100% 100%}}
@keyframes inProg{to{width:100%}}
@keyframes inVer{0%,40%{background:#fff4d6}100%{background:transparent}}

/* ---------- 2 y 3 · palabra y refrán con vida ---------- */
${S} #ifPar>#pdCard.viv,${S} #ifPar>#rfCard.viv,#pdCard.viv,#rfCard.viv{padding:0!important;gap:0!important;display:flex!important;flex-direction:column!important;align-items:stretch!important;
  justify-content:flex-start!important;overflow:hidden;border-radius:20px!important;background:#fff!important;min-height:168px;cursor:pointer;
  box-shadow:0 6px 20px -8px rgba(29,45,35,.3)!important;border:1px solid rgba(29,45,35,.06)!important}
#pdCard.viv .vvBand,#rfCard.viv .vvBand{position:relative;overflow:hidden;min-height:46px;padding:10px 12px;display:flex;align-items:center;flex:none}
#pdCard.viv .vvBand{background:linear-gradient(120deg,#1f5a1c,#3d7031 55%,#6aa84f);background-size:200% 100%;animation:vvMar 8s ease-in-out infinite alternate}
#rfCard.viv .vvBand{background:linear-gradient(120deg,#4a1878,#6a2fa3 55%,#a66ad8);background-size:200% 100%;animation:vvMar 8s ease-in-out infinite alternate}
${S} #pdCard.viv .pdK,${S} #rfCard.viv .rfK,#pdCard.viv .pdK,#rfCard.viv .rfK{position:relative;z-index:1;color:#fff!important;margin:0!important;padding:0!important;min-height:0!important;
  font-size:13.5px!important;font-weight:900!important;line-height:1.2!important;text-transform:none!important;letter-spacing:0!important;display:flex!important;align-items:center;gap:7px;padding-right:30px!important}
${S} #pdCard.viv .pdK .icS,${S} #rfCard.viv .rfK .icS{background:rgba(255,255,255,.22)!important;color:#fff!important;width:26px!important;height:26px!important;padding:5px!important;border-radius:8px}
#pdCard.viv .vvLau{position:absolute;right:-8px;top:50%;width:52px;height:52px;margin-top:-26px;color:rgba(255,255,255,.28);animation:vvGira 22s linear infinite}
#pdCard.viv .vvHoja{position:absolute;top:-14px;width:10px;height:14px;border-radius:0 100% 0 100%;background:#c5e1a5;opacity:.85;animation:vvCae 6s linear infinite}
#pdCard.viv .vvHoja.h1{left:46%}#pdCard.viv .vvHoja.h2{left:72%;background:#ffe082;animation-delay:3s;animation-duration:7.5s}
${S} #pdCard.viv .pdX,#pdCard.viv .pdX{display:flex!important;flex-direction:column;flex:1;padding:12px 12px 12px;overflow:visible!important}
${S} #pdCard.viv .pdP,#pdCard.viv .pdP{margin:0!important;display:flex;flex-direction:column;gap:3px;white-space:normal!important}
${S} #pdCard.viv .pdP b.vvW,#pdCard.viv .vvW{font-size:25px!important;font-weight:900;color:#1b5e20!important;line-height:1.1;overflow-wrap:anywhere}
#pdCard.viv .vvW>i{font-style:normal;display:inline-block;opacity:0;animation:vvLetra .5s cubic-bezier(.3,1.6,.5,1) forwards}
#pdCard.viv .vvEq{font-size:15px;color:#3b463f;font-weight:700;opacity:0;animation:vvAparece .5s .9s ease forwards}
#pdCard.viv .vvEq:before{content:"= ";color:#7cb342;font-weight:900}
${S} #pdCard.viv .pdN,#pdCard.viv .pdN{display:none;font-size:13px!important;line-height:1.35;color:#5b6660!important;margin-top:8px;padding:7px 9px;border-radius:10px;background:#f1f7ee}
${S} #pdCard.viv.abierta .pdN,#pdCard.viv.abierta .pdN{display:block}
#pdCard.viv .vvMas{margin-top:auto;padding-top:8px;font-size:12px;font-weight:800;color:#3d7031}
#pdCard.viv .vvMas:before{content:"";display:inline-block;width:7px;height:7px;border-radius:50%;background:#7cb342;margin-right:6px;vertical-align:1px;animation:vvLate 1.6s ease-in-out infinite}
#pdCard.viv.abierta .vvMas{display:none}
#rfCard.viv .vvCom{position:absolute;right:8px;top:-12px;font-family:Georgia,serif;font-size:64px;line-height:1;color:rgba(255,255,255,.26);animation:vvFlota 4.5s ease-in-out infinite}
#rfCard.viv .vvCom.c2{right:34px;top:2px;font-size:40px;color:rgba(255,255,255,.16);animation-delay:1.5s}
${S} #rfCard.viv .rfX,#rfCard.viv .rfX{display:flex!important;flex-direction:column;gap:6px;padding:12px 12px 4px!important;flex:1}
${S} #rfCard.viv .rfT,#rfCard.viv .rfT{font-family:Georgia,serif;font-style:italic;font-size:15.5px!important;line-height:1.35!important;color:#2a1640!important;display:block!important;-webkit-line-clamp:unset!important}
#rfCard.viv .rfT>i{font-style:italic;display:inline-block;opacity:0;animation:vvPalabra .55s ease forwards}
${S} #rfCard.viv .rfM,#rfCard.viv .rfM{display:block!important;font-size:12px!important;line-height:1.35;color:#6a2fa3!important;font-weight:700}
#rfCard.viv .vvPin{display:inline-block;margin:0 6px 0 1px;vertical-align:-1px;width:10px;height:10px;border-radius:50% 50% 50% 0;transform:rotate(-45deg);background:#e53935;animation:vvSalta 2.4s ease-in-out infinite}
${S} #rfCard.viv .rfB,#rfCard.viv .rfB{margin:6px 12px 12px!important;align-self:flex-start;background:linear-gradient(120deg,#6a2fa3,#a66ad8)!important;color:#fff!important;border:none!important;
  border-radius:999px!important;padding:7px 14px!important;font-weight:800!important;font-size:13px!important;box-shadow:0 3px 10px -3px rgba(106,47,163,.6)}
@keyframes vvMar{from{background-position:0% 50%}to{background-position:100% 50%}}
@keyframes vvGira{to{transform:rotate(360deg)}}
@keyframes vvCae{0%{transform:translateY(0) rotate(0);opacity:0}10%{opacity:.9}100%{transform:translateY(72px) translateX(-18px) rotate(220deg);opacity:0}}
@keyframes vvLetra{from{opacity:0;transform:translateY(10px) scale(.6)}to{opacity:1;transform:none}}
@keyframes vvAparece{from{opacity:0;transform:translateX(-6px)}to{opacity:1;transform:none}}
@keyframes vvPalabra{from{opacity:0;transform:translateY(6px);filter:blur(3px)}to{opacity:1;transform:none;filter:none}}
@keyframes vvFlota{0%,100%{transform:translateY(0)}50%{transform:translateY(6px)}}
@keyframes vvSalta{0%,70%,100%{transform:rotate(-45deg) translate(0,0)}80%{transform:rotate(-45deg) translate(2px,-2px)}90%{transform:rotate(-45deg) translate(0,0)}}
@keyframes vvLate{0%,100%{transform:scale(1);opacity:1}50%{transform:scale(1.5);opacity:.5}}
@media (prefers-reduced-motion:reduce){#inNw *,#inNw *:before,#inNw *:after,#pdCard.viv *,#rfCard.viv *,#pdCard.viv .vvBand,#rfCard.viv .vvBand{animation:none!important;opacity:1!important}}`;
document.head.appendChild(st);

/* ---------- palabra: lauburu en la franja (temas.js la vuelve a pintar al volver al Inicio) ---------- */
function lauburu(){const b=document.querySelector('#pdCard.viv .vvBand');if(b&&!b.querySelector('.vvLau'))b.insertAdjacentHTML('beforeend',LAU);}

/* ---------- 1 · Últimas noticias ---------- */
let D=null,M=null,Dt=0,LI=0,TM=null;
async function carga(){if(D&&Date.now()-Dt<10*60e3)return D;Dt=Date.now();
  try{const r=await Promise.all([jsLoad('noticias/ia_publicadas.json',{items:[]},true),
    jsLoad('noticias/noticias.json',{items:[]},true).catch(()=>M||{items:[]})]);D=r[0];M=r[1];}catch(e){Dt=0;}return D||{items:[]};}
// 5 dic. 2026 (Pedro): más noticias en el Inicio: 8 (la grande que va rotando y 7 debajo); antes eran 4
/* 7 dic. 2026 (Sonia): nada de más de 24 h, que da sensación de «dejado». Primero las de la IA de las últimas 24 h;
   si no llegan a 8, se completa con titulares de los medios de las últimas 24 h (noticias/noticias.json, sin Sucesos),
   sin repetir los que ya usó la IA ni el mismo tema contado por dos medios. Los titulares no llevan texto:
   en la grande sale «Titular de …» y al tocar se abre la noticia en el medio. */
const N_MAX=8,H24=24*3600e3;
const pal=t=>new Set(String(t||'').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').split(/[^a-z0-9ñ]+/).filter(w=>w.length>3));
const igual=(a,b)=>{let n=0;a.forEach(w=>{if(b.has(w))n++;});return n/Math.max(1,Math.min(a.size,b.size))>=.5;};
// titulares que son sucesos aunque el medio no los marque como tal (en el Inicio no van Sucesos)
const SUC=/\b(detenid|detenci|arrest|herid|atropell|muer|muri|fallec|cad[aá]ver|incendi|accidente|agres|robo|robad|amenaz|atrapad|rescat|apu[ñn]al|tiroteo|disparo|polic[ií]a|guardia civil|juzgad|condena)/i;
const fresca=d=>{const t=Date.parse(d);return t>0&&Date.now()-t<H24;};
/* 7 dic. 2026 (Sonia y Pedro): que se vean también los Sucesos, para que si pasa algo importante no parezca que la app
   no está al día, pero con variedad: como mucho 2 Sucesos de 8 (nunca el primero) y como mucho 3 del mismo tema.
   Solo Sucesos escritos por BasatiNA (anónimos y sin morbo: lo vigila tools/ia_noticias.py); los titulares de Sucesos
   de los medios NO, porque su redacción no la controlamos. */
const MAX_SUC=2,MAX_CAT=3;
/* 22 dic. 2026 (Pedro): la noticia del tiempo de HOY no rota con las demás: va en su recuadro hasta medianoche.
   La de «tarde y noche» se ve hasta las 6 de la mañana siguiente (tiVale, en ia-noticias.js). */
const esTi=x=>/^tiempo-/.test((x&&x.id)||'');
function tiempoHoy(){const x=((D||{}).items||[]).find(y=>window.tiVale&&tiVale(y));return x?(window.iaEU?window.iaEU(x):x):null;}
function tiempoHTML(x){if(!x)return '';const i=x.titulo.indexOf(': '),k=i>0&&i<45?x.titulo.slice(0,i):'El tiempo hoy',t=i>0&&i<45?x.titulo.slice(i+2):x.titulo;
  return `<article class="inTi" data-ti="${X(x.id)}"><svg viewBox="0 0 24 24" aria-hidden="true"><g fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="M7 15a4 4 0 0 1 .4-8A5.5 5.5 0 0 1 18 8.5 3.3 3.3 0 0 1 17.5 15z"/><path d="M8 18l-1 2.5M12.5 18l-1 2.5M17 18l-1 2.5"/></g></svg>
    <div class="tiK crK">${logoK(x)}<span>${X(k)}</span></div><div class="tiT">${X(t.charAt(0).toUpperCase()+t.slice(1))}</div><div class="tiX">${X(window.iaSin?iaSin(x.texto):x.texto)}</div><div class="tiM"><span>Tu comarca, en la noticia completa</span> ›</div></article>`;}
const esCro=x=>/^(agua|borrasca)-/.test((x&&x.clave)||'');
function cronica(){const x=((D||{}).items||[]).find(y=>y&&y.titulo&&esCro(y)&&fresca(y.pub));return x?(window.iaEU?window.iaEU(x):x):null;}
function cronicaHTML(x){if(!x)return '';const C=(Array.isArray(x.cifras)?x.cifras:[]).slice(0,4);
  return `<article class="inCro" data-cr="${X(x.id)}"><div class="crK">${logoK(x)}<span>Crónica de BasatiNA</span></div><div class="crT">${X(x.titulo)}</div>
    ${C.length?`<div class="crG">${C.map(c=>`<div><b>${X(c[0])}</b><span>${X(c[1])}</span></div>`).join('')}</div>`:''}<div class="crM"><span>Todos los datos, en la noticia completa</span> ›</div></article>`;}
function especial(){const x=((D||{}).items||[]).find(y=>y&&y.titulo&&/^especial-/.test(y.clave||'')&&Date.parse(y.hasta||'')>Date.now());return x?(window.iaEU?window.iaEU(x):x):null;}
function especialHTML(x){if(!x)return '';const c=col(x.cat),f=foto(x),k=f&&window.tfCred?tfCred(f):null;
  return `<article class="inEsp" data-es="${X(x.id)}" style="--c1:${c[0]};--c2:${c[1]}">${f?`<div class="esF" style="background-image:url('${X(f)}')"></div>`:''}<div class="esX"><div class="crK">${logoK(x)}<span>Especial de BasatiNA</span></div><div class="crT">${X(x.titulo)}</div><div class="crM"><span>Horas y lugares, en la noticia completa</span> ›</div></div>${k?`<div class="inCr" style="color:#fff;margin:0">${X(k.txt)}</div>`:''}</article>`;}
function lista(){const cro=cronica(),esp=especial();
  const ia=((D||{}).items||[]).filter(x=>x&&x.titulo&&!esTi(x)&&!(cro&&x.id===cro.id)&&!(esp&&x.id===esp.id)&&fresca(x.pub)).map(x=>window.iaEU?window.iaEU(x):x);   // en euskera si la tiene
  // 8 dic. 2026 (Pedro): la primera, la más importante = la que cuentan más medios (3 o más), y que no sea un Suceso
  {const nf=x=>(x.fuentes||[]).length,d=ia.filter(x=>x.cat!=='Sucesos'&&nf(x)>=3).sort((a,b)=>nf(b)-nf(a)||String(b.pub).localeCompare(String(a.pub)))[0];
   if(d){ia.splice(ia.indexOf(d),1);ia.unshift(d);d.dest=true;}}
  const L=[],n={},cabe=c=>(n[c]||0)<(c==='Sucesos'?MAX_SUC:MAX_CAT),mete=x=>{L.push(x);n[x.cat]=(n[x.cat]||0)+1;};
  ia.forEach(x=>{if(L.length<N_MAX&&cabe(x.cat))mete(x);});
  const usadas=new Set(),vistas=L.map(x=>pal(x.titulo));
  L.forEach(x=>(x.fuentes||[]).forEach(f=>f&&f.u&&usadas.add(f.u)));
  for(const y of ((M||{}).items||[])){if(L.length>=N_MAX)break;
    if(!y||!y.t||!y.u||y.c==='Sucesos'||SUC.test(y.t)||!fresca(y.d)||usadas.has(y.u))continue;
    const c=y.c||'Navarra';if(!cabe(c))continue;
    const w=pal(y.t);if(vistas.some(v=>igual(v,w)))continue;
    vistas.push(w);usadas.add(y.u);
    mete({id:'m:'+y.u,titulo:y.t,cat:c,pub:y.d,fuente:y.f,url:y.u,med:true});}
  // los Sucesos, separados y nunca el primero (la grande al abrir): en el 3.º y el 6.º puesto
  const S=L.filter(x=>x.cat==='Sucesos'),R=L.filter(x=>x.cat!=='Sucesos');
  if(!R.length)return L;
  S.forEach((x,i)=>R.splice(Math.min(R.length,2+i*3),0,x));
  return R;}
function sitio(){const H=$('bnaHome');const now=H&&H.querySelector('.bnaNow');if(!now)return null;
  let el=$('inNw');if(!el){el=document.createElement('section');el.id='inNw';}
  const rz=$('rzTk'),hy=$('iaHoy'),tras=rz&&rz.parentNode===now?rz:hy&&hy.parentNode===now?hy:null;
  if(tras){if(tras.nextElementSibling!==el)tras.after(el);}else if(now.firstElementChild!==el)now.prepend(el);
  return el;}
/* 5 dic. 2026 (Pedro): al pasar de noticia parpadeaba también la lista de abajo, porque se volvía a pintar entera.
   Ahora la lista (las noticias 2 a 8) se pinta una sola vez y se queda quieta; al rotar solo cambia la grande de arriba,
   y en la lista se resalta la que está saliendo en grande. La lista solo se vuelve a pintar si llegan noticias nuevas. */
/* 25 dic. 2026 (Pedro): el logo, solo en las noticias que publica el equipo o que retoca para corregir (iaNuestra, en
   ia-noticias.js). Las que salen solas y los titulares de otros medios, sin él. */
const nuestra=x=>!!(window.iaNuestra&&iaNuestra(x));
const logo=x=>nuestra(x)?'<img class="inLg" src="logo.png" alt="BasatiNA:">':'';
const logoK=x=>nuestra(x)?'<img src="logo.png" alt="">':'';
function grande(x,n){const c=col(x.cat),f=foto(x);
  return `<article class="inL" data-id="${X(x.id)}" style="--c1:${c[0]};--c2:${c[1]}">
    <div class="inF${f?'':' sin'}"><i${f?` style="background-image:url('${X(f)}')"`:''}></i>
     <div class="inTx"><span class="inChip"><span>${X(x.cat||'Navarra')}</span></span><div class="inT">${logo(x)}${X(x.titulo)}</div><div class="inM">${meta(x)}</div></div></div>
    <div class="inX"><span>${x.med?'<span>Titular de</span> '+X(x.fuente||'un medio')+' ›':X(window.iaSin?iaSin(x.texto):x.texto)}</span></div>${(()=>{const k=f&&window.tfCred?tfCred(f):null;return k?`<div class="inCr">${X(k.txt)}</div>`:'';})()}${n>1?'<div class="inBar"><i></i></div>':''}</article>`;}
function pinta(){const el=sitio();if(!el)return;const L=lista(),TI=tiempoHoy(),CR=cronica(),ES=especial();
  if(!L.length&&!TI&&!CR&&!ES){el.style.display='none';return;}el.style.display='';
  const abreTi=()=>{const b=el.querySelector('.inTi');if(b)b.onclick=()=>abre(b.dataset.ti);const c=el.querySelector('.inCro');if(c)c.onclick=()=>abre(c.dataset.cr);const s=el.querySelector('.inEsp');if(s)s.onclick=()=>abre(s.dataset.es);};
  if(!L.length){el.dataset.sig='';el.innerHTML=tiempoHTML(TI)+cronicaHTML(CR)+especialHTML(ES);abreTi();return;}
  LI=LI%L.length;const x=L[LI],sig=(TI?TI.id+(TI.pub||'')+TI.titulo+TI.texto.length+(nuestra(TI)?'r':''):'')+'|'+(CR?CR.id+CR.titulo+JSON.stringify(CR.cifras||''):'')+'|'+(ES?ES.id+ES.titulo+(foto(ES)||''):'')+'|'+L.map(y=>y.id+(nuestra(y)?'+':'')).join('|');
  if(el.dataset.sig===sig&&el.querySelector('.inLs')&&el.querySelector('.inL')){
    // solo la grande: la lista no se toca
    el.querySelector('.inL').outerHTML=grande(x,L.length);
  }else{
    el.dataset.sig=sig;
    el.innerHTML=tiempoHTML(TI)+cronicaHTML(CR)+especialHTML(ES)+`<div class="inH"><span class="inPulso"></span><span class="inHt"><b><span>Últimas noticias</span></b><small><span>Redacción</span> Basati<span class="inNA">NA</span></small></span><button class="inTodas"><span>Ver todas${(()=>{const h=new Date().toDateString(),n=((D||{}).items||[]).filter(y=>y&&y.pub&&new Date(y.pub).toDateString()===h).length+((M||{}).items||[]).filter(y=>y&&y.d&&new Date(y.d).toDateString()===h).length;return n?' · '+n+' hoy':'';})()}</span></button></div>
   ${grande(x,L.length)}
   <div class="inLs">${L.slice(1).map((y,i)=>{const k=col(y.cat),g=foto(y);
     return `<div class="inR" data-id="${X(y.id)}" style="--c1:${k[0]};--c2:${k[1]};animation-delay:${150+i*110}ms">
      <span class="inMin"${g?` style="background-image:url('${X(g)}')"`:''}>${g?'':X((y.cat||'N')[0])}</span>
      <div><div class="inK"><span>${X(y.cat||'Navarra')}</span></div><b>${logo(y)}<span>${X(y.titulo)}</span></b><small>${meta(y)}</small></div></div>`;}).join('')}</div>`+([TI,CR,...L].some(y=>y&&y.auto&&!y.rev)?'<div class="inRed">Redacción BasatiNA. Algunas noticias están hechas con IA: lo pone al final de cada una</div>':'');
    abreTi();
    el.querySelector('.inTodas').onclick=e=>{e.stopPropagation();showTab('noticias');};
    el.querySelectorAll('.inR[data-id]').forEach(n=>n.onclick=()=>abre(n.dataset.id));
  }
  const g=el.querySelector('.inL');if(g)g.onclick=()=>abre(g.dataset.id);
  el.querySelectorAll('.inR').forEach(n=>n.classList.toggle('inOn',n.dataset.id===x.id));
  clearTimeout(TM);if(L.length>1)TM=setTimeout(()=>{if(enInicio()){LI=(LI+1)%L.length;pinta();}else TM=setTimeout(pinta,4000);},10000);}
const enInicio=()=>!document.hidden&&(typeof BNTAB==='undefined'||BNTAB==='mtiempo');
/* al tocar: abre Noticias y despliega esa noticia */
function abre(id){
  // 7 dic. 2026: los titulares de los medios se abren en el propio medio
  if(String(id).startsWith('m:')){const u=String(id).slice(2);if(window.amAbre)amAbre(u);
    else if(typeof APP!=='undefined'&&APP&&window.AndroidNet&&AndroidNet.openUrl)AndroidNet.openUrl(u);else window.open(u,'_blank');return;}
  showTab('noticias');
  // 5 dic. 2026: abre la noticia en el lector a pantalla completa (ia-noticias.js)
  setTimeout(()=>{if(window.iaLeer)iaLeer(id);},150);}
async function arranca(){await carga();try{if(window.tfListo)await tfListo;}catch(e){}pinta();}   // 9 dic. 2026: esperar a las fotos por temas
/* si el Inicio se vuelve a pintar, el bloque vuelve a su sitio */
const H=$('bnaHome');if(H)new MutationObserver(()=>{const el=$('inNw'),now=H.querySelector('.bnaNow');
  if(now&&(!el||el.parentNode!==now||($('rzTk')&&$('rzTk').nextElementSibling!==el)))pinta();}).observe(H,{childList:true,subtree:true});
const T=$('t-mtiempo');if(T)new MutationObserver(lauburu).observe(T,{childList:true,subtree:true});
setTimeout(arranca,1500);setTimeout(()=>{if(D)pinta();},6000);   // a los 6 s ya están las fotos de los temas
setInterval(()=>{if(enInicio())carga().then(()=>{});},10*60e3);
const _st=showTab;showTab=function(t){_st.apply(this,arguments);if(t==='mtiempo'){lauburu();carga().then(pinta);}};
lauburu();
})();
