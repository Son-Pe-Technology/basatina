import urllib.request,re
UA={"User-Agent":"BasatiNA/1.0 (https://basatina.es; participa@basatina.es)"}
def g(u,d=None):
    try:
        b=urllib.request.urlopen(urllib.request.Request(u,headers=UA,data=d),timeout=40).read()
        try:return b.decode('utf-8')
        except: return b.decode('latin1')
    except Exception as e: print('##',u,'ERR',e);return ''
t=g('https://meteo.navarra.es/estaciones/descargardatos_estacion.cfm?IDEstacion=25')
i=t.find('<form');print('FORM',re.sub(r'\s+',' ',t[i-200:i+9000]))
E='https://meteo.navarra.es/estaciones/'
for u in ('estacion_datos_m.cfm?IDEstacion=25&fecha_desde=19/12/2026&fecha_hasta=22/12/2026','estacion_datos.cfm?IDEstacion=25&p_10=1&p_10=2&p_10=3&p_10=7&p_10=8&p_10=9&p_10=10&p_10=11&fecha_desde=19/12/2026&fecha_hasta=22/12/2026&dl=csv','resumenesdiarios.cfm','mapasdatosprecipitacion.cfm'):
    t=g(E+u);print('PAG',u,len(t));print(re.sub(r'\s+',' ',re.sub(r'(?s)<script.*?</script>|<style.*?</style>|<[^>]+>',' ',t))[-3500:])
