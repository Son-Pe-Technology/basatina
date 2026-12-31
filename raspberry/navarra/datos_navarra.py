#!/usr/bin/env python3
"""
🏠 Datos abiertos del Gobierno de Navarra, pedidos desde casa (31 dic. 2026)

datosabiertos.navarra.es no contesta a los robots de GitHub desde el 21-25 de diciembre, pero sí al HP. Este programa baja
tres veces al día las farmacias de guardia y, una vez por semana, el Registro de Turismo, los museos, los festivos y las
recetas. Una vez al día, también las acciones de voluntariado de Navarra+Voluntaria. Los deja tal cual en /datos/radar/publico/navarra-….dat, que se ven en <rutas_casa>/radar/. Los recogen
tools/guardias.py, tools/abiertos.py y tools/voluntariado.py (por tools/casa.py) cuando la web no les contesta. Son datos públicos (CC BY 4.0).

  python3 datos_navarra.py            lo que toque
  python3 datos_navarra.py --todo     todo, aunque no toque
"""
import hashlib, json, os, re, sys, time, urllib.parse, urllib.request
DIR = os.environ.get("NAVARRA_SALIDA", "/datos/radar/publico"); INDICE = os.path.join(DIR, "navarra-indice.json"); REGISTRO = "/datos/radar/registro.log"
B = "https://datosabiertos.navarra.es/"
GUARDIAS = B + "dataset/d3445b49-8a64-41bb-ab69-996ce68329d9/resource/e309e89e-d62e-4222-b6fa-e81d0924a086/download/guardias.csv"
CONJ = ["establecimientos-hoteleros-en-activo-del-registro-de-turismo-de-navarra", "casas-rurales-en-activo-del-registro-de-turismo-de-navarra",
        "apartamentos-turisticos-en-activo-del-registro-de-turismo-de-navarra", "albergues-turisticos-en-activo-del-registro-de-turismo-de-navarra",
        "campamentos-de-turismo-campings-en-activo-del-registro-de-turismo-de-navarra", "restaurantes-inscritos-en-el-registro-de-turismo-de-navarra",
        "museos-de-navarra-", "arte-y-monumentos", "calendario-de-dias-festivos-de-la-comunidad-foral-de-navarra", "productos-t-picos-y-recetas"]   # los mismos que CONJ en tools/abiertos.py
UA = {"User-Agent": "BasatiNA/1.0 (+https://basatina.es)", "Accept": "*/*"}


def nombre(url): return "navarra-" + hashlib.sha1(url.encode()).hexdigest()[:16] + ".dat"   # igual que en tools/casa.py


def escribe(ruta, b):
    with open(ruta + ".tmp", "wb") as f: f.write(b)
    os.chmod(ruta + ".tmp", 0o644); os.replace(ruta + ".tmp", ruta)


def di(t):
    print(t, flush=True)
    try:
        with open(REGISTRO, "a") as f: f.write(time.strftime("%Y-%m-%d %H:%M") + " navarra: " + t + "\n")
    except Exception: pass


def baja(url, vale):
    for i in range(3):
        try:
            b = urllib.request.urlopen(urllib.request.Request(url, headers=UA), timeout=90).read()
            if not vale(b): raise ValueError("contesta, pero no con los datos")
            escribe(os.path.join(DIR, nombre(url)), b); IDX[url] = int(time.time()); escribe(INDICE, json.dumps(IDX).encode()); time.sleep(2); return b
        except Exception as e:
            err = e; time.sleep(10 * (i + 1))
    raise RuntimeError("%s (%s)" % (err, url[len(B):][:90]))


VOL = "https://navarramasvoluntaria.navarra.es/ajaxListadoAcciones.php"   # igual que en tools/voluntariado.py
def voluntariado():
    """El listado de acciones, de 5 en 5, con las mismas peticiones que tools/voluntariado.py: todas («-1») y las puntuales («1»). Solo se guarda si está entero."""
    H = {**UA, "X-Requested-With": "XMLHttpRequest", "Referer": "https://navarramasvoluntaria.navarra.es/es/acciones-de-voluntariado"}; out = {}; total = 0
    for tipo in ("-1", "1"):
        P, n, tot = [], 0, 0
        while len(P) < 60:
            d = dict(pagina=len(P) + 1, idLocalidad="", radio="", fecha_inicio="", fecha_final="", hora_inicio="", hora_final="", tipoaccion=tipo, cataccion="0", ods="0", palabraclave="",
                     **{"semana_%d" % i: "false" for i in range(1, 8)})
            for i in range(3):
                try: t = urllib.request.urlopen(urllib.request.Request(VOL, data=urllib.parse.urlencode(d).encode(), headers=H), timeout=60).read().decode("iso-8859-1"); break
                except Exception as e:
                    if i == 2: raise RuntimeError("%s (página %d)" % (e, len(P) + 1))
                    time.sleep(10 * (i + 1))
            k = t.count('<div class="accion" data-id="'); m = re.search(r"Total acciones:\s*(\d+)", t); tot = max(tot, int(m.group(1)) if m else 0)
            if not k: break
            P.append(t); n += k
            if n >= tot: break
            time.sleep(1)
        if n < tot or (tipo == "-1" and not n): raise RuntimeError("listado a medias: %d de %d" % (n, tot))
        out[tipo] = P; total = total or n
    escribe(os.path.join(DIR, nombre(VOL)), json.dumps(out).encode()); IDX[VOL] = int(time.time()); escribe(INDICE, json.dumps(IDX).encode()); return total


try: IDX = json.load(open(INDICE))
except Exception: IDX = {}
if __name__ == "__main__":
    fallos = 0; todo = "--todo" in sys.argv
    try:
        b = baja(GUARDIAS, lambda b: b[:200].decode("utf-8-sig", "replace").startswith("fecha,") and len(b) > 2000); di("farmacias de guardia: %d líneas" % b.count(b"\n"))
    except Exception as e: fallos += 1; di("❌ farmacias de guardia: %s" % e)
    if todo or time.time() - IDX.get(VOL, 0) > 20 * 3600:
        try: di("voluntariado: %d acciones" % voluntariado())
        except Exception as e: fallos += 1; di("❌ voluntariado: %s" % e)
    es_json = lambda b: isinstance(json.loads(b.decode("utf-8-sig")), dict)
    for slug in CONJ:
        u = B + "api/3/action/package_show?id=" + urllib.parse.quote(slug)
        if not todo and time.time() - IDX.get(u, 0) < 6.5 * 86400: continue
        try:
            p = json.loads(baja(u, lambda b: json.loads(b.decode("utf-8-sig"))["success"]).decode("utf-8-sig"))["result"]; n = 0
            for r in p.get("resources", []):
                if r.get("datastore_active"): baja(B + "datastore/dump/%s?format=json" % r["id"], es_json); n += 1
            di("%s: %d tablas" % (slug[:45], n))
        except Exception as e:
            IDX.pop(u, None); escribe(INDICE, json.dumps(IDX).encode()); fallos += 1; di("❌ %s: %s" % (slug[:45], e))
    di("terminado, %d fallos" % fallos); sys.exit(1 if fallos else 0)
