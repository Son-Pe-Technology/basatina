#!/usr/bin/env python3
"""Precarga en el almacén del HP las fotos aéreas de IDENA de toda Navarra (sección «Ayer y hoy»). 21 dic. 2026.

Se ejecuta EN EL HP. Pide cada foto a nuestro propio nginx (http://127.0.0.1:8091/idena/...); nginx la trae de
IDENA y se queda una copia en el disco grande. Cuando un móvil la pida, sale de casa al momento.

Va DESPACIO a propósito (3 a la vez y una pausa entre fotos) para no cargar al servidor de IDENA.
Se acuerda de por dónde iba (archivo «posicion.txt»): se puede cortar con Ctrl+C y seguir otro día.
El temporizador (sembrar-ortos.timer) lo lanza cada noche a la 1:00 y lo para a las 7:00.

Uso:
    python3 sembrar_ortos.py                  # niveles 9 a 17, los 10 años (varias semanas en total)
    python3 sembrar_ortos.py --hasta 16       # menos detalle, mucho más rápido
    python3 sembrar_ortos.py --cuenta         # solo dice cuántas fotos son
"""
import argparse, math, os, sys, time, urllib.request
from concurrent.futures import ThreadPoolExecutor

AQUI = os.path.dirname(os.path.abspath(__file__))
POS = os.path.join(AQUI, "posicion.txt")
NAVARRA = dict(w=-2.52, e=-0.72, s=41.90, n=43.32)
CAPAS = ["ortofoto_2500_1929", "ortofoto_10000_1945", "ortofoto_10000_1957", "ortofoto_5000_1966",
         "ortofoto_5000_1982_1984", "ortofoto_5000_1992_1996", "ortofoto_5000_98_00", "ortofoto_5000_2008",
         "ortofoto_5000_2014", "ortofoto_5000_2025"]
# La misma dirección que pide la app (MapLibre), para que la «llave» de la foto guardada sea la misma
WMS = ("/idena/ogc/wms?SERVICE=WMS&VERSION=1.3.0&REQUEST=GetMap&STYLES=&CRS=EPSG:3857&BBOX={bbox}"
       "&WIDTH=256&HEIGHT=256&FORMAT=image/jpeg&LAYERS={capa}")
def tx(lon, n): return int((lon + 180) / 360 * n)
def ty(lat, n):
    r = math.radians(lat)
    return int((1 - math.log(math.tan(r) + 1 / math.cos(r)) / math.pi) / 2 * n)


def _js(v):
    # un número escrito como lo escribe JavaScript (0 y no 0.0)
    return str(int(v)) if v == int(v) else repr(v)


def _merc(t, e, z):
    # copia exacta de la cuenta de MapLibre (función «Hp» de maplibre-gl.js), con las operaciones en el mismo orden
    r = 2 * math.pi * 6378137 / 256 / math.pow(2, z)
    return [t * r - 2 * math.pi * 6378137 / 2, e * r - 2 * math.pi * 6378137 / 2]


def bbox(z, x, y):
    # el mismo texto que escribe MapLibre en {bbox-epsg-3857}, para que nginx encuentre la foto guardada
    s = math.pow(2, z) - y - 1
    a, l = _merc(256 * x, 256 * s, z), _merc(256 * (x + 1), 256 * (s + 1), z)
    return ",".join(_js(v) for v in (a[0], a[1], l[0], l[1]))


def fotos(desde, hasta):
    for z in range(desde, hasta + 1):           # primero poco detalle de todos los años, luego más
        n = 2 ** z
        for capa in CAPAS:
            for x in range(tx(NAVARRA["w"], n), tx(NAVARRA["e"], n) + 1):
                for y in range(ty(NAVARRA["n"], n), ty(NAVARRA["s"], n) + 1):
                    yield z, capa, x, y


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--base", default="http://127.0.0.1:8091")
    ap.add_argument("--desde", type=int, default=9)
    ap.add_argument("--hasta", type=int, default=17)
    ap.add_argument("--a-la-vez", type=int, default=3)
    ap.add_argument("--pausa", type=float, default=0.25, help="segundos de espera de cada hilo entre fotos")
    ap.add_argument("--cuenta", action="store_true")
    ap.add_argument("--de-cero", action="store_true", help="olvida por dónde iba y empieza otra vez")
    a = ap.parse_args()
    L = list(fotos(a.desde, a.hasta))
    if a.cuenta:
        print(len(L), "fotos"); return
    ini = 0
    if os.path.exists(POS) and not a.de_cero:
        try: ini = int(open(POS).read().split()[0])
        except Exception: ini = 0
    print("%d fotos en total; empiezo por la %d" % (len(L), ini), flush=True)
    est = {"nuevas": 0, "ya": 0, "fallos": 0}

    def una(t):
        z, capa, x, y = t
        url = a.base + WMS.format(bbox=bbox(z, x, y), capa=capa)
        r = None
        for intento in range(3):
            try:
                r = urllib.request.urlopen(urllib.request.Request(url, headers={"User-Agent": "BasatiNA-precarga"}), timeout=60)
                r.read()
                est["ya" if r.headers.get("X-Cache") == "HIT" else "nuevas"] += 1
                break
            except Exception:
                time.sleep(5 * (intento + 1))
        else:
            est["fallos"] += 1
        if r is None or r.headers.get("X-Cache") != "HIT":
            time.sleep(a.pausa)

    t0 = time.time()
    with ThreadPoolExecutor(a.a_la_vez) as ex:
        for i0 in range(ini, len(L), 300):
            list(ex.map(una, L[i0:i0 + 300]))
            fin = min(i0 + 300, len(L))
            open(POS, "w").write("%d\n" % fin)
            v = (fin - ini) / max(1, time.time() - t0)
            z, capa = L[fin - 1][0], L[fin - 1][1]
            print("%d/%d (nivel %d, %s) · nuevas %d · ya estaban %d · fallos %d · %.1f fotos/s"
                  % (fin, len(L), z, capa, est["nuevas"], est["ya"], est["fallos"], v), flush=True)
    print("Terminado.", flush=True)


if __name__ == "__main__":
    main()
