# 🏠 Datos abiertos de Navarra desde el HP (31 dic. 2026)
datosabiertos.navarra.es no contesta a GitHub. El HP baja las farmacias de guardia (tres veces al día), el voluntariado (cada día) y el turismo (cada semana) y los deja en
`<rutas_casa>/radar/navarra-….dat`. Los recogen `tools/guardias.py`, `tools/voluntariado.py` y `tools/abiertos.py` por `tools/casa.py`, solo si la web no les contesta.

- Instalar o poner al día, en el HP: `curl -fsSL https://raw.githubusercontent.com/Son-Pe-Technology/basatina/main/raspberry/navarra/instalar.sh | sudo bash`
- Registro: `/datos/radar/registro.log` (líneas «navarra:»)
- Temporizador: `systemctl list-timers datos-navarra.timer`
- Apagarlo: `sudo systemctl disable --now datos-navarra.timer`
