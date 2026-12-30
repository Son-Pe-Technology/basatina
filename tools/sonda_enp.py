import re,os,subprocess,urllib.request,time,html
os.makedirs('sonda/ema',exist_ok=True);UA={'User-Agent':'Mozilla/5.0 (BasatiNA; https://basatina.es)'}
def g(u):
    e=''
    for i in range(3):
        try:return urllib.request.urlopen(urllib.request.Request(u,headers=UA),timeout=40).read()
        except Exception as x:e=str(x);time.sleep(4)
    log.append(u+' '+e);return b''
log=[]
P={'manzanilla':'matricariae-flos','tomillo':'thymi-herba','romero':'rosmarini-folium','lavanda':'lavandulae-flos','salvia':'salviae-officinalis-folium','malva':'malvae-sylvestris-flos','malva2':'malvae-folium','ortiga':'urticae-herba','ortiga2':'urticae-folium','sauco':'sambuci-flos','tilo':'tiliae-flos','espino':'crataegi-folium-cum-flore','hiperico':'hyperici-herba','milenrama':'millefolii-herba','llanten':'plantaginis-lanceolatae-folium','cola':'equiseti-herba','diente':'taraxaci-radix-cum-herba','diente2':'taraxaci-folium','hinojo':'foeniculi-amari-fructus','arnica':'arnicae-flos','gordolobo':'verbasci-flos','melisa':'melissae-folium','valeriana':'valerianae-radix','gayuba':'uvae-ursi-folium','genciana':'gentianae-radix'}
for k,s in P.items():
    b=g('https://www.ema.europa.eu/en/medicines/herbal/'+s).decode('utf-8','ignore');time.sleep(1)
    L=[x for x in dict.fromkeys(re.findall(r'href="([^"]+?\.pdf)"',b)) if 'monograph' in x.lower() and '/en/' in x and 'draft' not in x.lower() and 'comments' not in x.lower()]
    log.append(k+' '+str(len(b))+' '+str(L[:5]))
    for i,u in enumerate(L[:2]):
        u=u if u.startswith('http') else 'https://www.ema.europa.eu'+u
        d=g(u)
        if d[:4]!=b'%PDF':continue
        open('/tmp/x.pdf','wb').write(d);subprocess.run(['pdftotext','-layout','/tmp/x.pdf','/tmp/x.txt']);t=open('/tmp/x.txt',errors='ignore').read()
        open(f'sonda/ema/{k}_{i}.txt','w').write(u+'\n'+t[:60000])
open('sonda/ema/log.txt','w').write('\n'.join(log))
