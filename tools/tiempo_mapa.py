"""🗺️ El tiempo de toda Navarra, hora a hora, para el mapa animado y «¿Dónde hará mejor tiempo?» (5 dic. 2026)

Cada 3 horas (GitHub Actions, .github/workflows/tiempo-mapa.yml) pide a Open-Meteo (gratis, sin clave) la previsión
hora a hora de los próximos 3 días en unos 130 puntos que cubren Navarra (uno cada ~9 km, sacados de los pueblos de
web/pueblos.js, con su altitud real) y la deja en la rama «tiempo-mapa» (tiempo.json). La app (web/tiempo-mapa.js)
la lee de ahí: los móviles no piden nada a nadie y el mapa sale al momento.

Cuentas del plan gratuito de Open-Meteo (10.000 consultas al día): 130 puntos × 8 veces = ~1.050 al día, que se suman
a las ~6.300 de la lluvia cuarto a cuarto (tools/lluvia_pueblos.py). Sobra margen.
Si Open-Meteo falla, no se publica nada y la app sigue con lo anterior.
"""
import datetime, json, os, time, urllib.request
from zoneinfo import ZoneInfo

PUB = os.environ.get('TIEMPO_PUB', 'pub')
RAW = 'https://raw.githubusercontent.com/Son-Pe-Technology/basatina/main/web/pueblos.js'
CELDA = 0.08            # grados de latitud (~9 km)
LOTE = 50
HORAS = 72
VARS = ['temperature_2m', 'precipitation_probability', 'precipitation', 'wind_speed_10m', 'wind_direction_10m',
        'wind_gusts_10m', 'weather_code', 'snowfall']
CORTO = ['t', 'pp', 'mm', 'ws', 'wd', 'wg', 'wc', 'sn']
CONOCIDOS = {'Pamplona', 'Tudela', 'Estella', 'Tafalla', 'Sangüesa', 'Alsasua', 'Elizondo', 'Lekunberri', 'Aoiz',
             'Zubiri', 'Burguete', 'Ochagavía', 'Isaba', 'Roncal', 'Lumbier', 'Puente la Reina', 'Viana', 'Los Arcos',
             'Olite', 'Peralta', 'Corella', 'Cintruénigo', 'Cascante', 'Bera', 'Leitza', 'Doneztebe', 'Lesaka',
             'Irurtzun', 'Lodosa', 'San Adrián', 'Caparroso', 'Carcastillo', 'Bardenas', 'Belagua', 'Auritz', 'Etxarri'}


def baja(url, timeout=90):
    with urllib.request.urlopen(urllib.request.Request(url, headers={'User-Agent': 'BasatiNA-tiempo-mapa'}), timeout=timeout) as f:
        return f.read()


def pueblos():
    try:
        s = baja(RAW).decode('utf-8')
    except Exception:
        s = open(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'web', 'pueblos.js'), encoding='utf-8').read()
    return json.loads(s[s.index('{'):s.rindex('}') + 1])['pueblos']


def puntos():
    cel = {}
    for p in pueblos():
        la, lo = p['pt']
        cel.setdefault((round(la / CELDA), round(lo / (CELDA * 1.35))), []).append(p)
    out = []
    for k, L in sorted(cel.items()):
        cla, clo = sum(p['pt'][0] for p in L) / len(L), sum(p['pt'][1] for p in L) / len(L)
        nom = lambda p: p['n'].split(' / ')
        con = [p for p in L if any(c in nom(p) for c in CONOCIDOS)]
        r = min(con or L, key=lambda p: (p['pt'][0] - cla) ** 2 + ((p['pt'][1] - clo) * 0.73) ** 2)
        out.append((nom(r)[0], round(r['pt'][0], 4), round(r['pt'][1], 4), r.get('alt')))
    return out


def consulta(lote):
    q = lambda i: ','.join(str(p[i]) for p in lote)
    alt = ',' .join('nan' if p[3] is None else str(p[3]) for p in lote)
    u = (f'https://api.open-meteo.com/v1/forecast?latitude={q(1)}&longitude={q(2)}&elevation={alt}'
         f'&hourly={",".join(VARS)}&forecast_hours={HORAS}&timezone=Europe%2FMadrid')
    for intento in range(3):
        try:
            d = json.loads(baja(u))
            return d if isinstance(d, list) else [d]
        except Exception as e:
            print(f'Open-Meteo falló ({type(e).__name__}), intento {intento + 1}')
            time.sleep(20 * (intento + 1))
    raise RuntimeError('Open-Meteo no responde')


def main():
    P = puntos()
    print(f'{len(P)} puntos en Navarra')
    filas, t0 = [], None
    for i in range(0, len(P), LOTE):
        lote = P[i:i + LOTE]
        try:
            R = consulta(lote)
        except RuntimeError:
            print('Sin datos de Open-Meteo: no se publica nada (la app sigue con lo anterior)')
            return 0
        for p, r in zip(lote, R):
            h = r.get('hourly') or {}
            tt = h.get('time') or []
            if not tt:
                continue
            t0 = t0 or tt[0]
            if tt[0] != t0:
                continue
            v = []
            for k in VARS:
                L = (h.get(k) or [])[:HORAS]
                if k == 'precipitation':
                    L = [round((x or 0) * 10) for x in L]          # décimas de mm
                elif k == 'snowfall':
                    L = [round((x or 0) * 10) for x in L]          # milímetros de nieve (cm × 10)
                else:
                    L = [None if x is None else round(x) for x in L]
                v.append(L)
            filas.append([p[0], p[1], p[2], p[3]] + v)
        time.sleep(2)
    if len(filas) < len(P) * 0.7:
        print(f'Solo {len(filas)} de {len(P)} puntos: no se publica nada')
        return 0
    ahora = datetime.datetime.now(ZoneInfo('Europe/Madrid'))
    J = {'gen': int(ahora.timestamp()), 't0': t0, 'horas': HORAS, 'v': CORTO,
         'unidades': {'t': '°C', 'pp': '%', 'mm': 'décimas de mm/h', 'ws': 'km/h', 'wd': 'grados', 'wg': 'km/h',
                      'wc': 'código WMO', 'sn': 'mm de nieve/h'},
         'fuente': 'Open-Meteo (CC BY 4.0)', 'p': filas}
    os.makedirs(PUB, exist_ok=True)
    json.dump(J, open(os.path.join(PUB, 'tiempo.json'), 'w', encoding='utf-8'), ensure_ascii=False, separators=(',', ':'))
    print(f'Publicado: {len(filas)} puntos, {HORAS} horas desde {t0}')
    open('cambio', 'w').write('ok')
    return 0


if __name__ == '__main__':
    raise SystemExit(main())
