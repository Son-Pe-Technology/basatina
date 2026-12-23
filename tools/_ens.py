import urllib.request,re,html
UA={"User-Agent":"BasatiNA/1.0 (https://basatina.es; participa@basatina.es)"}
def g(u):
    try:
        b=urllib.request.urlopen(urllib.request.Request(u,headers=UA),timeout=40).read()
        try:return b.decode('utf-8')
        except: return b.decode('latin1')
    except Exception as e: print('##',u,'ERR',e);return ''
t=g('https://meteo.navarra.es/estaciones/mapadeestaciones.cfm')
i=t.find('IDEstacion=');print('MAPA',re.sub(r'\s+',' ',t[max(0,i-2500):i+2500]))
for k in ('AUTO','Bardenas','Trinidad','Gorramendi'):
    for m in list(re.finditer(k,t))[:3]: print(k,'>>',re.sub(r'\s+',' ',t[max(0,m.start()-250):m.start()+250]))
t=g('https://meteo.navarra.es/estaciones/estacion.cfm?IDEstacion=5')
print('EST',re.findall(r'(?i)(?:href|src|action)="?([^" >]+)',t)[:80]);print(re.sub(r'\s+',' ',re.sub(r'(?s)<script.*?</script>|<[^>]+>',' ',t))[:1500])
t=g('https://meteo.navarra.es/estaciones/descargardatos.cfm')
print('DESC',re.findall(r'(?i)(?:href|src|action)="?([^" >]+)',t)[:80]);i=t.lower().find('estacion');print(re.sub(r'\s+',' ',t[6000:12000]))
