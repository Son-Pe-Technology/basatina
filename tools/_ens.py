import urllib.request,urllib.parse,re,time,os,json,html
UA={"User-Agent":"BasatiNA/1.0 (https://basatina.es; participa@basatina.es)"}
def g(u):
    try:
        b=urllib.request.urlopen(urllib.request.Request(u,headers=UA),timeout=60).read()
        try:return b.decode('utf-8')
        except: return b.decode('latin1')
    except Exception as e: print('##',u,'ERR',e);return ''
E='https://meteo.navarra.es/estaciones/resumen_diario_auto_m.cfm?'
for tipo in ('AUTO','MAN'):
    for d in (18,19,20,21,22):
        t=g(E+urllib.parse.urlencode({'estacion_tipo':tipo,'dia':'%d/12/2026'%d}))
        print('== ',tipo,d,len(t))
        for r in re.findall(r'(?s)<tr[^>]*>(.*?)</tr>',t):
            c=[re.sub(r'\s+',' ',html.unescape(re.sub(r'<[^>]+>',' ',x))).strip() for x in re.findall(r'(?s)<t[dh][^>]*>(.*?)</t[dh]>',r)]
            if len(c)>3: print('|'.join(c)[:400])
        time.sleep(2)
k=os.environ.get('AEMET_KEY','')
try:
    j=json.loads(g('https://opendata.aemet.es/opendata/api/observacion/convencional/todas?api_key='+k));o=json.loads(g(j['datos']))
    N=[x for x in o if 41.9<x['lat']<43.35 and -2.5<x['lon']<-0.72]
    print('AEMET',len(o),len(N),sorted({x['ubi'] for x in N}));print([ (x['ubi'],x['fint'],x['nieve']) for x in N if x.get('nieve') is not None][:60])
except Exception as e: print('AEMET',e)
