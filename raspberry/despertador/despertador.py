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
Lo que ha lanzado lo apunta en /datos/radar/registro.log. Recuerda en /home/basatina/.despertador.json la última vuelta de cada uno.
"""
import json, os, re, time, urllib.request

REPO = "Son-Pe-Technology/basatina"
TOKEN = "/etc/basatina/despertador.token"
ESTADO = os.path.expanduser("~/.despertador.json")
REGISTRO = "/datos/radar/registro.log"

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


def main():
    try:
        # 7 dic. 2026: solo la llave, aunque el archivo lleve más cosas (saltos de línea, «TOKEN=», comentarios…);
        # si no, urllib da ValueError por la cabecera y no se lanza nada
        m = re.search(r"github_pat_[A-Za-z0-9_]+|gh[pousr]_[A-Za-z0-9]+", open(TOKEN).read())
        tok = m.group(0) if m else open(TOKEN).read().strip()
    except Exception:
        apunta("no encuentro la llave en %s" % TOKEN); return
    try:
        est = json.load(open(ESTADO))
    except Exception:
        est = {}
    t = time.localtime()   # el HP está en hora de Madrid
    minutos = int(time.time() // 60) + (t.tm_gmtoff // 60)   # minutos desde 1970 en hora de aquí
    lanzados, fallos = [], []
    for archivo, cada, desfase, horas, entradas in ROBOTS:
        if horas is not None and t.tm_hour not in horas:
            continue
        turno = (minutos - desfase) // cada          # cambia una vez cada «cada» minutos, en el minuto «desfase»
        clave = archivo + ("|" + json.dumps(entradas, sort_keys=True) if entradas else "")
        if est.get(clave) == turno:
            continue
        if clave not in est:                         # la primera vez solo se apunta, para no lanzarlo todo de golpe
            est[clave] = turno; continue
        try:
            lanza(tok, archivo, entradas)
            est[clave] = turno
            lanzados.append(archivo + (" (%s)" % entradas["tarea"] if entradas else ""))
        except Exception as e:
            fallos.append("%s: %s" % (archivo, getattr(e, "code", None) or (type(e).__name__ + " " + str(e).replace(tok, "***")[:60])))
        time.sleep(1)
    with open(ESTADO + ".tmp", "w") as f:
        json.dump(est, f)
    os.replace(ESTADO + ".tmp", ESTADO)
    if lanzados or fallos:
        apunta(("lanzados: " + ", ".join(lanzados)) + ((" · FALLOS: " + ", ".join(fallos)) if fallos else ""))


if __name__ == "__main__":
    main()
