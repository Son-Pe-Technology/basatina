/* 📦 REPARTIDOR DE DATOS (2 ene. 2027) — Cloudflare Pages, proyecto «basatina-datos» → https://datos.basatina.es
   Una dirección nuestra para los datos en vivo, para poder cambiar de proveedor sin tocar la app.
   https://datos.basatina.es/<rama>/<archivo>  →  el mismo archivo de esa rama de GitHub.
   Guarda una copia en Cloudflare. Si la copia tiene menos de un minuto, la da tal cual; si no, pide la nueva. Si GitHub falla o
   tarda, lo pide al servidor de casa y, si tampoco, da la última copia buena. La copia es por centro de datos y Cloudflare puede borrarla: ayuda, pero no es un seguro total.
   No cambia el contenido: cada archivo lleva dentro su hora, y la app decide con ella si aún vale.
   Cabeceras: x-origen = github | copia | casa | copia-vieja, y x-copia = cuándo se bajó.
   Solo sirve las ramas de RAMAS. Gratis: 100.000 lecturas al día. Probar: node datos/prueba.mjs */
const REPO = 'Son-Pe-Technology/basatina', FRESCO = 60e3, GUARDA = 7 * 86400, ESPERA = 3500;
const CASA = 'https://basatina-rutas.tail90d42d.ts.net/radar/';   // servidor de casa: espejo de estos mismos datos (raspberry/reserva/espejo.py)
// de la rama principal, solo los datos que lee la app: nunca config/ ni el código
export const MAIN = /^(noticias\/(noticias|ia_publicadas|navarra_hoy|desaparecidos|desaparecidos_ocultos)|agenda\/(cultura|ajustes|ia_cats)|carreteras\/vialidad|deporte\/(partidos|adaptado|adaptado_resultados|calendarios_pdf)|nieve\/aludes|participa\/refranes|efemerides\/navarra|avisos\/(batidas|escapadas))\.json$/;
export const RAMAS = new Set(['main', 'aemet', 'clima', 'estaciones', 'estado', 'lluvia', 'luz', 'noruega', 'radar', 'rios-norte', 'saih', 'satelite', 'sismo', 'tiempo-casa', 'tiempo-mapa']);
const TIPOS = { json: 'application/json; charset=utf-8', png: 'image/png', webp: 'image/webp', jpg: 'image/jpeg' };
const CORS = { 'access-control-allow-origin': '*', 'access-control-expose-headers': 'x-origen, x-copia', 'x-content-type-options': 'nosniff' };
const di = (texto, status) => new Response(texto, { status, headers: { ...CORS, 'content-type': 'text/plain; charset=utf-8', 'cache-control': 'no-store' } });

// '/luz/luz.json' → {rama, archivo, ext}; null si no es de lo nuestro
export function ruta(p) {
  const m = /^\/([a-z-]+)\/((?:[A-Za-z0-9_-]+\/)*[A-Za-z0-9_-][A-Za-z0-9_.-]*\.(json|png|webp|jpg))$/.exec(p);
  // la rama del radar lleva también una copia del código: de ella, solo sus datos
  return m && RAMAS.has(m[1]) && !m[2].includes('..') && (m[1] !== 'main' || MAIN.test(m[2])) && (m[1] !== 'radar' || /^(rainbow\.json|radar\/[\w/.-]+\.png)$/.test(m[2])) ? { rama: m[1], archivo: m[2], ext: m[3] } : null;
}
function entrega(r, origen, req) {
  const h = new Headers(r.headers);
  h.set('x-origen', origen);
  h.set('cache-control', origen === 'copia-vieja' || origen === 'casa' ? 'no-store' : 'public, max-age=60');
  return new Response(req.method === 'HEAD' ? null : r.body, { status: 200, headers: h });
}

export default {
  async fetch(req, env, ctx) {
    if (req.method === 'OPTIONS') return new Response(null, { status: 204, headers: { ...CORS, 'access-control-allow-methods': 'GET, HEAD', 'access-control-max-age': '86400' } });
    if (req.method !== 'GET' && req.method !== 'HEAD') return di('Solo lectura.', 405);
    const url = new URL(req.url);
    if (url.pathname === '/') return di('Datos de BasatiNA. La app está en https://basatina.es', 200);
    const R = ruta(url.pathname);
    if (!R) return di('No existe.', 404);

    // sin lo de detrás del «?»: la app le pone la hora y cada uno pediría una copia distinta
    const clave = new Request(url.origin + url.pathname), almacen = caches.default;
    let copia; try { copia = await almacen.match(clave); } catch (e) {}
    const ahora = Date.now(), hora = copia ? Date.parse(copia.headers.get('x-copia')) || 0 : 0;
    if (copia && ahora - hora < FRESCO) return entrega(copia, 'copia', req);

    let g, motivo = 502;
    try {
      g = await fetch(`https://raw.githubusercontent.com/${REPO}/${R.rama}/${R.archivo}?t=${Math.floor(ahora / 60e3)}`, { signal: AbortSignal.timeout(ESPERA), headers: { 'user-agent': 'BasatiNA-datos' } });
      if (g.ok) {
        const datos = await g.arrayBuffer();
        if (R.ext === 'json') JSON.parse(new TextDecoder().decode(datos));   // si llega cortado, no se guarda ni se da
        const r = new Response(datos, { headers: { ...CORS, 'content-type': TIPOS[R.ext], 'cache-control': 'public, max-age=' + GUARDA, 'x-copia': new Date(ahora).toISOString() } });
        ctx.waitUntil(almacen.put(clave, r.clone()).catch(() => {}));
        return entrega(r, 'github', req);
      }
      motivo = g.status === 404 ? 404 : 502;
    } catch (e) {}
    if (R.ext === 'json') try {                                   // GitHub falla: el servidor de casa
      const c = await fetch(CASA + 'gh-' + R.rama + '-' + R.archivo.replaceAll('/', '_') + '?t=' + Math.floor(ahora / 60e3), { signal: AbortSignal.timeout(4000) });
      if (c.ok) { const datos = await c.arrayBuffer(); JSON.parse(new TextDecoder().decode(datos));
        return entrega(new Response(datos, { headers: { ...CORS, 'content-type': TIPOS.json } }), 'casa', req); }
    } catch (e) {}
    if (copia) return entrega(copia, 'copia-vieja', req);
    return di(motivo === 404 ? 'No existe.' : 'Ahora mismo no se puede leer este dato.', motivo);
  }
};
