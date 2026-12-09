#!/usr/bin/env python3
"""
🌦️ EL TIEMPO EN 3D DESDE EL SERVIDOR DE CASA (7 dic. 2026, Pedro: «adelante»)

Antes, cada móvil que abría «El tiempo en 3D» o «Viento en 3D» pedía a Open‑Meteo una rejilla de hasta 9×11 puntos,
y Open‑Meteo cuenta CADA punto como una consulta (gratis: 10.000 al día por conexión). Con pocos usuarios ya se
gastó el cupo. Ahora lo pide el HP para todos, cada 3 horas (lo que tarda el modelo AROME en sacar previsión nueva):

  · una rejilla de 20 × 16 puntos sobre Navarra y alrededores (cada 0,1°, unos 8–11 km), 320 puntos
  · las próximas 16 horas: lluvia (mm), nubes (%), temperatura (°C), viento (km/h y de dónde viene) y código
    del tiempo (45/48 = niebla), del modelo AROME 2,5 km de Météo‑France (si falla, el «best match» de Open‑Meteo)
  → 320 consultas cada 3 horas = unas 2.600 al día, desde la conexión de casa, de 100 en 100 con 90 s entre medias
    (OJO: la conexión de casa la comparten los móviles de casa: no pedir más deprisa)

Deja /datos/radar/publico/tiempo3d.json, que el servidor publica en «rutas_casa»/radar/tiempo3d.json (el mismo
nginx con permiso CORS que lluvia_caida.json). Los móviles lo leen con web/tiempo-casa.js y, si el archivo no
está, es viejo o la zona queda fuera, vuelven a pedirlo a Open‑Meteo como antes. Si una vuelta falla, se deja
el archivo anterior tal cual (los móviles miran la hora «gen» y no usan uno de más de 4 horas).
Solo usa Python de serie. Lo lanza tiempo3d.timer.
"""
import json, os, time, urllib.parse, urllib.request

# 9 dic. 2026: lo lanza también el robot de GitHub (.github/workflows/tiempo-casa.yml), con su propia conexión.
SALIDA = os.environ.get("BN_SALIDA", "/datos/radar/publico/tiempo3d.json")
REGISTRO = os.environ.get("BN_REGISTRO", "/datos/radar/registro.log")
CADA = int(os.environ.get("BN_CADA", "0"))   # en GitHub (que lo lanza cada media hora): no repetir si el archivo es más nuevo
B = {"w": -2.55, "e": -0.65, "s": 41.85, "n": 43.35}
PASO = 0.1   # 7 dic. 2026: de 0,075 a 0,1° (546 → 320 puntos) para dejar cupo al «almacén» de Open‑Meteo del HP
COLS = int(round((B["e"] - B["w"]) / PASO)) + 1     # 20
FILAS = int(round((B["n"] - B["s"]) / PASO)) + 1    # 16
HORAS = 16
VARS = "precipitation,cloud_cover,temperature_2m,wind_speed_10m,wind_direction_10m,weather_code"
LOTE = 100   # puntos por petición (para que la dirección no sea demasiado larga)
# 7 dic. 2026: el HP sale a internet con la MISMA dirección que los móviles de casa, y Open‑Meteo cuenta las consultas
# por dirección (600 por minuto, 5.000 por hora). Pedir los 546 puntos de golpe bloqueó un rato el tiempo en el móvil
# de Pedro. Ahora: 100 puntos y 90 segundos de espera → unos 8 minutos en total y nunca más de 100 por minuto.
ESPERA = 90


def apunta(t):
    try:
        with open(REGISTRO, "a") as f:
            f.write(time.strftime("%Y-%m-%d %H:%M") + " tiempo3d: " + t + "\n")
    except Exception:
        pass


def pide(la, lo, modelo):
    q = {"latitude": ",".join("%.4f" % x for x in la), "longitude": ",".join("%.4f" % x for x in lo),
         "hourly": VARS, "forecast_hours": HORAS, "timezone": "Europe/Madrid"}
    if modelo:
        q["models"] = modelo
    u = "https://api.open-meteo.com/v1/forecast?" + urllib.parse.urlencode(q, safe=",")
    r = urllib.request.Request(u, headers={"User-Agent": "BasatiNA-servidor-casa"})
    with urllib.request.urlopen(r, timeout=60) as f:
        j = json.loads(f.read().decode("utf-8"))
    return j if isinstance(j, list) else [j]


def completo(A):
    ok = [p for p in A if p.get("hourly", {}).get("precipitation") and p["hourly"].get("cloud_cover")
          and p["hourly"]["precipitation"][0] is not None and p["hourly"]["cloud_cover"][0] is not None]
    return len(ok) >= len(A) * 0.8


def main():
    if CADA:
        try:
            if time.time() - json.load(open(SALIDA, encoding="utf-8"))["gen"] < CADA:
                return
        except Exception:
            pass
    la, lo = [], []
    for j in range(FILAS):
        for i in range(COLS):
            la.append(B["s"] + j * PASO)
            lo.append(B["w"] + i * PASO)
    for modelo, nombre in (("meteofrance_arome_france", "AROME 2,5 km"), (None, "Open‑Meteo")):
        A = []
        try:
            for k in range(0, len(la), LOTE):
                A += pide(la[k:k + LOTE], lo[k:k + LOTE], modelo)
                if k + LOTE < len(la):
                    time.sleep(ESPERA)
        except Exception as e:
            apunta("error pidiendo %s: %s" % (nombre, type(e).__name__))
            return
        if len(A) == len(la) and completo(A):
            break
        apunta("%s viene incompleto, se prueba otro modelo" % nombre)
    else:
        apunta("sin datos completos: se deja el archivo anterior")
        return
    t = A[0]["hourly"]["time"]

    def campo(nom, dec):
        out = []
        for h in range(len(t)):
            fila = []
            for p in A:
                v = (p["hourly"].get(nom) or [None] * len(t))[h]
                fila.append(None if v is None else (round(v, dec) if dec else int(round(v))))
            out.append(fila)
        return out

    J = {"gen": int(time.time()), "modelo": nombre, "b": B, "cols": COLS, "filas": FILAS, "t": t,
         "P": campo("precipitation", 1), "C": campo("cloud_cover", 0), "T": campo("temperature_2m", 1),
         "S": campo("wind_speed_10m", 0), "D": campo("wind_direction_10m", 0), "W": campo("weather_code", 0)}
    os.makedirs(os.path.dirname(SALIDA), exist_ok=True)
    tmp = SALIDA + ".tmp"
    with open(tmp, "w", encoding="utf-8") as f:
        json.dump(J, f, ensure_ascii=False, separators=(",", ":"))
    os.replace(tmp, SALIDA)
    apunta("%d puntos × %d horas (%s), %d KB" % (len(A), len(t), nombre, os.path.getsize(SALIDA) // 1024))


if __name__ == "__main__":
    main()
