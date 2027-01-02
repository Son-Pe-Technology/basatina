from PIL import Image, ImageDraw, ImageFont, ImageFilter
import sys
U='/mnt/user-data/uploads/'
MF='/usr/share/fonts/truetype/google-fonts/ofl/montserrat/Montserrat[wght].ttf'
def font(size,w):
    f=ImageFont.truetype(MF,size)
    try: f.set_variation_by_axes([w])
    except Exception as e: print(e)
    return f
items=[
('1-inicio','703bd907-image.jpg','Toda Navarra,','de un vistazo','El tiempo, los titulares y el mapa'),
('2-rios','6b58c0e8-image.jpg','El río,','ahora','Caudal, previsión y mapa de cada río'),
('3-carreteras','4567818a-image.jpg','Carreteras','al momento','Cortes, obras, nieve y tráfico'),
('4-rutas','a1dc23d6-image.jpg','Rutas','con GPS','Mapa topográfico, 3D y sin cobertura'),
('5-tiempo','81f9e3b0-image.jpg','El tiempo,','hora a hora','Y la previsión oficial de AEMET'),
('6-satelite','6a89f33b-image.jpg','Las nubes,','desde el satélite','Meteosat, cada 10 minutos'),
('7-reyno','950a8759-image.jpg','Historia','de un Reyno','La historia de Navarra, tomo a tomo'),
('9-localidades','fabc2aaa-image.jpg','945 localidades','de Navarra','Datos, historia y fotos de cada una'),
('8-noticias','ca62a81c-image.jpg','Lo que pasa','en Navarra','Noticias propias, cada día'),
]
W,H=1080,1920
# fondo degradado diagonal verde -> azul (como el gráfico destacado)
g1=(62,122,55); g2=(20,104,160)
grad=Image.new('RGB',(W,H))
px=grad.load()
for y in range(H):
    for x in range(0,W):
        t=min(1,max(0,(x*0.6+y*0.4)/(W*0.6+H*0.4)))
        px[x,y]=tuple(int(a+(b-a)*t) for a,b in zip(g1,g2))
F1=font(92,800); F2=font(40,500)
CROP={'2-rios':(350,1910),'9-localidades':(280,1870)};CW=880; TOP=500; SRC_H=1620
for name,fn,l1,l2,sub in items:
    im=grad.copy(); d=ImageDraw.Draw(im)
    d.text((W//2,120),l1,font=F1,fill='white',anchor='mt')
    d.text((W//2,225),l2,font=F1,fill=(255,190,165),anchor='mt')
    d.text((W//2,365),sub,font=F2,fill=(235,245,240),anchor='mt')
    s=Image.open(U+fn).convert('RGB')
    sc=CW/s.width
    y0,y1=CROP.get(name,(0,min(SRC_H,s.height)));s=s.crop((0,y0,s.width,y1)).resize((CW,int((y1-y0)*sc)),Image.LANCZOS)
    ch=s.height; x0=(W-CW)//2
    # sombra
    sh=Image.new('L',(W,H),0); ImageDraw.Draw(sh).rounded_rectangle((x0,TOP+18,x0+CW,TOP+18+ch),48,fill=110)
    sh=sh.filter(ImageFilter.GaussianBlur(28))
    im.paste((10,30,40),(0,0),sh)
    # máscara redondeada suavizada
    k=4; m=Image.new('L',(CW*k,ch*k),0); ImageDraw.Draw(m).rounded_rectangle((0,0,CW*k-1,ch*k-1),48*k,fill=255)
    m=m.resize((CW,ch),Image.LANCZOS)
    im.paste(s,(x0,TOP),m)
    im.save(f'/home/claude/capturas/{name}.png')
    print(name,ch)
