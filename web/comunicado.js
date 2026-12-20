/* =====================================================================
   📣 COMUNICADOS DEL EQUIPO EN EL INICIO (20 dic. 2026, lo pidió Pedro) — se carga el último
   Arriba del Inicio, una tarjeta con un mensaje del equipo BasatiNA para todo el que abre la app.
     - CM_LISTA: los comunicados. Para poner uno nuevo, añade una línea con:
         id (único, para recordar si alguien lo cerró), desde y hasta (AAAA-MM-DD, los dos días incluidos),
         icono, título y texto (cada frase en su línea de la lista, para poder traducirlas en idiomas.js).
     - Se cierra con ×; una vez cerrado no vuelve a salir en ese móvil.
   ===================================================================== */
(function(){
const CM_LISTA=[
  {id:'gracias-andrea-rne',desde:'2026-12-20',hasta:'2026-12-27',ic:'📻',ti:'¡Gracias, Andrea!',
   tx:['Queremos dar las gracias a Andrea, de RNE Navarra, por dar voz a BasatiNA.',
       'Por tu cercanía y por convertir unos nervios en una charla entre amigos.',
       'Eskerrik asko!']}
];
const hoy=(()=>{const d=new Date();return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0');})();
const st=document.createElement('style');st.textContent=`
.cmC{position:relative;margin:10px 0 12px;border-radius:20px;padding:16px 46px 16px 16px;display:flex;gap:14px;align-items:flex-start;
  background:linear-gradient(135deg,#f3fbf4 0%,#e3f3e6 100%)!important;color:#2c3a2f!important;border:2px solid #a8d5ae;box-shadow:0 6px 18px rgba(46,107,47,.15)}
.cmC .ci{font-size:40px;line-height:1;flex:none}
.cmC small.ce{display:block;font-weight:800;font-size:11.5px;letter-spacing:.06em;text-transform:uppercase;color:#2e6b2f;margin-bottom:2px}
.cmC b{display:block;font-family:Montserrat,system-ui,sans-serif;font-weight:900;font-size:21px;line-height:1.15;color:#1f5a22}
.cmC .ct{display:block;font-size:14.5px;line-height:1.45;margin-top:6px}
.cmC .cf{display:block;margin-top:8px;font-weight:800;font-size:13px;color:#2e6b2f}
.cmC .cx{position:absolute;top:8px;right:10px;width:30px;height:30px;border-radius:15px;border:0;background:rgba(0,0,0,.07);color:#5b6660;font-size:18px;line-height:30px;padding:0}`;
document.head.appendChild(st);
const esc=s=>String(s==null?'':s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
function cerrado(id){try{return (localStorage.getItem('cmCerrados')||'').split('|').includes(id);}catch(e){return false;}}
function cierra(id){try{const v=(localStorage.getItem('cmCerrados')||'').split('|').filter(Boolean);if(!v.includes(id))v.push(id);localStorage.setItem('cmCerrados',v.join('|'));}catch(e){}}
function pinta(){
  const S=document.getElementById('t-mtiempo');if(!S)return;
  CM_LISTA.filter(c=>hoy>=c.desde&&hoy<=c.hasta&&!cerrado(c.id)).forEach(c=>{
    const id='cm-'+c.id;if(document.getElementById(id))return;
    S.insertAdjacentHTML('afterbegin',`<div class="cmC" id="${id}"><span class="ci">${c.ic}</span><div>`+
      `<small class="ce"><span>Comunicado del equipo</span></small><b>${esc(c.ti)}</b>`+
      c.tx.map(t=>`<span class="ct">${esc(t)}</span>`).join('')+
      `<span class="cf">💚 <span>Equipo BasatiNA</span></span></div><button class="cx" aria-label="Cerrar">×</button></div>`);
    const el=document.getElementById(id);
    el.querySelector('.cx').onclick=e=>{e.stopPropagation();el.remove();cierra(c.id);};
    // otras partes del Inicio se pintan después y se ponen arriba: la tarjeta vuelve a subir (por debajo de un cumpleaños, si lo hay)
    let n=0;const sube=setInterval(()=>{const s=document.getElementById('t-mtiempo');if(!s||!el.isConnected){clearInterval(sube);return;}
      const zn=s.querySelector(':scope>.znC');const ant=zn?zn.nextElementSibling:s.firstElementChild;
      if(ant!==el){if(zn)zn.after(el);else s.prepend(el);}if(++n>8)clearInterval(sube);},700);
  });}
pinta();setTimeout(pinta,1500);
})();
