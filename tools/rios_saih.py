"""🌊 Copia, fuera de casa, de la última lectura de los ríos (2 ene. 2027, Pedro: «una principal y dos de reserva»).

La app lee los ríos del SAIH Ebro; si no contesta, del HP (rutas_casa/radar/rios_avisos.json, cada 10 minutos); y si tampoco, de esta copia:
rama «saih», saih.json. Así, con un corte en casa, la web y el iPhone (que solo tienen el HP) enseñan la última lectura, con su hora.
No lee el SAIH directamente: el 2 ene. 2027 se probó y no contesta a GitHub. Si el HP no contesta, no se publica nada y se queda lo anterior.
"""
import json, os, time, urllib.request
CASA = os.environ.get("NAVARRA_CASA", "https://basatina-rutas.tail90d42d.ts.net/radar/") + "rios_avisos.json"
PUB = os.environ.get("SAIH_PUB", "pub")
J = None
for i in range(3):
    try:
        J = json.loads(urllib.request.urlopen(urllib.request.Request(CASA + "?t=%d" % time.time(), headers={"User-Agent": "BasatiNA-rios"}), timeout=25).read()); break
    except Exception as e: print("Intento", i + 1, type(e).__name__, str(e)[:80]); time.sleep(5)
edad = (time.time() - J["gen"]) / 60 if J else None
if not J or len(J.get("est") or {}) < 10 or edad > 60:
    print("::warning::El servidor de casa no da una lectura buena de los ríos: se queda la anterior"); raise SystemExit(0)
os.makedirs(PUB, exist_ok=True)
json.dump(J, open(os.path.join(PUB, "saih.json"), "w", encoding="utf-8"), ensure_ascii=False, separators=(",", ":"))
print("Copiadas %d estaciones, leídas hace %.0f minutos. Burlada: %s" % (len(J["est"]), edad, J["est"].get("A313")))
