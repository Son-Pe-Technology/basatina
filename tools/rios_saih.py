"""🌊 Los ríos del SAIH Ebro, leídos también fuera de casa (2 ene. 2027, Pedro: «una principal y dos de reserva»).

Tercer camino de los ríos. La app los lee del SAIH; si no contesta, del HP (rutas_casa/radar/rios_avisos.json); y si tampoco, de aquí:
rama «saih», saih.json, con el mismo formato que el del HP. Usa el mismo lector que el HP (raspberry/rios/rios_avisos.py), sin avisos.
La lista de estaciones y los umbrales se guardan en lista.json para no volver a pedirlos en cada pasada.
Si el SAIH no contesta, no se publica nada: se queda lo anterior, con su hora.
"""
import json, os, sys, time
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "raspberry", "rios"))
import rios_avisos as R
R.REGISTRO = os.devnull; R.DATO_VIEJO_H = 3
PUB = os.environ.get("SAIH_PUB", "pub"); PREV = os.environ.get("SAIH_PREV", "prev/lista.json")
ahora = int(time.time() * 1000)
try: E = json.load(open(PREV, encoding="utf-8"))
except Exception: E = {}
L = R.lecturas_saih(E, ahora); res = {}
for x in L:
    if not x["t"] or ahora - x["t"] > R.DATO_VIEJO_H * 3600e3: continue
    n, q = x["v_n"], x["v_q"]; hn, hq = R.es_num(n), R.es_num(q)
    res[x["id"]] = dict(r=x["rio"], n=x["n"], lv=R.nivel_aviso(n, x["umb"], 0) if x.get("umb") and hn else 0, v=n if hn else q, u="m" if hn else "m3/s", t=x["t"], q=q if hq else None)
print("Estaciones con dato reciente:", len(res), "de", len(E.get("est") or []), "·", {k: (res[k]["v"], res[k]["q"]) for k in ("A313", "A323") if k in res})
if len(res) < 10: print("::warning::El SAIH casi no contesta: no se publica"); sys.exit(0)
os.makedirs(PUB, exist_ok=True)
json.dump({"gen": ahora // 1000, "est": res, "fuente": "SAIH Ebro (CHE)"}, open(os.path.join(PUB, "saih.json"), "w", encoding="utf-8"), ensure_ascii=False, separators=(",", ":"))
json.dump({k: E[k] for k in ("est", "estT", "estV", "umb", "umbT") if k in E}, open(os.path.join(PUB, "lista.json"), "w", encoding="utf-8"), ensure_ascii=False, separators=(",", ":"))
