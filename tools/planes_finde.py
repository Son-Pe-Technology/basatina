"""🎭 «Planes para el fin de semana»: borrador semanal (22 dic. 2026, idea de Pedro)

SIN inteligencia artificial: es una plantilla que se rellena con la Agenda cultural (agenda/cultura.json), la cartelera de
cine (web/ocio.js) y la previsión de Open-Meteo. NUNCA se publica sola: va a Borradores desde el miércoles a las 16 h,
Pedro o Sonia añaden lo que han averiguado de las obras y la publican (por eso se firma «Redacción BasatiNA» a secas).
Lo lanza ia.yml en cada pasada (cada 2 horas):
  · Miércoles desde las 16 h: crea el borrador (uno por fin de semana).
  · Hasta el domingo, mientras siga en Borradores: si nadie ha tocado el texto, lo rehace entero (agenda y cartelera al día);
    si alguien lo ha tocado, solo cambia la línea que empieza por «El tiempo para la calle:».
  · Publicada: sábado y domingo renueva esa misma línea, y ninguna otra cosa.
  · El lunes, si no se publicó, se descarta.
Especiales (Olentzero, cabalgatas…): si un borrador lleva el campo «tiempo» = [[texto, día, hora inicial, hora final, latitud, longitud]…],
esa misma línea se renueva en cada pasada, en Borradores y también ya publicada, hasta que pasa el último día.
  python3 tools/planes_finde.py --ver   lo enseña sin guardar nada (con --fecha AAAA-MM-DD se elige el día)"""
import datetime, hashlib, json, os, re, sys, urllib.request
from collections import Counter
from zoneinfo import ZoneInfo

BORR = os.environ.get("IA_ARCH", "priv/ia_borradores.json")
PUB = "noticias/ia_publicadas.json"
MESES = "enero febrero marzo abril mayo junio julio agosto septiembre octubre noviembre diciembre".split()
LINEA = "El tiempo para la calle:"
TIPO = {"teatro": "teatro", "concierto": "concierto", "danza": "danza", "coro": "música coral", "cine": "cine"}
SOSO = re.compile(r"^(teatro|concierto|cine|danza|espect[aá]culo|actividad(es)?|m[uú]sica|navidad)\W*$", re.I)
CALLE = re.compile(r"en la calle|pasacalles|al aire libre|kalejira|cabalgata|desfile", re.I)
PEQUES = re.compile(r"familiar|cuentacuentos|infantil|t[ií]teres|marionetas|circo|cirque|magia", re.I)

def lista(L):
    return L[0] if len(L) == 1 else ", ".join(L[:-1]) + (" e " if re.match(r"h?i(?!e)", L[-1], re.I) else " y ") + L[-1]
def limpia(t):
    t = re.sub(r"^Navidad( \d{4})?\s*[.\-–:]\s*", "", t.strip())
    t = re.sub(r"^(Espect[aá]culo familiar|Concierto|Teatro|Cine)\s*[.\-–:]\s*", "", t)
    t = re.sub(r"^Concierto (de )?(?=\S)", "", t)
    return re.sub(r'"([^"]+)"', r"«\1»", t).strip()
def sitio(e):
    s = re.sub(r"\s+-\s+(Palacio de Congresos.*|Antigua Estación.*)$", "", e.get("lugar") or "")
    if not s: return " en " + e["pueblo"] if e.get("pueblo") else ""
    art = "" if re.match(r"(Baluarte|Civivox|Zentral|Imagine|Golem)", s) else "la " if re.match(r"(Sala|Casa|Biblioteca|Iglesia|Plaza|Galer[ií]a|Ciudadela)", s) else "el " if re.match(r"(Teatro|Auditorio|Centro|Palacio|Museo|Parque|Navarra Arena)", s) else ""
    p = e.get("pueblo") or ""
    return " en " + art + s + (" (%s)" % p if p and p != "Pamplona" and p not in s else "")   # el pueblo, si la sala no lo dice

def tiempo(dias, pt=(42.8125, -1.6458)):
    u = ("https://api.open-meteo.com/v1/forecast?latitude=%s&longitude=%s&hourly=temperature_2m,precipitation_probability,wind_speed_10m"
         "&timezone=Europe%%2FMadrid&start_date=%s&end_date=%s" % (pt[0], pt[1], dias[0], dias[-1]))
    try:
        H = json.loads(urllib.request.urlopen(urllib.request.Request(u, headers={"User-Agent": "BasatiNA"}), timeout=60).read())["hourly"]
    except Exception as e:
        print("Sin previsión:", type(e).__name__); return ""
    P = []
    for d in dias:
        I = [i for i, t in enumerate(H["time"]) if t[:10] == d.isoformat() and 11 <= int(t[11:13]) <= 20 and H["temperature_2m"][i] is not None]
        if not I: return ""
        T = [H["temperature_2m"][i] for i in I]; v = lambda k: round(max(H[k][i] or 0 for i in I))
        P.append("%s, entre %d y %d °C, %d %% de probabilidad de lluvia y viento de hasta %d km/h" % (("el sábado" if d.weekday() == 5 else "el domingo"), round(min(T)), round(max(T)), v("precipitation_probability"), v("wind_speed_10m")))
    return LINEA + " " + "; ".join(P) + " (previsión para Pamplona, de 11:00 a 20:00)."

def tiempo_actos(A):
    """A = [[«el jueves en Pamplona», «2026-12-24», 18, 21, lat, lon], …]: el tiempo de cada acto a sus horas"""
    P = []
    for txt, dia, h1, h2, la, lo in A:
        u = ("https://api.open-meteo.com/v1/forecast?latitude=%s&longitude=%s&hourly=temperature_2m,precipitation_probability,wind_speed_10m"
             "&timezone=Europe%%2FMadrid&start_date=%s&end_date=%s" % (la, lo, dia, dia))
        try:
            H = json.loads(urllib.request.urlopen(urllib.request.Request(u, headers={"User-Agent": "BasatiNA"}), timeout=60).read())["hourly"]
        except Exception as e:
            print("Sin previsión:", type(e).__name__); return ""
        I = [i for i, t in enumerate(H["time"]) if h1 <= int(t[11:13]) <= h2 and H["temperature_2m"][i] is not None]
        if not I: return ""
        T = [H["temperature_2m"][i] for i in I]; a, b = round(min(T)), round(max(T)); v = lambda k: round(max(H[k][i] or 0 for i in I))
        P.append("%s, de %d:00 a %d:00, %s, %d %% de probabilidad de lluvia y viento de hasta %d km/h" % (txt, h1, h2, "%d °C" % a if a == b else "entre %d y %d °C" % (a, b), v("precipitation_probability"), v("wind_speed_10m")))
    return LINEA + " " + "; ".join(P) + "." if P else ""

def especiales(L, hoy):
    """Renueva la línea del tiempo de los borradores especiales y de los ya publicados. Devuelve si han cambiado los borradores."""
    cambio = False
    for v in L:
        if not v.get("tiempo") or v["estado"] not in ("borrador", "publicada") or max(a[1] for a in v["tiempo"]) < hoy.isoformat(): continue
        tm = tiempo_actos(v["tiempo"])
        if not tm: continue
        if v["estado"] == "borrador":
            if cambia_tiempo(v, tm): cambio = True; print("Tiempo renovado en el borrador:", v["titulo"])
        else:
            D = json.load(open(PUB, encoding="utf-8")); p = next((x for x in D["items"] if x["id"] == v["id"]), None)
            if p and cambia_tiempo(p, tm):
                json.dump(D, open(PUB, "w", encoding="utf-8"), ensure_ascii=False, indent=1); print("Tiempo renovado en la noticia:", v["titulo"])
    return cambio

def cartelera():
    try:
        s = open("web/ocio.js", encoding="utf-8").read(); i = s.index('"cines":')
        C = json.JSONDecoder().raw_decode(s[i + 8:])[0]
    except Exception as e:
        print("Sin cartelera:", type(e).__name__); return [], []
    N, G = Counter(), {}
    for c in C:
        for p in c.get("p", []):
            if p.get("s") or p.get("s1"): N[p["t"]] += 1; G[p["t"]] = p.get("g", "")
    L = [t for t, _ in sorted(N.items(), key=lambda z: (-z[1], z[0]))]
    ani = [t for t in L if "animaci" in G[t].lower()]
    return [t for t in L if t not in ani][:5], ani[:3]

def hacer(hoy):
    sab = hoy + datetime.timedelta(days=(5 - hoy.weekday()) if hoy.weekday() < 6 else -1)
    dias = [sab, sab + datetime.timedelta(days=1)]
    E = json.load(open("agenda/cultura.json", encoding="utf-8"))["eventos"]
    parr, usados, avisos, calle, hay = [], [], [], {}, 0
    for d in dias:
        nd = "Sábado" if d.weekday() == 5 else "Domingo"
        hoyE = [e for e in E if e["f"] == d.isoformat()]
        calle[nd.lower()] = [e for e in hoyE if CALLE.search(e["t"])]
        L = [e for e in hoyE if e.get("cat") in TIPO and not CALLE.search(e["t"])]
        for e in L:
            if SOSO.match(e["t"]): avisos.append("Sin nombre en la agenda (mira el enlace): %s, %s%s" % (e["t"], nd.lower(), sitio(e)))
        usados += [e for e in L if SOSO.match(e["t"])]
        L = [e for e in L if not SOSO.match(e["t"])]
        # primero lo que tiene hora y sitio; como mucho cuatro por día, sin repetir más de dos del mismo tipo
        L.sort(key=lambda e: (not (e.get("h") and e.get("lugar")), not e.get("h"), e.get("h") or "99"))
        # 23 dic. 2026: repartido entre Pamplona (hasta 3) y los pueblos (hasta 4, uno por pueblo), con la Red de Teatros
        C, S, vistos = Counter(), [], set()
        pam = [e for e in L if (e.get("pueblo") or "Pamplona").startswith("Pamplona")]
        for e in pam:
            if sum(C.values()) < 3 and C[e["cat"]] < 2: S.append(e); C[e["cat"]] += 1
        fuera = [e for e in L if e not in pam]
        for e in sorted(fuera, key=lambda e: Counter(x["cat"] for x in fuera)[e["cat"]]):   # primero los tipos con menos actos
            if len(vistos) < 4 and e["pueblo"] not in vistos: S.append(e); vistos.add(e["pueblo"])
        S.sort(key=lambda e: e.get("h") or "99")
        if not S: continue
        hay += len(S); usados += S
        fr = []
        for e in S:
            t = limpia(e["t"]); t = "«%s»" % t if "«" not in t and (e["cat"] == "cine" or PEQUES.search(e["t"])) else t   # los artistas, sin comillas
            tipo = "para ir en familia" if PEQUES.search(e["t"]) else "humor" if re.search("humor", e.get("desc") or "", re.I) else TIPO[e["cat"]]
            tipo += ", " + e["precio"].split(" (")[0].replace("Gratis", "gratis") if e.get("precio") else ""
            fr.append("%s, %s (%s)%s." % ("A las " + e["h"] if e.get("h") else "Con la hora por confirmar", t, tipo, sitio(e)))
        parr.append("%s %d. %s" % (nd, d.day, " ".join(fr)))
    fc = []
    for nd, L in calle.items():
        N = []
        for e in L:
            n = re.sub(r"^.*?en la calle[.:\-\s]*", "", e["t"], flags=re.I)
            n = re.sub(r"^Actuaci[oó]n (de la |de los |de las |del |de )", "", n, flags=re.I).strip()
            n = re.sub(r'"([^"]+)"', r"«\1»", n)
            if n and n not in N: N.append(n[:1].upper() + n[1:])
        if N: fc.append("el %s, %s" % (nd, lista(N[:4])))
        usados += L[:4]
    if fc: parr.append("En la calle: " + "; ".join(fc) + ".")
    pel, ani = cartelera()
    if pel: parr.append("En el cine siguen en cartelera, entre otras, " + lista(["«%s»" % t for t in pel]) + "." + (" Para los peques, " + lista(["«%s»" % t for t in ani]) + "." if ani else ""))
    if not hay and not fc: return None
    tm = tiempo(dias)
    if tm: parr.insert(len(parr) - (1 if pel else 0), tm)
    sitios = {e.get("pueblo") for e in usados}
    donde = "Pamplona" if sitios <= {"Pamplona"} else "Navarra"
    mes = "%d y %d de %s" % (dias[0].day, dias[1].day, MESES[dias[1].month - 1]) if dias[0].month == dias[1].month else "%d de %s y %d de %s" % (dias[0].day, MESES[dias[0].month - 1], dias[1].day, MESES[dias[1].month - 1])
    parr.insert(0, "Teatro, música, cine y planes en la calle: una selección de lo que se puede hacer en %s el %s." % (donde, mes))
    parr.append("Los horarios pueden cambiar: antes de salir, mira la Agenda de BasatiNA.")
    sin = [e for e in usados if not e.get("h") and not CALLE.search(e["t"])]
    if sin: avisos.append("Sin hora en la agenda: " + "; ".join(limpia(e["t"]) for e in sin))
    if any(calle.values()): avisos.append("Los actos de la calle vienen sin hora ni sitio: están en el enlace de cada uno.")
    avisos.insert(0, "Añade lo que averigües de cada obra (de qué va, quién actúa, precio) con tus palabras, sin copiar la web.")
    F, vis = [], set()
    for e in usados:
        if e.get("url") and e["url"] not in vis: vis.add(e["url"]); F.append({"f": e.get("src") or "Agenda", "u": e["url"], "t": limpia(e["t"])})
    if pel: F.append({"f": "eCartelera", "u": "https://www.ecartelera.com/cines/", "t": "cartelera de los cines"})
    if tm: F.append({"f": "Open-Meteo", "u": "https://open-meteo.com/", "t": "previsión del tiempo"})
    clave = "planes-" + dias[0].isoformat()
    return {"id": hashlib.sha1(clave.encode()).hexdigest()[:12], "clave": clave, "estado": "borrador", "titulo": "Planes para el fin de semana en " + donde,
            "texto": "\n\n".join(parr), "cat": "Cultura", "pueblo": donde, "fuentes": F, "leidas": ["Agenda de BasatiNA"], "dudas": avisos,
            "auto_motivo": "esta se publica siempre a mano"}

def cambia_tiempo(x, tm):
    P = x["texto"].split("\n\n")
    for i, p in enumerate(P):
        if p.startswith(LINEA) and tm and p != tm:
            P[i] = tm; x["texto"] = "\n\n".join(P); return True
    return False

def main():
    a = datetime.datetime.now(ZoneInfo("Europe/Madrid"))
    if "--fecha" in sys.argv: a = datetime.datetime.fromisoformat(sys.argv[sys.argv.index("--fecha") + 1] + "T17:00")
    if "--ver" in sys.argv:
        n = hacer(a.date()); print(json.dumps(n, ensure_ascii=False, indent=1) if n else "Sin actos"); print(n and n["texto"]); return
    wd, ahora = a.weekday(), datetime.datetime.now(datetime.timezone.utc).strftime("%Y-%m-%dT%H:%MZ")
    B = json.load(open(BORR, encoding="utf-8")); L = B.setdefault("items", [])
    cambio = especiales(L, a.date())
    for x in L:   # el lunes ya no sirve
        if str(x.get("clave", "")).startswith("planes-") and x["estado"] == "borrador" and a.date() > datetime.date.fromisoformat(x["clave"][7:]) + datetime.timedelta(days=1):
            x["estado"] = "descartada"; cambio = True
    if wd >= 3 or (wd == 2 and a.hour >= 16):
        n = hacer(a.date())
        v = next((x for x in L if n and x.get("clave") == n["clave"]), None)
        if n and not v:
            n.update(creada=ahora, base=n["texto"]); L.insert(0, n); cambio = True; print("Borrador nuevo:", n["clave"])
        elif n and v["estado"] == "borrador":
            tm = next((p for p in n["texto"].split("\n\n") if p.startswith(LINEA)), "")
            if v["texto"] == v.get("base") and v["titulo"] == n["titulo"]:
                if v["texto"] != n["texto"]: v.update(texto=n["texto"], base=n["texto"], fuentes=n["fuentes"], dudas=n["dudas"]); cambio = True; print("Borrador al día")
            elif cambia_tiempo(v, tm): cambio = True; print("Texto tocado a mano: solo se cambia el tiempo")
        elif n and v["estado"] == "publicada" and wd >= 5:
            tm = next((p for p in n["texto"].split("\n\n") if p.startswith(LINEA)), "")
            D = json.load(open(PUB, encoding="utf-8")); p = next((x for x in D["items"] if x["id"] == v["id"]), None)
            if p and cambia_tiempo(p, tm):
                json.dump(D, open(PUB, "w", encoding="utf-8"), ensure_ascii=False, indent=1); print("Tiempo renovado en la noticia publicada")
    if cambio: json.dump(B, open(BORR, "w", encoding="utf-8"), ensure_ascii=False, indent=1)

if __name__ == "__main__": main()
