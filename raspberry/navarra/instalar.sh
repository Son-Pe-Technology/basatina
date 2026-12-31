#!/bin/bash
# Instala en el HP la descarga de datos abiertos de Navarra (31 dic. 2026). Se puede lanzar las veces que haga falta.
set -u
R=${NA_REPO:-https://raw.githubusercontent.com/Son-Pe-Technology/basatina/main/raspberry/navarra}
D=/home/basatina/navarra
mal(){ echo; echo "❌ $1"; echo "El resto del servidor sigue como estaba. Cópiale este mensaje a Claude."; exit 1; }
[ "$(id -u)" = 0 ] || mal "Falta «sudo» delante de la orden."
[ "$(hostname)" = basatina-micro ] && mal "Estás en el Dell. Escribe «exit» para volver al HP."
[ -d /datos/radar/publico ] || mal "No encuentro la carpeta /datos/radar/publico. ¿Está montado el disco grande?"
echo "1 de 3 · Bajando los archivos…"
mkdir -p $D && for f in datos_navarra.py datos-navarra.service datos-navarra.timer; do curl -fsSL -o "$D/$f" "$R/$f" || mal "No se ha podido bajar $f"; done
chown -R basatina: $D
echo "2 de 3 · Pidiendo los datos por primera vez (tarda unos minutos)…"
sudo -u basatina python3 $D/datos_navarra.py --todo || mal "Algún dato no ha bajado. Mira las líneas con ❌ de aquí arriba."
echo "3 de 3 · Poniendo el horario…"
cp $D/datos-navarra.service $D/datos-navarra.timer /etc/systemd/system/ && systemctl daemon-reload && systemctl enable --now datos-navarra.timer >/dev/null 2>&1 || mal "No se ha podido poner el horario."
echo; echo "✅ Listo. El HP pedirá los datos él solo a las 2:05, a las 7:50 y a las 13:20."
