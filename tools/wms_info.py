"""Prueba (8 dic. 2026): bajar alturas (Terrarium z9) y el mapa base del IGN para probar el relieve del Inicio."""
import os, urllib.request
UA = {"User-Agent": "BasatiNA/5 (+https://github.com/Son-Pe-Technology/basatina)"}
os.makedirs("tools/dem", exist_ok=True); out = []
for X in range(252, 256):
    for Y in range(185, 189):
        u = f"https://s3.amazonaws.com/elevation-tiles-prod/terrarium/9/{X}/{Y}.png"
        try:
            b = urllib.request.urlopen(urllib.request.Request(u, headers=UA), timeout=60).read()
            open(f"tools/dem/{X}_{Y}.png", "wb").write(b); out.append(f"{X}/{Y}: {len(b)}")
        except Exception as e: out.append(f"{X}/{Y}: fallo {e}")
u = "https://www.ign.es/wms-inspire/ign-base?SERVICE=WMS&VERSION=1.3.0&REQUEST=GetMap&LAYERS=IGNBaseTodo&STYLES=&CRS=EPSG:4326&BBOX=41.88,-2.55,43.47,-0.70&WIDTH=900&HEIGHT=960&FORMAT=image/jpeg"
b = urllib.request.urlopen(urllib.request.Request(u, headers=UA), timeout=90).read(); open("tools/dem/base.jpg", "wb").write(b)
open("tools/wms_info.txt", "w").write("\n".join(out)); print("\n".join(out))
