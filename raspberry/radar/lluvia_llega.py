#!/usr/bin/env python3
"""
🌧️⏱️ «LLUEVE EN X MINUTOS» — vigilante de lluvia del servidor de casa (mini PC HP), 17 dic. 2026.

POR QUÉ EXISTE: hasta ahora el aviso de lluvia lo calculaba cada móvil con una tarea en segundo plano cada ~15 min.
Android (y sobre todo Samsung) retrasa o duerme esas tareas cuando el móvil está quieto o con la pantalla apagada,
y el aviso llegaba tarde o solo al abrir la app. Ahora lo calcula ESTE programa, en el servidor, y lo manda como
aviso push de prioridad alta (Firebase), que despierta el móvil aunque esté en reposo.

QUÉ HACE (lo lanza lluvia-llega.timer cada 5 minutos):
 1. Baja los 3 últimos fotogramas del radar de RainViewer (cada 10 min; 3 × 3 teselas de nivel 7 alrededor de
    Navarra, unos 690 km de lado). Los guarda descodificados en /datos/radar/rainviewer para no pedirlos dos veces.
 2. Calcula HACIA DÓNDE Y A QUÉ VELOCIDAD se mueve la lluvia: compara el fotograma de ahora con el de hace 20 min
    y busca el desplazamiento que mejor los hace coincidir, en 9 zonas (así una tormenta del sur y un frente del
    oeste pueden ir distinto). Es la misma idea que usan Rain Alarm o Meteoalarm: «extrapolar el radar».
 3. Mueve la lluvia de ahora hacia delante, de 5 en 5 minutos, hasta 90 minutos, y mira en cada CELDA de
    0,1° × 0,1° (unos 8 × 11 km; 15 filas × 20 columnas de 41,9 N a 43,4 N y de 2,6 W a 0,6 W) a qué hora llega
    la lluvia y con qué fuerza.
 4. Manda un aviso push al TEMA de esa celda («lluvia_<fila>_<columna>»). Cada móvil está apuntado solo al tema
    de su celda: Firebase entrega el aviso y nosotros no sabemos quién es ni dónde está ninguno.
    El aviso lleva la HORA DE LLEGADA (no «en 14 min»): así el móvil cuenta los minutos que faltan aunque el aviso
    le llegue un poco tarde, y corrige unos minutos según en qué parte de la celda esté.
 5. Deja un resumen en /datos/radar/publico/lluvia_llega.json («rutas_casa»/radar/lluvia_llega.json): lo leen la
    app (para no repetir el aviso con su tarea antigua) y la pantalla de Inicio.

⏳ CUÁNTO DURA (18 dic. 2026): cada aviso lleva también cuánto va a durar la lluvia, como un margen («entre 20 y
40 min») y los minutos de lluvia fuerte. Se calcula mirando cuántos km de lluvia vienen detrás del frente y
dividiendo por la velocidad (ver duracion()). Va en d1, d2 y df del aviso y en las celdas de lluvia_llega.json.

CUÁNDO AVISA (por celda), sin repetir:
  · «llega»: la lluvia va a llegar en 60 minutos o menos. Se vuelve a mandar (para que el móvil actualice la cuenta
    atrás) al pasar de 60 → 45 → 30 → 20 → 10 → 5 minutos, si la hora cambia más de 10 minutos o si va a llover
    más fuerte. Cada móvil decide si suena según sus ajustes (con cuánta antelación, desde qué intensidad, horas de
    silencio): solo suena una vez; lo demás actualiza el mismo aviso en silencio.
  · «empieza»: ha empezado a llover sin que el radar lo viera venir (nubes que se forman encima).
  · «masfuerte»: ya llueve y en la próxima media hora va a llover fuerte (10 mm/h o más).
  · «fin»: la lluvia que se esperaba se ha deshecho → el móvil quita el aviso sin hacer ruido.
  Después de llover, la celda no vuelve a avisar hasta que lleve 30 minutos sin lluvia ni lluvia a la vista.

NECESITA (una sola vez, ver raspberry/radar/LEEME-lluvia.md):
  · /etc/basatina/firebase-sa.json: la clave de la cuenta de servicio de Firebase (la misma que el secreto
    FIREBASE_SA de GitHub). Permisos 640, dueño root, grupo basatina. Nunca va en el repositorio.
  · Pillow y python3-jwt (ya están: los usan lluvia_caida.py y kapildui.py).

📱 iPHONE Y NAVEGADORES (18 dic. 2026): la web basatina.es puesta en la pantalla de inicio del iPhone no tiene la
app de Android, así que no le sirven los temas de Firebase. Se avisa con «Web Push», el sistema estándar de avisos
para webs (en el iPhone, desde iOS 16.4 y solo con BasatiNA añadida a la pantalla de inicio):
  · Cada iPhone que activa el aviso guarda en Firestore (colección «pushweb») su «buzón» de avisos (la dirección que
    le da Apple), su celda, el pueblo y sus ajustes (antelación, intensidad mínima, horas de silencio).
  · Este programa, cuando hay lluvia llegando a una celda, busca en «pushweb» los buzones de esa celda y decide
    para CADA UNO si toca avisar (el iPhone no puede decidir él solo: Apple obliga a enseñar todo aviso que llega).
    Así a cada iPhone le llega un solo aviso por episodio (y otro si va a ir a más), cuando faltan los minutos que eligió.
  · Los avisos van firmados con una llave propia («VAPID»): se crea sola la primera vez en ~/radar/.vapid.pem y su
    parte pública se deja en «rutas_casa»/radar/vapid.json, que es de donde la lee la web. No hay que copiar nada.
  · Si Apple dice que un buzón ya no existe (la persona quitó BasatiNA o los permisos), se borra de «pushweb».

PROBAR:
  python3 lluvia_llega.py --sin-enviar            calcula y enseña lo que mandaría, sin mandar nada
  python3 lluvia_llega.py --prueba 42.82 -1.53 14  manda un aviso de PRUEBA a la celda de ese punto: «llega en 14 min»

Radar: RainViewer (uso gratuito citando la fuente; límite 100 peticiones por minuto: aquí ~9 cada 10 minutos).
"""
import argparse, base64, concurrent.futures, datetime, glob, io, json, math, os, struct, sys, time, urllib.error, urllib.parse, urllib.request

from PIL import Image, ImageChops, ImageStat

# ---------------------------------------------------------------- ajustes
Z = 7                                  # nivel de las teselas (RainViewer gratis no da más)
TX, TY = (62, 63, 64), (46, 47, 48)    # 3 × 3 teselas: Navarra cae en la del medio (63, 47)
OX, OY = TX[0] * 256, TY[0] * 256      # esquina del mosaico en píxeles del mundo
RED = 2                                # el mosaico se reduce a la mitad (máximo de cada 2 × 2): ~1,8 km por punto
W = H = 3 * 256 // RED                 # 384 × 384
LAT0, LON0, PASO, FILAS, COLS = 41.9, -2.6, 0.1, 15, 20   # celdas (igual que PushService.lluviaTema en Java)
UMBRAL = 18                            # dBZ: unos 0,5 mm/h, lluvia de verdad (por debajo suele ser llovizna o ruido)
UMBRAL_EMPIEZA = 21                    # para «empieza» un poco más, así no salta por cuatro gotas
PASOS, MIN_PASO = 18, 5                # previsión: 18 pasos de 5 minutos = 90 minutos
AVISA_MIN = 60                         # se avisa cuando faltan 60 minutos o menos
CUBOS = (5, 10, 20, 30, 45, 60)        # se actualiza el aviso al cruzar cada uno de estos minutos
RADIO = 2                              # alrededor del centro de la celda: ± 2 puntos ≈ ± 3,6 km
SECA_MIN = 30                          # minutos sin lluvia para dar por acabado un episodio
DUR_MAX = 180                          # ⏳ duración: se mira hasta 3 horas por detrás del frente de lluvia
DUR_HUECO = 2                          # ⏳ huecos secos de hasta 2 pasos (10 min) cuentan como la misma lluvia

DATOS = "/datos/radar"
CACHE = os.path.join(DATOS, "rainviewer")
PUBLICO = os.path.join(DATOS, "publico", "lluvia_llega.json")
REGISTRO = os.path.join(DATOS, "registro.log")
ESTADO = os.path.expanduser("~/radar/lluvia_llega_estado.json")
TOKEN = os.path.expanduser("~/radar/.google_token.json")   # 18 dic.: nombre nuevo porque ahora vale también para Firestore
VAPID = os.path.expanduser("~/radar/.vapid.pem")            # llave para firmar los avisos de los iPhone (se crea sola)
VAPID_PUB = os.path.join(DATOS, "publico", "vapid.json")    # su parte pública, para la web
VAPID_SUB = "mailto:pedro@sonpe-technology.es"              # Apple exige un contacto en la firma
FS = "https://firestore.googleapis.com/v1/projects/%s/databases/(default)/documents" % "basatina-9a8b5"
SA = "/etc/basatina/firebase-sa.json"
PROYECTO = "basatina-9a8b5"
UA = {"User-Agent": "BasatiNA-lluvia/1.0 (+https://basatina.es)"}

# Colores «Universal Blue» de RainViewer → dBZ (los mismos que RiverJob.java)
RV_LLUVIA = [(15, 0x88ddee), (16, 0x6cd1eb), (17, 0x51c5e8), (18, 0x36bae5), (19, 0x1baee2), (20, 0x00a3e0), (21, 0x009ad5),
             (22, 0x0091ca), (23, 0x0088bf), (24, 0x007fb4), (25, 0x0077aa), (26, 0x0070a3), (27, 0x00699c), (28, 0x006295),
             (29, 0x005b8e), (30, 0x005588), (31, 0x005180), (32, 0x004e78), (33, 0x004a70), (34, 0x004768), (35, 0xffee00),
             (36, 0xffe000), (37, 0xffd200), (38, 0xffc500), (39, 0xffb700), (40, 0xffaa00), (41, 0xff9f00), (42, 0xff9500),
             (43, 0xff8b00), (44, 0xff8100), (45, 0xff4400), (46, 0xf23600), (47, 0xe62800), (48, 0xd91b00), (49, 0xcd0d00),
             (50, 0xc10000), (51, 0xa80000), (52, 0x8f0000), (53, 0x760000), (54, 0x5d0000), (55, 0xffaaff), (58, 0xff8bff),
             (61, 0xff6cff), (64, 0xff4eff), (65, 0xffffff)]
RV_NIEVE = [(10, 0xbfffff), (15, 0x9fdfff), (20, 0x7fbfff), (25, 0x5f9fff), (30, 0x4f8fff), (35, 0x3f7fff), (40, 0x2f6fff),
            (45, 0x1f5fff), (50, 0x0f4fff), (55, 0x003fff), (65, 0x001fff), (75, 0x0000ff)]
_COLOR = {}
DIAG = []          # detalle del cálculo del movimiento (se enseña con --diagnostico)


def apunta(texto):
    linea = datetime.datetime.now().strftime("%Y-%m-%d %H:%M:%S") + "  lluvia_llega: " + texto
    print(linea)
    try:
        with open(REGISTRO, "a", encoding="utf-8") as f:
            f.write(linea + "\n")
    except OSError:
        pass


def pide(url, intentos=3, datos=None, cabeceras=None):
    for n in range(intentos):
        try:
            req = urllib.request.Request(url, data=datos, headers=dict(UA, **(cabeceras or {})))
            with urllib.request.urlopen(req, timeout=30) as r:
                return r.read()
        except urllib.error.HTTPError as e:
            if e.code in (429, 500, 502, 503, 504) and n < intentos - 1:
                time.sleep(5 * (n + 1)); continue
            raise
        except (urllib.error.URLError, TimeoutError):
            if n < intentos - 1:
                time.sleep(5 * (n + 1)); continue
            raise


# ---------------------------------------------------------------- radar → dBZ
def dbz(r, g, b, a):
    """(dBZ, 1 si es nieve) del color de un píxel, o (0, 0) si no hay nada."""
    if a < 200:
        return (0, 0)
    k = (r << 16) | (g << 8) | b
    v = _COLOR.get(k)
    if v is None:
        best, bd, sn = 0, 1 << 30, 0
        for nieve, tabla in ((0, RV_LLUVIA), (1, RV_NIEVE)):
            for d, c in tabla:
                dd = (r - (c >> 16)) ** 2 + (g - ((c >> 8) & 255)) ** 2 + (b - (c & 255)) ** 2
                if dd < bd:
                    best, bd, sn = d, dd, nieve
        v = (best, sn) if bd <= 2500 else (0, 0)
        _COLOR[k] = v
    return v


def tesela_a_dbz(png):
    """PNG de RainViewer → (imagen L con los dBZ, imagen L con 255 donde es nieve)."""
    im = Image.open(io.BytesIO(png)).convert("RGBA")
    px = im.tobytes()                       # r, g, b, a, r, g, b, a… (getdata desaparece en Pillow 14)
    z = bytearray(len(px) // 4); n = bytearray(len(px) // 4)
    for i in range(len(z)):
        if px[4 * i + 3] >= 200:
            d, s = dbz(px[4 * i], px[4 * i + 1], px[4 * i + 2], 255)
            z[i] = d
            if s:
                n[i] = 255
    return Image.frombytes("L", im.size, bytes(z)), Image.frombytes("L", im.size, bytes(n))


def mosaico(host, path, t):
    """Fotograma entero (384 × 384, ~1,8 km por punto), de la caché o bajándolo. Devuelve (dBZ, nieve)."""
    fz, fn = os.path.join(CACHE, "%d_z.png" % t), os.path.join(CACHE, "%d_n.png" % t)
    if os.path.exists(fz) and os.path.exists(fn):
        return Image.open(fz).convert("L"), Image.open(fn).convert("L")
    gz, gn = Image.new("L", (768, 768)), Image.new("L", (768, 768))
    for i, x in enumerate(TX):
        for j, y in enumerate(TY):
            z, n = tesela_a_dbz(pide("%s%s/256/%d/%d/%d/2/0_1.png" % (host, path, Z, x, y)))
            gz.paste(z.resize((256, 256)), (i * 256, j * 256)); gn.paste(n.resize((256, 256)), (i * 256, j * 256))
            time.sleep(0.3)
    # reducir a la mitad quedándose con el valor más alto de cada 2 × 2 (no se pierde un chubasco pequeño)
    gz = _max_reduce(gz)
    gn = _max_reduce(gn)
    os.makedirs(CACHE, exist_ok=True)
    gz.save(fz + ".tmp", "PNG"); os.replace(fz + ".tmp", fz)
    gn.save(fn + ".tmp", "PNG"); os.replace(fn + ".tmp", fn)
    return gz, gn


def _max_reduce(im):
    from PIL import ImageFilter
    return im.filter(ImageFilter.MaxFilter(3)).resize((W, H), Image.NEAREST)


def limpia_cache():
    for f in glob.glob(os.path.join(CACHE, "*.png")):
        try:
            if time.time() - os.path.getmtime(f) > 3 * 3600:
                os.remove(f)
        except OSError:
            pass


# ---------------------------------------------------------------- geometría
def a_punto(lat, lon):
    """(x, y) en el mosaico reducido."""
    n = 256 * 2 ** Z
    s = math.sin(math.radians(lat))
    x = (lon + 180) / 360 * n
    y = (0.5 - math.log((1 + s) / (1 - s)) / (4 * math.pi)) * n
    return (x - OX) / RED, (y - OY) / RED


def km_por_punto(lat):
    return 156543.03 / 2 ** Z * math.cos(math.radians(lat)) / 1000 * RED   # ≈ 1,8 km en Navarra


def celda_de(lat, lon):
    i, j = int((lat - LAT0) // PASO), int((lon - LON0) // PASO)
    return (i, j) if 0 <= i < FILAS and 0 <= j < COLS else None


def centro(i, j):
    return LAT0 + (i + 0.5) * PASO, LON0 + (j + 0.5) * PASO


# ---------------------------------------------------------------- movimiento de la lluvia
def _lluvia(im):
    return im.point(lambda v: 255 if v >= UMBRAL else 0)


def vector(a, b, caja, R):
    """Desplazamiento (dx, dy) en puntos que mejor lleva la lluvia de «a» (antes) a «b» (ahora) dentro de «caja».
    Devuelve (dx, dy, fiable). Busca primero de 2 en 2 y luego afina."""
    x0, y0, x1, y1 = caja
    bc = b.crop(caja)
    frac = ImageStat.Stat(_lluvia(bc)).mean[0] / 255
    fa = ImageStat.Stat(_lluvia(a.crop(caja))).mean[0] / 255
    if frac < 0.004 or fa < 0.004:          # casi no llueve aquí: no se puede saber hacia dónde va
        return 0.0, 0.0, False

    def err(dx, dy):
        ac = a.crop((x0 - dx, y0 - dy, x1 - dx, y1 - dy))
        return ImageStat.Stat(ImageChops.difference(ac, bc)).sum2[0]

    cache = {}
    def e(dx, dy):
        if (dx, dy) not in cache:
            cache[(dx, dy)] = err(dx, dy)
        return cache[(dx, dy)]

    best = min(((dx, dy) for dx in range(-R, R + 1, 2) for dy in range(-R, R + 1, 2)), key=lambda p: e(*p))
    best = min(((best[0] + i, best[1] + j) for i in (-1, 0, 1) for j in (-1, 0, 1)
                if abs(best[0] + i) <= R and abs(best[1] + j) <= R), key=lambda p: e(*p))
    bx, by = best
    # que el mejor desplazamiento mejore de verdad al «no moverse» (si no, la lluvia está quieta o cambia de forma).
    # Con lluvia extensa (un frente que lo cubre todo) la mejora es pequeña aunque se mueva: basta con un 3 %.
    mejora = 1 - e(bx, by) / max(1, e(0, 0))
    fiable = mejora >= 0.03 or (bx, by) == (0, 0)
    DIAG.append("  zona %s: %+d,%+d puntos · lluvia %.0f %% · mejora %.1f %% · %s"
                % (caja, bx, by, frac * 100, mejora * 100, "fiable" if fiable else "NO fiable"))

    def parabola(m, c, p):       # afinar a menos de un punto
        d = m - 2 * c + p
        return 0.0 if d <= 0 else max(-0.5, min(0.5, (m - p) / (2 * d)))
    fx = parabola(e(bx - 1, by), e(bx, by), e(bx + 1, by)) if abs(bx) < R else 0.0
    fy = parabola(e(bx, by - 1), e(bx, by), e(bx, by + 1)) if abs(by) < R else 0.0
    return bx + fx, by + fy, fiable


def campo(a, b, minutos):
    """Velocidad de la lluvia (puntos por minuto) en 3 × 3 zonas + la general. Devuelve una función v(x, y)."""
    R = max(4, min(24, int(round(110 / 60 * minutos / km_por_punto(42.6)))))   # hasta ~110 km/h
    gen = vector(a, b, (40, 40, W - 40, H - 40), R)
    if not gen[2]:
        gen = (0.0, 0.0, False)
    paso = (W - 80) // 3
    zonas, crudas = {}, {}
    for i in range(3):
        for j in range(3):
            caja = (40 + i * paso, 40 + j * paso, 40 + (i + 1) * paso, 40 + (j + 1) * paso)
            crudas[(i, j)] = vector(a, b, caja, R)
    if not gen[2]:
        # la general no sale clara: se usa la media de las zonas que sí lo están (así un frente grande no se queda «quieto»)
        buenas = [c for c in crudas.values() if c[2] and (c[0] or c[1])]
        if buenas:
            gen = (sum(c[0] for c in buenas) / len(buenas), sum(c[1] for c in buenas) / len(buenas), True)
    for i in range(3):
        for j in range(3):
            dx, dy, ok = crudas[(i, j)]
            # una zona que no sale fiable, o que va muy distinta a la general sin motivo, usa la general
            if not ok or (gen[2] and math.hypot(dx - gen[0], dy - gen[1]) > R * 0.6):
                dx, dy = gen[0], gen[1]
            zonas[(i, j)] = (dx / minutos, dy / minutos)
    centros = [40 + (k + 0.5) * paso for k in range(3)]

    def v(x, y):     # interpolación entre los centros de las zonas
        fx = min(max((x - centros[0]) / paso, 0), 2 - 1e-9); fy = min(max((y - centros[0]) / paso, 0), 2 - 1e-9)
        i, j, tx, ty = int(fx), int(fy), fx - int(fx), fy - int(fy)
        r = []
        for k in (0, 1):
            a00, a10, a01, a11 = zonas[(i, j)][k], zonas[(i + 1, j)][k], zonas[(i, j + 1)][k], zonas[(i + 1, j + 1)][k]
            r.append((a00 * (1 - tx) + a10 * tx) * (1 - ty) + (a01 * (1 - tx) + a11 * tx) * ty)
        return r[0], r[1]
    return v, (gen[0] / minutos, gen[1] / minutos), gen[2]


# ---------------------------------------------------------------- previsión por celdas
def mmh(d):
    return (10 ** (d / 10) / 200) ** (1 / 1.6) if d > 0 else 0.0


def nivel(d):
    m = mmh(d)
    return 0 if d < UMBRAL else 1 if m < 2 else 2 if m < 10 else 3 if m < 30 else 4


def muestreador(z, n):
    """Devuelve muestra(x, y, r): (dBZ máx., nieve) en un cuadrado de ± r puntos alrededor de (x, y)."""
    zb, nb = z.tobytes(), n.tobytes()

    def muestra(x, y, r):
        xi, yi, m, s = int(round(x)), int(round(y)), 0, 0
        for yy in range(yi - r, yi + r + 1):
            if 0 <= yy < H:
                fila = yy * W
                for xx in range(xi - r, xi + r + 1):
                    if 0 <= xx < W:
                        d = zb[fila + xx]
                        if d > m:
                            m, s = d, nb[fila + xx]
        return m, s
    return muestra


def origen(v, x, y, t):
    """Punto del radar de AHORA cuya lluvia estará en (x, y) dentro de t minutos (dos vueltas para seguir la curva)."""
    vx, vy = v(x, y)
    sx, sy = x - vx * t, y - vy * t
    vx, vy = v((x + sx) / 2, (y + sy) / 2)
    return x - vx * t, y - vy * t


def prevision(z, n, v):
    """Para cada celda: lista de (dBZ máx., nieve) en los pasos 0..PASOS, moviendo la lluvia de ahora."""
    muestra = muestreador(z, n)

    res = {}
    for i in range(FILAS):
        for j in range(COLS):
            la, lo = centro(i, j)
            x, y = a_punto(la, lo)
            serie = []
            for k in range(PASOS + 1):
                serie.append(muestra(*origen(v, x, y, k * MIN_PASO), RADIO))
            res[(i, j)] = serie
    return res


# ---------------------------------------------------------------- ⏳ cuánto va a durar (18 dic. 2026)
def _r5(m):
    return int(5 * round(m / 5))


def duracion(muestra, v, x, y, k0, kmh, fiable):
    """⏳ CUÁNTO VA A DURAR la lluvia en el punto (x, y), empezando en el paso k0 (0 si ya llueve).

    LA IDEA: la lluvia pasa por encima como un tren, y dura lo que tarda en pasar entera. Así que se mira «hacia
    atrás» en el radar de ahora, por la línea por la que viene la lluvia, cuántos km de lluvia hay detrás del frente,
    y se divide por la velocidad. En la práctica se hace igual que la previsión: paso a paso de 5 en 5 minutos, pero
    hasta 3 horas en vez de 90 minutos, y hasta que deja de llover (se perdonan huecos secos de 10 min).
    Se mira el punto justo (sin el margen de ± 3,6 km de la previsión), porque ese margen alargaría la lluvia.

    Devuelve (d1, d2, fuerte): la duración como un margen «entre d1 y d2 minutos» y los minutos de lluvia fuerte
    (10 mm/h o más). d2 = 999 si sigue lloviendo más de 3 horas. None si no se puede saber.

    POR QUÉ UN MARGEN Y NO UN NÚMERO: el radar supone que la lluvia no cambia de forma mientras se mueve. En un frente
    (invierno) es casi verdad; una tormenta de verano nace, crece y se deshace en 20-40 minutos. Por eso el margen es
    de ± 30 % normalmente y de ± 50 % si hay núcleos de tormenta (40 dBZ o más) o si el movimiento no salía claro."""
    if kmh < 5:
        return None                     # lluvia casi quieta: no «pasa», así que no se puede calcular cuánto dura
    fin, fuerte, seco, dmax, largo = k0, 0, 0, 0, True
    for k in range(k0, k0 + DUR_MAX // MIN_PASO + 1):
        sx, sy = origen(v, x, y, k * MIN_PASO)
        if not (0 <= sx < W and 0 <= sy < H):
            break                       # se sale del radar: sigue lloviendo más allá de lo que se ve
        d, _ = muestra(sx, sy, 0)
        if d >= UMBRAL:
            fin, seco, dmax = k, 0, max(dmax, d)
            if nivel(d) >= 3:
                fuerte += 1
        else:
            seco += 1
            if seco > DUR_HUECO:
                largo = False
                break
    # contando pasos se pasa de largo un paso (el primero y el último solo mojan a medias): se quita uno
    fuerte = max(fuerte - 1, 1 if fuerte else 0) * MIN_PASO
    if largo:
        return (DUR_MAX, 999, fuerte)
    dur = max(MIN_PASO, (fin - k0) * MIN_PASO)
    m = 0.5 if (dmax >= 40 or not fiable) else 0.3
    d1 = max(5, _r5(dur * (1 - m)))
    d2 = max(d1 + 5, _r5(dur * (1 + m)))
    return (d1, d2, fuerte)


def campos_dur(du):
    return {} if du is None else {"d1": du[0], "d2": du[1], "df": du[2]}


# ---------------------------------------------------------------- avisos push (Firebase)
def token_fcm():
    try:
        t = json.load(open(TOKEN))
        if t["exp"] > time.time() + 120:
            return t["token"]
    except Exception:
        pass
    import jwt   # python3-jwt
    sa = json.load(open(SA))
    ahora = int(time.time())
    firma = jwt.encode({"iss": sa["client_email"], "scope": "https://www.googleapis.com/auth/firebase.messaging https://www.googleapis.com/auth/datastore",
                        "aud": sa["token_uri"], "iat": ahora, "exp": ahora + 3600}, sa["private_key"], algorithm="RS256")
    r = json.loads(pide(sa["token_uri"], datos=urllib.parse.urlencode(
        {"grant_type": "urn:ietf:params:oauth:grant-type:jwt-bearer", "assertion": firma}).encode(),
        cabeceras={"Content-Type": "application/x-www-form-urlencoded"}))
    fd = os.open(TOKEN, os.O_WRONLY | os.O_CREAT | os.O_TRUNC, 0o600)
    with os.fdopen(fd, "w") as f:
        json.dump({"token": r["access_token"], "exp": ahora + int(r.get("expires_in", 3600))}, f)
    return r["access_token"]


def envia(tok, tema, datos, alta=True, ttl=1800):
    msg = {"message": {"topic": tema, "data": {k: str(v) for k, v in datos.items()},
                       "android": {"priority": "high" if alta else "normal", "ttl": "%ds" % ttl}}}
    try:
        pide("https://fcm.googleapis.com/v1/projects/%s/messages:send" % PROYECTO, intentos=2,
             datos=json.dumps(msg).encode(), cabeceras={"Authorization": "Bearer " + tok, "Content-Type": "application/json"})
        return True
    except Exception as e:
        apunta("no se pudo mandar a %s: %s" % (tema, e))
        return False


# ---------------------------------------------------------------- 📱 avisos a los iPhone (Web Push), 18 dic. 2026
def b64u(b):
    return base64.urlsafe_b64encode(b).rstrip(b"=").decode()


def b64d(t):
    return base64.urlsafe_b64decode(t + "=" * (-len(t) % 4))


def vapid_clave():
    """La llave que firma los avisos. Si no existe, se crea (una sola vez) y se publica su parte pública."""
    from cryptography.hazmat.primitives import serialization
    from cryptography.hazmat.primitives.asymmetric import ec
    if os.path.exists(VAPID):
        priv = serialization.load_pem_private_key(open(VAPID, "rb").read(), None)
    else:
        priv = ec.generate_private_key(ec.SECP256R1())
        fd = os.open(VAPID, os.O_WRONLY | os.O_CREAT | os.O_TRUNC, 0o600)
        with os.fdopen(fd, "wb") as f:
            f.write(priv.private_bytes(serialization.Encoding.PEM, serialization.PrivateFormat.PKCS8,
                                       serialization.NoEncryption()))
        apunta("creada la llave de los avisos de iPhone (%s)" % VAPID)
    pub = b64u(priv.public_key().public_bytes(serialization.Encoding.X962, serialization.PublicFormat.UncompressedPoint))
    try:
        if json.load(open(VAPID_PUB)).get("k") != pub:
            raise ValueError
    except Exception:
        os.makedirs(os.path.dirname(VAPID_PUB), exist_ok=True)
        with open(VAPID_PUB + ".tmp", "w") as f:
            json.dump({"k": pub}, f)
        os.replace(VAPID_PUB + ".tmp", VAPID_PUB)
    return priv, pub


def wp_cifra(p256dh, auth, texto):
    """Cifra el aviso para ese iPhone (norma RFC 8291, «aes128gcm»): solo él puede leerlo, ni Apple."""
    from cryptography.hazmat.primitives import hashes, serialization
    from cryptography.hazmat.primitives.asymmetric import ec
    from cryptography.hazmat.primitives.kdf.hkdf import HKDF
    from cryptography.hazmat.primitives.ciphers.aead import AESGCM
    ua_pub, secreto = b64d(p256dh), b64d(auth)
    mia = ec.generate_private_key(ec.SECP256R1())
    as_pub = mia.public_key().public_bytes(serialization.Encoding.X962, serialization.PublicFormat.UncompressedPoint)
    comun = mia.exchange(ec.ECDH(), ec.EllipticCurvePublicKey.from_encoded_point(ec.SECP256R1(), ua_pub))
    ikm = HKDF(hashes.SHA256(), 32, secreto, b"WebPush: info\x00" + ua_pub + as_pub).derive(comun)
    sal = os.urandom(16)
    cek = HKDF(hashes.SHA256(), 16, sal, b"Content-Encoding: aes128gcm\x00").derive(ikm)
    nonce = HKDF(hashes.SHA256(), 12, sal, b"Content-Encoding: nonce\x00").derive(ikm)
    return sal + struct.pack(">I", 4096) + bytes([len(as_pub)]) + as_pub + AESGCM(cek).encrypt(nonce, texto + b"\x02", None)


def wp_envia(llave, pub, sub, datos, ttl):
    """Manda un aviso a un iPhone. Devuelve el código HTTP (201 = entregado a Apple; 404/410 = ese buzón ya no existe)."""
    import jwt
    ep = sub["ep"]
    u = urllib.parse.urlsplit(ep)
    firma = jwt.encode({"aud": "%s://%s" % (u.scheme, u.netloc), "exp": int(time.time()) + 12 * 3600, "sub": VAPID_SUB},
                       llave, algorithm="ES256")
    cuerpo = wp_cifra(sub["k"], sub["a"], json.dumps(datos, separators=(",", ":"), ensure_ascii=False).encode())
    req = urllib.request.Request(ep, data=cuerpo, method="POST", headers=dict(UA, **{
        "Authorization": "vapid t=%s, k=%s" % (firma, pub), "Content-Encoding": "aes128gcm",
        "Content-Type": "application/octet-stream", "TTL": str(int(ttl)), "Urgency": "high"}))
    try:
        with urllib.request.urlopen(req, timeout=20) as r:
            return r.status
    except urllib.error.HTTPError as e:
        return e.code
    except Exception:
        return 0


def _fs_valor(v):
    for k, x in v.items():
        if k == "integerValue":
            return int(x)
        if k == "doubleValue":
            return float(x)
        if k == "arrayValue":
            return [_fs_valor(y) for y in x.get("values", [])]
        if k == "nullValue":
            return None
        return x


def fs_buzones(tok, claves):
    """Los iPhone apuntados en esas celdas (colección «pushweb» de Firestore)."""
    res, claves = [], sorted(claves)
    for n in range(0, len(claves), 30):          # Firestore deja buscar 30 valores de una vez
        q = {"structuredQuery": {"from": [{"collectionId": "pushweb"}], "where": {"fieldFilter": {
            "field": {"fieldPath": "c"}, "op": "IN",
            "value": {"arrayValue": {"values": [{"stringValue": c} for c in claves[n:n + 30]]}}}}}}
        r = json.loads(pide(FS + ":runQuery", intentos=2, datos=json.dumps(q).encode(),
                            cabeceras={"Authorization": "Bearer " + tok, "Content-Type": "application/json"}))
        for x in r:
            d = x.get("document")
            if d:
                b = {k: _fs_valor(v) for k, v in d.get("fields", {}).items()}
                b["id"] = d["name"].rsplit("/", 1)[1]
                if b.get("ep") and b.get("k") and b.get("a") and b.get("on", True):
                    res.append(b)
    return res


def fs_borra(tok, id_):
    try:
        req = urllib.request.Request(FS + "/pushweb/" + urllib.parse.quote(id_), method="DELETE",
                                     headers=dict(UA, Authorization="Bearer " + tok))
        urllib.request.urlopen(req, timeout=20).read()
    except Exception as e:
        apunta("no se pudo borrar el buzón %s: %s" % (id_[:6], e))


def en_silencio(sil):
    try:
        a, b = int(sil[0]), int(sil[1])
    except Exception:
        return False
    h = time.localtime().tm_hour
    return a != b and ((a <= h < b) if a < b else (h >= a or h < b))


def hora_corregida(d, b):
    """Igual que LluviaPush.java: corrige la hora de llegada según en qué parte de la celda está ese iPhone."""
    ll = float(d["ll"])
    try:
        ve, vn = float(d["ve"]), float(d["vn"])
        v = math.hypot(ve, vn)
        if v > 0.05 and d["tipo"] != "empieza" and b.get("la") is not None:
            la0, lo0 = float(d["la"]), float(d["lo"])
            de = (float(b["lo"]) - lo0) * 111.32 * math.cos(math.radians(la0))
            dn = (float(b["la"]) - la0) * 111.32
            s = max(-8, min(8, (de * ve + dn * vn) / v))
            ll += s / v * 60
    except Exception:
        pass
    return ll


def avisa_iphones(tok, cand, estado, ahora, prueba=False):
    """cand: {celda: datos del aviso}. Decide para cada iPhone si toca avisar y se lo manda."""
    if not cand:
        return 0, 0
    try:
        buzones = fs_buzones(tok, cand.keys())
    except Exception as e:
        apunta("no se pudo leer la lista de iPhones: %s" % e); return 0, 0
    if not buzones:
        return 0, 0
    llave, pub = vapid_clave()
    tareas = []
    for b in buzones:
        d = cand.get(b.get("c"))
        if not d:
            continue
        st = estado.setdefault(d["c"], {"f": "seco"})
        w = st.setdefault("w", {})
        ya = int(w.get(b["id"], 0))
        n = int(d.get("n", 1))
        ll = hora_corregida(d, b)
        eta = (ll - ahora) / 60
        if not prueba:
            if n < int(b.get("min") or 1):
                continue
            if d["tipo"] == "llega" and (eta > int(b.get("ant") or 30) or ya):
                continue                       # aún falta más de lo que pidió, o ya se le avisó de esta lluvia
            if d["tipo"] == "empieza" and ya:
                continue
            if d["tipo"] == "masfuerte" and (ya >= n or n < 3):
                continue
            w[b["id"]] = max(ya, n)            # en horas de silencio también se apunta: así no le llega luego
            if en_silencio(b.get("sil")):
                continue
        datos = {"tipo": d["tipo"], "ll": int(ll), "n": n, "nv": int(d.get("nv", 0)), "rb": int(d.get("rb", -1)),
                 "kmh": int(d.get("kmh", 0)), "s": b.get("s") or "tu zona", "p": 1 if prueba else 0}
        if d.get("d2") is not None:
            datos.update(d1=int(d["d1"]), d2=int(d["d2"]), df=int(d.get("df", 0)))
        tareas.append((b, datos, int(max(300, min(3600, eta * 60 + 900)))))
    if not tareas:
        return 0, 0
    with concurrent.futures.ThreadPoolExecutor(8) as ex:
        codigos = list(ex.map(lambda t: wp_envia(llave, pub, t[0], t[1], t[2]), tareas))
    ok = 0
    for (b, _, _), c in zip(tareas, codigos):
        if 200 <= c < 300:
            ok += 1
        elif c in (404, 410):
            fs_borra(tok, b["id"])
            apunta("buzón de iPhone caducado, borrado (%s…)" % b["id"][:6])
        else:
            apunta("aviso a iPhone no entregado (código %s, %s)" % (c, urllib.parse.urlsplit(b["ep"]).netloc))
    return ok, len(tareas)


def rumbo_de(vx, vy):
    """De dónde VIENE la lluvia (0 = norte … 7 = noroeste), con la velocidad en puntos/min del mosaico (y hacia abajo)."""
    ang = (math.degrees(math.atan2(-vx, vy)) + 360) % 360    # al revés del movimiento; norte = −y
    return int(round(ang / 45)) % 8


def cubo(eta):
    for c in CUBOS:
        if eta <= c:
            return c
    return 999


# ---------------------------------------------------------------- vuelta principal
def vuelta(sin_enviar=False):
    if not os.path.isdir(DATOS):
        apunta("no está montado /datos"); return 1
    if not sin_enviar and not os.path.exists(SA):
        # sin la llave no se puede avisar: tampoco se publica el resumen, para que los móviles sigan vigilando ellos solos
        apunta("falta la llave de Firebase (%s): no se hace nada" % SA); return 1
    j = json.loads(pide("https://api.rainviewer.com/public/weather-maps.json"))
    host, past = j["host"], j["radar"]["past"]
    if len(past) < 2:
        apunta("RainViewer sin fotogramas"); return 1
    ahora = time.time()
    f1 = past[-1]
    f0 = past[-3] if len(past) >= 3 else past[-2]
    edad = (ahora - f1["time"]) / 60
    z1, n1 = mosaico(host, f1["path"], f1["time"])
    z0, _ = mosaico(host, f0["path"], f0["time"])
    limpia_cache()
    v, vg, ok = campo(z0, z1, (f1["time"] - f0["time"]) / 60)
    kp = km_por_punto(42.6)
    kmh = math.hypot(*vg) * kp * 60
    serie = prevision(z1, n1, v)
    muestra = muestreador(z1, n1)

    try:
        estado = json.load(open(ESTADO))
        primera = False
    except Exception:
        estado, primera = {}, True
    viejo = edad > 30           # RainViewer va con retraso: no se avisa con datos viejos
    envios, celdas, bases = [], {}, {}
    for (i, jj), s in serie.items():
        clave = "%d_%d" % (i, jj)
        st = estado.get(clave, {"f": "seco"})
        la, lo = centro(i, jj)
        x, y = a_punto(la, lo)
        vx, vy = v(x, y)
        vel = math.hypot(vx, vy) * kp            # km por minuto
        base = {"tema": "lluvia", "c": clave, "la": "%.2f" % la, "lo": "%.2f" % lo,
                "ve": "%.3f" % (vx * kp), "vn": "%.3f" % (-vy * kp), "rb": rumbo_de(vx, vy),
                "kmh": int(round(vel * 60)), "fr": int(f1["time"])}
        bases[clave] = base
        llueve = s[0][0] >= UMBRAL
        llega = next((k for k in range(1, PASOS + 1) if s[k][0] >= UMBRAL), None)
        # ⏳ cuánto va a durar (desde ahora si ya llueve, desde que llegue si no). Va en todos los avisos de la celda.
        du = duracion(muestra, v, x, y, 0 if llueve else llega, vel * 60, ok) if (llueve or llega is not None) else None
        base.update(campos_dur(du))
        extra = [du[0], du[1], du[2]] if du else []
        if llueve:
            celdas[clave] = [0, nivel(s[0][0]), 1 if s[0][1] else 0] + extra
        elif llega is not None:
            ll = f1["time"] + llega * MIN_PASO * 60
            celdas[clave] = [int(ll), max(nivel(d) for d, _ in s[llega:llega + 4]), 1 if s[llega][1] else 0] + extra

        if llueve:
            nv = max(nivel(d) for d, _ in s[0:7])            # lo más fuerte de la próxima media hora
            if st["f"] == "seco" and not primera and not viejo and s[0][0] >= UMBRAL_EMPIEZA:
                envios.append(("lluvia_" + clave, dict(base, tipo="empieza", ll=int(ahora), n=nivel(s[0][0]),
                                                      nv=1 if s[0][1] else 0, mmh="%.1f" % mmh(s[0][0])), True, 1200))
                st["n"] = nivel(s[0][0])
            elif nv >= 3 and nv > st.get("n", 0) and not viejo and not primera:
                kf = next(k for k in range(0, 7) if nivel(s[k][0]) >= nv)
                envios.append(("lluvia_" + clave, dict(base, tipo="masfuerte", ll=int(max(ahora, f1["time"] + kf * 300)),
                                                      n=nv, nv=1 if s[kf][1] else 0, mmh="%.1f" % mmh(s[kf][0])), True, 1800))
                st["n"] = nv
            if primera or st["f"] == "seco":
                st["n"] = max(st.get("n", 0), nv if primera else nivel(s[0][0]))
            st.update(f="lloviendo", seca=None)
        elif llega is not None and st["f"] == "seco" and (f1["time"] + llega * 300 - ahora) / 60 < 3:
            pass       # según el radar (que va con ~10 min de retraso) ya debería estar llegando: se espera al fotograma
                       # siguiente; si de verdad llueve saldrá «empieza» (así no se avisa de lluvias que ya han pasado)
        elif llega is not None and (f1["time"] + llega * 300 - ahora) / 60 <= AVISA_MIN:
            ll = int(f1["time"] + llega * MIN_PASO * 60)
            eta = (ll - ahora) / 60
            nv = max(nivel(d) for d, _ in s[llega:llega + 4])
            nieve = 1 if s[llega][1] else 0
            if st["f"] == "lloviendo":
                st["seca"] = None            # chubascos seguidos: es el mismo episodio, no se vuelve a avisar
            elif not viejo and (st["f"] == "seco" or cubo(eta) < st.get("b", 999) or abs(ll - st.get("ll", 0)) > 600
                                or nv > st.get("n", 0)):
                envios.append(("lluvia_" + clave, dict(base, tipo="llega", ll=ll, n=nv, nv=nieve,
                                                      mmh="%.1f" % mmh(max(d for d, _ in s[llega:llega + 4]))),
                               True, int(max(300, min(3600, eta * 60 + 900)))))
                st.update(f="aviso", b=cubo(eta), ll=ll, n=max(nv, st.get("n", 0)) if st["f"] == "aviso" else nv, falla=0)
        elif llega is not None and st["f"] == "aviso":
            pass                             # se ha alejado un poco (más de 60 min): se espera, sin dar el aviso por acabado
        else:
            if st["f"] == "aviso":
                st["falla"] = st.get("falla", 0) + 1
                if st["falla"] >= 2 and ahora < st.get("ll", 0) + 600:
                    envios.append(("lluvia_" + clave, dict(base, tipo="fin"), False, 900))
                if st["falla"] >= 2:
                    st = {"f": "seco"}
            elif st["f"] == "lloviendo":
                st["seca"] = st.get("seca") or ahora
                if ahora - st["seca"] >= SECA_MIN * 60:
                    st = {"f": "seco"}
        estado[clave] = st

    resumen = {"gen": int(ahora), "fr": int(f1["time"]), "edad": round(edad, 1),
               "v": [round(vg[0] * kp, 3), round(-vg[1] * kp, 3)], "kmh": round(kmh), "fiable": bool(ok),
               "celda": {"lat0": LAT0, "lon0": LON0, "paso": PASO, "filas": FILAS, "cols": COLS},
               "c": celdas, "fuente": "RainViewer · previsión BasatiNA"}
    os.makedirs(os.path.dirname(PUBLICO), exist_ok=True)
    with open(PUBLICO + ".tmp", "w") as f:
        json.dump(resumen, f, separators=(",", ":"))
    os.replace(PUBLICO + ".tmp", PUBLICO)

    mandados = 0
    if envios and not sin_enviar:
        tok = token_fcm()
        with concurrent.futures.ThreadPoolExecutor(8) as ex:
            mandados = sum(ex.map(lambda e: envia(tok, e[0], e[1], e[2], e[3]), envios))

    # 📱 iPhone (Web Push): las celdas con lluvia en camino (a 60 min o menos) o que empiezan / van a más ahora
    cand = {}
    if not viejo and not primera:
        for clave, st in estado.items():
            c = celdas.get(clave)
            if st.get("f") == "aviso" and c and c[0] > 0 and (c[0] - ahora) / 60 <= AVISA_MIN and clave in bases:
                cand[clave] = dict(bases[clave], tipo="llega", ll=c[0], n=c[1], nv=c[2])
        for _, d, _, _ in envios:
            if d["tipo"] in ("empieza", "masfuerte"):
                cand[d["c"]] = d
    try:
        if not sin_enviar:
            vapid_clave()                       # crea la llave la primera vez y publica su parte pública
            if cand:
                wok, wtot = avisa_iphones(token_fcm(), cand, estado, ahora)
                if wtot:
                    apunta("avisos a iPhone: %d/%d" % (wok, wtot))
        elif cand:
            print("  (no se manda) celdas que mirarían los iPhone:", ", ".join(sorted(cand)))
    except Exception as e:
        apunta("avisos a iPhone: error %s: %s" % (type(e).__name__, e))
    if sin_enviar:
        for tema, d, _, _ in envios:
            print("  (no se manda)", tema, d["tipo"], "llega:", datetime.datetime.fromtimestamp(int(d.get("ll", ahora))).strftime("%H:%M"),
                  "nivel", d.get("n", "-"),
                  "durará: %s-%s min (fuerte %s min)" % (d["d1"], d["d2"], d.get("df", 0)) if "d2" in d else "durará: no se sabe")
    os.makedirs(os.path.dirname(ESTADO), exist_ok=True)
    with open(ESTADO + ".tmp", "w") as f:
        json.dump(estado, f, separators=(",", ":"))
    os.replace(ESTADO + ".tmp", ESTADO)
    if envios or len(celdas):
        apunta("radar de hace %.0f min · se mueve a %.0f km/h%s · celdas con lluvia o a la vista: %d · avisos: %d/%d"
               % (edad, kmh, "" if ok else " (poco fiable)", len(celdas), mandados, len(envios)))
    return 0


def prueba(lat, lon, minutos):
    c = celda_de(lat, lon)
    if not c:
        print("Ese punto queda fuera de la zona vigilada (41,9–43,4 N y 2,6–0,6 W)."); return 1
    la, lo = centro(*c)
    ll = int(time.time() + minutos * 60)
    d = {"tema": "lluvia", "tipo": "llega", "c": "%d_%d" % c, "la": "%.2f" % la, "lo": "%.2f" % lo, "ve": "0.6",
         "vn": "0.1", "rb": 6, "kmh": 37, "fr": int(time.time()), "ll": ll, "n": 2, "nv": 0, "mmh": "4.0", "prueba": 1,
         "d1": 25, "d2": 45, "df": 10}
    ok = envia(token_fcm(), "lluvia_%d_%d" % c, d, True, 900)
    print("Aviso de prueba a la celda %d_%d: %s" % (c[0], c[1], "mandado" if ok else "NO se ha podido mandar"))
    # 📱 y a los iPhone de esa celda
    wok, wtot = avisa_iphones(token_fcm(), {d["c"]: d}, {}, time.time(), prueba=True)
    print("iPhones apuntados en esa celda: %d · avisos entregados: %d" % (wtot, wok))
    return 0 if ok else 1


if __name__ == "__main__":
    a = argparse.ArgumentParser(description="Vigilante de lluvia de BasatiNA")
    a.add_argument("--sin-enviar", action="store_true", help="calcula y enseña los avisos, sin mandarlos")
    a.add_argument("--diagnostico", action="store_true", help="como --sin-enviar, y enseña el movimiento de cada zona")
    a.add_argument("--prueba", nargs=3, type=float, metavar=("LAT", "LON", "MIN"), help="aviso de prueba a una celda")
    o = a.parse_args()
    try:
        if o.prueba:
            sys.exit(prueba(*o.prueba))
        r = vuelta(o.sin_enviar or o.diagnostico)
        if o.diagnostico:
            print("Movimiento por zonas (la primera línea es la general; + es hacia el este / hacia el sur):")
            print("\n".join(DIAG))
        sys.exit(r)
    except Exception as e:
        apunta("error %s: %s" % (type(e).__name__, e))
        sys.exit(1)
