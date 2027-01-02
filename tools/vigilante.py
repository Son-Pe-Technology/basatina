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

🩺 Además (3 dic. 2026), lee la FICHA DE SALUD que el Dell (basatina-micro) deja cada 5 minutos en
<rutas_casa>/salud/salud.json (raspberry/salud/) y avisa si: un disco pasa del 90 %, la memoria del 92 %,
el procesador de 90 °C o el disco NVMe de 75 °C, falla algún servicio, falta un programa de Docker,
algo no contesta dentro del HP, el radar lleva más de 30 minutos sin pasar o la ficha tiene más de
20 minutos (el Dell se ha caído). Y (7 dic. 2026) si el disco de 5 TB tiene sectores dañados, falla su
prueba semanal o pasa de 50 °C (lo lee smartd en el HP). Lo avisado se guarda en admin/vigilante → «salud».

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


DOCKER_HP = ('valhalla', 'mapa', 'photon', 'ign')
WEB_HP = {'rutas': 'Rutas del GPS', 'mapa': 'Mapa de fondo', 'buscar': 'Buscador de direcciones',
          'ign': 'Mapas del IGN', 'radar': 'Radar'}
EQ = {'hp': 'HP', 'dell': 'Dell'}


def problemas_salud(base):
    """Lee la ficha de salud y devuelve {clave: texto} con lo que va mal (vacío si todo bien)."""
    try:
        r = urllib.request.Request(base + '/salud/salud.json', headers={'User-Agent': 'BasatiNA-vigilante'})
        with urllib.request.urlopen(r, timeout=25) as f:
            ficha = json.loads(f.read(200000).decode('utf-8'))
    except Exception:
        return {'sin-ficha': 'No se puede leer la ficha de salud que manda el Dell (¿Dell apagado o sin red?)'}
    P, ahora = {}, time.time()
    if ahora - ficha.get('t', 0) > 20 * 60:
        P['ficha-vieja'] = 'El Dell lleva más de 20 minutos sin mandar la ficha de salud (¿apagado o sin red?)'
    for eq, d in (ficha.get('equipos') or {}).items():
        n = EQ.get(eq, eq)
        for m, pc in (d.get('discos') or {}).items():
            if pc >= 90:
                P[f'{eq}-disco-{m}'] = f'{n}: el disco {m} está al {pc} %'
        if d.get('memoria', 0) >= 92:
            P[f'{eq}-memoria'] = f"{n}: la memoria está al {d['memoria']} %"
        t = d.get('temperatura') or {}
        if t.get('coretemp', 0) >= 90:
            P[f'{eq}-temp-cpu'] = f"{n}: el procesador está a {t['coretemp']} °C"
        if t.get('nvme', 0) >= 75:
            P[f'{eq}-temp-nvme'] = f"{n}: el disco NVMe está a {t['nvme']} °C"
        for u in d.get('fallidos') or []:
            P[f'{eq}-fallo-{u}'] = f'{n}: ha fallado el servicio {u}'
        if eq == 'hp':
            if 'docker' in d:
                for c in DOCKER_HP:
                    if c not in d['docker']:
                        P[f'hp-docker-{c}'] = f'HP: el programa «{c}» (Docker) no está en marcha'
            for k, cod in (d.get('web') or {}).items():
                if not (0 < cod < 500):
                    P[f'hp-web-{k}'] = f'HP: {WEB_HP.get(k, k)} no contesta dentro del servidor'
            ds = d.get('disco_salud')   # 7 dic. 2026: disco de 5 TB (smartd)
            if ds:
                malos = ds.get('reasignados', 0) + ds.get('pendientes', 0) + ds.get('ilegibles', 0)
                if malos > 0:
                    P['hp-disco5tb-sectores'] = f'HP: el disco de 5 TB tiene {malos} sectores dañados. Conviene comprar otro y pasar los datos'
                if ds.get('pruebas_fallidas', 0) > 0:
                    P['hp-disco5tb-prueba'] = 'HP: el disco de 5 TB ha fallado su prueba semanal'
                if ds.get('temperatura', 0) >= 50:
                    P['hp-disco5tb-temp'] = f"HP: el disco de 5 TB está a {ds['temperatura']} °C"
            if 'radar_t' in d and (d.get('radar_resultado') not in ('success', '') or ahora - d['radar_t'] > 30 * 60):
                P['hp-radar'] = 'HP: el radar lleva más de 30 minutos sin pasar o ha fallado'
    return P


def vigila_salud(base, tok, servidor_caido):
    """Avisa de los cambios en la ficha de salud (lo nuevo que va mal y lo que se arregla)."""
    P = {} if servidor_caido else problemas_salud(base)   # si el HP no contesta, ya avisa lo de arriba
    print('Salud:', sorted(P) or 'todo bien')
    try:
        avisados = lista(pide(f'{FS}/admin/vigilante', tok=tok), 'salud')
    except Exception:
        avisados = set()
    ahora_mal = set(P)
    if ahora_mal == avisados:
        return
    h = datetime.datetime.now(ZoneInfo('Europe/Madrid')).hour
    if h >= SILENCIO[0] or h < SILENCIO[1]:
        print('Cambios en la salud, pero es de noche (%d h): se avisa a partir de las 7.' % h); return
    nuevos, arreglados = ahora_mal - avisados, avisados - ahora_mal
    if nuevos:
        titulo = '🟠 Servidores de casa: hay algo que mirar'
        texto = '. '.join(P[k] for k in sorted(nuevos)) + '.'
    elif ahora_mal:
        titulo = '🟢 Servidores de casa: se ha arreglado una parte'
        texto = 'Ya se ha arreglado parte de lo avisado. Sigue pendiente: ' + '. '.join(P[k] for k in sorted(ahora_mal)) + '.'
    else:
        titulo = '🟢 Servidores de casa: todo en orden otra vez'
        texto = 'La ficha de salud del HP y del Dell vuelve a estar bien.'
    if len(texto) > 400:
        texto = texto[:397] + '…'
    if not enviar('admin', titulo, texto, 'superadm'):
        return
    pide(f'{FS}/admin/vigilante?updateMask.fieldPaths=salud&updateMask.fieldPaths=ts', {'fields': {
        'salud': {'arrayValue': {'values': [{'stringValue': c} for c in sorted(ahora_mal)]}},
        'ts': {'timestampValue': datetime.datetime.now(datetime.timezone.utc).strftime('%Y-%m-%dT%H:%M:%SZ')}}}, 'PATCH', tok)
    print('Aviso de salud enviado.')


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
        vigila_salud(base, tok, len(caidos) == len(SERVICIOS))
    except Exception as e:
        print('Ficha de salud: error', type(e).__name__)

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
