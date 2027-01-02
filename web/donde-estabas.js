/* =====================================================================
   ↩️ SEGUIR DONDE ESTABAS (2 ene. 2027, lo pidió Pedro)
   Apunta en el móvil la pantalla abierta y por dónde iba. Si la app se recarga (pantalla nueva) o Android la
   cierra en segundo plano para liberar memoria, al volver antes de 10 minutos se abre ahí, sin el logo.
   La decisión se toma al principio de index.html (window.BNA_SIGUE). Solo en la app de Android.
   Si se ha tocado un aviso, manda el aviso (push.js lo abre después). Va el último en index.html.
   ===================================================================== */
(function(){
if(!window.AndroidNet)return;
const V=window.BNA_SIGUE,act=()=>{const s=document.querySelector('section.on[id^="t-"]');return s?s.id.slice(2):'';};
let listo=!V,ult='';
const guarda=()=>{if(!listo)return;try{localStorage.setItem('bnaDonde',JSON.stringify({t:ult&&(ult===act()||(act()==='mapa'&&/^(sim|libre|mapa)$/.test(ult)))?ult:act(),y:Math.round(window.scrollY),at:Date.now()}));}catch(e){}};
const _st=window.showTab||showTab;
window.showTab=showTab=function(t){const r=_st.apply(this,arguments);ult=t;setTimeout(guarda,50);return r;};
document.addEventListener('visibilitychange',guarda);
setInterval(()=>{if(!document.hidden)guarda();},15e3);
if(V){
  const sec=/^(sim|libre)$/.test(V.t)?'mapa':V.t;let toco=false,n=0;
  ['touchstart','mousedown','wheel'].forEach(e=>addEventListener(e,()=>{toco=true;},{once:true,passive:true}));
  setTimeout(()=>{
    try{if(!toco&&V.t!=='mtiempo'&&document.getElementById('t-'+sec))showTab(V.t);}catch(e){}
    listo=true;
    // los datos tardan en llegar: se baja hasta donde iba en cuanto la pantalla es lo bastante larga
    const tab=act(),iv=setInterval(()=>{if(toco||++n>20||act()!==tab||!V.y||tab!==sec){clearInterval(iv);return;}
      if(document.documentElement.scrollHeight-innerHeight>=V.y){window.scrollTo(0,V.y);clearInterval(iv);}},250);
  },60);
}
})();
