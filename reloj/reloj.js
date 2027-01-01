/* ⏰ RELOJ DE RESERVA (1 ene. 2027) — Cloudflare Workers, cada 5 minutos
   El HP de casa lanza los robots (raspberry/despertador). Si en casa se va la luz o internet, este los lanza en su lugar.
   No guarda nada: lee la misma lista (config/despertador.json) y, para cada turno de hace 12-17 minutos (y otra vez a los 42-47 si
   es de los que salen pocas veces), pregunta a GitHub si ese robot ya se ha lanzado desde entonces. Si no, lo lanza.
   Además lanza cada 15 minutos el vigilante (vigilante.yml), que es el que avisa a Pedro y Sonia si el HP no contesta.
   Secreto: GITHUB_TOKEN, llave de GitHub solo para basatina y solo con «Actions: lectura y escritura». No escribirla aquí: es público. */
const REPO = 'Son-Pe-Technology/basatina', API = `https://api.github.com/repos/${REPO}/actions/workflows/`;
const LISTA = `https://raw.githubusercontent.com/${REPO}/main/config/despertador.json`, MIN = 60000;

// minutos que va por delante Madrid en ese momento
export function desfaseMadrid(ms) {
  const p = Object.fromEntries(new Intl.DateTimeFormat('en-GB', { timeZone: 'Europe/Madrid', hourCycle: 'h23', year: 'numeric', month: 'numeric', day: 'numeric', hour: 'numeric', minute: 'numeric' })
    .formatToParts(ms).map(x => [x.type, +x.value]));
  return Math.round((Date.UTC(p.year, p.month - 1, p.day, p.hour, p.minute) - Math.floor(ms / MIN) * MIN) / MIN);
}

// qué turnos hay que comprobar ahora: [{robot, desde (ms), entradas}]
export function toca(J, ms) {
  const ahora = Math.floor(ms / (5 * MIN)) * 5, dif = desfaseMadrid(ms), loc = ahora + dif, R = [];
  const ventana = (hace, pocas) => (hace >= 12 && hace < 17) || (pocas && hace >= 42 && hace < 47);
  for (const x of J.cada || []) {
    const resto = (((loc - x.desfase) % x.minutos) + x.minutos) % x.minutos;
    for (const hace of [resto, resto + x.minutos]) {              // el turno de ahora o, en los de cada 10 minutos, el anterior
      const turno = loc - hace, hora = Math.floor(turno / 60) % 24;
      if (!ventana(hace, x.minutos >= 120) || (x.de_a && (hora < x.de_a[0] || hora > x.de_a[1]))) continue;
      R.push({ robot: x.robot, desde: (turno - dif) * MIN, entradas: x.entradas });
    }
  }
  for (const x of J.fijos || []) for (const h of x.horas) for (const atras of [0, 1]) {
    const dia = Math.floor(loc / 1440) - atras, m = dia * 1440 + +h.slice(0, 2) * 60 + +h.slice(3), hace = loc - m;
    if (!ventana(hace, true)) continue;
    const f = new Date(dia * 1440 * MIN);                         // dias: 0 = lunes … 6 = domingo
    if (x.dias && !x.dias.includes((f.getUTCDay() + 6) % 7)) continue;
    if (x.fecha && f.toISOString().slice(0, 10) !== x.fecha) continue;
    R.push({ robot: x.robot, desde: (m - dif) * MIN, entradas: x.entradas });
  }
  return R;
}

const cab = env => ({ Authorization: 'Bearer ' + env.GITHUB_TOKEN, Accept: 'application/vnd.github+json', 'X-GitHub-Api-Version': '2022-11-28', 'User-Agent': 'BasatiNA-reloj' });
async function lanza(env, robot, inputs) {
  const r = await fetch(API + robot + '/dispatches', { method: 'POST', headers: cab(env), body: JSON.stringify(inputs ? { ref: 'main', inputs } : { ref: 'main' }) });
  if (!r.ok) throw new Error(robot + ' ' + r.status);
}
// ¿se ha lanzado ya desde esa hora? (un minuto de margen por si los relojes no van iguales)
async function salio(env, robot, desde) {
  const q = new Date(desde - MIN).toISOString().slice(0, 19) + 'Z';
  const r = await fetch(`${API}${robot}/runs?event=workflow_dispatch&per_page=1&created=${encodeURIComponent('>=' + q)}`, { headers: cab(env) });
  if (!r.ok) throw new Error(robot + ' ' + r.status);
  return (await r.json()).total_count > 0;
}

export async function pasada(env, ms) {
  const hechos = [], fallos = [], prueba = async (n, f) => { try { await f(); } catch (e) { fallos.push(n + ': ' + e.message); } };
  if (Math.floor(ms / (5 * MIN)) % 3 === 0) await prueba('vigilante', () => lanza(env, 'vigilante.yml'));
  await prueba('lista', async () => {
    const r = await fetch(LISTA); if (!r.ok) throw new Error(r.status);
    for (const x of toca(await r.json(), ms)) await prueba(x.robot, async () => {
      if (await salio(env, x.robot, x.desde)) return;
      await lanza(env, x.robot, x.entradas); hechos.push(x.robot);
    });
  });
  console.log(JSON.stringify({ lanzados_en_lugar_del_HP: hechos, fallos }));
  return { hechos, fallos };
}

export default {
  async scheduled(ev, env, ctx) { ctx.waitUntil(pasada(env, ev.scheduledTime)); },
  fetch() { return new Response('Reloj de reserva de BasatiNA.'); }
};
