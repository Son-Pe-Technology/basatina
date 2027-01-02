#!/usr/bin/env python3
"""Añade el «almacén» de Open‑Meteo (om.conf) a /srv/ign/default.conf (7 dic. 2026).
Se puede lanzar varias veces: si ya está puesto, no hace nada. Guarda antes una copia (default.conf.antes-om).
Escribe el archivo SIN cambiarle el «inodo» (lo abre y lo reescribe), para que el contenedor ign, que lo tiene
montado, vea el cambio con un simple «nginx -s reload»."""
import os, shutil, sys
CONF = "/srv/ign/default.conf"
AQUI = os.path.dirname(os.path.abspath(__file__))
s = open(CONF).read()
if "keys_zone=om:" in s:
    print("Ya estaba puesto: no se cambia nada."); sys.exit(0)
trozo = open(os.path.join(AQUI, "om.conf")).read()
shutil.copy(CONF, CONF + ".antes-om")
linea = "proxy_cache_path /var/cache/nginx/om    levels=1:2 keys_zone=om:20m    max_size=2g   inactive=3d   use_temp_path=off;\n"
i = s.index("server {")
s = s[:i] + linea + "\n" + s[i:]
# dentro del ÚLTIMO server (el de 8091), antes de su llave de cierre
j = s.rindex("listen 8091;")
k = s.rindex("}")
assert k > j, "no encuentro el final del server de 8091"
s = s[:k] + "\n" + trozo + s[k:]
with open(CONF, "r+") as f:
    f.seek(0); f.write(s); f.truncate()
print("Puesto. Copia de antes en", CONF + ".antes-om")
