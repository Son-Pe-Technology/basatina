#!/bin/bash
# Pone en el HP el espejo de los datos de GitHub (2 ene. 2027). Se puede lanzar las veces que haga falta.
set -u
R=https://raw.githubusercontent.com/Son-Pe-Technology/basatina/main/raspberry/reserva; D=/home/basatina/radar; T=$(mktemp -d)
mal(){ echo; echo "❌ $1"; echo "Las demás tareas del servidor siguen como estaban. Cópiale este mensaje a Claude."; exit 1; }
[ "$(id -u)" = 0 ] || mal "Falta «sudo» delante de la orden."
[ "$(hostname)" = basatina-micro ] && mal "Estás en el Dell. Escribe «exit» para volver al HP."
[ -d /datos/radar/publico ] || mal "No encuentro la carpeta /datos/radar/publico. ¿Está montado el disco grande?"
echo "1 de 3 · Bajando el programa…"
for f in espejo.py reserva-espejo.service reserva-espejo.timer; do curl -fsSL -o "$T/$f" "$R/$f" || mal "No se ha podido bajar $f"; done
install -o basatina -m 755 "$T/espejo.py" $D/espejo.py || mal "No se ha podido guardar el programa."
echo "2 de 3 · Copiando los datos por primera vez (un minuto)…"
sudo -u basatina -H python3 $D/espejo.py || mal "Algún dato no se ha podido copiar."
echo "3 de 3 · Poniendo el horario y probándolo desde internet…"
cp "$T"/reserva-espejo.* /etc/systemd/system/ && systemctl daemon-reload && systemctl enable --now reserva-espejo.timer >/dev/null 2>&1 || mal "No se ha podido poner el horario."
for n in main-noticias_noticias aemet-m_31201 tiempo-casa-avisos luz-luz; do
  c=$(curl -s -m 20 -D - -o /dev/null -H 'Origin: https://basatina.es' https://basatina-rutas.tail90d42d.ts.net/radar/gh-$n.json | tr -d '\r')
  echo "$c" | grep -q '^HTTP.* 200' || mal "gh-$n.json no se ve desde internet."
  echo "$c" | grep -qi '^access-control-allow-origin' || mal "gh-$n.json se ve, pero la app no tiene permiso para leerlo."
done
rm -rf "$T"; echo; echo "✅ Listo. El HP guarda ya $(ls /datos/radar/publico/gh-*.json | wc -l) datos de reserva y los pone al día cada 5 minutos."
