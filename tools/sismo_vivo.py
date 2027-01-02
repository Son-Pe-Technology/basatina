"""🌍 Terremotos de los últimos 31 días, con reservas (2 ene. 2027, Pedro: «una principal y dos de reserva»).

La app los pide al EMSC (Centro Sismológico Euromediterráneo). Si no contesta, lee esta copia: rama «sismo», vivo.json.
Este robot pregunta, por orden, a los organismos de FUENTES y se queda con el primero que conteste bien. Todos usan la norma FDSN (texto).
No se mezclan: cada uno calcula la hora y la magnitud a su manera, y el mismo terremoto saldría dos veces. Se guarda de quién es.
El IGN no tiene este servicio en la dirección probada (2 ene. 2027: 404). Si no contesta ninguno, no se publica nada. Formato de q, el de web/sismo.js: [hora UTC, lat, lon, km, magnitud, tipo, id del EMSC o «», zona].
"""
import datetime, json, os, re, sys, time, urllib.error, urllib.parse, urllib.request
S, W, N, E = 41.7, -2.9, 43.6, -0.4; DIAS = 31
FUENTES = [("EMSC", "Centro Sismológico Euromediterráneo (EMSC)", "https://www.seismicportal.eu/fdsnws/event/1/query"),
           ("RENASS", "Red sísmica francesa (BCSF-Rénass)", "https://api.franceseisme.fr/fdsnws/event/1/query")]


def lee(clave, u):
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
