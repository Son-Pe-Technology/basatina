import urllib.request,re
UA={"User-Agent":"Mozilla/5.0 (BasatiNA)"}
def g(u):
    try: return urllib.request.urlopen(urllib.request.Request(u,headers=UA),timeout=40).read().decode("utf-8","replace")
    except Exception as e: return "ERR "+str(e)

import time
for u in ["https://redteatrosnavarra.com/es/agenda/pa%C3%BCra-9580","https://redteatrosnavarra.com/es/agenda/ultimatum-led-silhouette-9754","https://redteatrosnavarra.com/es/agenda/los-moonsters-9763"]:
    f=g(u);i=f.find('id="page-title"');t=re.sub(r"<(script|style).*?</\1>"," ",f[i:],flags=re.S);t=re.sub(r'<img[^>]*>|style="[^"]*"',"",t);print("FICHA",u[-20:],re.sub(r"\s+"," ",t)[:5200]);time.sleep(10)
