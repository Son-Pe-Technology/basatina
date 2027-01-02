# Deporte adaptado navarro: resultados oficiales de deportistas y clubes navarros
# (registro «Mejores resultados» del Gobierno de Navarra y la Fundación Miguel Induráin).
#  · Lee las 3 primeras páginas de resultados de «Dep. Adaptados» (20 por página, los más nuevos primero)
#    y las próximas competiciones de ese deporte.
#  · Junta en una fila a los deportistas del mismo equipo (misma fecha, competición, lugar y puesto).
#  · Escribe deporte/adaptado_resultados.json, que enseña la pantalla «Deporte adaptado» (web/deporte-adaptado.js).
#  · Si la web falla, se deja el archivo de la vez anterior.
# Se ejecuta con el robot de deporte (miércoles), en .github/workflows/deporte.yml.
import datetime, html, json, re, sys, urllib.request

BASE = "https://resultados.fundacionmiguelindurain.com"
LISTA = BASE + "/es/resultados?deporte=dep-adaptados"
PATH = "deporte/adaptado_resultados.json"
UA = {"User-Agent": "Mozilla/5.0 (BasatiNA; app de Navarra; robot semanal)"}
PAGINAS = 3


def get(url):
    req = urllib.request.Request(url, headers=UA)
    return urllib.request.urlopen(req, timeout=40).read().decode("utf-8", "replace")


def limpia(s):
    s = re.sub(r"<[^>]+>", " ", s or "")
    return re.sub(r"\s+", " ", html.unescape(s)).strip()


def enlace(s):
    m = re.search(r'href="([^"]+)"', s or "")
    return BASE + html.unescape(m.group(1)) if m and m.group(1).startswith("/") else ""


def filas(pagina):
    """Cada <li class="fila"> del registro → dict."""
    out = []
    for li in re.findall(r'<li class="fila[^"]*">(.*?)</li>\s*(?=<li class="fila|</ol>)', pagina, re.S):
        t = re.search(r'<time datetime="([^"]+)"[^>]*>(.*?)</time>', li, re.S)
        if not t:
            continue
        ini, _, fin = t.group(1).partition("/")
        puesto = re.search(r'class="fila__puesto[^"]*">(.*?)</div>', li, re.S)
        podio = bool(re.search(r'fila__puesto--podio', li))
        puesto = limpia(re.sub(r'<span class="solo-lectores">.*?</span>', "", puesto.group(1), flags=re.S)) if puesto else ""
        quien = re.search(r'class="fila__quien">\s*(<a[^>]*>.*?</a>)', li, re.S)
        club = re.search(r'class="fila__club">.*?(<a[^>]*>.*?</a>)', li, re.S)
        texto = re.search(r'class="fila__texto">(.*?)</p>', li, re.S)
        meta = re.search(r'class="fila__meta">(.*?)</p>', li, re.S)
        # meta: <a>deporte</a> <a>modalidad</a> <span>Deportistas|Técnicos|Clubes</span> <span>lugar</span> (el lugar puede faltar)
        mods = [limpia(x) for x in re.findall(r"<a[^>]*>(.*?)</a>", meta.group(1), re.S)] if meta else []
        spans = [limpia(x) for x in re.findall(r"<span[^>]*>(.*?)</span>", meta.group(1), re.S)] if meta else []
        out.append({
            "f": ini, "ff": fin or ini, "fecha": limpia(t.group(2)), "puesto": puesto,
            "quien": limpia(quien.group(1)) if quien else "", "url": enlace(quien.group(1)) if quien else "",
            "club": limpia(club.group(1)) if club else "",
            "texto": limpia(texto.group(1)) if texto else "",
            "podio": podio, "modalidad": mods[-1] if mods else "", "rol": spans[0] if spans else "",
            "lugar": spans[1] if len(spans) > 1 else ""})
    return out


def agrupa(L):
    """Los del mismo equipo, en una fila: «Fulano, Mengano y Zutano»."""
    G, orden = {}, []
    for x in L:
        base = re.sub(r"\s*\([^)]*\)", "", x["texto"])   # «Selección FEDC (2ª Entrenadora): …» → «Selección FEDC: …»
        k = (x["f"], x["ff"], x["lugar"], x["puesto"].rstrip("ºª"), base)
        if k not in G:
            G[k] = {"f": x["f"], "ff": x["ff"], "fecha": x["fecha"], "puesto": x["puesto"], "podio": x["podio"], "texto": base,
                    "lugar": x["lugar"], "modalidad": x["modalidad"], "quienes": [], "clubes": [], "url": x["url"]}
            orden.append(k)
        g = G[k]
        nom = x["quien"] + (" (técnica/o)" if x["rol"].lower().startswith("técnic") else "")
        if x["quien"] and nom not in g["quienes"]:
            g["quienes"].append(nom)
        if x["club"] and x["club"] not in g["clubes"]:
            g["clubes"].append(x["club"])
    return [G[k] for k in orden]


try:
    viejo = json.load(open(PATH))
except Exception:
    viejo = {"res": [], "prox": []}

try:
    L = []
    for n in range(1, PAGINAS + 1):
        L += filas(get(LISTA + ("&pagina=%d" % n if n > 1 else "")))
    if not L:
        raise ValueError("la página no trae resultados (¿ha cambiado la web?)")
    P = filas(get(LISTA + "&vista=proximas"))
    hoy = datetime.date.today().isoformat()
    out = {"t": hoy, "fuente": BASE + "/es/deporte/dep-adaptados",
           "res": agrupa(L), "prox": [x for x in agrupa(P) if x["ff"] >= hoy]}
    json.dump(out, open(PATH, "w"), ensure_ascii=False, indent=1)
    print("Deporte adaptado: %d resultados (%d filas), %d próximas" % (len(out["res"]), len(L), len(out["prox"])))
except Exception as e:
    print("Deporte adaptado: ERROR (%s), se deja el archivo anterior (%d resultados)" % (e, len(viejo.get("res", []))), file=sys.stderr)
