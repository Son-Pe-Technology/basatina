"""
Fichas de flora, fauna y setas de Navarra para BasatiNA.

  python3 tools/especies.py   -> web/especies.js  y  tools/especies_info.txt

De dónde sale cada dato:
  · Qué especies hay y dónde/cuándo se han visto: GBIF (gbif.org), observaciones con coordenadas dentro de Navarra
    (museos, Gobierno de Navarra, iNaturalist, eBird, Observation.org…). Licencias CC0 / CC BY.
  · Nombre en castellano y euskera: GBIF (nombres comunes) y Wikipedia.
  · Explicación: resumen de Wikipedia en español (CC BY-SA 4.0, con enlace al artículo).
  · Estado de amenaza: Lista Roja de la UICN (vía GBIF).
  · Las fichas revisadas a mano de web/naturaleza-catalogo.js se añaden encima.
Las zonas se cuentan con 7 recuadros aproximados de Navarra (montaña atlántica, Pirineo, Sakana, Cuenca, Tierra Estella, Zona Media, Ribera).

Lo ejecuta GitHub Actions  (.github/workflows/especies.yml) una vez al mes.
"""
import sys; sys.path.insert(0, "tools")
import json, re, time, unicodedata, urllib.request, urllib.parse, concurrent.futures as cf, os

UA = {"User-Agent": "BasatiNA/1.0 (app gratuita sobre Navarra; +https://github.com/Son-Pe-Technology/basatina)"}
G = "https://api.gbif.org/v1/"
INFO = []
CACHE_F = "tools/especies_cache.json"

def get(url, tries=3, js=True, timeout=60):
    for i in range(tries):
        try:
            b = urllib.request.urlopen(urllib.request.Request(url, headers=UA), timeout=timeout).read()
            return json.loads(b) if js else b
        except urllib.error.HTTPError as e:
            if e.code in (400, 404): return None
            time.sleep(min(90, int(e.headers.get("Retry-After") or 0) if str(e.headers.get("Retry-After") or "").isdigit() else 0) or (20 if e.code == 429 else 2) * (i + 1))
        except Exception:
            time.sleep(2 * (i + 1))
    return None

def norm(s):
    s = unicodedata.normalize("NFD", str(s or "")).encode("ascii", "ignore").decode().lower()
    return re.sub(r"[^a-z0-9]+", " ", s).strip()

# grupo de la app: (nombre en la app, tipo, taxón GBIF, rango, cuántas especies como máximo)
GRUPOS = [
    ("Aves", "Fauna", "Aves", "CLASS", 330),
    ("Mamíferos", "Fauna", "Mammalia", "CLASS", 90),
    ("Reptiles", "Fauna", "Squamata", "", 35),
    ("Reptiles", "Fauna", "Testudines", "", 6),
    ("Anfibios", "Fauna", "Amphibia", "CLASS", 24),
    ("Peces", "Fauna", "Cypriniformes", "", 25),
    ("Peces", "Fauna", "Salmoniformes", "", 6),
    ("Peces", "Fauna", "Perciformes", "", 8),
    ("Peces", "Fauna", "Esociformes", "", 2),
    ("Peces", "Fauna", "Siluriformes", "", 3),
    ("Peces", "Fauna", "Anguilliformes", "", 1),
    ("Mariposas y polillas", "Fauna", "Lepidoptera", "", 600),
    ("Libélulas", "Fauna", "Odonata", "ORDER", 70),
    ("Escarabajos", "Fauna", "Coleoptera", "ORDER", 250),
    ("Saltamontes y grillos", "Fauna", "Orthoptera", "ORDER", 90),
    ("Abejas, avispas y hormigas", "Fauna", "Hymenoptera", "ORDER", 130),
    ("Chinches y cigarras", "Fauna", "Hemiptera", "ORDER", 100),
    ("Moscas y mosquitos", "Fauna", "Diptera", "ORDER", 80),
    ("Arañas y escorpiones", "Fauna", "Arachnida", "CLASS", 130),
    ("Caracoles y babosas", "Fauna", "Gastropoda", "CLASS", 70),
    ("Cangrejos", "Fauna", "Malacostraca", "CLASS", 15),
    ("Plantas con flor", "Flora", "Magnoliopsida", "CLASS", 1500),
    ("Plantas con flor", "Flora", "Liliopsida", "CLASS", 420),
    ("Coníferas", "Flora", "Pinopsida", "CLASS", 20),
    ("Helechos", "Flora", "Polypodiopsida", "CLASS", 60),
    ("Musgos", "Flora", "Bryopsida", "CLASS", 60),
    ("Setas", "Setas", "Agaricomycetes", "CLASS", 3000),      # todas las vistas en Navarra 3 veces o más
    ("Setas", "Setas", "Pezizomycetes", "CLASS", 400),
    ("Líquenes", "Setas", "Lecanoromycetes", "CLASS", 60),
    ("Otros hongos", "Setas", "Tremellomycetes", "CLASS", 60),
    ("Otros hongos", "Setas", "Dacrymycetes", "CLASS", 30),
    ("Otros hongos", "Setas", "Leotiomycetes", "CLASS", 80),
    ("Otros hongos", "Setas", "Sordariomycetes", "CLASS", 80),
    ("Otros hongos", "Setas", "Geoglossomycetes", "CLASS", 20),
    ("Otros hongos", "Setas", "Ustilaginomycetes", "CLASS", 20),
]
# siempre sin pueblos (especies muy sensibles a las molestias o al expolio), además de las amenazadas según la UICN
SENSIBLES = re.compile(r"^(Gypaetus|Ursus|Tetrao|Mustela lutreola|Galemys|Dendrocopos leucotos|Neophron|Aquila|Milvus milvus|Otis|Tetrax|"
                       r"Pterocles|Falco peregrinus|Bubo|Ciconia nigra|Lutra|Emys|Mauremys|Rosalia|Lucanus|Cypripedium|Austropotamobius)", re.I)
FAM_SENSIBLES = {"Orchidaceae"}

# zonas de Navarra (rectángulos aproximados; las observaciones ya están filtradas a Navarra)
def _rect(w, s, e, n): return "POLYGON((%s %s,%s %s,%s %s,%s %s,%s %s))" % (w, s, e, s, e, n, w, n, w, s)
ZONAS = [("Montaña atlántica (Baztan, Bidasoa, Malerreka, Leitzaran)", _rect(-2.6, 43.0, -1.45, 43.4)),
         ("Pirineo (Roncesvalles, Aezkoa, Salazar, Roncal)", _rect(-1.45, 42.85, -0.6, 43.4)),
         ("Sakana, Urbasa y Andía", _rect(-2.6, 42.72, -1.95, 43.0)),
         ("Cuenca de Pamplona y valles prepirenaicos", "POLYGON((-1.95 42.72,-0.6 42.72,-0.6 42.85,-1.45 42.85,-1.45 43.0,-1.95 43.0,-1.95 42.72))"),
         ("Tierra Estella", _rect(-2.6, 42.38, -1.85, 42.72)),
         ("Zona Media (Tafalla, Olite, Sangüesa, Lumbier)", _rect(-1.85, 42.38, -0.6, 42.72)),
         ("Ribera y Bardenas", _rect(-2.6, 41.85, -0.6, 42.38))]

def zona(la, lo):
    """Zona de Navarra aproximada a partir de las coordenadas del pueblo."""
    if la >= 43.0 and lo < -1.45: return "Montaña atlántica (Baztan, Bidasoa, Malerreka, Leitzaran)"
    if la >= 42.85 and lo >= -1.45: return "Pirineo (Roncesvalles, Aezkoa, Salazar, Roncal)"
    if la >= 42.75 and lo < -1.95: return "Sakana, Urbasa y Andía"
    if la >= 42.72: return "Cuenca de Pamplona y valles prepirenaicos"
    if la >= 42.38 and lo < -1.85: return "Tierra Estella"
    if la >= 42.38: return "Zona Media (Tafalla, Olite, Sangüesa, Lumbier)"
    return "Ribera y Bardenas"

def pueblos():
    t = open("web/pueblos.js", encoding="utf-8").read()
    j = json.loads(t[t.index("=") + 1:].rstrip().rstrip(";"))
    M = {}
    for p in j["pueblos"]:
        for parte in re.split(r"\s*/\s*", p["n"]):
            M.setdefault(norm(parte), p["pt"])
        M.setdefault(norm(p["n"]), p["pt"])
    return M

ZN = [z for z, _ in ZONAS]
PRUEBA = int(os.environ.get("PRUEBA") or 0)

def antiguas():
    """Especies que ya tenía la app (para no quitar ninguna)."""
    try:
        t = open("web/especies.js", encoding="utf-8").read()
        return json.loads(t[t.index('{"t"'):t.rindex("}") + 1])["e"]
    except Exception as e:
        INFO.append("especies.js anterior: no se pudo leer (%s)" % e); return []

def revisadas():
    """Fichas escritas a mano (web/naturaleza-catalogo.js)."""
    try:
        t = open("web/naturaleza-catalogo.js", encoding="utf-8").read()
        a = t.index("const fichas=") + len("const fichas="); b = t.index("];", a) + 1
        import subprocess   # es JavaScript (no JSON puro): lo lee node
        return json.loads(subprocess.run(["node", "-e", "process.stdout.write(JSON.stringify(" + t[a:b] + "))"],
                                         capture_output=True, text=True, check=True).stdout)
    except Exception as e:
        INFO.append("fichas revisadas: no se pudieron leer (%s)" % e); return []

def main():
    cache = json.load(open(CACHE_F)) if os.path.exists(CACHE_F) else {}
    # 1) Navarra en GADM (para filtrar las observaciones)
    r = get(G + "geocode/gadm/search?q=Navarra&gadmLevel=1&gadm0Gid=ESP&limit=5") or {}
    gid = next((x["id"] for x in r.get("results", []) if "navarr" in norm(x.get("name"))), None)
    if not gid:
        INFO.append("No se encontró Navarra en GADM"); open("tools/especies_info.txt", "w").write("\n".join(INFO)); return
    INFO.append("Navarra en GADM: %s" % gid)
    # 2) lista de especies por grupo (las más observadas primero)
    lista = {}; claves = []
    for nom, tipo, taxon, rango, lim in GRUPOS:
        q = {"name": taxon, "strict": "true"}
        if rango: q["rank"] = rango
        m = get(G + "species/match?" + urllib.parse.urlencode(q)) or {}
        tk = m.get("usageKey") if m.get("matchType") != "NONE" else None
        if not tk:   # sin rango ni modo estricto
            m = get(G + "species/match?" + urllib.parse.urlencode({"name": taxon})) or {}
            tk = m.get("usageKey") if m.get("matchType") == "EXACT" else None
        if not tk: INFO.append("%s: no encontrado en GBIF" % taxon); continue
        cnt = []   # GBIF da 1.000 como mucho cada vez
        for off in range(0, lim, 1000):
            f = get(G + "occurrence/search?" + urllib.parse.urlencode({"gadmGid": gid, "taxonKey": tk, "limit": 0, "facet": "speciesKey",
                    "facetLimit": min(1000, lim - off), "facetOffset": off, "occurrenceStatus": "PRESENT"})) or {}
            c1 = (f.get("facets") or [{}])[0].get("counts", []); cnt += c1
            if len(c1) < 1000: break
        INFO.append("%s (%s, clave %s): %d especies · %d observaciones en total" % (nom, taxon, tk, len(cnt), f.get("count", 0)))
        claves.append(tk)
        for c in cnt:
            k = c["name"]
            if int(c["count"]) < 3 or k in lista: continue
            lista[k] = {"g": nom, "tipo": tipo, "c": int(c["count"])}
    INFO.append("Total especies: %d" % len(lista))
    # zonas y meses: una petición por grupo y zona (o mes) con el recuento de cada especie
    ZC = {k: {} for k in lista}; MC = {k: [0] * 12 for k in lista}
    fallos = []
    def faceta(extra):
        R = {}
        for off in (0, 1000, 2000):
            r = get(G + "occurrence/search?" + urllib.parse.urlencode([("gadmGid", gid), ("limit", 0), ("facet", "speciesKey"), ("facetLimit", 1000), ("facetOffset", off)] + extra), tries=6, timeout=180)
            if r is None or ("facets" not in r):
                fallos.append(extra); return R
            c = (r.get("facets") or [{}])[0].get("counts", [])
            R.update({x["name"]: int(x["count"]) for x in c})
            if len(c) < 1000: break
        return R
    trabajos = [(tk, "z", zn, [("geometry", wkt)]) for tk in claves for zn, wkt in ZONAS] + [(tk, "m", m, [("month", m + 1)]) for tk in claves for m in range(12)]
    with cf.ThreadPoolExecutor(2) as ex:
        for (tk, tipo, key, extra), res in zip(trabajos, ex.map(lambda t: faceta([("taxonKey", t[0])] + t[3]), trabajos)):
            for sk, n in res.items():
                if sk not in lista: continue
                if tipo == "z": ZC[sk][key] = ZC[sk].get(key, 0) + n
                else: MC[sk][key] += n
    INFO.append("Recuentos por zona y mes: %d peticiones · fallidas: %d %s" % (len(trabajos), len(fallos), [str(f)[:80] for f in fallos[:10]]))
    cache.pop("_gadm", None)

    def ficha(k):
        e = lista[k]; cc = cache.get(k) or {}
        if "s" not in cc:
            sp = get(G + "species/" + k) or {}
            cc["s"] = sp.get("canonicalName") or sp.get("scientificName") or ""
            cc["fam"] = sp.get("family") or ""
            vn = (get(G + "species/%s/vernacularNames?limit=200" % k) or {}).get("results", [])
            es = [v["vernacularName"] for v in vn if v.get("language") in ("spa", "es")]
            eu = [v["vernacularName"] for v in vn if v.get("language") in ("eus", "baq", "eu")]
            cc["es"] = es[0] if es else ""
            cc["eu"] = eu[0] if eu else ""
            iu = get(G + "species/%s/iucnRedListCategory" % k) or {}
            cc["iu"] = iu.get("code") or iu.get("category") or ""
        if "w" not in cc:
            w = None
            for t in [cc["s"], cc["es"]]:
                if not t: continue
                j = get("https://es.wikipedia.org/api/rest_v1/page/summary/" + urllib.parse.quote(t.replace(" ", "_")))
                if j and j.get("type") == "standard" and j.get("extract"):
                    w = {"t": j.get("title", ""), "x": j["extract"], "u": (j.get("content_urls") or {}).get("mobile", {}).get("page", "")}
                    break
            cc["w"] = w
        cache[k] = cc
        meses, zonas = MC[k], ZC[k]
        return k, meses, zonas

    if PRUEBA:   # rama de pruebas: unas pocas de cada grupo
        n = {}; corta = {}
        for k, e in lista.items():
            n[e["g"]] = n.get(e["g"], 0) + 1
            if n[e["g"]] <= PRUEBA: corta[k] = e
        lista = corta
    with cf.ThreadPoolExecutor(6) as ex:
        res = list(ex.map(ficha, list(lista)))
    import especies_media as em
    em.rehidrata(cache, "docs/especies/%d.json", 500)
    det = em.completa({k: cache[k] for k in lista if cache.get(k, {}).get("s")}, lista, cache, get, INFO)
    out = []; fichas = {}; fuera = 0
    viejas = {str(o["k"]) for o in antiguas()}
    for k, meses, zonas in res:
        e = lista[k]; cc = cache[k]; d = det.get(k) or {}
        if not cc.get("s"): continue
        # las especies nuevas solo entran con foto; las que ya estaban se quedan
        if not d.get("ph") and k not in viejas: fuera += 1; continue
        sens = cc.get("iu") in ("CR", "EN", "VU") or SENSIBLES.search(cc["s"]) or cc.get("fam") in FAM_SENSIBLES
        n = d.get("es") or cc["es"] or (cc["w"]["t"] if cc.get("w") and norm(cc["w"]["t"]) != norm(cc["s"]) else "") or cc["s"]
        n = em.nombre(n, cc["s"])
        o = {"k": int(k), "g": e["g"], "tp": e["tipo"], "s": cc["s"], "n": n[:1].upper() + n[1:], "f": cc.get("fam", ""), "c": e["c"],
             "z": [[ZN.index(z), c] for z, c in sorted(zonas.items(), key=lambda z: -z[1])[:5]], "m": meses}
        eu = d.get("eu") or cc.get("eu")
        if eu: o["eu"] = eu[:1].upper() + eu[1:]
        if cc.get("iu") and cc["iu"] not in ("LC", "NE", "DD"): o["iu"] = cc["iu"]
        if sens: o["sens"] = 1
        f = {}
        if d.get("ph"):
            o["ph"] = d["ph"][0]["t"]; f["ph"] = d["ph"]
            if d.get("cl"): o["cl"] = d["cl"]
        if d.get("au"): o["au"] = 1; f["au"] = d["au"]
        if d.get("tox"): o["tox"] = 1
        if d.get("ra"): f["ra"] = d["ra"]
        if d.get("tx"): f["tx"] = d["tx"]; f["u"] = d.get("u", "")
        elif cc.get("w"):
            f["tx"] = [["", re.sub(r"\s+", " ", cc["w"]["x"]).strip()]]; f["u"] = cc["w"]["u"]
        fichas[k] = f; out.append(o)
    INFO.append("Nuevas sin foto, que no entran: %d" % fuera)
    R = revisadas(); por_s = {norm(o["s"]): o for o in out}; extra = 0
    for r in R:
        o = por_s.get(norm(r.get("cientifico")))
        rev = {"campos": {a: b for a, b in r.get("campos", {}).items() if not str(b).startswith("Pendiente")}, "fuentes": r.get("fuentes", []), "zona": r.get("zona", "")}
        if o: fichas[str(o["k"])]["rev"] = rev; o["r"] = 1
        else:
            out.append({"k": 0, "g": r.get("grupo", ""), "tp": r.get("tipo", "Fauna"), "s": r.get("cientifico", ""), "n": r.get("nombre", ""),
                        "f": "", "c": 0, "z": [], "m": [0] * 12, "rev": rev}); extra += 1
    out.sort(key=lambda o: (o["tp"], o["g"], o["n"].lower()))
    INFO.append("Fichas: %d · con foto: %d · con texto: %d (con apartados: %d) · con sonido: %d · revisadas: %d" % (
        len(out), sum(1 for o in out if o.get("ph")), sum(1 for f in fichas.values() if f.get("tx")),
        sum(1 for f in fichas.values() if len(f.get("tx") or []) > 1), sum(1 for o in out if o.get("au")), len(R)))
    from collections import Counter
    T, P, A = Counter(o["g"] for o in out), Counter(o["g"] for o in out if o.get("ph")), Counter(o["g"] for o in out if o.get("au"))
    for g in T: INFO.append("  %s: %d fichas, %d con foto, %d con sonido" % (g, T[g], P[g], A[g]))
    em.guarda_ligera(cache, CACHE_F)
    open("tools/especies_info.txt", "w").write("\n".join(INFO) + "\n")
    print("\n".join(INFO))
    if len(out) < 50:
        print("Pocas fichas: no se toca web/especies.js"); return
    # el detalle (fotos, textos, cantos) va en trozos que se piden al abrir cada ficha: docs/especies/NNN.json (número = clave de GBIF mod 500)
    os.makedirs("docs/especies", exist_ok=True)
    trozos = {}
    for k, f in fichas.items(): trozos.setdefault(int(k) % 500, {})[k] = f
    for i in range(500):
        json.dump(trozos.get(i, {}), open("docs/especies/%d.json" % i, "w", encoding="utf-8"), ensure_ascii=False, separators=(",", ":"), sort_keys=True)
    js = ("// Flora, fauna y setas de Navarra. Observaciones: GBIF.org (CC0 / CC BY). Textos: Wikipedia en español (CC BY-SA 4.0). "
          "Amenaza: Lista Roja UICN. Fotos: Wikimedia Commons e iNaturalist (autor y licencia en cada ficha). Generado por tools/especies.py\n")
    js += "window.ESPECIES=(function(d){var Z=d.z;d.e.forEach(function(o){o.z=o.z.map(function(x){return typeof x[0]==='number'?[Z[x[0]],x[1]]:x;});});return d;})("
    js += json.dumps({"t": time.strftime("%Y-%m-%d"), "z": ZN, "e": out}, ensure_ascii=False, separators=(",", ":")) + ");\n"
    open("web/especies.js", "w", encoding="utf-8").write(js)
    print(len(js) // 1024, "KB")

if __name__ == "__main__":
    main()
