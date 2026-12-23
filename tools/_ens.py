import urllib.request,re
UA={"User-Agent":"BasatiNA/1.0 (https://basatina.es; participa@basatina.es)"}
def g(u,d=None):
    try:
        b=urllib.request.urlopen(urllib.request.Request(u,headers=UA,data=d),timeout=40).read()
        try:return b.decode('utf-8')
        except: return b.decode('latin1')
    except Exception as e: print('##',u,'ERR',e);return ''
L=lambda t:re.sub(r'\s+',' ',re.sub(r'(?s)<style.*?</style>','',t))
E='https://meteo.navarra.es/estaciones/'
t=L(g(E+'resumenesdiarios.cfm'));i=t.find('<h1');print('RES',t[i:i+5500])
t=L(g(E+'estacion.cfm?IDEstacion=405'));t=L(g(E+'mapadeestaciones.cfm'))
ID=re.findall(r"doLayer1\((\d+),(\d),'AUTO','[^']*','([^']*)'",t);print('IDS',ID)
for n in ('Belagua','Abodi','Pamplona'):
    for a,_,m in ID:
        if n in m:
            t=L(g(E+'estacion.cfm?IDEstacion='+a));i=t.find('<form');print('EST',m,re.findall(r'(?i)<input[^>]*name="?(p_\d+)"?[^>]*value="?(\d+)"?[^>]*>([^<]{0,90})',t));print(re.findall(r'(?i).{90}nieve.{90}',t)[:4]); 
            if n=='Belagua':print(t[i:i+7000])
t=L(g(E+'mapasdatosdiaspasados.cfm'));i=t.find('<h1');print('MAPD',re.findall(r'<option[^>]*>[^<]*',t)[:80],re.findall(r'(?i)<form[^>]*>|<input[^>]*>',t)[:30])
