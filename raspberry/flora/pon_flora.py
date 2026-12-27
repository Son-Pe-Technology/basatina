#!/usr/bin/env python3
"""Añade el «almacén» de Flora y fauna (arriba.conf y flora.conf) a /srv/ign/default.conf (27 dic. 2026).

Como pon_idena.py: se puede lanzar varias veces, guarda antes una copia (default.conf.antes-flora) y reescribe el archivo
sin cambiarle el «inodo», para que el contenedor «ign» vea el cambio con un «nginx -s reload». Lo lanza instalar.sh.

Uso:  sudo python3 pon_flora.py <carpeta del almacén DENTRO del contenedor>     (y --quita para dejarlo como estaba)
"""
import os, shutil, sys
CONF = os.environ.get("CONF", "/srv/ign/default.conf")
AQUI = os.path.dirname(os.path.abspath(__file__))
COPIA = CONF + ".antes-flora"
def escribe(s):
    with open(CONF, "r+") as f:
        f.seek(0); f.write(s); f.truncate()
if len(sys.argv) != 2: sys.exit("Falta la carpeta del almacén.")
if sys.argv[1] == "--quita":
    escribe(open(COPIA).read()); print("Dejado como estaba."); sys.exit(0)
s = open(CONF).read()
if "keys_zone=flora:" in s:
    print("El almacén ya estaba puesto: no se cambia nada."); sys.exit(0)
arriba = open(os.path.join(AQUI, "arriba.conf")).read().replace("@CARPETA@", sys.argv[1].rstrip("/"))
trozo = open(os.path.join(AQUI, "flora.conf")).read()
j = s.rindex("listen 8091;"); k = s.rindex("}")
if k < j: sys.exit("No encuentro el final del server de 8091.")
if "resolver " not in s: sys.exit("Falta el «resolver» de om.conf en default.conf.")
shutil.copy(CONF, COPIA)
s = s[:k] + "\n" + trozo + s[k:]
i = s.index("server {")
escribe(s[:i] + arriba + "\n" + s[i:])
print("Puesto. Copia de antes en", COPIA)
