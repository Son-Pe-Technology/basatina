"""Exploración de fuentes (22 dic. 2026). Temporal: se borra al terminar. -> tools/explorar_info.txt"""
import io, re, json, zipfile, urllib.request, urllib.parse, time
UA={"User-Agent":"Mozilla/5.0 (BasatiNA; +https://github.com/Son-Pe-Technology/basatina)"}
O=[]
def get(u,data=None,h=None):
    try:
        r=urllib.request.urlopen(urllib.request.Request(u,data=data,headers=dict(UA,**(h or {}))),timeout=120)
        return r.read(),r.headers.get('content-type','')
    except Exception as e: return ('ERROR %s'%e).encode(),''
def sec(t): O.append('\n##### '+t)
sec('GUARDIAS csv')
b,ct=get('https://datosabiertos.navarra.es/dataset/d3445b49-8a64-41bb-ab69-996ce68329d9/resource/e309e89e-d62e-4222-b6fa-e81d0924a086/download/guardias.csv')
O.append(ct+' %d bytes'%len(b));t=b.decode('utf-8','replace');L=t.splitlines();O.append('filas %d'%len(L));O+=L[:12];O+=['...']+L[-5:]
sec('GUARDIAS json api')
b,ct=get('https://datosabiertos.navarra.es/api/3/action/datastore_search?resource_id=e309e89e-d62e-4222-b6fa-e81d0924a086&limit=5')
O.append(b.decode('utf-8','replace')[:3000])
sec('DESA IDENA')
b,ct=get('https://idena.navarra.es/descargas/IDEMUN_Sym_Desfibriladores.zip')
try:
    import shapefile
    z=zipfile.ZipFile(io.BytesIO(b));O.append(str(z.namelist()))
    g=lambda e:io.BytesIO(z.read([n for n in z.namelist() if n.lower().endswith(e)][0]))
    sf=shapefile.Reader(shp=g('.shp'),dbf=g('.dbf'),encoding='cp1252');O.append('campos '+str([f[0] for f in sf.fields[1:]]));O.append('n=%d'%len(sf))
    for i,sr in enumerate(sf.iterShapeRecords()):
        if i<6: O.append(str(sr.record)+' '+str(sr.shape.points[:1]))
    import collections;O.append(str(collections.Counter(str(r[[f[0] for f in sf.fields[1:]].index(c)]) for r in sf.records() for c in [ [f[0] for f in sf.fields[1:]][0] ]).most_common(5)))
except Exception as e: O.append('ERR %s %s'%(e,b[:200]))
sec('DESA OSM')
q='[out:json][timeout:90];area["name"="Navarra"]["admin_level"="4"]->.a;nwr["emergency"="defibrillator"](area.a);out center tags;'
b,ct=get('https://overpass-api.de/api/interpreter',data=urllib.parse.urlencode({'data':q}).encode())
try:
    d=json.loads(b);E=d['elements'];O.append('n=%d'%len(E))
    import collections;O.append(str(collections.Counter(k for e in E for k in e.get('tags',{})).most_common(25)))
    for e in E[:8]: O.append(json.dumps(e,ensure_ascii=False)[:400])
except Exception as e: O.append('ERR %s %s'%(e,b[:300]))
sec('VOLUNTARIA html')
for u in ['https://navarramasvoluntaria.navarra.es/es/acciones-de-voluntariado','https://navarramasvoluntaria.navarra.es/es/acciones-de-voluntariado?page=1']:
    b,ct=get(u);t=b.decode('utf-8','replace');O.append(u+' '+ct+' %d'%len(t))
    O.append('scripts: '+str(re.findall(r'<script[^>]+src="([^"]+)"',t)[:40]))
    O.append('forms: '+str(re.findall(r'<form[^>]*>',t)[:5]))
    O.append('links accion: '+str(sorted(set(re.findall(r'href="([^"]*accion[^"]*)"',t)))[:40]))
    O.append('api/ajax/json: '+str(sorted(set(re.findall(r'["\'](/?[^"\' ]*(?:api|ajax|json|graphql|search|buscador)[^"\' ]*)["\']',t)))[:60]))
    m=re.search(r'drupalSettings[^>]*>(.{0,4000})',t,re.S);O.append('drupal: '+(m.group(1)[:4000] if m else 'no'))
    i=t.find('Utiliza nuestro buscador');O.append('alrededor: '+re.sub(r'\s+',' ',t[i:i+6000]))
    O.append('FIN: '+re.sub(r'\s+',' ',t[-3000:]))
open('tools/explorar_info.txt','w').write('\n'.join(O))
