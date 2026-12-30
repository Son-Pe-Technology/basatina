"""
📈 HISTÓRICO DEL CLIMA (30 dic. 2026, Pedro). Prepara los datos diarios desde 1950 de cada municipio de Navarra.
Por qué un robot: pedir 76 años de golpe gasta cientos de «consultas» del cupo gratis de Open-Meteo (10.000 al día por
conexión). Si lo pidiera cada móvil, se quedaría sin tiempo. Aquí se pide UNA vez y se guarda en la rama «clima».
- Fuente: archivo de Open-Meteo, modelo «era5_seamless» (ERA5-Land y ERA5, del programa europeo Copernicus). Se usa siempre
  el mismo modelo para poder comparar años; el modelo por defecto cambia en 2017 y falsearía la comparación.
- Primero los 29 pueblos de El tiempo; luego, el resto de municipios. Unos pocos por pasada, para respetar el cupo.
- Cada enero añade el año terminado (barato). No rehace lo que ya está.
Uso: python3 tools/clima_historico.py CARPETA [cuántos]
"""
import datetime, json, os, re, sys, time, unicodedata, urllib.error, urllib.parse, urllib.request
SAL, MAX = sys.argv[1], int(sys.argv[2]) if len(sys.argv) > 2 else 7
UA = {"User-Agent": "BasatiNA/1.0 (https://basatina.es; participa@basatina.es)"}
VARS = ["temperature_2m_max", "temperature_2m_min", "precipitation_sum"]
hoy = datetime.date.today()
FIN = datetime.date((hoy - datetime.timedelta(days=10)).year - 1, 12, 31)   # último año completo (los datos tardan ~6 días)
INI = datetime.date(1950, 1, 1)
slug = lambda s: re.sub(r"[^a-z0-9]+", "-", unicodedata.normalize("NFD", s).encode("ascii", "ignore").decode().lower()).strip("-")

def puntos():
    s = open("web/index.html", encoding="utf-8").read()
    s = s[s.index("const TOWNS=["):]; s = s[:s.index("]];")]
    P = [(n, float(a), float(b)) for n, a, b in re.findall(r"\['([^']+)',([\d.]+),(-[\d.]+)\]?", s)]
    # los 272 municipios, con la misma posición que en el desplegable de El tiempo (MUNI, web/tiempo-detalle.js)
    t = open("web/tiempo-detalle.js", encoding="utf-8").read(); i = t.index("const MUNI=") + 11
    for m in json.JSONDecoder().raw_decode(t[i:])[0]:
        la, lo = m[1], m[2]
        if any(abs(la - a) < .012 and abs(lo - b) < .016 for _, a, b in P): continue
        P.append((m[0], la, lo))
    return P

class Cupo(Exception): pass
def pide(la, lo, d0, d1):
    u = "https://archive-api.open-meteo.com/v1/archive?" + urllib.parse.urlencode({
        "latitude": la, "longitude": lo, "start_date": d0, "end_date": d1, "daily": ",".join(VARS),
        "models": "era5_seamless", "timezone": "Europe/Madrid"})
    for i in range(3):
        try:
            with urllib.request.urlopen(urllib.request.Request(u, headers=UA), timeout=180) as r: j = json.load(r)
            D = j["daily"]
            if len(D["time"]) != (d1 - d0).days + 1: raise ValueError("faltan días")
            return j["elevation"], [[None if v is None else round(v * 10) for v in D[k]] for k in VARS]
        except urllib.error.HTTPError as e:
            t = e.read().decode("utf-8", "ignore")[:200]; print("  aviso:", e.code, t)
            if e.code == 429 and "inutely" not in t: raise Cupo(t)
            time.sleep(65)
        except (OSError, ValueError, KeyError) as e: print("  aviso:", e); time.sleep(20)
    return None

os.makedirs(SAL, exist_ok=True); P = puntos(); hechos = 0; print(len(P), "puntos en total")
try:
    for n, la, lo in P:
        if hechos >= MAX: break
        f = f"{SAL}/{slug(n)}.json"; J = None
        if os.path.exists(f):
            J = json.load(open(f, encoding="utf-8"))
            if J["fin"] >= FIN.isoformat(): continue
        tramos = [(datetime.date.fromisoformat(J["fin"]) + datetime.timedelta(days=1), FIN)] if J else [(INI, datetime.date(1987, 12, 31)), (datetime.date(1988, 1, 1), FIN)]
        D, alt = ([J["mx"], J["mn"], J["p"]], J["alt"]) if J else ([[], [], []], None)
        for a, b in tramos:
            r = pide(la, lo, a, b)
            if not r: raise SystemExit("Open-Meteo no contesta: se deja para la próxima pasada")
            alt = r[0]; [x.extend(y) for x, y in zip(D, r[1])]
            time.sleep(8 if J else 40)
        malos = sum(v is None for x in D for v in x)
        if malos > 60: print("  ", n, "con", malos, "huecos: no se guarda"); continue
        json.dump({"n": n, "la": la, "lo": lo, "alt": alt, "ini": INI.isoformat(), "fin": FIN.isoformat(), "mx": D[0], "mn": D[1], "p": D[2]},
                  open(f, "w", encoding="utf-8"), ensure_ascii=False, separators=(",", ":"))
        hechos += .15 if J else 1; print("✔", n, len(D[0]), "días")
except Cupo as e: print("Cupo gastado; se sigue en la próxima pasada:", e)
finally:
    I = []
    for n, la, lo in P:
        f = f"{SAL}/{slug(n)}.json"
        if os.path.exists(f): I.append([n, la, lo, slug(n)])
    json.dump({"gen": int(time.time()), "total": len(P), "pts": I}, open(f"{SAL}/indice.json", "w", encoding="utf-8"), ensure_ascii=False, separators=(",", ":"))
    print(len(I), "de", len(P), "preparados")
