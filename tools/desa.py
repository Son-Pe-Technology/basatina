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

def lugares():
    """Candidatos de OpenStreetMap para situar los DESA municipales de Pamplona (solo se apuntan en desa_info.txt)."""
    q = '[out:json][timeout:200];(nwr["leisure"~"sports_centre|pitch|stadium|sports_hall"]["name"](42.785,-1.69,42.845,-1.595);nwr["name"~"Polideportivo|Kiroldegi|Aquavox|Labrit|Aranzadi|Piragü|Caparroso|Civivox|Iribarren|Policía",i](42.785,-1.69,42.845,-1.595);nwr["amenity"="police"](42.0,-2.2,43.2,-1.2););out center tags;'
    for s in SERVIDORES:
        b = get(s, urllib.parse.urlencode({"data": q}).encode(), 300)
        try: E = json.loads(b)["elements"]
        except Exception: continue
        for e in E:
            c = e if "lat" in e else e.get("center", {}); g = e["tags"]
            if g.get("highway") or g.get("route") or not c: continue
            INFO.append("LUGAR %s | %.5f, %.5f | %s %s | %s" % (g.get("name"), c["lat"], c["lon"], g.get("leisure") or g.get("amenity") or g.get("building"), g.get("sport", ""), g.get("addr:street", "")))
        return


def km(a, b): return math.hypot((a[0] - b[0]) * 111, (a[1] - b[1]) * 111 * math.cos(math.radians(a[0])))

def pueblos():
    """El pueblo de cada punto: el de la farmacia más cercana (web/servicios.js), si está a menos de 4 km."""
    try:
        t = open("web/servicios.js", encoding="utf-8").read(); return [(f["pt"], re.sub(r"\s*/\s*.*$", "", f["m"])) for f in json.loads(t[t.index("{"):t.rindex("}") + 1])["farmacias"]]
    except Exception as e: INFO.append("sin servicios.js: %s" % e); return []

def main():
    A = idena(); B = osm(); lugares(); L = list(A); P = pueblos()
    for o in B:
        if not o.get("m") and P:
            pt, m = min(P, key=lambda x: km(o["pt"], x[0]))
            if km(o["pt"], pt) < 4: o["m"] = m
    for o in B:
        if any(km(o["pt"], x["pt"]) < 0.04 for x in A): continue   # ya lo tiene IDENA
        L.append(o)
    L = [{k: v for k, v in x.items() if v not in ("", None, False)} for x in L]
    res = {"t": time.strftime("%Y-%m-%d"), "p": L}
    INFO.insert(0, "Generado %s · %d puntos DESA" % (res["t"], len(L)))
    open("tools/desa_info.txt", "w", encoding="utf-8").write("\n".join(INFO) + "\n"); print("\n".join(INFO))
    if not L: sys.exit(1)
    open("web/desa.js", "w", encoding="utf-8").write("// Puntos DESA de Navarra (IDENA, CC BY 4.0 · © colaboradores de OpenStreetMap, ODbL). Generado por tools/desa.py\nwindow.DESA=" + json.dumps(res, ensure_ascii=False, separators=(",", ":")) + ";\n")

if __name__ == "__main__": main()
