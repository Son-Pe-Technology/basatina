#!/usr/bin/env python3
"""Precarga en la caché del servidor de casa (/ign) las teselas del mapa base del IGN de toda Navarra.

Se ejecuta EN EL SERVIDOR (el HP). Pide cada tesela una vez a través del propio servidor, así nginx la guarda
en su caché del disco grande y, cuando un móvil la pida, sale de casa al momento en vez de esperar al IGN.

Uso:
    python3 sembrar_teselas.py                 # niveles 6 a 16 (unas 150.000 teselas, ~3 GB, una noche)
    python3 sembrar_teselas.py --hasta 15      # menos detalle, mucho más rápido (~40.000)
    python3 sembrar_teselas.py --capa topo     # el topográfico 1:25.000 de las rutas
    python3 sembrar_teselas.py --capa pnoa     # la foto aérea en vez del mapa

Va despacio a propósito (4 a la vez, con pausas) para no cargar al IGN. Se puede cortar con Ctrl+C y volver
a lanzar: las que ya están en caché vuelven enseguida.
"""
import argparse, math, sys, time, urllib.request
from concurrent.futures import ThreadPoolExecutor

UA = 'Mozilla/5.0 (BasatiNA; precarga de mapas de Navarra; basatina.es)'
ERR = []
NAVARRA = dict(w=-2.52, e=-0.72, s=41.90, n=43.32)
CAPAS = {
    'base': '/wmts/ign-base?SERVICE=WMTS&REQUEST=GetTile&VERSION=1.0.0&LAYER=IGNBaseTodo&STYLE=default'
            '&TILEMATRIXSET=GoogleMapsCompatible&TILEMATRIX={z}&TILEROW={y}&TILECOL={x}&FORMAT=image/jpeg',
    'topo': '/wmts/mapa-raster?SERVICE=WMTS&REQUEST=GetTile&VERSION=1.0.0&LAYER=MTN&STYLE=default'
            '&TILEMATRIXSET=GoogleMapsCompatible&TILEMATRIX={z}&TILEROW={y}&TILECOL={x}&FORMAT=image/jpeg',
    'pnoa': '/wmts/pnoa-ma?service=WMTS&request=GetTile&version=1.0.0&format=image/jpeg&layer=OI.OrthoimageCoverage'
            '&style=default&tilematrixset=GoogleMapsCompatible&tilematrix={z}&tilerow={y}&tilecol={x}',
}


def tx(lon, n):
    return int((lon + 180) / 360 * n)


def ty(lat, n):
    r = math.radians(lat)
    return int((1 - math.log(math.tan(r) + 1 / math.cos(r)) / math.pi) / 2 * n)


def teselas(desde, hasta):
    for z in range(desde, hasta + 1):
        n = 2 ** z
        for x in range(tx(NAVARRA['w'], n), tx(NAVARRA['e'], n) + 1):
            for y in range(ty(NAVARRA['n'], n), ty(NAVARRA['s'], n) + 1):
                yield z, x, y


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('--base', default='https://basatina-rutas.tail90d42d.ts.net/ign')
    ap.add_argument('--capa', default='base', choices=CAPAS)
    ap.add_argument('--desde', type=int, default=6)
    ap.add_argument('--hasta', type=int, default=16)
    a = ap.parse_args()
    L = list(teselas(a.desde, a.hasta))
    print(f'{len(L)} teselas ({a.capa}, niveles {a.desde}-{a.hasta}) contra {a.base}', flush=True)
    plantilla = a.base.rstrip('/') + CAPAS[a.capa]
    hechas = fallos = bytes_ = 0
    t0 = time.time()

    def pide(t):
        z, x, y = t
        # Con el «User-Agent» de Python por defecto el IGN rechaza las peticiones: se manda uno propio
        req = urllib.request.Request(plantilla.format(z=z, x=x, y=y), headers={'User-Agent': UA})
        for intento in range(3):
            try:
                with urllib.request.urlopen(req, timeout=30) as r:
                    return len(r.read())
            except Exception as e:
                if not ERR:
                    ERR.append(1)
                    print(f'Primer fallo: {e}', flush=True)
                time.sleep(2 * (intento + 1))
        return -1

    with ThreadPoolExecutor(4) as ex:
        for kb in ex.map(pide, L):
            hechas += 1
            if kb < 0:
                fallos += 1
            else:
                bytes_ += kb
            if hechas % 500 == 0 or hechas == len(L):
                v = hechas / max(1, time.time() - t0)
                falta = (len(L) - hechas) / max(v, 0.01) / 60
                print(f'{hechas}/{len(L)}  {bytes_/1e6:.0f} MB  fallos {fallos}  ~{falta:.0f} min restantes', flush=True)
    print('Terminado.' if not fallos else f'Terminado con {fallos} fallos (vuelve a lanzarlo para reintentarlas).')


if __name__ == '__main__':
    try:
        main()
    except KeyboardInterrupt:
        sys.exit('\nCortado. Puedes volver a lanzarlo cuando quieras.')
