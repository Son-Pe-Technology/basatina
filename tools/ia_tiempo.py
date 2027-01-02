"""
🌦️ «El tiempo hoy en Navarra», comarca a comarca: noticia diaria escrita con IA (21 dic. 2026, lo pidió Pedro).

  python3 tools/ia_tiempo.py            la de hoy (la lanza .github/workflows/ia.yml a las 5:40, lista para las 6:30)
  python3 tools/ia_tiempo.py --tarde     la de la tarde y la noche (22 dic. 2026, Pedro): sale con la pasada de las 14:05 y
                                        sustituye a la de la mañana. Va de las 14:00 a las 8:00 del día siguiente.
  python3 tools/ia_tiempo.py --manana   la de mañana (solo para probar; no se publica: la enseña en pantalla)

De dónde salen los datos (aquí no se inventa nada):
  · La previsión hora a hora de ~130 puntos de Navarra que ya usa el mapa del tiempo de la app (Open-Meteo, rama
    «tiempo-mapa», tiempo.json). Se agrupan en las 10 comarcas de la app (las mismas ZONAS de web/tiempo-mapa.js)
    y para cada una se calcula: mínima y máxima, litros, probabilidad de lluvia, nieve, rachas y cómo estará el cielo.
  · Los avisos de AEMET para Navarra (Meteoalarm, como la app). Si hay alguno, va lo primero.
La IA escribe SOLO con esas cifras y se comprueba que cada número del texto está en los datos (igual que las crónicas).
  · Si todo cuadra, se publica sola y SUSTITUYE a la del día anterior (un pronóstico viejo no sirve).
  · Si queda alguna cifra que no está en los datos, no se publica: va a Borradores de la IA para revisarla.
"""
import json, os, re, sys, datetime, urllib.request
from collections import Counter
from zoneinfo import ZoneInfo

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from ia import llamar, json_de, avisar, avisar_error, IAError
from ia_cronicas import raros, numeros

MAD = ZoneInfo("Europe/Madrid")
TIEMPO = "https://raw.githubusercontent.com/Son-Pe-Technology/basatina/tiempo-mapa/tiempo.json"
METEOALARM = "https://feeds.meteoalarm.org/feeds/meteoalarm-legacy-atom-spain"
PUB = "noticias/ia_publicadas.json"
BORR = os.environ.get("IA_ARCH", "priv/ia_borradores.json")
# Las comarcas de la app (web/tiempo-mapa.js, ZONAS): cada punto va a la más cercana
ZONAS = [("Pirineo (Roncal y Salazar)", 42.86, -1.00), ("Baztan y Bidasoa", 43.17, -1.62), ("Sakana y Aralar", 42.92, -2.05),
         ("Ultzama, Esteribar y Auritz", 43.00, -1.50), ("Pamplona y Cuenca", 42.81, -1.64), ("Prepirineo (Aoiz, Lumbier, Sangüesa)", 42.67, -1.25),
         ("Tierra Estella", 42.64, -2.08), ("Zona Media (Tafalla, Olite)", 42.49, -1.68), ("Ribera Alta (Peralta, Lodosa)", 42.30, -1.85),
         ("Ribera (Tudela, Bardenas)", 42.08, -1.58)]
CIELO = {0: "despejado", 1: "casi despejado", 2: "nubes y claros", 3: "nublado", 45: "niebla", 48: "niebla", 51: "llovizna", 53: "llovizna",
         55: "llovizna", 56: "llovizna helada", 57: "llovizna helada", 61: "lluvia débil", 63: "lluvia", 65: "lluvia fuerte", 66: "lluvia helada",
         67: "lluvia helada", 71: "nieve débil", 73: "nieve", 75: "nieve fuerte", 77: "nieve", 80: "chubascos", 81: "chubascos",
         82: "chubascos fuertes", 85: "chubascos de nieve", 86: "chubascos de nieve", 95: "tormenta", 96: "tormenta con granizo", 99: "tormenta con granizo"}
DIAS = ["lunes", "martes", "miércoles", "jueves", "viernes", "sábado", "domingo"]
MESES = ["enero", "febrero", "marzo", "abril", "mayo", "junio", "julio", "agosto", "septiembre", "octubre", "noviembre", "diciembre"]

SIS = """Eres BasatiNA, una app de Navarra. Escribe la noticia diaria «El tiempo hoy en Navarra», comarca a comarca,
con los DATOS que te paso en JSON. Reglas, sin excepción:
- Usa SOLO esos datos. No añadas cifras, causas, nombres de borrascas ni consejos que no salgan de los datos.
- Copia las cifras tal cual, sin redondear ni calcular otras. Temperaturas en grados («máximas de 9 grados»),
  lluvia en litros por metro cuadrado («unos 12 litros»), viento en km/h, nieve en centímetros.
- Es una PREVISIÓN: «se espera», «se prevé», «según la previsión». Nunca como hecho cumplido.
- Si hay avisos de AEMET, empieza por ellos (tipo de aviso, color y zona, tal cual vienen).
- Agrupa las comarcas parecidas para no repetir (por ejemplo, el norte húmedo y la Ribera seca), pero que salgan todas.
  Di claramente dónde lloverá más y dónde menos o nada. Menciona la nieve y las rachas fuertes si vienen.
- Las temperaturas, siempre pegadas a su comarca. No digas cuáles son las más altas o las más bajas de Navarra:
  para eso solo valen "mas_frio" y "mas_calido", con el nombre tal cual viene (es un sitio, puede ser un monte: no digas «el pueblo de»).
- No pongas títulos dentro del texto ni hables de humedad. No llames «débil» a la lluvia si pasa de 10 litros.
- Tono cercano, claro y tranquilo, sin alarmismo. Castellano de España. Sin emojis.
- Titular de menos de 90 caracteres, que empiece por «El tiempo hoy» y diga lo más importante del día.
- Texto de 3 a 6 párrafos cortos, separados con una línea en blanco.
- Termina con: «Previsión de Open-Meteo y avisos de AEMET, recogidos por BasatiNA.»
Responde SOLO con este JSON: {"titulo":"…","texto":"…"}"""


SIS_TARDE = SIS.replace("Escribe la noticia diaria «El tiempo hoy en Navarra», comarca a comarca,",
    "Escribe la noticia «El tiempo esta tarde y noche» en Navarra, comarca a comarca,").replace(
    "que empiece por «El tiempo hoy» y diga lo más importante del día", "que empiece por «El tiempo esta tarde y noche: » y diga lo más importante").replace(
    "- Tono cercano", """- Los datos de cada comarca vienen en dos partes: "tarde" (de 14:00 a 21:00) y "noche" (de 21:00 a 8:00 del día siguiente).
  Cuenta primero la tarde y después la noche, y no mezcles las cifras de una con las de la otra. No hables de la mañana.
- En la noche, di dónde bajará de 0 grados y dónde puede nevar, si los datos lo dicen. No hables de hielo en las carreteras.
- Tono cercano""")
assert SIS_TARDE.count("tarde y noche") == 2 and "de 21:00 a 8:00" in SIS_TARDE


def baja(u, t=40):
    with urllib.request.urlopen(urllib.request.Request(u, headers={"User-Agent": "BasatiNA-tiempo"}), timeout=t) as r:
        return r.read()


def zona_de(la, lo):
    return min(range(len(ZONAS)), key=lambda i: (la - ZONAS[i][1]) ** 2 + ((lo - ZONAS[i][2]) * .74) ** 2)


def fecha_txt(d):
    return f"{DIAS[d.weekday()]} {d.day} de {MESES[d.month - 1]}"


def avisos(dia, ini=None, fin=None):
    """Avisos de AEMET (Meteoalarm) para Navarra que tocan ese día: [{"aviso", "color", "zona", "desde", "hasta"}]."""
    try:                                                 # 2 ene. 2027: primero la web de AEMET, que va por delante de Meteoalarm
        import avisos_json
        t = "".join("<entry>" + "".join("<%s>%s</%s>" % (k, v, k) for k, v in a.items()) + "</entry>" for a in avisos_json.aemet())
    except Exception as e0:
        print("La web de AEMET no responde:", e0)
        try:
            t = baja(METEOALARM).decode("utf-8", "replace")
        except Exception as e:
            print("Meteoalarm tampoco:", e); return None
    g = lambda e, tag: (lambda m: re.sub(r"<!\[CDATA\[|\]\]>", "", m.group(1)).strip() if m else "")(
        re.search(r"<(?:cap:)?" + tag + r"[^>]*>([\s\S]*?)</(?:cap:)?" + tag + ">", e, re.I))
    tipos = [(r"snow|ice", "nieve y hielo"), (r"thunder", "tormentas"), (r"flood", "lluvias e inundaciones"), (r"rain", "lluvia"),
             (r"wind", "viento"), (r"fog", "niebla"), (r"high.?temp|heat", "calor"), (r"low.?temp|cold", "frío"), (r"avalanch", "aludes")]
    col = {"Moderate": "amarillo", "Severe": "naranja", "Extreme": "rojo"}
    ini = ini or datetime.datetime.combine(dia, datetime.time(), MAD)
    fin = fin or ini + datetime.timedelta(days=1)
    hm = lambda d: d.astimezone(MAD).strftime("%H:%M") + ("" if d.astimezone(MAD).date() <= dia else " del " + DIAS[d.astimezone(MAD).weekday()])
    out = []
    for e in re.findall(r"<entry[\s\S]*?</entry>", t, re.I):
        area = g(e, "areaDesc")
        if not re.search("navarr", area, re.I) or g(e, "severity") not in col:
            continue
        try:
            on = datetime.datetime.fromisoformat(g(e, "onset") or g(e, "effective"))
            ex = datetime.datetime.fromisoformat(g(e, "expires"))
        except ValueError:
            continue
        if ex <= ini or on >= fin:
            continue
        ev = (g(e, "event") or g(e, "title")).lower()
        tipo = next((n for r, n in tipos if re.search(r, ev)), ev)
        a = {"aviso": "aviso por " + tipo, "color": col[g(e, "severity")], "zona": area,
             "desde": hm(on), "hasta": hm(ex)}
        if a not in out:
            out.append(a)
    return out


def comarcas(J, dia):
    """Resumen de cada comarca para ese día (de las 6:00 a medianoche, o desde la hora a la que empieza la previsión)."""
    t0 = datetime.datetime.fromisoformat(J["t0"]).replace(tzinfo=MAD)
    vi = {k: 4 + i for i, k in enumerate(J["v"])}
    hs = [k for k in range(J["horas"]) if (t0 + datetime.timedelta(hours=k)).date() == dia and (t0 + datetime.timedelta(hours=k)).hour >= 6]
    if len(hs) < 12:
        return None, None
    hora = lambda k: (t0 + datetime.timedelta(hours=k)).hour
    P = [dict(n=f[0], la=f[1], lo=f[2], z=zona_de(f[1], f[2]), **{k: f[vi[k]] for k in J["v"]}) for f in J["p"]]
    out = []
    for i, (nom, _, _) in enumerate(ZONAS):
        Z = [p for p in P if p["z"] == i]
        if not Z:
            continue
        med = lambda L: sum(L) / len(L)
        tmin = med([min(p["t"][k] for k in hs if p["t"][k] is not None) for p in Z])
        tmax = med([max(p["t"][k] for k in hs if p["t"][k] is not None) for p in Z])
        mm = [sum(p["mm"][k] or 0 for k in hs) / 10 for p in Z]
        manana = med([sum(p["mm"][k] or 0 for k in hs if hora(k) < 14) / 10 for p in Z])
        tarde = med([sum(p["mm"][k] or 0 for k in hs if hora(k) >= 14) / 10 for p in Z])
        nieve = med([sum(p["sn"][k] or 0 for k in hs) / 10 for p in Z])
        prob = med([max(p["pp"][k] or 0 for k in hs) for p in Z])
        racha = max(max(p["wg"][k] or 0 for k in hs) for p in Z)
        cod = Counter(p["wc"][k] for p in Z for k in hs if 9 <= hora(k) <= 19 and p["wc"][k] is not None).most_common(1)
        litros = round(med(mm), 1)
        cuando = None
        if litros >= 1:
            cuando = "sobre todo por la mañana" if manana >= 2 * tarde else "sobre todo por la tarde y la noche" if tarde >= 2 * manana else "repartida en todo el día"
        cielo = CIELO.get(cod[0][0], "variable") if cod else "variable"
        if litros > 10 and cielo in ("llovizna", "lluvia débil"):
            cielo = "lluvia"          # 22 dic. 2026: «lluvia débil» con 29 litros en el día despista
        out.append({"comarca": nom, "cielo": cielo,
                    "minima": round(tmin), "maxima": round(tmax), "litros_previstos": litros,
                    "lluvia_maximo_en_un_pueblo": round(max(mm), 1) if litros >= 1 else None,
                    "lluvia_cuando": cuando, "probabilidad_lluvia_pct": round(prob / 5) * 5,
                    "nieve_cm": round(nieve, 1) if nieve >= 0.5 else None,
                    "rachas_maximas_kmh": racha if racha >= 50 else None})
    # el sitio más frío y el más caluroso de toda Navarra
    frio = min(P, key=lambda p: min(p["t"][k] for k in hs if p["t"][k] is not None))
    calor = max(P, key=lambda p: max(p["t"][k] for k in hs if p["t"][k] is not None))
    extremos = {"mas_frio": {"pueblo": frio["n"], "minima": min(frio["t"][k] for k in hs if frio["t"][k] is not None)},
                "mas_calido": {"pueblo": calor["n"], "maxima": max(calor["t"][k] for k in hs if calor["t"][k] is not None)}}
    desde = (t0 + datetime.timedelta(hours=hs[0])).strftime("%H:%M")
    return out, dict(extremos, periodo=f"de las {desde} a medianoche")


def tramo(J, ini, fin):
    """Resumen de cada comarca entre dos horas (edición de la tarde)."""
    t0 = datetime.datetime.fromisoformat(J["t0"])
    vi = {k: 4 + i for i, k in enumerate(J["v"])}
    hs = [k for k in range(J["horas"]) if ini <= t0 + datetime.timedelta(hours=k) < fin]
    if len(hs) < (fin - ini).total_seconds() / 3600:
        return None, None
    P = [dict(n=f[0], z=zona_de(f[1], f[2]), **{k: f[vi[k]] for k in J["v"]}) for f in J["p"]]
    med = lambda L: sum(L) / len(L)
    tt = lambda p: [p["t"][k] for k in hs if p["t"][k] is not None]
    out = {}
    for i, (nom, _, _) in enumerate(ZONAS):
        Z = [p for p in P if p["z"] == i]
        if not Z:
            continue
        mm = [sum(p["mm"][k] or 0 for k in hs) / 10 for p in Z]
        litros = round(med(mm), 1)
        nieve = med([sum(p["sn"][k] or 0 for k in hs) / 10 for p in Z])
        racha = max(max(p["wg"][k] or 0 for k in hs) for p in Z)
        cod = Counter(p["wc"][k] for p in Z for k in hs if p["wc"][k] is not None).most_common(1)
        cielo = CIELO.get(cod[0][0], "variable") if cod else "variable"
        if litros > 10 and cielo in ("llovizna", "lluvia débil"):
            cielo = "lluvia"
        r = {"cielo": cielo, "minima": round(med([min(tt(p)) for p in Z])), "maxima": round(med([max(tt(p)) for p in Z])),
             "litros_previstos": litros, "lluvia_maximo_en_un_pueblo": round(max(mm), 1) if litros >= 1 else None,
             "probabilidad_lluvia_pct": round(med([max(p["pp"][k] or 0 for k in hs) for p in Z]) / 5) * 5,
             "nieve_cm": round(nieve, 1) if nieve >= 0.5 else None, "rachas_maximas_kmh": racha if racha >= 50 else None}
        out[nom] = {k: v for k, v in r.items() if v is not None}
    return out, (min(P, key=lambda p: min(tt(p))), max(P, key=lambda p: max(tt(p))), tt)


def comarcas_tarde(J, dia):
    """La tarde (14 a 21 h) y la noche (21 a 8 h) de cada comarca. De la tarde interesa la máxima; de la noche, la mínima."""
    h = lambda d, x: datetime.datetime.combine(d, datetime.time(x))
    sig = dia + datetime.timedelta(days=1)
    T, et = tramo(J, h(dia, 14), h(dia, 21))
    N, en = tramo(J, h(dia, 21), h(sig, 8))
    if not T or not N:
        return None, None
    Z = []
    for nom, _, _ in ZONAS:
        if nom in T and nom in N:
            T[nom].pop("minima"); N[nom].pop("maxima")
            Z.append({"comarca": nom, "tarde": T[nom], "noche": N[nom]})
    f, c = en[0], et[1]
    return Z, {"mas_frio": {"pueblo": f["n"], "minima": min(en[2](f)), "cuando": "esta noche"},
               "mas_calido": {"pueblo": c["n"], "maxima": max(et[2](c)), "cuando": "esta tarde"},
               "periodo": "de las 14:00 a las 8:00 del " + DIAS[sig.weekday()]}


# ---------------------------------------------------------------- cada cifra, en su comarca (22 dic. 2026)
CLAVES = [("Pirineo (Roncal y Salazar)", r"(?<!Pre)Pirineo|Roncal|Salazar"), ("Baztan y Bidasoa", r"Baztan|Bidasoa"),
          ("Sakana y Aralar", r"Sakana|Aralar"), ("Ultzama, Esteribar y Auritz", r"Ultzama|Esteribar|Auritz"),
          ("Pamplona y Cuenca", r"Pamplona|Cuenca"), ("Prepirineo (Aoiz, Lumbier, Sangüesa)", r"Prepirineo|Aoiz|Lumbier|Sangüesa"),
          ("Tierra Estella", r"Estella"), ("Zona Media (Tafalla, Olite)", r"Zona Media|Tafalla|Olite"),
          ("Ribera Alta (Peralta, Lodosa)", r"Ribera Alta|Peralta|Lodosa"), ("Ribera (Tudela, Bardenas)", r"Ribera(?! Alta)|Tudela|Bardenas")]


def descolocadas(texto, datos):
    """Frases con una cifra que no es de la comarca que nombran. Las frases de avisos y las del pueblo más frío o más
    cálido no se miran aquí (ya se comprueba que sus cifras están en los datos)."""
    Z = {z["comarca"]: z for z in datos["comarcas"]}
    extremos = [datos["mas_frio"]["pueblo"], datos["mas_calido"]["pueblo"]]
    mal = []
    vals = lambda z: [v for x in z.values() for v in (x.values() if isinstance(x, dict) else [x]) if isinstance(v, (int, float))]
    temps = lambda z: [x[k] for x in (z, z.get("tarde") or {}, z.get("noche") or {}) for k in ("minima", "maxima") if k in x]
    for f in re.split(r"(?<=[.!?;])\s+", texto):
        if re.search(r"\baviso", f, re.I) or any(e in f for e in extremos):
            continue
        C = [Z[n] for n, rx in CLAVES if n in Z and re.search(rx, f)]
        if not C:
            continue
        suyos = {round(float(v), 1) for z in C for v in vals(z)}
        ns = numeros(re.sub(r"\b\d{1,2}:\d{2}\b", "", f))     # las horas no son cifras de una comarca
        if any(round(n, 1) not in suyos for n in ns):
            mal.append(f.strip()); continue
        # «9 grados en la Ribera Alta y la Zona Media»: tiene que valer para TODAS las que nombra
        g = [float(n) for m in re.finditer(r"(\d+)(?:\s*(?:a|y|o|e)\s*(\d+))?\s*(?:grados|°|º)", f) for n in m.groups() if n]
        if g and len(C) > 1 and any(not any(min(g) <= v <= max(g) for v in temps(z)) for z in C):
            mal.append(f.strip())
    return mal


def fallos(R, datos):
    t, x = R.get("titulo") or "", R.get("texto") or ""
    return raros(t + "\n" + x, datos) + ["«%s»" % f for f in descolocadas(x, datos)]


def tabla(datos):
    """Los datos de la noticia, para contrastarla al revisar (1 ene. 2027, Sonia). Solo lo enseña la app a los administradores:
    [[título, [[nombre, texto], …]], …]. Sale del mismo JSON que se le pasa a la IA, sin pasar por ella."""
    c = lambda v: ("%g" % v).replace(".", ",").replace("-", "−")
    def fila(z):
        L = []
        if "minima" in z and "maxima" in z: L.append("de %s a %s °C" % (c(z["minima"]), c(z["maxima"])))
        elif "maxima" in z: L.append("máxima %s °C" % c(z["maxima"]))
        elif "minima" in z: L.append("mínima %s °C" % c(z["minima"]))
        L.append(z["cielo"])
        ll = "%s litros" % c(z["litros_previstos"])
        if z.get("lluvia_maximo_en_un_pueblo") is not None: ll += " (hasta %s en algún punto)" % c(z["lluvia_maximo_en_un_pueblo"])
        if z.get("lluvia_cuando"): ll += ", " + z["lluvia_cuando"]
        L += [ll, "probabilidad de lluvia %s %%" % c(z["probabilidad_lluvia_pct"])]
        if z.get("nieve_cm") is not None: L.append("nieve %s cm" % c(z["nieve_cm"]))
        L.append("rachas de %s km/h" % c(z["rachas_maximas_kmh"]) if z.get("rachas_maximas_kmh") is not None else "rachas de menos de 50 km/h")
        return " · ".join(L)
    T, av = [], datos["avisos_aemet"]
    if isinstance(av, list):
        T.append(["Avisos de AEMET", [["%s, %s" % (a["aviso"].capitalize(), a["color"]), "%s · de %s a %s" % (a["zona"], a["desde"], a["hasta"])] for a in av]
                  or [["Ninguno", "no hay avisos para Navarra"]]])
    else:
        T.append(["Avisos de AEMET", [["Sin datos", str(av)]]])
    for k, n in (("tarde", "Tarde (14:00 a 21:00)"), ("noche", "Noche (21:00 a 8:00)")):
        if any(k in z for z in datos["comarcas"]): T.append([n, [[z["comarca"], fila(z[k])] for z in datos["comarcas"] if k in z]])
    if len(T) == 1: T.append(["Por comarcas, " + datos["periodo"], [[z["comarca"], fila(z)] for z in datos["comarcas"]]])
    f, h = datos["mas_frio"], datos["mas_calido"]
    T.append(["Lo más frío y lo más cálido", [[f["pueblo"], "mínima %s °C" % c(f["minima"])], [h["pueblo"], "máxima %s °C" % c(h["maxima"])]]])
    return T


def main():
    manana = "--manana" in sys.argv
    ya = datetime.datetime.now(MAD)
    hoy = ya.date()
    tarde = "--tarde" in sys.argv
    if tarde and not 13 <= ya.hour <= 19 and "--otra-vez" not in sys.argv:
        print("La edición de la tarde solo sale entre las 13 y las 19 h"); return
    dia = hoy + datetime.timedelta(days=1 if manana else 0)
    idn = "tiempo-" + dia.isoformat()
    try:
        P = json.load(open(PUB, encoding="utf-8"))
    except Exception:
        P = {"items": []}
    P.setdefault("items", [])
    if tarde:      # una sola vez al día: ni si ya salió, ni si está en los borradores (o se descartó allí)
        try:
            borr = json.load(open(BORR, encoding="utf-8")).get("items", [])
        except Exception:
            borr = []
        hecha = any(x.get("clave") == idn + "-tarde" for x in P["items"] + borr)
    else:
        hecha = any(x.get("id") == idn for x in P["items"])
    if not manana and hecha and "--otra-vez" not in sys.argv:
        print("El tiempo de hoy ya está hecho" + (" (tarde y noche)" if tarde else "")); return
    try:
        J = json.loads(baja(TIEMPO))
    except Exception as e:
        print("No se pudo leer la previsión:", e); return
    if datetime.datetime.now().timestamp() - J.get("gen", 0) > 8 * 3600:
        print("La previsión tiene más de 8 horas: hoy no se escribe"); return
    Z, extra = comarcas_tarde(J, dia) if tarde else comarcas(J, dia)
    if not Z:
        print("La previsión no cubre bien el día:", dia); return
    if tarde:
        d0 = datetime.datetime.combine(dia, datetime.time(14), MAD)
        av = avisos(dia, d0, datetime.datetime.combine(dia + datetime.timedelta(days=1), datetime.time(8), MAD))
    else:
        av = avisos(dia)
    datos = {"dia": fecha_txt(dia), "periodo": extra["periodo"], "avisos_aemet": av if av is not None else "no se pudieron leer",
             "comarcas": Z, "mas_frio": extra["mas_frio"], "mas_calido": extra["mas_calido"],
             **({"tramos": {"tarde": "de 14:00 a 21:00", "noche": "de 21:00 a 8:00"}} if tarde else {}),
             "fuentes": ["Open-Meteo (previsión)", "AEMET (avisos, vía Meteoalarm)"]}
    msg = "DATOS (JSON):\n" + json.dumps(datos, ensure_ascii=False, indent=1)
    sis = SIS_TARDE if tarde else SIS
    try:
        R = json_de(llamar(sis, msg, 2200 if tarde else 1600))
        malos = fallos(R, datos)
        if malos:
            R2 = json_de(llamar(sis, msg + "\n\nTU VERSIÓN ANTERIOR LLEVABA CIFRAS QUE NO ESTÁN EN LOS DATOS O FRASES CON CIFRAS DE OTRA COMARCA: " + ", ".join(malos) +
                                ". Escríbela otra vez usando SOLO cifras del JSON, tal cual.", 2200 if tarde else 1600))
            if R2.get("titulo") and R2.get("texto"):
                R = R2
            malos = fallos(R, datos)
    except IAError as e:
        avisar_error(e); return
    t, x = (R.get("titulo") or "").strip()[:120], (R.get("texto") or "").strip()[:4500]
    if not t or not x:
        print("La IA no ha devuelto la noticia"); return
    if manana or "--probar" in sys.argv:
        print(json.dumps(datos, ensure_ascii=False, indent=1)); print("\n" + t + "\n\n" + x + "\n\nCifras raras:", malos or "ninguna"); return
    ahora = datetime.datetime.utcnow().strftime("%Y-%m-%dT%H:%MZ")
    fu = [{"f": "Open-Meteo", "u": "https://open-meteo.com"}, {"f": "AEMET (avisos)", "u": "https://www.aemet.es/es/eltiempo/prediccion/avisos"}]
    if malos:
        # no cuadra alguna cifra: a revisión, sin publicar
        try:
            B = json.load(open(BORR, encoding="utf-8"))
        except Exception:
            B = {"items": []}
        B["items"] = [y for y in B.get("items", []) if y.get("id") != idn]
        B["items"].insert(0, {"id": idn, "clave": idn + ("-tarde" if tarde else ""), "creada": ahora, "estado": "duda", "titulo": t, "texto": x,
                                             "pueblo": "Navarra", "cat": "El tiempo", "fuentes": [dict(f, t="Previsión") for f in fu], "tabla": tabla(datos),
                                             "leidas": [], "datos": [], "copias": [], "auto_v": 2,
                                             "auto_motivo": "el tiempo de hoy: alguna cifra no cuadra",
                                             "dudas": ["❌ Cifras que NO cuadran con los datos o están en otra comarca: " + ", ".join(malos)]})
        os.makedirs(os.path.dirname(BORR) or ".", exist_ok=True)
        json.dump(B, open(BORR, "w", encoding="utf-8"), ensure_ascii=False, indent=1)
        avisar("🌦️ IA: el tiempo de hoy no se ha publicado", "Alguna cifra no cuadraba con la previsión. Está en Noticias → Borradores de la IA.")
        print("A revisión: cifras raras", malos); return
    # se publica y sustituye a la anterior (la de ayer, o la de la mañana)
    P["items"] = [y for y in P["items"] if not str(y.get("id", "")).startswith("tiempo-")]
    P["items"].insert(0, {"id": idn, "pub": ahora, "titulo": t, "texto": x, "pueblo": "Navarra", "cat": "El tiempo",
                          "fuentes": fu, "tabla": tabla(datos), "auto": True, **({"clave": idn + "-tarde"} if tarde else {})})
    P["items"] = P["items"][:120]
    json.dump(P, open(PUB, "w", encoding="utf-8"), ensure_ascii=False, indent=1)
    print("✅ Publicado:", t)


if __name__ == "__main__":
    main()
