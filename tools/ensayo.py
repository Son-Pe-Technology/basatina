import re,html,urllib.request,concurrent.futures as cf
UA={"User-Agent":"Mozilla/5.0 (BasatiNA)"}
AG={"subacuaticas":"https://www.fndas.com","badminton":"https://www.badmintonnavarra.com","adaptado":"https://www.fnda.net","invierno":"https://www.fndi.es","espeleo":"https://www.fnespeleo.com","gimnasia":"https://www.fednavgimnasia.es","halterofilia":"https://www.halterofilianavarra.com","judo":"https://www.fnjudo.com","lucha":"https://www.fnlucha.com","patinaje":"https://www.fnp.org","piraguismo":"https://www.fenapi.es","remo":"https://www.fnavremo.com","rugby":"https://www.fnrugby.com","salvamento":"https://www.fnss.es","tenismesa":"https://www.fntenisdemesa.com","karate":"https://www.fnkarate.com","esgrima":"https://www.fnesgrima.com","padel":"https://www.federacionnavarradepadel.com","pesca":"https://www.fnpesca.com","vela":"https://www.federacionnavarradevela.com","triatlon":"https://www.navarratriatlon.com","voley":"https://www.fenavoley.com","natacion":"https://www.fnn-nif.com","arco":"https://arconavarra.com"}
def get(u):
    try:
        r=urllib.request.urlopen(urllib.request.Request(u,headers=UA),timeout=40);return r.status,r.read().decode("utf-8","replace")
    except Exception as e: return str(e)[:80],""
T=lambda s:re.sub(r"\s+"," ",html.unescape(re.sub(r"<[^>]+>"," ",s))).strip()

def una(k):
    st,h=get(AG[k]+"/agenda/")
    a=re.search(r"pr[oó&#;0-9]*ximos",h,re.I);b=re.search(r"pasados",h,re.I)
    x=h[a.start():b.start()] if a and b else ""
    x=re.sub(r"\s+"," ",x)
    return "### %s %s prox=%d pas=%s\n%s"%(k,st,len(x),T(h[b.start():])[:260] if b else "",x[:1800] if k!="judo" else "")
with cf.ThreadPoolExecutor(6) as ex:
    for t in ex.map(una,AG): print(t)
def trozo(u,pats,n=1800):
    st,h=get(u);print("=====",u,st,len(h))
    for p in pats:
        m=re.search(p,h);print("--",p,bool(m),re.sub(r"\s+"," ",h[max(0,m.start()-500):m.start()+n]) if m else "")
    print("PDF",sorted(set(re.findall(r'href="([^"]+\.(?:pdf|jpg|xlsx?))"',h)))[:15])
trozo("https://fnt.es/calendario/",[r"/events/xvi-open"])
trozo("https://fnhipica.com/calendario/",[r"FASE 1 CAMPEONATO|Fase 1|Salto"])
trozo("https://www.fnaf.es/calendario/",[r"San Silvestre|2027"])
trozo("https://www.fnavarratirolimpico.com/calendarios/",[])
trozo("https://www.fnn-nif.com/contenido/58/calendario--egutegia",[])
trozo("https://www.navarratriatlon.com/",[])
trozo("https://stats.fenabs.es/2026/categories.php",[r"<body"])
trozo("https://www.nafarmendi.org/",[])
st,h=get("https://fnajedrez.com/?mec-ical-feed=1")
for e in h.split("BEGIN:VEVENT")[1:]:
    g=lambda k:(re.search(k+r"[^:\n]*:(.*)",e) or [0,""])[1].strip()
    print("AJ",g("DTSTART"),g("DTEND"),g("SUMMARY"),"|",g("CATEGORIES"),"|",g("LOCATION"),"|",g("RRULE"))
