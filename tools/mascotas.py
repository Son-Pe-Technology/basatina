"""
🐕 Mascotas en Navarra para BasatiNA (OpenStreetMap, ODbL).

  python3 tools/mascotas.py   ->  web/mascotas.js  y  tools/mascotas_info.txt

Qué descarga (Overpass), dentro de Navarra:
  · amenity=veterinary      -> clínicas veterinarias (las de 24 h, si OpenStreetMap lo dice, salen marcadas)
  · leisure=dog_park        -> parques y zonas para perros
  · amenity=animal_shelter  -> protectoras y refugios
  · shop=pet                -> tiendas de animales
Zonas para perros, además (22 dic. 2026, lo pidió Sonia: «creo que hay más pipicán»):
  · IDENA (CC BY 4.0): «Zonas de esparcimiento canino (foro EELL-SITNA)» y «Áreas de esparcimiento canino del Parque Fluvial»
  · Lista y plano de las ZEC del Ayuntamiento de Pamplona (PAMPLONA, abajo): las que no están en OpenStreetMap llevan
    posición aproximada (x["ap"]=1), sacada del plano municipal y de las calles y parques que nombra.
Cada punto se sitúa en su pueblo más cercano con web/pueblos.js.
Lo ejecuta GitHub Actions (.github/workflows/mascotas.yml) el día 11 de cada mes (y al cambiar este archivo o el robot).
"""
import json, math, re, time, urllib.parse, urllib.request, datetime, collections

UA = {"User-Agent": "BasatiNA/1.0 (+https://github.com/Son-Pe-Technology/basatina)"}
SERVIDORES = ["https://overpass-api.de/api/interpreter",
              "https://overpass.private.coffee/api/interpreter",
              "https://maps.mail.ru/osm/tools/overpass/api/interpreter"]
Q = """[out:json][timeout:600];
area["ISO3166-2"="ES-NA"]->.a;
(nwr["amenity"="veterinary"](area.a);nwr["leisure"="dog_park"](area.a);nwr["amenity"="animal_shelter"](area.a);nwr["shop"="pet"](area.a););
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
    best, bd, c = "", 1e9, math.cos(math.radians(la))
    for a, b, n in PUEBLOS:
        d = (a - la) ** 2 + ((b - lo) * c) ** 2
        if d < bd: bd, best = d, n
    return best


TIPO = lambda t: "vet" if t.get("amenity") == "veterinary" else "park" if t.get("leisure") == "dog_park" else "prot" if t.get("amenity") == "animal_shelter" else "tienda"
NOMBRE0 = {"vet": "Clínica veterinaria", "park": "Zona para perros", "prot": "Protectora de animales", "tienda": "Tienda de animales"}
L, cuenta = [], collections.Counter()
for e in overpass(Q).get("elements", []):
    t = e.get("tags", {})
    la, lo = (e.get("lat"), e.get("lon")) if "lat" in e else ((e.get("center") or {}).get("lat"), (e.get("center") or {}).get("lon"))
    if la is None: continue
    k = TIPO(t)
    h = t.get("opening_hours", "")
    x = {"k": k, "n": t.get("name") or NOMBRE0[k], "pt": [round(la, 5), round(lo, 5)],
         "p": t.get("addr:city") or pueblo(la, lo)}
    dirc = " ".join(v for v in (t.get("addr:street"), t.get("addr:housenumber")) if v)
    if dirc: x["d"] = dirc
    tel = t.get("phone") or t.get("contact:phone")
    if tel: x["tel"] = tel.split(";")[0].strip()
    web = t.get("website") or t.get("contact:website")
    if web: x["w"] = web
    if h: x["h"] = h[:120]
    if "24/7" in h or t.get("emergency") == "yes": x["u"] = 1
    L.append(x); cuenta[k] += 1

# ---------- zonas para perros: Pamplona e IDENA ----------
km = lambda a, b: math.hypot((a[0] - b[0]) * 111.2, (a[1] - b[1]) * 111.2 * math.cos(math.radians(a[0])))
PAM = "Pamplona / Iruña"
# https://www.pamplona.es/ayuntamiento/varios/zonas-de-esparcimiento-canino-zec (consultada el 22 dic. 2026)
# 1) las que ya estaban en OpenStreetMap: solo se les pone nombre
PAMPLONA_OSM = [("Portal de Francia", 42.82122, -1.64279), ("Calle Tiburcio de Redín (Rochapea)", 42.83019, -1.6511),
    ("Calle Martínez de Ubago (Buztintxuri)", 42.83005, -1.66879), ("Avda. Navarra con Doctor Juaristi (San Jorge)", 42.81885, -1.66848),
    ("Calle Magdalena, parque Virgen del Camino (Txantrea)", 42.82594, -1.63406), ("Parque Pioneras (Lezkairu)", 42.80826, -1.63183),
    ("Parque Ilargi Enea (Milagrosa)", 42.80293, -1.64007), ("Campa Larraina, Cuesta de la Reina (San Juan)", 42.81719, -1.6557),
    ("Vaguada de San Juan", 42.81328, -1.66792), ("Ronda de Azpilagaña", 42.79962, -1.64702),
    # 22 dic. 2026: las localizó Sonia en el mapa
    ("Corralillos del Gas, junto al río Arga (Rochapea)", 42.82002, -1.65059), ("Paseo Donantes de Sangre (Ezkaba)", 42.83589, -1.6334)]
OTRAS_OSM = [("Calle Ezkaba, junto a Harrobi", 42.83224, -1.63594)]   # Ansoáin (también de Sonia)
# 2) las que faltaban: posición aproximada
PAMPLONA_AP = [("Parque de la Runa (Rochapea)", 42.82195, -1.64527), ("Calle Santa Engracia (Euntzetxiki)", 42.82751, -1.65671),
    ("Parque de Trinitarios, con circuito de agility", 42.82011, -1.65397), ("Calle Muelle (San Jorge)", 42.82317, -1.66912),
    ("Calle Santa Vicenta María, junto al río (San Jorge)", 42.82251, -1.6634), ("Parque del Mundo (Txantrea)", 42.8319, -1.62476),
    ("Puente de la Magdalena", 42.82099, -1.63806), ("Parque de la Magdalena (Txantrea)", 42.82227, -1.63345),
    ("Avda. del Ejército, fosos del Singular", 42.81459, -1.65188), ("Vuelta del Castillo (solo zonas señalizadas)", 42.81129, -1.65125),
    ("Parque Tomás Caballero (Milagrosa)", 42.80519, -1.6359), ("Calle Adela Bazo (Lezkairu)", 42.80263, -1.62599),
    ("Grupo Urdánoz (Etxabakoitz)", 42.79992, -1.67574), ("Calle San Roque, parque de la Insumisión (San Juan)", 42.81586, -1.6544),
    ("Travesía Arcadio María Larraona (Ermitagaña)", 42.81293, -1.67264), ("Calle Concejo de Sarriguren, junto al Civivox (Mendillorri)", 42.81072, -1.61737),
    ("Calle Señorío de Amocáin (Mendillorri)", 42.81232, -1.60946), ("Trasera del Conservatorio (Mendebaldea)", 42.80912, -1.67671),
    ("Premín de Iruña (Mendebaldea)", 42.80856, -1.67001)]


def cerca(pt, m):
    C = [(km(pt, x["pt"]) * 1000, i) for i, x in enumerate(L) if x["k"] == "park"]
    d, i = min(C) if C else (1e9, -1)
    return L[i] if d < m else None


def bautiza(x, n):
    if x["n"].startswith("Zona para perros") or re.search(r"^zona (de )?esparcimiento canino$|^parque de perros$", x["n"], re.I): x["n"] = n


def idena():
    """[(nombre, municipio, punto, valla)]: la posición del Parque Fluvial (más nueva) y el nombre del ayuntamiento."""
    W = "https://idena.navarra.es/ogc/wfs?service=WFS&version=2.0.0&request=GetFeature&outputFormat=application/json&srsName=EPSG:4326&typeNames=IDENA:"
    out = []
    for capa in ("IDEMUN_Pol_ZECAN", "PARFLU_Pol_EspCanino"):
        F = json.loads(urllib.request.urlopen(urllib.request.Request(W + capa, headers=UA), timeout=200).read())["features"]
        for f in F:
            P = []
            def anda(c):
                if isinstance(c[0], (int, float)): P.append(c)
                else: [anda(y) for y in c]
            anda(f["geometry"]["coordinates"]); a = f["properties"]
            pt = [round(sum(p[1] for p in P) / len(P), 5), round(sum(p[0] for p in P) / len(P), 5)]
            ya = [o for o in out if km(o["pt"], pt) < .1] if capa.startswith("PARFLU") else []
            if ya: min(ya, key=lambda o: km(o["pt"], pt))["pt"] = pt; continue
            o = {"n": str(a.get("ZECAN") or a.get("DENOINFRA") or "").strip(), "pt": pt, "f": "IDENA"}
            if a.get("MUNICIPIO"): o["p"] = a["MUNICIPIO"].replace("Valle de Elorz / Elortzibar", "Noáin / Noain")
            else: o["n"] += " (Parque Fluvial)"
            if str(a.get("VALLA", "")).startswith("Sí"): o["v"] = 1
            out.append(o)
    return out


try: ID = idena()
except Exception as e:   # si IDENA no contesta, se conservan las que ya teníamos
    print("IDENA falló:", e, flush=True)
    try:
        v = open("web/mascotas.js", encoding="utf-8").read(); ID = [x for x in json.loads(v[v.index("{"):v.rindex("}") + 1])["p"] if x.get("f") == "IDENA"]
    except Exception: ID = []
# la misma zona dibujada dos veces en OpenStreetMap: una sola
for i in range(len(L) - 1, -1, -1):
    if L[i]["k"] == "park" and any(y["k"] == "park" and km(L[i]["pt"], y["pt"]) < .02 for y in L[:i]): del L[i]; cuenta["park"] -= 1
n0 = cuenta["park"]
for o in ID:
    x = cerca(o["pt"], 60)
    if x: bautiza(x, o["n"]); continue
    L.append({"k": "park", "p": pueblo(*o["pt"]), **o}); cuenta["park"] += 1
n1 = cuenta["park"]
for n, la, lo in PAMPLONA_OSM:
    x = cerca([la, lo], 60)
    if x: bautiza(x, n); x["p"] = PAM
    else: L.append({"k": "park", "n": n, "p": PAM, "pt": [la, lo], "ap": 1}); cuenta["park"] += 1
for n, la, lo in OTRAS_OSM:
    x = cerca([la, lo], 60)
    if x: bautiza(x, n)
for n, la, lo in PAMPLONA_AP:
    x = cerca([la, lo], 80)   # si alguien la ha dibujado ya en OpenStreetMap, manda esa
    if x and not x.get("ap"): bautiza(x, n); x["p"] = PAM; continue
    L.append({"k": "park", "n": n, "p": PAM, "pt": [la, lo], "ap": 1}); cuenta["park"] += 1
# el pueblo por cercanía falla en los barrios (una de la Rochapea salía como Ansoáin): las que caen en Pamplona, en Pamplona
try:
    for e in overpass('[out:json][timeout:120];area["boundary"="administrative"]["admin_level"="8"]["name"~"^Pamplona"]->.p;nwr["leisure"="dog_park"](area.p);out center;').get("elements", []):
        c = e if "lat" in e else e.get("center") or {}
        for x in L:
            if x["k"] == "park" and c.get("lat") and km(x["pt"], [c["lat"], c["lon"]]) < .01: x["p"] = PAM
except (Exception, SystemExit) as e: print("límite de Pamplona:", e)
ORIGEN = "Zonas para perros: OpenStreetMap %d · IDENA +%d · Ayuntamiento de Pamplona +%d (aprox.)" % (n0, n1 - n0, cuenta["park"] - n1)
print(ORIGEN)
L.sort(key=lambda x: (x["k"], x["p"], x["n"]))
hoy = datetime.date.today().isoformat()
open("web/mascotas.js", "w", encoding="utf-8").write(
    "// Mascotas en Navarra: veterinarios, zonas para perros, protectoras y tiendas (© OpenStreetMap, ODbL · IDENA, CC BY 4.0 · Ayuntamiento de Pamplona). Generado por tools/mascotas.py\n"
    "window.MASCOTAS=" + json.dumps({"t": hoy, "p": L}, ensure_ascii=False, separators=(",", ":")) + ";\n")
open("tools/mascotas_info.txt", "w", encoding="utf-8").write("Mascotas %s\n%s\nUrgencias/24 h: %d\n%s\n" % (hoy, dict(cuenta), sum(1 for x in L if x.get("u")), ORIGEN))
print(dict(cuenta))
