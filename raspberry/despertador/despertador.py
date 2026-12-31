#!/usr/bin/env python3
"""
⏰ DESPERTADOR DE LOS ROBOTS DE GITHUB, DESDE EL HP (7 dic. 2026)

GitHub lanza los robots «programados» (schedule) cuando le viene bien: el 7 dic. 2026, de los titulares (cada 30 min)
solo salieron 2 vueltas en todo el día, y la IA de las noticias (cada 3 h) no salió ninguna entre las 6 y las 15 h.
Con 33 robots programados en el mismo repositorio, GitHub los retrasa horas o se los salta.

Este programa corre en el HP cada 5 minutos y, cuando le toca a cada robot, le pide a GitHub que lo lance YA
(«workflow_dispatch», que GitHub sí cumple al momento). Los horarios de GitHub se dejan puestos como reserva: si el HP
está apagado, los robots siguen saliendo (aunque tarde). Si un robot sale dos veces seguidas no pasa nada: todos
guardan solo si hay cambios.

La llave (token de GitHub con permiso SOLO para «Actions» del repositorio basatina) está en /etc/basatina/despertador.token,
que solo puede leer el usuario basatina. No se imprime nunca.
31 dic. 2026: la lista de robots se lee de config/despertador.json (en GitHub), así que para añadir o cambiar uno ya no hay
que tocar el HP. Si no se puede leer, usa la última copia buena (~/.despertador-lista.json) y, si no la hay, la lista ROBOTS
de aquí abajo. Además de «cada tantos minutos» admite horas fijas (de Madrid) y días concretos.
Para ver qué lista tiene y qué toca, sin lanzar nada:  python3 despertador.py --ver

Lo que ha lanzado lo apunta en /datos/radar/registro.log. Recuerda en /home/basatina/.despertador.json la última vuelta de cada uno.
"""
import datetime, json, os, re, sys, time, urllib.request

REPO = "Son-Pe-Technology/basatina"
TOKEN = "/etc/basatina/despertador.token"
ESTADO = os.path.expanduser("~/.despertador.json")
REGISTRO = "/datos/radar/registro.log"
LISTA = "https://raw.githubusercontent.com/%s/main/config/despertador.json" % REPO
COPIA = os.path.expanduser("~/.despertador-lista.json")
MARGEN = 120   # minutos: si el HP estaba apagado a la hora fija, aún lo lanza hasta 2 horas después

# (archivo del robot, cada cuántos minutos, minuto de desfase, horas de Madrid en que se lanza o None = siempre, entradas)
ROBOTS = [
    ("noticias.yml",         30, 17, None, None),                  # titulares (y «Se busca»)
    ("ia.yml",              120,  5, range(6, 24), {"tarea": "noticias"}),   # noticias propias de la IA, cada 2 h de 6 a 23 h (8 dic. 2026)
    ("ia.yml",             1440, 340, None, {"tarea": "hoy"}),     # «Navarra hoy», a las 5:40
    ("admin-avisos.yml",     10,  3, None, None),                  # avisos de lo pendiente a los administradores
    ("rios-norte.yml",       10,  3, None, None),                  # Bidasoa
    ("radar.yml",            30,  7, None, None),                  # radar de Rainbow
    ("vialidad.yml",         30,  7, None, None),                  # vialidad invernal (DGT)
    ("lluvia.yml",           60, 12, None, None),                  # lluvia de 15 en 15 min por pueblos
    ("curiosas.yml",        360, 23, range(6, 21), None),          # noticias curiosas
    ("aemet-municipios.yml", 240, 37, None, None),                 # AEMET por municipios
    ("tiempo-mapa.yml",     180, 41, None, None),                  # mapa del tiempo de Navarra
    ("pages.yml",           180, 41, None, None),                  # publicar la web
    # semanales: 10080 minutos, y el desfase se cuenta desde el jueves a las 0:00 (el 1 ene. 1970 fue jueves)
    ("deporte.yml",       10080, 5640, None, None),                # Deporte, domingos a las 22:00 (22 dic. 2026)
    ("deporte.yml",       10080, 6180, None, None),                # Deporte, lunes a las 7:00
    ("deporte.yml",       10080, 9060, None, None),                # Deporte, miércoles a las 7:00
    ("viaje.yml",           360, 23, range(6, 23), None),          # gasolineras, recarga, puertos
]


def apunta(t):
    try:
        with open(REGISTRO, "a") as f:
            f.write(time.strftime("%Y-%m-%d %H:%M") + " despertador: " + t + "\n")
    except Exception:
        pass


def lanza(tok, archivo, entradas):
    cuerpo = {"ref": "main"}
    if entradas:
        cuerpo["inputs"] = entradas
    r = urllib.request.Request("https://api.github.com/repos/%s/actions/workflows/%s/dispatches" % (REPO, archivo),
                               data=json.dumps(cuerpo).encode(), method="POST",
                               headers={"Authorization": "Bearer " + tok, "Accept": "application/vnd.github+json",
                                        "X-GitHub-Api-Version": "2022-11-28", "User-Agent": "BasatiNA-despertador"})
    with urllib.request.urlopen(r, timeout=30) as f:
        return f.status


HORA = re.compile(r"([01]\d|2[0-3]):[0-5]\d")


def valida(J):
    """Devuelve (cada, fijos) o lanza un error si la lista no está bien: así una errata no deja al HP sin robots."""
    cada, fijos = [], []
    for x in J["cada"]:
        h = x.get("de_a")
        cada.append((x["robot"], int(x["minutos"]), int(x["desfase"]), range(int(h[0]), int(h[1]) + 1) if h else None, x.get("entradas")))
    for x in J["fijos"]:
        if not x["horas"] or not all(HORA.fullmatch(h) for h in x["horas"]):
            raise ValueError("hora mal escrita en " + x["robot"])
        if x.get("fecha"):
            datetime.date.fromisoformat(x["fecha"])
        if any(d not in range(7) for d in x.get("dias") or []):
            raise ValueError("día mal escrito en " + x["robot"])
        fijos.append((x["robot"], x["horas"], x.get("dias"), x.get("fecha"), x.get("entradas")))
    if not cada or any(c[1] < 5 for c in cada) or not all(re.fullmatch(r"[a-z0-9_-]+\.yml", c[0]) for c in cada + fijos):
        raise ValueError("lista vacía o con un robot mal escrito")
    return cada, fijos


def lista():
    try:
        with urllib.request.urlopen(urllib.request.Request(LISTA, headers={"User-Agent": "BasatiNA-despertador"}), timeout=20) as f:
            J = json.loads(f.read())
        v = valida(J)
        with open(COPIA + ".tmp", "w") as f:
            json.dump(J, f)
        os.replace(COPIA + ".tmp", COPIA)
        return v + ("GitHub",)
    except Exception as e:
        try:
            return valida(json.load(open(COPIA))) + ("copia guardada (%s)" % type(e).__name__,)
        except Exception:
            return ROBOTS, [], "lista de reserva (%s)" % type(e).__name__


def toca_fijo(ahora, horas, dias, fecha):
    """La última hora fija que ha llegado en los últimos MARGEN minutos, o None. dias: 0 = lunes … 6 = domingo"""
    m = None
    for atras in (1, 0):   # ayer también, por las horas de poco antes de medianoche
        d = ahora.date() - datetime.timedelta(days=atras)
        if (dias and d.weekday() not in dias) or (fecha and d.isoformat() != fecha):
            continue
        for h in sorted(horas):
            t = datetime.datetime.combine(d, datetime.time(int(h[:2]), int(h[3:])))
            if 0 <= (ahora - t).total_seconds() < MARGEN * 60:
                m = t
    return m


def main():
    cada_x, fijos, origen = lista()
    if "--ver" in sys.argv:
        print("Lista leída de: %s\n%d robots cada cierto tiempo y %d a horas fijas" % (origen, len(cada_x), len(fijos)))
        for f, h, d, fe, _ in fijos:
            print("  %-24s %s%s%s" % (f, ", ".join(h), "  días " + ",".join("LMXJVSD"[i] for i in d) if d else "", "  el " + fe if fe else ""))
        return
    if origen != "GitHub":
        apunta("no he podido leer la lista de GitHub: uso la " + origen)
    try:
        tok = open(TOKEN).read().strip()
    except Exception:
        apunta("no encuentro la llave en %s" % TOKEN); return
    try:
        est = json.load(open(ESTADO))
    except Exception:
        est = {}
    t = time.localtime()   # el HP está en hora de Madrid
    minutos = int(time.time() // 60) + (t.tm_gmtoff // 60)   # minutos desde 1970 en hora de aquí
    lanzados, fallos = [], []
    for archivo, cada, desfase, horas, entradas in cada_x:
        if horas is not None and t.tm_hour not in horas:
            continue
        turno = (minutos - desfase) // cada          # cambia una vez cada «cada» minutos, en el minuto «desfase»
        clave = archivo + ("|" + json.dumps(entradas, sort_keys=True) if entradas else "")
        if cada == 10080:
            clave += "|%d" % desfase                 # varias vueltas a la semana del mismo robot
        if est.get(clave) == turno:
            continue
        if clave not in est:                         # la primera vez solo se apunta, para no lanzarlo todo de golpe
            est[clave] = turno; continue
        try:
            lanza(tok, archivo, entradas)
            est[clave] = turno
            lanzados.append(archivo + (" (%s)" % entradas["tarea"] if entradas else ""))
        except Exception as e:
            fallos.append("%s: %s" % (archivo, getattr(e, "code", type(e).__name__)))
        time.sleep(1)
    ahora = datetime.datetime.fromtimestamp(time.time())
    for archivo, horas, dias, fecha, entradas in fijos:
        m = toca_fijo(ahora, horas, dias, fecha)
        clave = "fijo|" + archivo + ("|" + json.dumps(entradas, sort_keys=True) if entradas else "")
        if not m or est.get(clave, "") >= m.isoformat():
            continue
        try:
            lanza(tok, archivo, entradas)
            est[clave] = m.isoformat()
            lanzados.append(archivo + " (de las %s)" % m.strftime("%H:%M"))
        except Exception as e:
            fallos.append("%s: %s" % (archivo, getattr(e, "code", type(e).__name__)))
        time.sleep(1)
    with open(ESTADO + ".tmp", "w") as f:
        json.dump(est, f)
    os.replace(ESTADO + ".tmp", ESTADO)
    if lanzados or fallos:
        apunta(("lanzados: " + ", ".join(lanzados)) + ((" · FALLOS: " + ", ".join(fallos)) if fallos else ""))


if __name__ == "__main__":
    main()
