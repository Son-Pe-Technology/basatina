"""Descubrimiento (temporal): qué estaciones tiene «El agua en Navarra» y qué da el SAIH de datos abiertos.
Solo imprime datos públicos (nombres de estaciones, ríos, caudales)."""
import json, re, urllib.request, html
UA = {"User-Agent": "BasatiNA/6.0 (+https://github.com/Son-Pe-Technology/basatina)"}
def get(u, t=40):
    with urllib.request.urlopen(urllib.request.Request(u, headers=UA), timeout=t) as r:
        return r.read()
print("== SAIH datos abiertos ==")
for u in ["https://datosabiertos.navarra.es/es/datastore/dump/c736f9a3-3efc-4b89-9d31-ef859607bc27?format=json",
          "https://datosabiertos.navarra.es/api/3/action/datastore_search?resource_id=c736f9a3-3efc-4b89-9d31-ef859607bc27&limit=3"]:
    try:
        b = get(u, 90).decode("utf-8-sig"); j = json.loads(b)
        print("OK", u[:90], len(b))
        if "fields" in j: print("fields", j["fields"]); recs = j.get("records", []); print("n", len(recs)); print(recs[:3])
        if "result" in j: print(json.dumps(j["result"], ensure_ascii=False)[:1500])
        if "records" in j:
            ks = {}
            for r in j["records"]:
                k = tuple(r[1:4]) if isinstance(r, list) else None
                ks[k] = ks.get(k, 0) + 1
            print("distintos", len(ks)); [print(" ", k, v) for k, v in list(ks.items())[:150]]
    except Exception as e:
        print("FALLO", u[:90], e)
print("== Agua en Navarra: estaciones ==")
base = "https://administracionelectronica.navarra.es/aguaEnNavarra/ctadatosestacion.aspx?IDEstacion=%d"
def campo(t, et):
    m = re.search(et + r"\s*</[^>]+>\s*<[^>]+>\s*([^<]+)", t)
    return html.unescape(m.group(1)).strip() if m else ""
for i in range(1, 140):
    try:
        t = get(base % i, 25).decode("utf-8", "replace")
    except Exception as e:
        print(i, "fallo", str(e)[:60]); continue
    tx = re.sub(r"<[^>]+>", " ", t); tx = html.unescape(re.sub(r"\s+", " ", tx))
    m = re.search(r"Descripci[oó]n (.+?) Municipio (.+?) R[ií]o (.+?) Coordenadas UTM \(EPSG:25830\) X\. ([\d.,]+) \| Y\. ([\d.,]+)", tx)
    q = re.search(r"Caudal R[ií]o (\d\d/\d\d/\d{4} \d\d:\d\d) ([\d.,]+) m", tx)
    n = re.search(r"Nivel R[ií]o (\d\d/\d\d/\d{4} \d\d:\d\d) ([\d.,]+) m", tx)
    z = re.search(r"El agua en Navarra (.{0,80}?) Descripci", tx)
    if m:
        print(i, "|", m.group(1), "|", m.group(2), "|", m.group(3), "|", m.group(4), m.group(5), "|", (z.group(1) if z else ""), "| Q", q.groups() if q else None, "| N", n.groups() if n else None)
    elif i in (40, 67):
        print(i, "SIN PATRON", tx[:600])
