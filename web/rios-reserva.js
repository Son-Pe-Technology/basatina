/* =====================================================================
   🌊🛟 LOS RÍOS, CON DOS RESERVAS (2 ene. 2027, lo pidió Pedro) — solo app de Android; va detrás de rios-web.js
   1. El SAIH Ebro, leído por el móvil, como siempre.
   2. Si no hay lectura del Arga de la última hora: la del servidor de casa (rios_avisos.json, cada 10 minutos).
   3. Si tampoco: la copia de esa lectura guardada fuera de casa (rama «saih», tools/rios_saih.py).
   La 2 y la 3 las trae riosWeb.lee() (rios-web.js). De cada estación manda siempre el dato más nuevo, con su hora, y nada de más
   de 3 horas. En cuanto el SAIH vuelve, sus datos sustituyen a los de reserva. Arriba se dice de dónde salen.
   La reserva trae caudal, nivel y aviso. No trae embalses, tendencia ni las gráficas: eso solo sale del SAIH.
   ===================================================================== */
(function(){
if(typeof APP==='undefined'||!APP||!window.riosWeb||typeof cauRender!=='function'||typeof pick!=='function')return;
const $=i=>document.getElementById(i),MAX=3*3600e3,p2=n=>String(n).padStart(2,'0');
const fecha=t=>{const d=new Date(t);return `${d.getFullYear()}-${p2(d.getMonth()+1)}-${p2(d.getDate())} ${p2(d.getHours())}:${p2(d.getMinutes())}:00`;};
const ult=x=>x&&/^\d{4}-\d\d-\d\d \d\d:\d\d/.test(x.ULTIMA_FECHA||'')?x.ULTIMA_FECHA.slice(0,16):'';
// de las dos lecturas de una misma señal, la más nueva
const _pick=pick;pick=function(st,k){if(!st||!st.tags)return _pick(st,k);const T=Object.values(st.tags);if(!T.some(x=>x._res))return _pick(st,k);
  const o=_pick({tags:T.filter(x=>!x._res)},k),r=T.find(x=>x._res===k);return r&&(!o||ult(r)>ult(o))?r:o;};
const NIV=[['🟢 Sin aviso','#2e7d32'],['🟡 Aviso amarillo','#f9a825'],['🟠 Aviso naranja','#ef6c00'],['🔴 Aviso rojo','#c62828']];
const _al=alertOf;alertOf=function(t){return _al(t)||(t&&t._lv!=null?NIV[Math.max(0,Math.min(3,Math.floor(t._lv)))]:null);};
// si la lista de estaciones de un río es la de reserva, se sigue intentando la buena
const _rs=rivStations;rivStations=function(r){const tmp=RIVST[r]&&RIVST[r]._res?RIVST[r]:null;if(!tmp)return _rs(r);
  delete RIVST[r];const pr=_rs(r);if(!RIVST[r])RIVST[r]=tmp;return pr.then(L=>L&&L.length?L:tmp);};

function mete(D){if(!CAU)CAU={};let n=0;const R={};
  Object.entries(D.est).forEach(([c,e])=>{if(/^N-/.test(c)||!e.t||Date.now()-e.t>MAX)return;n++;
    const o=CAU[c]||(CAU[c]={code:c,name:e.n,tags:{}});if(!o.riv)o.riv=e.r;const f=fecha(e.t);
    const pon=(k,v)=>{if(v==null||isNaN(v))return;o.tags['_res'+k]={_res:k,_lv:k==='n'?e.lv:null,CW_REMOTA_TXT:c,LS_TAG_TXT:'_res'+k,LS_DESCRIPCION:k==='q'?'CAUDAL RÍO':'NIVEL RÍO',VALOR_QM:+v,LS_UNID_ING:k==='q'?'m³/s':'m',LS_TIPO_SENAL:k==='q'?'Q':'N',LS_TENDENCIA:'',ULTIMA_FECHA:f,DECIMALES_VALOR:2};};
    pon('n',e.u==='m'?e.v:null);pon('q',e.q!=null?e.q:e.u!=='m'?e.v:null);
    (R[e.r]=R[e.r]||[]).push({code:c,name:e.n,tipo:'A',lat:null,lon:null});});
  const O=riosWeb.ORD||{};
  Object.keys(R).forEach(r=>{if(r==='arga'||!RIVDEF[r]||(RIVST[r]&&RIVST[r].length&&!RIVST[r]._res))return;const s=(O[r]||[]).flat(),i=c=>{const k=s.indexOf(c);return k<0?99:k;};
    const L=R[r].sort((a,b)=>i(a.code)-i(b.code));L._res=1;RIVST[r]=L;});
  return n;}
// ¿hay del SAIH una lectura del Arga (Burlada o Pamplona) de la última hora?
function hay(){const lim=fecha(Date.now()-3600e3).slice(0,16);return ['A313','A323'].some(c=>CAU&&CAU[c]&&Object.values(CAU[c].tags).some(x=>!x._res&&ult(x)>=lim));}
const st=document.createElement('style');st.textContent='html body .rrAv{background:#fff8e6!important;color:#3d2e00!important;-webkit-text-fill-color:#3d2e00!important;border-left:5px solid #f0a020;border-radius:12px;padding:10px 12px!important;text-shadow:none!important;opacity:1!important}';document.head.appendChild(st);
const quita=()=>document.querySelectorAll('.rrAv').forEach(x=>x.classList.remove('rrAv'));
let ocupado=false,t0=0,puesto=false,avisa=()=>{};
// con los datos de reserva a la vista, un «❌ el SAIH no responde» solo confunde: se dice de dónde salen
const _rm=rivMsg;rivMsg=function(x){if(/^❌/.test(x)&&puesto&&puesto.gen&&RIVST[RIV]&&RIVST[RIV]._res)return avisa(puesto);return _rm(x);};
async function mira(fuerza){if(ocupado||(document.hidden&&!fuerza))return false;
  if(hay()){if(puesto)quita();puesto=false;return false;}
  avisa=D=>{const h=new Date(D.gen*1000).toLocaleTimeString('es-ES',{hour:'2-digit',minute:'2-digit'}),s='🛟 El SAIH Ebro no contesta ahora en este móvil. Datos leídos del SAIH por nuestro servidor a las '+h+'.';
    const i=$('cauInfo');if(i){i.textContent=s;i.classList.add('rrAv');}const n=$('rivNote');if(n&&RIV!=='arga'){n.textContent=s;n.classList.add('rrAv');}};
  if(puesto&&!fuerza&&Date.now()-t0<5*60e3){if(puesto.gen)avisa(puesto);return true;}
  ocupado=true;
  try{const D=await riosWeb.lee(true);t0=Date.now();if(!D||!D.est||Date.now()/1000-D.gen>MAX/1000||hay()||!mete(D))return false;puesto=D;
    cauRender();if(RIV!=='arga')rivRender();avisa(D);
    const q=cauRefQ();if(MAPM==='live')liveMap();if(typeof MTL!=='undefined'&&MTL==='rios')mtDraw();
    if(q){const fb=$('fb');fb.value=Math.round(Math.max(.5,Math.min(500,q.v))*10)/10;$('fbv').textContent=fb.value;if(typeof fcRender==='function')fcRender();}
    return true;
  }catch(e){console.log('rios-reserva',e);return false;}finally{ocupado=false;}}
setTimeout(mira,12000);setInterval(mira,20000);
window.riosReserva={mira,mete,hay};
})();
