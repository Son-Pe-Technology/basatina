"""🌍 Terremotos de los últimos 31 días, con reservas (2 ene. 2027, Pedro: «una principal y dos de reserva»).

La app los pide al EMSC (Centro Sismológico Euromediterráneo). Si no contesta, lee esta copia: rama «sismo», vivo.json.
Este robot pregunta, por orden, a los organismos de FUENTES y se queda con el primero que conteste bien. Todos usan la norma FDSN (texto).
No se mezclan: cada uno calcula la hora y la magnitud a su manera, y el mismo terremoto saldría dos veces. Se guarda de quién es.
El IGN no tiene ese servicio (404): de él se leen las listas de su web, «últimos 10 días» y «últimos 30 días», y va el último. Si no contesta ninguno, no se publica nada. Formato de q, el de web/sismo.js: [hora UTC, lat, lon, km, magnitud, tipo, id del EMSC o «», zona].
"""
import datetime, html, json, os, re, sys, time, urllib.error, urllib.parse, urllib.request
S, W, N, E = 41.7, -2.9, 43.6, -0.4; DIAS = 31
FUENTES = [("EMSC", "Centro Sismológico Euromediterráneo (EMSC)", "https://www.seismicportal.eu/fdsnws/event/1/query"),
           ("RENASS", "Red sísmica francesa (BCSF-Rénass)", "https://api.franceseisme.fr/fdsnws/event/1/query"),
           ("IGN", "Instituto Geográfico Nacional (IGN)", "https://www.ign.es/web/ign/portal/ultimos-terremotos/-/ultimos-terremotos/")]


def ign(u):
    """Tablas de la web del IGN: [número, fecha, hora UTC, hora local, lat, lon, km, magnitud, tipo, intensidad, zona]."""
    out = {}
    for p in ("get10dias", "get30dias"):
        with urllib.request.urlopen(urllib.request.Request(u + p, headers={"User-Agent": "BasatiNA/1.0 (+https://basatina.es)"}), timeout=40) as r: t = r.read(5_000_000).decode("utf-8", "replace")
        F = [[html.unescape(re.sub(r"<[^>]+>|\s+", " ", c)).strip() for c in re.findall(r"<td[^>]*>([\s\S]*?)</td>", f)] for f in re.findall(r"<tr[^>]*>([\s\S]*?)</tr>", t)]
        F = [c for c in F if len(c) >= 11 and re.fullmatch(r"es\d{4}\w+", c[0])]
        if not F: raise ValueError("la lista %s del IGN ha cambiado" % p)
        for c in F:
            try: d = datetime.datetime.strptime(c[1] + " " + c[2], "%d/%m/%Y %H:%M:%S"); la, lo, m = float(c[4]), float(c[5]), float(c[7])
            except ValueError: continue
            if not (S <= la <= N and W <= lo <= E) or m < .5: continue
            try: k = abs(float(c[6]))
            except ValueError: k = 0
            z = re.match(r"(.*?)(?:\.(\w+))?$", c[10]); z = z.group(1).title() + (" (Francia)" if z.group(2) == "FRA" else "")
            z = re.sub(r"^(Nw|Ne|Sw|Se|N|S|E|W)\b", lambda q: {"N": "Norte", "S": "Sur", "E": "Este", "W": "Oeste", "Nw": "Noroeste", "Ne": "Nordeste", "Sw": "Suroeste", "Se": "Sureste"}[q.group(1)] + " de", z)
            out[c[0]] = [d.isoformat(), round(la, 3), round(lo, 3), round(k, 1), round(m, 1), c[8], "", z]
    return sorted(out.values())


def lee(clave, u):
    if clave == "IGN": return ign(u)
    d = (datetime.datetime.now(datetime.timezone.utc) - datetime.timedelta(days=DIAS)).strftime("%Y-%m-%dT00:00:00")
    q = u + "?" + urllib.parse.urlencode(dict(format="text", starttime=d, minlatitude=S, maxlatitude=N, minlongitude=W, maxlongitude=E, minmagnitude=0.5, limit=2000))
    with urllib.request.urlopen(urllib.request.Request(q, headers={"User-Agent": "BasatiNA/1.0 (+https://basatina.es)"}), timeout=40) as r:
        if r.status == 204: return []
        t = r.read(5_000_000).decode("utf-8", "replace")
    L = [x for x in t.splitlines() if x.strip()]
    if not L or not L[0].startswith("#"): raise ValueError("no es la lista: " + t[:60])
    C = [c.strip().lower() for c in L[0].lstrip("#").split("|")]; out = []
    for x in L[1:]:
        e = dict(zip(C, [v.strip() for v in x.split("|")]))
        try: m, la, lo = float(e["magnitude"]), float(e["latitude"]), float(e["longitude"])
        except (KeyError, ValueError): continue
        if not (S <= la <= N and W <= lo <= E) or m < .5: continue
        z = e.get("eventlocationname", ""); f = re.match(r"(.+?) of magnitude [\d.]+,?\s*(?:near (?:of )?)?(.*?)\s*(?:\(.*\))?$", z, re.I)
        if f:                                            # red francesa: «Earthquake of magnitude 0.7, near Pau (France)»
            if not re.search("earthquake", f.group(1), re.I): continue      # voladuras de cantera y similares, no
            z = "Cerca de " + f.group(2) if f.group(2) else ""
        h = e["time"].rstrip("Z")[:19]; datetime.datetime.fromisoformat(h)
        try: k = round(abs(float(e.get("depth/km") or 0)), 1)
        except ValueError: k = 0
        out.append([h, round(la, 3), round(lo, 3), k, round(m, 1), e.get("magtype", ""), e.get("eventid", "") if clave == "EMSC" else "", z if f else z.title()])
    return sorted(out)


def main():
    todas = "--todas" in sys.argv; hecho = False
    for c, n, u in FUENTES:
        for i in range(2):
            try: q = lee(c, u)
            except Exception as x: print(c, "intento", i + 1, type(x).__name__, str(x)[:100]); time.sleep(4); continue
            print("%s: %d terremotos · último %s" % (c, len(q), q[-1] if q else "-"))
            # cero en 31 días no es creíble en el Pirineo: se pregunta al siguiente
            if q and not hecho:
                os.makedirs("pub", exist_ok=True); hecho = True
                json.dump({"gen": int(time.time()), "f": c, "fuente": n, "q": q}, open("pub/vivo.json", "w", encoding="utf-8"), ensure_ascii=False, separators=(",", ":"))
            break
        if hecho and not todas: return
    if not hecho: print("::warning::No ha contestado ningún organismo: se queda la copia anterior")


if __name__ == "__main__": main()
