#!/usr/bin/env python3
"""
📡 Radar de AEMET para BasatiNA (Raspberry de casa «basatina-rutas»), 29 nov. 2026.

Qué hace: cada 10 minutos (lo lanza el temporizador radar.timer) pide a AEMET OpenData la última
imagen de los radares regionales que cubren Navarra y la guarda en el disco duro (/datos/radar).
Con esas imágenes, más adelante, la Raspberry calculará su propia previsión de lluvia a corto plazo
(hacia dónde y a qué velocidad se mueven las nubes de lluvia) y la lluvia acumulada por cuencas.

- Clave de AEMET: se lee de ~/.aemet (solo la puede leer el usuario pedro, chmod 600). Nunca va en el código.
- Radares: «za» (Zaragoza) y «ss», los dos que respondían el 29 nov. 2026 y cubren Navarra
  (cada radar regional abarca un círculo de 240 km).
- AEMET contesta en dos pasos: primero un JSON con una dirección («datos») y luego la imagen en esa dirección.
- A veces AEMET no tiene la imagen (contesta 404). No pasa nada: se apunta en el registro y se vuelve
  a intentar en la siguiente vuelta, a los 10 minutos.
- Si la imagen es igual que la anterior (AEMET aún no ha sacado una nueva), no se guarda repetida.
- Datos de AEMET: uso libre citando la fuente («© AEMET»).
- 29 nov. 2026: además, el radar de Kapildui de Euskalmet (ver kapildui.py), más cerca de Navarra y con más detalle.

Dónde queda todo:
  /datos/radar/<radar>/AAAA/MM/DD/<radar>_AAAAMMDD_HHMM.<gif|png|jpg>   (hora UTC, la de AEMET)
  /datos/radar/<radar>/ultimo.<ext>                                     (copia de la última)
  /datos/radar/registro.log                                             (qué ha pasado en cada vuelta)
"""
import datetime, hashlib, json, os, sys, time, urllib.request, urllib.error

RADARES = ["za", "ss"]
DESTINO = "/datos/radar"
API = "https://opendata.aemet.es/opendata/api/red/radar/regional/"
CLAVE_ARCHIVO = os.path.expanduser("~/.aemet")
REGISTRO = os.path.join(DESTINO, "registro.log")


def apunta(texto):
    """Escribe una línea en el registro con la hora (y en pantalla, por si se lanza a mano)."""
    linea = datetime.datetime.now().strftime("%Y-%m-%d %H:%M:%S") + "  " + texto
    print(linea)
    try:
        with open(REGISTRO, "a", encoding="utf-8") as f:
            f.write(linea + "\n")
    except OSError:
        pass


def pide(url, clave=None, intentos=3):
    """Descarga una dirección. Si falla por la red o AEMET va saturado (429/5xx), lo reintenta un poco después."""
    for n in range(intentos):
        try:
            req = urllib.request.Request(url, headers={"User-Agent": "BasatiNA-radar/1.0"})
            if clave:
                req.add_header("api_key", clave)
            with urllib.request.urlopen(req, timeout=30) as r:
                return r.read()
        except urllib.error.HTTPError as e:
            if e.code in (429, 500, 502, 503, 504) and n < intentos - 1:
                time.sleep(10 * (n + 1))
                continue
            raise
        except (urllib.error.URLError, TimeoutError):
            if n < intentos - 1:
                time.sleep(10 * (n + 1))
                continue
            raise


def extension(datos):
    """Mira los primeros bytes para saber qué tipo de imagen es (AEMET no siempre lo dice)."""
    if datos[:6] in (b"GIF87a", b"GIF89a"):
        return "gif"
    if datos[:8] == b"\x89PNG\r\n\x1a\n":
        return "png"
    if datos[:3] == b"\xff\xd8\xff":
        return "jpg"
    return None


def baja_radar(radar, clave):
    # 1) AEMET nos dice dónde está la imagen
    try:
        j = json.loads(pide(API + radar, clave).decode("latin-1"))
    except urllib.error.HTTPError as e:
        apunta(f"{radar}: AEMET contesta {e.code}, se reintenta en la siguiente vuelta")
        return
    if j.get("estado") != 200 or not j.get("datos"):
        apunta(f"{radar}: sin imagen ahora ({j.get('estado')} {j.get('descripcion', '')})")
        return
    # 2) bajamos la imagen
    img = pide(j["datos"])
    ext = extension(img)
    if not ext:
        apunta(f"{radar}: lo descargado no es una imagen ({len(img)} bytes), no se guarda")
        return
    carpeta = os.path.join(DESTINO, radar)
    os.makedirs(carpeta, exist_ok=True)
    # 3) si es la misma que la última, no la guardamos otra vez
    huella = hashlib.sha1(img).hexdigest()
    huella_arch = os.path.join(carpeta, ".ultima_huella")
    if os.path.exists(huella_arch) and open(huella_arch).read().strip() == huella:
        apunta(f"{radar}: igual que la anterior, no se repite")
        return
    # 4) se guarda con la hora UTC redondeada a 10 minutos
    ahora = datetime.datetime.now(datetime.timezone.utc)
    ahora = ahora.replace(minute=ahora.minute - ahora.minute % 10, second=0, microsecond=0)
    dia = os.path.join(carpeta, ahora.strftime("%Y/%m/%d"))
    os.makedirs(dia, exist_ok=True)
    nombre = os.path.join(dia, f"{radar}_{ahora.strftime('%Y%m%d_%H%M')}.{ext}")
    with open(nombre + ".tmp", "wb") as f:   # primero a un archivo temporal y luego se renombra:
        f.write(img)                          # así nunca queda una imagen a medias si se va la luz
    os.replace(nombre + ".tmp", nombre)
    for viejo in os.listdir(carpeta):         # copia de la última, con su extensión
        if viejo.startswith("ultimo."):
            os.remove(os.path.join(carpeta, viejo))
    with open(os.path.join(carpeta, "ultimo." + ext), "wb") as f:
        f.write(img)
    with open(huella_arch, "w") as f:
        f.write(huella)
    apunta(f"{radar}: guardada {os.path.relpath(nombre, DESTINO)} ({len(img) // 1024} KB)")


def main():
    if not os.path.isdir(DESTINO):
        print(f"No existe {DESTINO}: ¿está montado el disco duro?")
        sys.exit(1)
    try:
        clave = open(CLAVE_ARCHIVO).read().strip()
    except OSError:
        apunta("Falta la clave de AEMET en ~/.aemet")
        sys.exit(1)
    for i, radar in enumerate(RADARES):
        if i:
            time.sleep(3)   # un respiro entre peticiones, para no saturar a AEMET
        try:
            baja_radar(radar, clave)
        except Exception as e:   # un radar que falla no impide bajar el otro
            apunta(f"{radar}: error {type(e).__name__}: {e}")
    # 29 nov. 2026: radar de Kapildui (Euskalmet), en su propio archivo (kapildui.py). Si falla, no afecta a AEMET.
    try:
        sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
        import kapildui
        kapildui.vuelta(apunta)
    except Exception as e:
        apunta(f"kapildui: error {type(e).__name__}: {e}")


if __name__ == "__main__":
    main()
