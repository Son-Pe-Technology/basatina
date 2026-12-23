import urllib.request,re,json,html
UA={"User-Agent":"BasatiNA/1.0 (https://basatina.es; participa@basatina.es)"}
def g(u,n=0):
    try:
        r=urllib.request.urlopen(urllib.request.Request(u,headers=UA),timeout=40);b=r.read()
        t=b.decode('utf-8','replace') if b'\xef\xbf\xbd' not in b else b.decode('latin1')
        print('##',u,r.status,r.headers.get('content-type'),len(b)); 
        if n: print(t[:n])
        return t
    except Exception as e: print('##',u,'ERR',e);return ''
g('https://meteo.navarra.es/robots.txt',600)
t=g('https://meteo.navarra.es/estaciones/mapadeestaciones.cfm')
print(sorted(set(re.findall(r'[\w./]*\.cfm\?[^"\' ]*',t)))[:60]);print(re.findall(r'(?i)(idestacion[^;\n]{0,160})',t)[:12])
t=g('https://meteo.navarra.es/estaciones/descargardatos.cfm');print(re.sub(r'\s+',' ',t)[:200]);print(re.findall(r'<option[^>]*>[^<]*',t)[:120]);print(re.findall(r'<(?:form|input|select)[^>]*>',t)[:60])
for e in (9263,455,405): g('https://meteo.navarra.es/estaciones/estacion_datos.cfm?IDEstacion=%d'%e,0)
g('https://www.aemet.es/robots.txt',1200)
for w in ('-1','0','1','2','3'):
    g('https://www.aemet.es/es/eltiempo/observacion/ultimosdatos_nav_resumenes-diarios-anteriores.csv?k=nav&w='+w,500)
t=g('https://www.aemet.es/es/eltiempo/observacion/ultimosdatos?k=nav&w=2');print(sorted(set(re.findall(r'href="([^"]*ultimosdatos[^"]*)"',t)))[:50])
B='https://basatina-rutas.tail90d42d.ts.net/radar/'
for f in ('cronicas_datos.json','rios_avisos.json','lluvia_caida.json','embalses.json'): g(B+f,700)
