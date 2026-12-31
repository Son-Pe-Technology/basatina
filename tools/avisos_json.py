"""
⚠️ Avisos de AEMET en Navarra para la web y los iPhone (31 dic. 2026)

La app de Android lee Meteoalarm directamente. Un navegador no puede (Meteoalarm no da permiso a otras webs), y en basatina.es
salía siempre «No se pudieron leer los avisos». Este programa la lee desde GitHub y deja solo lo de Navarra en
«pub/avisos.json», que se publica en la rama «tiempo-casa» (.github/workflows/tiempo-casa.yml) y lee avisosFetch (index.html).

Si Meteoalarm no contesta NO se toca el archivo: la app mira «gen» y, si tiene más de 3 horas, dice que no se han podido leer.
Nunca se escribe una lista vacía por un fallo: «sin avisos» solo si Meteoalarm ha contestado con su lista entera.
"""
import json, os, re, sys, time, urllib.request

FEED = "https://feeds.meteoalarm.org/feeds/meteoalarm-legacy-atom-spain"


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
    try:
        r = urllib.request.Request(FEED, headers={"User-Agent": "BasatiNA/1.0 (+https://basatina.es)"})
        L = lee(urllib.request.urlopen(r, timeout=40).read().decode("utf-8", "replace"))
    except Exception as e:
        print("Avisos de AEMET: no se han podido leer, se deja el archivo anterior:", e)
        sys.exit(0)
    with open(sal, "w", encoding="utf-8") as f:
        json.dump({"gen": int(time.time()), "L": L}, f, ensure_ascii=False)
    print("Avisos de AEMET en Navarra:", len(L))
