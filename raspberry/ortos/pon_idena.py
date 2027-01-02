#!/usr/bin/env python3
"""Añade el «almacén» de fotos aéreas de IDENA (idena.conf) a /srv/ign/default.conf (21 dic. 2026).

Igual que pon_om.py: se puede lanzar varias veces (si ya está puesto, no hace nada), guarda antes una copia
(default.conf.antes-idena) y reescribe el archivo sin cambiarle el «inodo», para que el contenedor «ign»,
que lo tiene montado, vea el cambio con un simple «nginx -s reload».

Uso (en el HP):  sudo python3 pon_idena.py /var/cache/nginx/idena
El argumento es la carpeta DENTRO del contenedor donde se guardan las fotos: tiene que estar en el disco grande.
"""
import os, shutil, sys
CONF = "/srv/ign/default.conf"
AQUI = os.path.dirname(os.path.abspath(__file__))
if len(sys.argv) != 2:
    sys.exit("Falta la carpeta del almacén. Ejemplo: sudo python3 pon_idena.py /var/cache/nginx/idena")
carpeta = sys.argv[1].rstrip("/")
s = open(CONF).read()
if "keys_zone=idena:" in s:
    print("Ya estaba puesto: no se cambia nada."); sys.exit(0)
trozo = open(os.path.join(AQUI, "idena.conf")).read()
shutil.copy(CONF, CONF + ".antes-idena")
# 120 GB como mucho; una foto que nadie pide en 10 años se borra sola
arriba = ("proxy_cache_path %s levels=1:2 keys_zone=idena:100m max_size=120g inactive=3650d use_temp_path=off;\n"
          "# las respuestas de IDENA que no son una foto (errores en texto) no se guardan\n"
          "map $upstream_http_content_type $idena_no_es_foto { ~^image/ 0; default 1; }\n") % carpeta
i = s.index("server {")
s = s[:i] + arriba + "\n" + s[i:]
j = s.rindex("listen 8091;")
k = s.rindex("}")
assert k > j, "no encuentro el final del server de 8091"
s = s[:k] + "\n" + trozo + s[k:]
with open(CONF, "r+") as f:
    f.seek(0); f.write(s); f.truncate()
print("Puesto. Copia de antes en", CONF + ".antes-idena")
