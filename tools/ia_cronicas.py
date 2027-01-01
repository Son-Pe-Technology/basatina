"""
📰 Crónicas de BasatiNA con NUESTROS datos (21 dic. 2026, lo pidió Pedro): borrascas y embalses de la semana.

  python3 tools/ia_cronicas.py  ->  priv/ia_borradores.json (repositorio PRIVADO), siempre A REVISIÓN a mano

De dónde salen los datos: el mini PC HP de casa (raspberry/rios/cronicas_datos.py) apunta cada hora los ríos, los
embalses y la lluvia del radar, y cuando pasa una borrasca (o los lunes, para los embalses) deja los números ya
calculados en «rutas_casa»/radar/cronicas_datos.json. Aquí NO se calcula nada:
  1. La IA escribe la noticia SOLO con esas cifras (se le prohíbe añadir nada).
  2. Se comprueba que CADA número del titular y del texto está en los datos. Si alguno no está, se le pide UNA vez que
     lo corrija; si aún así queda alguno, va a revisión marcado en rojo («❌ cifra que no está en los datos»).
  3. Va SIEMPRE a los borradores (Noticias → Borradores de la IA), nunca se publica sola. Cuando veáis que salen bien
     se puede cambiar (A_MANO = False).
Cada crónica tiene una «clave» (borrasca-2026-12-20, embalses-2026-S52…): no se escribe dos veces la misma.
"""
import json, os, re, sys, hashlib, datetime, urllib.request

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from ia import llamar, json_de, avisar, avisar_error, IAError
import meteo_navarra

URL = os.environ.get("CRONICAS_URL", "https://basatina-rutas.tail90d42d.ts.net/radar/cronicas_datos.json")
ARCH = os.environ.get("IA_ARCH", "priv/ia_borradores.json")
A_MANO = True             # True = siempre a revisión. False = se publicaría sola si todas las cifras cuadran (aún no)

SIS = """Eres el redactor de BasatiNA, una app sin ánimo de lucro de Navarra. Escribes CRÓNICAS PROPIAS con datos que
ha recogido BasatiNA (ríos, embalses, lluvia del radar). Te paso los datos en JSON. Reglas, sin excepción:
- Usa SOLO los datos del JSON. No añadas cifras, causas, nombres de borrascas, daños, cortes de carreteras, comparaciones
  con otros años ni nada que no esté en los datos. Si algo no está, no lo cuentes.
- Copia las cifras tal cual (puedes poner la coma decimal: 1,4 m). No redondees, no sumes, no restes, no calcules
  porcentajes nuevos. Si quieres decir cuánto subió, usa el campo "subida".
- Los datos de "medidas_estaciones" son MEDIDOS («cayeron», «se midieron») y provisionales.
- La lluvia del radar es una ESTIMACIÓN: dilo así («según el radar», «estimación»), nunca «se registraron».
  Si no hay datos de lluvia, no hables de lluvia.
- Un aviso amarillo NO es desbordamiento: no digas que el río se desbordó, salvo que lo digan los datos (nunca lo dicen).
- Tono informativo, cercano y tranquilo, sin alarmismo («brutal», «histórico», «récord» prohibidos). Castellano de España.
- Fechas: usa las del JSON («el sábado 20»). Nada de «ayer» u «hoy».
- Titular de menos de 90 caracteres. Texto de 3 a 6 párrafos cortos, separados con una línea en blanco.
- Termina con una línea de fuentes: «Datos: …» con las fuentes del JSON.
Responde SOLO con este JSON:
{"titulo":"…","texto":"…"}"""

TIPOS = {"agua": "Balance del agua en Navarra (sale los lunes, miércoles y viernes). Titular con lo más llamativo. Cuenta, en este orden: "
                 "1) la lluvia de cada comarca, de la que más a la que menos, con las fechas: si viene medidas_estaciones, los litros medidos en sus estaciones (nómbralas; di «litros por metro cuadrado»); si solo viene la del radar, dilo como estimación; "
                 "luego, si vienen, las rachas de viento más fuertes, la temperatura máxima y la mínima y la nieve de Belagua, en un párrafo corto; "
                 "2) los embalses, uno por uno: lo que han subido o bajado en hm³ y en porcentaje (cambio_pct) y cómo están de llenos "
                 "(llenado_ahora_pct), y el total; 3) los ríos: lo que subió cada uno en metros y, si viene, cuánto creció su caudal en "
                 "porcentaje (caudal_subida_pct), y cómo va ahora (campo tendencia: si «sigue subiendo», no hables de máximo ni de pico). Nombra el río por el sitio de la estación: «Salazar en Aspurz» es el Salazar, aunque venga en el grupo del Irati. Di desde cuándo se miden embalses y ríos "
                 "(embalses_y_rios_medidos_desde), porque puede no ser el mismo día que la lluvia. No confundas cambio_pct (cuánta agua ha "
                 "ganado) con el llenado. Si viene el campo «borrasca», nómbrala. Aquí el texto puede tener hasta 8 párrafos cortos. "
                 "FORMA (Pedro, 23 dic. 2026: que no sea un ladrillo de cifras): primero, una entradilla de una o dos frases con lo más importante. Después, un párrafo por tema, "
                 "que empieza con su nombre y un punto: «Lluvia.», «Viento.», «Nieve.», «Temperaturas.», «Pantanos.», «Ríos.». Máximo 2.300 caracteres en total. De la lluvia, los sitios con más agua, "
                 "Pamplona y dónde llovió menos; no recites todas las comarcas. De cada río, solo cuánto subió y dónde; los que ya bajan, juntos en una frase; los que siguen subiendo, aparte y con su nivel. "
                 "Nada de «castigadas», «espectacular», «notable» ni «llena los embalses». El cambio en embalses y ríos es desde embalses_y_rios_medidos_desde: dilo.",
         "borrasca": "Crónica de la crecida de los ríos tras la borrasca (lo que subió cada río, la lluvia del radar y lo que ganaron los embalses).",
         "embalses": "Cómo están los embalses de Navarra esta semana y cuánto han subido o bajado en 7 días."}


def baja(u):
    with urllib.request.urlopen(urllib.request.Request(u + "?t=" + datetime.datetime.utcnow().strftime("%Y%m%d%H"),
                                                       headers={"User-Agent": "BasatiNA-cronicas"}), timeout=40) as r:
        return json.load(r)


# ---------------------------------------------------------------- comprobar cifras
NUM = re.compile(r"(?<![\w])(\d{1,3}(?:\.\d{3})+|\d+)(?:[,.](\d+))?(?![\w])")


def numeros(t):
    """Todos los números de un texto como float (1.234,5 → 1234.5; 1,4 → 1.4)."""
    out = []
    for m in NUM.finditer(t or ""):
        ent = m.group(1).replace(".", "")
        try:
            out.append(float(ent + ("." + m.group(2) if m.group(2) else "")))
        except ValueError:
            pass
    return out


def permitidos(d):
    """Números que puede usar el texto: todos los del JSON (también los de las fechas: «20», «17:00»),
    en metros y en centímetros, con sus redondeos; y el 0 y el 1. (21 dic. 2026: antes se dejaban pasar todos del 0 al 12,
    pero así un «5 sin experiencia» inventado no se pillaba: ahora cualquier cuenta tiene que estar en los datos)."""
    P = {0.0, 1.0}
    for v in numeros(json.dumps(d, ensure_ascii=False)) + [float(x) for x in _valores(d)]:
        for x in (v, round(v), round(v, 1), round(v * 100), abs(v), round(abs(v), 1), round(abs(v))):
            P.add(round(float(x), 2))
    return P


def _valores(o):
    if isinstance(o, bool) or o is None:
        return
    if isinstance(o, (int, float)):
        yield o
    elif isinstance(o, dict):
        for v in o.values():
            yield from _valores(v)
    elif isinstance(o, list):
        for v in o:
            yield from _valores(v)


def raros(texto, d):
    P = permitidos(d)
    return sorted({("%g" % n).replace(".", ",") for n in numeros(texto) if round(n, 2) not in P})


DIA = re.compile(r"(\d{1,2}) de ([a-z]+)")


def prepara(d, hoy=None):
    """Balance del agua (23 dic. 2026, Pedro): la lluvia MEDIDA por las estaciones en vez de la del radar, con viento,
    temperaturas y nieve. Si Meteo Navarra no contesta, se queda la del radar, dicha como estimación."""
    if d.get("tipo") != "agua":
        return d
    hoy = hoy or datetime.date.today()
    d = json.loads(json.dumps(d))
    ll = d.get("lluvia_por_comarcas_radar")
    if ll:
        def fecha(t):
            m = DIA.search(t); f = datetime.date(hoy.year, meteo_navarra.MES.index(m.group(2)) + 1, int(m.group(1)))
            return f.replace(year=f.year - 1) if f > hoy else f
        try:
            M = meteo_navarra.medidas(fecha(ll["desde"]), fecha(ll["hasta"]))
        except Exception as e:
            print("  Meteo Navarra no contesta:", e); M = None
        if M:
            d.pop("lluvia_por_comarcas_radar"); d["medidas_estaciones"] = M
            d["fuentes"] = ["Meteo Navarra (Gobierno de Navarra)"] + [f for f in d.get("fuentes", []) if "Radar" not in f]
    try:                                                    # nieve: parte de AEMET (tools/aludes.py), solo si es reciente
        N = json.load(open("nieve/aludes.json", encoding="utf-8"))
        t = re.sub(r"\s+", " ", N["aludes"])
        m, f = re.search(r"(\d+) ?cm de nieve en Belagua a (\d+) ?m", t), re.search(r"D[ií]a (\d+) de ([a-z]+) de (\d{4})", t)
        f = f and datetime.date(int(f.group(3)), meteo_navarra.MES.index(f.group(2)) + 1, int(f.group(1)))
        if m and f and 0 <= (hoy - f).days <= 1:
            d["nieve"] = {"sitio": "Belagua", "altitud_m": int(m.group(2)), "centimetros": int(m.group(1)), "medida_el": meteo_navarra.cuando(f)}
            d["fuentes"] = d.get("fuentes", []) + ["AEMET"]
    except Exception as e:
        print("  sin dato de nieve:", e)
    for r in d.get("rios") or []:
        L = r["estaciones"]                                 # la que más subió de cada río, y las que siguen subiendo
        r["estaciones"] = [e for i, e in enumerate(L) if i == 0 or "Burlada" in e["sitio"] or e.get("tendencia") == "sigue subiendo"]
        for e in r["estaciones"]:
            e.pop("caudal_medido_desde", None)
            e.pop("caudal_ahora_m3s", None)                 # la IA lo mezclaba con el porcentaje del máximo (23 dic. 2026)
            if e.get("tendencia") == "sigue subiendo" and e.get("nivel_maximo_m", 0) - e.get("nivel_ahora_m", 0) > 0.25 * e.get("subida_m", 0):
                e["tendencia"] = "por debajo de su máximo"  # tuvo dos subidas: no se puede decir que siga subiendo sin más
    return d


def cifras(d):
    """Hasta 4 cifras para el recuadro del Inicio (web/inicio-vivo.js). Salen de los datos, no de la IA."""
    C, M = [], d.get("medidas_estaciones") or {}
    n = lambda x: ("%g" % x).replace(".", ",").replace("-", "−")
    z = (M.get("lluvia_por_comarcas") or [None])[0]
    if z and z["estaciones"][0]["litros_m2"] >= 2:
        C.append([n(z["estaciones"][0]["litros_m2"]) + " litros", "por metro cuadrado, en " + z["estaciones"][0]["estacion"]])
    t = (d.get("total_embalses") or {}).get("cambio_hm3")
    if t: C.append([("+" if t > 0 else "") + n(t) + " hm³", "de agua en los pantanos"])
    if d.get("nieve"): C.append(["%d cm" % d["nieve"]["centimetros"], "de nieve en Belagua"])
    if M.get("rachas_maximas"): C.append(["%d km/h" % M["rachas_maximas"][0]["km_h"], "la racha más fuerte, en " + M["rachas_maximas"][0]["estacion"]])
    if M.get("temperatura_minima"): C.append([n(M["temperatura_minima"]["grados"]) + " °C", "la mínima, en " + M["temperatura_minima"]["estacion"]])
    return C[:4]


def fuera_de_sitio(texto, d):
    """Balance del agua: cada cifra tiene que ser del embalse, río o comarca que nombra la frase (22 dic. 2026)."""
    if d.get("tipo") != "agua":
        return []
    E = [(re.escape(e["embalse"]), e) for e in d.get("embalses") or []]
    E += [("|".join(re.escape(p) for p in re.split(r"[(),]| y ", z["comarca"]) if len(p.strip()) > 3), z)
          for z in (d.get("lluvia_por_comarcas_radar") or {}).get("comarcas") or []]
    E += [(re.escape(r["rio"]) + "|" + "|".join(re.escape(e["sitio"]) + "|" + re.escape(re.split(r" en | ", e["sitio"], maxsplit=1)[-1]) for e in r["estaciones"]), r) for r in d.get("rios") or []]
    M = d.get("medidas_estaciones") or {}
    E += [("|".join([re.escape(p.strip()) for p in re.split(r"[(),]| y ", z["comarca"]) if len(p.strip()) > 3] + [re.escape(e["estacion"]) for e in z["estaciones"]]), z)
          for z in M.get("lluvia_por_comarcas") or []]
    comunes = [d.get("total_embalses") or {}, d.get("nieve") or {}, {k: v for k, v in M.items() if k != "lluvia_por_comarcas"}]
    mal = []
    for f in re.split(r"(?<=[.!?;])\s+", texto):
        C = [e for rx, e in E if re.search(r"\b(?:" + re.sub(r"\|\s*|\\ \|", "|", rx).strip() + r")", f)]
        limpia = re.sub(r"\b\d{1,2} de [a-z]+|\b\d{1,2}:\d{2}|\b(?:lunes|martes|miércoles|jueves|viernes|sábado|domingo) \d{1,2}", "", f)
        if not C or not numeros(limpia):
            continue
        if raros(limpia, C + comunes):
            mal.append(f.strip())
    return mal


# ---------------------------------------------------------------- una crónica
def escribe(d):
    datos = {k: v for k, v in d.items() if not k.startswith("_") and k not in ("clave", "cat")}
    msg = f"TIPO DE CRÓNICA: {TIPOS.get(d['tipo'], d['tipo'])}\n\nDATOS (JSON):\n" + json.dumps(datos, ensure_ascii=False, indent=1)
    R = json_de(llamar(SIS, msg, 2800 if d["tipo"] == "agua" else 1500))
    malos = raros(R.get("titulo", "") + "\n" + R.get("texto", ""), d)
    if malos:
        R2 = json_de(llamar(SIS, msg + "\n\nTU VERSIÓN ANTERIOR LLEVABA ESTAS CIFRAS QUE NO ESTÁN EN LOS DATOS: " + ", ".join(malos) +
                            ". Escríbela otra vez usando SOLO cifras que estén en el JSON, tal cual.", 1500))
        if R2.get("titulo") and R2.get("texto"):
            R = R2
        malos = raros(R.get("titulo", "") + "\n" + R.get("texto", ""), d)
    return R, malos


def c(x):
    return ("%g" % x).replace(".", ",") if isinstance(x, (int, float)) else str(x)


def resumen_datos(d):
    """Lista corta de los datos, para verlos al revisar (debajo del texto, en «Datos comparados»)."""
    L = []
    for r in (d.get("rios") or []) if d.get("tipo") != "agua" else []:
        for e in r["estaciones"][:3]:
            L.append(f"{e['sitio']}: de {c(e['antes'])} a {c(e['maximo'])} {e['unidad']} ({e['cuando_maximo']})"
                     + (f", aviso {e['aviso_maximo']}" if e.get("aviso_maximo") else ""))
    ll = d.get("lluvia_radar") or {}
    for p in (ll.get("pueblos") or [])[:3]:
        L.append(f"Lluvia (radar) {p['pueblo']}: {c(p['litros_m2'])} l/m²")
    for e in ((d.get("embalses") or []) if d.get("tipo") != "agua" else [])[:4]:
        L.append(f"{e['embalse']}: {c(e['ahora_hm3'])} hm³ ({'+' if (e.get('cambio_hm3') or 0) > 0 else ''}{c(e.get('cambio_hm3'))})")
    if d.get("tipo") == "agua":
        L = [f"{e['embalse']}: {c(e['antes_hm3'])} → {c(e['ahora_hm3'])} hm³ ({c(e.get('cambio_pct', 0))} %)" for e in d.get("embalses") or []]
        L += [f"{z['comarca']}: {c(z['litros_m2_media'])} l/m²" for z in (d.get("lluvia_por_comarcas_radar") or {}).get("comarcas") or []]
        L += [f"{z['comarca']} (medido): " + ", ".join(f"{e['estacion']} {e['litros_m2']}" for e in z["estaciones"]) + " l/m²" for z in (d.get("medidas_estaciones") or {}).get("lluvia_por_comarcas") or []]
        L += [f"{e['sitio']}: +{c(e['subida_m'])} m" for r in d.get("rios") or [] for e in r["estaciones"][:1] if e.get("subida_m")]
        return [{"dato": x, "coinciden": True} for x in L[:30]]
    return [{"dato": x, "coinciden": True} for x in L[:12]]


def tabla(d):
    """Todos los datos del balance del agua, para contrastarlo al revisar (1 ene. 2027, Sonia): [[título, [[nombre, texto], …]], …]."""
    if d.get("tipo") != "agua":
        return None
    n = lambda x: ("%g" % x).replace(".", ",").replace("-", "−")
    s = lambda x: ("+" if x > 0 else "") + n(x)
    T, M, R = [], d.get("medidas_estaciones") or {}, d.get("lluvia_por_comarcas_radar") or {}
    if M.get("lluvia_por_comarcas"):
        T.append(["Lluvia medida, del %s al %s" % (M["desde"], M["hasta"]),
                  [[z["comarca"], " · ".join("%s %s litros" % (e["estacion"], n(e["litros_m2"])) for e in z["estaciones"])] for z in M["lluvia_por_comarcas"]]])
    if R.get("comarcas"):
        T.append(["Lluvia estimada por el radar, del %s al %s" % (R["desde"], R["hasta"]),
                  [[z["comarca"], "%s litros de media · donde más, %s: %s" % (n(z["litros_m2_media"]), z["donde_mas"], n(z["litros_m2_donde_mas"]))] for z in R["comarcas"]]])
    if M.get("rachas_maximas"):
        T.append(["Viento", [[r["estacion"], "%s km/h · %s" % (n(r["km_h"]), r["dia"])] for r in M["rachas_maximas"]]])
    t = [[e["estacion"], "%s %s °C · %s" % (q, n(e["grados"]), e["dia"])] for q, e in (("máxima", M.get("temperatura_maxima")), ("mínima", M.get("temperatura_minima"))) if e]
    if t: T.append(["Temperaturas", t])
    if d.get("nieve"):
        T.append(["Nieve", [[d["nieve"]["sitio"], "%s cm a %s m · medida el %s" % (n(d["nieve"]["centimetros"]), n(d["nieve"]["altitud_m"]), d["nieve"]["medida_el"])]]])
    desde = " desde " + d["embalses_y_rios_medidos_desde"] if d.get("embalses_y_rios_medidos_desde") else ""
    def emb(e):
        x = "de %s a %s hm³ (%s hm³" % (n(e["antes_hm3"]), n(e["ahora_hm3"]), s(e["cambio_hm3"]))
        x += ", %s %%)" % s(e["cambio_pct"]) if e.get("cambio_pct") is not None else ")"
        return x + (" · lleno al %s %%" % n(e["llenado_ahora_pct"]) if e.get("llenado_ahora_pct") is not None else "")
    E = [[e["embalse"], emb(e)] for e in d.get("embalses") or []]
    if d.get("total_embalses"): E.append(["Total", emb(d["total_embalses"])])
    if E: T.append(["Pantanos" + desde, E])
    def rio(e):
        L = []
        if e.get("subida_m") is not None:
            L.append("nivel de %s a %s m (%s m), ahora %s m" % (n(e["nivel_antes_m"]), n(e["nivel_maximo_m"]), s(e["subida_m"]), n(e["nivel_ahora_m"])))
        if e.get("caudal_maximo_m3s") is not None:
            L.append("caudal de %s a %s m³/s" % (n(e["caudal_antes_m3s"]), n(e["caudal_maximo_m3s"])) + (" (%s %%)" % s(e["caudal_subida_pct"]) if e.get("caudal_subida_pct") is not None else ""))
        if e.get("cuando_maximo"): L.append("máximo " + e["cuando_maximo"])
        if e.get("tendencia"): L.append(e["tendencia"])
        if e.get("aviso_maximo"): L.append("aviso " + str(e["aviso_maximo"]))
        return " · ".join(L)
    F = [[e["sitio"], rio(e)] for r in d.get("rios") or [] for e in r["estaciones"]]
    if F: T.append(["Ríos" + desde, F])
    return T


def main():
    try:
        J = baja(URL)
    except Exception as e:
        print("No se pudieron bajar los datos de las crónicas (¿servidor de casa apagado?):", e); return
    items = J.get("items") or []
    try:
        B = json.load(open(ARCH, encoding="utf-8"))
    except Exception:
        B = {"items": []}
    B.setdefault("items", [])
    ya = {x.get("clave") for x in B["items"] if x.get("clave")}
    nuevas = 0
    ahora = datetime.datetime.utcnow()
    for d in items:
        if d.get("clave") in ya or d.get("tipo") not in TIPOS:
            continue
        try:
            d = prepara(d)
            R, malos = escribe(d)
        except IAError as e:
            avisar_error(e); break
        t, x = (R.get("titulo") or "").strip(), (R.get("texto") or "").strip()
        if not t or not x:
            print("  la IA no ha devuelto crónica para", d["clave"]); continue
        du = ["Crónica con datos propios de BasatiNA: revisa que se entiende bien antes de publicar."]
        for f in fuera_de_sitio(x, d):
            du.append("❌ Mira esta frase: lleva una cifra que no es de lo que nombra: «" + f + "»")
        if malos:
            du.append("❌ Cifras que NO están en los datos (corrígelas o quítalas): " + ", ".join(malos))
        WEB = {"Meteo": "https://meteo.navarra.es", "AEMET": "https://www.aemet.es", "SAIH": "https://www.saihebro.com"}
        fu = [{"f": f, "u": next((v for k, v in WEB.items() if f.startswith(k)), "https://basatina.es"), "t": "Datos recogidos por BasatiNA"} for f in d.get("fuentes", [])]
        B["items"].insert(0, {"id": hashlib.sha1(d["clave"].encode()).hexdigest()[:12], "clave": d["clave"],
                              "creada": ahora.strftime("%Y-%m-%dT%H:%MZ"), "estado": "duda",
                              "titulo": t[:120], "texto": x[:4500], "pueblo": "Navarra", "cat": d.get("cat", "El tiempo"),
                              "fuentes": fu, "leidas": [], "cifras": cifras(d), "datos": resumen_datos(d), "tabla": tabla(d), "dudas": du, "copias": [],
                              "auto_v": 2, "auto_motivo": "crónica con datos propios: siempre revisada a mano" if A_MANO else ""})
        nuevas += 1
        print("  + crónica", d["clave"], "·", t, "· cifras raras:", malos or "ninguna")
    if not nuevas:
        print("Crónicas: nada nuevo"); return
    os.makedirs(os.path.dirname(ARCH) or ".", exist_ok=True)
    json.dump(B, open(ARCH, "w", encoding="utf-8"), ensure_ascii=False, indent=1)
    avisar("📰 IA: hay una crónica de BasatiNA para revisar",
           f"Hay {nuevas} crónica(s) nueva(s) escrita(s) con los datos de BasatiNA (ríos, embalses, lluvia). "
           "Revísalas en la app: Noticias → Borradores de la IA (modo Administrador).")


if __name__ == "__main__":
    main()
