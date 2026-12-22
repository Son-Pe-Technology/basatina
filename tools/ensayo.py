import re,html,urllib.request,concurrent.futures as cf
UA={"User-Agent":"Mozilla/5.0 (BasatiNA)"}
AG={"subacuaticas":"https://www.fndas.com","badminton":"https://www.badmintonnavarra.com","adaptado":"https://www.fnda.net","invierno":"https://www.fndi.es","espeleo":"https://www.fnespeleo.com","gimnasia":"https://www.fednavgimnasia.es","halterofilia":"https://www.halterofilianavarra.com","judo":"https://www.fnjudo.com","lucha":"https://www.fnlucha.com","patinaje":"https://www.fnp.org","piraguismo":"https://www.fenapi.es","remo":"https://www.fnavremo.com","rugby":"https://www.fnrugby.com","salvamento":"https://www.fnss.es","tenismesa":"https://www.fntenisdemesa.com","karate":"https://www.fnkarate.com","esgrima":"https://www.fnesgrima.com","padel":"https://www.federacionnavarradepadel.com","pesca":"https://www.fnpesca.com","vela":"https://www.federacionnavarradevela.com","triatlon":"https://www.navarratriatlon.com","voley":"https://www.fenavoley.com","natacion":"https://www.fnn-nif.com","arco":"https://arconavarra.com"}
def get(u):
    try:
        r=urllib.request.urlopen(urllib.request.Request(u,headers=UA),timeout=40);return r.status,r.read().decode("utf-8","replace")
    except Exception as e: return str(e)[:80],""
T=lambda s:re.sub(r"\s+"," ",html.unescape(re.sub(r"<[^>]+>"," ",s))).strip()
def una(k):
    st,h=get(AG[k]+"/agenda/");o=["### %s %s %d"%(k,st,len(h))]
    p=h.split("asados</h2>")[0] if "asados</h2>" in h else h
    for m in re.finditer(r'<a[^>]+href="(/agenda/\d+/[^"]*)"[^>]*>(.*?)</a>',p,re.S): o.append("  "+m[1][:16]+" | "+T(m[2])[:230])
    if k=="judo":
        i=h.find("/agenda/1871/");o.append("HTML "+h[max(0,i-300):i+1200])
    return "\n".join(o)
with cf.ThreadPoolExecutor(6) as ex:
    for t in ex.map(una,AG): print(t)
for u in ["https://www.fenavoley.com/contenido/304/euskal-liga-2-femenina-a-26-27","https://www.fenavoley.com/contenido/301/jdn-juvenil-26-27"]:
    st,h=get(u);i=h.find("09/01") if "304" in u else h.find("16/01");print("=====",u,st,len(h),"\n",h[max(0,i-1500):i+3000])
for u in ["https://fnt.es/calendario/","https://fnhipica.com/calendario/","https://fnciclismo.es/index.php/es/smartweb/seccion/seccion/navarra/CALENDARIO","https://www.fnaf.es/calendario/","https://fnajedrez.com/?mec-ical-feed=1","https://fnt.es/events/?ical=1"]:
    st,h=get(u);print("=====",u,st,len(h),re.sub(r"\s+"," ",h[:300]))
    if "ical" in u: print(h[:1500])
