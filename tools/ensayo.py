import re,html,urllib.request,concurrent.futures as cf
UA={"User-Agent":"Mozilla/5.0 (BasatiNA)"}
AG={"subacuaticas":"https://www.fndas.com","badminton":"https://www.badmintonnavarra.com","adaptado":"https://www.fnda.net","invierno":"https://www.fndi.es","espeleo":"https://www.fnespeleo.com","gimnasia":"https://www.fednavgimnasia.es","halterofilia":"https://www.halterofilianavarra.com","judo":"https://www.fnjudo.com","lucha":"https://www.fnlucha.com","patinaje":"https://www.fnp.org","piraguismo":"https://www.fenapi.es","remo":"https://www.fnavremo.com","rugby":"https://www.fnrugby.com","salvamento":"https://www.fnss.es","tenismesa":"https://www.fntenisdemesa.com","karate":"https://www.fnkarate.com","esgrima":"https://www.fnesgrima.com","padel":"https://www.federacionnavarradepadel.com","pesca":"https://www.fnpesca.com","vela":"https://www.federacionnavarradevela.com","triatlon":"https://www.navarratriatlon.com","voley":"https://www.fenavoley.com","natacion":"https://www.fnn-nif.com","arco":"https://arconavarra.com"}
def get(u):
    try:
        r=urllib.request.urlopen(urllib.request.Request(u,headers=UA),timeout=40);return r.status,r.read().decode("utf-8","replace")
    except Exception as e: return str(e)[:80],""
T=lambda s:re.sub(r"\s+"," ",html.unescape(re.sub(r"<[^>]+>"," ",s))).strip()


st,h=get("https://fnhipica.com/calendario/");i=h.find("var out=document.getElementById");x=h[i:]
for m in re.finditer(r"fetch\(|XMLHttp|wp-json|\.json",x): print("HIP",x[max(0,m.start()-100):m.start()+260].replace("\n"," "))
for u in ["https://fnt.es/?mec-ical-feed=1","https://www.fenauto.com/?mec-ical-feed=1"]:
    st,h=get(u);print("==",u,st,len(h),h[:60].replace("\n"," "))
    for e in h.split("BEGIN:VEVENT")[1:]:
        g=lambda k:(re.search(k+r"[^:\n]*:(.*)",e) or [0,""])[1].strip()
        if g("DTSTART")>"202612": print("TE",g("DTSTART"),g("DTEND"),g("SUMMARY"),"|",g("CATEGORIES"),"|",g("LOCATION"),"|",g("URL"))
st,h=get("https://www.fndas.com/agenda/");i=h.find("PASADOS</h1>");print("VIEJO",h[i:i+1800])
st,h=get("https://www.fnavarratirolimpico.com/calendarios/");print("TIRO",sorted(set(re.findall(r'https?://[^"\'\s<>]+\.(?:pdf|jpg)',h))))
st,h=get("https://www.fenavoley.com/contenido/307/liga-navarra-senior-26-27")
for m in list(re.finditer(r'<h3>[^<]*</h3>|<option[^>]*>[^<]*|gas-badge[^<]*<',h))[:40]: print("V",m[0][:120])
st,h=get("https://fnciclismo.es/index.php/es/smartweb/seccion/seccion/navarra/CALENDARIO");i=h.find("2027");print("CIC",re.sub(r"\s+"," ",h[max(0,i-1200):i+1200]))
