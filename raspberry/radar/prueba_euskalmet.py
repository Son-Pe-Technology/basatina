#!/usr/bin/env python3
"""
🧪 Prueba de la API de Euskalmet desde la Raspberry (BasatiNA, 29 nov. 2026).

Para qué sirve: comprobar que las claves funcionan y averiguar qué direcciones de la API dan datos
del radar de Kapildui. No guarda nada y no enseña ninguna clave: solo el código de respuesta
(200 = bien, 401/403 = problema con el pase, 404 = esa dirección no existe) y el tipo de contenido.

Cómo firma: Euskalmet pide un «pase» (JWT) firmado con la clave privada (RS256), con estos datos:
  aud = "met01.apikey" (fijo), version = "1.0.0" (fijo), iss = quién lo emite, iat/exp = cuándo se
  emite y cuándo caduca, y loginId = la huella de la clave (fingerPrint.txt).
Se manda en la cabecera: Authorization: Bearer <pase>
"""
import json, os, time, urllib.request, urllib.error
import jwt   # paquete python3-jwt

CARPETA = os.path.expanduser("~/.euskalmet")
BASE = "https://api.euskadi.eus"

def pase():
    privada = open(os.path.join(CARPETA, "privateKey.pem")).read()
    huella = open(os.path.join(CARPETA, "fingerPrint.txt")).read().strip()
    ahora = int(time.time())
    datos = {"aud": "met01.apikey", "iss": "BasatiNA", "version": "1.0.0",
             "iat": ahora, "exp": ahora + 600,   # caduca en 10 minutos (buena práctica: pases cortos)
             "loginId": huella}
    return jwt.encode(datos, privada, algorithm="RS256")

def prueba(ruta, token):
    req = urllib.request.Request(BASE + ruta, headers={"Authorization": "Bearer " + token,
                                                       "User-Agent": "BasatiNA-prueba/1.0"})
    try:
        with urllib.request.urlopen(req, timeout=30) as r:
            tipo = r.headers.get("Content-Type", "?")
            cuerpo = r.read(400)
            muestra = cuerpo.decode("utf-8", "replace").replace("\n", " ")[:160] if "json" in tipo else f"{len(cuerpo)}+ bytes"
            print(f"200  {ruta}\n     tipo: {tipo}\n     {muestra}")
    except urllib.error.HTTPError as e:
        print(f"{e.code}  {ruta}")
    except Exception as e:
        print(f"ERR  {ruta}  ({type(e).__name__})")

if __name__ == "__main__":
    t = pase()
    for ruta in ["/euskalmet/geo/regions",
                 "/euskalmet/radar/reports",
                 "/euskalmet/radar/reports/kapildui",
                 "/euskalmet/maps/measured",
                 "/euskalmet/maps/measured/precipitation",
                 "/euskalmet/stations"]:
        prueba(ruta, t)
        time.sleep(1)
