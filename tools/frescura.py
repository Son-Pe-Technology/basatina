"""
🩺 ¿Están al día los datos de la app? (31 dic. 2026)

  python3 tools/frescura.py

Un robot puede acabar en verde y no traer nada: la gasolina estuvo parada 29 días y la copia de seguridad, cuatro semanas.
Aquí se mira la FECHA DE LOS DATOS, no si el robot ha corrido. Si algo está viejo, falla y GitHub manda un correo.
Lo lanza .github/workflows/frescura.yml una vez al día. Para cambiar un límite: la lista D (archivo, cómo leer la fecha, días).
"""
import json, os, re, sys, datetime, urllib.request

HOY = datetime.datetime.now(datetime.timezone.utc).replace(tzinfo=None)
T = r'"t"\s*:\s*"(\d{4}-\d\d-\d\d)'
D = [("web/viaje.js", r'"gasT"\s*:\s*"(\d\d/\d\d/\d{4})', 2, "precios de la gasolina"), ("noticias/noticias.json", T, 1, "titulares"),
     ("noticias/desaparecidos.json", T, 1, "desaparecidos"), ("web/agenda.js", T, 4, "agenda"), ("web/ocio.js", T, 3, "cartelera de cine"),
     ("web/energia.js", T, 4, "energía"), ("web/radares.js", T, 12, "radares"), ("web/sismo.js", T, 12, "terremotos"), ("web/cultura.js", T, 12, "cultura y arte"),
     ("web/desa.js", T, 12, "desfibriladores"), ("web/bici.js", T, 12, "rutas en bici"), ("web/rutas.js", T, 40, "rutas a pie"), ("web/abiertos.js", T, 30, "restaurantes y alojamientos"),
     ("web/servicios.js", T, 40, "farmacias y paradas"), ("web/territorio.js", T, 40, "municipios y centros de salud"), ("web/tiendas.js", T, 40, "supermercados"),
     ("web/furgo.js", T, 40, "autocaravanas"), ("web/especies.js", T, 40, "especies"), ("web/padel.js", T, 45, "pádel"), ("web/mascotas.js", T, 40, "mascotas")]
mal, bien = [], 0
for f, r, lim, n in D:
    try:
        m = re.search(r, open(f, encoding="utf-8").read(6_000_000)); s = m.group(1)
        d = datetime.datetime.strptime(s, "%d/%m/%Y" if "/" in s else "%Y-%m-%d"); dias = (HOY - d).days
        print("%-34s %s · %d días (límite %d)" % (n, s, dias, lim))
        if dias > lim: mal.append("%s: datos de hace %d días (%s)" % (n, dias, f))
        else: bien += 1
    except Exception as e: mal.append("%s: no se puede leer la fecha (%s): %s" % (n, f, e))
try:   # guardias: que queden días por delante
    t = open("web/guardias.js", encoding="utf-8").read(); u = max(x[0] for x in json.loads(t[t.index("{"):t.rindex("}") + 1])["g"])
    q = (datetime.date.fromisoformat(u) - HOY.date()).days; print("farmacias de guardia: hay hasta", u)
    if q < 2: mal.append("farmacias de guardia: solo hay hasta el %s" % u)
except Exception as e: mal.append("farmacias de guardia: %s" % e)
try:   # última copia de seguridad buena
    R = os.environ.get("GITHUB_REPOSITORY", "Son-Pe-Technology/basatina"); h = {"Accept": "application/vnd.github+json"}
    if os.environ.get("GH_TOKEN"): h["Authorization"] = "Bearer " + os.environ["GH_TOKEN"]
    j = json.load(urllib.request.urlopen(urllib.request.Request("https://api.github.com/repos/%s/actions/workflows/copia.yml/runs?status=success&per_page=1" % R, headers=h), timeout=60))
    s = j["workflow_runs"][0]["created_at"][:10]; dias = (HOY - datetime.datetime.strptime(s, "%Y-%m-%d")).days; print("última copia de seguridad:", s)
    if dias > 9: mal.append("copia de seguridad: la última buena es del %s" % s)
except Exception as e: mal.append("copia de seguridad: no se puede comprobar (%s)" % e)
for m in mal: print("::error::" + m)
print("Al día: %d · viejos: %d" % (bien, len(mal))); sys.exit(1 if mal else 0)
