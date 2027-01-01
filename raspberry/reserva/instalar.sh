#!/bin/bash
# Instala en el HP los datos de reserva para la app (1 ene. 2027). Se puede lanzar las veces que haga falta.
set -u
R=https://raw.githubusercontent.com/Son-Pe-Technology/basatina/main/raspberry/reserva
D=/home/basatina/radar; T=$(mktemp -d)
mal(){ echo; echo "❌ $1"; echo "Las demás tareas del servidor siguen como estaban. Cópiale este mensaje a Claude."; exit 1; }
[ "$(id -u)" = 0 ] || mal "Falta «sudo» delante de la orden."
[ "$(hostname)" = basatina-micro ] && mal "Estás en el Dell. Escribe «exit» para volver al HP."
[ -d /datos/radar/publico ] || mal "No encuentro la carpeta /datos/radar/publico. ¿Está montado el disco grande?"
grep -q LUZ_VIEJO /opt/basatina/repo/tools/luz.py && grep -q ESTACIONES_VIEJO /opt/basatina/repo/tools/estaciones_mar.py || mal "El HP aún no ha bajado los cambios de GitHub. Espera 5 minutos y repite la orden."
echo "1 de 3 · Bajando los archivos…"
for f in datos_reserva.sh propios.sh datos-reserva.service datos-reserva.timer reserva-luz.service reserva-luz.timer reserva-estaciones.service reserva-estaciones.timer; do curl -fsSL -o "$T/$f" "$R/$f" || mal "No se ha podido bajar $f"; done
install -o basatina -m 755 "$T/datos_reserva.sh" $D/datos_reserva.sh && install -o basatina -m 755 "$T/propios.sh" $D/propios.sh && install -d -o basatina -m 755 /home/basatina/reserva || mal "No se ha podido guardar el programa."
echo "2 de 3 · Preparando los datos por primera vez (puede tardar 3 o 4 minutos)…"
for x in luz estaciones; do sudo -u basatina bash $D/propios.sh $x || mal "No se ha podido preparar: $x"; done
sudo -u basatina bash $D/datos_reserva.sh || mal "Algún dato no se ha podido copiar."
ls -l --time-style='+%H:%M' /datos/radar/publico/casa-*.json | awk '{print "   "$6"  "$7}'
echo "3 de 3 · Poniendo el horario y probándolo desde internet…"
cp "$T"/*.service "$T"/*.timer /etc/systemd/system/ && systemctl daemon-reload && systemctl enable --now datos-reserva.timer reserva-luz.timer reserva-estaciones.timer >/dev/null 2>&1 || mal "No se ha podido poner el horario."
for n in lluvia tiempo vialidad luz estaciones; do
  c=$(curl -s -m 20 -D - -o /dev/null -H 'Origin: https://basatina.es' https://basatina-rutas.tail90d42d.ts.net/radar/casa-$n.json | tr -d '\r')
  echo "$c" | grep -q '^HTTP.* 200' || mal "casa-$n.json no se ve desde internet."
  echo "$c" | grep -qi '^access-control-allow-origin' || mal "casa-$n.json se ve, pero la app no tiene permiso para leerlo."
  echo "$c" | grep -qi '^last-modified' || mal "casa-$n.json no dice su fecha."
done
echo; echo "✅ Listo. Si GitHub falla, la app ya puede leer del HP la lluvia, el mapa del tiempo, las carreteras, la luz y las estaciones."
