"""🩺 Vigilante del servidor de casa (2 dic. 2026, lo pidió Pedro)

Cada 15 minutos (GitHub Actions, .github/workflows/vigilante.yml) comprueba DESDE FUERA DE CASA que el
servidor de casa (el mini PC HP, «basatina-rutas» en Tailscale Funnel) contesta:
  · 🧭 Rutas (Valhalla)         → <rutas_casa>/status
  · 🗺️ Mapa de fondo (pmtiles)  → <rutas_casa>/mapa/espana.json
  · 🔎 Buscador (Photon)        → <rutas_casa>/buscar/api?q=Pamplona&limit=1
Va fuera de casa a propósito: si se va la luz o internet en casa, el propio servidor no podría avisar.

  · Si algo falla, lo vuelve a probar al minuto (para no avisar por un corte de un segundo).
  · Avisa con un push al tema «admin» (solo Pedro y Sonia) cuando algo SE CAE y cuando VUELVE.
  · No repite el aviso: lo ya avisado se guarda en Firestore admin/vigilante.
  · De 23:00 a 7:00 (hora de Madrid) no avisa: si a las 7 sigue caído, avisa entonces.
  · La dirección del servidor se lee de Firestore claves/app → «rutas_casa» (la misma que usa la app).
    El repositorio y los registros son públicos: aquí NUNCA se imprime esa dirección.

Necesita el secreto FIREBASE_SA. Con PUSH_PRUEBA=1 manda el aviso al tema «admin-prueba».
"""
import json, os, sys, time, datetime, urllib.request
from zoneinfo import ZoneInfo

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from push import enviar
from admin_pendientes import token, pide, FS, SILENCIO

# nombre, ruta, texto que tiene que salir en la respuesta
SERVICIOS = [
    ('rutas', 'Rutas del GPS', '/status', '"version"'),
    ('mapa', 'Mapa de fondo', '/mapa/espana.json', '"vector_layers"'),
    ('buscar', 'Buscador de direcciones', '/buscar/api?q=Pamplona&limit=1', '"features"'),
]


def contesta(url, debe):
    try:
        r = urllib.request.Request(url, headers={'User-Agent': 'BasatiNA-vigilante'})
        with urllib.request.urlopen(r, timeout=25) as f:
            return f.status == 200 and debe in f.read(200000).decode('utf-8', 'replace')
    except Exception:
        return False


def lista(d, campo):
    return set(v['stringValue'] for v in d.get('fields', {}).get(campo, {}).get('arrayValue', {}).get('values', []))


def main():
    sa = os.environ.get('FIREBASE_SA')
    if not sa:
        print('Sin el secreto FIREBASE_SA: nada.'); return
    tok = token(json.loads(sa))
    try:
        base = (pide(f'{FS}/claves/app', tok=tok).get('fields', {}).get('rutas_casa', {}).get('stringValue') or '').strip().rstrip('/')
    except Exception as e:
        print('No se pudo leer la dirección del servidor:', type(e).__name__); return
    if not base:
        print('No hay servidor de casa configurado (rutas_casa vacío).'); return

    caidos = set()
    for clave, nombre, ruta, debe in SERVICIOS:
        if not contesta(base + ruta, debe):
            caidos.add(clave)
    if caidos:                       # segunda oportunidad al minuto
        time.sleep(60)
        caidos = {c for c in caidos if not contesta(base + next(s[2] for s in SERVICIOS if s[0] == c),
                                                     next(s[3] for s in SERVICIOS if s[0] == c))}
    print('Caídos:', sorted(caidos) or 'ninguno')

    try:
        avisados = lista(pide(f'{FS}/admin/vigilante', tok=tok), 'caidos')
    except Exception:
        avisados = set()
    if caidos == avisados:
        return
    h = datetime.datetime.now(ZoneInfo('Europe/Madrid')).hour
    if h >= SILENCIO[0] or h < SILENCIO[1]:
        print('Hay cambios, pero es de noche (%d h): se avisa a partir de las 7.' % h); return

    NOM = {s[0]: s[1] for s in SERVICIOS}
    nuevos, vueltos = caidos - avisados, avisados - caidos
    if nuevos and len(caidos) == len(SERVICIOS):
        titulo = '🔴 El servidor de casa no contesta'
        texto = 'No responde nada (rutas, mapa ni buscador). ¿Se ha ido la luz o internet en casa? La app tira de las reservas mientras tanto.'
    elif nuevos:
        titulo = '🟠 Servidor de casa: algo ha dejado de funcionar'
        texto = 'No contesta: ' + ', '.join(NOM[c] for c in sorted(nuevos)) + '. El resto sigue bien.'
    else:
        titulo = '🟢 Servidor de casa: todo vuelve a funcionar' if not caidos else '🟢 Servidor de casa: se ha recuperado una parte'
        texto = 'Vuelve a contestar: ' + ', '.join(NOM[c] for c in sorted(vueltos)) + '.' + \
                (' Sigue caído: ' + ', '.join(NOM[c] for c in sorted(caidos)) + '.' if caidos else '')
    if not enviar('admin', titulo, texto, 'superadm'):
        return   # no se guarda: se reintenta en la próxima pasada
    pide(f'{FS}/admin/vigilante?updateMask.fieldPaths=caidos&updateMask.fieldPaths=t', {'fields': {
        'caidos': {'arrayValue': {'values': [{'stringValue': c} for c in sorted(caidos)]}},
        't': {'timestampValue': datetime.datetime.now(datetime.timezone.utc).strftime('%Y-%m-%dT%H:%M:%SZ')}}}, 'PATCH', tok)
    print('Aviso enviado.')


if __name__ == '__main__':
    main()
