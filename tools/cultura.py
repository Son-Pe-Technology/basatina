"""
🏛️ CULTURA Y ARTE (9 dic. 2026, Sonia) · datos para la pantalla «Cultura y arte» de BasatiNA.

  python3 tools/cultura.py --explorar   -> escribe tools/cultura_info.txt con lo que hay en cada fuente
  python3 tools/cultura.py              -> descarga y guarda web/cultura.js

Fuentes (todas abiertas):
  - Datos abiertos del Gobierno de Navarra (CKAN): arte y monumentos, museos, oficinas de turismo…
  - IDENA (Gobierno de Navarra): capa de monumentos DOTACI_Sym_Monumentos y otras de turismo/patrimonio
  - Wikidata (CC0): iglesias, castillos, dólmenes, pinturas murales… situados en Navarra (Q4018)
Lo ejecuta GitHub Actions (cultura.yml), que sí tiene internet.
"""
import json, sys, time, urllib.request, urllib.parse, io, zipfile, re, collections

UA = {"User-Agent": "BasatiNA/1.0 (+https://github.com/Son-Pe-Technology/basatina; app de Navarra)", "Accept": "*/*"}
CKAN = "https://datosabiertos.navarra.es/api/3/action/"
WFS = "https://idena.navarra.es/ogc/wfs"
SPARQL = "https://query.wikidata.org/sparql"


def get(url, tries=4, data=None, headers=None, timeout=120):
    h = dict(UA); h.update(headers or {})
    for i in range(tries):
        try:
            return urllib.request.urlopen(urllib.request.Request(url, data=data, headers=h), timeout=timeout).read()
        except Exception as e:
            print("  reintento", i + 1, url[:150], e, flush=True); time.sleep(5 * (i + 1))
    raise RuntimeError("no se pudo descargar " + url[:150])


def jget(url, **k):
    return json.loads(get(url, **k).decode("utf-8-sig"))


def sparql(q):
    return jget(SPARQL + "?format=json&query=" + urllib.parse.quote(q), headers={"Accept": "application/sparql-results+json"}, timeout=300)["results"]["bindings"]


def filas(res_id):
    j = jget("https://datosabiertos.navarra.es/datastore/dump/%s?format=json" % res_id)
    campos = [f["id"] for f in j.get("fields", [])]
    return [dict(zip(campos, r)) for r in j.get("records", [])], j.get("fields", [])


def resumen(F, out, n=3):
    out.append("    filas: %d" % len(F))
    for f in F[:n]:
        out.append("    " + json.dumps(f, ensure_ascii=False)[:1500])
    if F:
        for k in F[0].keys():
            c = collections.Counter(str(f.get(k)) for f in F)
            if 1 < len(c) <= 80:
                out.append("    · %s: %s" % (k, ", ".join("%s(%d)" % x for x in c.most_common(80))))


def explorar():
    out = []
    def S(t): out.append("\n" + "=" * 90 + "\n" + t); print(t, flush=True)
    # 1 · CKAN: qué conjuntos hay
    vistos = set()
    for q in ["monumentos", "patrimonio", "arte", "oficinas de turismo", "turismo", "arqueologia", "megalitos", "ermitas", "pintura", "museos", "bienes culturales", "iglesias", "castillos"]:
        S("CKAN package_search q=" + q)
        try:
            R = jget(CKAN + "package_search?rows=60&q=" + urllib.parse.quote(q))["result"]["results"]
        except Exception as e:
            out.append("  ERROR " + str(e)); continue
        for p in R:
            out.append("  * %s | %s" % (p["name"], p.get("title")))
            if p["name"] in vistos: continue
            vistos.add(p["name"])
            for r in p.get("resources", []):
                out.append("      - %s | %s | ds=%s | %s | %s" % (r.get("name"), r.get("format"), r.get("datastore_active"), r.get("id"), (r.get("url") or "")[:160]))
    # 2 · el recurso que pasó Sonia
    S("CKAN recurso 894305b9-2ea8-4620-9cf5-065ebbf35c66")
    try:
        F, campos = filas("894305b9-2ea8-4620-9cf5-065ebbf35c66")
        out.append("    campos: " + ", ".join("%s:%s" % (c["id"], c.get("type")) for c in campos))
        resumen(F, out)
    except Exception as e:
        out.append("  ERROR " + str(e))
    for rid in ["d7c5a8f5-e7bc-4fdc-8670-270482b008a2"]:   # bienes inmuebles 2025 (para ver si sirve)
        S("CKAN recurso bienes inmuebles " + rid)
        try:
            F, campos = filas(rid); resumen(F, out, 2)
        except Exception as e:
            out.append("  ERROR " + str(e))
    # 3 · IDENA: capas de la WFS
    S("IDENA WFS GetCapabilities")
    try:
        cap = get(WFS + "?service=WFS&request=GetCapabilities").decode("utf-8", "ignore")
        capas = re.findall(r"<(?:wfs:)?Name>([^<]+)</(?:wfs:)?Name>\s*<(?:wfs:)?Title>([^<]*)<", cap)
        out.append("  capas: %d" % len(capas))
        for n, t in capas:
            if re.search(r"DOTACI|PATRIM|TURIS|MONUM|ARQ|CULT|MUSE|RELIG|OCIO|INFORM", n + t, re.I):
                out.append("   - %s | %s" % (n, t))
    except Exception as e:
        out.append("  ERROR " + str(e))
    for capa in [c for c, _g in CAPAS]:
        S("IDENA GetFeature " + capa)
        try:
            j = idena(capa)
            F = [f["properties"] for f in j["features"]]
            out.append("    geometría ej.: " + json.dumps(j["features"][0]["geometry"])[:200] if j["features"] else "    (vacía)")
            resumen(F, out)
        except Exception as e:
            out.append("  ERROR " + str(e))
    S("IDENA zip DOTACI_Sym_Monumentos.zip")
    try:
        z = zipfile.ZipFile(io.BytesIO(get("https://idena.navarra.es/descargas/DOTACI_Sym_Monumentos.zip")))
        out.append("  archivos: " + ", ".join(z.namelist()))
    except Exception as e:
        out.append("  ERROR " + str(e))
    # 4 · Wikidata
    S("Wikidata: clases (P31) de cosas con coordenadas en Navarra")
    try:
        B = sparql("""SELECT ?c ?cLabel (COUNT(DISTINCT ?i) AS ?n) WHERE { ?i wdt:P131+ wd:Q4018; wdt:P625 ?co; wdt:P31 ?c .
          SERVICE wikibase:label { bd:serviceParam wikibase:language "es,en". } } GROUP BY ?c ?cLabel ORDER BY DESC(?n) LIMIT 250""")
        for b in B: out.append("   %5s  %s  %s" % (b["n"]["value"], b["c"]["value"].rsplit("/", 1)[1], b.get("cLabel", {}).get("value")))
    except Exception as e:
        out.append("  ERROR " + str(e))
    S("Wikidata: pinturas, murales y retablos en Navarra (con o sin coordenadas)")
    try:
        B = sparql("""SELECT ?i ?iLabel ?cLabel ?lugarLabel ?co WHERE { VALUES ?k { wd:Q3305213 wd:Q219423 wd:Q134194 wd:Q1056060 }
          ?i wdt:P31/wdt:P279* ?k . ?i wdt:P31 ?c . { ?i wdt:P131+ wd:Q4018 } UNION { ?i wdt:P276 ?lugar . ?lugar wdt:P131+ wd:Q4018 }
          OPTIONAL { ?i wdt:P276 ?lugar } OPTIONAL { ?i wdt:P625 ?co }
          SERVICE wikibase:label { bd:serviceParam wikibase:language "es,en". } } LIMIT 400""")
        out.append("  %d" % len(B))
        for b in B[:200]: out.append("   %s | %s | %s | %s" % (b.get("iLabel", {}).get("value"), b.get("cLabel", {}).get("value"), b.get("lugarLabel", {}).get("value"), b.get("co", {}).get("value")))
    except Exception as e:
        out.append("  ERROR " + str(e))
    S("Wikidata: protección patrimonial (P1435) en Navarra")
    try:
        B = sparql("""SELECT ?h ?hLabel (COUNT(DISTINCT ?i) AS ?n) WHERE { ?i wdt:P131+ wd:Q4018; wdt:P1435 ?h .
          SERVICE wikibase:label { bd:serviceParam wikibase:language "es,en". } } GROUP BY ?h ?hLabel ORDER BY DESC(?n)""")
        for b in B: out.append("   %5s  %s  %s" % (b["n"]["value"], b["h"]["value"].rsplit("/", 1)[1], b.get("hLabel", {}).get("value")))
    except Exception as e:
        out.append("  ERROR " + str(e))
    open("tools/cultura_info.txt", "w", encoding="utf-8").write("\n".join(out) + "\n")
    print("ok: tools/cultura_info.txt")


def idena(capa):
    """todas las cosas de una capa (la WFS da como mucho 1000 de cada vez: se piden por páginas)"""
    F, i = [], 0
    while True:
        q = urllib.parse.urlencode({"service": "WFS", "version": "2.0.0", "request": "GetFeature", "typeNames": capa,
                                    "outputFormat": "application/json", "srsName": "EPSG:4326", "count": 1000, "startIndex": i})
        j = jget(WFS + "?" + q, timeout=300); P = j.get("features", [])
        F += P; i += len(P)
        if len(P) < 1000 or i > 20000: break
    return {"features": F}


# ===================================================================== DATOS
# grupos de la pantalla (los eligió Sonia el 9 dic. 2026)
#  r religioso · f fortalezas y palacios · m monumentos, molinos, hórreos, puentes · p pinturas
#  a arqueología, megalitos y etnografía · o otros lugares de interés · u museos · i información turística
CAPAS = [   # capa de IDENA, grupo fijo ('' = según el nombre)
    ("IDENA:DOTACI_Sym_Monumentos", ""), ("IDENA:DOTACI_Sym_EdifReligi", "r"), ("IDENA:PATRIM_Sym_BICarquite", ""),
    ("IDENA:PATRIM_Sym_BICarqueo", "a"), ("IDENA:DOTACI_Sym_Museos", "u"), ("IDENA:DOTACI_Sym_OfiTurismo", "i"),
    ("IDENA:BIODIV_Sym_EAPtosInfoEspNatur", "i"), ("IDENA:IDEMUN_Sym_QueVisitar", "")]
WD = {   # clase de Wikidata -> grupo ('*' delante = solo si tiene protección patrimonial o foto)
    "Q16970": "r", "Q56750657": "r", "Q44613": "r", "Q55876909": "r", "Q1128397": "r", "Q317557": "r", "Q163687": "r",
    "Q108325": "r", "Q120560": "r", "Q1088552": "r", "Q2977": "r", "Q1062638": "r",
    "Q23413": "f", "Q16560": "f", "Q91312": "f", "Q57821": "f", "Q3317612": "f", "Q48781653": "f", "Q16748868": "f",
    "Q12518": "*f", "Q88205": "f",
    "Q860861": "m", "Q179700": "m", "Q4989906": "m", "Q5003624": "m", "Q12280": "m", "Q44494": "m", "Q185187": "m",
    "Q265764": "m", "Q483453": "*m",
    "Q101659": "a", "Q193475": "a", "Q935773": "a", "Q839954": "a", "Q744099": "a", "Q2202509": "a", "Q192601": "a",
    "Q1399576": "a", "Q56320584": "a", "Q34023": "a", "Q253893": "a", "Q244326": "a", "Q1880708": "a",
    "Q174782": "o", "Q112793351": "*o", "Q1193438": "o", "Q2080521": "o", "Q41176": "*o", "Q3947": "*o",
    "Q33506": "u"}
PROT = {"Q66087628", "Q23712", "Q66087645", "Q66087636", "Q43113623", "Q26932982"}   # BIC, relevancia local, inventariado, UNESCO
PINT = ["Q3305213", "Q219423", "Q134194", "Q1056060", "Q22669139"]   # pintura, mural, fresco, retablo, pintura sobre tabla

RX = [("r", r"iglesia|ermita|bas[ií]lica|catedral|monasterio|convento|santuario|capilla|colegiata|parroquia|abad[ií]a|cartuja|claustro|templo|elizako?|baseliza"),
      ("u", r"\bmuseo|ecomuseo|casa[- ]museo|centro de interpretaci[oó]n|exposici[oó]n"),
      ("f", r"castillo|palacio|torre|muralla|fortaleza|fuerte\b|ciudadela|amurallad|cabo de armer|baluarte|portal de|conjunto hist|casco (antiguo|hist)|casa[- ]torre|gaztelu|jauregi"),
      ("a", r"dolmen|d[oó]lmen|menhir|cr[oó]mlech|cromlech|harrespil|yacimiento|castro|poblado|villa romana|ciudad romana|calzada|necr[oó]polis|cueva|arqueol|pozo de nieve|nevera|^salinas? |etnogr|calera|tejer[ií]a"),
      ("m", r"puente|molino|h[oó]rreo|estatua|escultura|monumento|crucero|fuente|acueducto|lavadero|ferrer[ií]a|cruz\b|rollo|picota|esferas"),
      ("o", r"plaza|ayuntamiento|casa consistorial|mercado|teatro|plaza de toros|archivo|biblioteca|casino|balneario|estaci[oó]n")]
RX_PINT = r"pinturas? murales?|frescos?\b|pintura g[oó]tica|pinturas g[oó]ticas|conjunto pict[oó]rico|pinturas? romá?nicas?"


def grupo_nombre(n, d=""):
    s = (n or "").lower()
    for g, rx in RX:
        if re.search(rx, s): return g
    return ""


def norm(s):
    import unicodedata
    s = unicodedata.normalize("NFD", (s or "").lower())
    s = "".join(c for c in s if unicodedata.category(c) != "Mn")
    s = re.sub(r"\b(de|del|la|las|el|los|y|e|san|santa|santo|nuestra|senora|iglesia|parroquia|ermita|parroquial)\b", " ", s)
    return re.sub(r"[^a-z0-9]+", " ", s).strip()


def km(a, b, c, d):
    import math
    r = math.pi / 180; x = (c - a) * r; y = (d - b) * r
    h = math.sin(x / 2) ** 2 + math.cos(a * r) * math.cos(c * r) * math.sin(y / 2) ** 2
    return 12742 * math.asin(math.sqrt(h))


def limpio(s, n=0):
    s = re.sub(r"\s+", " ", str(s or "")).strip()
    if n and len(s) > n: s = s[:n].rsplit(" ", 1)[0] + "…"
    return s


def pon(L, it):
    """añade sin repetir: mismo nombre (normalizado) a menos de 1,5 km, o casi el mismo sitio y nombre parecido"""
    k = norm(it["n"])
    if not k or it["la"] is None: return
    for o in L:
        d = km(it["la"], it["lo"], o["la"], o["lo"])
        ko = o["_k"]
        corto = k if len(k) <= len(ko) else ko
        mismo = (d < 1.5 and k == ko) or (d < 0.5 and len(corto) > 8 and len(corto.split()) >= 2 and (k in ko or ko in k)) \
            or (d < 0.03 and len(set(k.split()) & set(ko.split())) >= 2)
        if mismo:
            for c in ("loc", "tipo", "d", "url", "img", "tel", "dir", "hor", "pre", "wp", "obras"):
                if not o.get(c) and it.get(c): o[c] = it[c]
            if o["g"] == "o" and it["g"][0] != "o": o["g"] = it["g"]
            for g in it["g"]:
                if g in "pui" and g not in o["g"]: o["g"] += g
            o["src"] = "".join(sorted(set(o["src"] + it["src"])))
            return
    it["_k"] = k; L.append(it)


CLAVE = r"catedral|colegiata|bas[ií]lica|monasterio|santuario|abad[ií]a|castillo|palacio|ciudadela|murallas?|museo|oficina de turismo"
UNICO = {"r": 0.045, "f": 0.025, "u": 0.08, "i": 0.08}
EUS = {"petri": "pedro", "pedro": "pedro", "eztebe": "esteban", "esteban": "esteban", "joan": "juan", "joanes": "juan", "joane": "juan", "juan": "juan",
       "martin": "martin", "martine": "martin", "migel": "miguel", "miguel": "miguel", "salbatore": "salvador", "salvador": "salvador",
       "andres": "andres", "bartolome": "bartolome", "jurgi": "jorge", "jorge": "jorge", "lorentzo": "lorenzo", "lorenzo": "lorenzo",
       "kristobal": "cristobal", "cristobal": "cristobal", "bizente": "vicente", "vicente": "vicente", "fermin": "fermin", "nikolas": "nicolas", "nicolas": "nicolas"}


def santo(n):
    """el santo o la advocación del nombre (en castellano o en euskera), para no juntar dos iglesias distintas"""
    s = norm_s(n)
    m = re.search(r"\b(?:san|santo|santa|sta|done|santi)\s+(\w+)", s)
    if m: return EUS.get(m.group(1), m.group(1))
    m = re.search(r"\b(\w+?)(?:ko|ren|en)?\s+(?:eliza|baseliza|ermita)\b", s)
    if m and m.group(1) in EUS: return EUS[m.group(1)]
    if re.search(r"andre maria|santa maria|nuestra senora|virgen|asuncion|jasokunde|natividad|purificacion", s): return "maria"
    return ""


def norm_s(n):
    import unicodedata
    s = unicodedata.normalize("NFD", (n or "").lower())
    return "".join(c for c in s if unicodedata.category(c) != "Mn")   # en estos grupos, dos fichas a menos de estos km son el mismo sitio


def rico(o):
    return sum(1 for c in ("d", "img", "url", "tipo", "wp", "hor", "tel") if o.get(c)) + (2 if "T" in o["src"] or "I" in o["src"] else 0)


def depurar(L, info):
    """9 dic. 2026 (Sonia): fuera repetidos («Catedral de Santa María» y «Catedral de Pamplona»…).
    Se juntan dos fichas del mismo grupo si están casi en el mismo punto (iglesias, castillos, museos, oficinas), o si
    están a menos de 400 m y comparten la palabra clave (catedral, castillo, palacio, museo…). Se queda la más completa."""
    L = sorted(L, key=lambda o: -rico(o)); fuera = set(); n = 0
    for i, a in enumerate(L):
        if i in fuera: continue
        ga = a["g"][0]; ka = set(re.findall(CLAVE, a["n"].lower()))
        for j in range(i + 1, len(L)):
            if j in fuera: continue
            b = L[j]
            if b["g"][0] != ga or abs(a["la"] - b["la"]) > 0.005: continue
            d = km(a["la"], a["lo"], b["la"], b["lo"])
            kb = set(re.findall(CLAVE, b["n"].lower()))
            sa, sb = santo(a["n"]), santo(b["n"])
            if sa and sb and sa != sb: continue
            mismo = (ga in UNICO and d < UNICO[ga]) or (d < 0.4 and ka & kb) or (d < 0.3 and norm(a["n"]) == norm(b["n"]))
            if mismo:
                for c in ("loc", "tipo", "d", "url", "img", "tel", "dir", "hor", "pre", "wp", "obras"):
                    if not a.get(c) and b.get(c): a[c] = b[c]
                for g in b["g"]:
                    if g not in a["g"]: a["g"] += g
                a["src"] = "".join(sorted(set(a["src"] + b["src"])))
                fuera.add(j); n += 1
    info.append("Repetidos quitados: %d" % n)
    return [o for k, o in enumerate(L) if k not in fuera]


def silueta():
    """el contorno de Navarra que usa la app (web/navarra-silueta.js, con Petilla de Aragón): anillos de [lat, lon]"""
    s = open("web/navarra-silueta.js", encoding="utf-8").read()
    return json.loads(s[s.index("=", s.index("NAV_SIL")) + 1:].strip().rstrip(";"))


def en_navarra(la, lo, S, margen=1.0):
    """dentro del contorno, o a menos de «margen» km de él (el contorno está simplificado a ~400 m y muchos
    megalitos están justo en la muga)"""
    c = False
    for R in S:
        j = len(R) - 1
        for i in range(len(R)):
            ya, xa = R[i]; yb, xb = R[j]
            if (ya > la) != (yb > la) and lo < (xb - xa) * (la - ya) / (yb - ya) + xa: c = not c
            j = i
    if c: return True
    import math
    k = math.cos(la * math.pi / 180)
    for R in S:
        for i in range(len(R) - 1):
            (y1, x1), (y2, x2) = R[i], R[i + 1]
            ax, ay, bx, by = (x1 - lo) * k * 111, (y1 - la) * 111, (x2 - lo) * k * 111, (y2 - la) * 111
            dx, dy = bx - ax, by - ay; L = dx * dx + dy * dy
            tt = max(0, min(1, -(ax * dx + ay * dy) / L)) if L else 0
            if math.hypot(ax + tt * dx, ay + tt * dy) < margen: return True
    return False


ROM = {"i": 1, "ii": 2, "iii": 3, "iv": 4, "v": 5, "vi": 6, "vii": 7, "viii": 8, "ix": 9, "x": 10, "xi": 11, "xii": 12, "xiii": 13, "xiv": 14, "xv": 15}
SUF = r"(?:ipar|hego|ekialde|mendebalde|erdi|norte|sur|este|oeste)"


def base_num(n):
    """«Genzelaia II» → ('genzelaia', 2); «Aikoa 1 ipar (arrasado)» → ('aikoa', 1); «Genzelaia» → ('genzelaia', None)"""
    s = re.sub(r"\s*\([^)]*\)", "", norm_s(n)).strip()
    m = re.match(r"^(.*?)[\s\-]+(\d+|[ivx]+)(?:\s+" + SUF + r")?$", s)
    if m:
        k = m.group(2); num = int(k) if k.isdigit() else ROM.get(k)
        if num: return m.group(1).strip(), num
    return s, None


def conjuntos(L, info):
    """9 dic. 2026 (Sonia, Genzelaia): los túmulos, dólmenes y crómlechs numerados de un mismo sitio (Genzelaia,
    Genzelaia 1, 2, 3, II…) salen en una sola ficha del conjunto, con sus partes dentro."""
    G = collections.defaultdict(list)
    for o in L:
        if o["g"][0] == "a": G[base_num(o["n"])[0]].append(o)
    fuera, n = set(), 0
    for b, lst in G.items():
        while len(lst) >= 2:
            o0 = lst[0]
            cerca = [x for x in lst if km(o0["la"], o0["lo"], x["la"], x["lo"]) < 0.4]
            lst = [x for x in lst if x not in cerca]
            nums = {base_num(x["n"])[1] for x in cerca} - {None}
            if len(cerca) < 2 or not nums: continue
            sin = [x for x in cerca if base_num(x["n"])[1] is None]
            jefe = max(sin or cerca, key=rico)
            nombre = re.sub(r"\s*\([^)]*\)", "", jefe["n"]).strip() if sin else re.sub(r"[\s\-]+(\d+|[IVXivx]+)(\s+\w+)?(\s*\(.*\))?$", "", jefe["n"]).strip()
            porn = {}   # una parte por número: «Genzelaia 2» y «Genzelaia II» son el mismo túmulo
            for x in sorted(cerca, key=rico, reverse=True):
                k = base_num(x["n"])[1]
                if k is not None and k not in porn: porn[k] = re.sub(r"\s*\([^)]*\)", "", x["n"]).strip()
            partes = [porn[k] for k in sorted(porn)]
            o = dict(jefe); o["n"] = nombre or jefe["n"]
            o["la"] = round(sum(x["la"] for x in cerca) / len(cerca), 5); o["lo"] = round(sum(x["lo"] for x in cerca) / len(cerca), 5)
            for x in cerca:
                for c in ("loc", "tipo", "d", "url", "img", "wp"):
                    if not o.get(c) and x.get(c): o[c] = x[c]
                o["src"] = "".join(sorted(set(o["src"] + x["src"])))
            o["cj"] = ", ".join(partes)
            for x in cerca: fuera.add(id(x))
            L.append(o); n += 1
    info.append("Conjuntos de megalitos: %d (fichas juntadas: %d)" % (n, len(fuera) - n))
    return [o for o in L if id(o) not in fuera]


def datos():
    L, info = [], []
    # 1 · CKAN «Arte y monumentos» (Turismo de Navarra): tipo y estilo
    try:
        import pyproj
        tr = pyproj.Transformer.from_crs("EPSG:25830", "EPSG:4326", always_xy=True)
        F, _ = filas("894305b9-2ea8-4620-9cf5-065ebbf35c66")
        MAPA = {"Iglesias y ermitas": "r", "Monasterios": "r", "Catedrales": "r", "Castillos/Palacios": "f", "Conjuntos amurallados": "f",
                "Conjuntos históricos": "f", "Escultura": "m", "Orfebrería": "m", "Molinos": "m", "Hórreos": "m", "Obras de ingeniería": "m",
                "Restos arqueológicos": "a", "Monumentos megalíticos": "a", "Patrimonio etnográfico": "a", "Edificios públicos de interés": "o",
                "Plazas": "o", "Otros": "o"}
        for f in F:
            try: lo, la = tr.transform(float(f["GEORR_X"]), float(f["GEORR_Y"]))
            except Exception: continue
            tipo = limpio(f.get("Tipo")); est = limpio(f.get("ESTILO"))
            loc = limpio(f.get("NombreLocalidad")).title().replace("/", " / ").replace("  ", " ")
            pon(L, {"n": limpio(f.get("Nombre")), "g": MAPA.get(tipo, grupo_nombre(f.get("Nombre")) or "o"), "la": round(la, 5), "lo": round(lo, 5),
                    "loc": loc, "tipo": tipo + (" · " + est if est else ""), "src": "T"})
        info.append("CKAN arte: %d" % len(F))
    except Exception as e:
        info.append("CKAN arte ERROR %s" % e)
    # 2 · IDENA
    for capa, gfijo in CAPAS:
        try:
            j = idena(capa); n0 = len(L)
            for ft in j.get("features", []):
                p = ft.get("properties") or {}; g = ft.get("geometry") or {}
                if g.get("type") != "Point": continue
                lo, la = g["coordinates"][:2]
                nom = limpio(p.get("NOMBRE") or p.get("BIC") or p.get("BIN") or p.get("DENOMINACI") or p.get("TITULO") or p.get("NOMBRE_eus"))
                if not nom and "OfiTurismo" in capa:
                    nom = "Oficina de turismo de " + limpio(p.get("POBLACION") or p.get("ZONATUR") or "")
                    if not p.get("POBLACION") and not p.get("ZONATUR"): nom = limpio(p.get("RECTUR") or "Oficina de turismo")
                if not nom: continue
                d = limpio(p.get("DESCRIPCIO") or p.get("DESCRIPCION") or "", 260)
                if "OfiTurismo" in capa: d = d or limpio(p.get("ZONATUR") or "")
                tipoI = limpio(p.get("TIPO") or "") if ("BIC" in capa or "EdifReligi" in capa) else ""
                gg = gfijo or grupo_nombre(nom) or ("a" if "BICarqueo" in capa else "o")
                if gg != "p" and re.search(RX_PINT, d.lower()): gg += "p"
                url = limpio(p.get("URL") or p.get("WEB") or "")
                if "youtube" in url.lower(): url = ""
                pon(L, {"n": nom, "g": gg, "la": round(la, 5), "lo": round(lo, 5), "loc": limpio(p.get("POBLACION") or p.get("MUNICIPIO") or p.get("LOCALIDAD") or ""),
                        "d": d, "url": url, "tel": limpio(p.get("TELEFONO") or ""), "dir": limpio(p.get("DIRECCION") or p.get("DIRECCEUS") or ""),
                        "tipo": ("Bien de Interés Cultural" + (" · " + tipoI.lower() if tipoI else "")) if "BIC" in capa else tipoI, "src": "I"})
            info.append("IDENA %s: %d (nuevos %d) · campos: %s" % (capa, len(j.get("features", [])), len(L) - n0,
                        ", ".join(list((j["features"][0].get("properties") or {}).keys())[:25]) if j.get("features") else ""))
        except Exception as e:
            info.append("IDENA %s ERROR %s" % (capa, e))
    # 3 · Wikidata
    try:
        vals = " ".join("wd:" + c for c in WD)
        B = sparql("""SELECT ?i ?iLabel ?c ?co ?lugarLabel ?img ?prot ?wp WHERE {
            VALUES ?c { %s } ?i wdt:P31 ?c; wdt:P131+ wd:Q4018; wdt:P625 ?co .
            OPTIONAL { ?i wdt:P131 ?lugar } OPTIONAL { ?i wdt:P18 ?img } OPTIONAL { ?i wdt:P1435 ?prot }
            OPTIONAL { ?wp schema:about ?i; schema:isPartOf <https://es.wikipedia.org/> }
            FILTER NOT EXISTS { ?i wdt:P576 [] }
            SERVICE wikibase:label { bd:serviceParam wikibase:language "es,eu,en". } }""" % vals)
        W = collections.OrderedDict()
        for b in B:
            q = b["i"]["value"].rsplit("/", 1)[1]
            w = W.setdefault(q, {"c": set(), "prot": set(), "img": "", "wp": "", "n": b.get("iLabel", {}).get("value", ""), "co": b["co"]["value"], "loc": b.get("lugarLabel", {}).get("value", "")})
            w["c"].add(b["c"]["value"].rsplit("/", 1)[1])
            if "prot" in b: w["prot"].add(b["prot"]["value"].rsplit("/", 1)[1])
            if "img" in b and not w["img"]: w["img"] = urllib.parse.unquote(b["img"]["value"].rsplit("/", 1)[1])
            if "wp" in b and not w["wp"]: w["wp"] = b["wp"]["value"]
        n0 = len(L)
        for q, w in W.items():
            if re.fullmatch(r"Q\d+", w["n"]): continue   # sin nombre
            m = re.match(r"Point\(([-\d.]+) ([-\d.]+)\)", w["co"])
            if not m: continue
            gs = [WD[c] for c in w["c"] if c in WD]
            fuerte = [g for g in gs if not g.startswith("*")]
            # 9 dic. 2026: los edificios y casas «a secas» solo si son BIC o tienen artículo (si no, cientos de casas llenan el mapa)
            bic = bool(w["prot"] & {"Q66087628", "Q23712", "Q43113623"})
            cand = set(fuerte) or ({gs[0][1:]} if (bic or w["wp"] or ((w["prot"] & PROT) and gs[0][1:] != "o")) else set())
            gn = grupo_nombre(w["n"])
            g = gn if gn in cand else next((x for x in "rfuma o".replace(" ", "") if x in cand), "")
            if not g: continue
            if g == "o" and grupo_nombre(w["n"]): g = grupo_nombre(w["n"])
            pon(L, {"n": w["n"][0].upper() + w["n"][1:], "g": g, "la": round(float(m.group(2)), 5), "lo": round(float(m.group(1)), 5), "loc": w["loc"],
                    "img": w["img"], "wp": w["wp"], "tipo": "Bien de Interés Cultural" if w["prot"] & {"Q66087628", "Q23712"} else "", "src": "W"})
        info.append("Wikidata: %d filas, %d cosas, nuevas %d" % (len(B), len(W), len(L) - n0))
    except Exception as e:
        info.append("Wikidata ERROR %s" % e)
    # 4 · Wikidata: pinturas, murales y retablos -> marcan su iglesia/museo con «p», o un punto propio
    try:
        B = sparql("""SELECT ?i ?iLabel ?kLabel ?lugar ?lugarLabel ?co ?lco ?img WHERE { VALUES ?k { %s }
            ?i wdt:P31 ?k . { ?i wdt:P131+ wd:Q4018 } UNION { ?i wdt:P276 ?lugar . ?lugar wdt:P131+ wd:Q4018 }
            OPTIONAL { ?i wdt:P276 ?lugar . OPTIONAL { ?lugar wdt:P625 ?lco } } OPTIONAL { ?i wdt:P625 ?co } OPTIONAL { ?i wdt:P18 ?img }
            SERVICE wikibase:label { bd:serviceParam wikibase:language "es,eu,en". } }""" % " ".join("wd:" + c for c in PINT))
        P = collections.OrderedDict()
        for b in B:
            co = (b.get("co") or b.get("lco") or {}).get("value", "")
            m = re.match(r"Point\(([-\d.]+) ([-\d.]+)\)", co)
            if not m: continue
            lug = b.get("lugarLabel", {}).get("value", "") if b.get("lco") and not b.get("co") else ""
            key = lug or b["iLabel"]["value"]
            x = P.setdefault(key, {"la": float(m.group(2)), "lo": float(m.group(1)), "obras": [], "img": ""})
            o = b["iLabel"]["value"]
            if not re.fullmatch(r"Q\d+", o) and o not in x["obras"] and o != key: x["obras"].append(o)
            if b.get("img") and not x["img"]: x["img"] = urllib.parse.unquote(b["img"]["value"].rsplit("/", 1)[1])
        for k, x in P.items():
            if re.fullmatch(r"Q\d+", k): continue
            near = [o for o in L if km(x["la"], x["lo"], o["la"], o["lo"]) < 0.15 and (o["g"][0] in "ru" or norm(k) in o["_k"] or o["_k"] in norm(k))]
            obras = "; ".join(x["obras"][:6])
            if near:
                o = near[0]
                if "p" not in o["g"]: o["g"] += "p"
                if obras: o["obras"] = obras
            else:
                pon(L, {"n": k, "g": "p", "la": round(x["la"], 5), "lo": round(x["lo"], 5), "obras": obras, "img": x["img"], "src": "W"})
        info.append("Wikidata pinturas: %d filas, %d sitios" % (len(B), len(P)))
    except Exception as e:
        info.append("Wikidata pinturas ERROR %s" % e)
    # 4b · Wikipedia en español: artículos de Navarra que hablan de pinturas murales, frescos o pintura gótica
    try:
        T = set()
        for q in ['"pinturas murales" Navarra', '"pintura mural" Navarra', 'frescos iglesia Navarra', '"pinturas góticas" Navarra', '"pintura gótica" Navarra ermita', '"pinturas románicas" Navarra']:
            j = jget("https://es.wikipedia.org/w/api.php?action=query&list=search&format=json&srlimit=500&srnamespace=0&srsearch=" + urllib.parse.quote(q))
            for s in j.get("query", {}).get("search", []):
                if re.search(r"pintur|fresco", s.get("snippet", ""), re.I): T.add(s["title"])
        n = 0
        for o in L:
            tt = urllib.parse.unquote(o.get("wp", "").rsplit("/", 1)[-1]).replace("_", " ") if o.get("wp") else ""
            if tt and tt in T and o["g"][0] in "rfo" and "p" not in o["g"]:
                o["g"] += "p"; n += 1
        info.append("Wikipedia pinturas: %d artículos, %d sitios marcados" % (len(T), n))
    except Exception as e:
        info.append("Wikipedia pinturas ERROR %s" % e)
    # 5 · horario y precio de los museos del Gobierno (CKAN «Museos de Navarra»)
    try:
        pk = jget(CKAN + "package_show?id=museos-de-navarra-")["result"]
        for r in pk["resources"]:
            if not r.get("datastore_active"): continue
            F, _ = filas(r["id"])
            for f in F:
                nom = limpio(f.get("Nombre") or f.get("NOMBRE") or "")
                k = norm(nom)
                for o in L:
                    if "u" in o["g"] and k and (k in o["_k"] or o["_k"] in k):
                        o["hor"] = o.get("hor") or limpio(f.get("Horario") or f.get("HORARIO") or "", 400)
                        o["pre"] = o.get("pre") or limpio(f.get("Precio") or f.get("PRECIO") or f.get("Tarifas") or "", 300)
            break
    except Exception as e:
        info.append("CKAN museos ERROR %s" % e)
    L = depurar(L, info)
    L = conjuntos(L, info)
    # salida: filas cortas para que el archivo pese poco
    L = [o for o in L if 41.8 < o["la"] < 43.4 and -2.6 < o["lo"] < -0.6]
    # 9 dic. 2026 (Sonia): fuera lo que cae fuera de Navarra (p. ej. la «Ermita de San Elías» que Wikidata pone en
    # Arróniz pero está en Araotz, Oñati: 18 km fuera)
    try:
        S = silueta(); n0 = len(L)
        fuera = [o["n"] for o in L if not en_navarra(o["la"], o["lo"], S)]
        L = [o for o in L if en_navarra(o["la"], o["lo"], S)]
        info.append("Fuera de Navarra (quitados %d): %s" % (n0 - len(L), ", ".join(fuera[:40])))
    except Exception as e:
        info.append("Contorno de Navarra ERROR %s" % e)
    C = ["n", "g", "la", "lo", "loc", "tipo", "d", "url", "img", "wp", "tel", "dir", "hor", "pre", "obras", "cj", "src"]
    out = {"t": time.strftime("%Y-%m-%d"), "c": C, "p": [[o.get(c, "") for c in C] for o in sorted(L, key=lambda o: norm(o["n"]))]}
    cnt = collections.Counter(g for o in L for g in o["g"])
    info.append("TOTAL %d · por grupo: %s" % (len(L), dict(cnt)))
    open("web/cultura.js", "w", encoding="utf-8").write(
        "// Cultura y arte de Navarra: datos abiertos del Gobierno de Navarra (CC BY 4.0), IDENA y Wikidata (CC0). Generado por tools/cultura.py\n"
        "window.CULTURA=" + json.dumps(out, ensure_ascii=False, separators=(",", ":")) + ";\n")
    with open("tools/cultura_info.txt", "a", encoding="utf-8") as f:
        f.write("\n" + "=" * 90 + "\nDATOS\n" + "\n".join(info) + "\n")
        for g in "rfmpaoui":
            f.write("\n--- %s: %s\n" % (g, " | ".join(o["n"] + " (" + o["loc"] + ")" for o in L if g in o["g"])[:3000]))
    print("\n".join(info))


if __name__ == "__main__":
    if "--explorar" in sys.argv:
        explorar()
    else:
        datos()
