/* =====================================================================
   📈 HISTÓRICO DEL CLIMA (30 dic. 2026, lo pidió Pedro)
   - Arreglado: antes los días pasados se pedían a la previsión de Open-Meteo; con el cupo gastado respondía el plan B
     (om-casa.js), que solo guarda una semana, y el resto salía como 0 litros. Ahora todo sale del ARCHIVO, y un día sin
     dato es «sin dato», nunca 0.
   - Los 272 municipios (el desplegable lo llena tiempo-detalle.js).
   - Desde 1950: archivos de la rama «clima» (tools/clima_historico.py). Se compara siempre con el mismo modelo
     (era5_seamless). Si el pueblo aún no está preparado, se enseña el más cercano y se dice.
   - Tarjetas: ¿es normal? (media 1991-2020), tal día como hoy, elige un día, ¿hace más calor que antes?, récords (AEMET).
   ===================================================================== */
(function(){
const $=i=>document.getElementById(i),sec=$('t-clima');if(!sec||typeof climaRender!=='function')return;
const X=s=>String(s==null?'':s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const RAMA='https://raw.githubusercontent.com/Son-Pe-Technology/basatina/clima/';
const DM=864e5,num=s=>Math.round(Date.parse(s+'T00:00Z')/DM),fec=n=>new Date(n*DM).toISOString().slice(0,10);
const MESL=['enero','febrero','marzo','abril','mayo','junio','julio','agosto','septiembre','octubre','noviembre','diciembre'];
const larga=s=>{const [y,m,d]=s.split('-').map(Number);return `${d} de ${MESL[m-1]} de ${y}`;};
const g=v=>fmtN(v,1)+'°',l=v=>fmtN(v,v<10?1:0)+(Math.abs(v-1)<.05?' litro':' litros');
const media=a=>a.reduce((x,y)=>x+y,0)/a.length;
const ayer=()=>num(ymd(new Date()))-1;

/* ---------- datos ---------- */
let IND=null;const ARC={},REC={};
async function pide(u){try{const r=await fetch(u);return r.ok?await r.json():null;}catch(e){return null;}}
async function hist(t){if(!IND)IND=await pide(RAMA+'indice.json?t='+Math.floor(Date.now()/36e5));
  if(!IND||!IND.pts||!IND.pts.length)return null;
  let b=null,bd=1e9;for(const p of IND.pts){const d=Math.hypot((p[1]-t[1])*111.2,(p[2]-t[2])*111.3*Math.cos(t[1]*Math.PI/180));if(d<bd){bd=d;b=p;}}
  if(bd>40)return null;
  if(!ARC[b[3]]){const j=await pide(RAMA+b[3]+'.json');if(!j||!j.mx)return null;j.i0=num(j.ini);j.i1=num(j.fin);ARC[b[3]]=j;}
  return {J:ARC[b[3]],km:bd,suyo:bd<1.8};}
const deJ=(J,n)=>{const i=n-J.i0;if(i<0||n>J.i1)return null;const a=J.mx[i],b=J.mn[i],p=J.p[i];return a==null||b==null||p==null?null:{mx:a/10,mn:b/10,me:(a+b)/20,p:p/10};};
// los días que no están en el archivo preparado: mismo modelo y, para los últimos 6 días (aún sin él), el mejor disponible
async function reciente(t,n0){const k=t[1]+','+t[2]+','+n0,fin=ayer();if(REC[k]&&REC[k].fin===fin)return REC[k].D;
  const j=await getJSON(`${OMA}?latitude=${t[1]}&longitude=${t[2]}&start_date=${fec(n0)}&end_date=${fec(fin)}&daily=temperature_2m_max,temperature_2m_min,precipitation_sum&models=era5_seamless,best_match${TZ}`);
  const d=j&&j.daily;if(!d||!d.time)return null;
  const K=v=>[d[v+'_era5_seamless']||[],d[v+'_archive_best_match']||d[v+'_best_match']||d[v]||[]],A=K('temperature_2m_max'),B=K('temperature_2m_min'),P=K('precipitation_sum'),D={};
  d.time.forEach((f,i)=>{const q=[0,1].find(s=>A[s][i]!=null&&B[s][i]!=null&&P[s][i]!=null);if(q!=null)D[num(f)]={mx:A[q][i],mn:B[q][i],me:(A[q][i]+B[q][i])/2,p:P[q][i]};});
  if(!Object.keys(D).length)return null;REC[k]={fin,D};return D;}

/* ---------- pantalla ---------- */
const mk=(id,tit)=>{const c=document.createElement('div');c.className='card';c.id=id;c.style.display='none';c.innerHTML=(tit?`<b>${tit}</b>`:'')+'<div class="cu"></div>';return c;};
const cN=mk('cpN','⚖️ ¿Es normal?'),cH=mk('cpH'),cD=mk('cpD','🎂 Elige un día'),cC=mk('cpC','🌡️ ¿Hace más calor que antes?'),cR=mk('cpR','🏆 Récords medidos en Pamplona'),cF=mk('cpF');
$('cKpi').after(cN);$('cMonCard').after(cH,cD,cC,cR,cF);
const pon=(c,h)=>{c.querySelector('.cu').innerHTML=h;c.style.display='';};
const fila=(a,b,s)=>`<div class="st"><div><b>${a}</b>${s?`<div class="s">${s}</div>`:''}</div><div class="v" style="font-size:16px;text-align:right">${b}</div></div>`;
let gen=0,EST=null;

climaFetch=async function(){const G=++gen,t=TOWNS[TOWN],K=$('cKpi');K.innerHTML='<div class="note">Cargando el histórico de '+X(t[0])+'…</div>';
  [cN,cH,cD,cC].forEach(c=>c.style.display='none');
  const fin=ayer(),h=await hist(t);if(G!==gen)return;
  const J=h&&h.suyo?h.J:null,n0=J?J.i1+1:fin-731,R=n0<=fin?await reciente(t,n0):{};if(G!==gen)return;
  const dia=n=>(R&&R[n])||(J&&deJ(J,n))||null;EST={t,h,J,dia,fin};
  let ini;if(CP==='ytd')ini=num(fec(fin).slice(0,4)+'-01-01');else ini=fin-(+CP-1);
  const D={},dates=[],prev={precipitation_sum:[],temperature_2m_mean:[]};
  for(let n=ini;n<=fin;n++){const v=dia(n);if(v){const f=fec(n);D[f]=v;dates.push(f);}
    const f=fec(n),a=(+f.slice(0,4)-1)+f.slice(4),w=f.slice(5)==='02-29'?null:dia(num(a));if(w){prev.precipitation_sum.push(w.p);prev.temperature_2m_mean.push(w.me);}}
  const tot=fin-ini+1;
  if(dates.length<tot*.9){CL=null;K.innerHTML='<div class="note">Ahora no han llegado los datos de este periodo. Prueba dentro de un rato.</div>';$('cChTit').parentNode.style.display='none';$('cMonCard').style.display='none';}
  else{$('cChTit').parentNode.style.display='';CL={town:t[0],dates,D,prev:prev.precipitation_sum.length>=tot*.9?prev:null};climaRender();if(J)normal(ini,fin,dates.map(f=>D[f]));}
  historia();};

const HAB=(J,ini,fin)=>{const P=[],T=[],a=fec(ini),b=fec(fin),dy=+b.slice(0,4)-+a.slice(0,4),L=fin-ini;
  for(let y=1991;y<=2020;y++){const f0=num(`${y-dy}-${a.slice(5)==='02-29'?'02-28':a.slice(5)}`);let p=0,s=0,n=0;for(let k=f0;k<=f0+L;k++){const v=deJ(J,k);if(v){p+=v.p;s+=v.me;n++;}}if(n>=L*.95){P.push(p);T.push(s/n);}}
  return P.length>=25?{P,T,p:media(P),t:media(T),n:P.length}:null;};
const juicio=(v,L,mas,menos,igual)=>{const s=L.filter(x=>x>v).length,i=L.filter(x=>x<v).length,n=L.length;return s<=n*.2?[mas,s]:i<=n*.2?[menos,i]:[igual,-1];};
const cuantos=(k,n,que)=>k===0?`En ninguno de los ${n} años de referencia ${que}.`:k===1?`Solo en 1 de los ${n} años de referencia ${que}.`:`Solo en ${k} de los ${n} años de referencia ${que}.`;
function normal(ini,fin,V){const H=HAB(EST.J,ini,fin);if(!H)return;const p=V.reduce((a,v)=>a+v.p,0),t=media(V.map(v=>v.me)),dt=t-H.t;
  const [a,ka]=juicio(t,H.T,'Más cálido de lo normal','Más frío de lo normal','Temperatura normal'),[b,kb]=juicio(p,H.P,'Más lluvioso de lo normal','Más seco de lo normal','Lluvia normal');
  pon(cN,fila('🌡️ '+a,(dt>=0?'+':'−')+g(Math.abs(dt)),`Media de ${g(t)}; lo habitual en estas fechas es ${g(H.t)}. ${ka<0?'':cuantos(ka,H.n,a.startsWith('Más c')?'hizo más calor':'hizo más frío')}`)
    +fila('💧 '+b,l(p),`Lo habitual en estas fechas son ${l(H.p)} por metro cuadrado. ${kb<0?'':cuantos(kb,H.n,b.includes('lluv')?'llovió más':'llovió menos')}`)
    +'<div class="note" style="margin-top:6px">«Lo habitual» es la media de 1991 a 2020 en las mismas fechas.</div>');}

function historia(){const {t,h}=EST;if(!h){pon(cH,'<b>📅 Desde 1950</b><div class="note">Ahora no se han podido cargar los datos antiguos. Prueba dentro de un rato.</div>');return;}
  const J=h.J,otro=h.suyo?'':`<div class="note" style="margin:4px 0;padding:6px 10px;border-radius:10px;background:#fff4d6;color:#5b4300">Los datos antiguos de ${X(t[0])} se están preparando. De momento, estos son los de <b>${X(J.n)}</b>, a ${fmtN(h.km,0)} km.</div>`,lug=X(J.n);
  // 📅 tal día como hoy
  const md=ymd(new Date()).slice(5),L=[];for(let y=+J.ini.slice(0,4);y<=+J.fin.slice(0,4);y++){if(md==='02-29'&&new Date(y,1,29).getMonth()!==1)continue;const v=deJ(J,num(y+'-'+md));if(v)L.push({y,...v});}
  if(L.length>10){const mx=L.reduce((a,b)=>b.mx>a.mx?b:a),mn=L.reduce((a,b)=>b.mn<a.mn?b:a),pp=L.reduce((a,b)=>b.p>a.p?b:a),ll=L.filter(v=>v.p>=1).length,[,m,d]=('x-'+md).split('-').map(Number);
    pon(cH,`<b>📅 Tal día como hoy en ${lug}</b>${otro}<div class="note">Los ${d} de ${MESL[m-1]} desde ${L[0].y} hasta ${L[L.length-1].y}</div>`
      +fila('🔥 El más cálido',g(mx.mx),'Año '+mx.y)+fila('❄️ El más frío',g(mn.mn),'Año '+mn.y)+(pp.p>=1?fila('🌧️ El más lluvioso',l(pp.p),'Año '+pp.y):'')
      +fila('Lo habitual',`${g(media(L.map(v=>v.mx)))} / ${g(media(L.map(v=>v.mn)))}`,`Máxima y mínima medias. Ha llovido en ${ll} de los ${L.length} años.`)
      +`<details style="margin-top:8px"><summary>Año a año</summary>${L.slice().reverse().map(v=>`<div class="st"><b>${v.y}</b><span>${g(v.mx)} / ${g(v.mn)} · ${v.p<.1?'sin lluvia':l(v.p)}</span></div>`).join('')}</details>`);}
  // 🎂 elige un día
  const din=h.suyo?EST.dia:n=>deJ(J,n),tope=fec(h.suyo?EST.fin:J.i1),prevV=$('cpDia')&&$('cpDia').value;
  pon(cD,`${otro}<div class="note">El día que naciste, el de tu boda… Desde el 1 de enero de ${J.ini.slice(0,4)}.</div><input type="date" id="cpDia" class="town" min="${J.ini}" max="${tope}" aria-label="Elige un día" style="width:100%;box-sizing:border-box;margin-top:8px;min-height:46px;padding:0 12px;font-size:16px"><div id="cpDiaR"></div>`);
  const I=$('cpDia');I.onchange=()=>undia(I.value,din,J,tope);if(prevV){I.value=prevV;undia(prevV,din,J,tope);}
  // 🌡️ ¿hace más calor?
  const A=[];for(let y=+J.ini.slice(0,4);y<=+J.fin.slice(0,4);y++){let s=0,n=0;for(let k=num(y+'-01-01');k<=num(y+'-12-31');k++){const v=deJ(J,k);if(v){s+=v.me;n++;}}if(n>355)A.push([y,s/n]);}
  const ref=A.filter(a=>a[0]>=1961&&a[0]<=1990),ult=A.slice(-10);
  if(ref.length>28&&ult.length===10){const b=media(ref.map(a=>a[1])),u=media(ult.map(a=>a[1])),df=u-b,top=A.slice().sort((a,b)=>b[1]-a[1]).slice(0,5).map(a=>a[0]);
    pon(cC,`${otro}<div style="margin-top:6px">En ${lug}, los años ${ult[0][0]} a ${ult[9][0]} han sido de media <b>${g(Math.abs(df))} más ${df>=0?'cálidos':'fríos'}</b> que los de 1961 a 1990.</div>
      <canvas id="cpCv" style="width:100%;height:190px;margin-top:8px;border-radius:10px"></canvas><div class="note">Cada barra es un año: roja si fue más cálido que la media de 1961 a 1990 (${g(b)}), azul si fue más frío.<br>Los cinco más cálidos: ${top.join(', ')}.</div>`);
    barras(A,b);}else cC.style.display='none';}
function undia(f,din,J,tope){const R=$('cpDiaR');if(!R)return;if(!/^\d{4}-\d\d-\d\d$/.test(f||'')){R.innerHTML='';return;}
  if(f<J.ini||f>tope){R.innerHTML=`<div class="note" style="margin-top:8px">Elige un día entre el ${larga(J.ini)} y el ${larga(tope)}.</div>`;return;}
  const v=din(num(f)),y=+f.slice(0,4),m=+f.slice(5,7),a=num(f.slice(0,8)+'01'),z=num(ymd(new Date(y,m,0))),M=[];for(let k=a;k<=z;k++){const w=din(k);if(w)M.push(w);}
  const ds=new Date(f+'T12:00').toLocaleDateString('es-ES',{weekday:'long'});
  let h=`<div style="margin-top:10px"><b>${ds.replace(/^./,c=>c.toUpperCase())}, ${larga(f)}</b></div>`+(v?`<div class="kpi" style="margin-top:6px"><div><span class="note">🔥 Máxima</span><b>${g(v.mx)}</b></div><div><span class="note">❄️ Mínima</span><b>${g(v.mn)}</b></div><div><span class="note">🌧️ Lluvia</span><b>${v.p<.1?'Nada':l(v.p)}</b></div></div>`:'<div class="note">No hay datos de ese día.</div>');
  if(M.length===z-a+1){const H=HAB(J,a,z),p=M.reduce((s,w)=>s+w.p,0),t=media(M.map(w=>w.me));
    h+=`<div style="margin-top:8px"><b>El mes: ${MESL[m-1]} de ${y}</b><div class="note">Temperatura media de ${g(t)}${H?` (lo habitual, ${g(H.t)})`:''} y ${l(p)} de lluvia${H?` (lo habitual, ${l(H.p)})`:''}, en ${M.filter(w=>w.p>=1).length} días.</div></div>`;}
  R.innerHTML=h;}
function barras(A,b){const cv=$('cpCv');if(!cv||cv.clientWidth<10)return;const r=Math.min(window.devicePixelRatio||1,2),W=cv.clientWidth,H=190;cv.width=W*r;cv.height=H*r;const x=cv.getContext('2d');x.scale(r,r);x.fillStyle='#fff';x.fillRect(0,0,W,H);
  const L=34,R=W-6,T=12,B=H-22,M=Math.max(1,Math.ceil(Math.max(...A.map(a=>Math.abs(a[1]-b)))*2)/2),y0=(T+B)/2,Y=v=>y0-(B-T)/2*v/M,w=(R-L)/A.length;
  x.font='11px system-ui';x.fillStyle='#455a64';x.textAlign='right';x.textBaseline='middle';for(const v of [M,0,-M]){x.strokeStyle=v?'#dfe5e0':'#90a4ae';x.beginPath();x.moveTo(L,Y(v));x.lineTo(R,Y(v));x.stroke();x.fillText((v>0?'+':v<0?'−':'')+fmtN(Math.abs(v),v%1?1:0)+'°',L-4,Y(v));}
  A.forEach((a,i)=>{const d=a[1]-b;x.fillStyle=d>=0?`rgb(${Math.round(235-60*d/M)},${Math.round(150-125*d/M)},${Math.round(120-90*d/M)})`:`rgb(${Math.round(140+100*d/M)},${Math.round(185+85*d/M)},${Math.round(225+25*d/M)})`;const y=Y(d);x.fillRect(L+i*w+.5,Math.min(y,y0),Math.max(1,w-1),Math.max(1,Math.abs(y-y0)));});
  x.fillStyle='#455a64';x.textAlign='center';A.forEach((a,i)=>{if(a[0]%20===0||(i===0&&a[0]%20<10))x.fillText(a[0],Math.max(L+12,L+i*w+w/2),H-9);});}

/* ---------- 🏆 récords oficiales (AEMET permite reproducirlos citándola). Valores consultados el 30 dic. 2026 ---------- */
const AE='https://www.aemet.es/es/serviciosclimaticos/datosclimatologicos/efemerides_extremos?w=0&k=nav&l=9263D&datos=det&x=9263D&m=13&v=todos';
pon(cR,'<div class="note">Estos sí son de un termómetro: el del aeropuerto, desde 1975.</div>'+fila('🔥 Temperatura más alta','42,3°','17 de julio de 2022')+fila('❄️ Temperatura más baja','−16,2°','12 de enero de 1985')
  +fila('🌧️ Más lluvia en un día','107,4 litros','9 de octubre de 1979')+fila('☔ Mes más lluvioso','244,1 litros','Enero de 2013')+fila('🏜️ Mes más seco','0 litros','Septiembre de 1985')+fila('💨 Racha de viento más fuerte','130 km/h','7 de febrero de 1996 (desde 1981)')
  +'<div class="note" style="margin-top:6px">© AEMET, datos hasta noviembre de 2026. <a href="#" id="cpAe">Ver en su web</a></div>');
const abre=u=>{if(typeof APP!=='undefined'&&APP&&window.AndroidNet&&window.AndroidNet.openUrl)window.AndroidNet.openUrl(u);else window.open(u,'_blank','noopener');};
$('cpAe').onclick=e=>{e.preventDefault();abre(AE);};
pon(cF,'<b>ℹ️ De dónde salen los datos</b><div class="note">Los de cada pueblo son un cálculo hecho con las medidas de toda la zona, no los de un termómetro en la plaza: sirven sobre todo para comparar unos años con otros. En Pamplona, por ejemplo, salen de media 1 grado más frío que lo que mide AEMET en el aeropuerto, y las tormentas fuertes se quedan cortas. Llegan hasta ayer. 1 mm de lluvia es 1 litro por metro cuadrado.<br>Fuente: archivo de <a href="#" id="cpOm">Open-Meteo</a> con datos ERA5 de Copernicus (CC BY 4.0).</div>');
$('cpOm').onclick=e=>{e.preventDefault();abre('https://open-meteo.com/');};
document.querySelectorAll('#cSeg button').forEach(b=>b.onclick=()=>{CP=b.dataset.p;document.querySelectorAll('#cSeg button').forEach(x=>x.classList.toggle('on',x===b));climaFetch();});
})();
