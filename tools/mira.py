"""
SENDEROS SEÑALIZADOS OFICIALES (GR, GRT, PR-NA y SL-NA) de IDENA (Gobierno de Navarra, CC BY 4.0).

Por qué existe: IDENA publica cada sendero en una capa suelta (un ZIP con un Shapefile). tools/monte.py solo
baja los GR 1, 12 y 321; aquí se bajan los demás y se guardan en rutas/senderos_idena.json. Después
tools/rutas.py añade a Escapadas los que no estuvieran ya.
 - Las coordenadas vienen en UTM (EPSG:25830) y se pasan a latitud y longitud (WGS84).
 - Si una capa no contesta, se conserva lo que se bajó la vez anterior: no se pierde ningún sendero.
Resumen para revisar: rutas/mira_info.txt
"""
import collections, io, json, time, urllib.request, zipfile
import shapefile
from pyproj import Transformer

UA = {"User-Agent": "BasatiNA/1.0 (+https://basatina.es)", "Accept": "*/*"}
BASE = "https://idena.navarra.es/descargas/%s.zip"
SALIDA = "rutas/mira.json"
# capa: (matrícula, nombre)
CAPAS = {"IDEMUN_Lin_Rutas":("","Itinerarios municipales"),"IDEMUN_Sym_Rutas":("","Lugares"),"DOTACI_Lin_TRB":("","Trekking Bidasoa")}
tr = Transformer.from_crs("EPSG:25830", "EPSG:4326", always_xy=True)
try: antes = json.load(open(SALIDA, encoding="utf-8"))["capas"]
except Exception: antes = {}


def bajar(capa):
    for intento in range(3):
        try: return urllib.request.urlopen(urllib.request.Request(BASE % capa, headers=UA), timeout=90).read()
        except Exception as e:
            error = e; time.sleep(4 * (intento + 1))
    raise error


def leer(raw):
    z = zipfile.ZipFile(io.BytesIO(raw)); nombres = z.namelist()
    base = [n[:-4] for n in nombres if n.lower().endswith(".shp")][0]
    f = lambda ext: io.BytesIO(z.read([n for n in nombres if n.lower() == (base + ext).lower()][0]))
    cod = "utf-8" if any(n.lower().endswith(".cpg") and b"UTF" in z.read(n).upper() for n in nombres) else "cp1252"
    sf = shapefile.Reader(shp=f(".shp"), dbf=f(".dbf"), encoding=cod, encodingErrors="replace")
    campos = [c[0] for c in sf.fields[1:]]; out = []
    for sr in sf.iterShapeRecords():
        s = sr.shape
        if not s.points: continue
        cortes = list(getattr(s,"parts",None) or [0]) + [len(s.points)]; lineas = []
        for a, b in zip(cortes, cortes[1:]):
            pts = [[round(la, 5), round(lo, 5)] for lo, la in (tr.transform(p[0], p[1]) for p in s.points[a:b])]
            pts = [p for i, p in enumerate(pts) if i == 0 or p != pts[i - 1]]
            if pts: lineas.append(pts)
        at = {k: (v.strip() if isinstance(v, str) else v) for k, v in zip(campos, sr.record)}
        at = {k: (v if isinstance(v, (int, float)) else str(v)) for k, v in at.items() if v not in ("", None, "-")}
        if lineas: out.append({"a": at, "r": lineas})
    return out


capas, info, viejas, sin = {}, [], [], []
for capa, (ref, nombre) in CAPAS.items():
    try:
        fs = leer(bajar(capa))
        if not fs: raise ValueError("capa vacía")
        capas[capa] = {"ref": ref, "n": nombre, "f": fs}
    except Exception as e:
        print("FALLO", capa, e, flush=True)
        if capa in antes: capas[capa] = antes[capa]; viejas.append(capa)
        else: sin.append(f"{capa} ({e})")
        continue
    info.append(f"\n## {ref} · {nombre} ({capa}): {len(fs)} elementos")
    for f in fs[:3]: info.append(f"  - {sum(len(r) for r in f['r'])} puntos en {len(f['r'])} líneas · " + json.dumps(f["a"], ensure_ascii=False)[:700])
    print(capa, len(fs), flush=True); time.sleep(0.3)
json.dump({"t": time.strftime("%Y-%m-%d"), "capas": capas}, open(SALIDA, "w", encoding="utf-8"), ensure_ascii=False, separators=(",", ":"))
cab = [f"SENDEROS OFICIALES DE IDENA ({time.strftime('%Y-%m-%d')}): {len(capas)} de {len(CAPAS)} capas",
       f"Con los datos de la vez anterior ({len(viejas)}): " + ", ".join(viejas), f"Sin datos ({len(sin)}): " + "; ".join(sin)]
open("rutas/mira_info.txt", "w", encoding="utf-8").write("\n".join(cab + info) + "\n")
print("\n".join(cab))
