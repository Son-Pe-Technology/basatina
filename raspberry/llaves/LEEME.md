# 🔑 Llavero de BasatiNA (4 dic. 2026)

## Por qué
Las claves de AEMET, TomTom, Pl@ntNet y HeiGIT estaban en Firestore `claves/app`, y cualquier móvil (incluso sin cuenta)
podía leerlas. Una clave que llega al móvil deja de ser secreta, y las condiciones de AEMET y de los planes gratis
piden no repartirla. Con el llavero, **el servidor de casa pone la clave** y el móvil no la ve nunca.

## Cómo encaja con la app
- Si la clave sigue en `claves/app`, la app la usa como siempre (nada cambia).
- Si **quitas** la clave de `claves/app`, la app pide ese servicio por `<rutas_casa>/llaves/...` y el llavero pone la clave.
- Así se puede montar con calma y quitar las claves de Firebase cuando el llavero ya funcione.

## Instalarlo en el mini PC HP (una sola vez)
Paso a paso en el mensaje de Claude del 4 dic. 2026. Resumen:
1. Copiar `llaves.py` a `/opt/basatina/llaves/`.
2. Crear el grupo y el usuario `basatina-llaves` (`sudo groupadd --system basatina-llaves` y `sudo useradd --system --no-create-home --shell /usr/sbin/nologin -g basatina-llaves basatina-llaves`) y el fichero `/etc/basatina/llaves.env` (permisos 640, root:basatina-llaves).
3. Instalar `basatina-llaves.service` en `/etc/systemd/system/` y arrancarlo.
4. Publicarlo en Funnel con `--set-path /llaves`.
5. Comprobar `<rutas_casa>/llaves/salud` → `ok aemet,tomtom,plantnet,ors`.
6. Borrar de la app (⭐ Panel → Claves de servicios) AEMET, TomTom, Pl@ntNet, Rainbow y «Rutas del GPS».
   **No** borrar Web3Forms (esas son públicas por diseño) ni «rutas_casa» (es la dirección del servidor).

## Cambiar una clave
Editar `/etc/basatina/llaves.env` y reiniciar el servicio (`sudo systemctl restart basatina-llaves`).
No guardarla otra vez desde la app: volvería a quedar a la vista de cualquier móvil.

## Qué guarda
Nada. No apunta qué se pide ni desde dónde. Solo cuenta peticiones por minuto en memoria para los límites.
