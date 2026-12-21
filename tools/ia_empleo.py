"""
💼🤖 «Empleo en Navarra»: noticia de las ofertas nuevas del Servicio Navarro de Empleo, los lunes, miércoles y
viernes por la mañana (21 dic. 2026, lo pidió Pedro).

  python3 tools/ia_empleo.py             la escribe si toca (lunes, miércoles o viernes, de 7 a 12 h, y aún no está)
  python3 tools/ia_empleo.py --ya        la escribe ahora mismo (para probar; se publica igual)
  python3 tools/ia_empleo.py --ver       enseña los datos y la noticia, sin publicar nada

Datos: pub/ofertas.json, que acaba de dejar tools/empleo_sne.py (el workflow empleo.yml lanza los dos seguidos).
«Nuevas» = las que el robot ha visto por primera vez desde la noticia anterior.
Como siempre: la IA escribe SOLO con esos datos y se comprueba cada cifra. Si cuadra, se publica sola y sustituye
a la anterior (una lista de ofertas vieja no sirve); si no, va a Borradores de la IA. La traduce al euskera
tools/ia_euskera.py en la siguiente pasada del robot de la IA.
"""
import json, os, re, sys, datetime
from collections import Counter
from zoneinfo import ZoneInfo

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from ia import llamar, json_de, avisar, avisar_error, IAError
from ia_cronicas import raros

MAD = ZoneInfo("Europe/Madrid")
OFERTAS = os.path.join(os.environ.get("EMPLEO_PUB", "pub"), "ofertas.json")
PUB = "noticias/ia_publicadas.json"
BORR = os.environ.get("IA_ARCH", "priv/ia_borradores.json")
DIAS_PUB = (0, 2, 4)                 # lunes, miércoles y viernes
DESTACADAS = 8
MESES = ["enero", "febrero", "marzo", "abril", "mayo", "junio", "julio", "agosto", "septiembre", "octubre", "noviembre", "diciembre"]
DIAS = ["lunes", "martes", "miércoles", "jueves", "viernes", "sábado", "domingo"]

SIS = """Eres BasatiNA, una app sin ánimo de lucro de Navarra. Escribe la noticia «Empleo en Navarra» con las ofertas
nuevas del Servicio Navarro de Empleo – Nafar Lansare, con los DATOS que te paso en JSON. Reglas, sin excepción:
- Usa SOLO esos datos. No inventes empresas, sueldos, requisitos ni plazos. Copia las cifras tal cual.
- Empieza con cuántas ofertas nuevas hay, dónde se concentran y cuántas son sin experiencia.
- Luego cuenta las ofertas destacadas: puesto, pueblo, y lo que traigan de sueldo, jornada, experiencia y plazo.
  Si una no trae sueldo, no lo menciones. Escribe los puestos con naturalidad («se busca un peón de limpieza en Estella»).
- Tono cercano y útil, sin exagerar («gran oportunidad», «no te lo pierdas» prohibidos). Castellano de España. Sin emojis.
- No digas nada de cómo es la empresa ni el trabajo más allá de los datos.
- Titular de menos de 90 caracteres que empiece por «Empleo en Navarra:».
- Texto de 3 a 6 párrafos cortos, separados con una línea en blanco.
- Termina con: «Todas las ofertas, con sus requisitos y el botón para apuntarse, están en la pantalla Empleo de BasatiNA.
  Fuente: Servicio Navarro de Empleo – Nafar Lansare.»
Responde SOLO con este JSON: {"titulo":"…","texto":"…"}"""


def fecha(d):
    return f"{d.day} de {MESES[d.month - 1]}"


def dia_de(s):
    try:
        return datetime.datetime.strptime(s, "%d/%m/%Y").date()
    except (TypeError, ValueError):
        return None


def corto(s, n=70):
    s = re.sub(r"\s+", " ", s or "").strip(" .")
    return s if len(s) <= n else s[:n].rsplit(" ", 1)[0] + "…"


def tiene_sueldo(o):
    return bool(re.search(r"\d", (o.get("f") or {}).get("salario", "")))


def datos_noticia(J, desde):
    """Las cifras y las ofertas destacadas para la IA."""
    L = J["ofertas"]
    nuevas = [o for o in L if o.get("vista", "") > desde] if desde else []
    if not desde or not nuevas:
        hace3 = datetime.datetime.now(MAD).date() - datetime.timedelta(days=3)
        nuevas = [o for o in L if (dia_de(o.get("desde")) or hace3) >= hace3]
    nuevas = [o for o in nuevas if not re.search(r"NO CLICAR", o.get("t", ""), re.I)]
    sin = [o for o in nuevas if re.search(r"sin experiencia", (o.get("f") or {}).get("exp", ""), re.I)]
    zonas = Counter(o.get("z") or "otros sitios" for o in nuevas).most_common()
    # destacadas: primero las que dicen el sueldo, de comarcas distintas, y que haya alguna sin experiencia
    orden = sorted(nuevas, key=lambda o: (not tiene_sueldo(o), o not in sin, -o["id"]))
    dest, usadas = [], Counter()
    for o in orden:
        if len(dest) >= DESTACADAS:
            break
        if usadas[o.get("z")] >= 3:
            continue
        usadas[o.get("z")] += 1
        f = o.get("f") or {}
        h = dia_de(o.get("hasta"))
        x = {"puesto": corto(o["t"], 90), "pueblo": o["pueblo"], "plazas": o.get("plazas", 1),
             "experiencia": f.get("exp"), "jornada": f.get("jornada"), "sueldo": corto(f.get("salario"), 60) if tiene_sueldo(o) else None,
             "apuntarse_hasta": fecha(h) if h else None}
        dest.append({k: v for k, v in x.items() if v})
    hoy = datetime.datetime.now(MAD).date()
    return {"dia": f"{DIAS[hoy.weekday()]} {fecha(hoy)}", "ofertas_abiertas_en_total": J.get("total", len(L)),
            "ofertas_nuevas": len(nuevas), "nuevas_sin_experiencia": len(sin),
            "nuevas_por_comarca": [{"comarca": z, "ofertas": n} for z, n in zonas],
            "destacadas": dest}


def main():
    ahora = datetime.datetime.now(MAD)
    ver, ya = "--ver" in sys.argv, "--ya" in sys.argv
    if not (ver or ya) and (ahora.weekday() not in DIAS_PUB or not 7 <= ahora.hour < 12):
        print("Hoy no toca la noticia de empleo"); return
    idn = "empleo-" + ahora.date().isoformat()
    try:
        P = json.load(open(PUB, encoding="utf-8"))
    except Exception:
        P = {"items": []}
    P.setdefault("items", [])
    if not ver and any(x.get("id") == idn for x in P["items"]):
        print("La noticia de empleo de hoy ya está"); return
    try:
        J = json.load(open(OFERTAS, encoding="utf-8"))
    except Exception as e:
        print("No hay ofertas:", e); return
    previa = max((x.get("pub", "") for x in P["items"] if str(x.get("id", "")).startswith("empleo-")), default="")
    d = datos_noticia(J, previa)
    if d["ofertas_nuevas"] < 3:
        print("Solo %d ofertas nuevas: hoy no hay noticia" % d["ofertas_nuevas"]); return
    msg = "DATOS (JSON):\n" + json.dumps(d, ensure_ascii=False, indent=1)
    try:
        R = json_de(llamar(SIS, msg, 1800))
        malos = raros(R.get("titulo", "") + "\n" + R.get("texto", ""), d)
        if malos:
            R2 = json_de(llamar(SIS, msg + "\n\nTU VERSIÓN ANTERIOR LLEVABA CIFRAS QUE NO ESTÁN EN LOS DATOS: " + ", ".join(malos) +
                                ". Escríbela otra vez usando SOLO cifras del JSON, tal cual.", 1800))
            if R2.get("titulo") and R2.get("texto"):
                R = R2
            malos = raros(R.get("titulo", "") + "\n" + R.get("texto", ""), d)
    except IAError as e:
        avisar_error(e); return
    t, x = (R.get("titulo") or "").strip()[:120], (R.get("texto") or "").strip()[:4500]
    if not t or not x:
        print("La IA no ha devuelto la noticia"); return
    if ver:
        print(msg); print("\n" + t + "\n\n" + x + "\n\nCifras raras:", malos or "ninguna"); return
    pub = datetime.datetime.utcnow().strftime("%Y-%m-%dT%H:%MZ")
    fu = [{"f": "Servicio Navarro de Empleo – Nafar Lansare", "u": J.get("web", "https://administracionelectronica.navarra.es/EmpleoIntermediacion/listadodeofertas")}]
    if malos:
        try:
            B = json.load(open(BORR, encoding="utf-8"))
        except Exception:
            B = {"items": []}
        B.setdefault("items", []).insert(0, {"id": idn, "clave": idn, "creada": pub, "estado": "duda", "titulo": t, "texto": x,
                                             "pueblo": "Navarra", "cat": "Economía", "fuentes": [dict(f, t="Ofertas") for f in fu],
                                             "leidas": [], "datos": [], "copias": [], "auto_v": 2,
                                             "auto_motivo": "empleo: alguna cifra no cuadra",
                                             "dudas": ["❌ Cifras que NO están en los datos: " + ", ".join(malos)]})
        os.makedirs(os.path.dirname(BORR) or ".", exist_ok=True)
        json.dump(B, open(BORR, "w", encoding="utf-8"), ensure_ascii=False, indent=1)
        avisar("💼 IA: la noticia de empleo no se ha publicado", "Alguna cifra no cuadraba con las ofertas. Está en Noticias → Borradores de la IA.")
        print("A revisión: cifras raras", malos); return
    P["items"] = [y for y in P["items"] if not str(y.get("id", "")).startswith("empleo-")]
    P["items"].insert(0, {"id": idn, "pub": pub, "titulo": t, "texto": x, "pueblo": "Navarra", "cat": "Economía",
                          "fuentes": fu, "auto": True, "ir": "empleo"})
    P["items"] = P["items"][:120]
    json.dump(P, open(PUB, "w", encoding="utf-8"), ensure_ascii=False, indent=1)
    print("✅ Publicada:", t)


if __name__ == "__main__":
    main()
