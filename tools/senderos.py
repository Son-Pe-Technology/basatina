"""
SENDEROS SEÑALIZADOS OFICIALES (GR, GRT, PR-NA y SL-NA) de IDENA (Gobierno de Navarra, CC BY 4.0).

Por qué existe: IDENA publica cada sendero en una capa suelta (un ZIP con un Shapefile). tools/monte.py solo
baja los GR 1, 12 y 321; aquí se bajan los demás y se guardan en rutas/senderos_idena.json. Después
tools/rutas.py añade a Escapadas los que no estuvieran ya.
 - Las coordenadas vienen en UTM (EPSG:25830) y se pasan a latitud y longitud (WGS84).
 - Si una capa no contesta, se conserva lo que se bajó la vez anterior: no se pierde ningún sendero.
Resumen para revisar: rutas/senderos_info.txt
"""
import collections, io, json, time, urllib.request, zipfile
import shapefile
from pyproj import Transformer

UA = {"User-Agent": "BasatiNA/1.0 (+https://basatina.es)", "Accept": "*/*"}
BASE = "https://idena.navarra.es/descargas/%s.zip"
SALIDA = "rutas/senderos_idena.json"
# capa: (matrícula, nombre)
CAPAS = {
    'GR11': ('GR 11', 'Senda Pirenaica'),
    'GR15': ('GR 15', 'Senda Prepirenaica'),
    'GR20': ('GR 20', 'Vuelta a Aralar'),
    'GR220': ('GR 220', 'Vuelta a la cuenca de Pamplona'),
    'GR225': ('GR 225', 'La fuga de Ezkaba (1938)'),
    'GR322': ('GR 322', 'Nafarroa Xtrem'),
    'GR323': ('GR 323', 'Bernoako Galzada - Calzada de Bernoa'),
    'GR324': ('GR 324', 'Zaraitzubidea'),
    'GRT3': ('GRT 3', 'Bera - Ibardin'),
    'GRT5': ('GRT 5', 'Kulunka Bidea'),
    'GRT7': ('GRT 7', 'Lepoeder - Roncesvalles - Burguete'),
    'GRT8': ('GRT 8', 'Txutxurieta - Azpegi'),
    'GRT9': ('GRT 9', 'Urbeltza - Paso de las Alforjas'),
    'GRT10': ('GRT 10', 'La Trinchera - Paso de las Alforjas'),
    'GRT12': ('GRT 12', 'Belagua - Col de Eraize - Ste Engrace'),
    'GRT13': ('GRT 13', 'Argibiela - A Cazette'),
    'GRMalerreka': ('', 'Malerreka Recorrido Circular - Malerreka Ibilbide Zirkularra'),
    'PRNA121': ('PR-NA 121', 'Kornieta'),
    'PRNA194': ('PR-NA 194', 'Iturrixikin - Monte de Arriba'),
    'PRNA201': ('PR-NA 201', 'Subida a San Donato Igoera'),
    'PRNA202': ('PR-NA 202', 'Ruta del Zumaque'),
    'PRNA203': ('PR-NA 203', 'Mata de Haya - Larreria - Zemeto'),
    'PRNA205': ('PR-NA 205', 'Arga - Nekeas - Cañada Real'),
    'PRNA206': ('PR-NA 206', 'Uñesa'),
    'PRNA208': ('PR-NA 208', 'Fitero - Atalaya de Olmiguete - Fitero'),
    'PRNA209': ('PR-NA 209', 'Azagra - Desembocadura del Ega'),
    'PRNA210': ('PR-NA 210', 'Ergaren bira'),
    'PRNA211': ('PR-NA 211', 'Ruta del Agua'),
    'SLNA12': ('SL-NA 12', 'Xorroxin'),
    'SLNA54': ('SL-NA 54', 'Erlan - Irabia'),
    'SLNA70': ('SL-NA 70', 'Ermita De Idoia / Idoiako Baseliza'),
    'SLNA71': ('SL-NA 71', 'Rincones de Uztarroz / Uztarrozeko Txokoak'),
    'SLNA72': ('SL-NA 72', 'Cueva de Azanzorea'),
    'SLNA73': ('SL-NA 73', 'Murmullos del Eska / Ezkaren Xuxurlak'),
    'SLNA74': ('SL-NA 74', 'Ermita de Zuberoa / Zuberoako Baseliza'),
    'SLNA76': ('SL-NA 76', 'Camino de La Boca / La Boca Bidea'),
    'SLNA78': ('SL-NA 78', 'Foz de Burgui / Burgi'),
    'SLNA79': ('SL-NA 79', 'Artikomendia'),
    'SLNA80': ('SL-NA 80', 'Arrako'),
    'SLNA81': ('SL-NA 81', 'Mata de Haya - Dronda'),
    'SLNA82': ('SL-NA 82', 'Zemeto'),
    'SLNA131': ('SL-NA 131', 'Aixita'),
    'SLNA138': ('SL-NA 138', 'Balcón de los Buitres / Saien Balkoia'),
    'SLNA140': ('SL-NA 140', 'Senda de los pescadores'),
    'SLNA172': ('SL-NA 172', 'Circular Ezkaba'),
    'SLNA228': ('SL-NA 228', 'Tierra roya'),
    'SLNA229': ('SL-NA 229', 'Atarrabiako Bide Botanikoa / Senda Botánica de Villava'),
    'SLNA290': ('SL-NA 290', 'Morterutxo'),
    'SLNA291': ('SL-NA 291', "Sendero de Zelaiaundi - 'Hayedo Encantado'"),
    'SLNA316': ('SL-NA 316', 'Los Fuertes - Gotorlekua'),
    'SLNA320': ('SL-NA 320', 'Camino Etxebakar'),
}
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
        cortes = list(s.parts) + [len(s.points)]; lineas = []
        for a, b in zip(cortes, cortes[1:]):
            pts = [[round(la, 5), round(lo, 5)] for lo, la in (tr.transform(p[0], p[1]) for p in s.points[a:b])]
            pts = [p for i, p in enumerate(pts) if i == 0 or p != pts[i - 1]]
            if len(pts) >= 2: lineas.append(pts)
        at = {k: (v.strip() if isinstance(v, str) else v) for k, v in zip(campos, sr.record)}
        at = {k: (v if isinstance(v, (int, float)) else str(v)) for k, v in at.items() if v not in ("", None, "-")}
        if lineas: out.append({"a": at, "r": lineas})
    return out


capas, info, viejas, sin = {}, [], [], []
for capa, (ref, nombre) in CAPAS.items():
    try:
        fs = leer(bajar("DOTACI_Lin_" + capa))
        if not fs: raise ValueError("capa vacía")
        capas[capa] = {"ref": ref, "n": nombre, "f": fs}
    except Exception as e:
        print("FALLO", capa, e, flush=True)
        if capa in antes: capas[capa] = antes[capa]; viejas.append(capa)
        else: sin.append(f"{capa} ({e})")
        continue
    info.append(f"\n## {ref} · {nombre} ({capa}): {len(fs)} elementos")
    for f in fs[:25]: info.append(f"  - {sum(len(r) for r in f['r'])} puntos en {len(f['r'])} líneas · " + json.dumps(f["a"], ensure_ascii=False)[:700])
    print(capa, len(fs), flush=True); time.sleep(0.3)
# «Zona Media a pie»: red de senderos de los pueblos de la Zona Media, dentro de la capa de itinerarios municipales.
# Se reconocen porque enlazan a apie.navarramedia.es (las de BTT van a btt.navarramedia.es). Qué rutas entran y cuáles no se decide en tools/rutas.py.
try:
    zm = [f for f in leer(bajar("IDEMUN_Lin_Rutas")) if "apie.navarramedia.es" in str(f["a"].get("URL", ""))]
    if not zm: raise ValueError("sin rutas de Zona Media a pie")
except Exception as e:
    print("FALLO Zona Media a pie", e, flush=True)
    try: zm = json.load(open(SALIDA, encoding="utf-8")).get("zona_media", [])
    except Exception: zm = []
info.append(f"\n## Zona Media a pie: {len(zm)} rutas")
for f in zm: info.append(f"  - {f['a'].get('IDOBJECT')} · {f['a'].get('MUNICIPIO')} · {f['a'].get('NOMBRE')} · {f['a'].get('GEOM_LONG', 0) / 1000:.1f} km")
json.dump({"t": time.strftime("%Y-%m-%d"), "capas": capas, "zona_media": zm}, open(SALIDA, "w", encoding="utf-8"), ensure_ascii=False, separators=(",", ":"))
cab = [f"SENDEROS OFICIALES DE IDENA ({time.strftime('%Y-%m-%d')}): {len(capas)} de {len(CAPAS)} capas",
       f"Con los datos de la vez anterior ({len(viejas)}): " + ", ".join(viejas), f"Sin datos ({len(sin)}): " + "; ".join(sin)]
open("rutas/senderos_info.txt", "w", encoding="utf-8").write("\n".join(cab + info) + "\n")
print("\n".join(cab))
