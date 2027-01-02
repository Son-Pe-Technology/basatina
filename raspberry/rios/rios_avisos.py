#!/usr/bin/env python3
"""🌊 Vigilante de los ríos: avisos push de crecidas de TODOS los ríos de BasatiNA (21 dic. 2026, lo pidió Pedro).

Corre en el mini PC HP cada 10 minutos (rios-avisos.timer). En cada pasada:
 1. Lee en el SAIH Ebro los valores actuales de todas las estaciones de aforo que enseña la app (Arga, Irati, Ega,
    Aragón y Ebro, con sus afluentes) y, en la web del Gobierno de Navarra, las del Bidasoa, Baztan y Urumea (con rios_norte.py,
    en esta misma carpeta; las deja también en «rutas_casa»/radar/norte.json). Si no contesta, mira la rama «rios-norte».
 2. Compara el nivel del agua con los UMBRALES OFICIALES de la Confederación (aviso amarillo, naranja y rojo). En los
    ríos del norte se usa el estado oficial de cada estación (prealerta / alerta).
 3. Mira cuánto ha subido en la última hora («sube rápido»).
 4. Manda UN aviso push por río (tema de Firebase «rio_<río>») con todo lo que ha pasado en ese río:
      · 🟡🟠🔴 pasa a aviso amarillo, naranja o rojo (o sube de uno a otro)
      · 📈 sube rápido (aunque no haya llegado a amarillo)
      · 🟢 vuelve a la normalidad (baja de todos los avisos)
    Cada móvil se apunta en Ajustes solo a los ríos que elige (de serie, el Arga). No guardamos nada del móvil.
 5. Deja un resumen en /datos/radar/publico/rios_avisos.json («rutas_casa»/radar/rios_avisos.json). La app lo mira
    para saber si el servidor está vigilando: si lleva más de 30 minutos sin actualizarse, el móvil vuelve a avisar
    del Arga en Burlada por su cuenta, como antes (reserva).

Uso:
  python3 rios_avisos.py                  una pasada normal
  python3 rios_avisos.py --sin-enviar     lo mismo, pero sin mandar avisos (dice lo que mandaría)
  python3 rios_avisos.py --estaciones     enseña las estaciones que vigila, con su nivel y sus umbrales
  python3 rios_avisos.py --prueba irati   manda un aviso de prueba a quien tenga marcado ese río

Necesita /etc/basatina/firebase-sa.json (la misma clave de Firebase que el vigilante de la lluvia) y python3-jwt.
"""
import concurrent.futures, datetime, html, json, os, re, sys, time
import urllib.error, urllib.parse, urllib.request

# ---------------------------------------------------------------- ajustes
SUBIDA_M = 0.30            # 📈 «sube rápido»: el nivel sube 30 cm o más en una hora…
SUBIDA_Q_PCT = 0.5         #    …o, si la estación solo da caudal, sube un 50 % y…
SUBIDA_Q_MIN = 10.0        #    …al menos 10 m³/s en una hora
SUBIDA_REPITE_H = 3        #    como mucho un «sube rápido» por estación cada 3 horas
MARGEN = 0.03              # 🟢 para dar por bajado un aviso, el nivel tiene que quedar un 3 % (mín. 5 cm) por debajo
DATO_VIEJO_H = 3           # un dato de hace más de 3 horas no cuenta (estación parada)
NORTE_VIEJO_MIN = 45       # norte.json de hace más de 45 minutos: no se usa
ESTACIONES_DIAS = 7        # la lista de estaciones se vuelve a buscar cada semana
UMBRALES_H = 24            # y los umbrales, cada día

SAIH = "https://www.saihebro.com"
NORTE = "https://raw.githubusercontent.com/Son-Pe-Technology/basatina/rios-norte/norte.json"
DATOS = "/datos/radar"
PUBLICO = os.path.join(DATOS, "publico", "rios_avisos.json")
NORTE_PUB = os.path.join(DATOS, "publico", "norte.json")   # Bidasoa, Baztan y Urumea, leídos desde casa (29 dic. 2026)
REGISTRO = os.path.join(DATOS, "registro.log")
CASA = os.path.expanduser("~/rios")
ESTADO = os.path.join(CASA, "rios_estado.json")
TOKEN = os.path.join(CASA, ".google_token.json")
COLA_IPHONE = os.path.join(CASA, "cola_iphone.json")   # 26 dic. 2026: los mismos avisos, para los iPhone (raspberry/avisos)
SA = "/etc/basatina/firebase-sa.json"
PROYECTO = "basatina-9a8b5"
UA = {"User-Agent": "BasatiNA-rios/1.0 (+https://basatina.es)"}

# Los ríos, igual que en la app (RIVDEF de web/index.html). El orden importa: una estación que encaja en dos ríos
# se queda en el primero. El Arga va con su lista fija de estaciones (ARGA_PT de web/rios-plus.js).
RIOS = [
    ("arga", "Arga", None),
    ("irati", "Irati", re.compile(r"IRATI|URROBI|\bERRO\b|ARETA|SALAZAR|ITOIZ|IRABIA|ZATOYA|ANDU[ÑN]A", re.I)),
    ("ega", "Ega", re.compile(r"\bEGA\b|UREDERRA|IRANZU", re.I)),
    ("aragon", "Aragón", re.compile(r"ARAG[OÓ]N|\bESCA\b|ZIDACOS|CIDACOS|ONSELLA|\bYESA\b", re.I)),
    ("ebro", "Ebro", re.compile(r"^EBRO\b|QUEILES|ALHAMA|ODR[OÓ]N|LINARES", re.I)),
    ("bidasoa", "Bidasoa", None),
]
NOMBRE = {k: n for k, n, _ in RIOS}
ARGA = ["A152", "A159", "A067", "A313", "A323", "A270", "A324", "A068", "A069", "A355", "A356", "A322", "A321",
        "A358", "A004"]
# El Esca (Isaba, Sigüés) desemboca en el Aragón (Yesa): va con el Aragón, como dice Ajustes. Y el Cidacos de
# La Rioja (Yanguas, Arnedillo, Autol) no es el Zidacos de Navarra: no se vigila (revisado con Pedro, 21 dic. 2026).
FUERA = {"A044", "A253", "A378"}
LISTA_V = 2                # si se cambia qué estaciones van en cada río, se sube y la lista se vuelve a buscar
CAJA = dict(s=41.85, n=43.35, w=-2.6, e=-0.7)       # Navarra y alrededores (RIVBOX de la app)
COLOR = {1: "🟡", 2: "🟠", 3: "🔴"}
AVISO = {1: "aviso amarillo", 2: "aviso naranja", 3: "aviso rojo"}

SIN_ENVIAR = "--sin-enviar" in sys.argv


# ---------------------------------------------------------------- utilidades
def apunta(texto):
    linea = datetime.datetime.now().strftime("%Y-%m-%d %H:%M:%S") + "  rios_avisos: " + texto
    print(linea)
    try:
        with open(REGISTRO, "a", encoding="utf-8") as f:
            f.write(linea + "\n")
    except OSError:
        pass


def pide(url, intentos=3, datos=None, cabeceras=None, espera=30):
    for n in range(intentos):
        try:
            req = urllib.request.Request(url, data=datos, headers=dict(UA, **(cabeceras or {})))
            with urllib.request.urlopen(req, timeout=espera) as r:
                return r.read()
        except urllib.error.HTTPError as e:
            if e.code in (429, 500, 502, 503, 504) and n < intentos - 1:
                time.sleep(5 * (n + 1)); continue
            raise
        except (urllib.error.URLError, TimeoutError, ConnectionError):
            if n < intentos - 1:
                time.sleep(5 * (n + 1)); continue
            raise


def saih(ruta):
    return json.loads(pide(SAIH + ruta).decode("utf-8", "replace"))


def num(s):
    """«1.234,56» → 1234.56"""
    return float(s.replace(".", "").replace(",", "."))


def bonito(n):
    """«IRATI - AOIZ» → «Irati en Aoiz» (como prettyName de la app)"""
    n = re.sub(r"\(gn\)|\(r\)", "", (n or "").lower())
    n = re.sub(r"\s+", " ", re.sub(r"\s*-\s*", " en ", n)).strip()
    n = re.sub(r"(^|\s|\.)(\w)", lambda m: m.group(1) + m.group(2).upper(), n)
    n = re.sub(r"\bEn\b", "en", re.sub(r"\bDe\b", "de", n))
    return re.sub(r"\bA\.abajo\b", "aguas abajo", n, flags=re.I)


def sitio(n):
    """«Irati en Aoiz» → «Aoiz»"""
    m = re.search(r" en (.+)$", n)
    return m.group(1) if m else n


def es_num(x):
    return isinstance(x, (int, float)) and x == x


def f2(x, dec=2):
    return ("%.*f" % (dec, x)).replace(".", ",")


# ---------------------------------------------------------------- estaciones del SAIH Ebro
def busca_estaciones():
    """[{c, n, rio, lat, lon}] de las estaciones de aforo de los ríos de la app (se guarda una semana)."""
    todas = saih("/api/common/getBusquedas").get("BUSQUEDA") or []
    fichas = {}
    for e in todas:
        if e.get("TIPO") == "_ficha" and e.get("TIPO_REMOTA") == "A" and e.get("CODIGO_ESTACION"):
            fichas.setdefault(e["CODIGO_ESTACION"], e.get("NOMBRE_ESTACION") or e["CODIGO_ESTACION"])
    cand = []
    for c in ARGA:
        if c in fichas:
            cand.append((c, fichas[c], "arga"))
    ya = {c for c, _, _ in cand}
    for c, n in sorted(fichas.items()):
        if c in ya or c in FUERA:
            continue
        for rio, _, rx in RIOS:
            if rx is not None and rx.search(n):
                cand.append((c, n, rio)); break

    def info(x):
        c, n, rio = x
        lat = lon = None; ca = ""
        try:
            h = saih("/api/ficha/procesarTablaInfoGeneral?estacion=" + c).get("INFO_GENERAL") or ""
            m1 = re.search(r"data-lat='([-\d.]+)'", h); m2 = re.search(r"data-lng='([-\d.]+)'", h)
            lat = float(m1.group(1)) if m1 else None; lon = float(m2.group(1)) if m2 else None
            m3 = re.search(r"Comunidad Aut[oó]noma</td>\s*<td>([^<]*)", h)
            ca = (m3.group(1) if m3 else "").strip()
        except Exception:
            pass
        return dict(c=c, n=bonito(n), rio=rio, lat=lat, lon=lon, ca=ca)

    with concurrent.futures.ThreadPoolExecutor(4) as ex:
        L = list(ex.map(info, cand))
    out = []
    for s in L:
        if s["rio"] == "arga":
            out.append(s); continue
        if s["rio"] == "ebro":
            if re.search("navarra", s["ca"], re.I):          # el Ebro: solo dentro de la Comunidad Foral
                out.append(s)
            continue
        if s["lat"] is not None and CAJA["s"] <= s["lat"] <= CAJA["n"] and CAJA["w"] <= s["lon"] <= CAJA["e"]:
            out.append(s)
    return out


def lee_ficha(code):
    """Valores actuales de una estación: {'n': (metros, ms, etiqueta), 'q': (m³/s, ms, etiqueta)}"""
    h = saih("/api/ficha/procesarTablaValoresActuales?estacion=" + code).get("VALORES_ACTUALES") or ""
    niveles, caudales = [], []
    for fila in re.split(r"<tr>", h, flags=re.I)[1:]:
        g = lambda rx: (re.search(rx, fila).group(1).strip() if re.search(rx, fila) else "")
        desc = g(r"aria-label='Señal ([^']*)'").upper()
        val = g(r"aria-label='Valor ([^']*)'")
        fec = g(r"aria-label='Fecha ([^']*)'")
        tag = g(r"grafica-senal-([A-Z0-9]+)-") or desc
        m = re.match(r"^(-?[\d.,]+)\s*(.*)$", val)
        if not desc or not m:
            continue
        try:
            v = num(m.group(1))
        except ValueError:
            continue
        uni = m.group(2).lower()
        fm = re.search(r"(\d\d)/(\d\d)/(\d{4}) (\d\d):(\d\d)", fec)
        ms = None
        if fm:
            d, mo, y, hh, mi = map(int, fm.groups())
            ms = int(datetime.datetime(y, mo, d, hh, mi, tzinfo=MAD).timestamp() * 1000)
        if re.search(r"PORCENT|%|VOLUMEN|ENTRADA|APORTA|SALIDA|DESAG|DESEMB|TURBIN|ALIVI|PLUVI|PRECIP|TEMPER", desc):
            continue
        if "NIVEL" in desc:
            niveles.append((v, ms, tag, desc))
        elif "CAUDAL" in desc or "m3/s" in uni or "m³/s" in uni:
            caudales.append((v, ms, tag, desc))
    elige = lambda L: next((x for x in L if re.search(r"R[IÍ]O|ARGA", x[3])), L[0]) if L else None
    out = {}
    n, q = elige(niveles), elige(caudales)
    if n:
        out["n"] = n[:3]
    if q:
        out["q"] = q[:3]
    return out


def umbral(U, code, tag):
    """Umbrales oficiales (amarillo, naranja, rojo) del nivel de una estación (como umbralOf de la app)."""
    u = next((x for x in U if x.get("codigo") == tag), None)
    if not u:
        u = next((x for x in U if (x.get("codigo") or "")[:4] == code and "NRIO" in (x.get("codigo") or "")), None)
    if not u:
        return None
    t = []
    for k in ("col1", "col2", "col3"):
        try:
            t.append(float(u[k]) if u.get(k) is not None else None)
        except (TypeError, ValueError):
            t.append(None)
    return t if any(x is not None for x in t) else None


def nivel_aviso(v, umb, antes):
    """0 normal, 1 amarillo, 2 naranja, 3 rojo. Para BAJAR de un aviso hay que quedar un poco por debajo (MARGEN),
    así una estación que baila justo en el umbral no manda un aviso cada 10 minutos."""
    lv = 0
    for k in (3, 2, 1):
        u = umb[k - 1]
        if u is None:
            continue
        if k <= antes:
            u = u - max(0.05, abs(u) * MARGEN)
        if v >= u:
            lv = k; break
    return lv


MAD = datetime.timezone(datetime.timedelta(hours=1))
try:
    from zoneinfo import ZoneInfo
    MAD = ZoneInfo("Europe/Madrid")
except Exception:
    pass


# ---------------------------------------------------------------- Firebase (igual que lluvia_llega.py)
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
    firma = jwt.encode({"iss": sa["client_email"], "scope": "https://www.googleapis.com/auth/firebase.messaging",
                        "aud": sa["token_uri"], "iat": ahora, "exp": ahora + 3600}, sa["private_key"], algorithm="RS256")
    r = json.loads(pide(sa["token_uri"], datos=urllib.parse.urlencode(
        {"grant_type": "urn:ietf:params:oauth:grant-type:jwt-bearer", "assertion": firma}).encode(),
        cabeceras={"Content-Type": "application/x-www-form-urlencoded"}))
    fd = os.open(TOKEN, os.O_WRONLY | os.O_CREAT | os.O_TRUNC, 0o600)
    with os.fdopen(fd, "w") as f:
        json.dump({"token": r["access_token"], "exp": ahora + int(r.get("expires_in", 3600))}, f)
    return r["access_token"]


def envia(tok, rio, datos, ttl=3 * 3600):
    msg = {"message": {"topic": "rio_" + rio, "data": {k: str(v) for k, v in datos.items()},
                       "android": {"priority": "high", "ttl": "%ds" % ttl}}}
    try:
        pide("https://fcm.googleapis.com/v1/projects/%s/messages:send" % PROYECTO, intentos=2,
             datos=json.dumps(msg).encode(), cabeceras={"Authorization": "Bearer " + tok, "Content-Type": "application/json"})
        return True
    except Exception as e:
        apunta("no se pudo mandar a rio_%s: %s" % (rio, e))
        return False


def cola_iphone(avisos):
    """Deja los avisos en una cola: avisos_iphone.py los manda a los iPhone apuntados a cada río. Se guardan 3 horas."""
    try:
        try:
            C = json.load(open(COLA_IPHONE, encoding="utf-8"))
        except Exception:
            C = []
        C = [e for e in C if time.time() - e["t"] < 3 * 3600]
        C += [dict(id="%s-%d" % (rio, d["t"]), t=d["t"], rio=rio, titulo=d["titulo"], texto=d["texto"]) for rio, d in avisos]
        with open(COLA_IPHONE + ".tmp", "w", encoding="utf-8") as f:
            json.dump(C, f, ensure_ascii=False)
        os.replace(COLA_IPHONE + ".tmp", COLA_IPHONE)
    except Exception as e:
        apunta("no se pudo dejar el aviso para los iPhone: %s" % e)


# ---------------------------------------------------------------- una pasada
def carga_estado():
    try:
        return json.load(open(ESTADO, encoding="utf-8"))
    except Exception:
        return {}


def guarda_estado(E):
    os.makedirs(CASA, exist_ok=True)
    with open(ESTADO + ".tmp", "w", encoding="utf-8") as f:
        json.dump(E, f, ensure_ascii=False, separators=(",", ":"))
    os.replace(ESTADO + ".tmp", ESTADO)


def lecturas_saih(E, ahora):
    """[{id, rio, n, v_n, v_q, t, lv, umb}] de todas las estaciones del SAIH Ebro."""
    if not E.get("est") or E.get("estV") != LISTA_V or ahora - E.get("estT", 0) > ESTACIONES_DIAS * 86400e3:
        try:
            L = busca_estaciones()
            if L:
                E["est"], E["estT"], E["estV"] = L, ahora, LISTA_V
                apunta("lista de estaciones renovada: %d (%s)" % (len(L), ", ".join(
                    "%s %d" % (NOMBRE[r], sum(1 for s in L if s["rio"] == r)) for r in NOMBRE if r != "bidasoa")))
        except Exception as e:
            apunta("no se pudo renovar la lista de estaciones: %s" % e)
    if not E.get("umb") or ahora - E.get("umbT", 0) > UMBRALES_H * 3600e3:
        try:
            U = saih("/api/info/getTablaUmbrales")
            if isinstance(U, dict):
                U = next((v for v in U.values() if isinstance(v, list)), [])
            if U:
                E["umb"], E["umbT"] = U, ahora
        except Exception as e:
            apunta("no se pudieron leer los umbrales: %s" % e)
    U = E.get("umb") or []
    est = E.get("est") or []

    def una(s):
        try:
            return s, lee_ficha(s["c"])
        except Exception:
            return s, None

    out, fallos = [], 0
    with concurrent.futures.ThreadPoolExecutor(4) as ex:
        for s, f in ex.map(una, est):
            if not f:
                fallos += 1; continue
            n, q = f.get("n"), f.get("q")
            t = max([x[1] or 0 for x in (n, q) if x] or [0])
            out.append(dict(id=s["c"], rio=s["rio"], n=s["n"], v_n=n[0] if n else None, v_q=q[0] if q else None, t=t,
                            umb=umbral(U, s["c"], n[2]) if n else None))
    if fallos:
        apunta("%d de %d estaciones del SAIH sin respuesta" % (fallos, len(est)))
    return out


def norte_casa():
    """Lee desde casa la web del Gobierno de Navarra y publica norte.json para la app y la web. None si no se puede."""
    try:
        import contextlib, io
        import rios_norte as rn                                        # tools/rios_norte.py, copiado a esta carpeta
        if not hasattr(rn, "_get"):
            rn._get = rn.get
            rn.get = lambda u, t=60: rn._get(u, min(t, 30))            # sin esperas largas: la pasada tiene 5 minutos
        with contextlib.redirect_stdout(io.StringIO()):
            J = rn.lee()
        if not J:
            apunta("ríos del norte: la web del Gobierno de Navarra no contesta"); return None
    except Exception as e:
        apunta("ríos del norte: no se pudo leer desde casa (%s)" % e); return None
    try:
        os.makedirs(os.path.dirname(NORTE_PUB), exist_ok=True)
        with open(NORTE_PUB + ".tmp", "w", encoding="utf-8") as f:
            json.dump(J, f, ensure_ascii=False, separators=(",", ":"))
        os.replace(NORTE_PUB + ".tmp", NORTE_PUB)
    except Exception as e:
        apunta("ríos del norte: no se pudo guardar norte.json (%s)" % e)
    return J


def lecturas_norte(ahora):
    """Las estaciones del Bidasoa, Baztan y Urumea: leídas desde casa y, si no se puede, de la rama rios-norte."""
    J = norte_casa()
    try:
        if J is None:
            J = json.loads(pide(NORTE + "?t=%d" % (ahora // 60000)).decode("utf-8"))
    except Exception as e:
        apunta("ríos del norte: no se pudo leer norte.json (%s)" % e); return []
    if ahora - J.get("t", 0) > NORTE_VIEJO_MIN * 60e3:
        apunta("ríos del norte: norte.json tiene %d min, no se usa" % ((ahora - J.get("t", 0)) // 60000)); return []
    out = []
    for e in J.get("est") or []:
        st = e.get("estado") or ""
        if re.search(r"fuera de servicio|aver", st, re.I):
            continue
        lv = 3 if re.search(r"alerta", st, re.I) and not re.search(r"pre", st, re.I) else \
            1 if re.search(r"prealerta|aviso|precauci", st, re.I) else 0 if st else None   # None: no se ha podido leer el estado
        out.append(dict(id="N-" + e["id"], rio="bidasoa", n=e.get("n") or e["id"], v_n=e.get("nv"), v_q=e.get("q"),
                        t=e.get("h") or 0, oficial=lv, estado=st))
    return out


def subida(hist, ahora, v_n, v_q):
    """(metros, m³/s) que ha subido en la última hora, comparando con la lectura más cercana a hace 60 minutos."""
    ref = None
    for h in hist:
        edad = ahora - h[0]
        if 50 * 60e3 <= edad <= 80 * 60e3 and (ref is None or abs(edad - 3600e3) < abs(ahora - ref[0] - 3600e3)):
            ref = h
    if not ref:
        return None, None
    dn = v_n - ref[1] if es_num(v_n) and es_num(ref[1]) else None
    dq = v_q - ref[2] if es_num(v_q) and es_num(ref[2]) else None
    rq = ref[2] if es_num(ref[2]) else None
    return dn, (dq, rq)


def pasada():
    ahora = int(time.time() * 1000)
    E = carga_estado()
    primera = "st" not in E
    S = E.setdefault("st", {})
    L = lecturas_saih(E, ahora) + lecturas_norte(ahora)
    if not L:
        apunta("sin datos de ningún río: no se hace nada")
        guarda_estado(E)
        return
    eventos = {}        # río → [(gravedad, orden, texto)]
    resumen = {}
    for x in L:
        k = x["id"]
        s = S.setdefault(k, {"lv": 0, "h": [], "sub": 0})
        if not x["t"] or ahora - x["t"] > DATO_VIEJO_H * 3600e3:
            continue                                                   # estación parada: no cambia nada
        v_n, v_q = x["v_n"], x["v_q"]
        antes = s.get("lv", 0)
        if "oficial" in x:
            lv = antes if x["oficial"] is None else x["oficial"]       # sin estado, se queda como estaba (no dar por normal)
        elif x.get("umb") and es_num(v_n):
            lv = nivel_aviso(v_n, x["umb"], antes)
        else:
            lv = 0
        lugar = sitio(x["n"])
        dato = (f2(v_n) + " m") if es_num(v_n) else (f2(v_q, 1) + " m³/s") if es_num(v_q) else ""
        ev = eventos.setdefault(x["rio"], [])
        if lv > antes:
            if "oficial" in x:
                txt = "%s %s: %s%s" % (COLOR[lv], lugar, x["estado"].lower() or AVISO[lv], " (" + dato + ")" if dato else "")
            else:
                txt = "%s %s: %s (%s)" % (COLOR[lv], lugar, AVISO[lv], dato)
            ev.append((lv, 0, txt, lugar, lv))
        elif lv == 0 and antes > 0:
            ev.append((0, 2, "🟢 %s: vuelve a la normalidad%s" % (lugar, " (" + dato + ")" if dato else ""), lugar, 0))
        # 📈 sube rápido (no si ya ha saltado un aviso de color en esta estación ahora mismo)
        dn, dq = subida(s.get("h", []), ahora, v_n, v_q)
        rapido = None
        if dn is not None and dn >= SUBIDA_M:
            rapido = "+%s m en una hora (ahora %s m)" % (f2(dn), f2(v_n))
        elif dn is None and dq and dq[0] is not None and dq[1] is not None \
                and dq[0] >= SUBIDA_Q_MIN and dq[0] >= SUBIDA_Q_PCT * max(dq[1], 1):
            rapido = "+%s m³/s en una hora (ahora %s m³/s)" % (f2(dq[0], 0), f2(v_q, 0))
        if rapido and lv <= antes and ahora - s.get("sub", 0) > SUBIDA_REPITE_H * 3600e3:
            ev.append((max(lv, 0.5), 1, "📈 %s: sube rápido, %s" % (lugar, rapido), lugar, None))
            s["sub"] = ahora
        s["lv"] = lv
        s["h"] = [h for h in s.get("h", []) if ahora - h[0] < 3 * 3600e3] + [[x["t"], v_n, v_q]]
        s["h"] = [h for i, h in enumerate(s["h"]) if i == 0 or h[0] != s["h"][i - 1][0]]   # sin repetir la misma hora
        resumen[k] = dict(r=x["rio"], n=x["n"], lv=lv, v=v_n if es_num(v_n) else v_q, u="m" if es_num(v_n) else "m3/s", t=x["t"],
                          q=v_q if es_num(v_q) else None)     # el caudal, para las crónicas (22 dic. 2026)

    # resumen público (la app lo usa para saber que el servidor vigila)
    os.makedirs(os.path.dirname(PUBLICO), exist_ok=True)
    with open(PUBLICO + ".tmp", "w", encoding="utf-8") as f:
        json.dump({"gen": ahora // 1000, "est": resumen, "fuente": "SAIH Ebro (CHE) y Gobierno de Navarra"}, f,
                  ensure_ascii=False, separators=(",", ":"))
    os.replace(PUBLICO + ".tmp", PUBLICO)

    avisos = []
    for rio, ev in eventos.items():
        if not ev:
            continue
        ev.sort(key=lambda e: (-e[0], e[1]))
        g, _, primero, lugar, lv = ev[0]
        nom = NOMBRE[rio]
        if lv in (1, 2, 3):
            tit = "%s %s en %s: %s" % (COLOR[lv], nom, lugar, AVISO[lv])
        elif lv == 0 and all(e[4] == 0 for e in ev):
            tit = "🟢 El %s vuelve a la normalidad en %s" % (nom, lugar if len(ev) == 1 else "%d sitios" % len(ev))
        else:
            tit = "📈 El %s sube rápido en %s" % (nom, lugar)
        if len(ev) > 1:
            tit += " (y %d sitio%s más)" % (len(ev) - 1, "s" if len(ev) > 2 else "")
        txt = "\n".join(e[2] for e in ev[:8])
        if len(ev) > 8:
            txt += "\n…y %d más" % (len(ev) - 8)
        if g > 0:
            txt += "\nAnte el riesgo, haz caso siempre a los avisos oficiales (112)."
        avisos.append((rio, {"tema": "rio", "rio": rio, "titulo": tit, "texto": txt, "tab": "caudal",
                             "g": int(g if g >= 1 else (1 if g else 0)), "t": ahora // 1000}))

    if primera:
        apunta("primera pasada: %d estaciones apuntadas, sin mandar avisos" % len(resumen))
        guarda_estado(E)
        return
    if avisos:
        for rio, d in avisos:
            apunta("%s %s · %s" % ("(sin enviar)" if SIN_ENVIAR else "→ rio_" + rio, d["titulo"], d["texto"].replace("\n", " | ")))
        if not SIN_ENVIAR:
            cola_iphone(avisos)
            try:
                tok = token_fcm()
                ok = sum(envia(tok, rio, d) for rio, d in avisos)
                apunta("avisos mandados: %d de %d" % (ok, len(avisos)))
            except Exception as e:
                apunta("no se pudieron mandar los avisos: %s" % e)
    else:
        print("sin novedades en %d estaciones" % len(resumen))
    if not SIN_ENVIAR:
        guarda_estado(E)


def ver_estaciones():
    E = carga_estado()
    ahora = int(time.time() * 1000)
    L = lecturas_saih(E, ahora) + lecturas_norte(ahora)
    guarda_estado(E)
    for rio in NOMBRE:
        print("\n== %s ==" % NOMBRE[rio])
        for x in L:
            if x["rio"] != rio:
                continue
            u = x.get("umb")
            print("  %-6s %-34s nivel %-8s caudal %-8s %s" % (
                x["id"], x["n"][:34], f2(x["v_n"]) + " m" if es_num(x["v_n"]) else "-",
                f2(x["v_q"], 1) if es_num(x["v_q"]) else "-",
                ("umbrales " + " / ".join(f2(v) if v is not None else "-" for v in u)) if u else
                ("estado: " + x["estado"]) if "estado" in x else "sin umbrales oficiales (solo «sube rápido»)"))


def prueba(rio):
    if rio not in NOMBRE:
        sys.exit("Río desconocido. Elige uno de: " + ", ".join(NOMBRE))
    d = {"tema": "rio", "rio": rio, "titulo": "🔔 Prueba: avisos del %s" % NOMBRE[rio],
         "texto": "Así te llegarán los avisos de crecida del %s." % NOMBRE[rio], "tab": "caudal", "g": 1,
         "t": int(time.time()), "prueba": 1}
    print("mandado" if envia(token_fcm(), rio, d, ttl=600) else "no se pudo mandar")


if __name__ == "__main__":
    os.makedirs(CASA, exist_ok=True)
    if "--estaciones" in sys.argv:
        ver_estaciones()
    elif "--prueba" in sys.argv:
        prueba(sys.argv[sys.argv.index("--prueba") + 1] if len(sys.argv) > sys.argv.index("--prueba") + 1 else "")
    else:
        pasada()
