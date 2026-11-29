#!/usr/bin/env python3
"""
🔎 Analiza los colores de las últimas imágenes de radar guardadas (29 nov. 2026).
Para saber qué colores usa cada radar (y así traducirlos a intensidad de lluvia) y dónde cae la lluvia
dentro de la imagen. No cambia nada: solo lee y escribe un resumen en pantalla.
"""
import glob, os
from collections import Counter
from PIL import Image

def ultima(patron):
    fs = sorted(glob.glob(patron, recursive=True))
    return fs[-1] if fs else None

def analiza(nombre, ruta):
    print("=" * 60)
    if not ruta:
        print(f"{nombre}: no hay imágenes"); return
    img = Image.open(ruta).convert("RGBA")
    w, h = img.size
    c = Counter(img.getdata())
    print(f"{nombre}: {os.path.relpath(ruta, '/datos/radar')}  ({w}x{h}, {len(c)} colores distintos)")
    for (r, g, b, a), n in c.most_common(40):
        gris = abs(r - g) < 12 and abs(g - b) < 12
        print(f"  #{r:02x}{g:02x}{b:02x} alfa={a:3d}  {n:7d} px  {'(gris/negro/blanco)' if gris else ''}")
    caja = img.getchannel("A").getbbox()
    print(f"  zona no transparente: {caja}")

analiza("AEMET Zaragoza", ultima("/datos/radar/za/**/*.gif"))
analiza("AEMET ss", ultima("/datos/radar/ss/**/*.gif"))
analiza("Kapildui intensidad", ultima("/datos/radar/kapildui/intensity/**/*.png"))
analiza("Kapildui acumulada", ultima("/datos/radar/kapildui/last_accumulated/**/*.png"))
