#!/bin/bash
# 🩺 Ficha de salud de los dos equipos (va en el Dell, basatina-micro, cada 5 minutos).
# Mira el Dell y el HP y deja la ficha en el HP (/srv/salud/salud.json), que la publica en
# <servidor>/salud/salud.json. El vigilante de GitHub (tools/vigilante.py) la lee y avisa en la app.
set -uo pipefail
PY=/usr/local/lib/basatina/salud_datos.py
HP=basatina@basatina-rutas
dell=$(python3 "$PY") || exit 1
hp=$(ssh -o BatchMode=yes -o ConnectTimeout=20 "$HP" BASATINA_HP=1 python3 - < "$PY") || { echo "El HP no contesta por SSH"; exit 1; }
printf '{"t":%s,"equipos":{"hp":%s,"dell":%s}}\n' "$(date +%s)" "$hp" "$dell" \
  | ssh -o BatchMode=yes "$HP" 'cat > /srv/salud/salud.json.tmp && mv -f /srv/salud/salud.json.tmp /srv/salud/salud.json'
echo "Ficha de salud actualizada"
