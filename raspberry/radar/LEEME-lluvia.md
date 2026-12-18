# ⏱️ Vigilante de lluvia «llueve en X minutos» (17 dic. 2026)

## Qué es
`lluvia_llega.py` corre en el mini PC HP cada 5 minutos (`lluvia-llega.timer`). Mira el radar de RainViewer,
calcula hacia dónde y a qué velocidad se mueve la lluvia y manda un **aviso push de prioridad alta** a cada celda
de Navarra (0,1° × 0,1°, temas `lluvia_<fila>_<columna>`) a la que va a llegar en 60 minutos o menos, con la hora
de llegada. La app (APK 6.5 / código 45, `LluviaPush.java`) lo enseña con **cuenta atrás en directo**.

Por qué así: la tarea de cada 15 minutos del móvil (`RiverJob.checkLluvia`) la duermen Android y Samsung cuando el
móvil está en reposo, y el aviso llegaba tarde o solo al abrir la app. El push de prioridad alta despierta el móvil.
La tarea antigua sigue de reserva: solo trabaja si `lluvia_llega.json` tiene más de 20 minutos (servidor caído).

## Instalar en el HP (una sola vez)
1. Programa y servicio:
   ```
   sudo -u basatina curl -fsSL -o /home/basatina/radar/lluvia_llega.py https://raw.githubusercontent.com/Son-Pe-Technology/basatina/main/raspberry/radar/lluvia_llega.py
   sudo curl -fsSL -o /etc/systemd/system/lluvia-llega.service https://raw.githubusercontent.com/Son-Pe-Technology/basatina/main/raspberry/radar/lluvia-llega.service
   sudo curl -fsSL -o /etc/systemd/system/lluvia-llega.timer https://raw.githubusercontent.com/Son-Pe-Technology/basatina/main/raspberry/radar/lluvia-llega.timer
   sudo install -d -o basatina -g basatina /datos/radar/rainviewer
   ```
2. Clave de Firebase (Consola de Firebase → ⚙️ Configuración del proyecto → Cuentas de servicio → Generar nueva
   clave privada). Copiarla al HP y dejarla en `/etc/basatina/firebase-sa.json`:
   ```
   sudo install -m 640 -o root -g basatina /tmp/firebase-sa.json /etc/basatina/firebase-sa.json
   rm /tmp/firebase-sa.json
   ```
3. Probar sin mandar nada y arrancar:
   ```
   sudo -u basatina python3 /home/basatina/radar/lluvia_llega.py --sin-enviar
   sudo systemctl daemon-reload
   sudo systemctl enable --now lluvia-llega.timer
   ```
4. Aviso de prueba a una celda (con la APK 6.5 y el aviso de lluvia activado):
   `sudo -u basatina python3 /home/basatina/radar/lluvia_llega.py --prueba 42.82 -1.64 14`

## Dónde mirar
- Registro: `/datos/radar/registro.log` (líneas «lluvia_llega:»).
- Resumen público: `<rutas_casa>/radar/lluvia_llega.json` (lo lee el Inicio: tarjeta `web/lluvia-llega.js`).
- Estado de cada celda (para no repetir avisos): `/home/basatina/radar/lluvia_llega_estado.json`.

## 📱 Avisos también a los iPhone (18 dic. 2026)
El mismo programa avisa ahora a los iPhone que tienen BasatiNA en la pantalla de inicio y han tocado
«🔔 Activar avisos de lluvia» en Ajustes (web: `web/lluvia-web.js` y `web/sw-avisos.js`). Va por «Web Push», el
sistema estándar de avisos para webs, no por los temas de Firebase (eso es solo de la app Android).
- Cada iPhone apuntado es un documento de Firestore `pushweb/<código al azar>` con su buzón de Apple, la celda, el
  pueblo y sus ajustes. El programa los busca solo cuando hay lluvia llegando a alguna celda (pocas lecturas).
- La llave que firma los avisos se crea sola la primera vez (`/home/basatina/radar/.vapid.pem`, entra en la copia de
  seguridad) y su parte pública queda en `<rutas_casa>/radar/vapid.json`. **Si se borra la llave, los iPhone tienen
  que volver a abrir BasatiNA para apuntarse con la nueva** (lo hacen solos al abrirla).
- No hace falta instalar nada: usa python3-jwt y python3-cryptography, que ya están.

### Actualizar el HP (una vez)
```
sudo -u basatina curl -fsSL -o /home/basatina/radar/lluvia_llega.py https://raw.githubusercontent.com/Son-Pe-Technology/basatina/main/raspberry/radar/lluvia_llega.py
sudo -u basatina python3 /home/basatina/radar/lluvia_llega.py
ls /datos/radar/publico/vapid.json
```
Y publicar las reglas de Firestore (bloque «pushweb» de `firestore.rules`): Firebase → Firestore → Reglas → pegar → Publicar.

### Probar
Con un iPhone apuntado (avisos activados en Ajustes), el mismo aviso de prueba de siempre le llega también:
`sudo -u basatina python3 /home/basatina/radar/lluvia_llega.py --prueba 42.82 -1.64 14`
Al final dice cuántos iPhone hay en esa celda y a cuántos se les ha entregado. En el registro salen líneas
«avisos a iPhone: N/M».

## ⏳ Cuánto va a durar (18 dic. 2026)
Cada aviso dice también cuánto va a durar la lluvia: «Durará entre 20 y 40 min; lo fuerte, unos 10 min» (o «Para
rato: más de 3 horas»). Lo calcula `duracion()` en `lluvia_llega.py`: mira en el radar cuántos km de lluvia vienen
detrás del frente y los divide por la velocidad. Se da como margen (± 30 %, o ± 50 % con tormentas o movimiento poco
claro) porque las tormentas cambian de forma mientras se mueven. Si la lluvia está casi quieta, no se dice nada.
Va en los campos `d1`, `d2` (999 = más de 3 h) y `df` del aviso y en las celdas de `lluvia_llega.json`.
- Android: lo enseña la APK 6.6 (versión 46) o más nueva; las anteriores siguen igual, sin la duración.
- iPhone y tarjeta del Inicio: sale solo, sin instalar nada.

### Actualizar el HP
```
sudo -u basatina curl -fsSL -o /home/basatina/radar/lluvia_llega.py https://raw.githubusercontent.com/Son-Pe-Technology/basatina/main/raspberry/radar/lluvia_llega.py
sudo -u basatina python3 /home/basatina/radar/lluvia_llega.py --sin-enviar
```
