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
    for capa in ["IDENA:DOTACI_Sym_Monumentos", "IDENA:DOTACI_Sym_OficTurismo", "IDENA:DOTACI_Sym_Museos"]:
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
    q = urllib.parse.urlencode({"service": "WFS", "version": "2.0.0", "request": "GetFeature", "typeNames": capa,
                                "outputFormat": "application/json", "srsName": "EPSG:4326"})
    return jget(WFS + "?" + q, timeout=300)


if __name__ == "__main__":
    if "--explorar" in sys.argv:
        explorar()
    else:
        print("aún sin --datos")
