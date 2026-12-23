import json,os,time,urllib.parse,urllib.request,re,html
UA={"User-Agent":"BasatiNA/1.0 (https://basatina.es; participa@basatina.es)"}
g=lambda u:urllib.request.urlopen(urllib.request.Request(u,headers=UA),timeout=60).read()
api=lambda **k:json.loads(g("https://commons.wikimedia.org/w/api.php?"+urllib.parse.urlencode(dict(k,action="query",format="json",prop="imageinfo",iiprop="url|size|extmetadata|mime",iiurlwidth=1000))))
P={}
for k in (dict(generator="categorymembers",gcmtitle="Category:Olentzero",gcmtype="file",gcmlimit=50),dict(generator="search",gsrsearch="Olentzero filetype:bitmap",gsrnamespace=6,gsrlimit=40),dict(generator="search",gsrsearch="Olentzero Navarra OR Iruña OR Pamplona",gsrnamespace=6,gsrlimit=30)):
    try:
        for p in (api(**k).get("query") or {}).get("pages",{}).values(): P[p["title"]]=p
    except Exception as e: print(e)
    time.sleep(1)
os.makedirs("ens",exist_ok=True);R=[]
c=lambda s:re.sub(r"\s+"," ",html.unescape(re.sub("<[^>]+>","",s or ""))).strip()
for n,(t,p) in enumerate(P.items()):
    i=(p.get("imageinfo") or [{}])[0];m=i.get("extmetadata",{})
    if not i.get("mime","").startswith("image/"):continue
    v=lambda k:c((m.get(k) or {}).get("value"))
    R.append(dict(n=n,t=t,w=i.get("width"),h=i.get("height"),l=v("LicenseShortName"),a=v("Artist"),d=v("ImageDescription")[:200],f=v("DateTimeOriginal"),u=i.get("descriptionurl")))
    try: open("ens/%02d.jpg"%n,"wb").write(g(i.get("thumburl") or i["url"]))
    except Exception as e: print(t,e)
    time.sleep(.6)
json.dump(R,open("ens/r.json","w"),ensure_ascii=False,indent=1)
