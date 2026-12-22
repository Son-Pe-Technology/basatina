"""⚽🌧️ El tiempo durante los partidos de fútbol (22 dic. 2026, idea de Pedro)

Para Tercera Federación, Primera Autonómica (masculinas y femeninas) y Regional Preferente. Solo fútbol. Lo lanza el robot de la lluvia (lluvia.yml) cada
hora y solo hace algo si hay partidos con HORA y CAMPO en los próximos 3 días. La previsión se renueva cada 3 horas.
Cómo se rellena: el viernes BasatiNA avisa a los administradores de que faltan los horarios (admin_pendientes.py), Pedro
los pasa y se apuntan en deporte/partidos.json: «f», «h» y «lugar», que tiene que acabar en el pueblo («Merkatondoa, Estella-Lizarra»).
Deja tiempo_partidos.json en la rama «lluvia»: {gen, m: {id del partido: [código, grados, % de lluvia, mm, viento km/h]}}.
Se mira desde la hora de empezar hasta que acaba (unas dos horas). Datos: Open-Meteo (CC BY 4.0)."""
import datetime, json, os, sys, unicodedata, re
from zoneinfo import ZoneInfo
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from lluvia_pueblos import baja, pueblos, PUB

LIGAS = ("Tercera Federación", "Tercera Federación femenina", "Primera Autonómica", "Primera Autonómica Femenina", "Regional Preferente")
RAIZ = "https://raw.githubusercontent.com/Son-Pe-Technology/basatina/"
MADRID = ZoneInfo("Europe/Madrid")
llano = lambda s: "".join(c for c in unicodedata.normalize("NFD", s.lower()) if unicodedata.category(c) != "Mn").strip()

def sitios():
    D = {}
    for p in pueblos():
        for n in [p["n"]] + re.split(r"\s*/\s*", p["n"]):
            D.setdefault(llano(n), []).append(p)
    # si dos pueblos se llaman igual no se adivina: hay que escribir el nombre completo
    return {k: v[0]["pt"] for k, v in D.items() if len({x["m"] for x in v}) == 1}

def resumen(H, ini):
    """[código, grados, % lluvia, mm, viento] de las horas que toca el partido"""
    h0 = ini.replace(minute=0); fin = ini + datetime.timedelta(minutes=110)
    I = [i for i, t in enumerate(H["time"]) if h0 <= datetime.datetime.fromisoformat(t) < fin]
    v = lambda k: [H[k][i] for i in I if H[k][i] is not None]
    if not I or not v("temperature_2m") or not v("weather_code"): return None
    T = v("temperature_2m")
    # la lluvia de Open-Meteo a las 17:00 es la caída entre las 16:00 y las 17:00
    J = [i for i, t in enumerate(H["time"]) if h0 < datetime.datetime.fromisoformat(t) < fin + datetime.timedelta(hours=1)]
    mm = sum(H["precipitation"][i] or 0 for i in J)
    return [max(v("weather_code")), round(sum(T) / len(T)), max(v("precipitation_probability") or [0]), round(mm, 1), round(max(v("wind_speed_10m") or [0]))]

def main():
    ahora = datetime.datetime.now(MADRID).replace(tzinfo=None)
    P = json.loads(baja(os.environ.get("PARTIDOS_URL", RAIZ + "main/deporte/partidos.json")))["partidos"]
    S, L, sin = sitios(), [], []
    for x in P:
        if x.get("dep") != "futbol" or x.get("comp") not in LIGAS or not x.get("h") or x.get("res"): continue
        ini = datetime.datetime.fromisoformat(x["f"] + "T" + x["h"])
        if not ahora - datetime.timedelta(hours=2) < ini < ahora + datetime.timedelta(days=3): continue
        pt = S.get(llano((x.get("lugar") or "").split(",")[-1]))
        if pt: L.append((x["id"], ini, tuple(pt)))
        else: sin.append(x.get("lugar") or x["loc"])
    if sin: print("Sin pueblo reconocido:", "; ".join(sin))
    try: V = json.loads(baja(RAIZ + "lluvia/tiempo_partidos.json"))
    except Exception: V = {"gen": 0, "m": {}}
    clave = sorted("%s %s" % (i, t.isoformat()) for i, t, _ in L)
    if L and not (V.get("k") == clave and ahora.timestamp() - V["gen"] < 170 * 60):
        pts = sorted({p for _, _, p in L})
        u = ("https://api.open-meteo.com/v1/forecast?latitude=%s&longitude=%s&hourly=temperature_2m,precipitation_probability,precipitation,"
             "weather_code,wind_speed_10m&forecast_days=5&timezone=Europe%%2FMadrid" % (",".join(str(p[0]) for p in pts), ",".join(str(p[1]) for p in pts)))
        try:
            d = json.loads(baja(u)); d = d if isinstance(d, list) else [d]
            H = {p: r["hourly"] for p, r in zip(pts, d)}
            M = {i: resumen(H[p], t) for i, t, p in L}
            V = {"gen": int(datetime.datetime.now(MADRID).timestamp()), "k": clave, "m": {i: r for i, r in M.items() if r}}
        except Exception as e:
            print("Open-Meteo falló (%s): se deja la previsión anterior" % type(e).__name__)
    elif not L:
        V = {"gen": 0, "k": [], "m": {}}
    os.makedirs(PUB, exist_ok=True)
    json.dump(V, open(os.path.join(PUB, "tiempo_partidos.json"), "w", encoding="utf-8"), separators=(",", ":"))
    print("Tiempo de %d partidos (%d con hora y campo)" % (len(V["m"]), len(L)))

if __name__ == "__main__":
    try: main()
    except Exception as e: print("Tiempo de los partidos: ERROR", type(e).__name__, e)   # no debe parar la lluvia
