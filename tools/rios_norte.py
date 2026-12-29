"""🌊 Ríos del norte (vertiente cantábrica): Bidasoa (con el Baztan y sus afluentes) y Urumea.
28 nov. 2026, lo pidió Pedro: «no tenemos nada del río Bidasoa».

El SAIH Ebro (de donde salen los demás ríos de la app) no llega aquí: estos ríos van al Cantábrico.
Los datos son de la red del Gobierno de Navarra:
  · Datos abiertos «Sistema Automático de Información Hidrológica (SAIH)»: datos de cada 10 minutos de las
    últimas 24 horas (caudal y nivel). CC BY 4.0. https://datosabiertos.navarra.es
  · «El agua en Navarra» (ficha de cada estación): estado de la estación y, para Legasa (que no sale en los
    datos abiertos), el último caudal y nivel.
Lo ejecuta GitHub Actions cada 10 minutos (.github/workflows/rios-norte.yml) y lo publica en la rama «rios-norte»
(norte.json, un solo commit que se sustituye cada vez, para no llenar el repositorio). La app lo lee con web/rios-norte.js.
"""
import datetime, html, json, math, os, re, urllib.request
from zoneinfo import ZoneInfo

UA = {"User-Agent": "BasatiNA/6.0 (+https://github.com/Son-Pe-Technology/basatina)"}
DUMP = "https://datosabiertos.navarra.es/es/datastore/dump/c736f9a3-3efc-4b89-9d31-ef859607bc27?format=json"
FICHA = "https://administracionelectronica.navarra.es/aguaEnNavarra/ctadatosestacion.aspx?IDEstacion=%d"
MAD = ZoneInfo("Europe/Madrid")

# de arriba abajo. saih = código en los datos abiertos (None: no sale), web = IDEstacion de «El agua en Navarra»
EST = [
    dict(id="erratzu", saih="014", web=109, n="Baztan en Erratzu", rio="Baztan", mun="Baztan", tipo="rio", utm=(625396, 4781989)),
    dict(id="oharriz", saih="009", web=40, n="Baztan en Oharriz (Elizondo)", rio="Baztan", mun="Baztan", tipo="rio", utm=(617359, 4777685)),
    dict(id="mugaire", saih="016", web=111, n="Regata Zeberia en Mugaire", rio="Zeberia", mun="Bertizarana", tipo="afl", utm=(613294, 4776576)),
    dict(id="legasa", saih=None, web=123, n="Bidasoa en Legasa", rio="Bidasoa", mun="Bertizarana", tipo="rio", utm=(609901, 4776281)),
    dict(id="elgorriaga", saih="008", web=41, n="Ezkurra en Elgorriaga", rio="Ezkurra", mun="Elgorriaga", tipo="afl", utm=(606365, 4776422)),
    dict(id="goizueta", saih="017", web=113, n="Urumea en Goizueta", rio="Urumea", mun="Goizueta", tipo="otro", utm=(592258, 4780428)),
]


def get(u, t=60):
    with urllib.request.urlopen(urllib.request.Request(u, headers=UA), timeout=t) as r:
        return r.read()


def utm2ll(E, N, zona=30):
    """UTM ETRS89 (huso 30) → latitud y longitud."""
    a, f, k0 = 6378137.0, 1 / 298.257222101, 0.9996
    e2 = f * (2 - f); ep2 = e2 / (1 - e2); x = E - 500000.0; M = N / k0
    mu = M / (a * (1 - e2 / 4 - 3 * e2 ** 2 / 64 - 5 * e2 ** 3 / 256))
    e1 = (1 - math.sqrt(1 - e2)) / (1 + math.sqrt(1 - e2))
    p1 = mu + (3 * e1 / 2 - 27 * e1 ** 3 / 32) * math.sin(2 * mu) + (21 * e1 ** 2 / 16 - 55 * e1 ** 4 / 32) * math.sin(4 * mu) \
        + (151 * e1 ** 3 / 96) * math.sin(6 * mu) + (1097 * e1 ** 4 / 512) * math.sin(8 * mu)
    C1 = ep2 * math.cos(p1) ** 2; T1 = math.tan(p1) ** 2; N1 = a / math.sqrt(1 - e2 * math.sin(p1) ** 2)
    R1 = a * (1 - e2) / (1 - e2 * math.sin(p1) ** 2) ** 1.5; D = x / (N1 * k0)
    lat = p1 - (N1 * math.tan(p1) / R1) * (D ** 2 / 2 - (5 + 3 * T1 + 10 * C1 - 4 * C1 ** 2 - 9 * ep2) * D ** 4 / 24
                                          + (61 + 90 * T1 + 298 * C1 + 45 * T1 ** 2 - 252 * ep2 - 3 * C1 ** 2) * D ** 6 / 720)
    lon = (D - (1 + 2 * T1 + C1) * D ** 3 / 6 + (5 - 2 * C1 + 28 * T1 - 3 * C1 ** 2 + 8 * ep2 + 24 * T1 ** 2) * D ** 5 / 120) / math.cos(p1)
    return [round(math.degrees(lat), 5), round(zona * 6 - 183 + math.degrees(lon), 5)]


def num(s):
    try:
        return float(str(s).replace(".", "").replace(",", ".")) if "," in str(s) else float(s)
    except Exception:
        return None


def ms(fecha):
    """«28/11/2026 16:00:00» (hora de Madrid) → milisegundos UTC."""
    f = fecha.strip()
    for fmt in ("%d/%m/%Y %H:%M:%S", "%d/%m/%Y %H:%M"):
        try:
            return int(datetime.datetime.strptime(f, fmt).replace(tzinfo=MAD).timestamp() * 1000)
        except ValueError:
            pass
    return None


def series():
    """Caudal y nivel de cada 10 minutos de las últimas 24 h, por estación de los datos abiertos."""
    j = json.loads(get(DUMP, 120).decode("utf-8-sig"))
    campos = [f["id"] for f in j["fields"]]
    iE, iS, iF, iV = campos.index("ID_ESTACION"), campos.index("SENAL"), campos.index("FECHA"), campos.index("VALOR")
    S = {}
    for r in j["records"]:
        sig = str(r[iS]).lower()
        k = "q" if "caudal" in sig else "n" if "nivel" in sig else None
        if not k:
            continue
        h, v = ms(r[iF]), num(r[iV])
        if h is None or v is None:
            continue
        S.setdefault(r[iE], {}).setdefault(h, {})[k] = v
    return S


def ficha(i):
    """Estado y últimos datos de la ficha de «El agua en Navarra»."""
    t = get(FICHA % i, 40).decode("utf-8", "replace")
    tx = html.unescape(re.sub(r"\s+", " ", re.sub(r"<[^>]+>", " ", t)))
    st = re.search(r"Estado de la estaci[oó]n:\s*([A-Za-zÁÉÍÓÚáéíóúñÑ ]+?)\s+(Los datos|AFORO)", tx)
    q = re.search(r"Caudal R[ií]o (\d\d/\d\d/\d{4} \d\d:\d\d) ([\d.,]+) m", tx)
    n = re.search(r"Nivel R[ií]o (\d\d/\d\d/\d{4} \d\d:\d\d) ([\d.,]+) m", tx)
    return dict(estado=st.group(1).strip() if st else "",
                q=(ms(q.group(1)), num(q.group(2))) if q else None, n=(ms(n.group(1)), num(n.group(2))) if n else None)


def lee():
    """Lee todas las estaciones. Devuelve el contenido de norte.json, o None si no contesta ninguna.
    Lo usan GitHub (main) y el servidor de casa (raspberry/rios/rios_avisos.py, 29 dic. 2026: la web del Gobierno
    de Navarra dejó de contestar a los ordenadores de GitHub el 23 de diciembre)."""
    try:
        S = series()
    except Exception as e:
        print("datos abiertos: fallo", e); S = {}
    ahora = int(datetime.datetime.now(datetime.timezone.utc).timestamp() * 1000)
    out = []
    caidas = 0   # fichas seguidas sin respuesta: con 2, la web está caída y no se espera al resto
    for e in EST:
        d = dict(id=e["id"], n=e["n"], rio=e["rio"], mun=e["mun"], tipo=e["tipo"], pt=utm2ll(*e["utm"]), web=e["web"])
        f = {}
        if caidas < 2:
            try:
                f = ficha(e["web"]); caidas = 0
            except Exception as x:
                print(e["id"], "ficha: fallo", x); caidas += 1
        d["estado"] = f.get("estado", "")
        s = S.get(e["saih"] or "-", {})
        if s:
            hs = sorted(s)
            ult = next((h for h in reversed(hs) if "q" in s[h] or "n" in s[h]), None)
            d["h"] = ult; d["q"] = s[ult].get("q"); d["nv"] = s[ult].get("n")
            # cada media hora, para que pese poco
            d["s"] = [[h, s[h].get("q"), s[h].get("n")] for h in hs if (h // 60000) % 30 == 0 and h >= ahora - 26 * 3600e3]
        elif f.get("q") or f.get("n"):
            d["h"] = (f.get("q") or f.get("n"))[0]; d["q"] = f["q"][1] if f.get("q") else None; d["nv"] = f["n"][1] if f.get("n") else None
            d["s"] = []
        print(e["id"], d.get("q"), d.get("nv"), d.get("estado"), len(d.get("s", [])), "puntos")
        out.append(d)
    if not any(x.get("q") is not None for x in out):
        return None
    return dict(t=ahora, fuente="Gobierno de Navarra · El agua en Navarra / Datos abiertos (CC BY 4.0)", est=out)


def main():
    J = lee()
    if J is None:
        ahora = int(datetime.datetime.now(datetime.timezone.utc).timestamp() * 1000)
        # La web del Gobierno de Navarra a veces no responde un rato. La app sigue con lo último publicado.
        # Solo se marca como fallo (y llega correo) UNA vez: en la pasada en que lo publicado cumple 6 h.
        try:
            edad = ahora - json.load(open("prev/norte.json", encoding="utf-8"))["t"]
        except Exception:
            edad = 0
        print("Sin datos del Gobierno de Navarra: se mantiene lo publicado (%.1f h)" % (edad / 3600e3))
        if 6 * 3600e3 <= edad < 6 * 3600e3 + 10 * 60e3:
            raise SystemExit("Los ríos del norte llevan 6 horas sin datos nuevos")
        return
    os.makedirs("pub", exist_ok=True)
    nuevo = json.dumps(J, ensure_ascii=False, separators=(",", ":"))
    viejo = ""
    try:
        viejo = open("prev/norte.json", encoding="utf-8").read()
    except Exception:
        pass
    quita_t = lambda s: re.sub(r'^\{"t":\d+,', "{", s)
    if viejo and quita_t(viejo) == quita_t(nuevo):
        print("Sin cambios"); return
    open("pub/norte.json", "w", encoding="utf-8").write(nuevo)
    open("cambio", "w").write("1")
    print("OK", len(nuevo), "bytes")


if __name__ == "__main__":
    main()
