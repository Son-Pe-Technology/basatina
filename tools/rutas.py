"""
RUTAS DE NAVARRA para «Escapadas» (estilo ficha: distancia, desnivel, dificultad, altitudes, mapa, perfil).

Qué hace, paso a paso (y por qué):
 1. FUENTES
    - OpenStreetMap (API Overpass): todas las rutas a pie que tocan Navarra, con su dibujo. Licencia ODbL.
    - IDENA (Gobierno de Navarra, CC BY 4.0), lo que ya baja tools/monte.py a web/monte.js: etapas de los
      GR 1, GR 12 y GR 321, etapas del Camino de Santiago, vías verdes y los senderos recomendados (de estos
      se vuelve a pedir su GPX, porque el servidor del Gobierno suele tardar y en monte.py muchos fallaron).
    - Senderos señalizados oficiales de IDENA que no estuvieran ya (GR, PR-NA, SL-NA): los baja tools/senderos.py.
 2. UNA SOLA LÍNEA POR RUTA: en OSM una ruta son muchos tramos sueltos. Se cosen como una red y se elige el
    camino más largo entre sus dos puntas (o la vuelta completa si es circular). Así se quitan ramales.
 3. RUTAS LARGAS: si OSM tiene un GR entero y además sus etapas, se queda con las etapas. Si no hay etapas,
    se recorta a la parte de Navarra y se parte en etapas de unos 20 km que acaban en un pueblo.
 4. REPETIDAS: se comparan los trazados (puntos cada 100 m). Si dos rutas coinciden en más del 70 % en los
    dos sentidos, son la misma: se queda la de IDENA (trae descripción oficial) o la que tenga matrícula.
 5. FICHA: perfil de 150 alturas (modelo del terreno de Open-Meteo), distancia, desnivel subido y bajado,
    altitud máxima y mínima, tiempo estimado (norma DIN 33466), dificultad estimada, zona turística,
    pueblo de salida, pueblos por los que pasa y una descripción automática.
 6. SALIDA: rutas/rutas.json (los datos para la app) y rutas/rutas_info.txt (resumen para revisar).
    Todavía no toca la app (nada en web/).
Para probarlo sin internet: PRUEBA=1 python3 tools/rutas.py (sin OSM y con alturas inventadas).
"""
import json, math, re, time, urllib.request, urllib.parse, collections, os, heapq

PRUEBA = bool(os.environ.get("PRUEBA"))
UA = {"User-Agent": "BasatiNA/1.0 (+https://github.com/Son-Pe-Technology/basatina)", "Accept": "*/*"}
SERVIDORES = ["https://overpass-api.de/api/interpreter",
              "https://overpass.private.coffee/api/interpreter",
              "https://maps.mail.ru/osm/tools/overpass/api/interpreter"]
# La comunidad foral lleva en OSM el código ES-NC y la provincia ES-NA: se aceptan los dos
Q_PIE = """[out:json][timeout:600];
area["ISO3166-2"~"^ES-N[AC]$"]["boundary"="administrative"]->.na;
rel["type"="route"]["route"~"^(hiking|foot|walking)$"](area.na);
out geom;"""
T0 = time.time()


def log(*a): print(f"[{int(time.time()-T0)}s]", *a, flush=True)


# ------------------------------------------------------------------ utilidades geográficas
def km(a, b):  # distancia en km entre dos puntos [lat, lon] (fórmula del haversine)
    p1, p2 = math.radians(a[0]), math.radians(b[0]); dl = math.radians(b[1] - a[1]); dp = p2 - p1
    return 12742 * math.asin(min(1, math.sqrt(math.sin(dp / 2) ** 2 + math.cos(p1) * math.cos(p2) * math.sin(dl / 2) ** 2)))


def largo(pts): return sum(km(a, b) for a, b in zip(pts, pts[1:]))


def acum(pts):
    d = [0.0]
    for a, b in zip(pts, pts[1:]): d.append(d[-1] + km(a, b))
    return d


def muestrear(pts, paso=None, n=None):
    """Puntos a la misma distancia entre sí a lo largo de la línea (cada «paso» km, o «n» puntos)."""
    d = acum(pts); tot = d[-1]
    if tot == 0: return [list(pts[0])]
    if n is None: n = max(2, int(tot / paso) + 1)
    out, j = [], 0
    for k in range(n):
        t = tot * k / (n - 1)
        while j < len(d) - 2 and d[j + 1] < t: j += 1
        f = 0 if d[j + 1] == d[j] else (t - d[j]) / (d[j + 1] - d[j]); a, b = pts[j], pts[j + 1]
        out.append([a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f])
    return out


def simplificar(pts, tol):  # Douglas-Peucker sin recursión (para que no reviente con líneas largas)
    if len(pts) < 3: return pts
    keep = [False] * len(pts); keep[0] = keep[-1] = True; pila = [(0, len(pts) - 1)]
    while pila:
        i, j = pila.pop(); a, b = pts[i], pts[j]; dx, dy = b[0] - a[0], b[1] - a[1]; L = dx * dx + dy * dy or 1e-12
        best, idx = -1, None
        for k in range(i + 1, j):
            p = pts[k]; t = max(0, min(1, ((p[0] - a[0]) * dx + (p[1] - a[1]) * dy) / L))
            dd = (p[0] - a[0] - t * dx) ** 2 + (p[1] - a[1] - t * dy) ** 2
            if dd > best: best, idx = dd, k
        if idx is not None and best ** .5 > tol: keep[idx] = True; pila += [(i, idx), (idx, j)]
    return [p for p, k in zip(pts, keep) if k]


class Rejilla:
    """Busca rápido los puntos cercanos: reparte los puntos en casillas de «c» grados."""
    def __init__(self, items, c):  # items: lista de (lat, lon, dato)
        self.c = c; self.g = collections.defaultdict(list)
        for it in items: self.g[(int(it[0] // c), int(it[1] // c))].append(it)

    def cerca(self, p, r=1):
        i, j = int(p[0] // self.c), int(p[1] // self.c)
        for a in range(i - r, i + r + 1):
            for b in range(j - r, j + r + 1): yield from self.g.get((a, b), ())


# ------------------------------------------------------------------ pueblos y zonas turísticas
def carga_js(ruta):
    t = open(ruta, encoding="utf-8").read(); return json.loads(t[t.index("{"):t.rindex("}") + 1])


PU = carga_js("web/pueblos.js"); PUEBLOS, MUNIS = PU["pueblos"], PU["municipios"]
GP = Rejilla([(p["pt"][0], p["pt"][1], p) for p in PUEBLOS], 0.05)   # casillas de unos 5 km
# Zona turística de cada municipio: sale de los alojamientos de datos abiertos (web/abiertos.js)
cnt = collections.defaultdict(collections.Counter)
for r in carga_js("web/abiertos.js")["aloj"]: cnt[r[4]][r[5]] += 1
ZONA_MUNI = {m: c.most_common(1)[0][0].replace("Comarca Sangüesa-Prepirineo", "Sangüesa-Prepirineo") for m, c in cnt.items()}
PUEBLOS_CON_ZONA = [p for p in PUEBLOS if MUNIS.get(p["m"], {}).get("n") in ZONA_MUNI]


def pueblo_cerca(p, r=1):
    cand = [it[2] for it in GP.cerca(p, r)] or PUEBLOS
    b = min(cand, key=lambda x: km(p, x["pt"])); return b, km(p, b["pt"])


def zona_de(p):
    b, _ = pueblo_cerca(p); z = ZONA_MUNI.get(MUNIS.get(b["m"], {}).get("n", ""))
    if z: return z
    b = min(PUEBLOS_CON_ZONA, key=lambda x: km(p, x["pt"])); return ZONA_MUNI[MUNIS[b["m"]]["n"]]


def en_navarra(p):  # dentro de Navarra = a menos de 6 km de algún pueblo navarro
    return any(km(p, it[2]["pt"]) < 6 for it in GP.cerca(p, 2))


def nombre_corto(n): return n.split(" / ")[0]


# ------------------------------------------------------------------ una sola línea por ruta
COSIDOS = set()   # rectas que se inventan para tapar un hueco entre dos trozos (se marcan en la ficha)


def coser(tramos, junta=1.5):
    """Une tramos sueltos en una sola línea. Cada punto es un nudo y cada tramo, una arista.
    Los huecos de menos de «junta» km entre trozos se cosen. Devuelve (línea, circular)."""
    idx, V = {}, []
    def nudo(p):
        k = (round(p[0], 5), round(p[1], 5))
        if k not in idx: idx[k] = len(V); V.append([k[0], k[1]])
        return idx[k]
    adj = collections.defaultdict(dict)
    for t in tramos:
        ns = [nudo(p) for p in t]
        for a, b in zip(ns, ns[1:]):
            if a != b: d = km(V[a], V[b]); adj[a][b] = d; adj[b][a] = d
    if len(V) < 2: return None, False

    def grupos():  # trozos sueltos (componentes conexas de la red)
        comp, gs = {}, []
        for s in range(len(V)):
            if s in comp or s not in adj: continue
            g = [s]; comp[s] = len(gs); pila = [s]
            while pila:
                u = pila.pop()
                for v in adj[u]:
                    if v not in comp: comp[v] = len(gs); g.append(v); pila.append(v)
            gs.append(g)
        return gs
    gs = grupos()
    while len(gs) > 1:   # se cose el trozo más cercano al principal mientras esté a menos de «junta» km
        gs.sort(key=len, reverse=True); rej = Rejilla([(V[i][0], V[i][1], i) for i in gs[0]], 0.01)
        mejor = None
        for g in gs[1:]:
            for i in g:
                for it in rej.cerca(V[i], 2):
                    d = km(V[i], V[it[2]])
                    if d < junta and (mejor is None or d < mejor[0]): mejor = (d, i, it[2])
        if not mejor: break
        d, a, b = mejor; adj[a][b] = d; adj[b][a] = d; COSIDOS.add(frozenset((tuple(V[a]), tuple(V[b])))); gs = grupos()
    if not gs: return None, False
    gs.sort(key=len, reverse=True); vivo = set(gs[0])

    def dijkstra(a, sin=None):
        dist = {a: 0.0}; prev = {}; h = [(0.0, a)]
        while h:
            d, u = heapq.heappop(h)
            if d > dist[u]: continue
            for v, w in adj[u].items():
                if sin and {u, v} == sin: continue
                if d + w < dist.get(v, 1e18): dist[v] = d + w; prev[v] = u; heapq.heappush(h, (d + w, v))
        return dist, prev

    def camino(prev, a, b):
        out = [b]
        while out[-1] != a: out.append(prev[out[-1]])
        return [V[i] for i in reversed(out)]
    puntas = [i for i in vivo if len(adj[i]) == 1]
    if len(puntas) <= 1:
        # Sin puntas (circular) o con una sola (forma de lazo: ida por un camino y vuelta circular).
        # Se prueban varias aristas: se quita una y se busca el camino más largo que da la vuelta.
        mejor = None
        for a in [i for i in vivo if len(adj[i]) == 2][:60] or list(vivo)[:60]:
            for b in adj[a]:
                dist, prev = dijkstra(a, sin={a, b})
                if b in dist and (mejor is None or dist[b] > mejor[0]): mejor = (dist[b], a, b, prev)
                break
        if mejor:
            anillo = camino(mejor[3], mejor[1], mejor[2]) + [V[mejor[1]]]
            if not puntas: return anillo, True
            # lazo: de la punta al anillo, la vuelta entera y regreso a la punta
            dist, prev = dijkstra(puntas[0]); k = min(range(len(anillo)), key=lambda i: dist.get(idx[tuple(anillo[i])], 1e18))
            ida = camino(prev, puntas[0], idx[tuple(anillo[k])]); vuelta = anillo[k:-1] + anillo[:k + 1]
            return ida[:-1] + vuelta + ida[::-1][1:], True
        if not puntas: return None, False
        dist, prev = dijkstra(puntas[0]); b = max(dist, key=dist.get)
        return (camino(prev, puntas[0], b), False) if b != puntas[0] else (None, False)
    puntas = puntas[:40]
    mejor = None
    for a in puntas:   # las dos puntas más alejadas POR EL CAMINO son el principio y el final
        dist, prev = dijkstra(a)
        b = max((p for p in puntas if p in dist and p != a), key=lambda p: dist[p], default=None)
        if b is not None and (mejor is None or dist[b] > mejor[0]): mejor = (dist[b], a, b, prev)
    if not mejor: return None, False
    lin = camino(mejor[3], mejor[1], mejor[2])
    return lin, km(lin[0], lin[-1]) < 0.3


# ------------------------------------------------------------------ alturas: modelo del terreno Copernicus (30 m)
# Open-Meteo corta si se le piden muchas alturas seguidas (error 429). Por eso se descargan las hojas del modelo
# del terreno Copernicus GLO-30 (gratuito, en Amazon S3) que cubren Navarra y las alturas se leen aquí mismo.
# Cada hoja es 1° x 1°: Navarra (lat 41,9-43,3; lon -2,5 a -0,7) necesita N41-N43 x W003-W001.
os.makedirs("rutas", exist_ok=True)
HOJAS = {}


def hoja(la, lo):
    k = (math.floor(la), math.floor(lo))
    if k not in HOJAS:
        HOJAS[k] = None
        try:
            import rasterio
            n = f"Copernicus_DSM_COG_10_{'N' if k[0] >= 0 else 'S'}{abs(k[0]):02d}_00_{'W' if k[1] < 0 else 'E'}{abs(k[1]):03d}_00_DEM"
            ds = rasterio.open(f"https://copernicus-dem-30m.s3.amazonaws.com/{n}/{n}.tif")
            HOJAS[k] = (ds, ds.read(1)); log("hoja del terreno cargada:", n)
        except Exception as e:
            log("hoja del terreno no disponible", k, e)
    return HOJAS[k]


def om_alturas(pts):  # plan B: Open-Meteo, despacio
    out = []
    for i in range(0, len(pts), 100):
        ch = pts[i:i + 100]
        u = ("https://api.open-meteo.com/v1/elevation?latitude=" + ",".join(f"{p[0]:.5f}" for p in ch)
             + "&longitude=" + ",".join(f"{p[1]:.5f}" for p in ch))
        for intento in range(4):
            try:
                out += json.loads(urllib.request.urlopen(urllib.request.Request(u, headers=UA), timeout=60).read())["elevation"]; break
            except Exception:
                if intento == 3: raise
                time.sleep(30 * (intento + 1))
        time.sleep(2)
    return out


# ---- Modelo del terreno del IGN de 5 m (MDT05, «Elevacion4258_5» del servicio WCS del IGN, gratis, CC BY 4.0).
# 26 nov. 2026 (lo pidió Pedro: rutas «muy profesionales»): 6 veces más fino que Copernicus (30 m). Se baja por
# casillas de 0,05° (~5 × 4 km, unos 3 MB cada una) solo donde pasan rutas. Fuera de España (Francia) da 0:
# ahí se usa Copernicus. Las alturas se interpolan entre los 4 píxeles vecinos (bilineal).
IGN_C = 0.05
IGN = {}


def ign_casilla(k):
    if k in IGN: return IGN[k]
    IGN[k] = None
    la0, lo0 = k[0] * IGN_C, k[1] * IGN_C
    u = ("https://servicios.idee.es/wcs-inspire/mdt?SERVICE=WCS&VERSION=2.0.1&REQUEST=GetCoverage&COVERAGEID=Elevacion4258_5"
         f"&SUBSET=Lat({la0:.4f},{la0 + IGN_C:.4f})&SUBSET=Long({lo0:.4f},{lo0 + IGN_C:.4f})&FORMAT=image/tiff")
    for intento in range(3):
        try:
            import tifffile, io
            t = tifffile.TiffFile(io.BytesIO(urllib.request.urlopen(urllib.request.Request(u, headers=UA), timeout=120).read()))
            pg = t.pages[0]; tags = {g.name: g.value for g in pg.tags.values()}
            tp, sc = tags["ModelTiepointTag"], tags["ModelPixelScaleTag"]
            IGN[k] = (tp[3], tp[4], sc[0], sc[1], pg.asarray()); return IGN[k]
        except Exception as e:
            log("MDT05 del IGN falló", k, type(e).__name__, intento + 1); time.sleep(5 * (intento + 1))
    return None


def ign_prepara(pts):
    """Baja a la vez (4 en paralelo) las casillas del IGN que hacen falta para estos puntos."""
    ks = {(math.floor(p[0] / IGN_C), math.floor(p[1] / IGN_C)) for p in pts} - set(IGN)
    if not ks: return
    from concurrent.futures import ThreadPoolExecutor
    with ThreadPoolExecutor(4) as ex: list(ex.map(ign_casilla, ks))


def ign_altura(la, lo):
    c = IGN.get((math.floor(la / IGN_C), math.floor(lo / IGN_C)))
    if not c: return None
    x0, y0, dx, dy, z = c; fx, fy = (lo - x0) / dx - .5, (y0 - la) / dy - .5
    i, j = int(math.floor(fy)), int(math.floor(fx)); a, b = fy - i, fx - j
    i = max(0, min(z.shape[0] - 2, i)); j = max(0, min(z.shape[1] - 2, j))
    v = [float(z[i, j]), float(z[i, j + 1]), float(z[i + 1, j]), float(z[i + 1, j + 1])]
    if min(v) <= 0: return None          # sin dato (fuera de España)
    return v[0] * (1 - a) * (1 - b) + v[1] * (1 - a) * b + v[2] * a * (1 - b) + v[3] * a * b


FUENTE_Z = collections.Counter()


def alturas(pts):
    if PRUEBA: return [500 + 300 * math.sin(i / 20) for i in range(len(pts))]
    ign_prepara(pts)
    out, faltan = [], []
    for i, p in enumerate(pts):
        e = ign_altura(p[0], p[1])
        if e is not None: out.append(e); FUENTE_Z["ign5"] += 1; continue
        h = hoja(p[0], p[1])
        if h:
            ds, z = h; r, c = ds.index(p[1], p[0])
            if 0 <= r < z.shape[0] and 0 <= c < z.shape[1] and z[r, c] > -100: out.append(float(z[r, c])); FUENTE_Z["cop30"] += 1; continue
        out.append(None); faltan.append(i)
    if faltan:
        for i, e in zip(faltan, om_alturas([pts[i] for i in faltan])): out[i] = e; FUENTE_Z["om"] += 1
    return out


NPF = 250   # puntos del perfil que se guardan para la app


def ficha_alturas(lin, pf=None):
    """Alturas cada 10 m por el camino con el MDT de 5 m, suavizadas en 50 m (quita el ruido de taludes y de
    que el trazado vaya unos metros a un lado) y desnivel sumado solo cuando sube o baja 8 m seguidos.
    Calibrado el 26 nov. 2026 con los desniveles oficiales de 19 etapas de los GR 1, GR 12 y GR 321 (IDENA /
    Nafarmendi): error medio del 8,5 % (con el método anterior, Copernicus 30 m, era del 26 %). Devuelve el perfil para la app (NPF puntos), el desnivel
    y las pendientes máximas (subiendo y bajando, en tramos de 100 m, con el km donde están)."""
    tot = largo(lin); n = max(NPF, int(tot * 100) + 1)
    z = alturas(muestrear(lin, n=n))
    z = [sum(z[max(0, k - 2):k + 3]) / len(z[max(0, k - 2):k + 3]) for k in range(len(z))]
    up = dn = 0.0; ref = z[0]
    for e in z[1:]:
        if e - ref >= 8: up += e - ref; ref = e
        elif ref - e >= 8: dn += ref - e; ref = e
    paso = tot / (n - 1) * 1000 if n > 1 else 10          # metros entre puntos (~10)
    w = max(1, round(100 / paso)); ps, pb = (0, 0), (0, 0)
    for k in range(0, n - w):
        g = (z[k + w] - z[k]) / (w * paso) * 100; kmx = (k + w / 2) * paso / 1000
        if g > ps[0]: ps = (g, kmx)
        if -g > pb[0]: pb = (-g, kmx)
    # perfil para la app: media de cada trozo (no un punto suelto), para que no salgan picos falsos
    pf = []
    for k in range(NPF):
        a = round(k * (n - 1) / (NPF - 1)); r_ = max(1, (n - 1) // (NPF - 1) // 2)
        seg = z[max(0, a - r_):a + r_ + 1]; pf.append(sum(seg) / len(seg))
    return ([round(e) for e in pf], round(up), round(dn),
            [round(ps[0]), round(ps[1], 1)], [round(pb[0]), round(pb[1], 1)])


def tiempo_din(kms, up, dn):
    """Horario MIDE (Método de Información de Excursiones, el de las federaciones de montaña en España):
    4 km/h en llano, 400 m/h subiendo y 600 m/h bajando. Se suma el mayor de horizontal y vertical más la
    mitad del menor. Sin contar paradas. (Antes se usaba la norma alemana DIN 33466: 300 y 500 m/h.)"""
    h, v = kms / 4, up / 400 + dn / 600
    return max(h, v) + min(h, v) / 2


def mide_esfuerzo(horas):  # MIDE, apartado «esfuerzo» (1 a 5) según el horario
    return 1 if horas <= 1 else 2 if horas <= 3 else 3 if horas <= 6 else 4 if horas <= 10 else 5


def dificultad(horas, up, mx, sac=0):
    if horas <= 3 and up <= 400: d = "Fácil"
    elif horas <= 6 and up <= 900: d = "Moderada"
    elif horas <= 9 and up <= 1500: d = "Difícil"
    else: d = "Muy difícil"
    if mx >= 1900 and d in ("Fácil", "Moderada"): d = "Difícil"   # alta montaña del Pirineo: un grado más
    # escala SAC de OpenStreetMap (T1…T6) de los tramos: T4 (alpina) = al menos Difícil, T5-T6 = Muy difícil
    if sac >= 5: d = "Muy difícil"
    elif sac >= 4 and d in ("Fácil", "Moderada"): d = "Difícil"
    elif sac >= 3 and d == "Fácil": d = "Moderada"
    return d


# ------------------------------------------------------------------ 1. OpenStreetMap
def overpass(q):
    for s in SERVIDORES:
        for intento in range(2):
            try:
                log("Overpass:", s)
                r = urllib.request.urlopen(urllib.request.Request(s, data=urllib.parse.urlencode({"data": q}).encode(), headers=UA), timeout=900)
                return json.loads(r.read())
            except Exception as e:
                log("  falló:", e); time.sleep(20)
    raise SystemExit("Ningún servidor de Overpass contestó")


def es_camino(nombre, tg):
    n = nombre.lower()
    return (("camino" in n and "santiago" in n) or "donejakue" in n or "camino francés" in n or "camino frances" in n
            or "camino aragonés" in n or "camino baztanés" in n or tg.get("pilgrimage") == "yes"
            or "way of st" in n or "chemin de saint" in n)


def tipo_ref(ref, red, nombre, tg):
    r = (ref or "").upper().replace(" ", "").replace("-", "")
    if es_camino(nombre, tg): return "Camino de Santiago"
    if r.startswith("GRT"): return "GRT"
    if r.startswith(("GR", "E.GR", "EGR")) or re.match(r"^E\d", r): return "GR"
    if r.startswith("PR"): return "PR"
    if r.startswith("SL"): return "SL"
    if red in ("iwn", "nwn"): return "Gran recorrido"
    return "Local"


GRUPO = {"Camino de Santiago": "Camino de Santiago", "GR": "Grandes travesías", "GRT": "Grandes travesías",
         "Gran recorrido": "Grandes travesías", "PR": "Senderos y paseos", "SL": "Senderos y paseos",
         "Local": "Senderos y paseos", "Vía verde": "Vías verdes"}

pie = [] if PRUEBA else overpass(Q_PIE)["elements"]
log("Relaciones de OSM recibidas:", len(pie))
if not pie and not PRUEBA: raise SystemExit("Overpass no devolvió ninguna ruta")
osm = []; descartes = collections.Counter()
for el in pie:
    tg = el.get("tags", {})
    tramos = [[[p["lat"], p["lon"]] for p in m["geometry"] if p] for m in el.get("members", [])
              if m.get("type") == "way" and m.get("geometry") and m.get("role", "") not in ("alternative", "excursion", "approach", "connection")]
    tramos = [t for t in tramos if len(t) >= 2]
    if not tramos: continue
    lin, circ = coser(tramos)
    if not lin: descartes["no se pudo coser"] += 1; continue
    if largo(lin) < 1: descartes["menos de 1 km"] += 1; continue
    # parte del recorrido que va por Navarra: si es menos de la mitad, es una ruta de fuera que solo la roza
    # (las largas, de más de 40 km, se recortan después a su trozo navarro)
    dentro = sum(en_navarra(p) for p in muestrear(lin, paso=0.5)) / len(muestrear(lin, paso=0.5))
    if dentro < 0.5 and largo(lin) <= 40: descartes["casi toda fuera de Navarra"] += 1; continue
    nombre = (tg.get("name") or tg.get("name:es") or tg.get("name:eu") or "").strip()
    if not nombre and tg.get("from") and tg.get("to"): nombre = f"{tg['from']} – {tg['to']}"
    osm.append({"fuente": "osm", "osm": el["id"], "n": nombre, "ref": tg.get("ref", "").strip(),
                "tipo": tipo_ref(tg.get("ref"), tg.get("network"), nombre, tg), "lin": lin, "circ": circ,
                "desde": tg.get("from", ""), "hasta": tg.get("to", ""),
                "txt": (tg.get("description") or tg.get("description:es") or "").strip(),
                "web": tg.get("website") or tg.get("url") or ""})
log("Rutas de OSM con línea:", len(osm), "· descartes:", dict(descartes))

# ------------------------------------------------------------------ 1b. tipo de camino y puntos de interés (26 nov. 2026)
# Dos consultas más a OpenStreetMap (separadas, para que los servidores no se ahoguen) traen:
#  - las vías (caminos, pistas, carreteras) que forman las rutas a pie, con sus etiquetas: así se sabe
#    qué parte de cada ruta va por senda, por pista o por asfalto, y su escala de dificultad SAC (T1…T6);
#  - cimas, fuentes, agua potable, refugios, cabañas, miradores, collados, cuevas, cascadas y restos históricos.
# Si falla, las rutas salen igual, sin esos datos.
Q_VIAS = """[out:json][timeout:900];
area["ISO3166-2"~"^ES-N[AC]$"]["boundary"="administrative"]->.na;
rel["type"="route"]["route"~"^(hiking|foot|walking)$"](area.na)->.r;
way(r.r)["highway"];
out tags geom;"""
Q_POIS = """[out:json][timeout:600];
area["ISO3166-2"~"^ES-N[AC]$"]["boundary"="administrative"]->.na;
(node["natural"~"^(peak|saddle)$"]["name"](area.na);
 node["natural"="spring"](area.na);
 node["amenity"="drinking_water"](area.na);
 nwr["tourism"~"^(alpine_hut|wilderness_hut|viewpoint)$"](area.na);
 nwr["amenity"="shelter"](area.na);
 node["natural"="cave_entrance"]["name"](area.na);
 node["waterway"="waterfall"](area.na);
 nwr["historic"~"^(castle|ruins|archaeological_site|monument|tower|dolmen|megalith)$"]["name"](area.na);
);
out center tags;"""
SIN_ASF = {"unpaved", "gravel", "fine_gravel", "dirt", "ground", "earth", "compacted", "grass", "mud", "rock", "pebblestone", "sand", "woodchips"}
SAC = {"hiking": 1, "mountain_hiking": 2, "demanding_mountain_hiking": 3, "alpine_hiking": 4, "demanding_alpine_hiking": 5, "difficult_alpine_hiking": 6}


def tipo_via(tg):
    """s = senda, p = pista, a = asfalto (o cemento, adoquín…)."""
    h, sf = tg.get("highway", ""), tg.get("surface", "")
    if h in ("path", "footway", "bridleway", "steps", "via_ferrata"): return "a" if sf in ("asphalt", "paved", "concrete") and h == "footway" else "s"
    if h == "track": return "a" if sf in ("asphalt", "paved", "concrete", "concrete:plates") or tg.get("tracktype") == "grade1" and sf not in SIN_ASF and sf else "p"
    return "p" if sf in SIN_ASF else "a"


def tipo_poi(tg):
    n, a, t, h = tg.get("natural", ""), tg.get("amenity", ""), tg.get("tourism", ""), tg.get("historic", "")
    if n == "peak": return "cima"
    if n == "saddle": return "collado"
    if n == "spring": return "fuente"
    if a == "drinking_water": return "agua"
    if t in ("alpine_hut", "wilderness_hut") or a == "shelter": return "refugio"
    if t == "viewpoint": return "mirador"
    if n == "cave_entrance": return "cueva"
    if tg.get("waterway") == "waterfall": return "cascada"
    if h: return "historia"
    return ""


VIAS = None; POIS = None
if not PRUEBA:
    try:
        pv = []
        for el in overpass(Q_VIAS)["elements"]:
            tg = el.get("tags", {})
            if el.get("type") != "way" or not el.get("geometry"): continue
            t = tipo_via(tg); sc = SAC.get(tg.get("sac_scale", ""), 0)
            g = [[q["lat"], q["lon"]] for q in el["geometry"] if q]
            for a, b in zip(g, g[1:]):     # puntos cada ~15 m a lo largo de la vía
                n_ = max(1, int(km(a, b) / 0.015))
                for k in range(n_): f = k / n_; pv.append((a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f, (t, sc)))
        VIAS = Rejilla(pv, 0.0005) if pv else None
        log("Vías de las rutas:", len(pv), "puntos")
    except BaseException as e:   # overpass() acaba con SystemExit si no contesta nadie
        log("Sin tipo de camino:", type(e).__name__, e)
    try:
        pp = []
        for el in overpass(Q_POIS)["elements"]:
            tg = el.get("tags", {}); tp = tipo_poi(tg)
            if not tp: continue
            c = el.get("center") or el
            if "lat" not in c: continue
            nm = (tg.get("name") or tg.get("name:es") or tg.get("name:eu") or "").strip()
            pp.append((c["lat"], c["lon"], (tp, nm, tg.get("ele", ""))))
        POIS = Rejilla(pp, 0.002) if pp else None
        log("Puntos de interés:", len(pp))
    except BaseException as e:
        log("Sin puntos de interés:", type(e).__name__, e)


def composicion(lin):
    """% de senda, pista y asfalto y la SAC más alta (con al menos 150 m). None si se reconoce menos del 70 %."""
    if not VIAS: return None, 0
    m = muestrear(lin, paso=0.025); c = collections.Counter(); sacs = collections.Counter()
    for p in m:
        best, bd = None, 0.015
        for it in VIAS.cerca(p, 1):
            d = km(p, it)
            if d < bd: bd, best = d, it[2]
        if best: c[best[0]] += 1; sacs[best[1]] += 1
    tot = sum(c.values())
    if tot < 0.7 * len(m): return None, 0
    pct = [round(100 * c[k] / tot) for k in "spa"]
    pct[pct.index(max(pct))] += 100 - sum(pct)
    sac = max([k for k, v in sacs.items() if k and v * 0.025 >= 0.15] or [0])
    return pct, sac


DIST_POI = {"cima": 0.15, "collado": 0.08, "mirador": 0.1, "historia": 0.1, "cascada": 0.1}
NOM_POI = {"cima": "Cima", "collado": "Collado", "fuente": "Fuente", "agua": "Agua potable", "refugio": "Refugio",
           "mirador": "Mirador", "cueva": "Cueva", "cascada": "Cascada", "historia": "Patrimonio"}


def puntos_interes(lin):
    """Puntos de interés a pocos metros del camino, en orden, con el km donde están."""
    if not POIS: return []
    m = muestrear(lin, paso=0.025); vistos = {}
    for k, p in enumerate(m):
        for it in POIS.cerca(p, 1):
            tp, nm, ele = it[2]; d = km(p, it)
            if d > DIST_POI.get(tp, 0.06): continue
            key = (tp, nm or f"{it[0]:.4f},{it[1]:.4f}")
            if key not in vistos or d < vistos[key][0]: vistos[key] = (d, k * 0.025, tp, nm, it[0], it[1], ele)
    out = sorted(vistos.values(), key=lambda v: v[1])
    # del mismo tipo y muy juntos (p. ej. cinco dólmenes del mismo collado o tres fuentes en 100 m): se queda uno
    res = []
    for d, kmx, tp, nm, la, lo, ele in out:
        if any(r[1] == tp and abs(r[0] - kmx) < 0.3 for r in res): continue
        res.append([round(kmx, 1), tp, nm or NOM_POI[tp], round(la, 5), round(lo, 5)])
    return res[:30]


# ------------------------------------------------------------------ 2. IDENA (desde web/monte.js)
MON = carga_js("web/monte.js")
idena = []
for capa, tipo in (("DOTACI_Lin_GR1", "GR"), ("DOTACI_Lin_GR12", "GR"), ("DOTACI_Lin_GR321", "GR"), ("CAMINO_ETAPAS", "Camino de Santiago"),
                   ("DOTACI_Lin_VVBidasoa", "Vía verde"), ("DOTACI_Lin_VVVascoNav", "Vía verde"), ("DOTACI_Lin_VVIrati", "Vía verde"),
                   ("DOTACI_Lin_VVPlazaola", "Vía verde"), ("DOTACI_Lin_VVTarazoni", "Vía verde")):
    for f in (MON.get(capa) or {}).get("f", []):
        a = f["a"]; rs = [r for r in f.get("r", []) if len(r) >= 2]
        if not rs: continue
        lin, circ = coser(rs) if len(rs) > 1 else (rs[0], km(rs[0][0], rs[0][-1]) < 0.3)
        if not lin or largo(lin) < 1: continue
        n = re.sub(r"^GR \d+\. ", "", a.get("TRAMO") or a.get("NOMBRE") or capa)
        if tipo == "Vía verde": n = a.get("NOMBRE") or n
        idena.append({"fuente": "idena", "capa": capa, "n": n, "ref": a.get("IDRUTA", ""), "tipo": tipo, "lin": lin, "circ": circ,
                      "desde": a.get("LUGARINI", ""), "hasta": a.get("LUGARFIN", ""), "txt": a.get("DESCRIPCIO", ""),
                      "web": a.get("URL", ""), "pf0": None})


def gpx_pts(txt):  # puntos [lat, lon] del track (o de la ruta), con lat y lon en cualquier orden
    for tag in ("trkpt", "rtept"):
        pts = []
        for m in re.finditer(r"<(?:\w+:)?%s\b([^>]*)>" % tag, txt):
            la = re.search(r"lat\s*=\s*[\"']([-\d.]+)", m.group(1)); lo = re.search(r"lon\s*=\s*[\"']([-\d.]+)", m.group(1))
            if la and lo: pts.append([float(la.group(1)), float(lo.group(1))])
        if len(pts) >= 2: return pts
    return []


# Si el servidor del Gobierno no contesta (pasa a menudo), se usa la línea que se bajó la vez anterior
# (rutas/rutas.json guarda la dirección del GPX en «gpx_oficial»). Así no se pierden rutas por un mal día.
try:
    ANTES = {r["gpx_oficial"]: r["lin"] for r in json.load(open("rutas/rutas.json", encoding="utf-8"))["rutas"] if r.get("gpx_oficial")}
except Exception:
    ANTES = {}
de_antes = []
# Senderos recomendados: se vuelve a pedir su GPX (con más paciencia que en monte.py)
sin_gpx = []; fallos = collections.Counter()   # fallos seguidos por servidor: a los 5 se deja de intentar
for f in (MON.get("PATRIM_Sym_Senderismo") or {}).get("f", []):
    a = f["a"]; u = a.get("DESCARGA", ""); pts = []; host = urllib.parse.urlparse(u).netloc
    if re.search(r"\.gpx$", u, re.I) and not PRUEBA and fallos[host] < 5:
        for intento in range(2):
            try:
                pts = gpx_pts(urllib.request.urlopen(urllib.request.Request(u, headers=UA), timeout=30).read().decode("utf-8", "replace"))
                fallos[host] = 0; break
            except Exception as e:
                log("GPX falló", intento + 1, u, e); time.sleep(3)
        else: fallos[host] += 1
    if (len(pts) < 2 or largo(pts) < 1) and ANTES.get(u): pts = ANTES[u]; de_antes.append(a.get("NOMBRE", ""))
    if len(pts) < 2 or largo(pts) < 1: sin_gpx.append(a.get("NOMBRE", "")); continue
    idena.append({"fuente": "idena", "capa": "PATRIM_Sym_Senderismo", "n": a.get("NOMBRE", ""), "ref": "", "tipo": "Local",
                  "lin": pts, "circ": km(pts[0], pts[-1]) < 0.3, "desde": "", "hasta": "", "txt": "", "destaca": a.get("DESCRIPCIO", ""),
                  "web": a.get("URL", ""), "gpx": u})
log("Rutas de IDENA con línea:", len(idena), "· senderos sin GPX:", len(sin_gpx), "· con la línea de la vez anterior:", len(de_antes))

# ------------------------------------------------------------------ 2b. senderos señalizados oficiales (28 dic. 2026)
# rutas/senderos_idena.json (lo baja tools/senderos.py): cada GR, GRT, PR-NA y SL-NA del Gobierno de Navarra.
# Aquí se añaden SOLO los que no están ya, para no repetir:
#  - PR y SL: si OpenStreetMap ya trae uno con el mismo número, no se toca. De cada uno se coge el recorrido
#    principal (el más largo), no los enlaces ni las variantes cortas.
#  - GR y GRT: cada etapa de 3 km o más que vaya sobre todo por Navarra y cuya mitad, al menos, sea camino nuevo.
#  - GR 322: el de OpenStreetMap está incompleto, así que se cambia entero por las etapas oficiales.
CAMBIA_OSM = {"GR322"}
NO_USAR = {"GRT13"}       # el trazado viene en cientos de trozos con variantes: no sale una línea fiable
ENTERAS = {"GRT12": ("Belagua", "Sainte-Engrâce (Francia)")}   # dos tramos (Belagua – collado de Eraize – Santa Engracia) que se unen en una sola ruta
NOM_OF = {"PRNA201": "Subida a San Donato", "PRNA208": "Fitero – Atalaya de Olmiguete", "SLNA70": "Ermita de Idoia / Idoiako baseliza",
          "GRMalerreka": "Vuelta a Malerreka / Malerreka ibilbide zirkularra", "GRT12": "Belagua – Col de Eraize – Sainte-Engrâce"}


def num_ref(t):   # «SL-NA 54C · …» → «SLNA54»
    m = re.match(r"\s*(GRT|GR|PR|SL)[\s.\-]*(NA)?[\s.\-]*0*(\d+)", (t or "").upper())
    return (m.group(1) + ("NA" if m.group(1) in ("PR", "SL") else "") + m.group(3)) if m else ""


def linea_oficial(rs):
    """Las líneas oficiales ya vienen en orden. Si hay varias, vale la principal si es casi todo; si no, se cosen."""
    g = max(rs, key=largo)
    if largo(g) >= 0.8 * sum(largo(r) for r in rs): return g, km(g[0], g[-1]) < 0.3
    lin, circ = coser(rs)
    return lin, bool(circ or lin and km(lin[0], lin[-1]) < 0.3 and largo(lin) > 1)


def nombre_etapa(capa, t, a):
    """«GR 324. Etapa 1 Pikatua - Ezcároz / Ezkaroze» → «Etapa 1. Pikatua – Ezcároz / Ezkaroze»."""
    ini, fin = a.get("LUGARINI", "").strip(), a.get("LUGARFIN", "").strip()
    e = re.search(r"etapa\s+([A-Z]?\.?\d+)", t, re.I); v = re.match(r"\s*(GRT?)\s*(\d+)(\.\d+|\s*D\.?(?:\s*Etapa)?\s*\d+)", t, re.I)
    if v:   # variantes (GR 15.3) y enlaces (GR 20 D. Etapa 2)
        cod = re.sub(r"\s*D\.?(?:\s*Etapa)?\s*(\d+)", r" D.\1", v.group(3), flags=re.I)
        return f"{v.group(1).upper()} {v.group(2)}{cod} · {ini} – {fin}" if ini and fin else t
    if "variante" in t.lower() and ini and fin: return f"Variante {ini} – {fin}"
    return f"Etapa {e.group(1)}. {ini} – {fin}" if e and ini and fin else (f"{ini} – {fin}" if ini and fin else t)


def oficiales(capas, hay):
    """Senderos oficiales que faltan en «hay» (lista de rutas con lin, ref y n)."""
    nums = {num_ref(r.get("ref")) for r in hay} | {num_ref(r["n"]) for r in hay}
    pts = [p for r in hay if GRUPO[r["tipo"]] != "Senderos y paseos" for p in muestrear(r["lin"], paso=0.1)]
    rej = Rejilla([(p[0], p[1], p) for p in pts], 0.002); out = []
    for capa, L in capas.items():
        if capa in NO_USAR: continue
        gr = capa.startswith("GR"); nom = NOM_OF.get(capa, L["n"]); fs = [(f["a"], *linea_oficial(f["r"])) for f in L["f"]]
        fs = [x for x in fs if x[1]]
        if capa in ENTERAS:
            lin, circ = coser([x[1] for x in fs])
            if lin and not en_navarra(lin[0]) and pueblo_cerca(lin[-1])[1] < pueblo_cerca(lin[0])[1]: lin = lin[::-1]
            elegidos = [(fs[0][0], lin, circ, nom)] if lin else []
        elif not gr or capa == "GRMalerreka":
            if num_ref(capa) and num_ref(capa) in nums: continue
            a, lin, circ = max(fs, key=lambda x: largo(x[1]))
            elegidos = [(a, lin, circ, nom)] if largo(lin) >= 0.6 else []
        else:
            elegidos = []
            for a, lin, circ in fs:
                m = muestrear(lin, paso=0.1); na = [p for p in m if en_navarra(p)]
                if largo(lin) < 3 or len(na) < 0.5 * len(m): continue
                ya = sum(1 for p in na if any(km(p, q[2]) < 0.12 for q in rej.cerca(p, 1))) / len(na)
                if ya > 0.5 and capa not in CAMBIA_OSM: continue
                elegidos.append((a, lin, circ, nombre_etapa(capa, a.get("TRAMO", ""), a)))
        for k, (a, lin, circ, n) in enumerate(elegidos, 1):
            n = re.sub(r"\s+", " ", n).strip()
            if capa.startswith("GRT") and capa not in ENTERAS: n = f"{L['ref']} · {n}" if num_ref(n) != num_ref(L["ref"]) else n
            out.append({"fuente": "idena", "capa": capa, "id": f"s{capa}" + (f"e{k}" if len(elegidos) > 1 else ""), "n": n,
                        "ref": L["ref"], "tipo": "GRT" if capa.startswith("GRT") else "GR" if gr else capa[:2], "lin": lin, "circ": circ,
                        "desde": ENTERAS[capa][0] if capa in ENTERAS else a.get("LUGARINI", ""), "hasta": ENTERAS[capa][1] if capa in ENTERAS else a.get("LUGARFIN", ""),
                        "txt": "", "web": a.get("URL", ""), "lugar": a.get("LUGARINI", "") if circ else ""})
    return out


def balcon_buitres(capas, osm):
    """SL-NA 138, Balcón de los Buitres (30 dic. 2026). IDENA solo publica la variante corta (SL-NA 138.1, 2,4 km). La vuelta
    completa se monta con tramos publicados: salida y regreso (IDENA), vuelta por arriba (OSM 11948370) y enlace (PR-NA 210).
    El ramal de ida y vuelta que dibuja la federación no está en los datos libres: no se inventa. Si algo no encaja, None."""
    o = next((r["lin"] for r in osm if r.get("osm") == 11948370), None)
    if not o or "SLNA138" not in capas or "PRNA210" not in capas: return None
    c = capas["SLNA138"]["f"][0]["r"][0]; p = max((f["r"][0] for f in capas["PRNA210"]["f"]), key=largo)
    cer = lambda L, q, a=0, b=None: min(range(a, b or len(L)), key=lambda i: km(L[i], q))
    i = min(range(len(o)), key=lambda k: o[k][0]); m = len(c) // 2      # punto más al sur de OSM: ahí se separan las dos vueltas
    j1, j2 = cer(c, o[i], 0, m), cer(c, o[0], m); a, b = cer(p, o[-1]), cer(p, c[j2])
    T = [c[:j1 + 1], o[i:], p[a:b + 1] if a <= b else p[b:a + 1][::-1], c[j2:]]
    lin = [list(q[:2]) for t in T for q in t]
    if any(km(x[-1], y[0]) > 0.05 for x, y in zip(T, T[1:])) or not 3.3 < largo(lin) < 4.1: return None
    return {"fuente": "idena", "capa": "SLNA138", "id": "sSLNA138", "n": "Balcón de los Buitres / Saien balkoia", "ref": "SL-NA 138", "tipo": "SL",
            "lin": lin, "circ": True, "desde": "", "hasta": "", "lugar": "Irurtzun", "osm": 11948370, "web": "https://senderos.nafarmendi.org/ruta/ver/10446",
            "txt": "Pasa por el túnel del Plazaola, en la carretera NA-1300, que tiene semáforo. La federación le da 4,9 km: en su mapa hay "
                   "además un ramal de ida y vuelta que aquí no está dibujado"}


# Ficha de cada sendero en el buscador de la Federación Navarra de Deportes de Montaña y Escalada (comprobado el 30 dic. 2026).
# Solo hacen falta los que vienen de OpenStreetMap: los de IDENA ya traen su enlace.
FED = {"PR-NA133": 10724, "SL-NA12": 130, "SL-NA54C": 10585, "SL-NA72": 239, "SL-NA78": 10497, "SL-NA79": 10519, "SL-NA131": 257,
       "SL-NA137": 10541, "SL-NA140": 265, "SL-NA172": 251}
FED_GR = {"GR1", "GR11", "GR12", "GR20", "GR220", "GR225", "GR321", "GR322", "GR323", "GR324",
          "GRT3", "GRT5", "GRT7", "GRT8", "GRT9", "GRT10", "GRT12"}


def web_federacion(r):
    w = r.get("web") or ""; m = re.search(r"nafarmendi\.org/(?:detalle\.aspx\?i=|ruta/ver/)(\d+)", w)
    if m: return "https://senderos.nafarmendi.org/ruta/ver/" + m.group(1)
    k = FED.get((r["ref"] or "").upper().replace(" ", "")); g = num_ref(r["ref"])
    if k: return f"https://senderos.nafarmendi.org/ruta/ver/{k}"
    if g in FED_GR and not w:   # los GR, por etapas: a la lista de ese GR en el buscador, si la ruta va sobre todo por Navarra
        mu = muestrear(r["lin"], paso=0.5)
        if sum(1 for q in mu if en_navarra(q)) >= 0.5 * len(mu):
            return "https://senderos.nafarmendi.org/buscador?txtMatricula=" + re.sub(r"(\D+)(\d+)", r"\1+\2", g)
    return w


ofic = []
try:
    CAP_OF = json.load(open("rutas/senderos_idena.json", encoding="utf-8"))["capas"]
    buitres = balcon_buitres(CAP_OF, osm)
    if buitres: osm = [r for r in osm if r.get("osm") not in (11948370, 21153028)]
    osm = [r for r in osm if num_ref(r["ref"]) not in CAMBIA_OSM or not (CAP_OF.get(num_ref(r["ref"])) or {}).get("f")]
    ofic = oficiales(CAP_OF, osm + idena)
    if buitres:
        for r in ofic:
            if r["capa"] == "SLNA138": r.update(id="sSLNA138v1", ref="SL-NA 138.1", n="Balcón de los Buitres, variante corta", lugar="Irurtzun", web=buitres["web"])
        ofic.append(buitres)
    log("Balcón de los Buitres:", "vuelta completa" if buitres else "no encaja, se queda como estaba")
    idena += ofic
except Exception as e:   # sin el archivo, las rutas salen como antes
    log("Sin senderos oficiales:", type(e).__name__, e)
log("Senderos oficiales añadidos:", len(ofic))


# ------------------------------------------------------------------ 3. rutas largas: etapas
def trozo(lin, d0, d1):
    """El trozo de la línea ORIGINAL entre los km d0 y d1, con todos sus puntos (30 dic. 2026: antes se devolvían los
    puntos de muestreo, uno cada 250 o 500 m, y las etapas atajaban las curvas)."""
    d = acum(lin); out = []
    def en(x):
        for k in range(1, len(d)):
            if d[k] >= x:
                q = (x - d[k - 1]) / (d[k] - d[k - 1]) if d[k] > d[k - 1] else 0
                a, b = lin[k - 1], lin[k]; return [a[0] + (b[0] - a[0]) * q, a[1] + (b[1] - a[1]) * q]
        return list(lin[-1][:2])
    out.append(en(d0)); out += [list(p[:2]) for p, x in zip(lin, d) if d0 + 1e-6 < x < d1 - 1e-6]; out.append(en(d1))
    return out


def recortar_navarra(lin):
    """Se queda con el trozo más largo que va por Navarra (admite salidas de menos de 2 km)."""
    m = muestrear(lin, paso=0.5); dentro = [en_navarra(p) for p in m] + [False] * 6
    mejor, ini, fin, fuera = (0, -1), None, None, 0
    for i, d in enumerate(dentro):
        if d:
            if ini is None: ini = i
            fin = i; fuera = 0
        elif ini is not None:
            fuera += 1
            if fuera > 4:
                if fin - ini > mejor[1] - mejor[0]: mejor = (ini, fin)
                ini = None
    if mejor[1] <= mejor[0]: return None
    paso = largo(lin) / (len(m) - 1); return trozo(lin, mejor[0] * paso, mejor[1] * paso)


def partir(lin, objetivo=20, mini=12, maxi=28):
    """Parte una línea larga en etapas que acaban en un pueblo (a menos de 1 km del camino)."""
    m = muestrear(lin, paso=0.25); T = largo(lin); d = [T * k / (len(m) - 1) for k in range(len(m))]; cortes, i0 = [0.0], 0
    while d[-1] - d[i0] > maxi:
        cand = [i for i in range(i0, len(m)) if mini <= d[i] - d[i0] <= maxi and pueblo_cerca(m[i])[1] < 1.0]
        i1 = (min(cand, key=lambda i: abs(d[i] - d[i0] - objetivo)) if cand
              else min(range(i0, len(m)), key=lambda i: abs(d[i] - d[i0] - objetivo)))
        cortes.append(d[i1]); i0 = i1
    cortes.append(T)
    if len(cortes) > 2 and cortes[-1] - cortes[-2] < 6: cortes.pop(-2)
    return [trozo(lin, a, b) for a, b in zip(cortes, cortes[1:])]


refs = collections.defaultdict(list)
for r in osm:
    if r["ref"]: refs[r["ref"].upper().replace(" ", "")].append(largo(r["lin"]))
todas = []
for r in osm + idena:
    L = largo(r["lin"])
    if L <= 40 or r["fuente"] == "idena" or r["tipo"] not in ("GR", "GRT", "Gran recorrido", "Camino de Santiago"):
        todas.append(r); continue
    k = r["ref"].upper().replace(" ", "")
    if k and sum(1 for x in refs[k] if x < L * 0.8) >= 2: continue   # OSM ya tiene sus etapas sueltas: fuera la entera
    rec = recortar_navarra(r["lin"])
    if not rec or largo(rec) < 3: continue
    trozos = partir(rec) if largo(rec) > 30 else [rec]
    base = r["n"] or r["ref"] or "Gran recorrido"
    for i, t in enumerate(trozos, 1):
        a, b = nombre_corto(pueblo_cerca(t[0])[0]["n"]), nombre_corto(pueblo_cerca(t[-1])[0]["n"])
        e = dict(r, lin=t, circ=False, desde=a, hasta=b, etapa=i, pf0=None)
        e["n"] = f"{base} · etapa {i}: {a} – {b}" if len(trozos) > 1 else f"{base} (Navarra): {a} – {b}"
        todas.append(e)
log("Rutas tras partir las largas:", len(todas))

# ------------------------------------------------------------------ 4. repetidas
for r in todas:
    r["m"] = muestrear(r["lin"], paso=0.1); r["km"] = largo(r["lin"])
    r["rej"] = Rejilla([(p[0], p[1], p) for p in r["m"]], 0.002)
    la = [p[0] for p in r["m"]]; lo = [p[1] for p in r["m"]]; r["bb"] = (min(la), max(la), min(lo), max(lo))


def solape(a, b):  # parte de la ruta «a» que va a menos de 120 m de la ruta «b»
    n = sum(1 for p in a["m"] if any(km(p, q[2]) < 0.12 for q in b["rej"].cerca(p, 1)))
    return n / len(a["m"])


def prioridad(r):
    return (r["fuente"] == "idena", bool(r["ref"]), bool(r["n"]), bool(r["txt"]), r["km"])


fuera, repes = set(), []
orden = sorted(range(len(todas)), key=lambda i: prioridad(todas[i]), reverse=True)
for x, i in enumerate(orden):
    if i in fuera: continue
    A = todas[i]
    for j in orden[x + 1:]:
        if j in fuera: continue
        B = todas[j]
        if (A["bb"][0] > B["bb"][1] + .01 or B["bb"][0] > A["bb"][1] + .01
                or A["bb"][2] > B["bb"][3] + .01 or B["bb"][2] > A["bb"][3] + .01): continue
        if not (0.6 < A["km"] / B["km"] < 1.6): continue
        if solape(A, B) > 0.7 and solape(B, A) > 0.7:
            fuera.add(j); repes.append((A["n"], A["fuente"], B["n"], B["fuente"]))
            if not A["txt"] and B["txt"]: A["txt"] = B["txt"]
            if not A["ref"] and B["ref"] and A["tipo"] == B["tipo"]: A["ref"] = B["ref"]
            if B["fuente"] == "osm" and not A.get("osm"): A["osm"] = B.get("osm")
finales = [r for i, r in enumerate(todas) if i not in fuera
           and not (GRUPO[r["tipo"]] == "Grandes travesías" and r["km"] < 3)]   # enlaces y variantes cortas de los GR
log("Repetidas quitadas:", len(repes), "· quedan:", len(finales))

# ------------------------------------------------------------------ 5. ficha de cada ruta
salida = []
for n_, r in enumerate(finales, 1):
    lin = r["lin"]
    try:
        pf, up, dn, psub, pbaj = ficha_alturas(lin, r.get("pf0"))
    except Exception as e:
        log("sin alturas:", r["n"], e); continue
    if n_ % 25 == 0: log("fichas", n_, "/", len(finales))
    hue, da = [], 0.0   # huecos de más de 100 m tapados con una recta: [km donde empieza, km que mide]
    for a, b in zip(lin, lin[1:]):
        q = km(a, b)
        if q > 0.1 and frozenset((tuple(a[:2]), tuple(b[:2]))) in COSIDOS: hue.append([round(da, 1), round(q, 2)])
        da += q
    kms = r["km"]; horas = tiempo_din(kms, up, dn); mx, mn = max(pf), min(pf)
    comp, sac = composicion(lin); wp = puntos_interes(lin)
    for w in wp:   # altitud de cada punto de interés con el mismo modelo del terreno
        e = ign_altura(w[3], w[4]); w.append(round(e) if e is not None else "")
    p0, d0 = pueblo_cerca(lin[0]); p1, d1 = pueblo_cerca(lin[-1])
    # pueblos por los que pasa, en orden (a menos de 500 m del camino), sin el de salida ni el de llegada
    vistos, paso_por = {p0["n"], p1["n"]}, []
    for p in muestrear(lin, paso=0.25):
        b, d = pueblo_cerca(p)
        if d < 0.5 and b["n"] not in vistos: vistos.add(b["n"]); paso_por.append(nombre_corto(b["n"]))
    ini, fin = nombre_corto(p0["n"]), nombre_corto(p1["n"])
    sal = f"de {r['desde']}" if r["desde"] else (f"de {ini}" if d0 < 1.5 else f"cerca de {ini}")
    lle = f"a {r['hasta']}" if r["hasta"] else (f"a {fin}" if d1 < 1.5 else f"cerca de {fin}")
    if r["circ"] and r.get("lugar"): t = f"Ruta circular con salida y llegada en {r['lugar']} ({pf[0]} m)."
    elif r["circ"]: t = f"Ruta circular con salida y llegada {'en ' + ini if d0 < 1.5 else 'cerca de ' + ini} ({pf[0]} m)."
    else: t = f"Sale {sal} ({pf[0]} m) y llega {lle} ({pf[-1]} m)."
    if paso_por:
        pp = paso_por[:7]; t += " Pasa por " + (pp[0] if len(pp) == 1 else ", ".join(pp[:-1]) + " y " + pp[-1]) + "."
    coma = lambda x: f"{x:.1f}".replace(".", ",")
    k = pf.index(mx)
    if k <= 3: t += f" El punto más alto ({mx} m) es la salida."
    elif k >= len(pf) - 4 and not r["circ"]: t += f" El punto más alto ({mx} m) es la llegada."
    else: t += f" Punto más alto: {mx} m, hacia el km {coma(kms * k / (len(pf) - 1))}."
    t += f" Sube {up} m y baja {dn} m en {coma(kms)} km."
    if r["txt"] and r["txt"].lower() not in t.lower(): t += " " + r["txt"].rstrip(".") + "."
    nombre = r["n"] or (f"{r['ref']}: {ini} – {fin}" if r["ref"] else (f"Circular desde {ini}" if r["circ"] else f"{ini} – {fin}"))
    if r["ref"] and r["ref"].upper().replace(" ", "") not in nombre.upper().replace(" ", "") and r["tipo"] in ("GR", "GRT", "PR", "SL"):
        nombre = f"{r['ref']} · {nombre}"
    fuentes = ["© Gobierno de Navarra · IDENA (CC BY 4.0)"] if r["fuente"] == "idena" else []
    if r.get("osm"): fuentes.append("© colaboradores de OpenStreetMap (ODbL)")
    salida.append({
        "id": r["id"] if r.get("id") else (f"o{r['osm']}" if r["fuente"] == "osm" else f"i{n_}") + (f"e{r['etapa']}" if r.get("etapa") else ""),
        "n": nombre, "ref": r["ref"], "tipo": r["tipo"], "grupo": GRUPO[r["tipo"]], "zona": zona_de(lin[0]),
        "pueblo": ini, "muni": MUNIS.get(p0["m"], {}).get("n", ""), "fin": fin,
        "km": round(kms, 1), "up": up, "dn": dn, "mx": mx, "mn": mn, "circ": 1 if r["circ"] else 0,
        "h": round(horas, 1), "mide": mide_esfuerzo(horas), "dif": dificultad(horas, up, mx, sac), "pasa": paso_por[:12], "desc": t,
        "hue": hue, "ps": psub, "pb": pbaj, "comp": comp or "", "sac": sac or "", "wp": wp,
        "destaca": r.get("destaca", ""), "web": web_federacion(r), "osm": r.get("osm") or "", "gpx_oficial": r.get("gpx", ""), "fuente": fuentes,
        "lin": [[round(p[0], 5), round(p[1], 5)] for p in simplificar(lin, 0.00008)], "pf": pf,
    })
salida.sort(key=lambda x: (x["grupo"], x["zona"], x["n"]))
json.dump({"t": time.strftime("%Y-%m-%d"), "rutas": salida}, open("rutas/rutas.json", "w", encoding="utf-8"),
          ensure_ascii=False, separators=(",", ":"))
# Para la app: web/rutas.js (se carga solo al abrir Escapadas). Sin los campos que la pantalla no usa.
app = [{k: v for k, v in r.items() if k not in ("gpx_oficial",) and v not in ("", [], None)} for r in salida]
if not PRUEBA:
    open("web/rutas.js", "w", encoding="utf-8").write(
        "// Rutas de Navarra para Escapadas: © colaboradores de OpenStreetMap (ODbL) y © Gobierno de Navarra · IDENA (CC BY 4.0);"
        " alturas: MDT05 del IGN (CC BY 4.0) y Copernicus DEM GLO-30 donde no llega. Generado por tools/rutas.py\nwindow.RUTAS=" + json.dumps({"t": time.strftime("%Y-%m-%d"), "rutas": app},
        ensure_ascii=False, separators=(",", ":")) + ";\n")

# ------------------------------------------------------------------ 6. resumen
C = collections.Counter; L = []
L.append(f"RUTAS DE NAVARRA PARA ESCAPADAS ({time.strftime('%Y-%m-%d')})")
L.append(f"Total: {len(salida)} rutas · OSM recibidas {len(pie)} · IDENA {len(idena)} · repetidas quitadas {len(repes)}")
L.append(f"Rutas de OSM descartadas: {dict(descartes)}")
L.append(f"Senderos de IDENA sin GPX descargable ({len(sin_gpx)}): " + "; ".join(sin_gpx))
L.append(f"Senderos de IDENA con la línea de la vez anterior (el servidor no contestó) ({len(de_antes)}): " + "; ".join(de_antes))
L.append(f"Senderos oficiales añadidos ({len(ofic)}): " + "; ".join(f"{r['ref']} {r['n']}" for r in ofic))
L.append(f"Alturas: {dict(FUENTE_Z)} (ign5 = MDT de 5 m del IGN, cop30 = Copernicus 30 m, om = Open-Meteo)")
L.append(f"Con tipo de camino: {sum(1 for r in salida if r['comp'])} · con puntos de interés: {sum(1 for r in salida if r['wp'])} · puntos de interés en total: {sum(len(r['wp']) for r in salida)}")


def bloque(t, c):
    L.append(f"\n## {t}")
    for k, v in c.most_common(): L.append(f"- {k}: {v}")


bloque("Por grupo", C(r["grupo"] for r in salida))
bloque("Por tipo", C(r["tipo"] for r in salida))
bloque("Por zona", C(r["zona"] for r in salida))
bloque("Por dificultad (estimada)", C(r["dif"] for r in salida))
bloque("Por distancia", C("menos de 5 km" if r["km"] < 5 else "5-10 km" if r["km"] < 10 else "10-20 km" if r["km"] < 20
                          else "20-30 km" if r["km"] < 30 else "más de 30 km" for r in salida))
bloque("Esfuerzo MIDE (1-5)", C(r["mide"] for r in salida))
bloque("Escala SAC más alta", C(f"T{r['sac']}" if r["sac"] else "sin dato" for r in salida))
bloque("Circular o lineal", C("circular" if r["circ"] else "lineal" for r in salida))
L.append(f"\nTamaño de rutas.json: {os.path.getsize('rutas/rutas.json') // 1024} KB")
L.append("\n## Repetidas quitadas (se queda · se quita)")
for a, fa, b, fb in repes: L.append(f"- {a} [{fa}] · {b} [{fb}]")
L.append("\n## Lista (grupo · zona · nombre · km · desnivel + · dificultad · sale de)")
for r in salida: L.append(f"- {r['grupo']} · {r['zona']} · {r['n']} · {r['km']} km · +{r['up']} m · {r['dif']} · MIDE {r['mide']} · máx. {r['ps'][0]} % · {r['pueblo']}"
                         + (f" · senda/pista/asfalto {r['comp']}" if r['comp'] else "") + (f" · {len(r['wp'])} puntos" if r['wp'] else ""))
open("rutas/rutas_info.txt", "w", encoding="utf-8").write("\n".join(L) + "\n")
print("\n".join(L[:45]))
