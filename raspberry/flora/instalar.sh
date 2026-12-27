#!/bin/bash
# Instala en el HP el almacén de fotos y cantos de Flora y fauna (27 dic. 2026). Se puede lanzar las veces que haga falta.
# Si algo no cuadra, se para, deja los mapas y el radar como estaban y lo dice.
set -u
R=${FF_REPO:-https://raw.githubusercontent.com/Son-Pe-Technology/basatina/main/raspberry/flora}
D=/home/basatina/flora
mal(){ echo; echo "❌ $1"; echo "No pasa nada: el resto del servidor sigue como estaba. Cópiale este mensaje a Claude."; exit 1; }
[ "$(id -u)" = 0 ] || mal "Falta «sudo» delante de la orden."
docker ps --format '{{.Names}}' | grep -qx ign || mal "No encuentro el contenedor «ign» en marcha."
echo "1 de 5 · Bajando los archivos…"
mkdir -p $D && for f in arriba.conf flora.conf pon_flora.py sembrar_flora.py sembrar-flora.service sembrar-flora.timer; do curl -fsSL -o "$D/$f" "$R/$f" || mal "No se ha podido bajar $f"; done
chown -R basatina: $D
echo "2 de 5 · Buscando sitio en el disco grande…"
# la misma carpeta de almacenes que usan las fotos de «Ayer y hoy», que ya está en el disco de 5 TB
IDE=$(grep -oP 'proxy_cache_path\s+\K\S+(?=.*keys_zone=idena:)' /srv/ign/default.conf | head -1)
[ -n "$IDE" ] || mal "No encuentro el almacén de «Ayer y hoy» en default.conf."
CAR=""
while read -r DES ORI; do
  case "$IDE" in "$DES"/*) A=$(df --output=target "$ORI" | tail -1); [ "$A" = /datos ] && CAR="$DES/flora";; esac
done < <(docker inspect ign --format '{{range .Mounts}}{{.Destination}} {{.Source}}{{"\n"}}{{end}}' | grep . )
[ -n "$CAR" ] || { docker inspect ign --format '{{range .Mounts}}{{.Destination}} <- {{.Source}}{{"\n"}}{{end}}'; mal "El almacén no tiene hueco preparado en el disco de 5 TB (almacén de ahora: $IDE)."; }
echo "    Irá en $CAR"
echo "3 de 5 · Preparando el almacén…"
NUEVO=0; grep -q 'keys_zone=flora:' /srv/ign/default.conf || NUEVO=1
python3 $D/pon_flora.py "$CAR" || mal "No se ha podido cambiar la configuración."
if ! docker exec ign nginx -t 2>/tmp/flora-nginx.txt; then cat /tmp/flora-nginx.txt; [ $NUEVO = 1 ] && python3 $D/pon_flora.py --quita; mal "nginx no acepta la configuración nueva."; fi
docker exec ign nginx -s reload || mal "nginx no se ha podido recargar."
sleep 2
echo "4 de 5 · Probando con una foto…"
P=/ff/u/wikipedia/commons/3/3b/Eurasian_Bittern_-_Torrile_-_Italy_4528_%2815409347121%29.jpg
# dos veces: la primera la trae de su web, la segunda ya tiene que salir de casa (HIT)
curl -s -o /dev/null -m 60 "http://127.0.0.1:8091$P"
F=$(curl -s -o /dev/null -m 60 -D - "http://127.0.0.1:8091$P" | tr -d '\r' | grep -i '^x-cache')
echo "$F" | grep -q HIT || mal "La foto de prueba no se ha guardado (respuesta: ${F:-ninguna})."
echo "    Guardada y servida desde casa."
echo "5 de 5 · Poniendo en marcha la descarga…"
cp $D/sembrar-flora.service $D/sembrar-flora.timer /etc/systemd/system/ && systemctl daemon-reload && systemctl enable --now sembrar-flora.timer >/dev/null 2>&1 && systemctl restart sembrar-flora.service || mal "No se ha podido poner en marcha la descarga."
echo; echo "✅ Listo. El HP ya está bajando las fotos y los cantos él solo. Puedes cerrar la ventana."
echo "Para ver por dónde va:  journalctl -u sembrar-flora -n 5 --no-pager"
