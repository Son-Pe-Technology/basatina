#!/usr/bin/env python3
"""
📏 Afinar la lluvia del radar con pluviómetros de verdad (2 dic. 2026, Pedro: «adelante con todas»).

Lo lanza calibra-radar.timer cada hora. Hace dos cosas:

1) APUNTAR PAREJAS radar ↔ pluviómetro. Pide a AEMET OpenData las observaciones horarias de las últimas 24 h
   de todas sus estaciones (las de Navarra y alrededores son independientes de Euskalmet) y, para cada estación
   dentro del alcance del radar de Kapildui y cada hora, mira qué COLOR tenía la imagen «lluvia de la última
   hora» de Kapildui encima de la estación justo a esa hora. Guarda la pareja (color, mm del pluviómetro) en
   /datos/radar/calibracion/parejas.jsonl (una línea por pareja, sin repetir).

2) APRENDER LA ESCALA. Con las parejas de los últimos 60 días, para cada color con al menos 8 parejas calcula
   la mediana de lo que midieron los pluviómetros, y lo deja en /datos/radar/calibracion/escala.json.
   lluvia_caida.py usa esa escala en vez de la de la leyenda de Euskalmet cuando existe para un color (y así
   aprende también los colores de las tormentas, que aún no hemos visto).

Las horas sin lluvia en ninguno de los dos (radar transparente y 0 mm) no se guardan: no enseñan nada.
Necesita la clave de AEMET de ~/.aemet (la misma que radar.py). Datos de AEMET: © AEMET.
"""
import datetime, glob, json, math, os, statistics, sys, time, urllib.request, urllib.error

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from lluvia_caida import sin_datos, B, CENTRO, ALCANCE_KM, RADAR, km, imagenes

CARPETA = "/datos/radar/calibracion"
PAREJAS = os.path.join(CARPETA, "parejas.jsonl")
ESCALA = os.path.join(CARPETA, "escala.json")
REGISTRO = "/datos/radar/registro.log"
CLAVE = os.path.expanduser("~/.aemet")
API = "https://opendata.aemet.es/opendata/api/observacion/convencional/todas"
MIN_PAREJAS = 8
DIAS = 60


def apunta(texto):
    linea = datetime.datetime.now().strftime("%Y-%m-%d %H:%M:%S") + "  calibra_radar: " + texto
    print(linea)
    try:
        with open(REGISTRO, "a", encoding="utf-8") as f:
            f.write(linea + "\n")
    except OSError:
        pass


def pide(url, clave=None):
    for n in range(3):
        try:
            req = urllib.request.Request(url, headers={"User-Agent": "BasatiNA-radar/1.0"})
            if clave:
                req.add_header("api_key", clave)
            with urllib.request.urlopen(req, timeout=60) as r:
                return r.read()
        except (urllib.error.URLError, TimeoutError) as e:
            if n == 2:
                raise
            time.sleep(15 * (n + 1))


def color_en(img, la, lo):
    """El color que más se repite en 3 × 3 píxeles sobre la estación ('-' si es transparente)."""
    W, H = img.size
    x = int((lo - B["w"]) / (B["e"] - B["w"]) * W)
    y = int((B["n"] - la) / (B["n"] - B["s"]) * H)
    c = {}
    for i in range(x - 1, x + 2):
        for j in range(y - 1, y + 2):
            if 0 <= i < W and 0 <= j < H:
                r, g, b, a = img.getpixel((i, j))
                k = "-" if a < 128 else f"{r},{g},{b}"
                c[k] = c.get(k, 0) + 1
    return max(c, key=c.get) if c else "-"


def imagen_de(fin_utc):
    """Imagen «last_accumulated» cuyo hueco termina a la hora `fin_utc` (los nombres llevan el inicio, en UTC)."""
    t = fin_utc - datetime.timedelta(minutes=10)
    f = os.path.join(RADAR, "last_accumulated", f"{t:%Y/%m/%d}", f"last_accumulated_{t:%Y%m%d_%H%M}.png")
    return f if os.path.exists(f) else None


def apunta_parejas():
    from PIL import Image
    clave = open(CLAVE).read().strip()
    j = json.loads(pide(API, clave).decode("latin-1"))
    if j.get("estado") != 200 or not j.get("datos"):
        apunta("AEMET no da observaciones ahora (%s)" % j.get("estado")); return 0
    obs = json.loads(pide(j["datos"]).decode("latin-1"))
    hechas = set()
    try:
        for l in open(PAREJAS, encoding="utf-8"):
            d = json.loads(l); hechas.add((d["e"], d["t"]))
    except OSError:
        pass
    nuevas, cache = [], {}
    for o in obs:
        try:
            la, lo, prec, e = float(o["lat"]), float(o["lon"]), o.get("prec"), o["idema"]
            fin = datetime.datetime.strptime(o["fint"][:19], "%Y-%m-%dT%H:%M:%S").replace(tzinfo=datetime.timezone.utc)
        except (KeyError, ValueError, TypeError):
            continue
        if prec is None or fin.minute != 0 or km((la, lo), CENTRO) > ALCANCE_KM - 5:
            continue
        t = fin.strftime("%Y-%m-%dT%H:%MZ")
        if (e, t) in hechas:
            continue
        f = imagen_de(fin)
        if not f:
            continue
        if f not in cache:
            cache[f] = Image.open(f).convert("RGBA")
        if sin_datos(cache[f]):                            # radar parado: no enseña nada
            continue
        col = color_en(cache[f], la, lo)
        hechas.add((e, t))
        if col == "-" and float(prec) == 0:
            continue
        nuevas.append({"e": e, "t": t, "c": col, "mm": round(float(prec), 1), "n": o.get("ubi", "")})
    if nuevas:
        os.makedirs(CARPETA, exist_ok=True)
        with open(PAREJAS, "a", encoding="utf-8") as fh:
            for d in nuevas:
                fh.write(json.dumps(d, ensure_ascii=False) + "\n")
    return len(nuevas)


def aprende():
    limite = (datetime.datetime.now(datetime.timezone.utc) - datetime.timedelta(days=DIAS)).strftime("%Y-%m-%dT%H:%MZ")
    por = {}
    try:
        for l in open(PAREJAS, encoding="utf-8"):
            d = json.loads(l)
            if d["t"] >= limite and d["c"] != "-":
                por.setdefault(d["c"], []).append(d["mm"])
    except OSError:
        return
    esc = {c: round(statistics.median(v), 2) for c, v in por.items() if len(v) >= MIN_PAREJAS}
    tmp = ESCALA + ".tmp"
    json.dump({"gen": int(time.time()), "escala": esc, "parejas": {c: len(v) for c, v in por.items()}}, open(tmp, "w"), indent=1)
    os.replace(tmp, ESCALA)
    apunta("escala aprendida para %d color(es) de %d vistos" % (len(esc), len(por)))


if __name__ == "__main__":
    try:
        n = apunta_parejas()
        apunta("%d pareja(s) nueva(s) radar-pluviómetro" % n)
    except Exception as e:
        apunta("error %s: %s" % (type(e).__name__, e))
    aprende()
