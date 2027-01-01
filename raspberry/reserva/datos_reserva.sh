#!/bin/bash
# Copia los datos del HP a la carpeta que lee la app («rutas_casa»/radar/casa-….json). Ver web/casa-datos.js.
DE=${BN_DE:-/opt/basatina/publico}; A=${BN_A:-/datos/radar/publico}; P=${BN_P:-/home/basatina/reserva}; mal=0
# la luz y las estaciones las hace propios.sh
for p in $DE/lluvia.json:casa-lluvia.json $DE/tiempo.json:casa-tiempo.json $DE/carreteras/vialidad.json:casa-vialidad.json \
         $P/luz/luz.json:casa-luz.json $P/estaciones/estaciones.json:casa-estaciones.json; do
  o="${p%%:*}"; d="$A/${p##*:}"
  if python3 -I -c 'import json,sys;json.load(open(sys.argv[1],encoding="utf-8"))' "$o" 2>/dev/null; then
    { [ -f "$d" ] && [ ! "$o" -nt "$d" ]; } || { cp -p "$o" "$d.tmp" && chmod 644 "$d.tmp" && mv "$d.tmp" "$d"; } || mal=1
  else echo "no se puede leer $o"; mal=1; fi
done
exit $mal
