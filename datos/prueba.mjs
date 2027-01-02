// Prueba del repartidor sin Cloudflare: node datos/prueba.mjs
import w, { ruta, MAIN, RAMAS } from './_worker.js';
import fs from 'fs';
const M = new Map(); let modo = 'bien', pedidas = 0, T = Date.now(); const real = Date.now; Date.now = () => T;
globalThis.caches = { default: { match: async k => M.get(k.url)?.clone(), put: async (k, r) => { M.set(k.url, r); } } };
let casa = false; globalThis.fetch = async u => { if (u.includes('ts.net')) { if (casa) return new Response('{"casa":1}'); throw new Error('sin casa'); } pedidas++; if (modo === 'caido') throw new Error('sin red'); if (modo === '404') return new Response('404', { status: 404 }); if (modo === 'cortado') return new Response('{"a":[1,'); return new Response(JSON.stringify({ u: u.split('?')[0], n: pedidas })); };
const pide = async (p, o) => { const e = []; const r = await w.fetch(new Request('https://datos.basatina.es' + p, o), {}, { waitUntil: x => e.push(x) }); const t = await r.text(); await Promise.all(e); return [r.status, r.headers.get('x-origen'), t]; };
let mal = 0; const ve = (n, a, b) => { const ok = JSON.stringify(a) === JSON.stringify(b); if (!ok) mal++; console.log(ok ? '✅' : '❌', n, ok ? '' : JSON.stringify(a)); };
let r = await pide('/luz/luz.json?t=1'); ve('primera vez, de GitHub', [r[0], r[1]], [200, 'github']);
r = await pide('/luz/luz.json?t=2'); ve('enseguida, de la copia', [r[1], pedidas], ['copia', 1]);
T += 61e3; r = await pide('/luz/luz.json?t=3'); ve('al minuto, la nueva', [r[1], JSON.parse(r[2]).n], ['github', 2]);
for (const m of ['caido', '404', 'cortado']) { T += 61e3; modo = m; r = await pide('/luz/luz.json'); ve('GitHub ' + m + ': última copia buena', [r[0], r[1], JSON.parse(r[2]).n], [200, 'copia-vieja', 2]); }
modo = 'caido'; r = await pide('/lluvia/lluvia.json'); ve('caído y sin copia', r[0], 502);
casa = true; r = await pide('/lluvia/lluvia.json'); ve('GitHub caído: servidor de casa', [r[0], r[1]], [200, 'casa']); casa = false;
modo = '404'; r = await pide('/luz/nada.json'); ve('no existe', r[0], 404);
modo = 'bien'; T += 61e3; r = await pide('/luz/luz.json'); ve('GitHub vuelve', r[1], 'github');
ve('solo lo nuestro', ['/main/web/index.html', '/main/config/admin.json', '/luz/../main/a.json', '/luz/a..b.json', '/luz/', '/otra/x.json', '/luz/x.js'].map(ruta), Array(7).fill(null));
ve('radar: sus datos sí, el código no', ['/radar/rainbow.json', '/radar/radar/a1/3/7/63/47.png', '/radar/config/admin.json', '/radar/estado.json'].map(x => !!ruta(x)), [true, true, false, false]);
ve('principal: los datos sí, lo demás no', ['/main/noticias/noticias.json', '/main/agenda/cultura.json', '/main/config/firebase.json', '/main/noticias/ia_gasto.json', '/main/web/version.json'].map(x => !!ruta(x)), [true, true, false, false, false]);
// las tres listas (app, repartidor y espejo del HP) tienen que cubrir lo mismo
globalThis.window = { fetch: globalThis.fetch }; (0, eval)(fs.readFileSync(new URL('../web/tres-caminos.js', import.meta.url), 'utf8'));
const esp = fs.readFileSync(new URL('../raspberry/reserva/espejo.py', import.meta.url), 'utf8'), L = [...esp.slice(esp.indexOf('SUELTOS'), esp.indexOf('ENTERAS')).matchAll(/"([\w-]+\/[\w-]+(?:\.json)?)"/g)].map(m => m[1].endsWith('.json') ? m[1] : 'main/' + m[1] + '.json');
const nMain = MAIN.source.replaceAll('\\/', '/').match(/[\w-]+\/(\([^)]*\)|[\w-]+)/g).flatMap(x => { const [c, r] = [x.slice(0, x.indexOf('/')), x.slice(x.indexOf('/') + 1)]; return r.replace(/[()]/g, '').split('|').map(a => 'main/' + c.replace('(', '') + '/' + a + '.json'); });
ve('las tres listas coinciden', [L.filter(p => !ruta('/' + p) || !window.bnTresCaminos.cubre(p)), nMain.filter(p => !L.includes(p) || !window.bnTresCaminos.cubre(p))], [[], []]);
ve('mismo nombre en el HP', window.bnTresCaminos.casa('tiempo-casa/avisos.json') + ' ' + window.bnTresCaminos.casa('aemet/m/31201.json'), 'gh-tiempo-casa-avisos.json gh-aemet-m_31201.json');
ve('carpetas', ruta('/aemet/m/31201.json')?.archivo, 'm/31201.json');
ve('escribir, no', (await pide('/luz/luz.json', { method: 'POST' }))[0], 405);
console.log(mal ? mal + ' fallos' : 'Todo bien'); process.exit(mal ? 1 : 0);
