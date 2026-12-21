# 🌊 Vigilante de los ríos: avisos de crecida de todos los ríos (21 dic. 2026)

## Qué es
`rios_avisos.py` corre en el mini PC HP cada 10 minutos (`rios-avisos.timer`). Mira todas las estaciones de aforo de
los ríos de la app (Arga, Irati, Ega, Aragón y Ebro con sus afluentes, del SAIH Ebro; y Bidasoa, Baztan y Urumea,
de la red del Gobierno de Navarra) y manda **un aviso push por río** al tema de Firebase `rio_<río>`:

| Aviso | Cuándo |
|---|---|
| 🟡 🟠 🔴 | El nivel pasa el umbral oficial de aviso amarillo, naranja o rojo de la Confederación (o sube de uno a otro). En el norte, cuando la estación pasa a prealerta o alerta |
| 📈 Sube rápido | El nivel sube 30 cm o más en una hora (o, si solo hay caudal, un 50 % y al menos 10 m³/s). Como mucho uno cada 3 horas por estación |
| 🟢 Vuelve a la normalidad | Baja de todos los avisos (con un pequeño margen, para no avisar 20 veces si el río baila justo en el umbral) |

Las cifras se cambian arriba del todo de `rios_avisos.py` (SUBIDA_M, MARGEN…).

Cada móvil se apunta solo a los ríos que marca en Ajustes → «🔔 Avisos en el móvil» (de serie, el Arga). Hace falta la
app 6.7 (código 47). Con la app vieja sigue el aviso de siempre del Arga en Burlada, calculado por el móvil.

Mientras el servidor funciona, el móvil ya no calcula el aviso del Arga por su cuenta. Si el servidor se cae (el resumen
`rios_avisos.json` lleva más de 30 minutos sin actualizarse), el móvil vuelve a avisar él del Arga en Burlada (reserva).

La primera vez que se ejecuta solo apunta cómo está cada estación y **no manda nada** (así no salta un aviso a todo
el mundo al instalarlo).

## Instalar en el HP (una sola vez)
La clave de Firebase (`/etc/basatina/firebase-sa.json`) ya está puesta desde el vigilante de la lluvia.
```
sudo -u basatina mkdir -p /home/basatina/rios
sudo -u basatina curl -fsSL -o /home/basatina/rios/rios_avisos.py https://raw.githubusercontent.com/Son-Pe-Technology/basatina/main/raspberry/rios/rios_avisos.py
sudo curl -fsSL -o /etc/systemd/system/rios-avisos.service https://raw.githubusercontent.com/Son-Pe-Technology/basatina/main/raspberry/rios/rios-avisos.service
sudo curl -fsSL -o /etc/systemd/system/rios-avisos.timer https://raw.githubusercontent.com/Son-Pe-Technology/basatina/main/raspberry/rios/rios-avisos.timer
sudo -u basatina python3 /home/basatina/rios/rios_avisos.py --estaciones
sudo -u basatina python3 /home/basatina/rios/rios_avisos.py
sudo systemctl daemon-reload
sudo systemctl enable --now rios-avisos.timer
```

## Probar
Con la app 6.7 y el río marcado en Ajustes:
```
sudo -u basatina python3 /home/basatina/rios/rios_avisos.py --prueba arga
```
Ríos: `arga`, `irati`, `ega`, `aragon`, `ebro`, `bidasoa`.

## Dónde mirar
- Registro: `/datos/radar/registro.log` (líneas «rios_avisos:»).
- Resumen público: `<rutas_casa>/radar/rios_avisos.json`.
- Estado de cada estación (para no repetir avisos): `/home/basatina/rios/rios_estado.json`.
- ¿Funciona el temporizador?: `systemctl list-timers rios-avisos.timer`
