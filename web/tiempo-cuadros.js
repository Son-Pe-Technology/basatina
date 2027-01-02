/* =====================================================================
   🔲 EL TIEMPO · CUADROS EN EL ORDEN DE PEDRO (20 dic. 2026)
   - «Lluvia hoy» sale del mapa y pasa a los cuadros (se llama «Lluvia»).
   - Nieve deja de ser una pestaña aparte: es un cuadro más; al tocarlo se abre la pantalla de Nieve
     (con «atrás» se vuelve a El tiempo).
   - Orden de los cuadros, de dos en dos:
       Lluvia / Viento · Nieve / Presión · Índice UV / Calidad del aire · Polen / Hora a hora
     y debajo, la salida del sol y la luna.
   El orden se pone con CSS (order), sin mover los cuadros, para no pelearse con tiempo-ahora.js y
   ahora-botones.js, que los vuelven a pintar cada vez que cambia el pueblo.
   ===================================================================== */
(function(){
const $=id=>document.getElementById(id);
const sec=$('t-tiempo');if(!sec||!$('tExtra'))return;
const ORDEN=['Lluvia','Viento','Nieve','Presión','Índice UV','Calidad del aire','Polen','Hora a hora'];
const st=document.createElement('style');st.textContent=`
#t-tiempo #tNow .taDer [data-ta-k="Lluvia hoy"]{display:none!important}
#t-tiempo #tExtra .taG>.taC{order:50}
${ORDEN.map((k,i)=>`#t-tiempo #tExtra .taG>.taC[data-tc="${i}"]{order:${i}}`).join('\n')}
#t-tiempo #tExtra .taG>.taC.taAncho{grid-column:auto}
#t-tiempo .taC.tcBt{cursor:pointer;position:relative;-webkit-tap-highlight-color:transparent}
#t-tiempo .taC.tcBt:active{transform:scale(.98)}
#t-tiempo .taC.tcBt:after{content:'';position:absolute;top:15px;right:12px;width:7px;height:7px;border-right:2px solid #3d7031;border-bottom:2px solid #3d7031;transform:rotate(-45deg);opacity:.75}`;
document.head.appendChild(st);

const ICL='<svg width="16" height="16" viewBox="0 0 24 24" aria-hidden="true"><g fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 12a9 9 0 0 1 18 0z"/><path d="M12 12v7a2 2 0 0 0 4 0"/></g></svg>';
const ICN='<svg width="16" height="16" viewBox="0 0 24 24" aria-hidden="true"><g fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M12 2v20M3.3 7l17.4 10M20.7 7 3.3 17"/><path d="m9 4 3 2 3-2M9 20l3-2 3 2"/></g></svg>';
const tit=c=>{const s=c.querySelector('.taL>span');return s?s.textContent.trim():'';};
function clave(c){if(c.dataset.tcK)return c.dataset.tcK;let t=tit(c);
  if(c.dataset.ta==='presion')t='Presión';else if(c.dataset.ta==='horas')t='Hora a hora';else if(c.dataset.tcN)t=c.dataset.tcN;
  else{try{['eu','en','fr'].forEach(l=>{const D=I18N[l]||{};const k=ORDEN.concat(['Lluvia hoy']).find(x=>D[x]===t);if(k)t=k;});}catch(e){}}
  if(t==='Lluvia hoy')t='Lluvia';
  if(ORDEN.includes(t))c.dataset.tcK=t;return t;}

let ocupado=false;
function prepara(){if(ocupado)return;ocupado=true;
  try{const g=$('tExtra').querySelector('.taG');if(!g)return;
    // «Lluvia»: copia del dato del mapa; al tocarla hace lo mismo que el de antes (abre la lluvia pueblo a pueblo)
    const pill=document.querySelector('#tNow .taDer [data-ta-k="Lluvia hoy"]');
    const pr=pill&&pill.querySelector('b')?pill.querySelector('b').textContent:'—';
    let ll=g.querySelector('[data-tc-n="Lluvia"]');
    const htmlL=`<span class="taL">${ICL}<span>Lluvia</span></span><span class="taV">${pr}</span><span class="taS"><span>probabilidad hoy · pueblo a pueblo</span></span>`;
    if(!ll){ll=document.createElement('div');ll.className='taC tcBt';ll.dataset.tcN='Lluvia';ll.setAttribute('role','button');ll.tabIndex=0;
      const go=()=>{const p=document.querySelector('#tNow .taDer [data-ta-k="Lluvia hoy"]');if(p)p.click();};
      ll.addEventListener('click',go);ll.addEventListener('keydown',e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();go();}});g.prepend(ll);}
    if(ll.dataset.h!==htmlL){ll.innerHTML=htmlL;ll.dataset.h=htmlL;}
    // «Nieve»: abre la pantalla de Nieve
    if(!g.querySelector('[data-tc-n="Nieve"]')&&$('t-nieve')){const n=document.createElement('div');n.className='taC tcBt';n.dataset.tcN='Nieve';n.setAttribute('role','button');n.tabIndex=0;
      n.innerHTML=`<span class="taL">${ICN}<span>Nieve</span></span><span class="taV" style="font-size:18px"><span>Cotas y espesor</span></span><span class="taS"><span>nevadas, nieve en el suelo y aludes</span></span>`;
      const go=()=>showTab('nieve');n.addEventListener('click',go);n.addEventListener('keydown',e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();go();}});g.appendChild(n);}
    // el orden
    g.querySelectorAll(':scope>.taC').forEach(c=>{const i=ORDEN.indexOf(clave(c));const v=i<0?'':String(i);if(c.dataset.tc!==v){if(v)c.dataset.tc=v;else delete c.dataset.tc;}});
  }catch(e){console.error('tiempo-cuadros',e);}finally{ocupado=false;}}
let tm=null;new MutationObserver(()=>{if(!tm)tm=setTimeout(()=>{tm=null;prepara();},120);}).observe(sec,{childList:true,subtree:true});   // sin «debounce»: los avisos que pasan cambian la pantalla sin parar
prepara();
try{Object.assign(I18N.eu,{'Lluvia':'Euria','Nieve':'Elurra','Cotas y espesor':'Kotak eta lodiera','probabilidad hoy · pueblo a pueblo':'gaurko probabilitatea · herriz herri','nevadas, nieve en el suelo y aludes':'elurteak, lurreko elurra eta elur-jausiak'});
  Object.assign(I18N.en,{'Lluvia':'Rain','Nieve':'Snow','Cotas y espesor':'Levels and depth','probabilidad hoy · pueblo a pueblo':'chance today · town by town','nevadas, nieve en el suelo y aludes':'snowfall, snow on the ground and avalanches'});
  Object.assign(I18N.fr,{'Lluvia':'Pluie','Nieve':'Neige','Cotas y espesor':'Altitudes et épaisseur','probabilidad hoy · pueblo a pueblo':'probabilité aujourd’hui · village par village','nevadas, nieve en el suelo y aludes':'chutes de neige, neige au sol et avalanches'});}catch(e){}
})();
