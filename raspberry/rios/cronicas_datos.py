#!/usr/bin/env python3
"""📰 Datos para las crónicas de BasatiNA: borrascas y embalses (21 dic. 2026, lo pidió Pedro).

Las noticias propias de BasatiNA se escriben con NUESTROS datos. Este programa corre en el mini PC HP cada 10 minutos
(cronicas-datos.timer), justo después del vigilante de los ríos, y hace dos cosas:

 1. APUNTA el pasado (hasta ahora solo se guardaban las 3 últimas horas de cada río):
      · ríos: una foto por hora de todas las estaciones (lo que deja rios_avisos.json)  → historial/rios.jsonl
      · embalses de Navarra: volumen (hm³) y % de llenado, una vez por hora (SAIH Ebro)  → historial/embalses.jsonl
      · lluvia del radar por pueblos: la lluvia «de hoy» del último dato del día          → historial/lluvia/AAAA-MM-DD.json
    Todo en /datos/radar/historial (el disco grande). Se guarda un año.

 2. CALCULA las crónicas y las deja en /datos/radar/publico/cronicas_datos.json («rutas_casa»/radar/cronicas_datos.json):
      · 🌧️ BORRASCA: cuando los ríos han crecido de verdad (algún aviso amarillo o más, o al menos dos estaciones que
        suben medio metro) y la crecida ya ha pasado (el pico fue hace 12 horas o más y los ríos ya bajan). Lleva lo
        que subió cada río y su máximo, los pueblos donde más llovió según el radar y lo que ganaron los embalses.
      · 💧 EMBALSES DE LA SEMANA: los lunes desde las 8, cómo están y cuánto han subido o bajado en 7 días.
      22 dic. 2026 (Pedro): en vez de esas dos sale UNA, «el balance del agua», los lunes, miércoles y viernes (desde
      las 7:30): cuánto han cambiado los embalses y los ríos (con su porcentaje) y los litros de cada comarca desde el
      balance anterior. El primero cuenta la borrasca Diane, desde el 19 de diciembre. Ver balance().
    Aquí NO hay IA: solo cuentas. La IA de GitHub (tools/ia_cronicas.py) recoge este archivo, redacta la noticia
    SOLO con estas cifras, se comprueba que no se ha inventado ninguna y va a los borradores para revisarla a mano.

Uso:
  python3 cronicas_datos.py              una pasada normal (apunta y calcula)
  python3 cronicas_datos.py --siembra    intenta rellenar las últimas horas/días de cada río con la gráfica del SAIH
  python3 cronicas_datos.py --rehacer-lluvia   recalcula la lluvia de cada día pasado con las imágenes del radar guardadas
  python3 cronicas_datos.py --balance     enseña cómo saldría ahora el balance del agua (sin guardar nada)
  python3 cronicas_datos.py --embalses    lee ahora los embalses, los publica (embalses.json, para la web) y los enseña
  python3 cronicas_datos.py --ver        enseña lo que saldría ahora (sin guardar nada en las crónicas)

Va en la misma carpeta que rios_avisos.py (/home/basatina/rios) porque usa sus piezas para leer el SAIH.
"""
import datetime, glob, json, os, re, sys, time

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import rios_avisos as ra   # noqa: E402  (lectura del SAIH, nombres bonitos, hora de Madrid)

# ---------------------------------------------------------------- ajustes
SUBE_M = 0.50            # una estación «ha crecido» si sube medio metro o más…
SUBE_Q_VECES = 3.0       # …o, si solo da caudal, si se multiplica por 3 y…
SUBE_Q_MIN = 20.0        # …sube al menos 20 m³/s
PICO_HACE_H = 12         # la crecida se da por pasada si el pico fue hace 12 h o más…
BAJA_PCT = 0.30          # …y cada estación ya ha bajado al menos un 30 % de lo que subió
VENTANA_D = 6            # se mira lo que ha pasado en los últimos 6 días
LLUVIA_TOP = 10          # pueblos con más lluvia que se cuentan
GUARDA_D = 366           # días de historial que se guardan
EMB_CADA_MIN = 55        # los embalses se leen una vez por hora

DATOS = ra.DATOS                                    # /datos/radar
HIST = os.path.join(DATOS, "historial")
H_RIOS = os.path.join(HIST, "rios.jsonl")
H_EMB = os.path.join(HIST, "embalses.jsonl")
H_LLU = os.path.join(HIST, "lluvia")
RIOS_PUB = ra.PUBLICO                               # /datos/radar/publico/rios_avisos.json
LLUVIA_PUB = os.path.join(DATOS, "publico", "lluvia_caida.json")
SALIDA = os.path.join(DATOS, "publico", "cronicas_datos.json")
ESTADO = os.path.join(ra.CASA, "cronicas_estado.json")
AVISO = {1: "amarillo", 2: "naranja", 3: "rojo"}
DIAS = ["lunes", "martes", "miércoles", "jueves", "viernes", "sábado", "domingo"]
MESES = ["enero", "febrero", "marzo", "abril", "mayo", "junio", "julio", "agosto", "septiembre", "octubre",
         "noviembre", "diciembre"]


def apunta(t):
    ra.apunta("crónicas: " + t)


def madrid(ms):
    return datetime.datetime.fromtimestamp(ms / 1000, ra.MAD)


def cuando(ms, hora=True):
    """«sábado 20 de diciembre a las 14:00»"""
    d = madrid(ms)
    s = "%s %d de %s" % (DIAS[d.weekday()], d.day, MESES[d.month - 1])
    return s + (" a las %02d:00" % d.hour if hora else "")


def r2(x, n=2):
    return round(x, n) if x is not None else None


def lee_json(ruta, defecto=None):
    try:
        return json.load(open(ruta, encoding="utf-8"))
    except Exception:
        return defecto


def guarda_json(ruta, d, bonito=False):
    os.makedirs(os.path.dirname(ruta), exist_ok=True)
    with open(ruta + ".tmp", "w", encoding="utf-8") as f:
        json.dump(d, f, ensure_ascii=False, indent=1 if bonito else None, separators=None if bonito else (",", ":"))
    os.replace(ruta + ".tmp", ruta)


def lee_lineas(ruta, desde_ms=0):
    out = []
    try:
        with open(ruta, encoding="utf-8") as f:
            for l in f:
                try:
                    x = json.loads(l)
                except ValueError:
                    continue
                if x.get("t", 0) >= desde_ms:
                    out.append(x)
    except OSError:
        pass
    return out


def anade_linea(ruta, x):
    os.makedirs(os.path.dirname(ruta), exist_ok=True)
    with open(ruta, "a", encoding="utf-8") as f:
        f.write(json.dumps(x, ensure_ascii=False, separators=(",", ":")) + "\n")


def poda(ruta, ahora):
    """Quita del historial lo de hace más de un año (una vez al día basta)."""
    L = lee_lineas(ruta, ahora - GUARDA_D * 86400e3)
    with open(ruta + ".tmp", "w", encoding="utf-8") as f:
        for x in L:
            f.write(json.dumps(x, ensure_ascii=False, separators=(",", ":")) + "\n")
    os.replace(ruta + ".tmp", ruta)


# ---------------------------------------------------------------- 1. apuntar
def apunta_rios(E, ahora):
    """Una foto por hora de todas las estaciones: {t, e: {id: [río, nombre, unidad, valor, aviso]}}"""
    hora = ahora // 3600000
    if E.get("rios_h") == hora:
        return
    R = lee_json(RIOS_PUB)
    if not R or ahora - R.get("gen", 0) * 1000 > 30 * 60e3:
        apunta("rios_avisos.json no está al día: esta hora no se apunta"); return
    e = {k: [x.get("r"), x.get("n"), x.get("u"), x.get("v"), x.get("lv", 0), x.get("q")] for k, x in (R.get("est") or {}).items()
         if ra.es_num(x.get("v"))}
    if e:
        anade_linea(H_RIOS, {"t": hora * 3600000, "e": e})
        E["rios_h"] = hora


def embalses_lista(E, ahora):
    """Los embalses de Navarra en el SAIH (como emStations de la app: Comunidad Foral, más Yesa). Se guarda un mes."""
    if E.get("emb") and ahora - E.get("embT", 0) < 30 * 86400e3:
        return E["emb"]
    todas = ra.saih("/api/common/getBusquedas").get("BUSQUEDA") or []
    out = []
    for e in todas:
        if e.get("TIPO") != "_ficha" or e.get("TIPO_REMOTA") != "E" or not e.get("CODIGO_ESTACION"):
            continue
        c, n = e["CODIGO_ESTACION"], e.get("NOMBRE_ESTACION") or e["CODIGO_ESTACION"]
        try:
            h = ra.saih("/api/ficha/procesarTablaInfoGeneral?estacion=" + c).get("INFO_GENERAL") or ""
            m = re.search(r"Comunidad Aut[oó]noma</td>\s*<td>([^<]*)", h)
            ca = (m.group(1) if m else "").strip()
        except Exception:
            ca = ""
        if re.search("navarra", ca, re.I) or re.search("YESA", n, re.I):
            out.append({"c": c, "n": ra.bonito(n)})
    if out:
        E["emb"], E["embT"] = out, ahora
        apunta("embalses de Navarra: %s" % ", ".join(x["n"] for x in out))
    return out


def lee_embalse_todo(code):
    """Lo que da el SAIH de un embalse: {vol hm³, pct %, qin y qout m³/s, t (hora del dato, ms)}. Lo que no dé, no sale."""
    h = ra.saih("/api/ficha/procesarTablaValoresActuales?estacion=" + code).get("VALORES_ACTUALES") or ""
    d = {}
    for fila in re.split(r"<tr>", h, flags=re.I)[1:]:
        g = lambda rx: (re.search(rx, fila).group(1).strip() if re.search(rx, fila) else "")
        desc = g(r"aria-label='Señal ([^']*)'").upper()
        val = g(r"aria-label='Valor ([^']*)'")
        m = re.match(r"^(-?[\d.,]+)\s*(.*)$", val)
        if not desc or not m:
            continue
        try:
            v = ra.num(m.group(1))
        except ValueError:
            continue
        uni = m.group(2).lower()
        caudal = "m3/s" in uni or "m³/s" in uni
        k = "vol" if "VOLUMEN" in desc and "hm" in uni else \
            "pct" if "PORCENT" in desc or uni.startswith("%") else \
            "qin" if caudal and re.search("ENTRADA|APORTA", desc) else \
            "qout" if caudal and re.search("SALIDA|DESAG|DESEMB|TURBIN|ALIVI", desc) else None
        if not k or k in d:
            continue
        d[k] = v
        fm = re.search(r"(\d\d)/(\d\d)/(\d{4}) (\d\d):(\d\d)", g(r"aria-label='Fecha ([^']*)'"))
        if k == "vol" and fm:
            dd, mo, y, hh, mi = map(int, fm.groups())
            d["t"] = int(datetime.datetime(y, mo, dd, hh, mi, tzinfo=ra.MAD).timestamp() * 1000)
    return d


def lee_embalse(code):
    """(volumen hm³, % de llenado) de un embalse, de la tabla de valores actuales del SAIH."""
    d = lee_embalse_todo(code)
    return d.get("vol"), d.get("pct")


def lee_embalses(E, ahora):
    """{código: {n, vol, pct, qin, qout, t}} de todos los embalses de la lista que den volumen."""
    out = {}
    for x in embalses_lista(E, ahora):
        try:
            d = lee_embalse_todo(x["c"])
        except Exception:
            continue
        if d.get("vol") is not None:
            out[x["c"]] = dict(d, n=x["n"])
    return out


def apunta_embalses(E, ahora):
    if ahora - E.get("emb_t", 0) < EMB_CADA_MIN * 60e3 and E.get("emb_det"):
        return
    E["emb_t"] = ahora
    try:
        D = lee_embalses(E, ahora)
    except Exception as e:
        apunta("no se pudo leer la lista de embalses: %s" % e); return
    if not D:
        apunta("embalses: el SAIH no ha dado ningún volumen"); return
    anade_linea(H_EMB, {"t": ahora, "e": {c: [d["n"], d["vol"], d.get("pct")] for c, d in D.items()}})
    E["emb_det"] = D
    publica_embalses(D, ahora)


# 29 dic. 2026 (Pedro): los embalses para la web y el iPhone, y cómo han ido cambiando (web/embalses-plus.js)
EMB_PUB = os.path.join(DATOS, "publico", "embalses.json")
EMB_GRAFICA_D = 60       # días de historia que se publican…
EMB_GRAFICA_H = 6        # …con un punto cada 6 horas
# si el embalse no da lo que sale, la estación de aforo de justo debajo de la presa
EMB_DEBAJO = [(re.compile("EUG[UI]", re.I), "A152"), (re.compile("YESA", re.I), "A101"), (re.compile("ITOIZ", re.I), "A277")]


def publica_embalses(D, ahora):
    H = lee_lineas(H_EMB, ahora - EMB_GRAFICA_D * 86400e3)
    est = (lee_json(RIOS_PUB) or {}).get("est") or {}
    out = {}
    for c, d in D.items():
        s, tramo = [], None
        for x in H:
            v = (x.get("e") or {}).get(c)
            if not v or not ra.es_num(v[1]):
                continue
            tr = x["t"] // (EMB_GRAFICA_H * 3600000)
            p = [x["t"], v[1]]
            if tr != tramo:
                s.append(p); tramo = tr
        if H and s and (H[-1].get("e") or {}).get(c) and s[-1][0] != H[-1]["t"]:
            s.append([H[-1]["t"], H[-1]["e"][c][1]])
        o = dict(d, s=s)
        if o.get("qout") is None:
            for rx, a in EMB_DEBAJO:
                e = est.get(a) or {}
                if rx.search(d["n"]) and ra.es_num(e.get("q")) and ahora - (e.get("t") or 0) < 3 * 3600e3:
                    o["qdeb"] = e["q"]
        out[c] = o
    guarda_json(EMB_PUB, {"gen": ahora // 1000, "emb": out, "fuente": "SAIH Ebro (Confederación Hidrográfica del Ebro)"})


def ver_embalses():
    """Lee ahora los embalses, los publica y los enseña (sin tocar el historial)."""
    ahora = int(time.time() * 1000)
    D = lee_embalses(lee_json(ESTADO, {}), ahora)
    if not D:
        print("El SAIH no contesta ahora. Prueba en un rato."); return
    publica_embalses(D, ahora)
    P = lee_json(EMB_PUB)["emb"]
    f = lambda v, u: ("%.1f %s" % (v, u)).replace(".", ",") if v is not None else "-"
    for d in sorted(P.values(), key=lambda x: -x["vol"]):
        print("  %-10s %-11s %-8s entra %-11s sale %-11s %d puntos de historia" % (d["n"][:10], f(d["vol"], "hm³"), f(d.get("pct"), "%"),
              f(d.get("qin"), "m³/s"), f(d.get("qout", d.get("qdeb")), "m³/s"), len(d["s"])))
    print("Publicado en %s" % EMB_PUB)


def apunta_lluvia(ahora):
    """La lluvia «de hoy» de cada pueblo (radar). El último dato del día es lo que ha llovido ese día."""
    L = lee_json(LLUVIA_PUB)
    if not L or ahora - L.get("gen", 0) * 1000 > 40 * 60e3:
        return
    dia = madrid(L["gen"] * 1000).strftime("%Y-%m-%d")
    p = {}
    for x in L.get("p") or []:
        try:
            n, lat, lon, hoy = x[0], x[1], x[2], x[5]
        except (IndexError, TypeError):
            continue
        if ra.es_num(hoy):
            p["%s|%.3f" % (n, lat)] = hoy
    # 2 ene. 2027: si al radar le faltan horas (lluvia_caida.py lo da vacío), lo apuntado antes ese día se queda corto: fuera
    if not p and L.get("p") and madrid(L["gen"] * 1000).hour >= 4:
        try: os.remove(os.path.join(H_LLU, dia + ".json"))
        except OSError: pass
    if p:
        guarda_json(os.path.join(H_LLU, dia + ".json"), {"t": L["gen"] * 1000, "fuente": L.get("fuente", ""), "p": p})


# ---------------------------------------------------------------- 2. borrascas
def series(H):
    """{id: {"r", "n", "u", "s": [(t, v, aviso)]}} a partir de las fotos por hora."""
    S = {}
    for foto in H:
        for k, fila in foto["e"].items():
            r, n, u, v, lv = fila[:5]                       # desde el 22 dic. 2026 hay un 6.º: el caudal
            s = S.setdefault(k, {"r": r, "n": n, "u": u, "s": []})
            if u == s["u"]:
                s["s"].append((foto["t"], v, lv or 0))
    return S


def crecida(x):
    """Lo que ha subido una estación en la ventana: dict o None si no ha crecido de verdad."""
    s = x["s"]
    if len(s) < 4:
        return None
    ip = max(range(len(s)), key=lambda i: s[i][1])
    pico = s[ip]
    antes = s[:ip + 1]
    ib = min(range(len(antes)), key=lambda i: antes[i][1])
    base = antes[ib]
    sube = pico[1] - base[1]
    lv = max(p[2] for p in s)
    if x["u"] == "m":
        vale = sube >= SUBE_M or lv >= 1
    else:
        vale = (pico[1] >= SUBE_Q_VECES * max(base[1], 0.1) and sube >= SUBE_Q_MIN) or lv >= 1
    if not vale:
        return None
    return {"t0": base[0], "base": base[1], "tp": pico[0], "pico": pico[1], "sube": sube, "lv": lv,
            "ahora": s[-1][1], "lv_ahora": s[-1][2], "t_ahora": s[-1][0]}


ECO_KM = 8               # «vecinos» de un pueblo: los que están a menos de 8 km
ECO_VECES = 4            # un pueblo «llueve» 4 veces más que sus vecinos…
ECO_DIAS = 0.6           # …en el 60 % de los días o más: es un eco fijo del radar, no lluvia (Lerga, 21 dic. 2026)


def ecos_fijos(minimo_dias=7):
    """Pueblos donde el radar marca lluvia casi todos los días y sus vecinos no: ecos del terreno o de una antena.
    Se sacan del historial de lluvia, así que si aparece otro sitio con el mismo problema también se quita solo."""
    dias = [lee_json(f) for f in sorted(glob.glob(os.path.join(H_LLU, "*.json")))[-60:]]
    dias = [d["p"] for d in dias if d and d.get("p")]
    if len(dias) < minimo_dias:
        return set()
    pos = {"%s|%.3f" % (x[0], x[1]): (x[1], x[2]) for x in (lee_json(LLUVIA_PUB) or {}).get("p") or []}
    if not pos:
        return set()
    vec = {k: [j for j in pos if j != k and _km(pos[k], pos[j]) <= ECO_KM] for k in pos}
    ecos = set()
    for k, V in vec.items():
        if not V:
            continue
        raros = 0
        for d in dias:
            v = d.get(k)
            if v is None:
                continue
            m = sorted(d.get(j, 0) for j in V)
            med = m[len(m) // 2]
            if v >= 1 and v > ECO_VECES * max(med, 0.25):
                raros += 1
        if raros >= ECO_DIAS * len(dias):
            ecos.add(k)
    return ecos


ECOS_ARCH = os.path.join(HIST, "ecos.json")   # lo lee también lluvia_caida.py, para no enseñar el eco en la app


def ecos_guardados():
    return set((lee_json(ECOS_ARCH, {}) or {}).get("ecos", []))


def actualiza_ecos():
    """Junta los ecos de ahora con los ya conocidos (un eco no se olvida solo: para quitar uno, se borra del archivo)."""
    e = ecos_fijos() | ecos_guardados()
    guarda_json(ECOS_ARCH, {"ecos": sorted(e), "nota": "Pueblos con eco fijo del radar: ni las crónicas ni la app "
                                                       "enseñan su lluvia. Se detectan solos (cronicas_datos.py)."}, bonito=True)
    return e


def _km(a, b):
    import math
    return math.hypot((a[0] - b[0]) * 111.32, (a[1] - b[1]) * 111.32 * math.cos(math.radians(a[0])))


def lluvia_entre(d0, d1):
    """Suma de la lluvia del radar por pueblo entre dos días (los dos incluidos)."""
    tot, dias = {}, 0
    d = d0
    while d <= d1:
        L = lee_json(os.path.join(H_LLU, d.strftime("%Y-%m-%d") + ".json"))
        if L:
            dias += 1
            for k, v in (L.get("p") or {}).items():
                tot[k] = tot.get(k, 0) + v
        d += datetime.timedelta(days=1)
    return tot, dias


def embalse_en(H, t):
    """La foto de los embalses más cercana a un momento (como mucho 6 h de diferencia)."""
    mejor = None
    for x in H:
        if abs(x["t"] - t) <= 6 * 3600e3 and (mejor is None or abs(x["t"] - t) < abs(mejor["t"] - t)):
            mejor = x
    return mejor


def cambio_embalses(Hemb, t0, t1):
    a, b = embalse_en(Hemb, t0), embalse_en(Hemb, t1)
    if not a or not b:
        return []
    out = []
    for c, (n, v1, p1) in b["e"].items():
        if c not in a["e"]:
            continue
        v0 = a["e"][c][1]
        out.append({"embalse": n, "antes_hm3": r2(v0, 1), "ahora_hm3": r2(v1, 1), "cambio_hm3": r2(v1 - v0, 1),
                    "llenado_ahora_pct": r2(p1, 0) if p1 is not None else None})
    out.sort(key=lambda x: -(x["cambio_hm3"] or 0))
    return out


def borrasca(E, ahora):
    """La crónica de la última crecida, si ya ha pasado y no está hecha. Devuelve el dict de datos o None."""
    desde = ahora - VENTANA_D * 86400e3
    desde = max(desde, E.get("ultima_hasta", 0))          # lo ya contado en otra crónica no se vuelve a contar
    S = series(lee_lineas(H_RIOS, desde))
    C = {k: (x, crecida(x)) for k, x in S.items()}
    C = {k: v for k, v in C.items() if v[1]}
    if not C:
        return None
    con_aviso = [k for k, (x, c) in C.items() if c["lv"] >= 1]
    if len(C) < 2 and not con_aviso:
        return None
    # ¿ya ha pasado?
    tp = max(c["tp"] for _, c in C.values())
    if ahora - tp < PICO_HACE_H * 3600e3:
        return None
    for x, c in C.values():
        if c["lv_ahora"] >= 1 or c["ahora"] > c["pico"] - BAJA_PCT * c["sube"]:
            return None
    t0 = min(c["t0"] for _, c in C.values())
    rios = {}
    for k, (x, c) in C.items():
        rios.setdefault(ra.NOMBRE.get(x["r"], x["r"]), []).append({
            "sitio": x["n"], "unidad": "m" if x["u"] == "m" else "m³/s",
            "antes": r2(c["base"], 2 if x["u"] == "m" else 1), "maximo": r2(c["pico"], 2 if x["u"] == "m" else 1),
            "subida": r2(c["sube"], 2 if x["u"] == "m" else 1), "cuando_maximo": cuando(c["tp"]),
            "aviso_maximo": AVISO.get(c["lv"]), "ahora": r2(c["ahora"], 2 if x["u"] == "m" else 1)})
    for L in rios.values():
        L.sort(key=lambda e: (-(1 if e["unidad"] == "m" else 0), -(e["subida"] or 0)))
        del L[6:]                                         # las 6 que más subieron de cada río
    orden = sorted(rios, key=lambda r: -max([e["subida"] for e in rios[r] if e["unidad"] == "m"] or [0]))
    lv_max = max(c["lv"] for _, c in C.values())
    # lluvia del radar entre el día antes de empezar a subir y el día del pico
    d0 = (madrid(t0) - datetime.timedelta(days=1)).date()
    d1 = madrid(tp).date()
    tot, dias = lluvia_entre(d0, d1)
    ecos = ecos_fijos() | ecos_guardados()
    nombres_eco = {k.split("|")[0] for k in ecos}
    top = sorted(((k, v) for k, v in tot.items() if k not in ecos and k.split("|")[0] not in nombres_eco), key=lambda kv: -kv[1])[:LLUVIA_TOP]
    pam = next((v for k, v in tot.items() if k.startswith("Pamplona")), None)
    emb = cambio_embalses(lee_lineas(H_EMB, t0 - 86400e3), t0, ahora)
    clave = "borrasca-" + madrid(tp).strftime("%Y-%m-%d")
    return {
        "tipo": "borrasca", "clave": clave, "cat": "El tiempo",
        "desde": cuando(t0, False), "hasta": cuando(ahora, False), "pico": cuando(tp),
        "aviso_maximo": AVISO.get(lv_max), "estaciones_que_crecieron": len(C), "estaciones_con_aviso": len(con_aviso),
        "rios": [{"rio": r, "estaciones": rios[r]} for r in orden],
        "lluvia_radar": {
            "dias": "del %s al %s" % (cuando(datetime.datetime.combine(d0, datetime.time(12), ra.MAD).timestamp() * 1000, False),
                                     cuando(datetime.datetime.combine(d1, datetime.time(12), ra.MAD).timestamp() * 1000, False)),
            "dias_con_dato": dias,
            "pueblos": [{"pueblo": k.split("|")[0], "litros_m2": r2(v, 0)} for k, v in top if v >= 1],
            "pamplona_litros_m2": r2(pam, 0) if pam is not None else None,
            "nota": "Estimación del radar de Kapildui (Euskalmet), no medida de pluviómetro. El extremo este de Navarra "
                    "queda fuera del alcance del radar."} if dias else None,
        "embalses": [e for e in emb if e["cambio_hm3"] and abs(e["cambio_hm3"]) >= 0.5][:8],
        "fuentes": ["SAIH Ebro (Confederación Hidrográfica del Ebro)", "Gobierno de Navarra (ríos del norte)",
                    "Radar de Kapildui (Euskalmet)"],
        "_hasta_ms": ahora,
    }


def embalses_semana(ahora):
    """Los lunes desde las 8: cómo están los embalses y cuánto han cambiado en 7 días."""
    d = madrid(ahora)
    if d.weekday() != 0 or d.hour < 8:
        return None
    H = lee_lineas(H_EMB, ahora - 8 * 86400e3)
    if not H or ahora - H[0]["t"] < 6 * 86400e3:
        return None                                       # aún no hay una semana de datos
    viejo = embalse_en(H, ahora - 7 * 86400e3) or H[0]
    nuevo = H[-1]
    L = cambio_embalses([viejo, nuevo], viejo["t"], nuevo["t"])
    if not L:
        return None
    for x in L:
        x["hace_una_semana_hm3"] = x.pop("antes_hm3")
    L.sort(key=lambda x: -(x["ahora_hm3"] or 0))
    tot0 = sum(x["hace_una_semana_hm3"] for x in L)
    tot1 = sum(x["ahora_hm3"] for x in L)
    return {"tipo": "embalses", "clave": "embalses-" + d.strftime("%G-S%V"), "cat": "Medio ambiente",
            "semana": "del %s al %s" % (cuando(viejo["t"], False), cuando(nuevo["t"], False)),
            "embalses": L, "total_ahora_hm3": r2(tot1, 1), "total_hace_una_semana_hm3": r2(tot0, 1),
            "total_cambio_hm3": r2(tot1 - tot0, 1),
            "fuentes": ["SAIH Ebro (Confederación Hidrográfica del Ebro)"]}


# ---------------------------------------------------------------- 3. balance del agua (22 dic. 2026)
BAL_DIAS = (0, 2, 4)                     # lunes, miércoles y viernes
BAL_PRIMERO = "2026-12-19"               # el primero cuenta desde que llegó la borrasca Diane
BAL_BORRASCA = "Diane"
BAL_SIEMPRE = {"A313"}                   # el Arga en Burlada sale siempre, aunque otras estaciones suban más
BAL_SIN = re.compile(r"NAGORE", re.I)    # Nagore es el dique de cola de Itoiz: está siempre lleno (102 %), no dice nada
# Las comarcas de la app (web/tiempo-mapa.js, ZONAS; las mismas de tools/ia_tiempo.py): cada pueblo va a la más cercana
ZONAS = [("Pirineo (Roncal y Salazar)", 42.86, -1.00), ("Baztan y Bidasoa", 43.17, -1.62), ("Sakana y Aralar", 42.92, -2.05),
         ("Ultzama, Esteribar y Auritz", 43.00, -1.50), ("Pamplona y Cuenca", 42.81, -1.64),
         ("Prepirineo (Aoiz, Lumbier, Sangüesa)", 42.67, -1.25), ("Tierra Estella", 42.64, -2.08),
         ("Zona Media (Tafalla, Olite)", 42.49, -1.68), ("Ribera Alta (Peralta, Lodosa)", 42.30, -1.85),
         ("Ribera (Tudela, Bardenas)", 42.08, -1.58)]


def pct(antes, despues, minimo=0.0):
    """Cambio en %, o None si se parte de casi nada (un porcentaje sobre 0,1 no dice nada)."""
    return round((despues - antes) / antes * 100) if antes and antes >= max(minimo, 1e-9) else None


def resta(a, b, n=1):
    """Diferencia de los valores YA redondeados, para que al lector le salga la resta (144,6 → 147,4 = 2,8)."""
    return round(round(b, n) - round(a, n), n)


def tendencia(s, mx, antes):
    """Cómo va ahora la estación: s = [(ms, valor)], mx = el máximo, antes = el valor al empezar."""
    b, sube = s[-1][1], mx - antes
    hace3 = next((v for t, v in reversed(s) if s[-1][0] - t >= 3 * 3600e3), s[0][1])
    if sube > 0 and b - hace3 >= max(0.02 * abs(hace3), 0.02):
        return "sigue subiendo"
    if sube > 0 and mx - b >= 0.1 * sube and b < hace3:
        return "ya está bajando"
    return "estable"


def lluvia_zonas(d0, d1):
    tot, dias = lluvia_entre(d0, d1)
    if not dias:
        return None
    pos = {"%s|%.3f" % (x[0], x[1]): (x[1], x[2]) for x in (lee_json(LLUVIA_PUB) or {}).get("p") or []}
    nombres_eco = {k.split("|")[0] for k in ecos_fijos() | ecos_guardados()}
    G = {}
    for k, v in tot.items():
        if k not in pos or k.split("|")[0] in nombres_eco:
            continue
        la, lo = pos[k]
        i = min(range(len(ZONAS)), key=lambda j: (la - ZONAS[j][1]) ** 2 + ((lo - ZONAS[j][2]) * .74) ** 2)
        G.setdefault(i, []).append((v, k.split("|")[0]))
    out = []
    for i, L in sorted(G.items()):
        if len(L) < 3:
            continue
        mx = max(L)
        out.append({"comarca": ZONAS[i][0], "litros_m2_media": round(sum(v for v, _ in L) / len(L)),
                    "donde_mas": mx[1], "litros_m2_donde_mas": round(mx[0])})
    out.sort(key=lambda z: -z["litros_m2_media"])
    f = lambda d: cuando(datetime.datetime.combine(d, datetime.time(12), ra.MAD).timestamp() * 1000, False)
    return {"desde": f(d0), "hasta": f(d1), "dias_con_dato": dias, "comarcas": out,
            "comarcas_sin_dato": [z[0] for i, z in enumerate(ZONAS) if len(G.get(i, [])) < 3],
            "nota": "Estimación del radar de Kapildui (Euskalmet), no medida de pluviómetro."}


def balance_rios(t0):
    S = {}
    for foto in lee_lineas(H_RIOS, t0 - 3600e3):
        for k, f in foto["e"].items():
            s = S.setdefault(k, {"r": f[0], "n": f[1], "m": [], "q": [], "lv": 0})
            if f[2] == "m":
                s["m"].append((foto["t"], f[3]))
            q = f[5] if len(f) > 5 else f[3] if f[2] != "m" else None
            if ra.es_num(q):
                s["q"].append((foto["t"], q))
            s["lv"] = max(s["lv"], f[4] or 0)
    R = {}
    for cod, s in S.items():
        e = {"sitio": s["n"], "aviso_maximo": AVISO.get(s["lv"])}
        orden = 0
        if len(s["m"]) >= 4:
            a, b, mx = s["m"][0][1], s["m"][-1][1], max(s["m"], key=lambda p: p[1])
            orden = mx[1] - a
            e.update(nivel_antes_m=r2(a), nivel_maximo_m=r2(mx[1]), subida_m=resta(a, mx[1], 2), cuando_maximo=cuando(mx[0]), nivel_ahora_m=r2(b),
                     tendencia=tendencia(s["m"], mx[1], a))
        if len(s["q"]) >= 4:
            a, b, mx = s["q"][0], s["q"][-1][1], max(s["q"], key=lambda p: p[1])
            e.update(caudal_antes_m3s=r2(a[1], 1), caudal_maximo_m3s=r2(mx[1], 1), caudal_ahora_m3s=r2(b, 1),
                     caudal_subida_pct=pct(a[1], mx[1], 1.0), caudal_medido_desde=cuando(a[0]))
            if not s["m"]:
                e["cuando_maximo"] = cuando(mx[0]); e["tendencia"] = tendencia(s["q"], mx[1], a[1]); orden = (mx[1] - a[1]) / 100
        fijo = cod in BAL_SIEMPRE and len(e) > 2
        if e.get("tendencia") == "sigue subiendo":
            e.pop("cuando_maximo", None)                 # el pico aún no ha llegado: no se dice cuándo fue
        if orden >= 0.10 or s["lv"] or fijo:
            R.setdefault(ra.NOMBRE.get(s["r"], s["r"]), []).append((orden, {k: v for k, v in e.items() if v is not None}, fijo))
    for L in R.values():
        L.sort(key=lambda x: -x[0])
        L[2:] = [x for x in L[2:] if x[2]]                    # las 2 estaciones que más subieron de cada río, y Burlada
    orden = sorted(R, key=lambda r: -R[r][0][0])[:9]
    return [{"rio": r, "estaciones": [x[1] for x in R[r]]} for r in orden]


def balance(E, ahora, ya=False):
    d = madrid(ahora)
    B = E.get("balance") or {}
    if not ya and (d.weekday() not in BAL_DIAS or not 7.5 <= d.hour + d.minute / 60 < 13 or B.get("hecho") == d.strftime("%Y-%m-%d")):
        return None
    fecha = lambda s: datetime.datetime.strptime(s, "%Y-%m-%d").date()
    primero = not B.get("t")
    ayer = d.date() - datetime.timedelta(days=1)
    d0 = fecha(BAL_PRIMERO) if primero else fecha(B["lluvia_hasta"]) + datetime.timedelta(days=1)
    t0 = 0 if primero else B["t"]
    # si el servidor ha estado parado mucho tiempo, no se compara con algo de hace semanas
    t0, d0 = max(t0, ahora - 8 * 86400e3), max(d0, ayer - datetime.timedelta(days=7))
    H = lee_lineas(H_EMB, t0 - 3600e3)
    emb, tot = [], None
    if len(H) >= 2 and ahora - H[-1]["t"] < 6 * 3600e3:
        a, b = H[0], H[-1]
        for c, (n, v1, p1) in b["e"].items():
            if c in a["e"] and not BAL_SIN.search(n):
                v0, p0 = a["e"][c][1], a["e"][c][2]
                emb.append({k: v for k, v in {"embalse": n, "antes_hm3": r2(v0, 1), "ahora_hm3": r2(v1, 1), "cambio_hm3": resta(v0, v1),
                            "cambio_pct": round((v1 - v0) / v0 * 100, 1) if v0 >= 1 else None,
                            "llenado_antes_pct": r2(p0, 1), "llenado_ahora_pct": r2(p1, 1)}.items() if v is not None})
        emb.sort(key=lambda x: -x["cambio_hm3"])
        s0, s1 = round(sum(x["antes_hm3"] for x in emb), 1), round(sum(x["ahora_hm3"] for x in emb), 1)
        if s0:
            tot = {"antes_hm3": r2(s0, 1), "ahora_hm3": r2(s1, 1), "cambio_hm3": resta(s0, s1), "cambio_pct": round((s1 - s0) / s0 * 100, 1)}
    rios = balance_rios(t0)
    ll = lluvia_zonas(d0, ayer) if ayer >= d0 else None
    if not emb and not rios and not ll:
        return None
    x = {"tipo": "agua", "clave": "agua-" + d.strftime("%Y-%m-%d"), "cat": "Medio ambiente", "publicada_el": cuando(ahora, False),
         "embalses_y_rios_medidos_desde": cuando(H[0]["t"]) if H else None, "lluvia_por_comarcas_radar": ll,
         "embalses": emb, "total_embalses": tot, "rios": rios,
         "fuentes": ["SAIH Ebro (Confederación Hidrográfica del Ebro)", "Gobierno de Navarra (ríos del norte)", "Radar de Kapildui (Euskalmet)"],
         "_balance": {"hecho": d.strftime("%Y-%m-%d"), "t": ahora, "lluvia_hasta": ayer.strftime("%Y-%m-%d")}}
    if primero:
        x["borrasca"] = BAL_BORRASCA
    return {k: v for k, v in x.items() if v not in (None, [])}


def calcula(E, ahora, guardar=True):
    P = lee_json(SALIDA, {"items": []})
    items = [x for x in P.get("items", []) if ahora - x.get("_gen", 0) < 3 * 86400e3]   # 3 días a la vista
    hechas = {x["clave"] for x in items} | set(E.get("hechas", []))
    for f in (balance,):          # 22 dic. 2026: sustituye a borrasca() y embalses_semana(), que se quedan por si hacen falta
        try:
            x = f(E, ahora)
        except Exception as e:
            apunta("error calculando %s: %s" % (f.__name__, e)); continue
        if not x or x["clave"] in hechas:
            continue
        x["_gen"] = ahora
        hasta, bal = x.pop("_hasta_ms", None), x.pop("_balance", None)
        if guardar:
            items.insert(0, x)
            E.setdefault("hechas", []).append(x["clave"])
            E["hechas"] = E["hechas"][-60:]
            if bal:
                E["balance"] = bal
            if hasta:
                E["ultima_hasta"] = hasta
            apunta("nueva crónica: %s" % x["clave"])
        else:
            print(json.dumps(x, ensure_ascii=False, indent=1))
    if guardar:
        guarda_json(SALIDA, {"gen": ahora // 1000, "items": items,
                             "nota": "Datos calculados por BasatiNA para sus crónicas. Sin IA."}, bonito=True)


# ---------------------------------------------------------------- siembra (rellenar el pasado reciente)
def serie_minigrafica(j):
    """Saca [(ms, valor)] de la respuesta de la minigráfica del SAIH (formato flexible, como seriesOf de la app)."""
    mejor = []

    def ms_de(x):
        if isinstance(x, (int, float)) and x > 1e12:
            return int(x)
        s = str(x or "")
        if re.fullmatch(r"\d{12,13}", s):
            return int(s)
        m = re.search(r"(\d\d)/(\d\d)/(\d{4})[ T](\d\d):(\d\d)", s) or None
        if m:
            d, mo, y, hh, mi = map(int, m.groups())
            return int(datetime.datetime(y, mo, d, hh, mi, tzinfo=ra.MAD).timestamp() * 1000)
        m = re.search(r"(\d{4})-(\d\d)-(\d\d)[ T](\d\d):(\d\d)", s)
        if m:
            y, mo, d, hh, mi = map(int, m.groups())
            return int(datetime.datetime(y, mo, d, hh, mi, tzinfo=ra.MAD).timestamp() * 1000)
        return None

    def anda(o):
        nonlocal mejor
        if isinstance(o, list) and len(o) > 3:
            pts = []
            for e in o:
                t = v = None
                if isinstance(e, list) and len(e) >= 2:
                    t, v = ms_de(e[0]), e[1]
                elif isinstance(e, dict):
                    t = ms_de(next((e[k] for k in ("x", "fecha", "FECHA", "t", "time", "FECHA_HORA") if k in e), None))
                    v = next((e[k] for k in ("y", "valor", "VALOR", "value", "v") if k in e), None)
                try:
                    v = float(str(v).replace(",", ".")) if v is not None else None
                except ValueError:
                    v = None
                if t and v is not None:
                    pts.append((t, v))
            if len(pts) > len(mejor):
                mejor = pts
            for e in o:
                anda(e)
        elif isinstance(o, dict):
            for e in o.values():
                anda(e)

    anda(j)
    return sorted(mejor)


def siembra():
    """Rellena el historial de ríos con lo que enseñe la minigráfica del SAIH de cada estación (lo que llegue)."""
    Ea = ra.carga_estado()
    est = Ea.get("est") or []
    if not est:
        sys.exit("Primero tiene que haber corrido rios_avisos.py (no hay lista de estaciones).")
    por_hora = {}
    ok = 0
    for s in est:
        try:
            f = ra.lee_ficha(s["c"])
        except Exception:
            continue
        x = f.get("n") or f.get("q")
        if not x:
            continue
        u = "m" if f.get("n") else "m3/s"
        try:
            j = json.loads(ra.pide(ra.SAIH + "/api/ficha/getDatosMinigraficaSenal?tag=" + x[2]).decode("utf-8", "replace"))
        except Exception:
            continue
        pts = serie_minigrafica(j)
        if not pts:
            continue
        ok += 1
        for t, v in pts:
            h = t // 3600000
            por_hora.setdefault(h, {})[s["c"]] = [s["rio"], s["n"], u, v, 0]
        if ok == 1:
            print("Ejemplo %s: %d puntos, de %s a %s" % (s["n"], len(pts), madrid(pts[0][0]), madrid(pts[-1][0])))
    if not por_hora:
        sys.exit("La minigráfica del SAIH no ha dado datos aprovechables: el historial empieza desde ahora.")
    ya = {x["t"] // 3600000 for x in lee_lineas(H_RIOS)}
    nuevas = [{"t": h * 3600000, "e": e} for h, e in sorted(por_hora.items()) if h not in ya]
    viejas = lee_lineas(H_RIOS)
    todas = sorted(viejas + nuevas, key=lambda x: x["t"])
    os.makedirs(HIST, exist_ok=True)
    with open(H_RIOS + ".tmp", "w", encoding="utf-8") as f:
        for x in todas:
            f.write(json.dumps(x, ensure_ascii=False, separators=(",", ":")) + "\n")
    os.replace(H_RIOS + ".tmp", H_RIOS)
    print("Estaciones con gráfica: %d de %d · horas añadidas al historial: %d (desde %s)" % (
        ok, len(est), len(nuevas), madrid(nuevas[0]["t"]) if nuevas else "-"))


# ---------------------------------------------------------------- lluvia de los días pasados (radar guardado)
def modulo_lluvia():
    """Carga lluvia_caida.py (las mismas cuentas que la app). Si no está a mano, se baja de GitHub a esta carpeta."""
    aqui = os.path.dirname(os.path.abspath(__file__))
    for d in (aqui, os.path.expanduser("~/radar"), "/home/pedro/radar", "/home/basatina/radar"):
        if os.path.exists(os.path.join(d, "lluvia_caida.py")):
            break
    else:
        d = aqui
        open(os.path.join(d, "lluvia_caida.py"), "wb").write(ra.pide(
            "https://raw.githubusercontent.com/Son-Pe-Technology/basatina/main/raspberry/radar/lluvia_caida.py"))
    sys.path.insert(0, d)
    import lluvia_caida as LC
    os.makedirs(os.path.dirname(LC.PUEBLOS_CACHE), exist_ok=True)
    return LC


def rehacer_lluvia():
    """Para cada día con imágenes del radar (hasta ayer): suma de las imágenes que terminan en punto, como «hoy»."""
    from PIL import Image
    LC = modulo_lluvia()
    LC.escala_aprendida()
    P = [p for p in LC.pueblos() if LC.km((p[1], p[2]), LC.CENTRO) <= LC.ALCANCE_KM]
    if not P:
        sys.exit("No hay lista de pueblos (¿sin internet?).")
    dias = sorted({datetime.date(*map(int, x.split(os.sep)[-3:]))
                   for x in glob.glob(os.path.join(LC.RADAR, "last_accumulated", "*", "*", "*"))})
    hoy = datetime.date.today()
    hechos = 0
    for dia in dias:
        if dia >= hoy:
            continue
        ruta = os.path.join(H_LLU, dia.strftime("%Y-%m-%d") + ".json")
        L = []
        for d in (dia - datetime.timedelta(days=1), dia):          # los nombres van en hora UTC (la 1.ª hora, en el día anterior)
            L += LC.imagenes("last_accumulated", d)
        ini = datetime.datetime.combine(dia, datetime.time())
        fin = ini + datetime.timedelta(days=1)
        fs = [f for f in L if LC.hora_de(f).minute == 0 and ini < LC.hora_de(f) <= fin]
        if len(fs) < 20:
            print("%s: solo %d horas de radar, no se cuenta" % (dia, len(fs))); continue
        imgs = [Image.open(f).convert("RGBA") for f in fs]
        p = {"%s|%.3f" % (n, la): round(sum(LC.muestra(i, la, lo) for i in imgs), 1) for n, la, lo in P}
        guarda_json(ruta, {"t": int(datetime.datetime.combine(dia, datetime.time(23, 59), ra.MAD).timestamp() * 1000),
                           "fuente": "Radar de Kapildui (© Euskalmet). Estimación del radar. Recalculado.", "p": p})
        top = sorted(p.items(), key=lambda kv: -kv[1])[:4]
        print("%s: %d horas · más lluvia: %s" % (dia, len(fs), ", ".join("%s %s l/m²" % (k.split("|")[0], v) for k, v in top)))
        hechos += 1
    print("Días recalculados: %d" % hechos)
    e = actualiza_ecos()
    print("Ecos fijos del radar (no se cuentan en las crónicas): %s" % (", ".join(sorted(k.split("|")[0] for k in e)) or "ninguno"))


# ---------------------------------------------------------------- una pasada
def pasada(guardar=True):
    ahora = int(time.time() * 1000)
    E = lee_json(ESTADO, {})
    if guardar:
        apunta_rios(E, ahora)
        apunta_embalses(E, ahora)
        apunta_lluvia(ahora)
        hoy = madrid(ahora).strftime("%Y-%m-%d")
        if E.get("poda") != hoy:
            for r in (H_RIOS, H_EMB):
                if os.path.exists(r):
                    poda(r, ahora)
            for f in glob.glob(os.path.join(H_LLU, "*.json")):
                if os.path.basename(f)[:10] < madrid(ahora - GUARDA_D * 86400e3).strftime("%Y-%m-%d"):
                    os.remove(f)
            E["poda"] = hoy
            try:
                actualiza_ecos()
            except Exception as e:
                apunta("no se pudieron revisar los ecos del radar: %s" % e)
    calcula(E, ahora, guardar)
    if guardar:
        os.makedirs(ra.CASA, exist_ok=True)
        guarda_json(ESTADO, E)


if __name__ == "__main__":
    if "--siembra" in sys.argv:
        siembra()
    elif "--rehacer-lluvia" in sys.argv:
        rehacer_lluvia()
    elif "--balance" in sys.argv:
        X = balance(lee_json(ESTADO, {}), int(time.time() * 1000), ya=True) or {}
        X.pop("_balance", None)
        print(json.dumps(X, ensure_ascii=False, indent=1) if X else "Aún no hay datos para el balance.")
    elif "--embalses" in sys.argv:
        ver_embalses()
    elif "--ver" in sys.argv:
        pasada(guardar=False)
    else:
        pasada()
