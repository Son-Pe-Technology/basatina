#!/bin/bash
# Pone al día el despertador de los robots en el HP (31 dic. 2026). Se puede lanzar las veces que haga falta.
set -u
R=${DE_REPO:-https://raw.githubusercontent.com/Son-Pe-Technology/basatina/main/raspberry/despertador}
F=/home/basatina/radar/despertador.py
mal(){ echo; echo "❌ $1"; echo "El despertador sigue como estaba. Cópiale este mensaje a Claude."; exit 1; }
[ "$(id -u)" = 0 ] || mal "Falta «sudo» delante de la orden."
[ "$(hostname)" = basatina-micro ] && mal "Estás en el Dell. Escribe «exit» para volver al HP."
[ -f "$F" ] || mal "No encuentro el despertador de ahora ($F)."
echo "1 de 3 · Bajando el programa nuevo…"
N=$(mktemp -d) && chmod 755 "$N" && curl -fsSL -o "$N/despertador.py" "$R/despertador.py" || mal "No se ha podido bajar."
chmod 644 "$N/despertador.py"
echo "2 de 3 · Probándolo sin lanzar nada…"
S=$(sudo -u basatina -H python3 "$N/despertador.py" --ver 2>&1) || { echo "$S"; mal "El programa nuevo da error."; }
echo "$S"; echo "$S" | grep -q "Lista leída de: GitHub" || mal "No ha podido leer la lista de robots de GitHub."
echo "3 de 3 · Cambiándolo por el de ahora (guardo el viejo como despertador.py.viejo)…"
cp -p "$F" "$F.viejo" && install -o basatina -g basatina -m 644 "$N/despertador.py" "$F" || mal "No se ha podido cambiar."
rm -rf "$N"
if systemctl start despertador.service; then echo; echo "✅ Listo. El HP lanza ya también los robots de hora fija."
else cp -p "$F.viejo" "$F"; mal "Al arrancarlo ha fallado: he vuelto a poner el de antes."; fi
