"""Exploración de fuentes (22 dic. 2026, 3.ª vuelta). Temporal: se borra al terminar. -> tools/explorar_info.txt"""
import re, urllib.request, urllib.parse
UA={"User-Agent":"Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 Chrome/120 Safari/537.36","X-Requested-With":"XMLHttpRequest","Referer":"https://navarramasvoluntaria.navarra.es/es/acciones-de-voluntariado"}
O=[];B='https://navarramasvoluntaria.navarra.es/'
def get(u,data=None):
    try:
        r=urllib.request.urlopen(urllib.request.Request(u,data=urllib.parse.urlencode(data).encode() if data else None,headers=UA),timeout=90)
        return r.read().decode('iso-8859-1','replace')
    except Exception as e: return 'ERROR %s'%e
P=dict(pagina=1,idLocalidad='',radio='',fecha_inicio='',fecha_final='',hora_inicio='',hora_final='',tipoaccion='',cataccion='',ods='0',palabraclave='',**{'semana_%d'%i:'false' for i in range(1,8)})
for f in ['ajaxListadoAcciones.php','ajaxMosaicoAcciones.php','es/ajaxListadoAcciones.php']:
    t=get(B+f,P);O.append('### %s %d\n%s'%(f,len(t),t[:7000]))
t=get(B+'ajax_agenda.php?dia=22&mes=12&anio=2026');O.append('### agenda %d\n%s'%(len(t),t[:7000]))
t=get(B+'es/acciones-de-voluntariado');m=re.search(r'id="tipoaccion".*?</select>',t,re.S);O.append('TIPO '+(re.sub(r'\s+',' ',m.group(0)) if m else '-'))
m=re.search(r'id="cataccion".*?</select>',t,re.S);O.append('CAT '+(re.sub(r'\s+',' ',m.group(0)) if m else '-'))
open('tools/explorar_info.txt','w').write('\n\n'.join(O))
