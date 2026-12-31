"""
💊 Farmacias de guardia de Navarra para BasatiNA (21 dic. 2026, Sonia: «el enlace Ver guardias hoy no lleva a nada útil»).

  python3 tools/guardias.py   ->  web/guardias.js  y  tools/guardias_info.txt

Fuente: «Farmacias de guardia», Gobierno de Navarra (datosabiertos.navarra.es, CC BY 4.0). Se actualiza cada día y trae
unas dos semanas: fecha (dd/mm/aaaa), desde y hasta (horas), localidad, grupo (zona de guardia), dirección, farmacia, código y teléfono.
En Pamplona, Tudela y Estella la guardia es diaria; en el resto de zonas es semanal (sale el primer día de la semana).
La posición de cada farmacia se saca de web/servicios.js (farmacias de IDENA): misma localidad y la calle más parecida.
Lo ejecuta GitHub Actions (.github/workflows/guardias.yml) dos veces al día.
"""
import csv, io, json, os, re, sys, time, unicodedata, urllib.request, datetime
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import casa
URL = "https://datosabiertos.navarra.es/dataset/d3445b49-8a64-41bb-ab69-996ce68329d9/resource/e309e89e-d62e-4222-b6fa-e81d0924a086/download/guardias.csv"
UA = {"User-Agent": "BasatiNA/1.0 (+https://github.com/Son-Pe-Technology/basatina)"}
INFO = []

def get(u):
    try: return casa.baja(u)   # la web y, si no contesta a GitHub, la copia del HP (31 dic. 2026)
    except Exception as e: print("ni la web ni casa:", e, flush=True); return None

def nrm(s):
    s = unicodedata.normalize("NFD", str(s or "")).encode("ascii", "ignore").decode().lower()
    return re.sub(r"[^a-z0-9 ]+", " ", s).strip()

VACIAS = set("c calle avda avenida pl plaza pza ctra carretera p paseo pº trav travesia de del la el los las y s n kalea etorbidea errepidea plazaren bidea".split())
def calle(s):
    s = nrm(s); n = re.findall(r"\b(\d+)\b", s)
    return set(w for w in s.split() if w not in VACIAS and not w.isdigit() and len(w) > 2), (n[0] if n else "")

MARGEN = 2   # días de guardias guardadas por debajo de los cuales el fallo ya es serio y GitHub nos manda el correo
def sin_datos(motivo):
    """La fuente no responde o viene vacía: no se toca lo guardado. Solo es un fallo si quedan menos de MARGEN días (23 dic. 2026, Sonia)."""
    try:
        t = open("web/guardias.js", encoding="utf-8").read()
        ult = max(x[0] for x in json.loads(t[t.index("{"):t.rindex("}") + 1])["g"])
        quedan = (datetime.date.fromisoformat(ult) - datetime.date.today()).days
    except Exception as e: print("::error::%s y no se puede leer web/guardias.js: %s" % (motivo, e)); sys.exit(1)
    grave = quedan < MARGEN
    print("::%s::%s. Seguimos con lo guardado, que llega hasta el %s (quedan %d días)" % ("error" if grave else "warning", motivo, ult, quedan))
    sys.exit(1 if grave else 0)

def main():
    b = get(URL)
    if not b: sin_datos("No se pudo descargar")
    filas = list(csv.DictReader(io.StringIO(b.decode("utf-8-sig", "replace"))))
    # posiciones: farmacias de IDENA (web/servicios.js)
    try:
        t = open("web/servicios.js", encoding="utf-8").read(); F = json.loads(t[t.index("{"):t.rindex("}") + 1])["farmacias"]
    except Exception as e: F = []; INFO.append("sin servicios.js: %s" % e)
    pm = {}
    for f in F:
        for m in re.split(r"\s*/\s*", f.get("m", "")): pm.setdefault(nrm(m), []).append(f)
    hoy = datetime.date.today(); out = []; sin = 0
    for r in filas:
        try: d = datetime.datetime.strptime(r["fecha"].strip(), "%d/%m/%Y").date()
        except Exception: continue
        if (d - hoy).days < -8 or (d - hoy).days > 15: continue
        loc = r.get("localidad", "").strip(); dir_ = re.sub(r"\s+", " ", r.get("direccion", "")).strip()
        cand = []
        for m in re.split(r"\s*/\s*", loc): cand += pm.get(nrm(m), [])
        pt = None
        if cand:
            w, n = calle(dir_)
            def nota(f):
                w2, n2 = calle(f.get("d", "")); return len(w & w2) * 2 + (1 if n and n == n2 else 0)
            best = max(cand, key=nota)
            if nota(best) >= 2 or len(cand) == 1: pt = best["pt"]
            else: pt = [round(sum(f["pt"][0] for f in cand) / len(cand), 5), round(sum(f["pt"][1] for f in cand) / len(cand), 5)]   # el centro del pueblo, aprox.
        if not pt: sin += 1
        try: de, a = int(float(r.get("desde") or 0)), int(float(r.get("hasta") or 0))
        except Exception: de, a = 0, 0
        out.append([d.isoformat(), de, a, loc, r.get("grupo", "").strip(), dir_, r.get("farmacia", "").strip(), (r.get("telefono") or "").strip(), pt])
    if not out: sin_datos("El fichero ha venido sin guardias")
    out.sort(key=lambda x: (x[0], x[4], x[3]))
    res = {"t": time.strftime("%Y-%m-%d %H:%M"), "g": out}
    open("web/guardias.js", "w", encoding="utf-8").write("// Farmacias de guardia de Navarra (© Gobierno de Navarra, datosabiertos.navarra.es, CC BY 4.0). Generado por tools/guardias.py\nwindow.GUARDIAS=" + json.dumps(res, ensure_ascii=False, separators=(",", ":")) + ";\n")
    fechas = sorted(set(x[0] for x in out))
    INFO.insert(0, "Generado %s · %d filas leídas · %d guardadas · %d sin posición · días %s → %s" % (res["t"], len(filas), len(out), sin, fechas[0] if fechas else "-", fechas[-1] if fechas else "-"))
    INFO.append("zonas: " + ", ".join(sorted(set(x[4] for x in out))))
    open("tools/guardias_info.txt", "w", encoding="utf-8").write("\n".join(INFO) + "\n"); print(INFO[0])

if __name__ == "__main__": main()
