"""Exploración de fuentes (22 dic. 2026, 2.ª vuelta). Temporal: se borra al terminar. -> tools/explorar_info.txt"""
import re, urllib.request, urllib.parse
UA={"User-Agent":"Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 Chrome/120 Safari/537.36"}
O=[];B='https://navarramasvoluntaria.navarra.es/'
def get(u,data=None,h=None):
    try:
        r=urllib.request.urlopen(urllib.request.Request(u,data=data,headers=dict(UA,**(h or {}))),timeout=90)
        return r.read().decode('iso-8859-1','replace')
    except Exception as e: return 'ERROR %s'%e
t=get(B+'scripts/dispatcher.php?v=2');O.append('dispatcher %d'%len(t))
for k in ['mosaico','buscador_acciones','ajax','.php','url:','$.post','$.get','load(']:
    for m in re.finditer(re.escape(k),t):
        O.append('['+k+'] '+re.sub(r'\s+',' ',t[max(0,m.start()-300):m.start()+500]))
        if sum(1 for x in O if x.startswith('['+k))>=4: break
h=get(B+'es/acciones-de-voluntariado')
f=re.search(r'<form id="buscador_acciones".*?</form>',h,re.S);O.append('FORM: '+re.sub(r'\s+',' ',f.group(0))[:5000] if f else 'sin form')
O.append('inline scripts: '+re.sub(r'\s+',' ',' || '.join(re.findall(r'<script[^>]*>(.*?)</script>',h,re.S)))[:6000])
open('tools/explorar_info.txt','w').write('\n\n'.join(O))
