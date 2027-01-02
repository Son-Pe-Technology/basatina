#!/usr/bin/env python3
"""📱 Los demás avisos para los iPhone (26 dic. 2026, Pedro: «vamos a llevar todo lo posible»).

La lluvia ya llegaba a los iPhone (lluvia_llega.py). Este programa manda el resto a quien use BasatiNA desde la web
(iPhone con el icono en la pantalla de inicio, y también navegadores). Corre en el mini PC HP cada 5 minutos
(avisos-iphone.timer). En cada pasada:
 1. Pone al día la lista de móviles apuntados (Firestore «pushavisos»; la escribe web/avisos-iphone.js). Solo pide los
    que han cambiado; la lista entera, una vez al día. Así casi no gasta lecturas de Firestore.
 2. 🌊 Crecidas: manda lo que ha dejado rios_avisos.py en ~/rios/cola_iphone.json, a quien tenga marcado ese río.
 3. 🔎 Desaparecidos y 📢 avisos de BasatiNA: los deja tools/push.py (GitHub) en Firestore «cola_push».
 4. 💨 Viento: rachas de la próxima hora en los 29 pueblos de «El tiempo» (el archivo que ya prepara tiempo-casa.yml).
    No gasta ni una consulta a Open-Meteo. En Android se mira en más puntos y cada 15 minutos; aquí es algo más grueso.
 5. 🥶 Helada, 🥵 calor y UV, 🌫️ niebla: una vez al día, a la hora que eligió cada uno, con Open-Meteo.
Los textos y los límites son los mismos que los de Android (RiverJob.java).

Usa las funciones de lluvia_llega.py (firma y cifrado de los avisos, token de Google), que está en ~/radar.
Uso:
  python3 avisos_iphone.py                    una pasada normal
  python3 avisos_iphone.py --sin-enviar       lo mismo, sin mandar ni apuntar nada
  python3 avisos_iphone.py --prueba CODIGO    manda un aviso de prueba al móvil con ese código (sale en Ajustes)
"""
import concurrent.futures, datetime, json, math, os, sys, time, urllib.error, urllib.parse, urllib.request

for _d in (os.path.expanduser("~/radar"), os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "radar")):
    if os.path.exists(os.path.join(_d, "lluvia_llega.py")):
        sys.path.insert(0, _d); break
import lluvia_llega as LL

try:
    from zoneinfo import ZoneInfo
    MAD = ZoneInfo("Europe/Madrid")
except Exception:
    MAD = None

CASA = os.path.expanduser("~/avisos")
ESTADO = os.path.join(CASA, "estado.json")
MOVILES = os.path.join(CASA, "moviles.json")           # copia de los móviles apuntados (solo la lee este usuario)
COLA_RIOS = os.path.expanduser("~/rios/cola_iphone.json")
PUBLICO = "/datos/radar/publico/avisos_iphone.json"    # la web solo enseña los avisos si esto está al día
PUEBLOS = ("https://raw.githubusercontent.com/Son-Pe-Technology/basatina/tiempo-casa/pueblos.json",
           "/datos/radar/publico/pueblos.json")
RIOS = ("arga", "irati", "aragon", "ega", "ebro", "bidasoa")
TEMAS = ("desaparecidos", "avisos")
RUMBO = ["norte", "nordeste", "este", "sudeste", "sur", "sudoeste", "oeste", "noroeste"]
EVENTO_MAX_S = 3 * 3600        # un aviso de hace más de 3 horas ya no se manda
REINTENTOS_S = 45 * 60         # si Apple falla, se reintenta durante 45 minutos
PUEBLOS_VIEJO_S = 3 * 3600     # el tiempo de los pueblos de hace más de 3 horas no vale para avisar de viento
PUEBLO_LEJOS_KM = 30           # si el pueblo más cercano está más lejos, no se avisa de viento (fuera de Navarra)

SIN_ENVIAR = "--sin-enviar" in sys.argv


def apunta(t):
    linea = datetime.datetime.now().strftime("%Y-%m-%d %H:%M:%S") + "  avisos_iphone: " + t
    print(linea)
    if SIN_ENVIAR:
        return
    try:
        with open(LL.REGISTRO, "a", encoding="utf-8") as f:
            f.write(linea + "\n")
    except OSError:
        pass


def lee(ruta, si_no):
    try:
        with open(ruta, encoding="utf-8") as f:
            return json.load(f)
    except Exception:
        return si_no


def guarda(ruta, J, modo=0o600):
    os.makedirs(os.path.dirname(ruta), exist_ok=True)
    fd = os.open(ruta + ".tmp", os.O_WRONLY | os.O_CREAT | os.O_TRUNC, modo)
    with os.fdopen(fd, "w", encoding="utf-8") as f:
        json.dump(J, f, ensure_ascii=False, separators=(",", ":"))
    os.replace(ruta + ".tmp", ruta)


# ---------------------------------------------------------------- Firestore
def fs_pide(tok, q):
    r = json.loads(LL.pide(LL.FS + ":runQuery", intentos=2, datos=json.dumps({"structuredQuery": q}).encode(),
                           cabeceras={"Authorization": "Bearer " + tok, "Content-Type": "application/json"}))
    out = []
    for x in r:
        d = x.get("document")
        if d:
            b = {k: LL._fs_valor(v) for k, v in d.get("fields", {}).items()}
            b["id"] = d["name"].rsplit("/", 1)[1]
            out.append(b)
    return out


def fs_desde(tok, col, ms):
    return fs_pide(tok, {"from": [{"collectionId": col}], "where": {"fieldFilter": {
        "field": {"fieldPath": "t"}, "op": "GREATER_THAN", "value": {"integerValue": str(int(ms))}}}})


def fs_borra(tok, col, id_):
    try:
        req = urllib.request.Request("%s/%s/%s" % (LL.FS, col, urllib.parse.quote(id_)), method="DELETE",
                                     headers=dict(LL.UA, Authorization="Bearer " + tok))
        urllib.request.urlopen(req, timeout=20).read()
        return True
    except Exception as e:
        apunta("no se pudo borrar %s/%s…: %s" % (col, id_[:6], e))
        return False


# ---------------------------------------------------------------- los ajustes de cada móvil
def entre(v, a, b, d):
    try:
        v = float(v)
        return max(a, min(b, v)) if v == v else d
    except (TypeError, ValueError):
        return d


def ajustes(b):
    """Lee los ajustes que manda la web, sin fiarse: todo entre sus límites. None si no valen."""
    try:
        c = json.loads(b["cfg"])
        if not isinstance(c, dict):
            return None
    except Exception:
        return None
    o = {"rios": [r for r in RIOS if r in (c.get("rios") or [])], "temas": [t for t in TEMAS if t in (c.get("temas") or [])]}
    if isinstance(b.get("la"), (int, float)) and isinstance(b.get("lo"), (int, float)):
        v, h, k, n = (c.get(x) if isinstance(c.get(x), dict) else None for x in ("viento", "helada", "calor", "niebla"))
        if v:
            sil = v.get("sil")
            o["viento"] = {"kmh": int(entre(v.get("kmh"), 30, 150, 60)), "r": int(entre(v.get("r"), 0, 50, 10)),
                           "sil": sil if isinstance(sil, list) and len(sil) == 2 else None}
        if h:
            o["helada"] = {"t": entre(h.get("t"), -20, 10, 0), "h": int(entre(h.get("h"), 0, 21, 20))}
        if k:
            o["calor"] = {"t": entre(k.get("t"), 20, 50, 35), "uv": k.get("uv") is not False, "h": int(entre(k.get("h"), 0, 21, 9))}
        if n:
            o["niebla"] = {"m": entre(n.get("m"), 50, 2000, 500), "h": int(entre(n.get("h"), 0, 21, 7))}
    return o


def moviles(tok, E, ahora):
    """{id: móvil}. Solo pide a Firestore los que han cambiado; una vez al día, la lista entera."""
    J = lee(MOVILES, {})
    M = J.get("m", {})
    todo = ahora - J.get("todo", 0) > 86400
    L = fs_pide(tok, {"from": [{"collectionId": "pushavisos"}]}) if todo else \
        fs_desde(tok, "pushavisos", (J.get("t", 0) - 15 * 60) * 1000)
    if todo:
        M = {}
    for b in L:
        if not b.get("on", True):                 # se ha dado de baja: se borra todo lo suyo
            M.pop(b["id"], None)
            if not SIN_ENVIAR:
                fs_borra(tok, "pushavisos", b["id"])
            continue
        if b.get("ep") and b.get("k") and b.get("a") and b.get("cfg"):
            M[b["id"]] = {k: b.get(k) for k in ("id", "ep", "k", "a", "la", "lo", "s", "cfg")}
    J = {"t": int(ahora), "todo": int(ahora) if todo else J.get("todo", 0), "m": M}
    if not SIN_ENVIAR:
        guarda(MOVILES, J)
    return J


# ---------------------------------------------------------------- mandar
def manda(lista, tok, J):
    """lista: [(móvil, datos, ttl)]. Devuelve los que no se han podido entregar y merece la pena reintentar."""
    if not lista:
        return []
    if SIN_ENVIAR:
        for b, d, _ in lista:
            apunta("(sin enviar) %s… %s | %s" % (b["id"][:6], d["t"], d["b"].replace("\n", " / ")))
        return []
    llave, pub = LL.vapid_clave()

    def uno(x):
        try:
            return LL.wp_envia(llave, pub, x[0], x[1], x[2])
        except Exception:
            return -1                             # datos del buzón estropeados
    with concurrent.futures.ThreadPoolExecutor(8) as ex:
        codigos = list(ex.map(uno, lista))
    ok, mal, fuera = 0, [], set()
    for x, c in zip(lista, codigos):
        if 200 <= c < 300:
            ok += 1
        elif c in (404, 410, -1):
            fuera.add(x[0]["id"])
        elif c == 0 or c == 429 or c >= 500:
            mal.append(x)
        else:
            apunta("aviso no entregado (código %s, %s)" % (c, urllib.parse.urlsplit(x[0]["ep"]).netloc))
    for i in fuera:
        J["m"].pop(i, None)
        fs_borra(tok, "pushavisos", i)
        apunta("buzón caducado, borrado (%s…)" % i[:6])
    if fuera:
        guarda(MOVILES, J)
    apunta("avisos mandados: %d de %d" % (ok, len(lista)))
    return mal


def datos(t, b, tag, tab, g=1):
    return {"t": t[:120], "b": b[:900], "tag": tag, "url": "/?ver=" + tab if tab else "/"}


# ---------------------------------------------------------------- crecidas, desaparecidos y avisos generales
def eventos(tok, ahora):
    """Lo que hay que repartir: [{id, t, clase, valor, datos}]"""
    out = []
    for e in lee(COLA_RIOS, []):
        out.append({"id": "r" + str(e["id"]), "t": e["t"], "clase": "rios", "valor": e["rio"],
                    "datos": datos(e["titulo"], e["texto"], "rio-" + e["rio"], "caudal")})
    for e in fs_desde(tok, "cola_push", (ahora - EVENTO_MAX_S) * 1000):
        if e.get("tema") in TEMAS:
            tab = e.get("tab") or ""
            out.append({"id": "g" + e["id"], "t": e["t"] / 1000, "clase": "temas", "valor": e["tema"],
                        "datos": datos(e.get("titulo") or "BasatiNA", e.get("texto") or "", e["tema"] + "-" + e["id"][:8],
                                       tab if tab.replace("-", "").replace("_", "").isalnum() else "")})
    return [e for e in out if ahora - e["t"] < EVENTO_MAX_S]


def reparte_eventos(tok, E, J, ahora):
    hechos = E.setdefault("ev", {})                # id del aviso → {t: cuándo, p: [móviles pendientes de reintento]}
    for i in [i for i, v in hechos.items() if ahora - v["t"] > 2 * EVENTO_MAX_S]:
        hechos.pop(i)
    for e in sorted(eventos(tok, ahora), key=lambda e: e["t"]):
        h = hechos.get(e["id"])
        if h and (not h.get("p") or ahora - h["t"] > REINTENTOS_S):
            continue
        destino = [b for b in J["m"].values() if (b["id"] in h["p"] if h else e["valor"] in (ajustes(b) or {}).get(e["clase"], []))]
        mal = manda([(b, e["datos"], EVENTO_MAX_S) for b in destino], tok, J)
        hechos[e["id"]] = {"t": h["t"] if h else ahora, "p": [x[0]["id"] for x in mal]}
        if not SIN_ENVIAR:
            guarda(ESTADO, E)                      # se apunta tras cada aviso: si algo se corta, no se repite


# ---------------------------------------------------------------- 💨 viento
def tiempo_pueblos(ahora):
    for u in PUEBLOS:
        try:
            J = json.loads(LL.pide(u + "?t=%d" % (ahora // 300), intentos=1)) if u.startswith("http") else lee(u, {})
            for k, v in J["por"].items():
                r = v["r"]
                if "wind_gusts_10m" in (r[0].get("hourly") or {}) and ahora - v["gen"] < PUEBLOS_VIEJO_S:
                    return [(p[0], p[1], x["hourly"]) for p, x in zip(J["pts"], r)]
        except Exception:
            continue
    return None


def km(a, b, c, d):
    return math.hypot((c - a) * 111.32, (d - b) * 111.32 * math.cos(math.radians(a)))


def hora_txt(ts):
    return datetime.datetime.fromtimestamp(ts, MAD).strftime("%Y-%m-%dT%H:00")


def viento(b, v, P, e, ahora):
    """Aviso de viento de un móvil o None. «e» es lo que se recuerda de él ({max, t})."""
    la, lo, sitio = b["la"], b["lo"], b.get("s") or "tu zona"
    cerca = sorted((km(la, lo, p[0], p[1]), i) for i, p in enumerate(P))
    if not cerca or cerca[0][0] > PUEBLO_LEJOS_KM:
        return None
    usar = [cerca[0]] + [c for c in cerca[1:] if c[0] <= v["r"]]
    horas = {hora_txt(ahora), hora_txt(ahora + 3600)}
    mejor = None
    for d, i in usar:
        H = P[i][2]
        for j, t in enumerate(H["time"]):
            g = H["wind_gusts_10m"][j] if t in horas else None
            if g is not None and (mejor is None or g > mejor[0]):
                mejor = (g, H["wind_speed_10m"][j] or 0, H["wind_direction_10m"][j] or 0, d, i)
    if not mejor:
        return None
    g, med, dire, d, i = mejor
    antes = e.get("max", 0)
    if g < v["kmh"]:
        if ahora - e.get("t", 0) > 3600:
            e["max"] = 0
        return None
    if LL.en_silencio(v["sil"]):
        return None
    if antes > 0 and g < antes + 20 and ahora - e.get("t", 0) < 3 * 3600:
        return None
    e.update(max=int(g), t=int(ahora))
    fuerza = "Rachas muy fuertes" if g >= 100 else "Rachas fuertes" if g >= 70 else "Rachas de viento"
    if d <= max(2, cerca[0][0]):                   # el pueblo más cercano: vale como «donde estás»
        donde = "en " + sitio
    else:
        ang = math.degrees(math.atan2((P[i][1] - lo) * math.cos(math.radians(la)), P[i][0] - la)) % 360
        donde = "a %.0f km al %s de %s" % (d, RUMBO[round(ang / 45) % 8], sitio)
    zona = "solo " + sitio if v["r"] == 0 else "%d km alrededor de %s" % (v["r"], sitio)
    return datos("💨 %s de %.0f km/h%s %s" % (fuerza, g, " (va a más)" if antes > 0 else "", donde),
                 "Previsión para la próxima hora: viento del %s de unos %.0f km/h con rachas de hasta %.0f km/h. Tu mínimo: %d km/h. "
                 "Zona vigilada: %s." % (RUMBO[round((dire % 360) / 45) % 8], med, g, v["kmh"], zona), "viento", "tiempo")


# ---------------------------------------------------------------- 🥶 helada · 🥵 calor · 🌫️ niebla
def redondo(x):
    return ("%.0f" % (round(x) + 0.0)).replace("-0", "0") if round(x) == 0 else "%.0f" % x


def toca(a, e, clave, hora, hoy):
    return bool(a) and a["h"] <= hora < a["h"] + 3 and e.get(clave) != hoy


def om(puntos):
    """Previsión de Open-Meteo para una lista de puntos (de 40 en 40)."""
    out = {}
    for n in range(0, len(puntos), 40):
        L = puntos[n:n + 40]
        u = "https://api.open-meteo.com/v1/forecast?" + urllib.parse.urlencode({
            "latitude": ",".join("%.2f" % p[0] for p in L), "longitude": ",".join("%.2f" % p[1] for p in L),
            "hourly": "temperature_2m,visibility", "daily": "temperature_2m_max,uv_index_max", "forecast_days": 2,
            "timezone": "Europe/Madrid"}, safe=",")
        try:
            r = json.loads(LL.pide(u, intentos=2))
            r = r if isinstance(r, list) else [r]
            if len(r) == len(L):
                out.update(zip(L, r))
        except Exception as e:
            apunta("Open-Meteo no contesta (%s): se vuelve a probar en 5 minutos" % type(e).__name__)
    return out


def helada(b, a, O, ahora):
    d = datetime.datetime.fromtimestamp(ahora, MAD)
    hasta = (d + datetime.timedelta(days=1)).strftime("%Y-%m-%dT11:00")
    L = [(v, t) for t, v in zip(O["hourly"]["time"], O["hourly"]["temperature_2m"]) if v is not None and hora_txt(ahora) <= t <= hasta]
    if not L or min(L)[0] > a["t"]:
        return None
    v, t = min(L)
    return datos("🥶 Helada esta noche en %s: hasta %s °C" % (b.get("s") or "tu zona", redondo(v)),
                 "La temperatura más baja será de unos %s °C hacia las %s. Protege las plantas y las tuberías, y cuidado con el hielo "
                 "en la carretera por la mañana. Tu aviso: %g °C o menos." % (redondo(v), t[11:16], a["t"]), "helada", "tiempo")


def calor(b, a, O, ahora):
    tmax = O["daily"]["temperature_2m_max"][0]
    uv = O["daily"]["uv_index_max"][0] or 0
    c, u = tmax is not None and tmax >= a["t"], a["uv"] and uv >= 8
    if not c and not u:
        return None
    s = b.get("s") or "tu zona"
    txt = ("Máxima de unos %.0f °C. Bebe agua, evita el sol de las horas centrales y no dejes a nadie (ni mascotas) dentro del "
           "coche. " % tmax if c else "") + ("Índice UV de %.0f (%s): protector solar, gorra y gafas." %
                                           (uv, "extremo" if uv >= 11 else "muy alto") if uv >= 8 else "")
    return datos("🥵 Calor fuerte hoy en %s: hasta %.0f °C" % (s, tmax) if c else "☀️ Índice UV muy alto hoy en %s: %.0f" % (s, uv),
                 txt.strip(), "calor", "tiempo")


def niebla(b, a, O, ahora):
    L = [(v, t) for t, v in zip(O["hourly"]["time"], O["hourly"]["visibility"])
         if v is not None and hora_txt(ahora) <= t <= hora_txt(ahora + 3 * 3600)]
    if not L or min(L)[0] >= a["m"]:
        return None
    v, fin = min(L)[0], max(t for x, t in L if x < a["m"])[11:16]
    vis = "%.0f m" % max(50, round(v / 50) * 50) if v < 1000 else ("%.1f km" % (v / 1000)).replace(".", ",")
    return datos("🌫️ Niebla en %s: visibilidad de unos %s" % (b.get("s") or "tu zona", vis),
                 "Previsión para las próximas 3 horas (al menos hasta las %s). Si coges el coche: luces de cruce o antiniebla, más "
                 "distancia y menos velocidad." % fin, "niebla", "tiempo")


def reparte_tiempo(tok, E, J, ahora):
    S = E.setdefault("mv", {})                     # lo que se recuerda de cada móvil
    for i in [i for i in S if i not in J["m"]]:
        S.pop(i)
    A = [(b, a) for b in J["m"].values() for a in [ajustes(b)] if a]
    lista = []
    con_viento = [(b, a["viento"]) for b, a in A if a.get("viento")]
    if con_viento and (SIN_ENVIAR or ahora - E.get("vt", 0) >= 14 * 60):
        P = tiempo_pueblos(ahora)
        if P:
            E["vt"] = int(ahora)
            for b, v in con_viento:
                d = viento(b, v, P, S.setdefault(b["id"], {}).setdefault("v", {}), ahora)
                if d:
                    lista.append((b, d, 3600))
        else:
            apunta("sin datos frescos de los pueblos: no se mira el viento")
    d = datetime.datetime.fromtimestamp(ahora, MAD)
    hoy, mirar = d.strftime("%Y-%m-%d"), []
    for b, a in A:
        for clave, fn in (("helada", helada), ("calor", calor), ("niebla", niebla)):
            if toca(a.get(clave), S.setdefault(b["id"], {}), clave, d.hour, hoy):
                mirar.append((b, a[clave], clave, fn))
    if mirar:
        pt = lambda b: (round(b["la"], 2), round(b["lo"], 2))
        O = om(sorted({pt(b) for b, _, _, _ in mirar}))
        for b, a, clave, fn in mirar:
            if pt(b) not in O:
                continue                           # sin datos: no se da por mirado, se prueba en la siguiente pasada
            S[b["id"]][clave] = hoy
            try:
                x = fn(b, a, O[pt(b)], ahora)
            except Exception as e:
                apunta("%s: no se pudo calcular (%s)" % (clave, e)); continue
            if x:
                lista.append((b, x, 3 * 3600))
    if not SIN_ENVIAR:
        guarda(ESTADO, E)
    mal = manda(lista, tok, J)
    if mal:
        time.sleep(20)
        manda(mal, tok, J)


# ---------------------------------------------------------------- una pasada
def pasada():
    ahora = time.time()
    E = lee(ESTADO, None)
    primera = E is None
    E = E or {}
    tok = LL.token_fcm()
    J = moviles(tok, E, ahora)
    if primera:                                    # al instalarlo no se manda lo que ya había en las colas
        E["ev"] = {e["id"]: {"t": ahora, "p": []} for e in eventos(tok, ahora)}
        apunta("primera pasada: listo, %d móviles apuntados" % len(J["m"]))
    else:
        reparte_eventos(tok, E, J, ahora)
    reparte_tiempo(tok, E, J, ahora)
    if SIN_ENVIAR:
        print("%d móviles apuntados" % len(J["m"])); return
    guarda(ESTADO, E)
    LL.vapid_clave()
    guarda(PUBLICO, {"gen": int(ahora), "v": 1}, 0o644)
    if time.localtime().tm_hour == 4 and time.localtime().tm_min < 5:      # limpieza de la cola de GitHub
        for e in fs_pide(tok, {"from": [{"collectionId": "cola_push"}]}):
            if ahora * 1000 - (e.get("t") or 0) > 86400e3:
                fs_borra(tok, "cola_push", e["id"])


def prueba(codigo):
    tok = LL.token_fcm()
    J = moviles(tok, {}, time.time())
    L = [b for b in J["m"].values() if b["id"].upper().startswith(codigo.upper()) and len(codigo) >= 6]
    if not L:
        sys.exit("No hay ningún móvil con ese código. Mira que tenga marcado algún aviso en Ajustes.")
    manda([(b, datos("🔔 Prueba de BasatiNA", "Este aviso ha salido del servidor de casa. ¡Funciona!", "prueba", ""), 600) for b in L], tok, J)


if __name__ == "__main__":
    if "--prueba" in sys.argv:
        prueba(sys.argv[-1])
    else:
        pasada()
