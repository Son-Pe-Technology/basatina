import urllib.request,urllib.parse,re
UA={"User-Agent":"BasatiNA/1.0 (+https://github.com/Son-Pe-Technology/basatina)"}
def guarda(n,u,d=None):
    try:
        r=urllib.request.urlopen(urllib.request.Request(u,data=d,headers=UA),timeout=250);b=r.read();open("sonda/"+n,"wb").write(b);print("OK",n,len(b),r.geturl());return b
    except Exception as e: print("FALLO",n,u,e)
guarda("espcanino.zip","https://idena.navarra.es/descargas/PARFLU_Pol_EspCanino.zip")
guarda("plano.jpg","https://www.pamplona.es/system/files/files-migrated/VARIOS/plano_de_zonas_de_esparcimiento_canino.jpg")
guarda("enlace.html","https://tinyurl.com/y6ahkjyr")
guarda("zec.html","https://www.pamplona.es/ayuntamiento/varios/zonas-de-esparcimiento-canino-zec")
b=guarda("caps.xml","https://idena.navarra.es/ogc/wfs?service=WFS&request=GetCapabilities")
if b:
    t=b.decode("utf8","replace")
    for m in re.findall(r"<(?:wfs:)?Name>([^<]*)</(?:wfs:)?Name>\s*<(?:wfs:)?Title>([^<]*)<",t):
        if re.search(r"canin|perr|desfib|idemun",m[0]+" "+m[1],re.I): print("CAPA",m)
    import os;os.remove("sonda/caps.xml")
B="(42.78,-1.70,42.86,-1.58)"
Q='''[out:json][timeout:240];area["ISO3166-2"="ES-NA"]->.a;
(nwr["leisure"="dog_park"](area.a);nwr["amenity"="dog_toilet"](area.a);nwr["name"~"canin|perros|pipican|txakur",i](area.a);
way["highway"]["name"~"Ej[eé]rcito|Monjard|Magdalena|Corella|Ezcaba|Donantes|Tiburcio|Corralillos|Santa Engracia|Mart[ií]nez de Ubago|Ferrocarril|Otxand|Urd[aá]noz|Etxabakoitz|Echavacoiz|Cuesta de la Reina|San Roque|Fuente del Hierro|Avenida de Navarra|Azpilaga|Amoc[aá]in|Sarriguren|Larraona|Adela Bazo|Prem[ií]n|Remiro|Juaristi|Muelle|Vicenta Mar|Juan Pablo|Mutilva|Blas de Laserna|Isabel Garbayo",i]BB;
nwr["leisure"~"park|garden"]["name"]BB;nwr["amenity"~"school|music_school|college|community_centre"]["name"]BB;nwr["name"~"Portal de Francia|Puente de la Magdalena|Fosos|Vaguada|Larraina|Civivox|Agility|Singular",i]BB;);out tags center geom;'''.replace("BB",B)
for s in ["https://overpass-api.de/api/interpreter","https://overpass.private.coffee/api/interpreter","https://maps.mail.ru/osm/tools/overpass/api/interpreter"]:
    if guarda("osm.json",s,urllib.parse.urlencode({"data":Q}).encode()): break
