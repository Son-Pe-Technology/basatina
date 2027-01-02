#!/usr/bin/env python3
"""
🪞 ESPEJO EN EL HP DE LOS DATOS EN VIVO DE GITHUB (2 ene. 2027, Pedro: «una principal y dos de reserva»)

Cada 5 minutos baja a /datos/radar/publico/gh-<rama>-<archivo>.json lo que haya cambiado, para que la app
(web/tres-caminos.js) y el repartidor de Cloudflare (datos/_worker.js) lo lean de aquí si GitHub no contesta.
- Un archivo solo se cambia si llega entero y es un JSON bueno: si GitHub falla, se queda el último que valía.
- Las ramas con muchos archivos (previsión de cada municipio…) se bajan de una vez, comprimidas, cada hora; clima, una vez al día.
- No usa ninguna llave: todo es público. Nada de config/.
- Radar de reserva (web/radar-reserva.js): las imágenes de Kapildui de las últimas 2 horas, que ya baja kapildui.py, como rk-AAAAMMDDHHMM.png.
Prueba sin instalar:  ESPEJO_A=/tmp/espejo python3 espejo.py
"""
import calendar, glob, io, json, os, re, sys, tarfile, time, urllib.error, urllib.request
REPO = "Son-Pe-Technology/basatina"
A = os.environ.get("ESPEJO_A", "/datos/radar/publico"); ESTADO = os.environ.get("ESPEJO_E", os.path.expanduser("~/.espejo.json"))
SUELTOS = ["luz/luz.json", "lluvia/lluvia.json", "lluvia/tiempo_partidos.json", "rios-norte/norte.json", "saih/saih.json", "sismo/vivo.json", "tiempo-casa/pueblos.json", "tiempo-casa/tiempo3d.json",
           "tiempo-casa/avisos.json", "tiempo-casa/aire.json", "tiempo-mapa/tiempo.json", "estaciones/estaciones.json", "estado/estado.json", "satelite/satelite.json"] + ["main/%s.json" % x for x in (
           "noticias/noticias", "noticias/ia_publicadas", "noticias/navarra_hoy", "noticias/desaparecidos", "noticias/desaparecidos_ocultos", "agenda/cultura", "agenda/ajustes", "agenda/ia_cats",
           "carreteras/vialidad", "deporte/partidos", "deporte/adaptado", "deporte/adaptado_resultados", "deporte/calendarios_pdf", "nieve/aludes", "participa/refranes", "efemerides/navarra",
           "avisos/batidas", "avisos/escapadas")]
ENTERAS = {"aemet": 3600, "noruega": 3600, "clima": 86400}   # rama: cada cuántos segundos


def nombre(p):
    return "gh-" + p.replace("/", "_").replace("_", "-", 1)


def pide(u, et=None):
    h = {"User-Agent": "BasatiNA-espejo"}
    if et: h["If-None-Match"] = et
    with urllib.request.urlopen(urllib.request.Request(u, headers=h), timeout=60) as r:
        return r.read(60_000_000), r.headers.get("ETag")


def guarda(p, b):
    json.loads(b)                                   # si no es un JSON entero, da error y no se toca el que había
    d = os.path.join(A, nombre(p)); t = d + ".tmp"
    with open(t, "wb") as f: f.write(b)
    os.chmod(t, 0o644); os.replace(t, d)


def sin_datos(b):
    """La imagen «Sin datos» de Euskalmet: un círculo negro medio transparente (ver raspberry/radar/lluvia_caida.py)."""
    from PIL import Image
    im = Image.open(io.BytesIO(b)).convert("RGBA"); W, H = im.size
    return sum(n for n, (r, g, b, a) in im.getcolors(W * H) if a > 60 and max(r, g, b) < 12) > W * H * .04


def radar():
    """Copia las últimas imágenes de Kapildui y deja radar-kapildui.json: [[hora en que termina el hueco, archivo]…]. El nombre lleva la hora UTC de inicio."""
    K = os.environ.get("ESPEJO_K", "/datos/radar/kapildui/intensity"); ya = time.time(); L = []
    for d in (ya - 86400, ya): L += glob.glob(os.path.join(K, time.strftime("%Y/%m/%d", time.gmtime(d)), "intensity_*.png"))
    F = []
    for o in sorted(L)[::-1]:
        if len(F) == 13: break
        m = re.search(r"_(\d{8})_(\d{4})\.png$", o); t = calendar.timegm(time.strptime(m.group(1) + m.group(2), "%Y%m%d%H%M")) + 600
        if t > ya + 900: continue
        if t < ya - 4 * 3600: break
        n = "rk-" + m.group(1) + m.group(2) + ".png"; d = os.path.join(A, n)
        if not os.path.exists(d):
            b = open(o, "rb").read()
            if b[:8] != b"\x89PNG\r\n\x1a\n" or b"IEND" not in b[-64:] or sin_datos(b): continue     # a medias o sin datos, no
            with open(d + ".tmp", "wb") as f: f.write(b)
            os.chmod(d + ".tmp", 0o644); os.replace(d + ".tmp", d)
        F.insert(0, [t, n])
    for v in glob.glob(os.path.join(A, "rk-*.png")):
        if os.path.basename(v) not in [n for _, n in F] and ya - os.path.getmtime(v) > 3600: os.remove(v)
    d = os.path.join(A, "radar-kapildui.json")
    with open(d + ".tmp", "w") as f: json.dump({"gen": int(ya), "f": F}, f)
    os.chmod(d + ".tmp", 0o644); os.replace(d + ".tmp", d); return len(F)


def main():
    os.makedirs(A, exist_ok=True)
    try: est = json.load(open(ESTADO))
    except Exception: est = {}
    nuevos, mal = 0, []
    for p in SUELTOS:
        et = est.get(p) if os.path.exists(os.path.join(A, nombre(p))) else None
        try:
            b, e = pide("https://raw.githubusercontent.com/%s/%s?t=%d" % (REPO, p, time.time() // 60), et); guarda(p, b); est[p] = e; nuevos += 1
        except urllib.error.HTTPError as x:
            if x.code != 304: mal.append("%s: %s" % (p, x.code))
        except Exception as x: mal.append("%s: %s" % (p, type(x).__name__))
    for rama, cada in ENTERAS.items():
        if time.time() - est.get("t|" + rama, 0) < cada - 60: continue
        try:
            b, _ = pide("https://codeload.github.com/%s/tar.gz/refs/heads/%s" % (REPO, rama)); n = 0
            with tarfile.open(fileobj=io.BytesIO(b), mode="r:gz") as t:
                for m in t:
                    q = m.name.split("/", 1)[-1]
                    if m.isfile() and m.size < 20_000_000 and re.fullmatch(r"(?:[\w-]+/)*[\w-]+\.json", q): guarda(rama + "/" + q, t.extractfile(m).read()); n += 1
            if not n: raise ValueError("vacía")
            est["t|" + rama] = time.time(); nuevos += n
        except Exception as x: mal.append("%s: %s" % (rama, type(x).__name__))
    rk = 0
    try: rk = radar()
    except Exception as x: mal.append("radar: %s %s" % (type(x).__name__, x))
    with open(ESTADO + ".tmp", "w") as f: json.dump(est, f)
    os.replace(ESTADO + ".tmp", ESTADO)
    print("Espejo: %d archivos nuevos, %d imágenes de radar%s" % (nuevos, rk, " · fallos: " + ", ".join(mal) if mal else "")); return 1 if mal else 0


if __name__ == "__main__": sys.exit(main())
