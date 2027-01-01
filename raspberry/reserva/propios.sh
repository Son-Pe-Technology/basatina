#!/bin/bash
# El HP hace por su cuenta el precio de la luz o los datos de las estaciones (los mismos programas que GitHub, del repositorio
# que el HP pone al día cada 5 minutos). Uso: propios.sh luz | estaciones. Luego datos_reserva.sh los deja donde los lee la app.
set -u
REPO=${BN_REPO:-/opt/basatina/repo}; P=${BN_P:-/home/basatina/reserva}
case "${1:-}" in luz) py=luz.py; V=LUZ;; estaciones) py=estaciones_mar.py; V=ESTACIONES;; *) echo "Uso: propios.sh luz | estaciones"; exit 2;; esac
t="$P/$1-nuevo"; mkdir -p "$P/$1" "$t" && cd "$t" || exit 1
env "${V}_PUB=$t" "${V}_VIEJO=file://$P/$1/$1.json" python3 "$REPO/tools/$py" || exit 1
# se escribe aparte y se cambia de golpe, para que nadie lea un archivo a medias
[ -f "$t/$1.json" ] && mv "$t/$1.json" "$P/$1/$1.json"
[ -f "$P/$1/$1.json" ] || { echo "No hay datos de $1"; exit 1; }
