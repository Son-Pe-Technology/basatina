# 🤾 Balonmano desde el HP (22 dic. 2026)
La web de resultados de balonmano no contesta a los robots de GitHub. `balonmano.py` la lee desde el HP cada mañana a las
6:20 (`balonmano.timer`) y deja los partidos en `<rutas_casa>/radar/balonmano.json`. `tools/deporte.py` los recoge.

- Probar sin guardar: `sudo -u basatina python3 /home/basatina/deporte/balonmano.py --prueba`
- Registro: `/datos/radar/registro.log` (líneas «balonmano:»)
- Temporizador: `systemctl list-timers balonmano.timer`
