"""
Prueba de las reglas de Firestore CONTRA LA BASE DE DATOS REAL (acción A2 de la EIPD, legal/5).
Lo lanza a mano .github/workflows/probar-reglas.yml (Actions → «Probar reglas» → Run workflow).

Qué hace:
  1. Con la llave FIREBASE_SA crea 3 cuentas de prueba (A y B con correo confirmado, C sin confirmar)
     con su perfil y apodo, y una cuenta anónima.
  2. Con los permisos normales de cada una (como haría la app) intenta cosas permitidas y cosas prohibidas,
     y comprueba que Firebase responde lo que tiene que responder.
  3. Al final borra TODO lo que ha creado (cuentas, perfiles, avisos, contador), pase lo que pase.
Si alguna prueba no da lo esperado, termina en rojo (exit 1) y dice cuál.
Los avisos de prueba son de tipo «veneno» (quedan pendientes de revisar), así que nunca se ven en público.
"""
import json, os, sys, random, string, datetime, urllib.request, urllib.error

KEY = 'AIzaSyBkD97y7lqjMS0sA7zClhQkqZlEgXtkeqk'
P = 'basatina-9a8b5'
BASE = f'projects/{P}/databases/(default)/documents'
FS = 'https://firestore.googleapis.com/v1/' + BASE
IT = 'https://identitytoolkit.googleapis.com/v1/accounts:'
ITA = f'https://identitytoolkit.googleapis.com/v1/projects/{P}/accounts'
R = ''.join(random.choices(string.ascii_lowercase + string.digits, k=6))


def pide(url, datos=None, tok=None, metodo=None):
    h = {'Content-Type': 'application/json'}
    if tok: h['Authorization'] = 'Bearer ' + tok
    r = urllib.request.Request(url, data=json.dumps(datos).encode() if datos is not None else None, headers=h, method=metodo)
    with urllib.request.urlopen(r, timeout=60) as f:
        t = f.read()
        return json.loads(t) if t else {}


def token_sa(sa):
    from google.oauth2 import service_account
    import google.auth.transport.requests
    c = service_account.Credentials.from_service_account_info(sa, scopes=['https://www.googleapis.com/auth/cloud-platform'])
    c.refresh(google.auth.transport.requests.Request())
    return c.token


S = lambda v: {'stringValue': v}
I = lambda v: {'integerValue': str(v)}
F = lambda v: {'doubleValue': v}
nom = lambda c, i: f'{BASE}/{c}/{i}'


def commit(writes, tok):
    return pide(FS + ':commit', {'writes': writes}, tok)


# ---------------- pruebas ----------------
RES = []


def prueba(n, texto, espera, fn):
    try:
        fn(); obt = 'permitido'
    except urllib.error.HTTPError as e:
        obt = 'denegado' if e.code in (401, 403) else f'error {e.code}'
    except Exception as e:
        obt = f'error {type(e).__name__}'
    ok = obt == espera
    RES.append(ok)
    print(f"{'✅' if ok else '❌'} {n:>2}. {texto} → {obt}" + ('' if ok else f'  (se esperaba: {espera})'))


def aviso(uid, apodo, tok, id_):
    return commit([
        {'update': {'name': nom('avisos', id_), 'fields': {'tipo': S('veneno'), 'texto': S('Prueba automática de reglas'),
            'lat': F(42.8167), 'lon': F(-1.6432), 'estado': S('pendiente'), 'si': I(0), 'no': I(0), 'ah': S('prueba' + R), 'apodo': S(apodo)}},
         'currentDocument': {'exists': False}, 'updateTransforms': [{'fieldPath': 'creado', 'setToServerValue': 'REQUEST_TIME'}]},
        {'update': {'name': nom('avisos_priv', id_), 'fields': {'autor': S(uid)}}, 'currentDocument': {'exists': False}},
        {'update': {'name': nom('limites', uid), 'fields': {}}, 'updateTransforms': [{'fieldPath': 'ultimo', 'setToServerValue': 'REQUEST_TIME'}]}], tok)


def refran(uid, tok, id_, estado='pendiente'):
    return commit([
        {'update': {'name': nom('refranes', id_), 'fields': {'t': S('Prueba automática de reglas'), 's': S(''), 'p': S('Prueba'), 'estado': S(estado)}},
         'currentDocument': {'exists': False}, 'updateTransforms': [{'fieldPath': 'creado', 'setToServerValue': 'REQUEST_TIME'}]},
        {'update': {'name': nom('limites_rf', uid), 'fields': {}}, 'updateTransforms': [{'fieldPath': 'ultimo', 'setToServerValue': 'REQUEST_TIME'}]}], tok)


def evento(uid, tok, id_, estado='pendiente', **mas):
    c = dict(t='Prueba automática de reglas', p='Prueba', l='Plaza', f='2030-01-01', h='', u='', d='', estado=estado); c.update(mas)
    return commit([
        {'update': {'name': nom('eventos_gente', id_), 'fields': {k: S(x) for k, x in c.items()}},
         'currentDocument': {'exists': False}, 'updateTransforms': [{'fieldPath': 'creado', 'setToServerValue': 'REQUEST_TIME'}]},
        {'update': {'name': nom('limites_ev', uid), 'fields': {}}, 'updateTransforms': [{'fieldPath': 'ultimo', 'setToServerValue': 'REQUEST_TIME'}]}], tok)


def ruta(uid, apodo, tok, id_, **mas):
    B_ = lambda v: {'booleanValue': v}
    c = {'n': S('Prueba automática'), 'd': S('Prueba automática de las reglas de seguridad'), 'tp': S('pie'), 'nin': B_(False), 'car': B_(False), 'dif': S('Fácil'), 'ap': S(apodo), 'lin': S('_p~iF~ps|U_ulLnnqC'),
         'pf': S('500,510,520'), 'km': F(5.2), 'up': I(100), 'dn': I(100), 'circ': B_(True), 'hor': B_(True), 'org': S('grabada'), 'autor': S(uid), 'estado': S('pendiente')}
    c.update(mas)
    return commit([
        {'update': {'name': nom('rutas_gente', id_), 'fields': c}, 'currentDocument': {'exists': False},
         'updateTransforms': [{'fieldPath': 'creado', 'setToServerValue': 'REQUEST_TIME'}]},
        {'update': {'name': nom('limites_rg', uid), 'fields': {}}, 'updateTransforms': [{'fieldPath': 'ultimo', 'setToServerValue': 'REQUEST_TIME'}]}], tok)


def main():
    sa = os.environ.get('FIREBASE_SA')
    if not sa: print('Falta el secreto FIREBASE_SA.'); sys.exit(1)
    adm = token_sa(json.loads(sa))
    U, docs, est_previo = {}, [], None
    manana = (datetime.datetime.now(datetime.timezone.utc) + datetime.timedelta(days=1)).strftime('%Y-%m-%d')
    try:
        # --- preparar cuentas de prueba (la llave salta las reglas) ---
        for k, conf in (('A', True), ('B', True), ('C', False)):
            mail, pw = f'prueba-reglas-{k.lower()}-{R}@basatina.es', 'Prueba-' + R + '-' + k
            j = pide(IT + 'signUp?key=' + KEY, {'email': mail, 'password': pw, 'returnSecureToken': True})
            uid = j['localId']
            if conf: pide(ITA + ':update', {'localId': uid, 'emailVerified': True}, adm)
            tok = pide(IT + 'signInWithPassword?key=' + KEY, {'email': mail, 'password': pw, 'returnSecureToken': True})['idToken']
            ap = f'Prueba{k}{R}'
            U[k] = {'uid': uid, 'tok': tok, 'apodo': ap}
            commit([{'update': {'name': nom('usuarios', uid), 'fields': {'apodo': S(ap), 'apodoK': S(ap.lower()), 'normas': I(2)}},
                     'updateTransforms': [{'fieldPath': 'creado', 'setToServerValue': 'REQUEST_TIME'}, {'fieldPath': 'cambiado', 'setToServerValue': 'REQUEST_TIME'}]},
                    {'update': {'name': nom('apodos', ap.lower()), 'fields': {'uid': S(uid)}}}], adm)
            docs += [nom('usuarios', uid), nom('apodos', ap.lower()), nom('espacio', uid), nom('limites', uid), nom('limites_rf', uid), nom('limites_ev', uid), nom('limites_rg', uid)]
        j = pide(IT + 'signUp?key=' + KEY, {'returnSecureToken': True})
        U['anon'] = {'uid': j['localId'], 'tok': j['idToken']}
        docs += [nom('limites', j['localId']), nom('limites_rf', j['localId']), nom('limites_ev', j['localId'])]
        docs += [nom('eventos_gente', 'pruebaEv%d' % i + R) for i in range(1, 6)]
        docs += [nom('rutas_gente', 'pruebaRg%d' % i + R) for i in range(1, 7)] + [nom('limites_rg', j['localId'])]
        try: est_previo = pide(f'{FS}/estadisticas/{manana}', tok=adm).get('fields')
        except urllib.error.HTTPError: est_previo = None
        # 4 dic. 2026: el contador nuevo es un documento por día (contador/AAAA-MM-DD): se guarda cómo estaba para dejarlo igual
        try: ct_previo = pide(f'{FS}/contador/{manana}', tok=adm).get('fields')
        except urllib.error.HTTPError: ct_previo = None
        A, B, C, N = U['A'], U['B'], U['C'], U['anon']
        X, Y, Z = 'pruebaX' + R, 'pruebaY' + R, 'pruebaZ' + R
        docs += [nom('avisos', i) for i in (X, Y, Z)] + [nom('avisos_priv', i) for i in (X, Y, Z)]
        RF1, RF2, RF3 = 'pruebaRf1' + R, 'pruebaRf2' + R, 'pruebaRf3' + R
        CT = manana + '~prueba' + R
        docs += [nom('contador', CT)]
        docs += [nom('refranes', i) for i in (RF1, RF2, RF3)]
        print('Cuentas de prueba creadas. Empiezan las pruebas:\n')

        # --- perfiles y Mi Espacio ---
        prueba(1, 'B lee el perfil de A', 'denegado', lambda: pide(f"{FS}/usuarios/{A['uid']}", tok=B['tok']))
        prueba(2, 'A lee su propio perfil', 'permitido', lambda: pide(f"{FS}/usuarios/{A['uid']}", tok=A['tok']))
        prueba(3, 'A guarda su Mi Espacio', 'permitido', lambda: pide(f"{FS}/espacio/{A['uid']}", {'fields': {'d_notas': S('[]')}}, A['tok'], 'PATCH'))
        prueba(4, 'B lee el Mi Espacio de A', 'denegado', lambda: pide(f"{FS}/espacio/{A['uid']}", tok=B['tok']))
        prueba(5, 'B escribe en el Mi Espacio de A', 'denegado', lambda: pide(f"{FS}/espacio/{A['uid']}", {'fields': {'d_notas': S('[1]')}}, B['tok'], 'PATCH'))
        prueba(6, 'C (correo SIN confirmar) guarda Mi Espacio', 'denegado', lambda: pide(f"{FS}/espacio/{C['uid']}", {'fields': {'d_notas': S('[]')}}, C['tok'], 'PATCH'))
        # --- apodos ---
        prueba(7, 'B se queda el apodo de A', 'denegado', lambda: commit([{'update': {'name': nom('apodos', A['apodo'].lower()), 'fields': {'uid': S(B['uid'])}}}], B['tok']))
        prueba(8, 'B se pone el apodo «admin_' + R + '»', 'denegado', lambda: commit([
            {'update': {'name': nom('usuarios', B['uid']), 'fields': {'apodo': S('admin_' + R), 'apodoK': S('admin_' + R)}}, 'updateMask': {'fieldPaths': ['apodo', 'apodoK']}},
            {'update': {'name': nom('apodos', 'admin_' + R), 'fields': {'uid': S(B['uid'])}}, 'currentDocument': {'exists': False}}], B['tok']))
        # --- avisos ---
        prueba(9, 'Anónimo (sin cuenta) envía un aviso', 'denegado', lambda: aviso(N['uid'], 'Nadie', N['tok'], Z))
        prueba(10, 'C (correo SIN confirmar) envía un aviso', 'denegado', lambda: aviso(C['uid'], C['apodo'], C['tok'], Z))
        prueba(11, 'B envía un aviso con el apodo de A', 'denegado', lambda: aviso(B['uid'], A['apodo'], B['tok'], Z))
        prueba(12, 'A envía un aviso con su apodo', 'permitido', lambda: aviso(A['uid'], A['apodo'], A['tok'], X))
        prueba(13, 'A envía otro aviso enseguida (límite de 2 min)', 'denegado', lambda: aviso(A['uid'], A['apodo'], A['tok'], Y))
        prueba(14, 'B mira quién escribió el aviso de A', 'denegado', lambda: pide(f"{FS}/avisos_priv/{X}", tok=B['tok']))
        prueba(15, 'B ve el aviso pendiente de A', 'denegado', lambda: pide(f"{FS}/avisos/{X}", tok=B['tok']))
        prueba(16, 'Sin entrar, ve el aviso pendiente de A', 'denegado', lambda: pide(f"{FS}/avisos/{X}"))
        prueba(17, 'A ve su propio aviso pendiente', 'permitido', lambda: pide(f"{FS}/avisos/{X}", tok=A['tok']))
        prueba(18, 'B borra el aviso de A', 'denegado', lambda: commit([{'delete': nom('avisos', X)}, {'delete': nom('avisos_priv', X)}], B['tok']))
        prueba(19, 'B se publica él mismo un aviso pendiente de A', 'denegado', lambda: commit([{'update': {'name': nom('avisos', X), 'fields': {'estado': S('publicado')}}, 'updateMask': {'fieldPaths': ['estado']}}], B['tok']))
        # --- moderación y contador ---
        prueba(20, 'B lee las denuncias', 'denegado', lambda: pide(f"{FS}/denuncias", tok=B['tok']))
        prueba(21, 'B se desbloquea / se apunta como bloqueado a otro', 'denegado', lambda: commit([{'update': {'name': nom('bloqueados', A['uid']), 'fields': {}}}], B['tok']))
        prueba(22, 'Sin entrar, suma +1 al contador de mañana', 'permitido', lambda: commit([{'transform': {'document': nom('estadisticas', manana), 'fieldTransforms': [{'fieldPath': 'activos', 'increment': I(1)}]}}], None))
        prueba(23, 'Sin entrar, suma +50 al contador', 'denegado', lambda: commit([{'transform': {'document': nom('estadisticas', manana), 'fieldTransforms': [{'fieldPath': 'activos', 'increment': I(50)}]}}], None))
        prueba(24, 'Sin entrar, lee el contador', 'denegado', lambda: pide(f"{FS}/estadisticas/{manana}"))
        prueba(25, 'A borra su propio aviso', 'permitido', lambda: commit([{'delete': nom('avisos', X)}, {'delete': nom('avisos_priv', X)}], A['tok']))

        # --- 🗣️ refranes (25 nov. 2026) ---
        prueba(26, 'Anónimo manda un refrán (queda pendiente)', 'permitido', lambda: refran(N['uid'], N['tok'], RF1))
        prueba(27, 'Anónimo manda otro refrán enseguida (límite de 1 min)', 'denegado', lambda: refran(N['uid'], N['tok'], RF2))
        prueba(28, 'B manda un refrán ya publicado', 'denegado', lambda: refran(B['uid'], B['tok'], RF3, 'publicado'))
        prueba(29, 'Sin entrar, lee el refrán pendiente', 'denegado', lambda: pide(f"{FS}/refranes/{RF1}"))
        prueba(30, 'Anónimo se publica él mismo el refrán', 'denegado', lambda: commit([{'update': {'name': nom('refranes', RF1), 'fields': {'estado': S('publicado')}}, 'updateMask': {'fieldPaths': ['estado']}}], N['tok']))
        prueba(31, 'Anónimo borra el refrán pendiente', 'denegado', lambda: commit([{'delete': nom('refranes', RF1)}], N['tok']))
        commit([{'update': {'name': nom('refranes', RF1), 'fields': {'estado': S('publicado')}}, 'updateMask': {'fieldPaths': ['estado']}}], adm)
        prueba(32, 'Sin entrar, lee el refrán ya publicado', 'permitido', lambda: pide(f"{FS}/refranes/{RF1}"))

        # --- 📊 contador de visitas por sección (3 dic. 2026) ---
        ct = lambda doc, campos: commit([{'transform': {'document': nom('contador', doc), 'fieldTransforms': [{'fieldPath': f, 'increment': I(n)} for f, n in campos]}}], None)
        prueba(33, 'Sin entrar, suma +1 a una sección (visita y móvil)', 'permitido', lambda: ct(CT, [('v', 1), ('d', 1)]))
        prueba(34, 'Sin entrar, suma +20 visitas de golpe', 'denegado', lambda: ct(CT, [('v', 20)]))
        prueba(35, 'Sin entrar, mete un campo que no es del contador', 'denegado', lambda: ct(CT, [('quien', 1)]))
        prueba(36, 'Sin entrar, suma a un día de hace un mes', 'denegado', lambda: ct('2026-01-01~prueba' + R, [('v', 1)]))
        prueba(37, 'Sin entrar, lee el contador de secciones', 'denegado', lambda: pide(f"{FS}/contador/{CT}"))
        prueba(38, 'A (con cuenta) lee el contador de secciones', 'denegado', lambda: pide(f"{FS}/contador/{CT}", tok=A['tok']))

        # --- 📊 contador en lotes (4 dic. 2026): un documento por día con mapas v.<sección> y d.<sección> ---
        SK = 'prueba' + R.lower()
        lote = lambda doc, campos: commit([{'transform': {'document': nom('contador', doc), 'fieldTransforms': [{'fieldPath': f, 'increment': I(n)} for f, n in campos]}}], None)
        prueba(39, 'Sin entrar, manda un lote (5 visitas y 1 móvil)', 'permitido', lambda: lote(manana, [(f'v.`{SK}`', 5), (f'd.`{SK}`', 1)]))
        prueba(40, 'Sin entrar, manda otro lote solo con visitas', 'permitido', lambda: lote(manana, [(f'v.`{SK}`', 3)]))
        prueba(41, 'Sin entrar, mete un campo que no es del contador', 'denegado', lambda: lote(manana, [('quien', 1)]))
        prueba(42, 'Sin entrar, borra las secciones ya contadas', 'denegado', lambda: commit([{'update': {'name': nom('contador', manana), 'fields': {'v': {'mapValue': {}}}}, 'updateMask': {'fieldPaths': ['v']}}], None))
        prueba(43, 'Sin entrar, manda un lote a un día de hace un mes', 'denegado', lambda: lote('2026-01-01', [(f'v.`{SK}`', 1)]))
        prueba(44, 'Sin entrar, lee el contador del día', 'denegado', lambda: pide(f"{FS}/contador/{manana}"))

        # --- 🎭 eventos para la Agenda (23 dic. 2026) ---
        EV = ['pruebaEv%d' % i + R for i in range(1, 6)]
        prueba(45, 'Anónimo manda un evento', 'denegado', lambda: evento(N['uid'], N['tok'], EV[0]))
        prueba(46, 'B manda un evento ya publicado', 'denegado', lambda: evento(B['uid'], B['tok'], EV[1], 'publicado'))
        prueba(47, 'B manda un evento con un campo de más', 'denegado', lambda: evento(B['uid'], B['tok'], EV[2], quien='B'))
        prueba(48, 'A manda un evento (queda pendiente)', 'permitido', lambda: evento(A['uid'], A['tok'], EV[3]))
        prueba(49, 'A manda otro enseguida (límite de 1 min)', 'denegado', lambda: evento(A['uid'], A['tok'], EV[4]))
        prueba(50, 'B lee el evento pendiente', 'denegado', lambda: pide(f"{FS}/eventos_gente/{EV[3]}", tok=B['tok']))
        prueba(51, 'A borra el evento pendiente', 'denegado', lambda: commit([{'delete': nom('eventos_gente', EV[3])}], A['tok']))
        # --- avisos de los iPhone (26 dic. 2026) ---
        PAID = (R * 6)[:32]
        docs += [nom('pushavisos', PAID)]
        def pa(id_=PAID, **mas):
            f = {'ep': S('https://web.push.apple.com/prueba'), 'k': S('x'), 'a': S('x'), 'cfg': S('{}'), 'on': {'booleanValue': False},
                 't': I(int(datetime.datetime.now().timestamp() * 1000)), 'v': I(1)}
            f.update(mas)
            return pide(f'{FS}/pushavisos/{id_}?key={KEY}', {'fields': f}, metodo='PATCH')
        prueba(52, 'Sin entrar, un iPhone apunta sus avisos', 'permitido', lambda: pa())
        prueba(53, 'Sin entrar, lee los avisos de un iPhone', 'denegado', lambda: pide(f'{FS}/pushavisos/{PAID}?key={KEY}'))
        prueba(54, 'Dirección de avisos que no es de Apple, Google…', 'denegado', lambda: pa(ep=S('https://malo.example.com/x')))
        prueba(55, 'Con una fecha de hace un día', 'denegado', lambda: pa(t=I(int(datetime.datetime.now().timestamp() * 1000) - 86400000)))
        prueba(56, 'Con un campo de más', 'denegado', lambda: pa(nombre=S('x')))
        prueba(57, 'Sin entrar, deja un aviso para todos en la cola', 'denegado', lambda: pide(f'{FS}/cola_push?key={KEY}', {'fields': {'tema': S('avisos')}}))
        prueba(58, 'Sin entrar, el iPhone borra lo suyo', 'permitido', lambda: pide(f'{FS}/pushavisos/{PAID}?key={KEY}', metodo='DELETE'))
        # --- 🥾 rutas de la gente (28 dic. 2026) ---
        RG = ['pruebaRg%d' % i + R for i in range(1, 7)]
        est = lambda id_, e: {'update': {'name': nom('rutas_gente', id_), 'fields': {'estado': S(e)}}, 'updateMask': {'fieldPaths': ['estado']}}
        prueba(59, 'Anónimo manda una ruta', 'denegado', lambda: ruta(N['uid'], 'Nadie', N['tok'], RG[0]))
        prueba(60, 'C (correo sin confirmar) manda una ruta', 'denegado', lambda: ruta(C['uid'], C['apodo'], C['tok'], RG[0]))
        prueba(61, 'B manda una ruta con el apodo de A', 'denegado', lambda: ruta(B['uid'], A['apodo'], B['tok'], RG[1]))
        prueba(62, 'B manda una ruta ya publicada', 'denegado', lambda: ruta(B['uid'], B['apodo'], B['tok'], RG[1], estado=S('publicada')))
        prueba(63, 'B manda una ruta con un campo de más (la hora)', 'denegado', lambda: ruta(B['uid'], B['apodo'], B['tok'], RG[1], hora=S('8:00')))
        prueba(64, 'A manda una ruta (queda pendiente)', 'permitido', lambda: ruta(A['uid'], A['apodo'], A['tok'], RG[2]))
        prueba(65, 'A manda otra enseguida (límite de 1 min)', 'denegado', lambda: ruta(A['uid'], A['apodo'], A['tok'], RG[3]))
        prueba(66, 'B lee la ruta de A', 'denegado', lambda: pide(f"{FS}/rutas_gente/{RG[2]}", tok=B['tok']))
        prueba(67, 'A lee su ruta', 'permitido', lambda: pide(f"{FS}/rutas_gente/{RG[2]}", tok=A['tok']))
        prueba(68, 'A se publica ella misma la ruta', 'denegado', lambda: commit([est(RG[2], 'publicada')], A['tok']))
        commit([est(RG[2], 'publicada')], adm)
        prueba(69, 'B pide quitar la ruta de A', 'denegado', lambda: commit([est(RG[2], 'quitar')], B['tok']))
        prueba(70, 'A pide quitar su ruta publicada', 'permitido', lambda: commit([est(RG[2], 'quitar')], A['tok']))
        commit([est(RG[2], 'descartada')], adm)
        bo = lambda v: {'booleanValue': v}
        prueba(73, 'B manda una ruta de un tipo que no existe', 'denegado', lambda: ruta(B['uid'], B['apodo'], B['tok'], RG[1], tp=S('quad')))
        prueba(74, 'B manda una ruta a pie de 200 km', 'denegado', lambda: ruta(B['uid'], B['apodo'], B['tok'], RG[1], km=F(200.5)))
        prueba(75, 'B manda una ruta en moto apta para niños', 'denegado', lambda: ruta(B['uid'], B['apodo'], B['tok'], RG[1], tp=S('moto'), dif=S(''), nin=bo(True)))
        prueba(76, 'B manda una ruta en bici con carrito', 'denegado', lambda: ruta(B['uid'], B['apodo'], B['tok'], RG[1], tp=S('btt'), car=bo(True)))
        prueba(77, 'B manda una ruta en moto de 200 km', 'permitido', lambda: ruta(B['uid'], B['apodo'], B['tok'], RG[1], tp=S('moto'), dif=S(''), km=F(200.5)))
        prueba(71, 'B borra la ruta de A', 'denegado', lambda: commit([{'delete': nom('rutas_gente', RG[2])}], B['tok']))
        prueba(72, 'A borra su ruta descartada', 'permitido', lambda: commit([{'delete': nom('rutas_gente', RG[2])}], A['tok']))
    finally:
        # --- limpiar SIEMPRE ---
        try:
            for i in range(0, len(docs), 400): commit([{'delete': d} for d in docs[i:i + 400]], adm)
            # contador del día: se deja como estaba (o se borra si no existía)
            if ct_previo is None:
                commit([{'delete': nom('contador', manana)}], adm)
            else:
                commit([{'update': {'name': nom('contador', manana), 'fields': ct_previo}}], adm)
            if est_previo is None:
                commit([{'delete': nom('estadisticas', manana)}], adm)
            else:
                commit([{'update': {'name': nom('estadisticas', manana), 'fields': est_previo}}], adm)
            ids = [u['uid'] for u in U.values()]
            if ids: pide(ITA + ':batchDelete', {'localIds': ids, 'force': True}, adm)
            print('\nLimpieza hecha: borradas las cuentas y los datos de prueba.')
        except Exception as e:
            print('\n⚠️ Fallo al limpiar:', type(e).__name__, str(e)[:150])
    bien = sum(RES)
    print(f'\nResultado: {bien} de {len(RES)} pruebas correctas.')
    if bien != len(RES): sys.exit(1)


if __name__ == '__main__':
    main()
