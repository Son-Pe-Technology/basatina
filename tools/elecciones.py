# 🗳️ Elecciones generales del 29-N (29 nov. 2026): participación y escrutinio provisional de Navarra.
#
# Lo lanza .github/workflows/elecciones.yml. Lee la web pública de resultados del Ministerio del Interior
# (resultados.29neleccionesgenerales.com / .es, el mismo «backend-difu» que en 2023) y deja un resumen pequeño
# en pub/elecciones.json, que el robot publica en la rama «elecciones». La app lo lee con web/elecciones.js
# (si el móvil no puede leer él mismo la web de Interior).
#
# Cómo se piden los datos (formato comprobado el 28/11/2026 por el proyecto libre angrisanidj/risultati-spagna):
#   GET <base>backend-difu/scope/data/getScopeData/<scopeId>/<a>/<b>/<momento>/0           un ámbito
#   GET <base>backend-difu/scope/data/getScopeData/<scopeId>/<a>/<b>/<momento>/1/30        con las provincias en «mapa»
#   a/b = 1/2 Congreso, 2/3 Senado · momento 0 = participación de día (avances), 1 = escrutinio
#   scopeId = código + nivel, en hexadecimal a 24 cifras: España «1»+1 → …0b · Navarra «31»+30 → …c3a
#   Cada número viene como {pro, def}: se lee pro (provisional) y, si falta, def.
#   Las candidaturas solo traen el código: sigla y nombre están en tools/elecciones_candidaturas.json
#   (catálogo de Interior, getPartidosColorAgrup v12, 28/11/2026).
#
# Modo bucle (el robot): python3 tools/elecciones.py --bucle MINUTOS  → lee cada 90 s y publica si cambia.
import json, os, sys, time, subprocess, urllib.request
from datetime import datetime, timezone, timedelta

BASES = ['https://resultados.29neleccionesgenerales.com/', 'https://resultados.29neleccionesgenerales.es/']
RUTA = 'backend-difu/scope/data/getScopeData/'
ESP, NAV = format(11, '024x'), format(3130, '024x')
CAT = json.load(open(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'elecciones_candidaturas.json'), encoding='utf-8'))
HDR = {'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Safari/537.36',
       'Accept': 'application/json, text/plain, */*', 'Accept-Language': 'es-ES,es;q=0.9', 'Cache-Control': 'no-cache'}
base_ok = None

def pedir(ruta):
    global base_ok
    for b in ([base_ok] if base_ok else []) + [x for x in BASES if x != base_ok]:
        try:
            req = urllib.request.Request(b + RUTA + ruta, headers=dict(HDR, Referer=b))
            with urllib.request.urlopen(req, timeout=20) as r:
                d = json.loads(r.read().decode('utf-8'))
                base_ok = b
                return d
        except Exception as e:
            print('  ✗', b + RUTA + ruta, '→', e)
    return None

def n(x):
    if x is None: return 0
    if isinstance(x, bool): return int(x)
    if isinstance(x, (int, float)): return x
    if isinstance(x, dict): return n(x.get('pro') if x.get('pro') not in (None, 0) or x.get('def') is None else x.get('def'))
    try: return float(str(x).replace(',', '.'))
    except ValueError: return 0

def ambitos(d):
    """Todos los ámbitos de una respuesta: el principal y los de «mapa»."""
    if not isinstance(d, dict): return []
    out = [d.get('scope') or d]
    out += [m for m in (d.get('mapa') or []) if isinstance(m, dict)]
    return out

def busca(d, codigo, nivel):
    for s in ambitos(d):
        if str(s.get('codigo', '')).lstrip('0') == str(codigo) and int(n(s.get('nivel'))) == nivel:
            return s
    return None

def avances(s):
    a = ((s or {}).get('avances') or {}).get('avances') or []
    out = []
    for x in sorted(a, key=lambda y: n(y.get('orden'))):
        ant = next((y for y in (x.get('avancesAnt') or []) if y and y.get('participacion') is not None), None)
        out.append([str(x.get('hora') or ''), round(n(x.get('participacion')), 2),
                    round(n(ant.get('participacion')), 2) if ant else None, round(n(x.get('porcentajeMesas')), 1)])
    return out

def escrutinio(s, cat):
    e = (s or {}).get('escrutinio')
    if not e: return None
    validos = n(e.get('votosValidos'))
    cens = n(e.get('censoNocheEscrutado')) or n(e.get('censoEscrutado'))
    tot = n(e.get('votosTotales'))
    part = []
    for p in e.get('partidos') or []:
        cod = str(p.get('codigo'))
        v, c = n(p.get('votos')), n(p.get('cargos'))
        if not v and not c: continue
        sig, nom = (CAT[cat].get(cod) or [p.get('siglas') or ('Candidatura ' + cod), p.get('nombre') or ''])
        part.append([sig, nom, int(v), round(100 * v / validos, 2) if validos else 0, int(c)])
    part.sort(key=lambda x: (-x[2], x[0]))
    cand = []
    for c in e.get('candidaturas') or []:
        if not c or not c.get('partido'): continue
        cod = str(c['partido'].get('codigo'))
        nom = ' '.join(x for x in [c.get('nombre'), c.get('apellido1'), c.get('apellido2')] if x)
        cand.append([nom, (CAT['s'].get(cod) or ['Candidatura ' + cod])[0], int(n(c.get('votos'))),
                     1 if c.get('cargo') is True or c.get('electo') or c.get('elegido') else 0])
    cand.sort(key=lambda x: -x[2])
    return {'pctEsc': round(n(e.get('porcMesasEscrutadas')), 2), 'mesasEsc': int(n(e.get('mesasEscrutadas'))),
            'mesas': int(n(s.get('numMesas'))), 'votantes': int(tot), 'validos': int(validos),
            'blancos': int(n(e.get('votosBlancos'))), 'nulos': int(n(e.get('votosNulos'))),
            'part': round(100 * tot / cens, 2) if cens else None, 'partidos': part, 'cand': cand}

def leer():
    out = {'t': datetime.now(timezone.utc).isoformat(timespec='seconds'), 'base': None}
    # Participación de día (14:00 y 18:00): España con las provincias dentro
    d = pedir(ESP + '/1/2/0/1/30')
    if d:
        out['partNav'] = avances(busca(d, 31, 30))
        out['partEsp'] = avances(busca(d, 1, 1) or (d.get('scope') or d))
    # Escrutinio del Congreso en Navarra
    c = pedir(NAV + '/1/2/1/0')
    nav = busca(c, 31, 30) if c else None
    if not nav and c is not None:
        m = pedir(ESP + '/1/2/1/1/30')
        nav = busca(m, 31, 30) if m else None
    out['cong'] = escrutinio(nav, 'c')
    # Senado en Navarra (4 senadores)
    s = pedir(NAV + '/2/3/1/0')
    sn = busca(s, 31, 30) if s else None
    if not sn:
        m = pedir(ESP + '/2/3/1/1/30')
        sn = busca(m, 31, 30) if m else None
    out['sen'] = escrutinio(sn, 's')
    out['base'] = base_ok
    return out

def guardar(r):
    os.makedirs('pub', exist_ok=True)
    nuevo = {k: v for k, v in r.items() if k != 't'}
    p = 'pub/elecciones.json'
    viejo = None
    if os.path.exists(p):
        try: viejo = {k: v for k, v in json.load(open(p, encoding='utf-8')).items() if k != 't'}
        except Exception: pass
    json.dump(r, open(p, 'w', encoding='utf-8'), ensure_ascii=False, separators=(',', ':'))
    return nuevo != viejo

def publicar():
    tok, repo = os.environ.get('GH_TOKEN'), os.environ.get('GITHUB_REPOSITORY')
    if not tok or not repo: print('  (sin GH_TOKEN: no publico)'); return
    url = 'https://x-access-token:%s@github.com/%s.git' % (tok, repo)
    sh = lambda *a: subprocess.run(a, cwd='pub', check=True, capture_output=True)
    if not os.path.isdir('pub/.git'):
        sh('git', 'init', '-q', '-b', 'elecciones')
        sh('git', 'config', 'user.name', 'github-actions')
        sh('git', 'config', 'user.email', 'github-actions@users.noreply.github.com')
    sh('git', 'add', '-A')
    subprocess.run(['git', 'commit', '-q', '--amend', '-m', 'Elecciones 29-N en Navarra'] if subprocess.run(
        ['git', 'rev-parse', 'HEAD'], cwd='pub', capture_output=True).returncode == 0 else
        ['git', 'commit', '-q', '-m', 'Elecciones 29-N en Navarra'], cwd='pub', check=True, capture_output=True)
    sh('git', 'push', '-f', '-q', url, 'elecciones')
    print('  ✓ publicado')

if __name__ == '__main__':
    minutos = int(sys.argv[2]) if len(sys.argv) > 2 and sys.argv[1] == '--bucle' else 0
    fin = time.time() + minutos * 60
    while True:
        r = leer()
        c = r.get('cong') or {}
        print(time.strftime('%H:%M:%S'), 'base', r['base'], '· part. Navarra', r.get('partNav'),
              '· escrutado', c.get('pctEsc'), '%')
        cambio = guardar(r)
        # Publica si cambian los datos y, aunque no cambien, cada 10 min (para que se vea que el robot sigue vivo)
        if cambio or int(time.time()) % 600 < 90:
            try: publicar()
            except Exception as e: print('  ✗ al publicar:', e)
        if time.time() + 90 > fin: break
        time.sleep(90)
