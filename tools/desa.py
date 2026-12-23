"""
❤️ Puntos DESA (desfibriladores) de Navarra para BasatiNA (21 dic. 2026, lo pidió Sonia).

  python3 tools/desa.py   ->  web/desa.js  y  tools/desa_info.txt

Fuentes (se juntan y se quitan los repetidos a menos de 40 m):
  · IDENA, «Desfibriladores (foro EELL-SITNA)» (IDEMUN_Sym_Desfibriladores, CC BY 4.0): de momento solo trae los municipios del grupo de trabajo.
  · OpenStreetMap (emergency=defibrillator, © colaboradores de OpenStreetMap, ODbL): los que ha ido apuntando la gente.
No hay un registro oficial público con todos los de Navarra: puede faltar alguno.
Lo ejecuta GitHub Actions (.github/workflows/desa.yml) cada semana. Necesita: pip install pyshp pyproj
"""
import io, json, math, re, sys, time, zipfile, urllib.request, urllib.parse
UA = {"User-Agent": "BasatiNA/1.0 (+https://github.com/Son-Pe-Technology/basatina)"}
INFO = []
SERVIDORES = ["https://overpass-api.de/api/interpreter", "https://overpass.private.coffee/api/interpreter", "https://maps.mail.ru/osm/tools/overpass/api/interpreter"]
Q = '[out:json][timeout:300];area["ISO3166-2"="ES-NA"]->.a;nwr["emergency"="defibrillator"](area.a);out center tags;'

def get(u, data=None, t=180):
    for i in range(3):
        try: return urllib.request.urlopen(urllib.request.Request(u, data=data, headers=UA), timeout=t).read()
        except Exception as e: print("reintento", i + 1, u, e, flush=True); time.sleep(10 * (i + 1))
    return None

def bis(s): return re.sub(r"\s*/\s*.*$", "", str(s or "")).strip()   # «Semiautomático / Erdi automatikoa» -> «Semiautomático»

def idena():
    import shapefile
    from pyproj import Transformer
    tr = Transformer.from_crs("EPSG:25830", "EPSG:4326", always_xy=True); out = []
    b = get("https://idena.navarra.es/descargas/IDEMUN_Sym_Desfibriladores.zip")
    if not b: INFO.append("IDENA: no responde"); return out
    z = zipfile.ZipFile(io.BytesIO(b)); g = lambda e: io.BytesIO(z.read([n for n in z.namelist() if n.lower().endswith(e)][0]))
    sf = shapefile.Reader(shp=g(".shp"), dbf=g(".dbf"), encoding="cp1252"); C = [f[0] for f in sf.fields[1:]]
    for sr in sf.iterShapeRecords():
        a = dict(zip(C, sr.record))
        if not sr.shape.points: continue
        lo, la = tr.transform(*sr.shape.points[0])
        out.append({"n": str(a.get("LUGAR") or "Desfibrilador").strip(), "m": str(a.get("MUNICIPIO") or "").strip(), "h": str(a.get("ACCESO") or "").strip(),
                    "tp": bis(a.get("TIPO")), "pt": [round(la, 5), round(lo, 5)], "f": "IDENA"})
    INFO.append("IDENA: %d (campos %s)" % (len(out), C)); return out

def osm():
    for s in SERVIDORES:
        b = get(s, urllib.parse.urlencode({"data": Q}).encode(), 400)
        if not b: continue
        try: E = json.loads(b)["elements"]
        except Exception as e: INFO.append("OSM %s: %s" % (s, e)); continue
        out = []
        for e in E:
            t = e.get("tags", {}); la, lo = (e.get("lat"), e.get("lon")) if "lat" in e else (e.get("center", {}).get("lat"), e.get("center", {}).get("lon"))
            if la is None: continue
            n = t.get("name") or t.get("operator") or "Desfibrilador"
            donde = t.get("defibrillator:location:es") or t.get("defibrillator:location") or t.get("description:es") or t.get("description") or ""
            h = t.get("opening_hours", ""); h = "24 horas" if h.strip() == "24/7" else h
            ac = {"yes": "Acceso libre", "public": "Acceso libre", "customers": "Solo clientes", "private": "Privado", "permissive": "Acceso libre"}.get(t.get("access", ""), "")
            out.append({"n": n.strip(), "m": t.get("addr:city", ""), "d": " ".join(x for x in [t.get("addr:street", ""), t.get("addr:housenumber", "")] if x),
                        "w": donde.strip(), "h": h, "ac": ac, "dentro": t.get("indoor") == "yes", "pt": [round(la, 5), round(lo, 5)], "f": "OSM"})
        INFO.append("OSM (%s): %d" % (s, len(out))); return out
    INFO.append("OSM: ningún servidor respondió"); return []

# tools/desa_rapida.json: desfibriladores vistos en la app RÁPIDA del Gobierno de Navarra (sin teléfonos).
# Oficiales que no están en IDENA ni en OpenStreetMap (22 dic. 2026, los buscó Sonia). Solo los que se han podido situar bien:
#   · Ayuntamiento de Pamplona: https://www.pamplona.es/en/node/58934 (1 feb. 2023) y /53171 (31 dic. 2021)
#   · Policía Nacional: convenio publicado en el BOE (BOE-A-2025-3854), ya instalados según la prensa (ene. 2026)
# Faltan por situar: polideportivos de Ermitagaña, Ezkaba y San Jorge, campo de fútbol de San Jorge, Civivox Ensanche y,
# de la Policía Nacional, General Chinchilla (Pamplona), los dos de Tudela, Dantxarinea y Valcarlos.
A1, A2, PN = "Según el Ayuntamiento de Pamplona (2023)", "Según el Ayuntamiento de Pamplona (2021)", "Según el convenio de la Policía Nacional (BOE, 2025)"
OFICIALES = [("Polideportivo Arrosadia", "Calle Tajonar", 42.8035, -1.63589, A1), ("Polideportivo Azpilagaña", "", 42.80141, -1.64789, A1),
    ("Polideportivo José María Iribarren", "Calle Ermitagaña", 42.81083, -1.67011, A1), ("Polideportivo y trinquete de Mendillorri", "Calle Concejo de Sarriguren", 42.80841, -1.61822, A1),
    ("Polideportivo Rochapea", "", 42.82751, -1.65515, A1), ("Campo de fútbol de Lezkairu", "", 42.8073, -1.62323, A1),
    ("Frontón Labrit", "Calle Juan de Labrit", 42.81716, -1.63903, A1),
    ("Ciudad Deportiva San Jorge (Aquavox)", "Carretera Cementerio", 42.81663, -1.67714, A1), ("Centro de piragüismo Molino de Caparroso", "", 42.81777, -1.63658, A1),
    ("Policía Municipal de Pamplona", "Calle Monasterio de Irache", 42.81915, -1.65681, A1), ("Aquavox San Agustín", "Calle San Agustín", 42.81741, -1.64047, A2),
    ("Civivox Milagrosa", "", 42.80412, -1.63605, A2), ("Civivox San Jorge", "Calle Doctor Gortari, 2", 42.82229, -1.66831, A2),
    ("Policía Nacional, Beloso Alto", "Calle Beloso Alto, 5", 42.81757, -1.62238, PN), ("Oficina del DNI y pasaporte", "Calle Pascual Madoz, 4", 42.81123, -1.63229, PN),
    ("Policía Nacional, documentación de extranjeros", "Avenida Guipúzcoa, 40", 42.82971, -1.66359, PN)]

def calles():   # TEMPORAL: callejero para situar los de las capturas de RÁPIDA
    import gzip
    C = {"figarol": (42.350, -1.540, .06), "isaba": (42.861, -.924, .014), "ronces": (43.009, -1.319, .008), "aoiz": (42.781, -1.380, .022), "sarri": (42.814, -1.594, .012), "amaya": (42.817, -1.624, .012), "larra": (42.807, -1.637, .012), "cordo": (42.793, -1.641, .014)}
    R = {}
    for n, (y, x, d) in C.items():
        c = "%.4f,%.4f,%.4f,%.4f" % (y - d, x - d * 1.35, y + d, x + d * 1.35)
        q = '[out:json][timeout:90];(way["highway"](%s);nwr["name"]["leisure"](%s);nwr["name"]["amenity"](%s);nwr["name"]["tourism"](%s);way["building"]%s(%s);nwr["name"]["office"](%s););out tags center geom(%s);' % (c, c, c, c, "" if n in ("ronces", "amaya") else '["name"]', c, c, c)
        if n == "figarol": q = '[out:json][timeout:120];node["place"]["name"~"Figarol"](42.2,-1.8,42.6,-1.3)->.f;(way["highway"](around.f:1500);nwr["name"]["amenity"](around.f:1200);nwr["name"]["leisure"](around.f:1200););out tags center geom;'
        for s in SERVIDORES:
            b = get(s, urllib.parse.urlencode({"data": q}).encode(), 120)
            try: E = json.loads(b)["elements"]
            except Exception: continue
            R[n] = [[{k: v for k, v in e.get("tags", {}).items() if k in ("name", "highway", "leisure", "amenity", "building", "tourism", "office")}, [[round(g["lat"], 6), round(g["lon"], 6)] for g in e.get("geometry", []) if g] or [[(e.get("center") or e).get("lat"), (e.get("center") or e).get("lon")]]] for e in E]
            break
        print(n, len(R.get(n, [])), flush=True)
    gzip.open("tools/desa_calles.gz", "wt").write(json.dumps(R, ensure_ascii=False, separators=(",", ":")))


def osm_segura():
    """Los servidores de reserva de OpenStreetMap a veces están incompletos: si llegan bastantes menos que la última vez buena, vale la copia."""
    c = "tools/desa_osm.json"; B = osm()
    try: V = json.load(open(c, encoding="utf-8"))
    except Exception: V = []
    if len(B) < len(V) * 0.95: INFO.append("OSM: llegan %d y la última vez había %d; se usa la copia guardada" % (len(B), len(V))); return V
    open(c, "w", encoding="utf-8").write("[\n" + ",\n".join(json.dumps(o, ensure_ascii=False) for o in B) + "\n]\n"); return B

def km(a, b): return math.hypot((a[0] - b[0]) * 111, (a[1] - b[1]) * 111 * math.cos(math.radians(a[0])))

def pueblos():
    """El pueblo de cada punto: el de la farmacia más cercana (web/servicios.js), si está a menos de 4 km."""
    try:
        t = open("web/servicios.js", encoding="utf-8").read(); return [(f["pt"], re.sub(r"\s*/\s*.*$", "", f["m"])) for f in json.loads(t[t.index("{"):t.rindex("}") + 1])["farmacias"]]
    except Exception as e: INFO.append("sin servicios.js: %s" % e); return []

def main():
    A = idena(); B = osm_segura(); calles(); L = list(A); P = pueblos()
    for o in B:
        if not o.get("m") and P:
            pt, m = min(P, key=lambda x: km(o["pt"], x[0]))
            if km(o["pt"], pt) < 4: o["m"] = m
    for o in B:
        if any(km(o["pt"], x["pt"]) < 0.04 for x in A): continue   # ya lo tiene IDENA
        L.append(o)
    # los que Sonia va pasando de la app RÁPIDA (Gobierno de Navarra), con su posición exacta: tools/desa_rapida.json
    # Si IDENA u OpenStreetMap tienen el mismo (a menos de 40 m), manda el de RÁPIDA, que trae horario y dónde está
    RAP = json.load(open("tools/desa_rapida.json", encoding="utf-8"))
    # y conserva del otro lo que a RÁPIDA le falte (acceso, indicaciones y el horario, si el nuestro está sin confirmar)
    for x in list(L):
        r = min(RAP, key=lambda r: km(r["pt"], x["pt"]))
        if km(r["pt"], x["pt"]) >= 0.04: continue
        if x.get("h") and "24 horas" != r.get("h"): r["h"] = x["h"]
        for k in ("w", "ac", "tp"):
            if x.get(k) and not r.get(k): r[k] = x[k]
        INFO.append("Unido a RÁPIDA: %s ← %s (%s)" % (r["n"], x.get("n"), x.get("h") or x.get("ac") or "")); L.remove(x)
    n0 = len(L)
    for r in RAP:
        L.append({"dentro": r.get("h") != "24 horas", **r, "f": "RAPIDA"})   # abierto 24 h y sin más datos: no se sabe si está dentro
    INFO.append("De la app RÁPIDA: %d" % (len(L) - n0))
    n = len(L)
    for nom, d, la, lo, w in OFICIALES:
        if any(km([la, lo], x["pt"]) < 0.04 for x in L[:n]): continue   # ya está en IDENA o en OpenStreetMap
        L.append({"n": nom, "m": "Pamplona", "d": d, "w": w, "dentro": not nom.startswith("Campo"), "pt": [la, lo], "f": "OFI"})
    INFO.append("Oficiales añadidos a mano (Ayuntamiento de Pamplona y Policía Nacional): %d" % (len(L) - n))
    L = [{k: v for k, v in x.items() if v not in ("", None, False)} for x in L]
    res = {"t": time.strftime("%Y-%m-%d"), "p": L}
    INFO.insert(0, "Generado %s · %d puntos DESA" % (res["t"], len(L)))
    open("tools/desa_info.txt", "w", encoding="utf-8").write("\n".join(INFO) + "\n"); print("\n".join(INFO))
    if not L: sys.exit(1)
    open("web/desa.js", "w", encoding="utf-8").write("// Puntos DESA de Navarra (IDENA, CC BY 4.0 · © colaboradores de OpenStreetMap, ODbL). Generado por tools/desa.py\nwindow.DESA=" + json.dumps(res, ensure_ascii=False, separators=(",", ":")) + ";\n")

if __name__ == "__main__": main()
