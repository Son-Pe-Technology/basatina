#!/bin/bash
# Copia los datos del HP a la carpeta que lee la app («rutas_casa»/radar/casa-….json). Ver web/casa-datos.js.
DE=${BN_DE:-/opt/basatina/publico}; A=${BN_A:-/datos/radar/publico}; mal=0
for p in lluvia.json:casa-lluvia.json tiempo.json:casa-tiempo.json carreteras/vialidad.json:casa-vialidad.json; do
  o="$DE/${p%%:*}"; d="$A/${p##*:}"
  if python3 -I -c 'import json,sys;json.load(open(sys.argv[1],encoding="utf-8"))' "$o" 2>/dev/null; then
    { [ -f "$d" ] && [ ! "$o" -nt "$d" ]; } || { cp -p "$o" "$d.tmp" && chmod 644 "$d.tmp" && mv "$d.tmp" "$d"; } || mal=1
  else echo "no se puede leer $o"; mal=1; fi
done
exit $mal
