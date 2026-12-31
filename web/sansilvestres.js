/* =====================================================================
   SAN SILVESTRES DE NAVARRA (30 dic. 2026, lo pidió Pedro): tarjeta en el Inicio con todas las carreras del 31 de diciembre.
   - Datos: hoja de Pedro, Agenda de la app, ayuntamientos y lasterketak.eus.
   - Sale el 30 y el 31 de diciembre y se quita sola a medianoche. El 31, cada carrera se quita sola a su hora de salida (31 dic. 2026, Pedro);
     si tiene infantil y adultos, sigue hasta que sale la última y enseña solo lo que falta. Sin carreras pendientes, no hay tarjeta.
   - Para otro año: cambiar DIAS, FECHA y la lista R. Para probarla otro día: localStorage.bnaSilvestre='1'.
   - «¿Falta la tuya? Añádela»: usa el camino de eventos-gente.js (panel de administración y correo). Al publicarla en la
     Agenda, sale sola en esta lista (eventos «evg…» del día con «San Silvestre» en el título).
   R = [pueblo, hora infantil, hora adultos, distancia, salida, notas]  («» = no se sabe; no se inventa)
   ===================================================================== */
(function(){
const FECHA='2026-12-31',DIAS=['2026-12-30',FECHA];
const R=[
['Ablitas','','12:00','','Plaza de los Fueros',''],
['Adiós – Muruzábal','','17:00','','Adiós','Aperitivo.'],
['Aezkoa (Orbaizeta)','','11:00','4,45 km','Antigua fábrica de armas','11.ª edición. Adultos 10 €, jóvenes 5 €. Aperitivo a las 13:00.'],
['Alsasua / Altsasu','16:30','18:00','5 km','Frente al Ayuntamiento','49.ª edición. Infantiles gratis, de 16:00 a 16:15.'],
['Arguedas','','17:00','','','Inscripción a las 16:00 en el portal del Ayuntamiento.'],
['Arróniz','17:00','18:00','4 km','La fuente','11.ª edición. 1, 3 o 6 € según la edad, en el Ayuntamiento. Máximo 300 personas.'],
['Barañáin','','12:00','4 km','Plaza del Ayuntamiento','13.ª edición. Inscripción el 30 de 18:00 a 21:00 y el 31 de 10:00 a 11:30, en la Sala de Usos Múltiples. Premio al disfraz.'],
['Beriáin','11:30','','','Plaza Sierra Izaga','Solo infantil. Inscripción a las 11:00 en la salida.'],
['Buñuel','','12:00','','Plaza de los Fueros',''],
['Burlada','17:00','18:00','5 km','Plaza Eugenio Torres','17.ª edición. Inscripción por internet o el 31 desde las 16:00 en la Peña Aldabea.'],
['Cabanillas','','17:00','3,3 km','Plaza del Ayuntamiento','Desde 3 años. Dorsales a las 16:30. La inscripción era hasta el 28.'],
['Cadreita','11:30','12:30','','','Inscripción infantil de 10:30 a 11:25 y adultos a las 12:00. Premio al disfraz.'],
['Caparroso','16:35','17:30','4,5 km','','16.ª edición. 5 €, hasta las 16:00 en la salida.'],
['Cascante','','17:30','','Plaza de los Fueros',''],
['Cintruénigo','','17:30','Unos 4 km','Los Paseos','Relevos de 800 m a las 16:30. 2 €, inscripción desde las 15:30.'],
['Corella','','10:30','','Plaza de los Fueros','20.ª edición, carnavalesca. Hasta las 12:00.'],
['Cortes','','17:00','','Plaza Mayor','16.ª edición.'],
['Elizondo (Baztan)','17:00','18:00','Unos 4 km','Plaza de Elizondo','16.ª edición. El día 31, adultos 5 € y menores 2 €.'],
['Estella-Lizarra','11:00','11:45','3 km','Plaza de la Coronación','13.ª edición, solidaria con la salud mental. Menores de 12 años, inscripción en la salida 30 minutos antes. Dorsales hasta el 30 en Ordoiz.'],
['Falces','','11:30','3,6 km','','3.ª edición.'],
['Fitero','','17:00','','Paseo de San Raimundo','Solidaria.'],
['Fontellas','','16:00','','Calle Norte, en la Casa de Cultura','Inscripción a las 15:30.'],
['Funes','16:30','17:45','4,2 km','','17.ª edición, a favor de la Asociación Navarra de Autismo (ANA). Cadetes a las 17:15.'],
['Fustiñana','11:15','10:30','','','Inscripción infantil a las 10:30 en el Ayuntamiento.'],
['Irurtzun','16:30','17:00','4,5 km','Calle Lizarra','10.ª edición.'],
['Isaba / Izaba','18:00','','Unos 2 km','Paseo de los Donantes','25.ª edición.'],
['Leitza','16:30','','','','11.ª edición. Más información en leitza.eus.'],
['Lekunberri','','12:30','1,7 km','Frontón','Se dona 1 kg de alimentos.'],
['Lerín','15:30','17:00','7,2 km','Calle Mayor, iglesia de Santa María','40.ª edición. Adultos solo por internet; infantiles, allí mismo. Premios en metálico.'],
['Lizaso (Ultzama)','17:30','18:30','4 u 8 km','Lizaso / Iraitzoz','32.ª edición. Adultos 5 y 10 €, en rockthesport hasta las 17:00 del 31.'],
['Los Arcos','17:00','','','Plaza del Coso','12.ª edición. Chiqui, infantil y adultos.'],
['Mañeru – Cirauqui','16:00','','6 km','Mañeru','Los adultos salen después de la infantil.'],
['Mélida','','11:00','4,5 km','','18.ª edición. Inscripción de 10:00 a 10:45 en el Edificio de Usos Múltiples. Chistorrada en la Plaza de los Fueros.'],
['Milagro','12:00','11:00','5 km','Casino','8.ª edición, a favor de Tasubinsa. 5 €, inscripción allí desde las 9:30.'],
['Monreal / Elo','','11:00','','','14.ª edición.'],
['Monteagudo','','11:00','','',''],
['Murieta','11:30','12:00','','Ayuntamiento','12.ª edición, a favor de La fuerza de Yeray. Desde las 10:30, mínimo 3 €.'],
['Obanos','11:30','','','Plaza del Ayuntamiento','Solo infantil.'],
['Olaz (Egüés)','10:15','11:30','4,9 km','Plaza San Sebastián','26.ª edición. Carrera inclusiva a las 11:00 y almuerzo a las 12:00.'],
['Olazagutía / Olazti','18:00','','','Frontón','23.ª edición. Inscripción desde las 17:00.'],
['Olite / Erriberri','17:00','18:00','5,7 km','Plaza Carlos III','26.ª edición. Inscripción el mismo día en el Ayuntamiento. Marcha de 2 km a las 16:30.'],
['Orkoien','','11:30','','Plaza Iturgain','Infantil, hasta 12 años, y absoluta. Premios a los mejores disfraces. Chistorrada.'],
['Pamplona / Iruña','16:45','18:30','Unos 4,5 km','Navas de Tolosa','43.ª edición. 15 € adultos y 4 € menores. La inscripción cierra el 30 a las 14:00. Dorsales hasta las 19:30 del 30 en 4XKM, calle Tafalla 22.'],
['Pamplona, Buztintxuri','11:00','12:15','1 milla','Paseo Santa Lucía','15.ª edición. Familiar a las 11:45. 1 €, el 31 de 9:15 a 10:45.'],
['Ribaforada','','12:30','','Barranco',''],
['San Adrián','11:30','12:00','2,8 km','Plaza Fructuoso Muerza','4.ª edición. Gratuita; la inscripción era hasta el 29. Premio al disfraz.'],
['Sangüesa / Zangoza','17:00','18:00','4,5 km','Arcadas del Ayuntamiento','13.ª edición. Inscripción el 31 de 12:00 a 14:00 y desde las 15:30. Patinaje a las 17:30.'],
['Santesteban / Doneztebe','18:00','18:10','3,5 km','Puerta de la iglesia','19.ª edición. 5 €.'],
['Sartaguda','','11:30','','Plaza de los Fueros','Inscripción desde las 11:00.'],
['Tudela','17:00','18:15','4,25 km','Plaza de los Fueros','45.ª edición. Gratuita. Inclusiva de 500 m a las 17:30. Premio al disfraz.'],
['Tudela, en patines','','11:00','','Patinódromo municipal','3.ª edición. Hasta la Plaza de los Fueros, con campanadas adelantadas a las 11:30.'],
['Uharte Arakil','12:00','12:30','Unos 5 km','Vuelta de San Vicente','8.ª edición, por monte. Adultos 2 €, desde las 11:30 en el bar de las piscinas.'],
['Valtierra','','12:30','','Paseo de la Ribera',''],
['Viana','18:00','18:20','3 km','Plaza del Ayuntamiento','17.ª edición, con opción de 1 km. 3 €, inscripción una hora antes.'],
['Villafranca','11:30','18:00','4,3 km','Plaza Calahorra (infantil) y Plaza España (adultos)','Inscripción infantil a las 10:30 y adultos a las 17:45.'],
['Zizur','10:30','11:30','4,75 km','Polideportivo','1.ª edición, a favor del Comedor Social París 365. Menores gratis a cambio de leche o aceite.']
].map(r=>({p:r[0],i:r[1],a:r[2],k:r[3],s:r[4],n:r[5],h:[r[1],r[2]].filter(Boolean).sort()[0]}));
window.SANSILVESTRES=R;

const hoy=()=>{const d=new Date(),z=n=>String(n).padStart(2,'0');return [d.getFullYear()+'-'+z(d.getMonth()+1)+'-'+z(d.getDate()),z(d.getHours())+':'+z(d.getMinutes())];};
const toca=()=>{try{if(localStorage.getItem('bnaSilvestre')==='1')return true;}catch(e){}return DIAS.includes(hoy()[0]);};
if(!toca())return;
const S=document.getElementById('t-mtiempo');if(!S)return;

const TX={eu:{'San Silvestres de Navarra':'Nafarroako San Silbestreak','31 de diciembre':'abenduaren 31','carreras':'lasterketa','Ver las {n} carreras':'Ikusi {n} lasterketak','Recoger la lista':'Itxi zerrenda','Busca tu pueblo':'Bilatu zure herria','Todas':'Guztiak','Mañana':'Goizez','Tarde':'Arratsaldez','Con infantil':'Haurrentzat','Infantil':'Haurrak','Adultos':'Helduak','Salida':'Irteera','Cómo llegar':'Nola iritsi','Ya ha salido':'Hasita','No hay ninguna con ese nombre.':'Ez dago izen horretako lasterketarik.','Los horarios pueden cambiar: mira la web del Ayuntamiento o de la organización antes de ir.':'Orduak alda daitezke: begiratu Udalaren edo antolatzaileen webgunea joan aurretik.','¿Falta la tuya? Añádela':'Zurea falta da? Gehitu','Añade tu San Silvestre':'Gehitu zure San Silbestrea','Pueblo':'Herria','Sitio de salida':'Irteera lekua','Hora':'Ordua','Enlace o cartel (si lo hay)':'Esteka edo kartela (badago)','Algo más: distancia, precio, inscripción, hora infantil…':'Besterik: distantzia, prezioa, izen-ematea, haurren ordua…','Tengo 14 años o más y no he puesto datos personales.':'14 urte edo gehiago ditut eta ez dut datu pertsonalik jarri.','La revisamos y, si está bien, la añadimos a la lista.':'Berrikusi eta, ondo badago, zerrendan jarriko dugu.','Enviar':'Bidali','Cancelar':'Utzi','Enviando…':'Bidaltzen…','Falta: {n}':'Falta da: {n}','El enlace no parece correcto. Revísalo o déjalo vacío.':'Esteka ez dirudi zuzena. Berrikusi edo utzi hutsik.','Marca la casilla para poder enviarla.':'Markatu laukitxoa bidali ahal izateko.','Espera un minuto antes de mandar otra.':'Itxaron minutu bat beste bat bidali aurretik.','¡Gracias! La revisamos y la añadimos.':'Eskerrik asko! Berrikusi eta gehituko dugu.','No se ha podido enviar. Revisa la conexión e inténtalo de nuevo.':'Ezin izan da bidali. Begiratu konexioa eta saiatu berriro.'},
en:{'San Silvestres de Navarra':'San Silvestre runs in Navarre','31 de diciembre':'31 December','carreras':'runs','Ver las {n} carreras':'See all {n} runs','Recoger la lista':'Close the list','Busca tu pueblo':'Find your town','Todas':'All','Mañana':'Morning','Tarde':'Afternoon','Con infantil':'With children’s run','Infantil':'Children','Adultos':'Adults','Salida':'Start','Cómo llegar':'Directions','Ya ha salido':'Already started','No hay ninguna con ese nombre.':'No run with that name.','Los horarios pueden cambiar: mira la web del Ayuntamiento o de la organización antes de ir.':'Times may change: check the town council or organiser’s website before you go.','¿Falta la tuya? Añádela':'Is yours missing? Add it','Añade tu San Silvestre':'Add your San Silvestre','Pueblo':'Town','Sitio de salida':'Start point','Hora':'Time','Enlace o cartel (si lo hay)':'Link or poster (if any)','Algo más: distancia, precio, inscripción, hora infantil…':'Anything else: distance, price, registration, children’s time…','Tengo 14 años o más y no he puesto datos personales.':'I am 14 or older and have not included personal data.','La revisamos y, si está bien, la añadimos a la lista.':'We check it and, if it is right, we add it to the list.','Enviar':'Send','Cancelar':'Cancel','Enviando…':'Sending…','Falta: {n}':'Missing: {n}','El enlace no parece correcto. Revísalo o déjalo vacío.':'The link does not look right. Check it or leave it empty.','Marca la casilla para poder enviarla.':'Tick the box to send it.','Espera un minuto antes de mandar otra.':'Wait a minute before sending another.','¡Gracias! La revisamos y la añadimos.':'Thank you! We will check it and add it.','No se ha podido enviar. Revisa la conexión e inténtalo de nuevo.':'It could not be sent. Check your connection and try again.'},
fr:{'San Silvestres de Navarra':'Les Saint-Sylvestre de Navarre','31 de diciembre':'31 décembre','carreras':'courses','Ver las {n} carreras':'Voir les {n} courses','Recoger la lista':'Fermer la liste','Busca tu pueblo':'Cherchez votre village','Todas':'Toutes','Mañana':'Matin','Tarde':'Après-midi','Con infantil':'Avec course enfants','Infantil':'Enfants','Adultos':'Adultes','Salida':'Départ','Cómo llegar':'Itinéraire','Ya ha salido':'Déjà partie','No hay ninguna con ese nombre.':'Aucune course à ce nom.','Los horarios pueden cambiar: mira la web del Ayuntamiento o de la organización antes de ir.':'Les horaires peuvent changer : consultez le site de la mairie ou de l’organisation avant d’y aller.','¿Falta la tuya? Añádela':'Il manque la vôtre ? Ajoutez-la','Añade tu San Silvestre':'Ajoutez votre Saint-Sylvestre','Pueblo':'Village','Sitio de salida':'Lieu de départ','Hora':'Heure','Enlace o cartel (si lo hay)':'Lien ou affiche (s’il y en a)','Algo más: distancia, precio, inscripción, hora infantil…':'Autre chose : distance, prix, inscription, heure des enfants…','Tengo 14 años o más y no he puesto datos personales.':'J’ai 14 ans ou plus et je n’ai pas mis de données personnelles.','La revisamos y, si está bien, la añadimos a la lista.':'Nous la vérifions et, si tout est bon, nous l’ajoutons à la liste.','Enviar':'Envoyer','Cancelar':'Annuler','Enviando…':'Envoi…','Falta: {n}':'Il manque : {n}','El enlace no parece correcto. Revísalo o déjalo vacío.':'Le lien ne semble pas correct. Vérifiez-le ou laissez-le vide.','Marca la casilla para poder enviarla.':'Cochez la case pour pouvoir l’envoyer.','Espera un minuto antes de mandar otra.':'Attendez une minute avant d’en envoyer une autre.','¡Gracias! La revisamos y la añadimos.':'Merci ! Nous la vérifions et l’ajoutons.','No se ha podido enviar. Revisa la conexión e inténtalo de nuevo.':'L’envoi a échoué. Vérifiez la connexion et réessayez.'}};
const T=(s,n)=>((TX[window.LANG]||{})[s]||s).replace('{n}',n);
const E=s=>String(s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c])),N=s=>s.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase();

const st=document.createElement('style');st.textContent=`
.ssC{margin:10px 0 12px;border-radius:20px;overflow:hidden;background:#fff!important;color:#22302a!important;box-shadow:0 6px 18px rgba(20,40,60,.2)}
.ssH{background:#173a5e;color:#fff;padding:15px 16px 14px}
.ssH small{display:block;font-weight:700;font-size:13px;color:#ffd257}
.ssH b{display:block;font:900 21px/1.2 Montserrat,system-ui,sans-serif;color:#fff;margin-top:2px}
.ssB{padding:4px 14px 14px}
.ssR{display:flex;gap:12px;padding:12px 0;border-bottom:1px solid #e3e7ea}
.ssR .t{flex:0 0 54px;font:900 17px/1.3 Montserrat,system-ui,sans-serif;color:#173a5e}
.ssR .d{flex:1;min-width:0;font-size:14px;line-height:1.45;color:#46534d}
.ssR .d b{display:block;font-size:16.5px;line-height:1.25;color:#1c2723;margin-bottom:2px}
.ssR .d span{display:block}
.ssR a{display:inline-block;padding:8px 0 4px;font-weight:800;font-size:14px;color:#14598f;text-decoration:underline;text-underline-offset:3px}
.ssF{display:flex;flex-wrap:wrap;gap:7px;margin:10px 0 4px}
.ssF button{border:1px solid #b9c4cc;background:#fff;color:#22302a;border-radius:11px;padding:9px 12px;font:700 14px system-ui,sans-serif;margin:0}
.ssF button.on{background:#173a5e;border-color:#173a5e;color:#fff}
.ssQ{width:100%;box-sizing:border-box;margin:12px 0 0;padding:12px 14px;border-radius:12px;border:1px solid #b9c4cc;background:#fff;color:#22302a;font-size:16px}
.ssV{display:block;width:100%;min-height:50px;margin:14px 0 0;border:0;border-radius:14px;background:#173a5e;color:#fff;font:800 16px/1.2 Montserrat,system-ui,sans-serif}
.ssA{display:block;width:100%;min-height:48px;margin:10px 0 0;border:2px solid #173a5e;border-radius:14px;background:#fff;color:#173a5e;font:800 15px/1.2 Montserrat,system-ui,sans-serif}
.ssG h3{margin:18px 0 4px;font:900 18px/1.2 Montserrat,system-ui,sans-serif;color:#173a5e}
.ssG label{display:block;margin-top:12px;font-weight:700;font-size:14px;color:#22302a}
.ssG input:not([type=checkbox]),.ssG textarea{display:block;width:100%;box-sizing:border-box;margin-top:4px;padding:12px;border-radius:12px;border:1px solid #8b99a3;background:#fff;color:#22302a;font:400 16px system-ui,sans-serif}
.ssG .ck{display:flex;gap:10px;align-items:flex-start;font-weight:500;line-height:1.4}.ssG .ck input{flex:0 0 22px;width:22px;height:22px;margin:0}
.ssM{font-weight:800;font-size:15px;color:#14598f;margin:12px 0 0}.ssM:empty{display:none}
.ssN{font-size:13px;line-height:1.45;color:#55625c;margin:12px 0 0}`;
document.head.appendChild(st);

const el=document.createElement('div');el.className='ssC';el.id='ssCard';S.prepend(el);
// dentro de la app de Android los enlaces se abren con su función propia
el.addEventListener('click',e=>{const l=e.target.closest('a');if(l&&typeof APP!=='undefined'&&APP&&window.AndroidNet&&window.AndroidNet.openUrl){e.preventDefault();e.stopPropagation();window.AndroidNet.openUrl(l.href);}});
let ab=false,q='',f='Todas';
const queda=h=>{const [d,a]=hoy();return !!h&&(d!==FECHA||h>a);};   // esa salida aún no ha llegado
const prox=r=>[r.i,r.a].filter(queda).sort()[0]||'';   // próxima salida («» = ya han salido todas)
const orden=()=>R.filter(prox).sort((x,y)=>prox(x).localeCompare(prox(y))||x.p.localeCompare(y.p,'es'));
const fila=(r,det)=>{const hs=[queda(r.i)&&T('Infantil')+' '+r.i,r.i&&queda(r.a)&&T('Adultos')+' '+r.a].filter(Boolean).join(' · ');
  const lin=[hs,r.k].filter(Boolean).join(' · ');
  return `<div class="ssR"><div class="t">${prox(r)}</div><div class="d"><b>${E(r.p)}</b>${lin?`<span>${E(lin)}</span>`:''}${r.s?`<span>${T('Salida')}: ${E(r.s)}</span>`:''}${det&&r.n?`<span>${E(r.n)}</span>`:''}${det?`<a href="https://www.google.com/maps/search/?api=1&query=${encodeURIComponent((r.s?r.s.split(' (')[0]+', ':'')+r.p.split(/ \/|,| –| \(/)[0]+', Navarra')}" target="_blank" rel="noopener">${T('Cómo llegar')}</a>`:''}</div></div>`;};
const lista=()=>{const L=orden().filter(r=>(!q||N(r.p).includes(N(q)))&&(f==='Todas'||(f==='Con infantil'?queda(r.i):f==='Mañana'?[r.i,r.a].some(h=>queda(h)&&h<'15:00'):[r.i,r.a].some(h=>queda(h)&&h>='15:00'))));
  el.querySelector('.ssL').innerHTML=L.map(r=>fila(r,true)).join('')||`<p class="ssN">${T('No hay ninguna con ese nombre.')}</p>`;};
// formulario para mandar la que falta
function anade(){const G=el.querySelector('.ssG'),A=el.querySelector('.ssA');A.style.display='none';
  const c=(id,t,x,ob)=>`<label>${T(t)}${ob?' *':''}<input id="${id}" ${x}></label>`;
  G.innerHTML=`<h3>${T('Añade tu San Silvestre')}</h3>${c('ssP','Pueblo','type="text" maxlength="60" autocomplete="off"',1)}${c('ssS','Sitio de salida','type="text" maxlength="100" autocomplete="off"',1)}${c('ssO','Hora','type="time"',1)}${c('ssU','Enlace o cartel (si lo hay)','type="text" inputmode="url" maxlength="300" placeholder="https://"')}
   <label>${T('Algo más: distancia, precio, inscripción, hora infantil…')}<textarea id="ssD" rows="3" maxlength="400"></textarea></label><input id="ssW" type="text" tabindex="-1" autocomplete="off" aria-hidden="true" style="position:absolute;left:-9999px;width:1px">
   <label class="ck"><input id="ssK" type="checkbox"><span>${T('Tengo 14 años o más y no he puesto datos personales.')}</span></label>
   <p class="ssN">${T('La revisamos y, si está bien, la añadimos a la lista.')}</p><p class="ssM" role="status" aria-live="polite"></p>
   <button class="ssV" type="button" id="ssE">${T('Enviar')}</button><button class="ssA" type="button" id="ssX">${T('Cancelar')}</button>`;
  const v=i=>G.querySelector('#'+i).value.trim(),m=t=>{G.querySelector('.ssM').textContent=t;};
  G.querySelector('#ssX').onclick=()=>{G.innerHTML='';A.style.display='';};
  G.querySelector('#ssE').onclick=async()=>{if(G.querySelector('#ssW').value||!window.EVG)return;
    const e={t:('San Silvestre de '+v('ssP')).slice(0,120),p:v('ssP'),l:v('ssS'),f:FECHA,h:v('ssO'),u:EVG.enlace(v('ssU')).slice(0,300),d:v('ssD')};
    const falta=e.p.length<2?['ssP','Pueblo']:e.l.length<2?['ssS','Sitio de salida']:!e.h?['ssO','Hora']:null;
    if(falta){m(T('Falta: {n}',T(falta[1]).toLowerCase()));G.querySelector('#'+falta[0]).focus();return;}
    if(!EVG.enlaceOk(e.u))return m(T('El enlace no parece correcto. Revísalo o déjalo vacío.'));
    if(!G.querySelector('#ssK').checked)return m(T('Marca la casilla para poder enviarla.'));
    let ult=0;try{ult=+localStorage.getItem('ssUlt')||0;}catch(x){}
    if(Date.now()-ult<60000)return m(T('Espera un minuto antes de mandar otra.'));
    const b=G.querySelector('#ssE');b.disabled=true;m(T('Enviando…'));let ok=false;try{ok=await EVG.manda(e);}catch(x){}
    if(!ok){b.disabled=false;return m(T('No se ha podido enviar. Revisa la conexión e inténtalo de nuevo.'));}
    try{localStorage.setItem('ssUlt',Date.now());}catch(x){}
    G.innerHTML=`<p class="ssM">${T('¡Gracias! La revisamos y la añadimos.')}</p>`;A.style.display='';};
  G.querySelector('h3').scrollIntoView({block:'center'});}
// las que habéis publicado en la Agenda desde el panel
async function deGente(){let A=null;try{A=await jsLoad('agenda/cultura.json',{eventos:[]});}catch(e){}
  const L=((A&&A.eventos)||[]).filter(e=>/^evg/.test(e.id)&&e.f===FECHA&&e.h&&/san sil[bv]estre/i.test(e.t)&&!R.some(r=>r.id===e.id));
  L.forEach(e=>R.push({id:e.id,p:e.pueblo||e.t,i:'',a:e.h,k:'',s:e.lugar||'',n:e.desc||'',h:e.h}));
  if(L.length&&!el.querySelector('.ssG h3')){if(ab)lista();else pinta();}}
function pinta(){const cuantas=orden().length;el.style.display=cuantas?'':'none';
  el.innerHTML=`<div class="ssH"><small>${T('31 de diciembre')} · <span class="ssT">${cuantas}</span> ${T('carreras')}</small><b>${T('San Silvestres de Navarra')}</b></div><div class="ssB">
   ${ab?`<input class="ssQ" type="search" placeholder="${T('Busca tu pueblo')}" aria-label="${T('Busca tu pueblo')}" value="${E(q)}"><div class="ssF">${['Todas','Mañana','Tarde','Con infantil'].map(x=>`<button type="button" data-f="${x}" class="${x===f?'on':''}">${T(x)}</button>`).join('')}</div><div class="ssL"></div>
     <p class="ssN">${T('Los horarios pueden cambiar: mira la web del Ayuntamiento o de la organización antes de ir.')}</p>`:orden().slice(0,3).map(r=>fila(r)).join('')}
   <button class="ssV" type="button">${ab?T('Recoger la lista'):T('Ver las {n} carreras',cuantas)}</button><button class="ssA" type="button">${T('¿Falta la tuya? Añádela')}</button><div class="ssG"></div></div>`;
  el.querySelector('.ssA').onclick=anade;
  if(ab){lista();const i=el.querySelector('.ssQ');i.oninput=()=>{q=i.value.trim();lista();};
    el.querySelectorAll('.ssF button').forEach(b=>b.onclick=()=>{f=b.dataset.f;el.querySelectorAll('.ssF button').forEach(x=>x.classList.toggle('on',x===b));lista();});}
  el.querySelector('.ssV').onclick=()=>{ab=!ab;q='';f='Todas';pinta();if(!ab)el.scrollIntoView({block:'center'});};}
pinta();setTimeout(deGente,2500);setInterval(deGente,600000);
let lg=window.LANG,min=hoy()[1];
// otras tarjetas se ponen arriba después: esta sube, pero deja delante cumpleaños y comunicados del equipo
let n=0;const sube=setInterval(()=>{if(!el.isConnected||++n>8){clearInterval(sube);return;}
  const L=S.querySelectorAll(':scope>.znC,:scope>.cmC'),u=L[L.length-1];if((u?u.nextElementSibling:S.firstElementChild)!==el){if(u)u.after(el);else S.prepend(el);}},700);
const vig=setInterval(()=>{if(!toca()){el.remove();clearInterval(vig);return;}
  const m=hoy()[1];if(window.LANG!==lg||(m!==min&&!ab&&!el.querySelector('.ssG h3'))){lg=window.LANG;min=m;pinta();}
  else if(m!==min){min=m;const c=orden().length,t=el.querySelector('.ssT');if(t)t.textContent=c;if(ab)lista();if(!c&&!el.querySelector('.ssG h3'))el.style.display='none';}},5000);
})();
