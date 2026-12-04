#!/usr/bin/env python3
"""
🔑 LLAVERO DE BASATINA (4 dic. 2026, revisión legal)

Para qué sirve
  Antes, las claves de AEMET, TomTom, Pl@ntNet y HeiGIT (rutas del GPS) estaban en Firestore claves/app y
  cualquier móvil (incluso sin cuenta) podía leerlas. Una clave que llega al móvil ya no es secreta, y las
  condiciones de AEMET y de los planes gratis piden que la clave no se reparta.
  Con este programa, el móvil le pide las cosas al servidor de casa y es el servidor el que pone la clave.
  La clave nunca sale de este ordenador.

Cómo funciona
  El móvil pide:   <rutas_casa>/llaves/<servicio>/<dominio>/<ruta>?<parámetros>
  Por ejemplo:     https://basatina-rutas.xxxx.ts.net/llaves/aemet/opendata.aemet.es/opendata/api/red/radar/regional/ss
  El servidor comprueba que el dominio es el de ese servicio (para que nadie lo use para otra cosa),
  añade la clave y le pasa la respuesta al móvil.

Dónde están las claves
  En /etc/basatina/llaves.env (NUNCA en GitHub), una por línea:
    AEMET=xxxxx
    TOMTOM=xxxxx
    PLANTNET=xxxxx
    ORS=xxxxx
  Si falta una, ese servicio contesta 503 y la app hace lo de siempre (lo enseña como «sin clave»).

Límites (para que nadie gaste el cupo gratis desde fuera)
  Cada servicio tiene un máximo de peticiones por minuto entre todos los móviles (LIMITE, abajo).

No guarda nada: ni qué se pide ni desde dónde (solo cuenta peticiones en memoria para los límites).
Escucha solo en 127.0.0.1:8790; desde fuera se llega por Tailscale Funnel (ver LEEME.md).
"""
import os, time, threading, urllib.request, urllib.error, urllib.parse
from http.server import ThreadingHTTPServer, BaseHTTPRequestHandler

PUERTO = int(os.environ.get("LLAVES_PUERTO", "8790"))
FICHERO = os.environ.get("LLAVES_FICHERO", "/etc/basatina/llaves.env")

# servicio -> (dominios permitidos, cómo se pone la clave)
SERVICIOS = {
    "aemet":    ({"opendata.aemet.es"},  [("param", "api_key")]),
    "tomtom":   ({"api.tomtom.com"},     [("param", "key")]),
    "plantnet": ({"my-api.plantnet.org"}, [("param", "api-key")]),
    "ors":      ({"api.heigit.org"},     [("param", "api_key"), ("cabecera", "Authorization")]),
}
# peticiones por minuto, sumando todos los móviles (las teselas de tráfico de TomTom son muchas)
LIMITE = {"aemet": 60, "tomtom": 1500, "plantnet": 10, "ors": 80}
MAX_CUERPO = 8 * 1024 * 1024        # 8 MB (fotos de Pl@ntNet)
CABECERAS_SALIDA = ("Content-Type", "Cache-Control", "Expires", "Last-Modified", "ETag")


def lee_claves():
    claves = {}
    try:
        with open(FICHERO, encoding="utf-8") as f:
            for linea in f:
                linea = linea.strip()
                if linea and not linea.startswith("#") and "=" in linea:
                    k, v = linea.split("=", 1)
                    claves[k.strip().lower()] = v.strip()
    except FileNotFoundError:
        pass
    return claves


CLAVES = lee_claves()
CUENTA = {}
CANDADO = threading.Lock()


def permitido(servicio):
    """Límite por minuto, en memoria (no se guarda en ningún sitio)."""
    minuto = int(time.time() // 60)
    with CANDADO:
        m, n = CUENTA.get(servicio, (minuto, 0))
        if m != minuto:
            m, n = minuto, 0
        if n >= LIMITE[servicio]:
            return False
        CUENTA[servicio] = (m, n + 1)
        return True


class Llavero(BaseHTTPRequestHandler):
    server_version = "BasatiNA-llavero"
    sys_version = ""

    def log_message(self, *a):
        pass   # no apuntamos nada: ni qué se pide ni desde dónde

    def cors(self):
        self.send_header("Access-Control-Allow-Origin", "*")
        self.send_header("Access-Control-Allow-Methods", "GET, POST, OPTIONS")
        self.send_header("Access-Control-Allow-Headers", "Content-Type, Accept, Authorization")

    def corta(self, codigo, texto):
        cuerpo = texto.encode("utf-8")
        self.send_response(codigo)
        self.cors()
        self.send_header("Content-Type", "text/plain; charset=utf-8")
        self.send_header("Content-Length", str(len(cuerpo)))
        self.end_headers()
        self.wfile.write(cuerpo)

    def do_OPTIONS(self):
        self.send_response(204)
        self.cors()
        self.end_headers()

    def do_GET(self):
        self.reenvia("GET")

    def do_POST(self):
        self.reenvia("POST")

    def reenvia(self, metodo):
        ruta = self.path
        if ruta.startswith("/llaves/"):          # según cómo esté montado Funnel, llega con o sin /llaves
            ruta = ruta[len("/llaves"):]
        if ruta in ("/", "/salud"):
            return self.corta(200, "ok " + ",".join(s for s in SERVICIOS if CLAVES.get(s)))
        partes = ruta.lstrip("/").split("/", 2)
        if len(partes) < 3 or partes[0] not in SERVICIOS:
            return self.corta(404, "no existe")
        servicio, dominio, resto = partes
        dominios, como = SERVICIOS[servicio]
        if dominio not in dominios:
            return self.corta(403, "dominio no permitido")
        clave = CLAVES.get(servicio)
        if not clave:
            return self.corta(503, "sin clave")
        if not permitido(servicio):
            return self.corta(429, "demasiadas peticiones, prueba en un minuto")

        camino, _, consulta = resto.partition("?")
        params = [(k, v) for k, v in urllib.parse.parse_qsl(consulta, keep_blank_values=True)]
        cabeceras = {"User-Agent": "BasatiNA/1.0 (+https://basatina.es)"}
        for k in ("Content-Type", "Accept"):
            if self.headers.get(k):
                cabeceras[k] = self.headers[k]
        for tipo, nombre in como:
            if tipo == "param":
                params = [(k, v) for k, v in params if k != nombre] + [(nombre, clave)]
            else:
                cabeceras[nombre] = clave
        url = f"https://{dominio}/{camino}" + ("?" + urllib.parse.urlencode(params) if params else "")

        cuerpo = None
        if metodo == "POST":
            largo = int(self.headers.get("Content-Length") or 0)
            if largo > MAX_CUERPO:
                return self.corta(413, "demasiado grande")
            cuerpo = self.rfile.read(largo)
        try:
            pet = urllib.request.Request(url, data=cuerpo, headers=cabeceras, method=metodo)
            with urllib.request.urlopen(pet, timeout=25) as r:
                codigo, datos, cab = r.status, r.read(), r.headers
        except urllib.error.HTTPError as e:
            codigo, datos, cab = e.code, e.read(), e.headers
        except Exception:
            return self.corta(502, "el servicio no contesta")
        # por si el servicio devuelve la clave en algún mensaje de error, se tacha
        datos = datos.replace(clave.encode("utf-8"), b"***")
        self.send_response(codigo)
        self.cors()
        for k in CABECERAS_SALIDA:
            if cab.get(k):
                self.send_header(k, cab[k])
        self.send_header("Content-Length", str(len(datos)))
        self.end_headers()
        self.wfile.write(datos)


if __name__ == "__main__":
    print(f"Llavero de BasatiNA en 127.0.0.1:{PUERTO} · claves: {', '.join(s for s in SERVICIOS if CLAVES.get(s)) or 'ninguna'}", flush=True)
    ThreadingHTTPServer(("127.0.0.1", PUERTO), Llavero).serve_forever()
