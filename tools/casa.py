"""
🏠 Datos abiertos de Navarra por el servidor de casa (31 dic. 2026)
Si datosabiertos.navarra.es no contesta a GitHub, se usa la copia que baja el HP (raspberry/navarra/datos_navarra.py).
  baja(url)  → bytes. Primero la web; si no contesta, casa. Si la copia tiene más de MAX días, da error.
"""
import hashlib, json, os, time, urllib.request
CASA = os.environ.get("NAVARRA_CASA", "https://basatina-rutas.tail90d42d.ts.net/radar/")
UA = {"User-Agent": "BasatiNA/1.0 (+https://github.com/Son-Pe-Technology/basatina)", "Accept": "*/*"}
MAX = 9; CAIDA = False; USADA = False; _I = None


def _pide(u, s): return urllib.request.urlopen(urllib.request.Request(u, headers=UA), timeout=s).read()


def _casa(url):
    global _I, USADA
    if _I is None: _I = json.loads(_pide(CASA + "navarra-indice.json?t=%d" % time.time(), 40))
    if url not in _I: raise RuntimeError("casa no tiene " + url)
    d = (time.time() - _I[url]) / 86400
    if d > MAX: raise RuntimeError("la copia de casa tiene %d días" % d)
    b = _pide(CASA + "navarra-" + hashlib.sha1(url.encode()).hexdigest()[:16] + ".dat?t=%d" % _I[url], 90); USADA = True; return b


def baja(url, tries=2, espera=45):
    global CAIDA
    if not CAIDA:
        for i in range(tries):
            try: return _pide(url, espera)
            except Exception as e: print("  intento", i + 1, url[:110], e, flush=True); time.sleep(5)
        CAIDA = True   # en esta pasada ya no se le insiste
    b = _casa(url); print("  por casa:", url[:110], flush=True); return b
