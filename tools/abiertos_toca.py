"""
¿Toca bajar los datos abiertos de Navarra? (28 dic. 2026: su web estuvo caída y el robot tardó hora y media en rendirse)
El robot se despierta cada día, pero solo trabaja si los datos de la app tienen 7 días o más. Antes de empezar pregunta
si la web contesta (unos 2 minutos como mucho). Si está caída, lo deja para el día siguiente sin avisar por correo;
solo da error, y entonces GitHub manda el correo, cuando los datos llegan a los 10 días.
  python3 tools/abiertos_toca.py          escribe seguir=si|no para el resto del robot
  python3 tools/abiertos_toca.py fallo    la descarga ha fallado a medias: ¿es para avisar ya?
"""
import datetime, os, re, sys, time, urllib.request

CADA, AVISO = 7, 10
URL = "https://datosabiertos.navarra.es/api/3/action/package_show?id=museos-de-navarra-"


def dias():
    try:
        t = re.search(r'"t":\s*"(\d{4}-\d\d-\d\d)"', open("web/abiertos.js", encoding="utf-8").read(2000)).group(1)
        return (datetime.date.today() - datetime.date.fromisoformat(t)).days
    except Exception: return 999   # sin fecha: como si fueran muy viejos


def contesta():
    for i in range(3):
        try:
            r = urllib.request.Request(URL, headers={"User-Agent": "BasatiNA/1.0 (+https://basatina.es)"})
            if b'"success": true' in urllib.request.urlopen(r, timeout=30).read().replace(b'":true', b'": true'): return True
            print("  responde, pero no con los datos", flush=True)
        except Exception as e: print("  intento", i + 1, e, flush=True)
        if i < 2: time.sleep(10)
    try:   # 31 dic. 2026: la copia que baja el HP (tools/casa.py)
        sys.path.insert(0, os.path.dirname(os.path.abspath(__file__))); import casa
        if b'"success"' in casa._casa(URL): print("  la web no contesta, pero la copia de casa sí"); return True
    except Exception as e: print("  casa:", e, flush=True)
    return False


def acaba(seguir, texto, error=False):
    print(texto); print(f"::{'error' if error else 'notice'}::{texto}")
    if os.environ.get("GITHUB_OUTPUT"): open(os.environ["GITHUB_OUTPUT"], "a").write(f"seguir={seguir}\n")
    sys.exit(1 if error else 0)


if __name__ == "__main__":
    d = dias()
    if sys.argv[1:] == ["fallo"]:
        acaba("no", f"La descarga ha fallado. Los datos de la app tienen {d} días; se vuelve a intentar mañana.", d >= AVISO)
    if os.environ.get("GITHUB_EVENT_NAME") == "schedule" and d < CADA:
        acaba("no", f"Hoy no toca: los datos tienen {d} días.")
    if contesta(): acaba("si", "La web de Datos Abiertos contesta: a trabajar.")
    acaba("no", f"La web de Datos Abiertos de Navarra no contesta. Los datos de la app tienen {d} días; se vuelve a intentar mañana.", d >= AVISO)
