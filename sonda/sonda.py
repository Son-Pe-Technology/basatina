import urllib.request
UA={"User-Agent":"BasatiNA/1.0 (+https://github.com/Son-Pe-Technology/basatina)"}
W="https://idena.navarra.es/ogc/wfs?service=WFS&version=2.0.0&request=GetFeature&outputFormat=application/json&srsName=EPSG:4326&typeNames=IDENA:"
for n in ["IDEMUN_Pol_ZECAN","PARFLU_Pol_EspCanino"]:
    try:
        b=urllib.request.urlopen(urllib.request.Request(W+n,headers=UA),timeout=200).read();open("sonda/"+n+".json","wb").write(b);print("OK",n,len(b))
    except Exception as e: print("FALLO",n,e)
