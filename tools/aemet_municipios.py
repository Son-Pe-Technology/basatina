"""🏛️ Previsión oficial de AEMET para los 272 municipios de Navarra (30 nov. 2026, lo pidió Pedro)

Qué hace: tres veces al día (GitHub Actions, .github/workflows/aemet-municipios.yml) pide a AEMET OpenData la
«predicción diaria por municipio» (7 días) de cada municipio de Navarra y deja un archivo pequeño por municipio
en la rama «aemet» del repositorio (m/31001.json, m/31002.json…). La app (web/tiempo-detalle.js) baja solo el
del municipio del pueblo elegido y lo enseña en El tiempo como «Previsión oficial de AEMET», para compararla
con la de Open-Meteo.

Por qué un robot y no cada móvil: la clave de AEMET tiene un límite de consultas por minuto para TODOS los que la
usan. Si cada móvil preguntara a AEMET, con pocos usuarios ya se pasaría del límite. Así AEMET recibe siempre
las mismas ~550 consultas, tenga la app los usuarios que tenga.

- Clave: secreto AEMET_KEY de GitHub (la misma que usa tools/aludes.py). Nunca va en el código.
- Códigos: los municipios de pueblos.js (IDENA) usan el mismo número que el INE: Abáigar es el 1 → «31001».
- AEMET contesta en dos pasos (primero una dirección y luego los datos). Si dice que nos hemos pasado del límite
  por minuto (429), se espera un minuto y se repite.
- Si AEMET no da un municipio, se deja el archivo anterior de ese municipio (no se borra nada).
- Datos de AEMET: uso libre citando la fuente («© AEMET»).
"""
import json, os, sys, time, urllib.error, urllib.parse, urllib.request

KEY = os.environ.get('AEMET_KEY', '').strip()
API = 'https://opendata.aemet.es/opendata/api/'
UA = {'User-Agent': 'BasatiNA/1.0 (+https://basatina.es)', 'Accept': 'application/json'}
PUB = os.environ.get('AEMET_PUB', 'pub')
PAUSA = 1.3   # segundos entre consultas, para no pasar del límite por minuto de AEMET


def baja(u, timeout=40):
    raw = urllib.request.urlopen(urllib.request.Request(u, headers=UA), timeout=timeout).read()
    for enc in ('utf-8', 'latin-1'):
        try:
            return raw.decode(enc)
        except UnicodeDecodeError:
            pass
    return raw.decode('utf-8', 'replace')


def aemet(path):
    """Dos pasos; con reintentos y espera si AEMET dice que vamos demasiado rápido."""
    for i in range(4):
        try:
            j = json.loads(baja(API + path + '?api_key=' + urllib.parse.quote(KEY)))
            est = j.get('estado')
            if est == 429:
                print('   AEMET: demasiadas consultas, espero 60 s'); time.sleep(60); continue
            if est != 200:
                print('  ', path, '→', est, j.get('descripcion')); return None
            time.sleep(0.4)
            return json.loads(baja(j['datos']))
        except urllib.error.HTTPError as e:
            if e.code == 429:
                print('   AEMET: 429, espero 60 s'); time.sleep(60); continue
            print('   intento', i + 1, 'falló:', e); time.sleep(8)
        except Exception as e:
            print('   intento', i + 1, 'falló:', e); time.sleep(8)
    return None


def municipios():
    s = open(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'web', 'pueblos.js'), encoding='utf-8').read()
    d = json.loads(s[s.index('{'):s.rindex('}') + 1])
    return {int(k): v['n'] for k, v in d['municipios'].items()}


def num(v):
    try:
        return int(float(v))
    except Exception:
        return None


def lista(L, campo='value'):
    """[{periodo, value}] → [[periodo, valor]] sin los vacíos."""
    out = []
    for x in L or []:
        v = x.get(campo)
        if v in (None, ''):
            continue
        out.append([x.get('periodo', '00-24'), v])
    return out


def compacta(dato):
    """Se queda solo con lo que enseña la app, para que cada archivo pese poco."""
    p = (dato[0] if isinstance(dato, list) else dato) or {}
    dias = []
    for d in (p.get('prediccion') or {}).get('dia') or []:
        t = d.get('temperatura') or {}
        dias.append({
            'f': (d.get('fecha') or '')[:10],
            'tx': num(t.get('maxima')), 'tn': num(t.get('minima')),
            'cielo': [[x.get('periodo', '00-24'), x.get('descripcion')] for x in d.get('estadoCielo') or [] if x.get('descripcion')],
            'pp': [[a, num(b)] for a, b in lista(d.get('probPrecipitacion'))],
            'cota': [[a, num(b)] for a, b in lista(d.get('cotaNieveProv'))],
            'viento': [[x.get('periodo', '00-24'), x.get('direccion'), num(x.get('velocidad'))] for x in d.get('viento') or []
                       if x.get('direccion') not in (None, '')],
            'racha': [[a, num(b)] for a, b in lista(d.get('rachaMax'))],
            'hr': [num((d.get('humedadRelativa') or {}).get('minima')), num((d.get('humedadRelativa') or {}).get('maxima'))],
            'uv': num(d.get('uvMax')),
        })
    return {'n': p.get('nombre'), 'elab': p.get('elaborado'), 'dias': dias,
            'fuente': '© AEMET', 'web': 'https://www.aemet.es/es/eltiempo/prediccion/municipios'}


def main():
    if not KEY:
        print('Sin clave de AEMET: falta el secreto AEMET_KEY en GitHub'); return 0
    M = municipios()
    os.makedirs(os.path.join(PUB, 'm'), exist_ok=True)
    bien = 0
    for k in sorted(M):
        cod = '31%03d' % k
        j = aemet('prediccion/especifica/municipio/diaria/' + cod)
        if j:
            try:
                c = compacta(j)
                if c['dias']:
                    json.dump(c, open(os.path.join(PUB, 'm', cod + '.json'), 'w', encoding='utf-8'), ensure_ascii=False, separators=(',', ':'))
                    bien += 1
            except Exception as e:
                print('  ', cod, M[k], 'no se pudo leer:', e)
        else:
            print('  ', cod, M[k], 'sin datos (se queda el de antes)')
        time.sleep(PAUSA)
    json.dump({'gen': int(time.time()), 'municipios': bien, 'total': len(M)}, open(os.path.join(PUB, 'estado.json'), 'w'))
    print(f'Listo: {bien} de {len(M)} municipios')
    if bien:
        open('cambio', 'w').write('ok')
    return 0


if __name__ == '__main__':
    sys.exit(main())
