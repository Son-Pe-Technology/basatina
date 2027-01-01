// node reloj/prueba.mjs · simula días enteros sin tocar GitHub: con el HP parado, con el HP bien y con cambio de hora
import { readFileSync } from 'fs';
import { toca, pasada, desfaseMadrid } from './reloj.js';
const J = JSON.parse(readFileSync(new URL('../config/despertador.json', import.meta.url))), M = 60000;
console.log = (l => (...a) => String(a[0]).startsWith('{"lanz') ? 0 : l(...a))(console.log);
async function dia(ini, hp) {
  const L = [], n = {}; let reserva = 0, max = 0;
  const visto = {};
  for (let t = ini; t < ini + 1440 * M; t += 5 * M) {
    let c = 0;
    globalThis.fetch = async (u, o) => {
      c++; u = String(u);
      if (u.includes('despertador.json')) return { ok: true, json: async () => J };
      const r = u.match(/workflows\/([^/]+)/)[1];
      if (o && o.method === 'POST') { L.push([r, t + 1000]); if (r !== 'vigilante.yml') { reserva++; n[r] = (n[r] || 0) + 1; } return { ok: true }; }
      const q = Date.parse(decodeURIComponent(u.match(/created=([^&]+)/)[1]).slice(2));
      return { ok: true, json: async () => ({ total_count: L.filter(x => x[0] === r && x[1] >= q).length }) };
    };
    if (hp) {   // lo que haría el HP: lanza cada turno en los 5 minutos siguientes
      const dif = desfaseMadrid(t), loc = t / M + dif;
      for (const x of J.cada) { const k = x.robot + JSON.stringify(x.entradas || ''), tu = Math.floor((loc - x.desfase) / x.minutos), h = Math.floor(loc / 60) % 24;
        if (x.de_a && (h < x.de_a[0] || h > x.de_a[1])) continue; if (visto[k] === undefined) { visto[k] = tu; L.push([x.robot, t]); continue; } if (visto[k] !== tu) { visto[k] = tu; L.push([x.robot, t]); } }
      for (const x of J.fijos) for (const h of x.horas) if (Math.floor(loc) % 1440 === +h.slice(0, 2) * 60 + +h.slice(3)) L.push([x.robot, t]);
    }
    await pasada({ GITHUB_TOKEN: 'x' }, t); max = Math.max(max, c);
  }
  return { reserva, max, n };
}
const a = await dia(Date.UTC(2027, 0, 4, 23), false), b = await dia(Date.UTC(2027, 0, 4, 23), true);
console.log('HP parado, martes: lanza', a.reserva, '· más peticiones en una pasada:', a.max, a.n);
console.log('HP bien: lanza', b.reserva, b.n);
console.log('Verano:', desfaseMadrid(Date.UTC(2027, 6, 1)), 'Invierno:', desfaseMadrid(Date.UTC(2027, 0, 1)));
