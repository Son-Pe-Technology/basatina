#!/usr/bin/env python3
"""Guarda en el HP todas las fotos y los cantos de Flora y fauna, y una copia de las fichas (27 dic. 2026).

1. Baja las listas y los textos de basatina.es a ./datos (copia de seguridad).
2. Pide cada foto y cada canto a nuestro nginx (127.0.0.1:8091/ff/...), que los trae de su web y se los queda.

Va despacio, cada web por su lado y con su pausa, para no molestar ni que nos bloqueen. Apunta lo hecho en hechas.txt:
se puede cortar y seguir. sembrar-flora.timer lo lanza cada noche a las 2:30 para recoger lo nuevo.
    python3 sembrar_flora.py            # todo
    python3 sembrar_flora.py --cuenta   # solo dice cuánto falta
"""
import json, os, re, sys, threading, time, urllib.error, urllib.request
AQUI = os.path.dirname(os.path.abspath(__file__))
DATOS = os.path.join(AQUI, "datos"); HECHAS = os.path.join(AQUI, "hechas.txt")
WEB = os.environ.get("FF_WEB", "https://basatina.es/especies/")
LISTA = os.environ.get("FF_LISTA", "https://raw.githubusercontent.com/Son-Pe-Technology/basatina/main/web/especies.js")
NGINX = os.environ.get("FF_NGINX", "http://127.0.0.1:8091/ff/")
# web → (letra, segundos entre archivo y archivo). LAS LETRAS, IGUAL QUE EN arriba.conf Y EN web/flora-guardado.js
SITIOS = {"inaturalist-open-data.s3.amazonaws.com": ("i", .15), "static.inaturalist.org": ("s", 1.2), "thumb.wikimedia.org": ("t", .6),
          "upload.wikimedia.org": ("u", .8), "xeno-canto.org": ("x", 2.5), "observation.org": ("o", 2.5)}
UA = {"User-Agent": "BasatiNA/1.0 (https://basatina.es; participa@basatina.es)"}

def baja(url, nombre):
    """baja una copia; si falla, vale la que hubiera"""
    p = os.path.join(DATOS, nombre)
    for n in range(3):
        try:
            b = urllib.request.urlopen(urllib.request.Request(url, headers=UA), timeout=60).read()
            if nombre.endswith(".json"): json.loads(b)
            elif len(b) < 100000: raise ValueError("lista demasiado corta")
            os.makedirs(os.path.dirname(p), exist_ok=True)
            with open(p + ".nuevo", "wb") as f: f.write(b)
            os.replace(p + ".nuevo", p); return b
        except urllib.error.HTTPError as e:
            if e.code == 404: return None
        except Exception: pass
        time.sleep(3 * (n + 1))
    return open(p, "rb").read() if os.path.exists(p) else None

def direcciones():
    U, vis, mal = [], set(), 0
    def pon(u):
        m = re.match(r"https://([^/]+)(/.*)$", u or "")
        if m and m[1] in SITIOS and u not in vis: vis.add(u); U.append((m[1], m[2]))
    b = baja(LISTA, "especies.js")                              # Navarra, primero las fotos de la lista
    if b: [pon(u) for u in re.findall(r'"ph":"(https://[^"]+)"', b.decode())]
    m = baja(WEB + "mundo.json", "mundo.json")
    det = []
    for n in range(500): det.append(baja(WEB + "%d.json" % n, "%d.json" % n)); time.sleep(.03)
    if m: [pon(o.get("ph")) for o in json.loads(m)["e"]]
    for n in range(1000): det.append(baja(WEB + "m/%d.json" % n, "m/%d.json" % n)); time.sleep(.03)
    for x in det:
        if not x: mal += 1; continue
        for d in json.loads(x).values():
            for c in ("au", "ph"): [pon(y.get("u")) for y in d.get(c) or []]
    print("Copia de las fichas hecha (%d archivos sin bajar)." % mal, flush=True)
    return U

def main():
    hechas = set(open(HECHAS).read().split("\n")) if os.path.exists(HECHAS) else set()
    U = direcciones(); F = {}
    for h, r in U:
        if h + r not in hechas: F.setdefault(h, []).append(r)
    tot = sum(map(len, F.values()))
    print("%d fotos y cantos en total · faltan %d" % (len(U), tot), flush=True)
    if "--cuenta" in sys.argv: return
    if not U: sys.exit("No hay lista de fotos: ¿hay internet?")
    est = {"bien": 0, "mal": 0, "mb": 0.0}; cer = threading.Lock(); ap = open(HECHAS, "a")
    def sitio(h, R):
        letra, pausa = SITIOS[h]; seg = 0
        for r in R:
            for n in range(4):
                try:
                    q = urllib.request.urlopen(urllib.request.Request(NGINX + letra + r), timeout=90); t = 0
                    if not re.match(r"image|audio|video|application/ogg|.*octet-stream", q.headers.get("Content-Type") or ""): raise ValueError("no es una foto ni un canto")
                    while True:
                        c = q.read(1 << 16)
                        if not c: break
                        t += len(c)
                    with cer: est["bien"] += 1; est["mb"] += t / 1e6; ap.write(h + r + "\n"); ap.flush()
                    seg = 0; break
                except urllib.error.HTTPError as e:
                    if e.code in (404, 410, 403):                 # ya no está en su web: se apunta como fallo y a otra
                        with cer: est["mal"] += 1
                        break
                    time.sleep(60 * (n + 1) if e.code == 429 else 5 * (n + 1))
                except Exception: time.sleep(8 * (n + 1))
            else:
                with cer: est["mal"] += 1
                seg += 1
                if seg >= 15: print("%s no contesta: se deja para la próxima noche" % h, flush=True); return
            time.sleep(pausa)
    H = [threading.Thread(target=sitio, args=x, daemon=True) for x in F.items()]; [t.start() for t in H]
    while any(t.is_alive() for t in H):
        for _ in range(60):
            time.sleep(1)
            if not any(t.is_alive() for t in H): break
        print("%d de %d · fallos %d · %.1f GB" % (est["bien"], tot, est["mal"], est["mb"] / 1000), flush=True)
    print("Terminado: %d guardadas, %d fallos, %.1f GB." % (est["bien"], est["mal"], est["mb"] / 1000), flush=True)

if __name__ == "__main__": main()
