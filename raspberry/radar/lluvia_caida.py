#!/usr/bin/env python3
"""
🌧️ Lluvia CAÍDA por pueblos con el radar de Kapildui (Euskalmet), 2 dic. 2026 (Pedro: «adelante con todas»).

Lo lanza radar.service en cada vuelta (cada 10 min), justo después de radar.py. Usa las imágenes que ya guarda
kapildui.py y calcula, para cada pueblo de Navarra que cubre el radar:
  · ahora  → intensidad de la lluvia ahora (mm/h), del informe «intensity» (la imagen más reciente)
  · hora   → lluvia de la última hora (mm), del informe «last_accumulated» (Euskalmet ya la corrige con sus
             pluviómetros)
  · hoy    → lluvia desde las 00:00 (mm): suma de las imágenes «last_accumulated» que terminan en punto
             (cada una cubre una hora entera, sin solaparse). Las horas de Euskalmet son UTC (ver hora_de).
Deja el resultado en /datos/radar/publico/lluvia_caida.json, que el servidor publica en «rutas_casa»/radar/
(nginx con permiso CORS) y que la app enseña en El tiempo.

DÓNDE CAE CADA PÍXEL: las imágenes son de 800 × 800 píxeles, un cuadrado de unos 200 km (250 m por píxel)
centrado en el radar. Los límites son los mismos con los que la app ya las pone en el mapa (index.html, EUSB).
El radar ve unos 100 km a su alrededor: los pueblos más lejos (el extremo este de Navarra) quedan sin dato.

QUÉ LLUVIA ES CADA COLOR: la API no da la leyenda. Si calibra_radar.py ya ha aprendido algún color con los
pluviómetros de AEMET (/datos/radar/calibracion/escala.json), se usa ese valor. Si no, Se usa la escala de colores de los mapas de precipitación
de Euskalmet (0,1 · 0,2 · 0,3 · 0,4 · 0,5 · 1 · 1,5 · 2 … 10 mm, captura de Pedro del 2 dic. 2026), que
coincide con los colores que salen en las imágenes del radar. Para cada tramo se usa el valor del medio.
Los colores que no están en la tabla (lluvias más fuertes, aún no vistas) se estiman por su tono y se
apuntan en el registro para afinar la tabla. Es una ESTIMACIÓN del radar, no la medida de un pluviómetro.
"""
import colorsys, datetime, glob, json, math, os, re, time, urllib.request

RADAR = "/datos/radar/kapildui"
SALIDA = "/datos/radar/publico/lluvia_caida.json"
REGISTRO = "/datos/radar/registro.log"
PUEBLOS_CACHE = os.path.expanduser("~/radar/pueblos.json")
PUEBLOS_URL = "https://raw.githubusercontent.com/Son-Pe-Technology/basatina/main/web/pueblos.js"
B = {"n": 43.655708, "s": 41.864983, "w": -3.7478, "e": -1.2893926}   # = EUSB de la app
CENTRO = ((B["n"] + B["s"]) / 2, (B["w"] + B["e"]) / 2)
ALCANCE_KM = 100
# color exacto → mm (o mm/h) del medio del tramo
PALETA = {
    (115, 255, 32): 0.15, (53, 212, 32): 0.25, (0, 170, 0): 0.35, (0, 85, 0): 0.45,
    (0, 255, 255): 0.75, (0, 170, 255): 1.25, (0, 85, 255): 1.75,
}
# Ecos fijos del radar (21 dic. 2026): sitios donde el radar marca lluvia casi todos los días aunque no llueva
# (Lerga). Los detecta solo raspberry/rios/cronicas_datos.py con el historial y los apunta en este archivo; esos
# pueblos no salen en lluvia_caida.json, así la app enseña el dato del pueblo de al lado, que sí es lluvia de verdad.
ECOS = "/datos/radar/historial/ecos.json"
ECOS_FIJOS = {"Lerga"}   # por si el archivo aún no existe
VIEJA_MIN = 150  # una imagen de hace más de 2 h y media (sin lluvia, kapildui.py solo baja cada hora y Euskalmet va con ~30 min de retraso) ya no vale para «ahora» ni para «última hora»


def apunta(texto):
    linea = datetime.datetime.now().strftime("%Y-%m-%d %H:%M:%S") + "  lluvia_caida: " + texto
    print(linea)
    try:
        with open(REGISTRO, "a", encoding="utf-8") as f:
            f.write(linea + "\n")
    except OSError:
        pass


def pueblos():
    """[nombre, lat, lon] de web/pueblos.js (se baja de GitHub una vez por semana)."""
    try:
        if time.time() - os.path.getmtime(PUEBLOS_CACHE) < 7 * 86400:
            return json.load(open(PUEBLOS_CACHE, encoding="utf-8"))
    except OSError:
        pass
    try:
        js = urllib.request.urlopen(urllib.request.Request(PUEBLOS_URL, headers={"User-Agent": "BasatiNA-radar"}), timeout=60).read().decode("utf-8")
        d = json.loads(re.sub(r";\s*$", "", js[js.index("{"):]))
        L = [[p["n"], p["pt"][0], p["pt"][1]] for p in d["pueblos"]]
        json.dump(L, open(PUEBLOS_CACHE, "w", encoding="utf-8"), ensure_ascii=False)
        return L
    except Exception as e:
        apunta("no se han podido bajar los pueblos (%s)" % e)
        try:
            return json.load(open(PUEBLOS_CACHE, encoding="utf-8"))
        except OSError:
            return []


DESCONOCIDOS = set()


def sin_datos(im):
    """¿Es la imagen «Sin datos / Ez dago daturik»? Cuando el radar está parado, Euskalmet manda esa para todo el día (2 ene. 2027):
    un círculo negro medio transparente, que se leía como «0 mm» en todos los pueblos en plena lluvia. La lluvia nunca es negra."""
    im = im.convert("RGBA"); W, H = im.size
    return sum(n for n, (r, g, b, a) in im.getcolors(W * H) if a > 60 and max(r, g, b) < 12) > W * H * .04


def buena(f):
    from PIL import Image
    try: im = Image.open(f).convert("RGBA")
    except Exception: return None
    return None if sin_datos(im) else im


def valor(px):
    r, g, b, a = px
    if a < 128:
        return 0.0
    v = PALETA.get((r, g, b))
    if v is not None:
        return v
    DESCONOCIDOS.add((r, g, b))
    h, l, s = colorsys.rgb_to_hls(r / 255, g / 255, b / 255)
    h *= 360
    if 200 <= h < 250:
        return 2.5        # azul oscuro: 2-3 mm
    if 250 <= h < 290:
        return 3.75       # añil / violeta: 3,5-4,5 mm
    if 290 <= h < 340:
        return 4.75       # magenta: 4,5-5 mm
    if h >= 340 or h < 15:
        return 8.75       # rojo: 7,5-10 mm
    if 15 <= h < 60:
        return 12.0       # naranja: más de 10 mm
    return 0.5            # otro color raro (verde-azulado…): poca lluvia


def km(a, b):
    return math.hypot((a[0] - b[0]) * 111.32, (a[1] - b[1]) * 111.32 * math.cos(math.radians(a[0])))


def muestra(img, la, lo):
    """Media de 3 × 3 píxeles (unos 750 m) alrededor del pueblo."""
    W, H = img.size
    x = int((lo - B["w"]) / (B["e"] - B["w"]) * W)
    y = int((B["n"] - la) / (B["n"] - B["s"]) * H)
    vs = [valor(img.getpixel((i, j))) for i in range(x - 1, x + 2) for j in range(y - 1, y + 2) if 0 <= i < W and 0 <= j < H]
    return sum(vs) / len(vs) if vs else 0.0


def imagenes(informe, dia):
    return sorted(glob.glob(os.path.join(RADAR, informe, f"{dia:%Y/%m/%d}", f"{informe}_{dia:%Y%m%d}_*.png")))


def hora_de(f):
    """Hora (de España, sin zona) en que TERMINA el hueco de 10 minutos de la imagen.
    Los nombres llevan la hora que da Euskalmet («LocalTime»), que en la práctica es UTC: el 2 dic. 2026 la
    imagen más reciente era siempre de hace 25-35 minutos si se lee como UTC (y de hace 1 h y media si se
    lee como hora española), igual que el retraso del mapa de pluviómetros de Euskalmet, que pone «UTC»."""
    m = re.search(r"_(\d{8})_(\d{4})\.png$", f)
    t = datetime.datetime.strptime(m.group(1) + m.group(2), "%Y%m%d%H%M").replace(tzinfo=datetime.timezone.utc)
    return (t + datetime.timedelta(minutes=10)).astimezone().replace(tzinfo=None)


def recientes(informe, ahora):
    """Imágenes de hoy y de ayer (por el cambio de día UTC), ordenadas por hora."""
    L = []
    for d in (ahora.date() - datetime.timedelta(days=1), ahora.date()):
        L += imagenes(informe, d)
    return sorted(L, key=hora_de)


ESCALA = "/datos/radar/calibracion/escala.json"   # la aprende calibra_radar.py con pluviómetros de AEMET


def escala_aprendida():
    """Sustituye en PALETA los colores que ya se han afinado con pluviómetros (si los hay)."""
    try:
        e = json.load(open(ESCALA, encoding="utf-8")).get("escala") or {}
    except (OSError, ValueError):
        return 0
    for k, v in e.items():
        try:
            PALETA[tuple(int(x) for x in k.split(","))] = float(v)
        except ValueError:
            pass
    return len(e)


def main():
    afinados = escala_aprendida()
    ahora = datetime.datetime.now()
    hoy = ahora.date()
    P = [p for p in pueblos() if km((p[1], p[2]), CENTRO) <= ALCANCE_KM]
    try:
        ecos = set(json.load(open(ECOS, encoding="utf-8")).get("ecos", []))
    except (OSError, ValueError):
        ecos = set()
    P = [p for p in P if p[0] not in ECOS_FIJOS and "%s|%.3f" % (p[0], p[1]) not in ecos]
    if not P:
        apunta("sin pueblos dentro del alcance del radar"); return

    def ultima(informe):
        for f in reversed(recientes(informe, ahora)):
            m = (ahora - hora_de(f)).total_seconds() / 60
            if m < -15: continue                      # hueco que aún no ha pasado
            if m > VIEJA_MIN: break
            im = buena(f)
            if im: return im, hora_de(f)
        return None, None

    im_int, t_int = ultima("intensity")
    im_acu, t_acu = ultima("last_accumulated")
    medianoche = datetime.datetime.combine(hoy, datetime.time())
    # una imagen por hora: la que termina en punto (cubre la hora anterior entera) y desde las 00:00 de aquí
    horas = [im for im in (buena(f) for f in recientes("last_accumulated", ahora)
             if hora_de(f).minute == 0 and medianoche < hora_de(f) <= ahora + datetime.timedelta(minutes=15)) if im]
    completo = ahora.hour - len(horas) <= 3           # si faltan horas, la suma de hoy se quedaría corta: no se da

    out = []
    for n, la, lo in P:
        a = round(muestra(im_int, la, lo), 2) if im_int else None
        h = round(muestra(im_acu, la, lo), 2) if im_acu else None
        d = round(sum(muestra(i, la, lo) for i in horas), 1) if completo else None
        out.append([n, la, lo, a, h, d])
    J = {"gen": int(time.time()), "t_int": t_int.strftime("%H:%M") if t_int else None,
         "t_acu": t_acu.strftime("%H:%M") if t_acu else None, "horas": len(horas),
         "fuente": "Radar de Kapildui (© Euskalmet). Estimación del radar.", "afinados": afinados, "p": out}
    os.makedirs(os.path.dirname(SALIDA), exist_ok=True)
    tmp = SALIDA + ".tmp"
    json.dump(J, open(tmp, "w", encoding="utf-8"), ensure_ascii=False, separators=(",", ":"))
    os.replace(tmp, SALIDA)
    if not im_int: apunta("el radar de Kapildui no da datos ahora: no se dice nada de la lluvia")
    llueve = sum(1 for p in out if (p[3] or 0) >= 0.1)
    apunta("%d pueblos, %d con lluvia ahora, %d horas sumadas hoy" % (len(out), llueve, len(horas)))
    if DESCONOCIDOS:
        apunta("colores sin tabla (estimados por el tono): %s" % sorted(DESCONOCIDOS)[:12])


if __name__ == "__main__":
    main()
