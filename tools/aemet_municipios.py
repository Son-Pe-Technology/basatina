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
- 1 ene. 2027: AEMET OpenData estuvo caído desde el 31 dic. (404 en todos los municipios) y el robot acababa «bien» con la
  previsión de ayer. Ahora se lee primero el XML público de aemet.es (/xml/municipios/localidad_31201.xml, sin clave y con una
  sola consulta por municipio) y OpenData queda de reserva. Si una vía falla 6 veces seguidas, no se insiste más en ella.
  Si no se renueva ningún municipio, el robot acaba en rojo.
- Datos de AEMET: uso libre citando la fuente («© AEMET»).
"""
import json, os, sys, time, urllib.error, urllib.parse, urllib.request
import xml.etree.ElementTree as ET

KEY = os.environ.get('AEMET_KEY', '').strip()
API = 'https://opendata.aemet.es/opendata/api/'
UA = {'User-Agent': 'BasatiNA/1.0 (+https://basatina.es)', 'Accept': 'application/json'}
PUB = os.environ.get('AEMET_PUB', 'pub')
PAUSA = 2.5   # segundos entre municipios: AEMET corta si se le pide demasiado por minuto (cada municipio son 2 consultas)
TOPE = 38 * 60   # 30 nov. 2026: a los 38 minutos se para y publica lo que tenga (el robot tiene 50 de margen);
                 # la siguiente vez empieza por los municipios que falten o tengan la previsión más vieja


FRENOS = [0]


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
                FRENOS[0] += 1
                print('   AEMET: demasiadas consultas, espero 60 s'); time.sleep(60); continue
            if est != 200:
                print('  ', path, '→', est, j.get('descripcion')); return None
            time.sleep(0.4)
            return json.loads(baja(j['datos']))
        except urllib.error.HTTPError as e:
            if e.code == 429:
                FRENOS[0] += 1
                print('   AEMET: 429, espero 60 s'); time.sleep(60); continue
            print('   intento', i + 1, 'falló:', e); time.sleep(8)
        except Exception as e:
            print('   intento', i + 1, 'falló:', e); time.sleep(8)
    return None


def municipios():
    s = open(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'web', 'pueblos.js'), encoding='utf-8').read()
    d = json.loads(s[s.index('{'):s.rindex('}') + 1])
    return {int(k): v['n'] for k, v in d['municipios'].items()}


def tx(v):
    """AEMET a veces mezcla UTF-8 y Latin-1 en la misma respuesta y salen cosas como «AbÃ¡rzuza»: se recompone."""
    if not isinstance(v, str):
        return v
    try:
        return v.encode('latin-1').decode('utf-8')
    except (UnicodeEncodeError, UnicodeDecodeError):
        return v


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
            'cielo': [[x.get('periodo', '00-24'), tx(x.get('descripcion'))] for x in d.get('estadoCielo') or [] if x.get('descripcion')],
            'pp': [[a, num(b)] for a, b in lista(d.get('probPrecipitacion'))],
            'cota': [[a, num(b)] for a, b in lista(d.get('cotaNieveProv'))],
            'viento': [[x.get('periodo', '00-24'), x.get('direccion'), num(x.get('velocidad'))] for x in d.get('viento') or []
                       if x.get('direccion') not in (None, '')],
            'racha': [[a, num(b)] for a, b in lista(d.get('rachaMax'))],
            'hr': [num((d.get('humedadRelativa') or {}).get('minima')), num((d.get('humedadRelativa') or {}).get('maxima'))],
            'uv': num(d.get('uvMax')),
        })
    return {'n': tx(p.get('nombre')), 'elab': p.get('elaborado'), 'dias': dias,
            'fuente': '© AEMET', 'web': 'https://www.aemet.es/es/eltiempo/prediccion/municipios'}


XML = 'https://www.aemet.es/xml/municipios/localidad_%s.xml'


def del_xml(raw):
    """El XML público de aemet.es, con la misma forma que da compacta()."""
    R = ET.fromstring(raw); dias = []
    t = lambda e, q: ((e.findtext(q) if e is not None else None) or '').strip()
    L = lambda d, q: [[x.get('periodo', '00-24'), num(x.text)] for x in d.findall(q) if (x.text or '').strip()]
    for d in R.findall('prediccion/dia'):
        te, hu = d.find('temperatura'), d.find('humedad_relativa')
        dias.append({
            'f': (d.get('fecha') or '')[:10], 'tx': num(t(te, 'maxima')), 'tn': num(t(te, 'minima')),
            'cielo': [[x.get('periodo', '00-24'), x.get('descripcion')] for x in d.findall('estado_cielo') if x.get('descripcion')],
            'pp': L(d, 'prob_precipitacion'), 'cota': L(d, 'cota_nieve_prov'),
            'viento': [[x.get('periodo', '00-24'), t(x, 'direccion'), num(t(x, 'velocidad'))] for x in d.findall('viento') if t(x, 'direccion')],
            'racha': L(d, 'racha_max'), 'hr': [num(t(hu, 'minima')), num(t(hu, 'maxima'))], 'uv': num(t(d, 'uv_max'))})
    return {'n': t(R, 'nombre'), 'elab': t(R, 'elaborado'), 'dias': dias,
            'fuente': '© AEMET', 'web': 'https://www.aemet.es/es/eltiempo/prediccion/municipios'}


def por_xml(cod):
    for i in range(2):
        try:
            c = del_xml(urllib.request.urlopen(urllib.request.Request(XML % cod, headers={'User-Agent': UA['User-Agent']}), timeout=30).read())
            if c['elab'] and any(d['tx'] is not None for d in c['dias']): return c
            return None
        except Exception as e:
            if i: print('  ', cod, 'aemet.es:', e)
            time.sleep(3)


def por_api(cod):
    if not KEY: return None
    j = aemet('prediccion/especifica/municipio/diaria/' + cod)
    c = compacta(j) if j else None
    return c if c and c['dias'] else None


def main():
    if not KEY: print('Sin clave de AEMET (secreto AEMET_KEY): solo el XML público')
    M = municipios()
    os.makedirs(os.path.join(PUB, 'm'), exist_ok=True)
    bien, t0 = 0, time.time()
    # primero los que no tienen archivo y luego los más viejos
    def edad(k):
        # por la hora a la que AEMET la hizo: la fecha del archivo no vale, porque aquí se acaban de copiar todos
        try: return json.load(open(os.path.join(PUB, 'm', '31%03d.json' % k), encoding='utf-8')).get('elab') or ''
        except Exception: return ''
    orden = sorted(M, key=edad)
    print(f'{len(M)} municipios; ya había {sum(1 for k in M if edad(k))} archivos de antes')
    vias = [['aemet.es', por_xml, 0, 0, 1.0], ['OpenData', por_api, 0, 0, PAUSA]]   # nombre, función, fallos seguidos, buenos, pausa
    for k in orden:
        if time.time() - t0 > TOPE:
            print(f'Tope de tiempo: se publican los {bien} renovados; el resto, la próxima vez'); break
        cod, c = '31%03d' % k, None
        for v in vias:
            if v[2] >= 6: continue
            try: c = v[1](cod)
            except Exception as e: print('  ', cod, v[0], 'no se pudo leer:', e)
            time.sleep(v[4])
            if c: v[2] = 0; v[3] += 1; break
            v[2] += 1
            if v[2] == 6: print('   ', v[0], 'ha fallado 6 veces seguidas: no se insiste')
        if all(v[2] >= 6 for v in vias): print('No contesta ninguna de las dos vías: se para'); break
        if not c: print('  ', cod, M[k], 'sin datos (se queda el de antes)'); continue
        if c['elab'] and c['elab'] < edad(k): continue          # nunca cambiar una previsión por otra más vieja
        json.dump(c, open(os.path.join(PUB, 'm', cod + '.json'), 'w', encoding='utf-8'), ensure_ascii=False, separators=(',', ':'))
        bien += 1
    print({v[0]: v[3] for v in vias}, '· la más vieja:', min(map(edad, M)))
    json.dump({'gen': int(time.time()), 'municipios': bien, 'total': len(M)}, open(os.path.join(PUB, 'estado.json'), 'w'))
    print(f'Listo: {bien} de {len(M)} municipios renovados en {int(time.time() - t0)} s (AEMET frenó {FRENOS[0]} veces)')
    if bien:
        open('cambio', 'w').write('ok')
    else:
        print('::error::AEMET: no se ha renovado ningún municipio')
    return 0 if bien else 1


if __name__ == '__main__':
    sys.exit(main())
