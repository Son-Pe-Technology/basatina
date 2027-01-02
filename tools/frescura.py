"""
🩺 ¿Están al día los datos de la app? (31 dic. 2026)

  python3 tools/frescura.py

Un robot puede acabar en verde y no traer nada: la gasolina estuvo parada 29 días y la copia de seguridad, cuatro semanas.
Aquí se mira la FECHA DE LOS DATOS, no si el robot ha corrido. Si algo está viejo, falla y GitHub manda un correo.
Lo lanza .github/workflows/frescura.yml una vez al día. Para cambiar un límite: la lista D (archivo, cómo leer la fecha, días).
"""
import json, os, re, sys, datetime, urllib.request
from zoneinfo import ZoneInfo

HOY = datetime.datetime.now(datetime.timezone.utc).replace(tzinfo=None)
T = r'"t"\s*:\s*"(\d{4}-\d\d-\d\d)'
D = [("web/viaje.js", r'"gasT"\s*:\s*"(\d\d/\d\d/\d{4})', 2, "precios de la gasolina"), ("noticias/noticias.json", T, 1, "titulares"),
     ("noticias/desaparecidos.json", T, 1, "desaparecidos"), ("web/agenda.js", T, 4, "agenda"), ("web/ocio.js", T, 3, "cartelera de cine"),
     ("web/energia.js", T, 4, "energía"), ("web/radares.js", T, 12, "radares"), ("web/sismo.js", T, 12, "terremotos"), ("web/cultura.js", T, 12, "cultura y arte"),
     ("web/desa.js", T, 12, "desfibriladores"), ("web/bici.js", T, 12, "rutas en bici"), ("web/rutas.js", T, 40, "rutas a pie"), ("web/abiertos.js", T, 30, "restaurantes y alojamientos"),
     ("web/servicios.js", T, 40, "farmacias y paradas"), ("web/territorio.js", T, 40, "municipios y centros de salud"), ("web/tiendas.js", T, 40, "supermercados"),
     ("web/furgo.js", T, 40, "autocaravanas"), ("web/especies.js", T, 40, "especies"), ("web/padel.js", T, 45, "pádel"), ("web/mascotas.js", T, 40, "mascotas")]
# 1 ene. 2027 · Lo que cambia varias veces al día y no está en web/: (dirección, cómo leer la fecha, horas, nombre, fuente). El día del AEMET
# estuvo parado 24 horas con el robot en verde. «casa» es el HP: si alguna de las dos copias está al día, la app usa esa.
RAW = "https://raw.githubusercontent.com/%s/" % os.environ.get("GITHUB_REPOSITORY", "Son-Pe-Technology/basatina")
CASA = os.environ.get("NAVARRA_CASA", "https://basatina-rutas.tail90d42d.ts.net/radar/")
def _ms(v): return datetime.datetime.fromtimestamp(v / (1000 if v > 1e11 else 1), datetime.timezone.utc).replace(tzinfo=None)
def _iso(v):
    d = datetime.datetime.fromisoformat(v.replace("Z", "+00:00"))
    if d.tzinfo is None: d = d.replace(tzinfo=ZoneInfo("Europe/Madrid"))
    return d.astimezone(datetime.timezone.utc).replace(tzinfo=None)
def _luz(j):   # al día si está el precio de hoy y, desde las 21 h, el de mañana
    m = datetime.datetime.now(ZoneInfo("Europe/Madrid")); f = (m + datetime.timedelta(days=m.hour >= 21)).date().isoformat()
    return _iso(j["hecho"]) if f in j["dias"] else _iso(j["hecho"]) - datetime.timedelta(hours=26)
gen = lambda j: _ms(j["gen"])
V = [(["tiempo-casa/pueblos.json"], gen, 3, "El tiempo en los pueblos", "Open-Meteo"), (["tiempo-mapa/tiempo.json", "casa-tiempo.json"], gen, 7, "Mapa del tiempo", "Open-Meteo"),
     (["lluvia/lluvia.json", "casa-lluvia.json"], gen, 2.5, "Lluvia de las próximas horas", "Open-Meteo"), (["radar/rainbow.json"], gen, 2, "Previsión del radar", "Rainbow.ai"),
     (["tiempo-casa/avisos.json"], gen, 3, "Avisos de mal tiempo", "AEMET · Meteoalarm"), (["tiempo-casa/aire.json"], gen, 6, "Calidad del aire medida (reserva)", "Ministerio para la Transición Ecológica"), (["aemet/m/31201.json"], lambda j: _iso(j["elab"]), 30, "Previsión oficial de cada municipio", "AEMET"),
     (["noruega/indice.json"], gen, 9, "Previsión de reserva", "Instituto Meteorológico de Noruega"),
     (["estaciones/estaciones.json", "casa-estaciones.json"], lambda j: _iso(j["dia"] + "T12:00"), 54, "Medidas de las estaciones (día anterior)", "Meteo Navarra"),
     (["rios-norte/norte.json", "norte.json"], lambda j: _ms(j["t"]), 3, "Ríos Bidasoa, Baztan y Urumea", "Gobierno de Navarra"),
     (["luz/luz.json", "casa-luz.json"], _luz, 26, "Precio de la luz", "Red Eléctrica"), (["satelite/satelite.json"], lambda j: _iso(j["t"]), 72, "Fotos de satélite", "Copernicus")]
F = {"precios de la gasolina": "Ministerio para la Transición Ecológica", "titulares": "Medios de Navarra", "desaparecidos": "Centro Nacional de Desaparecidos", "agenda": "Ayuntamientos y organizadores",
     "cartelera de cine": "Los cines", "energía": "Red Eléctrica", "radares": "DGT", "terremotos": "Instituto Geográfico Nacional", "rutas a pie": "IDENA · OpenStreetMap", "restaurantes y alojamientos": "Gobierno de Navarra",
     "farmacias y paradas": "Gobierno de Navarra", "municipios y centros de salud": "Gobierno de Navarra"}
NOM = {"terremotos": "Historial de terremotos", "radares": "Radares fijos y de tramo", "farmacias y paradas": "Farmacias y paradas de autobús", "desaparecidos": "Personas desaparecidas"}
mal, bien, E = [], 0, []
def trae(u, n=2):
    for i in range(n):
        try: return json.loads(urllib.request.urlopen(urllib.request.Request(u + "?t=%d" % HOY.timestamp(), headers={"User-Agent": "BasatiNA-frescura"}), timeout=25).read())
        except Exception as e: er = e
    raise er
for us, f, lim, n, fte in V:
    d = None
    for k, u in enumerate(us):
        try: x = f(trae((CASA if k else RAW) + u)); d = max(d, x) if d else x
        except Exception as e: print("   ", u, type(e).__name__, str(e)[:80])
        if d and (HOY - d).total_seconds() < lim * 3600: break
    if d is None: mal.append("%s: no se puede leer (%s)" % (n, us[0])); E.append([n, fte, "", lim]); continue
    h = (HOY - d).total_seconds() / 3600; print("%-44s %s · hace %.1f h (límite %s)" % (n, d.isoformat(timespec="minutes"), h, lim))
    E.append([n, fte, d.strftime("%Y-%m-%d") if "día anterior" in n else d.isoformat(timespec="minutes") + "Z", lim + 12 * ("día anterior" in n)])
    if h > lim: mal.append("%s: datos de hace %d horas (%s)" % (n, h, us[0]))
    else: bien += 1
for f, r, lim, n in D:
    try:
        m = re.search(r, open(f, encoding="utf-8").read(6_000_000)); s = m.group(1)
        d = datetime.datetime.strptime(s, "%d/%m/%Y" if "/" in s else "%Y-%m-%d"); dias = (HOY - d).days
        print("%-34s %s · %d días (límite %d)" % (n, s, dias, lim))
        if n in F: E.append([NOM.get(n, n[0].upper() + n[1:]), F[n], d.strftime("%Y-%m-%d"), lim * 24 + 24])
        if dias > lim: mal.append("%s: datos de hace %d días (%s)" % (n, dias, f))
        else: bien += 1
    except Exception as e: mal.append("%s: no se puede leer la fecha (%s): %s" % (n, f, e))
try:   # guardias: que queden días por delante
    t = open("web/guardias.js", encoding="utf-8").read(); u = max(x[0] for x in json.loads(t[t.index("{"):t.rindex("}") + 1])["g"])
    q = (datetime.date.fromisoformat(u) - HOY.date()).days; print("farmacias de guardia: hay hasta", u)
    E.append(["Farmacias de guardia", "Gobierno de Navarra", re.search(r'"t":"(\d{4}-\d\d-\d\d)', t).group(1), 72])
    if q < 2: mal.append("farmacias de guardia: solo hay hasta el %s" % u)
except Exception as e: mal.append("farmacias de guardia: %s" % e)
os.makedirs("pub", exist_ok=True)   # lo lee la app: «Fuentes oficiales» → «¿Están al día los datos?» (web/estado-datos.js)
json.dump({"t": HOY.isoformat(timespec="minutes") + "Z", "L": E}, open("pub/estado.json", "w"), ensure_ascii=False, separators=(",", ":"))
if os.environ.get("SOLO_ESTADO"): print("Solo estado:", bien, "al día;", mal); sys.exit(0)
try:   # última copia de seguridad buena
    R = os.environ.get("GITHUB_REPOSITORY", "Son-Pe-Technology/basatina"); h = {"Accept": "application/vnd.github+json"}
    if os.environ.get("GH_TOKEN"): h["Authorization"] = "Bearer " + os.environ["GH_TOKEN"]
    j = json.load(urllib.request.urlopen(urllib.request.Request("https://api.github.com/repos/%s/actions/workflows/copia.yml/runs?status=success&per_page=1" % R, headers=h), timeout=60))
    s = j["workflow_runs"][0]["created_at"][:10]; dias = (HOY - datetime.datetime.strptime(s, "%Y-%m-%d")).days; print("última copia de seguridad:", s)
    if dias > 9: mal.append("copia de seguridad: la última buena es del %s" % s)
except Exception as e: mal.append("copia de seguridad: no se puede comprobar (%s)" % e)
for m in mal: print("::error::" + m)
print("Al día: %d · viejos: %d" % (bien, len(mal))); sys.exit(1 if mal else 0)
