"""
Fotos, textos largos y cantos para las fichas de Flora y fauna (lo usa tools/especies.py).

  · Fotos: Wikimedia Commons (la foto principal de cada especie en Wikidata) e iNaturalist. Primero licencias libres
    (CC0, CC BY, CC BY-SA); si no hay ninguna, una de uso no comercial (marcada con "nc": 1 para poder quitarlas de golpe).
  · Textos: el artículo entero de Wikipedia en español, repartido en apartados (cómo es, dónde vive, qué come…). CC BY-SA 4.0.
  · Cantos: Wikimedia Commons, xeno-canto e iNaturalist (a través de GBIF), con su autor y licencia.
  · Nombres: iNaturalist (los que se usan en España) y Wikidata.
Todo se guarda en la caché («md») y se renueva por sextas partes cada mes.
"""
import re, time, json, html, threading, urllib.request, urllib.error, urllib.parse, concurrent.futures as cf

UA = {"User-Agent": "BasatiNA/1.0 (https://basatina.es; participa@basatina.es) app gratuita sobre Navarra"}
VER = 1
COMMONS = "https://commons.wikimedia.org/w/api.php?format=json&formatversion=2&"
WIKI = "https://es.wikipedia.org/w/api.php?format=json&formatversion=2&"
INAT = "https://api.inaturalist.org/v1/"
XC = "b1047888-ae52-4179-9dd5-5448ea342a24"      # conjunto de datos de xeno-canto en GBIF

def trozos(L, n):
    L = list(L)
    return [L[i:i + n] for i in range(0, len(L), n)]

def limpia(t):
    t = re.sub(r"<style.*?</style>", " ", str(t or ""), flags=re.S | re.I)
    t = html.unescape(re.sub(r"<[^>]+>", " ", t))
    t = re.sub(r"\.mw-parser-output.*", "", t)
    return re.sub(r"\s+", " ", t).strip()

def licencia(t):
    """Nombre corto de la licencia y si es: 1 libre · 2 no comercial · 0 no sirve."""
    x = str(t or "").lower().replace("_", "-").replace(" ", "-")
    if "publicdomain/zero" in x or "cc0" in x: return "CC0", 1
    if "publicdomain" in x or "public-domain" in x or x in ("pd",): return "Dominio público", 1
    m = re.search(r"(?:licenses/|cc-)(by(?:-nc)?(?:-nd|-sa)?)(?:[-/]v?(\d\.\d))?", x)
    if not m: return "", 0
    n = "CC " + m.group(1).upper() + (" " + m.group(2) if m.group(2) else "")
    return n, 2 if "-nc" in m.group(1) or "-nd" in m.group(1) else 1

RARO = re.compile(r"\.(svg|gif|tiff?|pdf|djvu|ogv|webm)$|\bmap\b|map[ _.]|mapa|distrib|range|verbreitung|museum|mhnt|skull|cr[aá]neo|\begg|illustr|k[öo]hler|sturm|thom[eé]|plate|drawing|dibujo|naumann|herbari|specimen|spores?\b|blason|stamp", re.I)

# ---------- Wikidata: foto, sonido, nombres, artículo e identificador de iNaturalist ----------
def wikidata(ks, get, INFO):
    R = {}
    for g in trozos(ks, 120):
        q = ('SELECT ?g ?img ?aud ?inat ?les ?leu ?art (SAMPLE(?vn) AS ?nc) WHERE{VALUES ?g{%s} ?i wdt:P846 ?g.'
             'OPTIONAL{?i wdt:P18 ?img}OPTIONAL{?i wdt:P51 ?aud}OPTIONAL{?i wdt:P3151 ?inat}'
             'OPTIONAL{?i rdfs:label ?les FILTER(lang(?les)="es")}OPTIONAL{?i rdfs:label ?leu FILTER(lang(?leu)="eu")}'
             'OPTIONAL{?i wdt:P1843 ?vn FILTER(lang(?vn)="es")}'
             'OPTIONAL{?art schema:about ?i; schema:isPartOf <https://es.wikipedia.org/>}} GROUP BY ?g ?img ?aud ?inat ?les ?leu ?art') % " ".join('"%s"' % k for k in g)
        j = get("https://query.wikidata.org/sparql?format=json&query=" + urllib.parse.quote(q), tries=5, timeout=90)
        for b in ((j or {}).get("results") or {}).get("bindings", []):
            v = {a: b[a]["value"] for a in b}
            r = R.setdefault(v["g"], {"img": [], "aud": []})
            for a in ("img", "aud"):
                if v.get(a):
                    f = urllib.parse.unquote(v[a].rsplit("/", 1)[1]).replace("_", " ")
                    if f not in r[a]: r[a].append(f)
            for a in ("inat", "les", "leu", "art", "nc"):
                if v.get(a): r.setdefault(a, v[a])
        time.sleep(1)
    INFO.append("Wikidata: %d de %d especies" % (len(R), len(ks)))
    return R

# ---------- Commons: dirección, autor y licencia de cada archivo ----------
def commons(files, get, sonido=False):
    R = {}
    for g in trozos(sorted(set(files)), 40):
        p = {"action": "query", "titles": "|".join("File:" + f for f in g)}
        if sonido: p.update({"prop": "videoinfo", "viprop": "url|extmetadata|derivatives|size", "viextmetadatafilter": "Artist|LicenseShortName|LicenseUrl"})
        else: p.update({"prop": "imageinfo", "iiprop": "url|extmetadata|size", "iiurlwidth": 960, "iiextmetadatafilter": "Artist|LicenseShortName|LicenseUrl"})
        j = get(COMMONS + urllib.parse.urlencode(p), tries=4)
        for pg in ((j or {}).get("query") or {}).get("pages", []):
            ii = (pg.get("videoinfo") or pg.get("imageinfo") or [None])[0]
            if not ii: continue
            m = ii.get("extmetadata") or {}
            lic, ok = licencia((m.get("LicenseUrl") or {}).get("value") or (m.get("LicenseShortName") or {}).get("value"))
            if not ok: lic, ok = licencia((m.get("LicenseShortName") or {}).get("value"))
            if not ok: continue
            o = {"a": limpia((m.get("Artist") or {}).get("value"))[:70] or "Wikimedia Commons", "l": lic, "s": ii.get("descriptionurl", "")}
            if sonido:
                mp3 = next((d.get("src") for d in ii.get("derivatives") or [] if str(d.get("transcodekey") or "") == "mp3" or "mp3" in str(d.get("type") or "") or "mpeg" in str(d.get("type") or "")), None)
                o["u"] = mp3 or ii.get("url", "")
                if o["u"].startswith("//"): o["u"] = "https:" + o["u"]
                if ii.get("duration"): o["d"] = round(ii["duration"])
            else:
                o["u"] = (ii.get("thumburl") or ii.get("url", "")).split("?")[0]
                o["t"] = o["u"].replace("/960px-", "/500px-") if "/960px-" in o["u"] else o["u"]
            if ok == 2: o["nc"] = 1
            R[pg["title"].split(":", 1)[1]] = o
        time.sleep(.5)
    return R

# ---------- iNaturalist: fotos y nombres ----------
_inat = threading.Lock()
def inat_get(ruta, get):
    with _inat:
        time.sleep(1.05)
        return get(INAT + ruta, tries=4)

def inat_foto(p):
    lic, ok = licencia("cc-" + p["license_code"].replace("cc-", "") if p.get("license_code") and p["license_code"] != "cc0" else p.get("license_code"))
    u = p.get("medium_url") or (p.get("url") or "").replace("/square.", "/medium.")
    if not ok or not u or "-ND" in lic: return None
    a = re.sub(r"^\(c\)\s*", "", limpia(p.get("attribution")), flags=re.I)
    a = re.split(r",\s*(?:some|no|all) rights|,\s*uploaded by", a, flags=re.I)[0].strip()[:70] or "iNaturalist"
    o = {"u": u.replace("/medium.", "/large."), "t": u, "a": a, "l": lic, "s": "https://www.inaturalist.org/photos/%s" % p.get("id")}
    if ok == 2: o["nc"] = 1
    return o

def inaturalist(ks, C, wd, get, INFO):
    ids = {k: wd.get(k, {}).get("inat") for k in ks}
    faltan = [k for k in ks if not ids[k]]
    for k in faltan:
        j = inat_get("taxa?rank=species&per_page=5&q=" + urllib.parse.quote(C[k]["s"]), get)
        for r in (j or {}).get("results", []):
            if r.get("name", "").lower() == C[k]["s"].lower(): ids[k] = str(r["id"]); break
    por = {}
    for k in ks:
        if ids[k]: por.setdefault(str(ids[k]), []).append(k)
    R = {}
    for loc in ("es", "eu"):
        for g in trozos(por, 30):
            j = inat_get("taxa/%s?locale=%s&preferred_place_id=6774" % (",".join(g), loc), get)
            for t in (j or {}).get("results", []):
                en = str(t.get("english_common_name") or "").lower()
                n = str(t.get("preferred_common_name") or "").strip()
                for k in por.get(str(t["id"]), []):
                    r = R.setdefault(k, {"ph": []})
                    if n and n.lower() not in (en, C[k]["s"].lower()): r[loc] = n
                    if loc == "es":
                        F = [x["photo"] for x in t.get("taxon_photos") or [] if x.get("photo")]
                        if t.get("default_photo"): F.insert(0, t["default_photo"])
                        vis = set()
                        for p in F:
                            if p.get("id") in vis: continue
                            vis.add(p.get("id")); o = inat_foto(p)
                            if o: r["ph"].append(o)
    # sin foto libre en la ficha de iNaturalist: se busca una observación bien identificada
    for k in ks:
        if ids[k] and not any(not f.get("nc") for f in R.get(k, {}).get("ph", [])) and not wd.get(k, {}).get("img"):
            j = inat_get("observations?quality_grade=research&photo_license=cc0,cc-by,cc-by-sa&order_by=votes&per_page=3&taxon_id=%s" % ids[k], get)
            L = [o for o in (inat_foto(p) for r in (j or {}).get("results", []) for p in (r.get("photos") or [])[:1]) if o]
            if L: R.setdefault(k, {"ph": []})["ph"][:0] = L
    # nombre en euskera igual al castellano: no es euskera
    for r in R.values():
        if r.get("eu") and r.get("eu") == r.get("es"): r.pop("eu")
    INFO.append("iNaturalist: %d especies (buscadas por nombre: %d)" % (len(R), len(faltan)))
    return R

# ---------- Wikipedia: el artículo por apartados ----------
AP = [("Cómo es", r"descripci|caracter[ií]st|morfolog|identificaci|aspecto|apariencia|anatom"),
      ("Dónde vive", r"distribuci|h[aá]bitat|ecolog"),
      ("Qué come", r"aliment|dieta|nutrici"),
      ("Cómo se reproduce", r"reproducc|cr[ií]a|nidific|ciclo|biolog[ií]a reprod|polinizaci|floraci"),
      ("Cómo se comporta", r"comportam|costumbre|migraci|h[aá]bitos|\bcanto|\bvoz\b|vocaliz"),
      ("Usos y tradición", r"\busos?\b|cultivo|gastronom|cultura|folclor|simbolog"),
      ("Cómo está", r"conservaci|amenaza|protecci|estado de la"),
      ("De dónde viene su nombre", r"etimolog")]
NO_AP = re.compile(r"medicin|propiedad|farmac|principios|toxic|qu[ií]mic|galer|referenc|v[eé]ase|enlaces|bibliogr|taxonom|subesp|sinonim|variedad", re.I)

MEDIC = re.compile(r"medicin|terap|c[aá]ncer|tumor|afecci[oó]n|infusi[oó]n|curativ|diur[eé]tic|antis[eé]ptic|inflamator|remedio|farmac|embaraz|dolor|astringent|digestiv|sedant|laxant", re.I)

def corta(t, n):
    if len(t) <= n: return t
    c = t[:n]; i = max(c.rfind(". "), c.rfind(".» "))
    return c[:i + 1] if i > n * .4 else c.rsplit(" ", 1)[0] + "…"

def texto(k, C, wd, tipo, get):
    art = wd.get(k, {}).get("art") or (C[k].get("w") or {}).get("u")
    if not art: return None
    tit = urllib.parse.unquote(art.rsplit("/wiki/", 1)[-1])
    j = get(WIKI + urllib.parse.urlencode({"action": "query", "prop": "extracts", "explaintext": 1, "redirects": 1, "titles": tit}), tries=5)
    pg = (((j or {}).get("query") or {}).get("pages") or [{}])[0]; x = pg.get("extract")
    if not x: return None
    P = re.split(r"\n==\s*([^=].*?)\s*==\n", "\n" + x)
    fuera = MEDIC if tipo != "Setas" else re.compile(MEDIC.pattern + r"|comestib|culinar|gastron|cocina|sabor|consum|delicios", re.I)
    def par(t):
        t = re.sub(r"\n===+.*?===+\n?", "\n", "\n" + t + "\n")
        t = re.sub(r"\{\\displaystyle.*?\}|\[\d+\]|​", "", t)
        t = re.sub(r"\(\s*[,;]?\s*\)", "", t)
        L = [re.sub(r"\s+", " ", l).strip() for l in t.split("\n")]
        t = " ".join(l if re.search(r"[.!?:;»)]$", l) else l + "." for l in L if len(l) > 2)
        t = re.sub(r"\s*\([^()]*\b(?:foto|imagen|figura|v[eé]ase)\b[^()]*\)", "", t)
        # fuera las frases de remedios y, en las setas, las de comerlas (salvo las que avisan de que es tóxica)
        F = re.split(r"(?<=[.!?])\s+(?=[A-ZÁÉÍÓÚÑ¿¡])", t)
        return " ".join(f for f in F if (not fuera.search(f) or re.search(r"t[oó]xic|venen|mortal", f, re.I)) and not re.search(r"foto (?:de|a) la|(?:imagen|figura) (?:de|a) la", f))
    intro = par(P[0]); R = {}
    for t, c in zip(P[1::2], P[2::2]):
        if NO_AP.search(t): continue
        for nom, rx in AP:
            if re.search(rx, t, re.I):
                if nom == "Usos y tradición" and tipo != "Flora": break   # en setas y animales, no: es la parte delicada
                c = par(c)
                if len(c) > 40: R[nom] = (R.get(nom, "") + " " + c).strip()
                break
    tx = [["", corta(intro, 700)]] if len(intro) > 30 else []
    tx += [[nom, corta(R[nom], 900)] for nom, _ in AP if R.get(nom)]
    return {"tx": tx, "u": "https://es.wikipedia.org/wiki/" + urllib.parse.quote(pg.get("title", tit).replace(" ", "_"))} if tx else None

# nombres de aquí para las especies más conocidas, y palabras que delatan un nombre de América
AMERICA = re.compile(r"acocil|catarina|guajolote|nanacate|chapul[ií]n|mayate|zacate|quelite|palomilla|chipe|jicote|zopilote|mestizo|yerba|dormilon|motas|oyamel|coyote|chipotle|chivitos|cucumelo|tejamanil|pelom[eé]n|de la papa|repisa|cochinilla roller|diente de le[oó]n com[uú]n|abejorro carpintero", re.I)
NOMBRES = {"Procambarus clarkii": "Cangrejo rojo americano", "Austropotamobius pallipes": "Cangrejo de río autóctono", "Apis mellifera": "Abeja de la miel", "Sus scrofa": "Jabalí",
 "Sciurus vulgaris": "Ardilla roja", "Boletus edulis": "Hongo blanco", "Coccinella septempunctata": "Mariquita de siete puntos", "Fagus sylvatica": "Haya", "Quercus ilex": "Encina", "Bellis perennis": "Margarita",
 "Schizophyllum commune": "Esquizofilo común", "Stereum hirsutum": "Estereo peludo", "Fomes fomentarius": "Hongo yesquero", "Lactarius deliciosus": "Níscalo", "Calocybe gambosa": "Perretxiko", "Amanita phalloides": "Oronja verde",
 "Amanita muscaria": "Matamoscas", "Amanita caesarea": "Oronja", "Cantharellus cibarius": "Rebozuelo", "Pleurotus eryngii": "Seta de cardo", "Macrolepiota procera": "Parasol", "Cornu aspersum": "Caracol común", "Lutra lutra": "Nutria",
 "Vulpes vulpes": "Zorro", "Meles meles": "Tejón", "Erinaceus europaeus": "Erizo", "Capreolus capreolus": "Corzo", "Cervus elaphus": "Ciervo", "Ursus arctos": "Oso pardo", "Turdus merula": "Mirlo común", "Taraxacum officinale": "Diente de león",
 "Papaver rhoeas": "Amapola", "Urtica dioica": "Ortiga", "Rubus ulmifolius": "Zarzamora", "Rosa canina": "Rosal silvestre", "Taxus baccata": "Tejo", "Ilex aquifolium": "Acebo", "Quercus robur": "Roble", "Castanea sativa": "Castaño",
 "Pteridium aquilinum": "Helecho común", "Vespa velutina": "Avispa asiática", "Vespa crabro": "Avispón europeo", "Mantis religiosa": "Mantis religiosa", "Lucanus cervus": "Ciervo volante", "Rosalia alpina": "Rosalia alpina", "Tettigonia viridissima": "Saltamontes verde", "Gryllus campestris": "Grillo campestre"}

# nombres repasados a mano (mandan sobre todos): tools/especies_nombres.json, «científico»: «nombre». Se puede editar en GitHub
try: NOMBRES.update(json.load(open("tools/especies_nombres.json", encoding="utf-8")))
except Exception as e: print("especies_nombres.json:", e)

def nombre(n, sci):
    """Deja el nombre común limpio; si en realidad es un nombre científico, devuelve el científico de la ficha."""
    if NOMBRES.get(sci): return NOMBRES[sci]
    n = re.sub(r"\bde el\b", "del", re.sub(r"\s+", " ", str(n or "").replace("\u00ad", ""))).strip().strip('"«»').split(";")[0].strip()
    if "," in n and not re.search(r"\bde\b.*,", n): n = n.split(",")[0].strip()
    if not n or AMERICA.search(n): return sci
    w, c = n.lower().split(" "), sci.lower().split(" ")
    raiz = lambda x: re.sub(r"(us|um|is|a|e)$", "", x)
    latin = len(w) == 2 and len(c) > 1 and w[1] != "de" and (
        w[1] == c[1] or (raiz(w[1]) == raiz(c[1]) and w[1] != "común" and re.search(r"(us|um|is)$", w[1]))
        or (w[0] == c[0] and re.search(r"(us|um|is|ae|i|ens|ans|ex|ior|ata)$", w[1])) or (re.search(r"(us|um|is|on)$", w[0]) and re.search(r"(us|um|is|ae|i)$", w[1])))
    if re.search(r"[(×]|subsp|\bvar\.|\bex$", n) or latin: return sci
    if len(w) == 1 and w[0] == c[0] and w[0] not in ("salvia", "verbena", "valeriana", "avena", "saponaria", "rubia", "pulmonaria", "bistorta", "carlina", "retama", "arenaria", "malva", "gobio"): return sci
    if " " in n and not re.search(r"\b(?:de|del|de la|San|Santa) [A-ZÁÉÍÓÚ]", n): n = w[0] + " " + " ".join(w[1:])
    elif " " in n:   # «Culebra de Escalera» -> «Culebra de escalera», pero «Víbora de Seoane» se queda
        n = re.sub(r"\b(Cola|Turbera|Escalera|Collar|Banda|Hoja|Cuatro|Puntas|Ojos|Tubo|Invernadero|Puente|Jard[ií]n|Europea|Mediterr[aá]nea|Barrada|Roja|Larga|Claras|Estrecha|Manchas|Oscuras|Blancas|Austr[ií]aco|Quel[ií]ceros|Verdes|Pajaro|Gato|Río|Invierno|Madera|P[uú]rpura|Pájaro|Espada|Occidental)\b", lambda m: m.group(1).lower(), n)
    return n[:1].upper() + n[1:]

# ---------- cantos: xeno-canto e iNaturalist a través de GBIF ----------
SON = {"Aves": 2, "Anfibios": 1, "Saltamontes y grillos": 1, "Mamíferos": 1, "Chinches y cigarras": 1}
MUESTRA = []
def con_sonido(k, C, lista):
    g = lista[k]["g"]
    return g in SON and (g != "Chinches y cigarras" or C[k].get("fam") == "Cicadidae")

# ---------- el color de la ficha, sacado de su foto ----------
def color(u, bajo_tierra=None):
    try:
        import io, colorsys
        from PIL import Image
        q = urllib.request.Request(u.replace("/500px-", "/120px-").replace("/medium.", "/small."), headers=UA)
        for i in range(5):      # Wikimedia frena si se piden muchas seguidas: se espera y se repite
            try: b = urllib.request.urlopen(q, timeout=30).read(); break
            except urllib.error.HTTPError as e:
                if e.code != 429 or i == 4: raise
                time.sleep(5 * (i + 1))
        im = Image.open(io.BytesIO(b)).convert("RGB")
        w, h = im.size; im = im.crop((int(w * .22), int(h * .2), int(w * .78), int(h * .8))).resize((60, 60))
        H = {}
        for (r, g, b) in im.getdata():
            hh, l, s = colorsys.rgb_to_hls(r / 255, g / 255, b / 255)
            if l < .12 or l > .93 or s < .16: continue
            c = H.setdefault(int(hh * 24) % 24, [0, 0, 0, 0]); p = s * (1 - abs(l - .5))
            c[0] += p; c[1] += r * p; c[2] += g * p; c[3] += b * p
        if not H: return None
        # el verde y el azul suelen ser el fondo: cuentan menos, para que gane el color del animal o de la flor
        k = max(H, key=lambda i: H[i][0] * (.3 if 4 <= i <= 9 else .4 if 12 <= i <= 16 else 1)); c = H[k]
        hh, l, s = colorsys.rgb_to_hls(*(x / c[0] / 255 for x in c[1:]))
        s = min(.82, max(.38, s * 1.25)); amar = 40 / 360 <= hh <= 62 / 360 and s > .6 and l > .42
        l = .55 if amar else min(.40, max(.24, l * .85))
        def lum(v): return v / 12.92 if v <= .03928 else ((v + .055) / 1.055) ** 2.4
        while True:
            R = colorsys.hls_to_rgb(hh, l, s)
            if amar or 1.05 / (.2126 * lum(R[0]) + .7152 * lum(R[1]) + .0722 * lum(R[2]) + .05) >= 5 or l < .1: break
            l -= .015
        return "#%02x%02x%02x" % tuple(round(x * 255) for x in R)
    except Exception:
        return None

def sonidos(k, get, rapido=False):
    """rapido: una sola consulta corta a GBIF (con las de fuera de Navarra, las tres largas tardaban horas)."""
    V = []
    base = "https://api.gbif.org/v1/occurrence/search?mediaType=Sound&limit=%d&taxonKey=%s" % (40 if rapido else 150, k)
    for ex, pt in ((("", 0),) if rapido else (("&country=ES", 3), ("&continent=EUROPE", 1), ("", 0))):
        j = get(base + ex, tries=2, timeout=40) if rapido else get(base + ex, tries=4)
        for r in (j or {}).get("results", []):
            for m in r.get("media") or []:
                u = m.get("identifier") or ""
                if m.get("type") != "Sound" or not u.startswith("http"): continue
                if len(MUESTRA) < 6: MUESTRA.append({a: r.get(a) for a in ("datasetKey", "behavior", "country", "recordedBy", "references", "occurrenceRemarks", "license")} | {"media": m})
                if not re.search(r"\.(mp3|m4a|wav)(\?|$)", u, re.I): continue
                lic, ok = licencia(m.get("license") or r.get("license"))
                if not ok: continue
                c = str(r.get("behavior") or r.get("occurrenceRemarks") or "").lower()
                tipo = "Canto" if re.search(r"\bsong|canto|subsong|calling song", c) else "Reclamo" if "call" in c else ""
                p = pt + (4 if ok == 1 else 0) + (3 if tipo == "Canto" else 1 if tipo else 0) + (2 if ".mp3" in u.lower() else 0) - (6 if ".wav" in u.lower() else 0) + (1 if r.get("datasetKey") == XC else 0)
                a = limpia(m.get("creator") or m.get("rightsHolder") or r.get("recordedBy"))[:70]
                o = {"u": u, "a": a or "xeno-canto", "l": lic, "s": m.get("references") or r.get("references") or "https://www.gbif.org/occurrence/%s" % r.get("key")}
                if tipo: o["t"] = tipo
                if ok == 2: o["nc"] = 1
                V.append((p, o))
        if len(V) >= 8: break
    V.sort(key=lambda x: -x[0])
    L = []; vis = set()
    for _, o in V:
        t = o.get("t", "")
        if t in vis: continue
        vis.add(t); L.append(o)
    return sorted(L[:2], key=lambda o: 0 if o.get("t") == "Canto" else 1)

# ---------- caché ligera: las fotos, textos y cantos ya están en docs/especies/, no se guardan dos veces ----------
def rehidrata(cache, ruta, n):
    T = {}
    for k, c in cache.items():
        m = c.get("md") if isinstance(c, dict) else None
        if not m or not str(k).isdigit(): continue
        i = int(k) % n
        if i not in T:
            try: T[i] = json.load(open(ruta % i, encoding="utf-8"))
            except Exception: T[i] = {}
        f = T[i].get(k)
        if f:
            for a in ("ph", "au", "tx", "u"):
                if f.get(a): m.setdefault(a, f[a])
        elif not m.get("ph") and not m.get("nada"): m["v"] = 0      # falta el detalle: se vuelve a pedir

def guarda_ligera(cache, fich):
    L = {}
    for k, c in cache.items():
        c = dict(c)
        if isinstance(c.get("md"), dict):
            m = c["md"]; c["md"] = {a: b for a, b in m.items() if a not in ("ph", "au", "tx", "u")}
            if not m.get("ph"): c["md"]["nada"] = 1
        L[k] = c
    json.dump(L, open(fich, "w", encoding="utf-8"), ensure_ascii=False, separators=(",", ":"))

# ---------- primero, la foto que mejor enseña la especie: ni pollos, ni hembras (casi siempre más pardas), ni nidos ----------
PEOR = re.compile(r"juv|immat|female|femelle|hembra|weibch|chick|_nest|_egg|huevo|jeune|jungvog|larva|caterpill|raupe|_pupa|dead|track|feather|taxiderm|stuffed|in_flight|_hand\b|first_summer", re.I)
def ordena(md):
    ph = md.get("ph") or []
    if len(ph) < 2: return
    n = sorted(ph, key=lambda f: 1 if "commons.wikimedia" in f.get("s", "") and PEOR.search(f["s"]) else 0)
    if n[0] is not ph[0]: md.pop("cl", None)
    md["ph"] = n

# ---------- setas: rasgos (láminas, esporada…) y aviso de tóxica, de Wikidata (CC0) ----------
# De Wikidata solo se cree lo malo: si dice «tóxica» se avisa; si dice «comestible» NO se usa. Lo que se come lo dice el BOE (web/flora-fauna.js).
RAS = {"P783": "Debajo del sombrero", "P784": "Sombrero", "P785": "Láminas y pie", "P786": "Pie", "P787": "Color de las esporas", "P788": "De qué vive"}
VAL = {"gills": "láminas", "lamella": "láminas", "semi-spherical": "media esfera", "no mushroom cap": "no tiene", "olive brown": "marrón oliva", "bordeaux": "burdeos", "pinkish-brown": "marrón rosado", "red-orange": "rojo anaranjado", "reticulate": "con dibujo de red", "nematophagous": "de gusanos microscópicos que atrapa", "pores": "poros", "teeth": "aguijones", "ridges": "pliegues", "smooth": "liso", "gleba": "gleba (masa de esporas por dentro)",
 "convex": "convexo", "flat": "plano", "depressed": "hundido en el centro", "conical": "cónico", "campanulate": "acampanado", "umbonate": "con un bulto en el centro", "umbilicate": "con ombligo", "infundibuliform": "en forma de embudo", "ovate": "ovalado", "offset": "de lado",
 "free": "láminas libres, sin tocar el pie", "adnate": "láminas pegadas al pie", "adnexed": "láminas que casi no tocan el pie", "decurrent": "láminas que bajan por el pie", "sinuate": "láminas con una muesca junto al pie", "emarginate": "láminas con una muesca junto al pie", "subdecurrent": "láminas que bajan un poco por el pie", "seceding": "láminas que se despegan del pie", "bare": "desnudo", "ring": "con anillo", "volva": "con volva", "ring and volva": "con anillo y volva", "cortina": "con cortina (velo fino)",
 "white": "blanco", "cream": "crema", "yellow": "amarillo", "yellow-orange": "amarillo anaranjado", "pink": "rosa", "salmon": "salmón", "ochre": "ocre", "buff": "ante", "tan": "tostado", "brown": "marrón", "red-brown": "marrón rojizo", "reddish-brown": "marrón rojizo", "yellow-brown": "marrón amarillento", "olive": "oliva", "olive-brown": "marrón oliva", "green": "verde", "black": "negro", "blackish-brown": "marrón negruzco", "purple": "púrpura", "purple-black": "negro violáceo", "purple-brown": "marrón violáceo",
 "saprotrophic": "de restos muertos (madera, hojas o estiércol)", "mycorrhizal": "unida a las raíces de los árboles", "ectomycorrhiza": "unida a las raíces de los árboles", "parasitic": "de otros seres vivos (parásita)"}
def vale(en):
    x = re.sub(r"\s*\(.*?\)", "", en.lower()).strip()
    x = re.sub(r"\s+(fungus|fungi|hymenium attachment|mushroom cap|hymenium|cap|stipe|spore print|gills?|lamellae|mushroom|nutrition|attachment)$", "", x) if x not in ("gills",) else x
    y = re.sub(r"^(spore print|cap|hymenium|stipe)\s+", "", x)
    return VAL.get(en.lower().strip()) or VAL.get(x) or VAL.get(y) or VAL.get(y.rstrip("s")) or VAL.get(y + "s") or (VAL["saprotrophic"] if "sapro" in y else VAL["mycorrhizal"] if "mycorr" in y else VAL["parasitic"] if "parasit" in y else None)
def rasgos(C, lista, get, INFO):
    from collections import Counter
    ks = [k for k in C if lista[k]["tipo"] == "Setas" and (C[k].get("md") or {}).get("ph") and C[k]["md"].get("rv") != 2]
    cta = Counter(); tox = 0; mal = 0
    for g in trozos(ks, 100):
        q = ('SELECT ?g ?p ?en WHERE{VALUES ?g{%s} VALUES ?p{wdt:P783 wdt:P784 wdt:P785 wdt:P786 wdt:P787 wdt:P788 wdt:P789} ?i wdt:P846 ?g; ?p ?v. ?v rdfs:label ?en FILTER(lang(?en)="en")}') % " ".join('"%s"' % k for k in g)
        j = get("https://query.wikidata.org/sparql?format=json&query=" + urllib.parse.quote(q), tries=4, timeout=90)
        if j is None: mal += len(g); continue
        D = {}
        for b in (j.get("results") or {}).get("bindings", []):
            D.setdefault(b["g"]["value"], {}).setdefault(b["p"]["value"].rsplit("/", 1)[1], []).append(b["en"]["value"])
        for k in g:
            m = C[k]["md"]; d = D.get(k, {}); m["ra"] = []; m["rv"] = 2; m.pop("tox", None)
            for p, tit in RAS.items():
                V = []
                for en in d.get(p, []):
                    v = vale(en); cta[(p, en, v or "¿?")] += 1
                    if v and v not in V: V.append(v)
                if V: m["ra"].append([tit, " o ".join(V[:3])])
            for en in d.get("P789", []):
                cta[("P789", en, "")] += 1
                if re.search(r"poison|deadly|lethal|toxic|psychoactiv|psychotrop|hallucin", en, re.I) and not re.search(r"non-?toxic|not poison", en, re.I): m["tox"] = 1
            tox += m.get("tox", 0)
        time.sleep(1)
    INFO.append("Rasgos de setas: %d miradas · %d tóxicas según Wikidata · sin respuesta: %d" % (len(ks), tox, mal))
    for (p, en, v), n in cta.most_common(120): INFO.append("  rasgo %s · %s -> %s: %d" % (p, en, v, n))

# ---------- todo junto ----------
def completa(C, lista, cache, get, INFO, tope=None):
    """tope: segundos; pasado ese tiempo no se empieza otro lote (lo que falte se hace la próxima vez)."""
    mes = time.gmtime().tm_year * 12 + time.gmtime().tm_mon
    ks = [k for k in C if (C[k].get("md") or {}).get("v") != VER or (int(k) % 6 == mes % 6 and C[k]["md"].get("mes") != mes)]
    ks += [k for k in C if (C[k].get("md") or {}).get("aup") and k not in set(ks)]
    INFO.append("Fotos, textos y cantos: %d por mirar de %d" % (len(ks), len(C)))
    t0 = time.time()
    def paso(n): print("%5d s · %s" % (time.time() - t0, n), flush=True)
    for num, lote in enumerate(trozos(ks, 900 if not tope else 500)):
        if tope and time.time() - t0 > tope:
            INFO.append("Tiempo agotado: quedan %d especies para la próxima vez" % (len(ks) - num * 500)); break
        wd = wikidata(lote, get, INFO); paso("wikidata")
        fo = commons([f for k in lote for f in wd.get(k, {}).get("img", []) if not RARO.search(f)][:], get); paso("commons fotos")
        so = commons([f for k in lote if con_sonido(k, C, lista) for f in wd.get(k, {}).get("aud", [])], get, True); paso("commons sonidos")
        inn = inaturalist(lote, C, wd, get, INFO); paso("inaturalist")
        with cf.ThreadPoolExecutor(3) as ex:
            tx = dict(zip(lote, ex.map(lambda k: texto(k, C, wd, lista[k]["tipo"], get), lote)))
        paso("wikipedia")
        cs = [k for k in lote if con_sonido(k, C, lista)]
        pend = set()
        if tope:   # las de fuera: solo pájaros y ranas sin sonido en Wikimedia, y 12 minutos por lote como mucho
            cs = [k for k in cs if lista[k]["g"] in ("Aves", "Anfibios") and not any(f in so for f in wd.get(k, {}).get("aud", []))]
        fin = time.time() + 720
        def canto(k):
            if tope and time.time() > fin: pend.add(k); return []
            return sonidos(k, get, bool(tope))
        with cf.ThreadPoolExecutor(4) as ex: au = dict(zip(cs, ex.map(canto, cs)))
        paso("cantos: %d buscados, %d sin mirar" % (len(cs) - len(pend), len(pend)))
        for k in lote:
            w, i = wd.get(k, {}), inn.get(k, {}); d = {"v": VER, "mes": mes}
            A = [fo[f] for f in w.get("img", []) if f in fo]; B = i.get("ph", [])
            # insectos y arañas: en Commons abundan los ejemplares de colección; mejor la foto en el campo de iNaturalist
            L = B + A if lista[k]["g"] not in ("Aves", "Mamíferos", "Peces", "Reptiles", "Anfibios") else A + B
            li = [f for f in L if not f.get("nc")]
            L = li or ([] if lista[k]["tipo"] == "Setas" else L)     # setas: solo fotos libres del todo (Pedro, 27 dic. 2026)
            if L: d["ph"] = L[:4]
            S = [so[f] for f in w.get("aud", []) if f in so and not so[f].get("nc")][:1]
            G = au.get(k) or []
            # primero un canto bien etiquetado; si no hay, el de Wikimedia
            S = (G + S) if any(x.get("t") == "Canto" for x in G) else (S + G)
            if S: d["au"] = S[:SON[lista[k]["g"]]]
            if tx.get(k): d.update(tx[k])
            if k in pend: d["aup"] = 1     # canto pendiente: se mira la próxima vez
            tw = urllib.parse.unquote((w.get("art") or "").rsplit("/wiki/", 1)[-1]).replace("_", " ").split(" (")[0]
            if tw.lower() == C[k]["s"].lower() or re.match(r"^[A-Z][a-z]+ [a-z]+$", tw) and tw.split(" ")[0] in (C[k]["s"].split(" ")[0],) or tw.split(" ")[0] == C[k]["s"].split(" ")[0]: tw = ""
            if AMERICA.search(i.get("es") or ""): i.pop("es")
            es = NOMBRES.get(C[k]["s"]) or (tw if lista[k]["g"] in ("Aves", "Mamíferos", "Reptiles", "Anfibios", "Peces") else "") or i.get("es") or tw or (w.get("les") if w.get("les") and w["les"].lower() != C[k]["s"].lower() and not re.match(r"^[A-Z][a-z]+ [a-z-]+$", w["les"]) else "") or (w.get("nc") if not AMERICA.search(w.get("nc") or "") and (w.get("nc") or "").split(" ")[0] != C[k]["s"].split(" ")[0] else "")
            if es: d["es"] = es
            eu = i.get("eu") or (w.get("leu") if w.get("leu") and w["leu"].lower() != C[k]["s"].lower() else "")
            if eu and eu.split(" ")[0] != C[k]["s"].split(" ")[0]: d["eu"] = eu
            viejo = cache[k].get("md") or {}
            for a in ("ph", "au", "tx", "u", "es", "eu", "ra", "tox"):       # si hoy ha fallado algo, se queda lo de antes
                if a not in d and viejo.get(a): d[a] = viejo[a]
            cache[k]["md"] = d
        with cf.ThreadPoolExecutor(4) as ex:
            cp = [k for k in lote if cache[k]["md"].get("ph")]
            for k, c in zip(cp, ex.map(lambda k: color(cache[k]["md"]["ph"][0]["t"]), cp)):
                if c: cache[k]["md"]["cl"] = c
        paso("colores")
        print("lote %d hecho" % (num + 1), flush=True)
    for k in C: ordena(C[k].get("md") or {})
    sc = [k for k in C if (C[k].get("md") or {}).get("ph") and not C[k]["md"].get("cl")]
    with cf.ThreadPoolExecutor(4) as ex:
        for k, c in zip(sc, ex.map(lambda k: color(C[k]["md"]["ph"][0]["t"]), sc)):
            if c: C[k]["md"]["cl"] = c
    INFO.append("Colores calculados al final: %d" % len(sc))
    rasgos(C, lista, get, INFO)
    for m in MUESTRA: INFO.append("muestra de sonido: " + json.dumps(m, ensure_ascii=False)[:900])
    return {k: C[k].get("md") or {} for k in C}
