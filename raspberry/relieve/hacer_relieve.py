#!/usr/bin/env python3
"""
🏔️ Relieve de 5 m de Navarra para los mapas en 3D (2 dic. 2026, Pedro: «adelante con todo»).

Se ejecuta UNA vez en el servidor de casa (tarda del orden de una hora) y deja ~/mapa/relieve.pmtiles, que el
contenedor «mapa» (go-pmtiles) sirve en «rutas_casa»/mapa/relieve/{z}/{x}/{y}.png. La app (vista3d.js) lo
usa para levantar el terreno en «Ver la ruta en 3D».

1) DESCARGA el Modelo Digital del Terreno de 5 m del IGN (MDT05, CC BY 4.0 © IGN) por su servicio WCS
   (cobertura Elevacion4258_5, coordenadas geográficas ETRS89), a trozos de 0,1° × 0,1°, para Navarra y un
   margen alrededor. Los trozos ya bajados no se repiten si hay que volver a lanzarlo.
2) MOSAICO: los junta en un VRT de GDAL, y hace una copia a 50 m para los zooms lejanos (si no, cada tesela
   de zoom bajo tendría que leer miles de millones de puntos).
3) TESELAS «terrain-RGB» (codificación de Mapbox: altura = -10000 + (R·65536 + G·256 + B) · 0,1 m), de 256 px,
   de zoom 8 a 15 (a zoom 15 una tesela mide ~1,2 km: unos 4,7 m por píxel, el detalle del MDT05).
   Se hacen con GDAL y 8 procesos a la vez, y se guardan en un MBTiles.
4) PMTILES: lo convierte con go-pmtiles (Docker) y lo deja en ~/mapa/relieve.pmtiles.

Necesita: sudo apt install -y gdal-bin python3-gdal python3-numpy python3-pil
"""
import io, math, multiprocessing, os, re, sqlite3, subprocess, sys, time, urllib.request

CASA = os.path.expanduser("~/relieve")
TROZOS = os.path.join(CASA, "trozos")
WCS = "https://servicios.idee.es/wcs-inspire/mdt"
COBERTURA = "Elevacion4258_5"
CAJA = {"s": 41.85, "n": 43.36, "w": -2.55, "e": -0.70}   # Navarra y un poco de margen
PASO = 0.1
ZMIN, ZMAX, ZBAJO = 8, 15, 11      # hasta ZBAJO se usa la copia de 50 m
MERC = 20037508.342789244


def di(t):
    print(time.strftime("%H:%M:%S"), t, flush=True)


def pide(url, intentos=4):
    for n in range(intentos):
        try:
            with urllib.request.urlopen(urllib.request.Request(url, headers={"User-Agent": "BasatiNA-relieve"}), timeout=180) as r:
                return r.read()
        except Exception as e:
            if n == intentos - 1:
                raise
            di(f"  reintento ({e})")
            time.sleep(10 * (n + 1))


def ejes():
    """Nombres de los ejes de la cobertura (p. ej. «Lat Long»), sacados de DescribeCoverage."""
    x = pide(f"{WCS}?service=WCS&version=2.0.1&request=DescribeCoverage&CoverageId={COBERTURA}").decode("utf-8", "replace")
    m = re.search(r'axisLabels="([^"]+)"', x)
    L = m.group(1).split() if m else ["Lat", "Long"]
    lat = next((a for a in L if a.lower().startswith("lat") or a.lower() == "y"), L[0])
    lon = next((a for a in L if a != lat), L[-1])
    return lat, lon


def descarga():
    os.makedirs(TROZOS, exist_ok=True)
    lat_n, lon_n = ejes()
    di(f"Ejes de la cobertura: {lat_n} / {lon_n}")
    ns = int(round((CAJA["n"] - CAJA["s"]) / PASO)) + 1
    nw = int(round((CAJA["e"] - CAJA["w"]) / PASO)) + 1
    total, hechos = ns * nw, 0
    for i in range(ns):
        for j in range(nw):
            s, w = CAJA["s"] + i * PASO, CAJA["w"] + j * PASO
            f = os.path.join(TROZOS, f"t_{s:.2f}_{w:.2f}.tif")
            hechos += 1
            if os.path.exists(f) and os.path.getsize(f) > 1000:
                continue
            url = (f"{WCS}?service=WCS&version=2.0.1&request=GetCoverage&CoverageId={COBERTURA}"
                   f"&subset={lat_n}({s:.4f},{s + PASO:.4f})&subset={lon_n}({w:.4f},{w + PASO:.4f})&format=image/tiff")
            try:
                d = pide(url)
            except Exception as e:
                di(f"  trozo {s:.2f},{w:.2f} sin bajar ({e}); se puede relanzar luego")
                continue
            if d[:4] not in (b"II*\x00", b"MM\x00*"):
                di(f"  trozo {s:.2f},{w:.2f}: el IGN no ha dado una imagen ({d[:120]!r})")
                continue
            open(f + ".tmp", "wb").write(d)
            os.replace(f + ".tmp", f)
            if hechos % 20 == 0:
                di(f"  descargados {hechos} de {total}")
    di("Descarga terminada")


def mosaico():
    from osgeo import gdal
    gdal.UseExceptions()
    L = sorted(os.path.join(TROZOS, f) for f in os.listdir(TROZOS) if f.endswith(".tif"))
    if not L:
        sys.exit("No hay trozos descargados")
    vrt = os.path.join(CASA, "mdt05.vrt")
    gdal.BuildVRT(vrt, L)
    bajo = os.path.join(CASA, "mdt50.tif")
    if not os.path.exists(bajo):
        di("Copia a 50 m para los zooms lejanos…")
        gdal.Warp(bajo, vrt, xRes=0.0006, yRes=0.00045, resampleAlg="average", creationOptions=["COMPRESS=DEFLATE", "TILED=YES"])
    return vrt, bajo


# ---- teselas ----
def lon2x(lo, z): return int((lo + 180) / 360 * 2 ** z)
def lat2y(la, z): r = math.radians(la); return int((1 - math.log(math.tan(r) + 1 / math.cos(r)) / math.pi) / 2 * 2 ** z)

_DS = {}


def tesela(t):
    from osgeo import gdal
    import numpy as np
    from PIL import Image
    z, x, y, vrt, bajo = t
    src = bajo if z <= ZBAJO else vrt
    if src not in _DS:
        gdal.UseExceptions()
        _DS[src] = gdal.Open(src)
    res = 2 * MERC / 256 / 2 ** z
    minx, maxy = -MERC + x * 256 * res, MERC - y * 256 * res
    ds = gdal.Warp("", _DS[src], format="MEM", outputBounds=(minx, maxy - 256 * res, minx + 256 * res, maxy), width=256, height=256,
                   dstSRS="EPSG:3857", resampleAlg="bilinear", dstNodata=-99999)
    a = ds.GetRasterBand(1).ReadAsArray().astype("float64")
    vacio = a < -9000
    if vacio.all():
        return None
    a[vacio] = 0
    v = np.clip(np.round((a + 10000) * 10), 0, 2 ** 24 - 1).astype("uint32")
    rgb = np.dstack([(v >> 16) & 255, (v >> 8) & 255, v & 255]).astype("uint8")
    b = io.BytesIO()
    Image.fromarray(rgb, "RGB").save(b, "PNG", optimize=False)
    return (z, x, y, b.getvalue())


def teselas(vrt, bajo):
    mb = os.path.join(CASA, "relieve.mbtiles")
    if os.path.exists(mb):
        os.remove(mb)
    db = sqlite3.connect(mb)
    db.execute("CREATE TABLE metadata (name text, value text)")
    db.execute("CREATE TABLE tiles (zoom_level integer, tile_column integer, tile_row integer, tile_data blob)")
    meta = {"name": "Relieve de Navarra (MDT05 © IGN)", "format": "png", "type": "baselayer", "minzoom": str(ZMIN), "maxzoom": str(ZMAX),
            "bounds": f'{CAJA["w"]},{CAJA["s"]},{CAJA["e"]},{CAJA["n"]}', "attribution": "Relieve © IGN (MDT05, CC BY 4.0)",
            "description": "terrain-RGB (Mapbox): altura = -10000 + (R*65536 + G*256 + B) * 0.1"}
    db.executemany("INSERT INTO metadata VALUES (?,?)", meta.items())
    T = [(z, x, y, vrt, bajo) for z in range(ZMIN, ZMAX + 1)
         for x in range(lon2x(CAJA["w"], z), lon2x(CAJA["e"], z) + 1) for y in range(lat2y(CAJA["n"], z), lat2y(CAJA["s"], z) + 1)]
    di(f"Haciendo {len(T)} teselas con 8 procesos…")
    n = 0
    with multiprocessing.Pool(8) as P:
        for r in P.imap_unordered(tesela, T, chunksize=16):
            n += 1
            if r:
                z, x, y, png = r
                db.execute("INSERT INTO tiles VALUES (?,?,?,?)", (z, x, 2 ** z - 1 - y, png))
            if n % 2000 == 0:
                db.commit(); di(f"  {n} de {len(T)}")
    db.execute("CREATE UNIQUE INDEX tile_index on tiles (zoom_level, tile_column, tile_row)")
    db.commit(); db.close()
    return mb


def pmtiles(mb):
    destino = os.path.expanduser("~/mapa/relieve.pmtiles")
    subprocess.run(["docker", "run", "--rm", "-v", f"{CASA}:/d", "protomaps/go-pmtiles", "convert", "/d/relieve.mbtiles", "/d/relieve.pmtiles"], check=True)
    os.replace(os.path.join(CASA, "relieve.pmtiles"), destino)
    di(f"Listo: {destino} ({os.path.getsize(destino) // 2**20} MB)")


if __name__ == "__main__":
    os.makedirs(CASA, exist_ok=True)
    if "--sin-descarga" not in sys.argv:
        descarga()
    vrt, bajo = mosaico()
    pmtiles(teselas(vrt, bajo))
    di("Ahora: docker restart mapa")
