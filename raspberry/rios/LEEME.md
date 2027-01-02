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

## El Bidasoa, leído desde casa (29 dic. 2026)
La web del Gobierno de Navarra no contesta a los ordenadores de GitHub desde el 23 de diciembre de 2026, pero sí desde aquí.
`rios_avisos.py` la lee ahora él mismo con `rios_norte.py` (el de `tools/`, copiado a su carpeta) y deja
`<rutas_casa>/radar/norte.json` para la app y la web. Si falta ese archivo o la web no contesta, mira la rama `rios-norte`, como antes.
```
sudo -u basatina curl -fsSL -o /home/basatina/rios/rios_norte.py https://raw.githubusercontent.com/Son-Pe-Technology/basatina/main/tools/rios_norte.py
sudo -u basatina curl -fsSL -o /home/basatina/rios/rios_avisos.py https://raw.githubusercontent.com/Son-Pe-Technology/basatina/main/raspberry/rios/rios_avisos.py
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

---

# 📰 Datos para las crónicas de BasatiNA (21 dic. 2026)

## Qué es
`cronicas_datos.py` corre en el HP cada 10 minutos (`cronicas-datos.timer`), después del vigilante de los ríos:

1. **Apunta el pasado** en el disco grande (`/datos/radar/historial`), que antes no se guardaba:
   - `rios.jsonl`: cómo está cada estación de los ríos, una vez por hora.
   - `embalses.jsonl`: volumen (hm³) y % de llenado de los embalses de Navarra, una vez por hora (SAIH Ebro).
   - `lluvia/AAAA-MM-DD.json`: la lluvia de cada pueblo según el radar, día a día.
   Se guarda un año.
2. **Calcula las crónicas** (sin IA, solo cuentas) y las deja en `<rutas_casa>/radar/cronicas_datos.json`:
   - 🌧️ **Borrasca**: cuando algún río llega a aviso amarillo, o al menos dos estaciones suben medio metro, y la
     crecida ya ha pasado (pico hace 12 horas o más y los ríos ya bajan).
   - 💧 **Embalses de la semana**: los lunes desde las 8 (cuando ya hay una semana de datos).

**Desde el 22 dic. 2026** sale una sola: el **balance del agua**, los lunes, miércoles y viernes a las 7:38 (embalses y ríos con
su porcentaje, y litros por comarca desde el balance anterior). Para verlo sin guardar nada: `cronicas_datos.py --balance`.

Luego GitHub (`tools/ia_cronicas.py`, cada 2 horas) recoge ese archivo, la IA escribe la noticia **solo con esas
cifras**, se comprueba que no ha metido ninguna cifra que no esté en los datos y va a **Noticias → Borradores de la
IA** para revisarla. Nunca se publica sola.

## Instalar en el HP (una sola vez)
```
sudo -u basatina curl -fsSL -o /home/basatina/rios/cronicas_datos.py https://raw.githubusercontent.com/Son-Pe-Technology/basatina/main/raspberry/rios/cronicas_datos.py
sudo curl -fsSL -o /etc/systemd/system/cronicas-datos.service https://raw.githubusercontent.com/Son-Pe-Technology/basatina/main/raspberry/rios/cronicas-datos.service
sudo curl -fsSL -o /etc/systemd/system/cronicas-datos.timer https://raw.githubusercontent.com/Son-Pe-Technology/basatina/main/raspberry/rios/cronicas-datos.timer
sudo -u basatina python3 /home/basatina/rios/cronicas_datos.py --siembra
sudo -u basatina python3 /home/basatina/rios/cronicas_datos.py
sudo systemctl daemon-reload
sudo systemctl enable --now cronicas-datos.timer
```
`--siembra` intenta rellenar las últimas horas de cada río con la gráfica del SAIH, para no empezar de cero.

## Embalses para la web (29 dic. 2026)
Cada hora deja `<rutas_casa>/radar/embalses.json`: volumen, % de llenado, lo que entra y sale, y la historia (60 días, un punto cada 6 h).
Lo pinta `web/embalses-plus.js` (en la web, todo; en la app, la gráfica y la ficha de cada uno).
```
sudo -u basatina python3 /home/basatina/rios/cronicas_datos.py --embalses
```

## Mirar
- Lo que saldría ahora, sin guardar nada: `sudo -u basatina python3 /home/basatina/rios/cronicas_datos.py --ver`
- Registro: `/datos/radar/registro.log` (líneas «crónicas:»).
- Lo publicado: `<rutas_casa>/radar/cronicas_datos.json`.
