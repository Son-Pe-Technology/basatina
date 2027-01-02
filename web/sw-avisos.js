/* =====================================================================
   📱 AVISOS EN EL iPHONE (y en navegadores) — «trabajador en segundo plano» (service worker), 18 dic. 2026
   Es un trocito de código que el iPhone guarda y despierta él solo cuando llega un aviso, aunque BasatiNA esté
   cerrada. Solo hace dos cosas:
     1. «push»: llega un aviso del servidor de casa (raspberry/radar/lluvia_llega.py) → se enseña la notificación.
        Los minutos que faltan se calculan AQUÍ, en el momento de enseñarla, con la hora de llegada que manda el
        servidor: así son exactos aunque el aviso tarde un poco en llegar.
        Apple obliga a enseñar SIEMPRE una notificación por cada aviso: por eso el servidor decide antes a quién mandar.
     2. «notificationclick»: al tocar la notificación se abre BasatiNA.
   No guarda páginas ni toca nada de la web (no tiene «fetch»): la web sigue cargando igual que siempre.
   Lo registra web/lluvia-web.js. Los textos son los mismos que los del aviso de Android (LluviaPush.java).
   ===================================================================== */
const RB = ['norte', 'nordeste', 'este', 'sudeste', 'sur', 'sudoeste', 'oeste', 'noroeste'];
const NOM = [['', 'Lluvia débil', 'Lluvia moderada', 'Lluvia fuerte', 'Lluvia muy fuerte'],
             ['', 'Nieve débil', 'Nieve moderada', 'Nieve fuerte', 'Nieve muy fuerte']];
const ICO = [['', '🌦️', '🌧️', '🌧️', '⛈️'], ['', '🌨️', '🌨️', '❄️', '❄️']];

self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', e => e.waitUntil(self.clients.claim()));

function hora(ms) {
  try { return new Date(ms).toLocaleTimeString('es-ES', {hour: '2-digit', minute: '2-digit', timeZone: 'Europe/Madrid'}); }
  catch (e) { const d = new Date(ms); return String(d.getHours()).padStart(2, '0') + ':' + String(d.getMinutes()).padStart(2, '0'); }
}

// ⏳ cuánto va a durar (18 dic. 2026): igual que LluviaPush.duracion() en Android
function tiempo(m) { return m < 60 ? m + ' min' : Math.floor(m / 60) + ' h' + (m % 60 ? ' ' + (m % 60) + ' min' : ''); }
function duracion(d, yaLlueve) {
  const d1 = +d.d1 || 0, d2 = +d.d2 || 0, df = +d.df || 0;
  if (d1 <= 0 || d2 <= 0) return '';
  let t = d2 >= 999 ? (yaLlueve ? 'Para rato: seguirá más de 3 horas' : 'Para rato: durará más de 3 horas')
                    : (yaLlueve ? 'Seguirá entre ' : 'Durará entre ') + (d2 < 60 ? d1 + ' y ' + d2 + ' min' : tiempo(d1) + ' y ' + tiempo(d2));
  if (df >= 5) t += '; lo fuerte, unos ' + tiempo(df);
  return t + '. ';
}

function textos(d) {
  // avisos ya escritos por el servidor (raspberry/avisos/avisos_iphone.py): {t: título, b: texto, tag, url}
  if (d.t) return {tit: d.t, txt: d.b || ''};
  const nv = d.nv ? 1 : 0, n = Math.max(1, Math.min(4, +d.n || 1)), sitio = d.s || 'tu zona';
  const ll = (+d.ll || Date.now() / 1000) * 1000, mins = Math.round((ll - Date.now()) / 60000);
  let tit;
  if (d.tipo === 'empieza' || mins < 1) tit = ICO[nv][n] + ' ' + (nv ? 'Empieza a nevar' : 'Empieza a llover') + ' en ' + sitio;
  else if (d.tipo === 'masfuerte') tit = ICO[nv][n] + ' ' + NOM[nv][n] + ' a las ' + hora(ll) + ' (en unos ' + mins + ' min)';
  else tit = ICO[nv][n] + ' ' + NOM[nv][n] + ' en unos ' + mins + ' min · ' + hora(ll);
  if (+d.p) tit = '[Prueba] ' + tit;
  let txt = '';
  if (d.tipo === 'masfuerte') txt += 'Ya llueve en ' + sitio + ' y va a ir a más. ';
  else if (d.tipo !== 'empieza' && mins >= 1) txt += 'En ' + sitio + '. ';
  const rb = +d.rb, kmh = +d.kmh || 0;
  if (kmh >= 5 && rb >= 0 && rb < 8) txt += 'Viene del ' + RB[rb] + ' a unos ' + kmh + ' km/h. ';
  else if (d.tipo === 'empieza') txt += 'Se ha formado encima, sin venir de otro sitio. ';
  txt += duracion(d, d.tipo !== 'llega' || mins < 1);
  txt += 'Radar en directo (RainViewer) · previsión de BasatiNA.';
  return {tit, txt};
}

self.addEventListener('push', e => {
  let d = {};
  try { d = e.data ? e.data.json() : {}; } catch (x) { d = {t: 'BasatiNA', b: e.data ? e.data.text() : ''}; }
  const {tit, txt} = textos(d);
  e.waitUntil(self.registration.showNotification(tit, {
    body: txt, icon: 'icono-192.png', badge: 'icono-192.png',
    tag: d.tag || 'lluvia', renotify: true, data: {url: d.url || '/'}
  }));
});

self.addEventListener('notificationclick', e => {
  e.notification.close();
  const url = (e.notification.data && e.notification.data.url) || '/';
  e.waitUntil(self.clients.matchAll({type: 'window', includeUncontrolled: true}).then(l => {
    const ver = (url.match(/[?&]ver=([\w-]+)/) || [])[1];   // 26 dic. 2026: pantalla del aviso (avisos-iphone.js la abre)
    for (const c of l) if ('focus' in c) { if (ver) c.postMessage({ver}); return c.focus(); }
    return self.clients.openWindow(url);
  }));
});
