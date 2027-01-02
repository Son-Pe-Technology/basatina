#!/usr/bin/env python3
"""🤾 BALONMANO DE LA FEDERACIÓN NAVARRA, LEÍDO DESDE EL HP (22 dic. 2026)

La web de resultados (resultadosbalonmano.isquad.es) no contesta a los robots de GitHub («timed out» desde primeros de
diciembre de 2026). Este programa corre en el HP cada mañana (balonmano.timer, 6:20), lee las ligas sénior y la cantera
y deja los partidos en /datos/radar/publico/balonmano.json, que se ve en <rutas_casa>/radar/balonmano.json.
El robot de los miércoles (tools/deporte.py) coge de ahí los partidos y los mete en deporte/partidos.json.
No usa ninguna llave. Si algo falla, no toca el archivo anterior.

  python3 balonmano.py --prueba   lee y enseña cuántos partidos salen, sin guardar nada

tools/deporte.py usa también estas mismas funciones como reserva: es el único sitio donde está el código."""
import datetime, json, os, re, sys, time, urllib.parse, urllib.request

UA = {"User-Agent": "Mozilla/5.0 (BasatiNA)"}
HOY = datetime.date.today()
hoy, desde, hasta = HOY.isoformat(), (HOY - datetime.timedelta(days=7)).isoformat(), (HOY + datetime.timedelta(days=75)).isoformat()
SALIDA = os.environ.get("BALONMANO_SALIDA", "/datos/radar/publico/balonmano.json")
REGISTRO = "/datos/radar/registro.log"

def get(url, data=None, headers=None, timeout=40):
    for i in (1, 2):
        try:
            req = urllib.request.Request(url, data=data, headers={**UA, **(headers or {})})
            return urllib.request.urlopen(req, timeout=timeout).read().decode("utf-8", "replace")
        except Exception:
            if i == 2 or data is None: raise   # la portada, un solo intento; las consultas, dos
            time.sleep(3)
def trozos(m):
    """«2027-01-10 18:30:00» → («2027-01-10», «18:30»); sin hora o sin fecha no falla"""
    t = (m.get("fecha") or "").split(" ") + ["", ""]
    return t[0], t[1][:5]

SIGLAS = {"CB", "CD", "BM", "SK", "UDC", "KKE", "IES", "CBP", "CDB", "ECA", "AD", "MKE", "SM", "SF", "SD", "UD", "CF", "FS",
          "A", "B", "C", "D", "E", "F", "H", "M", "II", "III", "BKT", "SKT", "CBASK", "UPNA", "SCD", "AT", "BBK", "JDN"}
MINUS = {"de", "del", "la", "las", "los", "y", "el", "en"}
def nombre(s):
    """«VALLE DE EGÜES A  *» → «Valle de Egües A»"""
    s = re.sub(r"\s+", " ", (s or "").replace("*", "")).strip()
    if not s or s != s.upper():
        return s
    out = []
    for i, w in enumerate(s.split(" ")):
        base = re.sub(r"[^\wÑÁÉÍÓÚÜ]", "", w)
        if base in SIGLAS or re.fullmatch(r"[A-Z]\.?([A-Z]\.)+", w):
            out.append(w)
        elif i and w.lower() in MINUS:
            out.append(w.lower())
        else:
            out.append("/".join("-".join(p[:1].upper() + p[1:].lower() for p in q.split("-")) for q in w.split("/")))
    return " ".join(out)

# ---------------- BALONMANO (Federación Navarra, iSquad) ----------------
BASE_BM = "https://resultadosbalonmano.isquad.es/"
def traer_balonmano():
    pag = get(BASE_BM + "maqueta/")
    tok = re.search(r'name="client-token" content="([^"]+)"', pag).group(1)
    def api(**p):
        return json.loads(get(BASE_BM + "maqueta/json/beta.php", data=urllib.parse.urlencode(p).encode(),
                              headers={"Content-Type": "application/x-www-form-urlencoded",
                                       "Referer": BASE_BM + "maqueta/", "X-Client-Token": tok}))
    sel = api(tipo="selectores", t=31, am=0, s=1, se=0)
    out = []
    for cat in sel.get("categorias", []):
        if "CAMPEONATO TERRITORIAL" not in cat["nombre"].upper():
            continue
        comps = api(tipo="selectores", t=31, am=0, s=1, se=0, cat=cat["id"]).get("competiciones", [])
        for co in comps:
            n = co["nombre"].upper()
            if "LIGA" not in n or any(c in n.replace("Í", "I") for c in ("JUVENIL", "CADETE", "INFANTIL", "ALEVIN")):  # cantera: aparte
                continue
            if "1ª" in n and "FEMEN" in n:
                comp, o = "1ª Nacional femenina (fase navarra)", 5
            elif "2ª" in n and "MASC" in n:
                comp, o = "2ª Nacional masculina (fase navarra)", 6
            else:
                comp, o = nombre(co["nombre"]), 8
            tors = api(tipo="selectores", t=31, am=0, s=1, se=0, cat=cat["id"], comp=co["id"]).get("torneos", [])
            for t in tors:
                d = api(tipo="torneo", id=t["id"])
                for m in d.get("partidos", []):
                    f, h = trozos(m)
                    if not (desde <= f <= hasta) or not m["l"].get("n") or not m["v"].get("n"):
                        continue
                    res = "%s-%s" % (m["gl"], m["gv"]) if f < hoy and m.get("gl") is not None and m.get("gv") is not None else ""
                    out.append({"id": "bm" + str(m["id"]), "dep": "balonm", "comp": comp, "o": o,
                                "loc": nombre(m["l"]["n"]), "vis": nombre(m["v"]["n"]), "f": f,
                                "h": "" if (h == "00:00" or not m.get("confirmada")) else h,
                                "lugar": nombre(m.get("campo") or ""),
                                "url": BASE_BM + "competicion.php?id_superficie=1&seleccion=0&id_territorial=31&id=%s&id_categoria=%s&id_competicion=%s" % (t["id"], cat["id"], co["id"]),
                                "res": res})
    return out

# ---------------- BALONMANO de cantera (juvenil, cadete, infantil y alevín) ----------------
# 20 dic. 2026: misma web que el balonmano sénior. Toda la temporada que queda (no solo 75 días), porque
# al principio se metió a mano desde los calendarios de la federación (ids «can…»). Si no trae nada,
# se conservan los de antes.
# 21 dic. 2026 (Pedro): por debajo de Infantil no (fuera alevín y benjamín)
CANTERA = (("JUVENIL", "Juvenil", 9), ("CADETE", "Cadete", 10), ("INFANTIL", "Infantil", 11))
def traer_cantera():
    pag = get(BASE_BM + "maqueta/")
    tok = re.search(r'name="client-token" content="([^"]+)"', pag).group(1)
    def api(**p):
        return json.loads(get(BASE_BM + "maqueta/json/beta.php", data=urllib.parse.urlencode(p).encode(),
                              headers={"Content-Type": "application/x-www-form-urlencoded",
                                       "Referer": BASE_BM + "maqueta/", "X-Client-Token": tok}))
    fin = (HOY + datetime.timedelta(days=200)).isoformat()
    out, vistos = [], set()
    for cat in api(tipo="selectores", t=31, am=0, s=1, se=0).get("categorias", []):
        for co in api(tipo="selectores", t=31, am=0, s=1, se=0, cat=cat["id"]).get("competiciones", []):
            n = co["nombre"].upper().replace("Í", "I")
            if not (n.startswith("LIGA") or n.startswith("COPA")) or "JDN" in n or "JUEGOS" in n:
                continue
            c = next((c for c in CANTERA if c[0] in n), None)
            if not c:
                continue
            gen = "f" if "FEMEN" in n else "m"
            tors = api(tipo="selectores", t=31, am=0, s=1, se=0, cat=cat["id"], comp=co["id"]).get("torneos", [])
            for t in tors:
                tn = t.get("nombre") or ""
                # 21 dic. 2026: categoría («cat»), liga («comp») y grupo («gr») por separado, como en la pantalla
                m = re.search(r"DEL (\d+)\D+ AL (\d+)", tn.upper())
                g = re.search(r"GRUPO ([A-Z])\b", tn.upper())
                comp = "%s %s %s" % ("Copa" if n.startswith("COPA") else "Liga", c[1].lower(), "femenina" if gen == "f" else "masculina")
                gr = ("Puestos %d.º-%d.º" % (int(m.group(1)), int(m.group(2))) if m else
                      "Grupo " + g.group(1) if g else (nombre(tn) if len(tors) > 1 and tn else ""))
                d = api(tipo="torneo", id=t["id"])
                for p in d.get("partidos", []):
                    f, h = trozos(p)
                    if not (desde <= f <= fin) or not p["l"].get("n") or not p["v"].get("n") or p["id"] in vistos:
                        continue
                    vistos.add(p["id"])
                    res = "%s-%s" % (p["gl"], p["gv"]) if f < hoy and p.get("gl") is not None and p.get("gv") is not None else ""
                    out.append({"id": "can" + str(p["id"]), "dep": "balonm", "cat": c[1], "comp": comp, "gr": gr, "o": c[2], "gen": gen,
                                "loc": nombre(p["l"]["n"]), "vis": nombre(p["v"]["n"]), "f": f,
                                "h": "" if (h == "00:00" or not p.get("confirmada")) else h,
                                "lugar": nombre(p.get("campo") or ""),
                                "url": BASE_BM + "competicion.php?id_superficie=1&seleccion=0&id_territorial=31&id=%s&id_categoria=%s&id_competicion=%s" % (t["id"], cat["id"], co["id"]),
                                "res": res})
    if not out:
        raise ValueError("no ha salido ningún partido de cantera")
    return out

def apunta(t):
    print(t)
    try:
        with open(REGISTRO, "a") as f: f.write(time.strftime("%Y-%m-%d %H:%M") + " balonmano: " + t + "\n")
    except Exception: pass

def main():
    try:
        sen, can = traer_balonmano(), traer_cantera()
    except Exception as e:
        apunta("ERROR %s: %s" % (type(e).__name__, str(e)[:120])); return 1
    if "--prueba" in sys.argv:
        print("Sénior: %d partidos · Cantera: %d partidos" % (len(sen), len(can)))
        for x in (sen + can)[:5]: print("  %s %s  %s - %s  (%s)" % (x["f"], x["h"] or "--:--", x["loc"], x["vis"], x["comp"]))
        return 0
    with open(SALIDA + ".tmp", "w", encoding="utf-8") as f:
        json.dump({"gen": int(time.time()), "senior": sen, "cantera": can}, f, ensure_ascii=False)
    os.chmod(SALIDA + ".tmp", 0o644)
    os.replace(SALIDA + ".tmp", SALIDA)
    apunta("%d partidos sénior y %d de cantera" % (len(sen), len(can)))
    return 0

if __name__ == "__main__":
    sys.exit(main())
