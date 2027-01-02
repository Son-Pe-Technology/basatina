"""🌬️ Calidad del aire MEDIDA en las estaciones de Navarra y alrededores: reserva de la app (2 ene. 2027, Pedro).

La app enseña la previsión de Copernicus por Open-Meteo. Si no contesta, lee esta copia (rama «tiempo-casa», aire.json) y da la medida de
la estación más cercana. Fuente: Índice de Calidad del Aire del Ministerio para la Transición Ecológica (MITECO), con lo que envían las
redes de cada comunidad. El Gobierno de Navarra (datosabiertos.navarra.es) no contesta a GitHub (probado el 2 ene. 2027).
Si falla, no se toca el archivo.
"""
import calendar, csv, io, json, os, sys, time, urllib.request
U = "https://ica.miteco.es/datos/ica-ultima-hora.csv"


def main():
    t = urllib.request.urlopen(urllib.request.Request(U, headers={"User-Agent": "BasatiNA/1.0 (+https://basatina.es)"}), timeout=40).read(5_000_000).decode("utf-8-sig", "replace")
    L = []
    for e in csv.DictReader(io.StringIO(t)):
        try: la, lo = float(e["latitud"]), float(e["longitud"])
        except (KeyError, TypeError, ValueError): continue
        if 41.7 < la < 43.5 and -2.7 < lo < -0.6:
            if "--ver" in sys.argv: print(e)
            i = (e.get("indice") or "").strip()
            try: viejo = time.time() - calendar.timegm(time.strptime(e["fecha"].strip(), "%Y-%m-%dT%H:%M:%S")) > 8 * 3600
            except ValueError: continue
            if i in ("1", "2", "3", "4", "5", "6") and not viejo: L.append([e["nombre"].strip(), round(la, 4), round(lo, 4), int(i), (e.get("debido_a") or "").strip(), e["fecha"].strip()])
    if not L: raise ValueError("ninguna estación con dato")
    with open(os.environ.get("BN_SALIDA", "pub/aire.json"), "w", encoding="utf-8") as f: json.dump({"gen": int(time.time()), "e": L}, f, ensure_ascii=False, separators=(",", ":"))
    print("Calidad del aire: %d estaciones" % len(L))


if __name__ == "__main__":
    try: main()
    except Exception as x: print("Calidad del aire: no se ha podido leer, se deja la anterior:", type(x).__name__, x)
