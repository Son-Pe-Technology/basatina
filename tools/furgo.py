"""
Sitios para pasar la noche en furgoneta o autocaravana en Navarra, para BasatiNA (OpenStreetMap, ODbL).

  python3 tools/furgo.py   -> web/furgo.js  y  tools/furgo_info.txt

Qué descarga (Overpass):
  · tourism=caravan_site              -> áreas de autocaravanas y furgonetas
  · tourism=camp_site                 -> campings (los que no dicen «caravans=no»)
  · amenity=sanitary_dump_station     -> puntos de vaciado de aguas (si no están ya dentro de un área)
Cada sitio se sitúa en su pueblo más cercano con web/pueblos.js.

Lo ejecuta GitHub Actions (.github/workflows/furgo.yml) el día 7 de cada mes y cuando cambia este archivo.
"""
import json, math, time, urllib.parse, urllib.request, datetime

UA = {"User-Agent": "BasatiNA/1.0 (+https://github.com/Son-Pe-Technology/basatina)"}
SERVIDORES = ["https://overpass-api.de/api/interpreter",
              "https://overpass.private.coffee/api/interpreter",
              "https://maps.mail.ru/osm/tools/overpass/api/interpreter"]
Q = """[out:json][timeout:600];
area["ISO3166-2"="ES-NA"]->.a;
(nwr["tourism"="caravan_site"](area.a);nwr["tourism"="camp_site"](area.a);nwr["amenity"="sanitary_dump_station"](area.a););
out center tags;"""


def overpass(q):
    for s in SERVIDORES:
        for intento in range(2):
            try:
                print("Overpass:", s, flush=True)
                r = urllib.request.urlopen(urllib.request.Request(s, data=urllib.parse.urlencode({"data": q}).encode(), headers=UA), timeout=900)
                return json.loads(r.read())
            except Exception as e:
                print("  falló:", e, flush=True); time.sleep(20)
    raise SystemExit("Ningún servidor de Overpass contestó")


txt = open("web/pueblos.js", encoding="utf-8").read()
P = json.loads(txt[txt.index("{"):txt.rindex("}") + 1])
PUEBLOS = [(p["pt"][0], p["pt"][1], p["n"]) for p in P["pueblos"]]


def pueblo(la, lo):
    best, bd = "", 1e9
    c = math.cos(math.radians(la))
    for a, b, n in PUEBLOS:
        d = (a - la) ** 2 + ((b - lo) * c) ** 2
        if d < bd: bd, best = d, n
    return best


def metros(a, b, c, d):
    k = math.cos(math.radians(a))
    return math.hypot((a - c) * 111320, (b - d) * 111320 * k)


def si(t, *k):
    return any((t.get(x) or "").lower() in ("yes", "customers", "permissive") for x in k)


def r5(x): return round(x, 5)


sitios, vaciados = [], []
for e in overpass(Q)["elements"]:
    t = e.get("tags", {})
    la = e.get("lat", (e.get("center") or {}).get("lat"))
    lo = e.get("lon", (e.get("center") or {}).get("lon"))
    if la is None: continue
    if t.get("tourism") == "camp_site" and t.get("caravans") == "no": continue
    tipo = "area" if t.get("tourism") == "caravan_site" else "camping" if t.get("tourism") == "camp_site" else "vaciado"
    # servicios: a = agua, v = vaciado, l = luz, d = duchas, w = wifi
    s = ""
    if si(t, "drinking_water", "water_point"): s += "a"
    if tipo == "vaciado" or si(t, "sanitary_dump_station") or any(k.startswith("sanitary_dump_station:") for k in t): s += "v"
    if si(t, "power_supply") or (t.get("power_supply") or "").lower() not in ("", "no"): s += "l"
    if si(t, "shower"): s += "d"
    if (t.get("internet_access") or "no").lower() not in ("no",): s += "w"
    pago = {"yes": 1, "no": 0}.get((t.get("fee") or "").lower(), -1)
    d = [tipo, t.get("name", ""), r5(la), r5(lo), t.get("addr:city") or pueblo(la, lo), pago,
         t.get("capacity", ""), s, t.get("website") or t.get("contact:website") or "",
         t.get("phone") or t.get("contact:phone") or "", t.get("opening_hours", "")]
    (vaciados if tipo == "vaciado" else sitios).append(d)

# un punto de vaciado que ya está dentro de un área o camping (a menos de 150 m) no se repite
for v in vaciados:
    if not any(metros(v[2], v[3], x[2], x[3]) < 150 for x in sitios):
        sitios.append(v)

orden = {"area": 0, "camping": 1, "vaciado": 2}
sitios.sort(key=lambda a: (a[4], orden[a[0]], a[1]))
out = {"t": datetime.date.today().isoformat(), "sitios": sitios}
with open("web/furgo.js", "w", encoding="utf-8") as f:
    f.write("// Áreas de autocaravanas, campings y vaciados de Navarra. © colaboradores de OpenStreetMap (ODbL). Generado por tools/furgo.py\n")
    f.write("window.FURGO=" + json.dumps(out, ensure_ascii=False, separators=(",", ":")) + ";\n")
n = {k: sum(1 for a in sitios if a[0] == k) for k in orden}
with open("tools/furgo_info.txt", "w", encoding="utf-8") as f:
    f.write("Áreas: %(area)d · Campings: %(camping)d · Vaciados sueltos: %(vaciado)d\n\n" % n)
    f.write("".join("  %-8s %s (%s)\n" % (a[0], a[1] or "(sin nombre)", a[4]) for a in sitios))
print("OK", n)
