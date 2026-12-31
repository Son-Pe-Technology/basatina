import sys
"""
🏔️ Boletín de aludes y predicción de montaña de AEMET para el Pirineo navarro (BasatiNA).

  python3 tools/aludes.py   ->  nieve/aludes.json  y  nieve/aludes_info.txt

Usa la clave de AEMET del secreto AEMET_KEY de GitHub (la app usa la misma, guardada en Firestore claves/app).
  · Boletín de peligro de aludes (nivológica), zona 1 = Pirineo navarro y aragonés.
    AEMET solo lo publica en temporada (más o menos de diciembre a abril/mayo).
  · Predicción de montaña del Pirineo navarro (zona «nav1»), hoy y mañana.
Se guarda el texto oficial tal cual (AEMET permite reutilizarlo citando la fuente) y la fecha.
Lo ejecuta GitHub Actions (.github/workflows/aludes.yml) cada mañana y cada tarde.
Los datos van fuera de web/: no cambian la versión de la pantalla.
"""
import json, os, re, time, datetime, urllib.request, urllib.parse

# 24 nov. 2026: la clave va SOLO en los «secretos» de GitHub (Settings → Secrets → Actions → AEMET_KEY)
KEY = os.environ.get("AEMET_KEY", "").strip()
API = "https://opendata.aemet.es/opendata/api/"
UA = {"User-Agent": "BasatiNA/1.0 (+https://basatina.es)", "Accept": "application/json"}


CAIDA = False


def aemet(path):
    """AEMET contesta en dos pasos: primero una dirección con los datos y luego los datos."""
    global CAIDA
    for i in range(4):
        try:
            u = API + urllib.parse.quote(path) + "?api_key=" + urllib.parse.quote(KEY)
            j = json.loads(urllib.request.urlopen(urllib.request.Request(u, headers=UA), timeout=40).read().decode("utf-8", "replace"))
            if j.get("estado") != 200:
                print("  ", path, "→", j.get("estado"), j.get("descripcion"))
                # ojo: medio caída, AEMET contesta «404 Error al obtener los datos» con el boletín publicado (31 dic. 2026):
                # un 404 NO demuestra que no haya boletín. Solo lo sustituye uno nuevo.
                raise RuntimeError("estado %s" % j.get("estado"))
            raw = urllib.request.urlopen(urllib.request.Request(j["datos"], headers=UA), timeout=40).read()
            for enc in ("utf-8", "latin-1"):
                try: return raw.decode(enc)
                except UnicodeDecodeError: pass
        except Exception as e:
            print("   intento", i + 1, "falló:", e); time.sleep(15 * (i + 1))
    CAIDA = True                                            # AEMET no contesta: NO es lo mismo que «no publicado»
    return None


def limpia(t):
    if not t: return ""
    # a veces viene en JSON (lista con secciones) y a veces en texto plano
    try:
        j = json.loads(t)
        def plano(x):
            if isinstance(x, dict): return "\n".join(plano(v) for v in x.values() if v)
            if isinstance(x, list): return "\n".join(plano(v) for v in x if v)
            return str(x)
        t = plano(j)
    except Exception:
        pass
    L = []
    for l in t.replace("\r", "").split("\n"):
        l = l.rstrip()
        # fuera las etiquetas internas del JSON de AEMET («pcp», «nubosidad», «es», enlaces…)
        if re.fullmatch(r"[a-z_0-9]{1,20}", l.strip()) or l.strip().startswith("http"): continue
        if L and l == L[-1]: continue
        L.append(l)
    return "\n".join(L).strip()[:9000]


out = {"t": datetime.datetime.now(datetime.timezone.utc).strftime("%Y-%m-%dT%H:%MZ"), "aludes": "", "montana": []}
info = []
FALLO_A = FALLO_M = False
old = {}
try: old = json.load(open("nieve/aludes.json", encoding="utf-8"))
except Exception: pass
ahora = datetime.datetime.now(datetime.timezone.utc)
def horas(t):
    try: return (ahora - datetime.datetime.strptime(t, "%Y-%m-%dT%H:%MZ").replace(tzinfo=datetime.timezone.utc)).total_seconds() / 3600
    except Exception: return 999
# detrás del robot del radar (cada media hora): solo si lo último falló o tiene más de 5 horas
if os.environ.get("BN_SI_TOCA") and not old.get("falta") and max(horas(old.get("t")), horas(old.get("aludes_t"))) < 5:
    print("Todavía no toca"); sys.exit(0)
if not KEY:
    info.append("Sin clave de AEMET: falta el secreto AEMET_KEY en GitHub")
else:
    a = limpia(aemet("prediccion/especifica/nivologica/1"))
    out["aludes"] = a
    FALLO_A, CAIDA = not a, False
    info.append("Aludes: %s" % ("%d caracteres" % len(a) if a else "no publicado (fuera de temporada o sin servicio)"))
    for dia in (0, 1):
        m = limpia(aemet("prediccion/especifica/montaña/pasada/area/nav1/dia/%d" % dia))
        if m: out["montana"].append({"dia": dia, "txt": m})
        info.append("Montaña día %d: %s" % (dia, "%d caracteres" % len(m) if m else "sin datos"))
    FALLO_M = len(out["montana"]) < 2 and not (out["montana"] and not CAIDA)
# 31 dic. 2026: AEMET estuvo caída, el boletín llegó vacío y se guardó ENCIMA del bueno. Ahora cada parte conserva la suya, con
# su fecha: «t» es la de la predicción de montaña y «aludes_t» la del boletín. «falta» = algo no se ha podido leer (se reintenta).
out["aludes_t"] = out["t"]
if FALLO_A or not KEY:
    out["aludes"], out["aludes_t"] = old.get("aludes", ""), old.get("aludes_t") or old.get("t", "")
    info.append("Aludes: AEMET no contesta, se conserva el boletín del " + (out["aludes_t"] or "—"))
if FALLO_M or not KEY:
    out["montana"], out["t"] = old.get("montana", []), old.get("t", out["t"])
    info.append("Montaña: AEMET no contesta, se conserva la del " + out["t"])
if FALLO_A or FALLO_M: out["falta"] = True
os.makedirs("nieve", exist_ok=True)
json.dump(out, open("nieve/aludes.json", "w", encoding="utf-8"), ensure_ascii=False, indent=1)
open("nieve/aludes_info.txt", "w", encoding="utf-8").write(ahora.strftime("%Y-%m-%dT%H:%MZ") + "\n" + "\n".join(info) + "\n")
print("\n".join(info))
