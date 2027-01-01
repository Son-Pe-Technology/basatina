"""📏 Lo que han medido ayer las estaciones y ☁️ mar de nubes (29 dic. 2026, lo pidió Pedro)

Lo lanza .github/workflows/estaciones.yml varias veces al día y deja «estaciones.json» en la rama «estaciones».
La app (web/tiempo-plus.js) solo baja ese archivo: los móviles no preguntan nada a Meteo Navarra.

1. MEDIDO AYER. Lee el boletín diario de las estaciones automáticas de Meteo Navarra (meteo.navarra.es): máxima, mínima,
   lluvia y racha. La posición y la altitud de cada estación salen de su ficha; se leen UNA vez y se guardan en el mismo
   archivo, así que cada pasada normal es una sola petición. Son datos provisionales y de todo el día, no al minuto.
2. MAR DE NUBES (experimental). Para unos miradores mira, con la previsión por alturas de Open-Meteo (ICON), si por la
   mañana habrá aire saturado (niebla o nube baja) por debajo y aire seco y sin nubes a la altura del mirador.
   Solo dice «posible»: es un cálculo nuestro, no un aviso oficial.

Si una parte falla, se conserva lo que ya había de esa parte.
"""
import datetime, html, json, math, os, re, time, urllib.parse, urllib.request
from zoneinfo import ZoneInfo

PUB = os.environ.get('ESTACIONES_PUB', 'pub')
WEB = 'https://meteo.navarra.es/estaciones/'
VIEJO = os.environ.get('ESTACIONES_VIEJO') or 'https://raw.githubusercontent.com/Son-Pe-Technology/basatina/estaciones/estaciones.json'
UA = {'User-Agent': 'BasatiNA/1.0 (https://basatina.es; participa@basatina.es)'}
MAD = ZoneInfo('Europe/Madrid')

# mirador, latitud, longitud, altitud, altitud del valle que se tapa y cómo se llama ese valle
MIRADORES = [
    ('El Perdón', 42.736, -1.745, 1020, 430, 'la Cuenca de Pamplona'),
    ('San Miguel de Aralar', 42.948, -1.965, 1235, 480, 'la Sakana'),
    ('Trinidad de Iturgoien', 42.823, -1.985, 1220, 480, 'los valles de Guesálaz y Goñi'),
    ('Higa de Monreal', 42.687, -1.531, 1289, 520, 'la Cuenca y el valle de Elorz'),
    ('Peña Izaga', 42.737, -1.420, 1350, 560, 'los valles de Izagaondoa y Lónguida'),
]
NIVELES = [1000, 975, 950, 925, 900, 850, 800, 700]


def baja(url, timeout=60):
    b = urllib.request.urlopen(urllib.request.Request(url, headers=UA), timeout=timeout).read()
    try: return b.decode('utf-8')
    except UnicodeDecodeError: return b.decode('latin1')


def limpia(x): return re.sub(r'\s+', ' ', html.unescape(re.sub(r'<[^>]+>', ' ', x))).strip()


def num(x):
    try: return float(x.replace(',', '.'))
    except ValueError: return None


def utm(x, y, huso=30):
    """ETRS89 UTM (norte) → latitud y longitud en grados."""
    a, f, k0 = 6378137.0, 1 / 298.257222101, 0.9996
    e2 = f * (2 - f); ep = e2 / (1 - e2); e1 = (1 - math.sqrt(1 - e2)) / (1 + math.sqrt(1 - e2))
    x -= 500000.0
    mu = y / k0 / (a * (1 - e2 / 4 - 3 * e2 ** 2 / 64 - 5 * e2 ** 3 / 256))
    p = (mu + (3 * e1 / 2 - 27 * e1 ** 3 / 32) * math.sin(2 * mu) + (21 * e1 ** 2 / 16 - 55 * e1 ** 4 / 32) * math.sin(4 * mu)
         + 151 * e1 ** 3 / 96 * math.sin(6 * mu))
    s, c, t = math.sin(p), math.cos(p), math.tan(p)
    N = a / math.sqrt(1 - e2 * s * s); R = a * (1 - e2) / (1 - e2 * s * s) ** 1.5; C = ep * c * c; T = t * t; D = x / (N * k0)
    la = p - N * t / R * (D ** 2 / 2 - (5 + 3 * T + 10 * C - 4 * C * C - 9 * ep) * D ** 4 / 24)
    lo = (D - (1 + 2 * T + C) * D ** 3 / 6 + (5 - 2 * C + 28 * T - 3 * C * C + 8 * ep + 24 * T * T) * D ** 5 / 120) / c
    return round(math.degrees(la), 4), round(math.degrees(lo) + huso * 6 - 183, 4)


def boletin(t):
    """{estación: {tx, tn, p, r}} a partir del HTML del boletín (22 columnas; las mismas que lee tools/meteo_navarra.py)."""
    out = {}
    for fila in re.findall(r'(?s)<tr[^>]*>(.*?)</tr>', t):
        c = [limpia(x) for x in re.findall(r'(?s)<t[dh][^>]*>(.*?)</t[dh]>', fila)]
        if len(c) != 22 or not re.search(r' (GN|MAPA|INTIA)$', c[0]): continue
        r10 = num(c[18]); v = {'tx': num(c[2]), 'tn': num(c[3]), 'p': num(c[7]), 'r': r10 if r10 is not None else num(c[12])}
        # valores imposibles fuera (un sensor roto no puede salir en la app)
        if v['tx'] is not None and not -30 <= v['tx'] <= 48: v['tx'] = None
        if v['tn'] is not None and not -35 <= v['tn'] <= 35: v['tn'] = None
        if v['p'] is not None and not 0 <= v['p'] <= 400: v['p'] = None
        if v['r'] is not None and not 0 <= v['r'] <= 220: v['r'] = None
        if any(x is not None for x in v.values()): out[c[0]] = v
    return out


def ficha(t):
    a, m = re.search(r'Altitud:\s*([\d.]+)', limpia(t)), re.search(r'X:\s*(\d+)\s*Y:\s*(\d+)', limpia(t))
    if not a or not m or int(m.group(1)) < 1000: return None
    la, lo = utm(int(m.group(1)), int(m.group(2)))
    return [la, lo, round(float(a.group(1)))] if 41.7 < la < 43.5 and -2.8 < lo < -0.5 else None


def sitios(nombres, hay):
    """Completa las posiciones que falten, con pausa entre fichas."""
    falta = [n for n in nombres if n not in hay]
    if not falta: return hay
    ids = {limpia(n): i for i, n in re.findall(r'(?s)IDEstacion=(\d+)[^>]*>(.*?)</a>', baja(WEB + 'descargardatos.cfm'), re.I)}
    for n in falta:
        if n not in ids: print('Sin ficha:', n); continue
        time.sleep(1.5)
        try: f = ficha(baja(WEB + 'estacion.cfm?IDEstacion=' + ids[n]))
        except Exception as e: print('Ficha', n, type(e).__name__); continue
        if f: hay[n] = f
        else: print('Ficha sin posición:', n)
    return hay


def nombre(n): return re.sub(r'^Isaba-Refugio ', 'Refugio de ', re.sub(r' (GN|MAPA|INTIA)$', '', n))


def medido(viejo):
    ayer = datetime.datetime.now(MAD).date() - datetime.timedelta(days=1)
    pos = dict(viejo.get('pos') or {})
    B = boletin(baja(WEB + 'resumen_diario_auto_m.cfm?' + urllib.parse.urlencode({'estacion_tipo': 'AUTO', 'dia': ayer.strftime('%d/%m/%Y')})))
    if len(B) < 20: raise RuntimeError('boletín con solo %d estaciones' % len(B))
    pos = sitios(list(B), pos)
    L = [{'n': nombre(n), 'la': pos[n][0], 'lo': pos[n][1], 'a': pos[n][2], **v} for n, v in B.items() if n in pos]
    if len(L) < 20: raise RuntimeError('solo %d estaciones con posición' % len(L))
    return {'dia': ayer.isoformat(), 'est': L, 'pos': pos}


def perfil(H, i, z):
    """Humedad (%) a la altura z en la hora i, entre los niveles de presión de arriba y de abajo."""
    P = []
    for n in NIVELES:
        g, r = (H.get('geopotential_height_%dhPa' % n) or [])[i:i + 1], (H.get('relative_humidity_%dhPa' % n) or [])[i:i + 1]
        if g and r and g[0] is not None and r[0] is not None: P.append((g[0], r[0]))
    P.sort()
    for (g0, r0), (g1, r1) in zip(P, P[1:]):
        if g0 <= z <= g1: return r0 + (r1 - r0) * (z - g0) / ((g1 - g0) or 1)
    return None


def hora_ok(H, i, alto, valle):
    """¿Nube o niebla debajo y despejado en el mirador?"""
    abajo = [perfil(H, i, z) for z in range(valle + 60, alto - 120, 60)]
    arriba = [perfil(H, i, z) for z in (alto, alto + 150, alto + 400, alto + 800)]
    if None in abajo or None in arriba or not abajo: return False
    cm, pp = (H.get('cloud_cover_mid') or [100])[i], (H.get('precipitation') or [1])[i]
    return max(abajo) >= 95 and max(arriba) <= 75 and (cm if cm is not None else 100) <= 40 and (pp or 0) < 0.1


def mar():
    q = lambda k: ','.join(str(m[k]) for m in MIRADORES)
    V = ['precipitation', 'cloud_cover_mid'] + ['%s_%dhPa' % (v, n) for n in NIVELES for v in ('relative_humidity', 'geopotential_height')]
    d = json.loads(baja('https://api.open-meteo.com/v1/forecast?latitude=%s&longitude=%s&hourly=%s&models=icon_seamless&forecast_days=3&timezone=Europe%%2FMadrid'
                        % (q(1), q(2), ','.join(V)), 90))
    d = d if isinstance(d, list) else [d]
    out, con = [], 0
    for m, j in zip(MIRADORES, d):
        H = j['hourly']; dias = {}
        for i, t in enumerate(H['time']):
            h = int(t[11:13])
            if not 7 <= h <= 13: continue
            if perfil(H, i, m[3]) is not None: con += 1
            if hora_ok(H, i, m[3], m[4]): dias.setdefault(t[:10], []).append(h)
        for f, hs in dias.items():
            if len(hs) >= 2: out.append({'f': f, 'n': m[0], 'a': m[3], 'v': m[5], 'de': min(hs), 'h': max(hs) + 1})
    if not con: raise RuntimeError('Open-Meteo no trae los niveles de altura')
    return sorted(out, key=lambda x: (x['f'], -(x['h'] - x['de'])))


def main():
    try: viejo = json.loads(baja(VIEJO if VIEJO.startswith('file:') else VIEJO + '?t=%d' % time.time()))
    except Exception as e: viejo = {}; print('Sin archivo anterior:', type(e).__name__)
    o, bien = dict(viejo), 0
    try: o.update(medido(viejo)); bien += 1; print('Medido el', o['dia'], '·', len(o['est']), 'estaciones')
    except Exception as e: print('Meteo Navarra falló:', type(e).__name__, e)
    try: o['mar'] = mar(); bien += 1; print('Mar de nubes:', o['mar'] or 'nada a la vista')
    except Exception as e: print('Mar de nubes falló:', type(e).__name__, e)
    if not bien: print('Nada nuevo que publicar'); return
    o['hecho'] = datetime.datetime.now(MAD).isoformat(timespec='minutes')
    os.makedirs(PUB, exist_ok=True)
    json.dump(o, open(os.path.join(PUB, 'estaciones.json'), 'w', encoding='utf-8'), ensure_ascii=False, separators=(',', ':'))
    open('cambio', 'w').close()


if __name__ == '__main__':
    main()
