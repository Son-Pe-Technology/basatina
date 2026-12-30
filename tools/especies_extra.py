"""
Flora y fauna: datos que completan web/especies.js (30 dic. 2026, Pedro) -> web/flora-extra.js (lo que usa la app), tools/especies_extra.json y tools/especies_extra_info.txt
  v    lo que ve LA GENTE cada mes en Navarra (iNaturalist, eBird y Observation.org, a través de GBIF). especies.js cuenta también
       anillamientos, trampeos y estudios, y ponía el escribano palustre o el ratón moruno como lo más visto.
  inv  especies del Catálogo español de especies exóticas invasoras (RD 630/2013)
  pro  protección: «E» en peligro de extinción, «V» vulnerable (Catálogo Español de Especies Amenazadas)
  fos  las que en Navarra solo constan como fósil: no son fauna de hoy
  n    nombres repasados a mano (tools/especies_nombres.json y tools/especies_euskera.json) de las que solo tenían el científico
inv y pro salen de EIDOS, la base oficial del Ministerio (iepnb.gob.es). Se preguntan una vez al año (se guardan en «vis»).
"""
import json, re, time, urllib.parse, urllib.request, urllib.error, concurrent.futures as cf, collections
UA = {"User-Agent": "BasatiNA/1.0 (https://basatina.es; participa@basatina.es)", "Accept": "application/json"}
SAL = "tools/especies_extra.json"; INFO = []
GENTE = ["50c9509d-22c7-4a22-a47d-8c48425ef4a7", "4fa7b334-ce0d-4e88-aaae-2e0c138d049e", "8a863029-f435-446a-821e-275f4f641165"]

def get(u, n=4):
    for i in range(n):
        try:
            with urllib.request.urlopen(urllib.request.Request(u, headers=UA), timeout=90) as r: return json.load(r)
        except urllib.error.HTTPError as e:
            if e.code in (400, 404): return []
            time.sleep(10 * (i + 1))
        except Exception: time.sleep(5 * (i + 1))
    return None

t = open("web/especies.js", encoding="utf-8").read(); E = json.loads(t[t.index('{"t"'):t.rindex("}") + 1])["e"]
try: V = json.load(open(SAL, encoding="utf-8"))
except Exception: V = {}
hoy = time.strftime("%Y-%m-%d")

# 1) lo que ve la gente, por meses
v = collections.defaultdict(lambda: [0] * 12); mal = 0
for m in range(12):
    for off in range(0, 12000, 1000):
        j = get("https://api.gbif.org/v1/occurrence/search?" + urllib.parse.urlencode([("gadmGid", "ESP.9_1"), ("limit", 0), ("month", m + 1), ("facet", "speciesKey"),
                ("facetLimit", 1000), ("facetOffset", off), ("occurrenceStatus", "PRESENT")] + [("datasetKey", d) for d in GENTE]))
        if not j: mal += 1; break
        c = (j.get("facets") or [{}])[0].get("counts", [])
        for x in c: v[x["name"]][m] = int(x["count"])
        if len(c) < 1000: break
        time.sleep(.5)
mias = {str(o["k"]) for o in E}
v = {k: x for k, x in v.items() if k in mias}
INFO.append("Vistas por la gente: %d de %d especies · meses fallidos: %d" % (len(v), len(E), mal))
if mal: v = V.get("v") or v

# 1b) fósiles y colecciones antiguas
fos = {}
for off in range(0, 5000, 1000):
    j = get("https://api.gbif.org/v1/occurrence/search?gadmGid=ESP.9_1&limit=0&basisOfRecord=FOSSIL_SPECIMEN&facet=speciesKey&facetLimit=1000&facetOffset=%d" % off)
    c = ((j or {}).get("facets") or [{}])[0].get("counts", [])
    for x in c: fos[x["name"]] = int(x["count"])
    if len(c) < 1000: break
C = {str(o["k"]): o for o in E}
fosil = sorted(k for k, n in fos.items() if k in C and n >= C[k]["c"] * .9 and k not in v)
fosil += [k for k, o in C.items() if o["s"] == "Chelydropsis apellanizi"]     # tortuga del Mioceno, dada de alta en GBIF como si no fuera fósil
INFO += ["FOSIL %s · %s · %d de %d%s" % (C[k]["s"], C[k]["n"], n, C[k]["c"], " -> fuera" if k in fosil else "") for k, n in fos.items() if k in C]

# 2) situación legal
LEG = V.get("leg") or {}
def legal(o):
    k = str(o["k"]); g = LEG.get(k)
    if g and g.get("f", "") > "%d%s" % (int(hoy[:4]) - 1, hoy[4:]): return k, g
    if time.time() - INI > TOPE: return k, g
    a = get("https://iepnb.gob.es/api/especie/rpc/obtenertaxonespornombre?_nombretaxon=" + urllib.parse.quote(o["s"]))
    if a is None: return k, g
    a = [x for x in a if x.get("taxonrank") == "Species"] or a
    if not a: return k, {"f": hoy}
    R = {"f": hoy, "o": a[0].get("originid")}; L = []
    for i in {x.get("acceptednameid") or x["taxonid"] for x in a[:2]}:
        b = get("https://iepnb.gob.es/api/especie/rpc/obtenerestadoslegalesportaxonid?_idtaxon=%s" % i)
        if b is None: return k, g
        L += [[x.get("estadolegal") or "", x.get("ambito") or "", x.get("ccaa") or "", x.get("nombre_en_dataset") or "",
               ((x.get("observacionespoblacion") or "") + " " + (x.get("descripcion") or "")).strip()[:160]] for x in b if x.get("idvigente") in (1, None)]
    if L: R["l"] = L
    time.sleep(.15); return k, R
INI = time.time(); TOPE = 75 * 60     # si no da tiempo a todas, el resto se mira en la siguiente pasada
D = sorted([o for o in E if o["k"] and o["tp"] != "Setas"], key=lambda o: (o["g"] not in ("Aves", "Mamíferos", "Peces", "Reptiles", "Anfibios", "Cangrejos"), o["n"] == o["s"], -o["c"]))
with cf.ThreadPoolExecutor(8) as ex:
    for i, (k, r) in enumerate(ex.map(legal, D)):
        if r: LEG[k] = r
        if i % 200 == 0: print(i, len(D), round(time.time() - INI), "s", flush=True)
FUERA = re.compile(r"Canarias|Galicia|balear(?!es)", re.I)
NOPRO = {"Alyssum montanum", "Gentiana angustifolia"}      # la protegida es otra especie o subespecie, que no está en Navarra
# en el catálogo del BOE (repasado entero el 30 dic. 2026, con la Orden TED/1096/2026) están, pero EIDOS no las da con ese nombre
TAMB = {"Mustela vison", "Myocastor coypus"}
N = {str(o["k"]): o for o in E}; cta = collections.Counter(); inv, pro = {}, {}
for k, r in LEG.items():
    if k not in N: continue
    for est, amb, ca, nom, obs in r.get("l", []):
        if amb == "Nacional" or "avarra" in ca: cta[(est, amb, ca)] += 1
        if FUERA.search(obs): continue      # solo vale para otro sitio
        if est.startswith("CEEEI") and "Incluido" in est: inv[k] = [nom, obs, r.get("o")]
        elif est.startswith("CEEA") and amb == "Nacional" and N[k]["s"] not in NOPRO and re.search("peligro|vulnerable", est, re.I):
            x = "E" if "eligro" in est else "V"
            if pro.get(k, ["V"])[0] != "E": pro[k] = [x, nom, obs]
for o in E:
    if o["s"] in TAMB: inv.setdefault(str(o["k"]), [o["s"], "a mano, del BOE", 3])
INFO.append("Con situación legal mirada: %d de %d" % (sum(k in LEG for k in map(lambda o: str(o["k"]), D)), len(D)))
INFO += ["  %s · %s · %s: %d" % (*a, n) for a, n in cta.most_common(60)]
INFO += ["INVASORA %s · %s · origen %s · %s · %s" % (N[k]["s"], N[k]["n"], o, nom, obs) for k, (nom, obs, o) in inv.items()]
INFO += ["PROTEGIDA %s %s · %s · %s · %s" % (x, N[k]["s"], N[k]["n"], nom, obs) for k, (x, nom, obs) in pro.items()]
lee = lambda p: json.load(open(p, encoding="utf-8"))
ES, EU = lee("tools/especies_nombres.json"), lee("tools/especies_euskera.json"); nom = {}
for o in E:
    x = [ES.get(o["s"], "") if o["n"] == o["s"] else "", EU.get(o["s"], "") if not o.get("eu") else ""]
    if o["k"] and any(x) and x[0] != o["s"]: nom[o["k"]] = x
INFO.append("Nombres añadidos: %d en castellano, %d en euskera" % (sum(1 for x in nom.values() if x[0]), sum(1 for x in nom.values() if x[1])))
json.dump({"t": hoy, "v": v, "leg": LEG}, open(SAL, "w", encoding="utf-8"), ensure_ascii=False, separators=(",", ":"), sort_keys=True)
D = {"t": hoy, "v": {int(k): x for k, x in v.items()}, "inv": sorted(int(k) for k in inv if inv[k][2] != 2), "pro": {int(k): x[0] for k, x in pro.items()}, "fos": [int(k) for k in fosil], "n": nom}
open("web/flora-extra.js", "w", encoding="utf-8").write("/* Lo escribe tools/especies_extra.py */\nwindow.FLORA_EXTRA=" + re.sub(r'"(\d+)":', r"\1:", json.dumps(D, ensure_ascii=False, separators=(",", ":"))) + ";\n")
open("tools/especies_extra_info.txt", "w", encoding="utf-8").write("\n".join(INFO) + "\n"); print("\n".join(INFO))
