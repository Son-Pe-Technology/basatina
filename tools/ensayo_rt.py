import urllib.request,re
UA={"User-Agent":"Mozilla/5.0 (BasatiNA)"}
def g(u):
    try: return urllib.request.urlopen(urllib.request.Request(u,headers=UA),timeout=40).read().decode("utf-8","replace")
    except Exception as e: return "ERR "+str(e)
print("ROB",g("https://redteatrosnavarra.com/robots.txt")[:1500])
h=g("https://redteatrosnavarra.com/es/agenda");i=h.find("9580");print("LEN",len(h));print("LISTA",re.sub(r"\s+"," ",h[max(0,i-1500):i+2500]))
print("P8",len(re.findall(r"/agenda/[^\"]+-\d+\"",g("https://redteatrosnavarra.com/es/agenda?page=8"))))
f=g("https://redteatrosnavarra.com/es/agenda/pa%C3%BCra-9580");i=f.find("<main");t=re.sub(r"<(script|style).*?</\1>"," ",f[i:],flags=re.S);print("FICHA",re.sub(r"\s+"," ",t)[:7000])
