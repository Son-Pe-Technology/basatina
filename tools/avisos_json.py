"""
⚠️ Avisos de AEMET en Navarra para la web y los iPhone (31 dic. 2026)

La app de Android lee Meteoalarm directamente. Un navegador no puede (Meteoalarm no da permiso a otras webs), y en basatina.es
salía siempre «No se pudieron leer los avisos». Este programa la lee desde GitHub y deja solo lo de Navarra en
«pub/avisos.json», que se publica en la rama «tiempo-casa» (.github/workflows/tiempo-casa.yml) y lee avisosFetch (index.html).

Si Meteoalarm no contesta NO se toca el archivo: la app mira «gen» y, si tiene más de 3 horas, dice que no se han podido leer.
Nunca se escribe una lista vacía por un fallo: «sin avisos» solo si Meteoalarm ha contestado con su lista entera.

2 ene. 2027 (Pedro: «una principal y dos de reserva»): primero se leen en la propia web de AEMET (canal RSS de Navarra → archivo «Estado
completo», un .tar.gz con un CAP por aviso) y, si falla, en Meteoalarm, que los recoge de ahí y va con retraso: ese día, media hora después,
le faltaba el aviso de nieve del Pirineo del día 4. La app hace lo mismo en directo (avAemet en index.html) y, si no puede, lee esta copia.
«python3 tools/avisos_json.py --compara» enseña los dos sin escribir nada.
"""
import calendar, io, json, os, re, sys, tarfile, time, urllib.request

FEED = "https://feeds.meteoalarm.org/feeds/meteoalarm-legacy-atom-spain"
AEMET = "https://www.aemet.es/documentos_d/eltiempo/prediccion/avisos/rss/CAP_AFAP7431_RSS.xml"


def baja(u):
    return urllib.request.urlopen(urllib.request.Request(u, headers={"User-Agent": "BasatiNA/1.0 (+https://basatina.es)"}), timeout=40).read(20_000_000)


def meteoalarm():
    return lee(baja(FEED).decode("utf-8", "replace"))


def aemet():
    """Los avisos en vigor o previstos, de la web de AEMET, con la misma forma que lee()."""
    t = baja(AEMET).decode("utf-8", "replace")
    m = re.search(r"https://www\.aemet\.es/[^<\"\s]+_(\d{14})_AFAP7431\.tar\.gz", t)
    if "</rss>" not in t or not m: raise ValueError("el canal de AEMET no trae el estado completo")
    # AEMET lo rehace al menos una vez al día: si es más viejo, no vale para decir «sin avisos»
    if time.time() - calendar.timegm(time.strptime(m.group(1), "%Y%m%d%H%M%S")) > 30 * 3600: raise ValueError("el estado completo de AEMET es viejo: " + m.group(1))
    L = []; n = 0
    with tarfile.open(fileobj=io.BytesIO(baja(m.group(0)))) as z:
        for f in z:
            if not f.isfile() or not f.name.endswith(".xml"): continue
            x = z.extractfile(f).read(2_000_000).decode("utf-8", "replace"); n += 1
            if "</alert>" not in x: raise ValueError("aviso a medias: " + f.name)
            g = lambda s, tag: (lambda r: r.group(1).strip() if r else "")(re.search("<%s>([\\s\\S]*?)</%s>" % (tag, tag), s))
            if g(x, "status") != "Actual" or g(x, "msgType") == "Cancel": continue
            # el bloque en inglés: trae el tipo de aviso como Meteoalarm, que es lo que la app sabe traducir
            i = next((b for b in re.findall(r"<info>[\s\S]*?</info>", x) if "<language>en" in b), "")
            if not i: raise ValueError("aviso sin el bloque esperado: " + f.name)
            if g(i, "severity") == "Minor": continue          # verde: «sin riesgo»
            for a in re.findall(r"<areaDesc>([\s\S]*?)</areaDesc>", i):
                L.append({"areaDesc": a.strip(), "severity": g(i, "severity"), "event": g(i, "event"), "title": g(i, "headline"),
                          "onset": g(i, "onset"), "effective": g(i, "effective"), "expires": g(i, "expires")})
    if not n: raise ValueError("el estado completo de AEMET viene vacío")
    return L


def avisos():
    """(de dónde, lista). AEMET y, si falla, Meteoalarm. Si fallan los dos, el error."""
    try: return "AEMET", aemet()
    except Exception as e: print("La web de AEMET no vale:", type(e).__name__, e, "→ se pregunta a Meteoalarm")
    return "Meteoalarm", meteoalarm()


def lee(t):
    # la lista entera: empieza por <feed y acaba por </feed> (a medias no vale)
    if "<feed" not in t or "</feed>" not in t:
        raise ValueError("Meteoalarm no ha devuelto la lista entera")
    def g(e, tag):
        m = re.search(r"<(?:cap:)?" + tag + r"[^>]*>([\s\S]*?)</(?:cap:)?" + tag + ">", e, re.I)
        return re.sub(r"<!\[CDATA\[|\]\]>", "", m.group(1)).strip() if m else ""
    L = []
    for e in re.findall(r"<entry[\s\S]*?</entry>", t, re.I):
        a = {k: g(e, k) for k in ("areaDesc", "severity", "event", "title", "onset", "effective", "expires")}
        if re.search("navarr", a["areaDesc"], re.I) and g(e, "status") in ("", "Actual") and g(e, "message_type") != "Cancel":
            L.append(a)
    return L


if __name__ == "__main__":
    sal = os.environ.get("BN_SALIDA", "pub/avisos.json")
    if "--compara" in sys.argv:
        for n, f in (("Meteoalarm", meteoalarm), ("AEMET", aemet)):
            print(n); [print("  ", a["areaDesc"], "|", a["severity"], "|", a["event"], "|", a["onset"], "→", a["expires"]) for a in sorted(f(), key=lambda a: (a["areaDesc"], a["expires"]))]
        sys.exit(0)
    try:
        de, L = avisos()
    except Exception as e:
        print("Avisos de AEMET: no se han podido leer, se deja el archivo anterior:", e)
        sys.exit(0)
    with open(sal, "w", encoding="utf-8") as f:
        json.dump({"gen": int(time.time()), "f": de, "L": L}, f, ensure_ascii=False)
    print("Avisos de AEMET en Navarra (%s):" % de, len(L))
