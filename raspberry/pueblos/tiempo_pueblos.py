#!/usr/bin/env python3
"""
🏘️ EL TIEMPO DE LOS 29 PUEBLOS DE «EL TIEMPO», DESDE EL SERVIDOR DE CASA (7 dic. 2026, Pedro: «lo hacemos ya»)

Cada vez que alguien abría El tiempo, el mapa por horas o «la semana en Navarra», su móvil pedía a Open‑Meteo los
29 pueblos de golpe (29 consultas, o 58 si pide más de 10 datos). En casa se gastó el cupo diario (10.000 por
conexión) y, con muchos usuarios detrás de la misma dirección de su compañía de móvil, les pasaría lo mismo.
Ahora el HP hace esas mismas peticiones para todos y deja las respuestas TAL CUAL en
/datos/radar/publico/pueblos.json («rutas_casa»/radar/pueblos.json). web/om-casa.js las reparte a los móviles.

Las peticiones son EXACTAMENTE las de la app (si se cambian allí, hay que cambiarlas aquí, ver PETICIONES):
  · ahora  (mtFetch, index.html): tiempo actual + 5 días            → cada hora, de 6:00 a 0:00 (8 dic. 2026; antes 30 min)
  · horas  (hrLoad, horas-mapa.js): hora a hora, 3 días              → cada hora
  · semana (seInit, index.html): 7 días atrás + 7 adelante           → cada 3 horas
Gasto aproximado: unas 3.400 consultas al día (más los ~4.400 de tiempo3d.py), desde la conexión de casa.
Los pueblos salen de pueblos-base.json (los 29 de TOWNS en index.html, en el mismo orden). Si la app cambia su
lista, los móviles lo notan (comparan las coordenadas) y vuelven a pedirlo a Open‑Meteo ellos mismos.
Lo lanza tiempo-pueblos.timer cada 30 minutos.
"""
import json, os, time, urllib.parse, urllib.request

AQUI = os.path.dirname(os.path.abspath(__file__))
# 9 dic. 2026: lo lanza también el robot de GitHub (.github/workflows/tiempo-casa.yml), que sale a internet con SU
# conexión y así no gasta del cupo diario de Open‑Meteo de casa. Allí las rutas se cambian con estas variables.
SALIDA = os.environ.get("BN_SALIDA", "/datos/radar/publico/pueblos.json")
REGISTRO = os.environ.get("BN_REGISTRO", "/datos/radar/registro.log")
OM = "https://api.open-meteo.com/v1/forecast"
TZ = {"timezone": "Europe/Madrid"}
PETICIONES = {
    "ahora": ({"current": "temperature_2m,weather_code,precipitation,wind_speed_10m,wind_direction_10m,wind_gusts_10m",
               "daily": "weather_code,temperature_2m_max,temperature_2m_min,precipitation_sum,precipitation_probability_max,"
                        "wind_speed_10m_max,wind_gusts_10m_max,wind_direction_10m_dominant",
               "forecast_days": "5", **TZ}, 60 * 60),   # 8 dic. 2026: cada hora (antes 30 min): se pasó el cupo diario de casa
    "horas": ({"hourly": "temperature_2m,weather_code,precipitation,wind_speed_10m,wind_direction_10m,wind_gusts_10m",
               "forecast_days": "3", **TZ}, 60 * 60),
    "semana": ({"daily": "precipitation_sum,temperature_2m_max,temperature_2m_min,snowfall_sum",
                "past_days": "7", "forecast_days": "7", **TZ}, 3 * 3600),
}


def apunta(t):
    try:
        with open(REGISTRO, "a") as f:
            f.write(time.strftime("%Y-%m-%d %H:%M") + " tiempo_pueblos: " + t + "\n")
    except Exception:
        pass


def clave(q):
    """La misma clave que calcula om-casa.js: los parámetros sin latitud ni longitud, ordenados."""
    return "&".join("%s=%s" % (k, q[k]) for k in sorted(q))


def main():
    T = json.load(open(os.path.join(AQUI, "pueblos-base.json"), encoding="utf-8"))
    try:
        viejo = json.load(open(SALIDA, encoding="utf-8"))
    except Exception:
        viejo = {}
    por = viejo.get("por", {}) if viejo.get("pts") == [[t[1], t[2]] for t in T] else {}
    ahora, hora = time.time(), time.localtime().tm_hour
    hechas = []
    for nom, (q, cada) in PETICIONES.items():
        k = clave(q)
        if k in por and ahora - por[k]["gen"] < cada - 120:
            continue
        if nom == "ahora" and 0 < hora < 6 and k in por:   # de madrugada casi nadie mira: cada 3 horas
            if ahora - por[k]["gen"] < 3 * 3600 - 120:
                continue
        u = OM + "?" + urllib.parse.urlencode({"latitude": ",".join(str(t[1]) for t in T),
                                               "longitude": ",".join(str(t[2]) for t in T), **q}, safe=",")
        try:
            r = urllib.request.Request(u, headers={"User-Agent": "BasatiNA-servidor-casa"})
            with urllib.request.urlopen(r, timeout=60) as f:
                j = json.loads(f.read().decode("utf-8"))
            if not isinstance(j, list) or len(j) != len(T):
                raise ValueError("respuesta rara")
        except Exception as e:
            apunta("%s: error %s (se queda lo anterior)" % (nom, type(e).__name__))
            continue
        por[k] = {"gen": int(ahora), "r": j}
        hechas.append(nom)
        time.sleep(5)
    if not hechas:
        return
    J = {"gen": int(ahora), "pts": [[t[1], t[2]] for t in T], "por": por}
    os.makedirs(os.path.dirname(SALIDA), exist_ok=True)
    tmp = SALIDA + ".tmp"
    with open(tmp, "w", encoding="utf-8") as f:
        json.dump(J, f, ensure_ascii=False, separators=(",", ":"))
    os.replace(tmp, SALIDA)
    apunta("%s (%d KB)" % (", ".join(hechas), os.path.getsize(SALIDA) // 1024))


if __name__ == "__main__":
    main()
