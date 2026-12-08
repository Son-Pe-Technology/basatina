"""Prueba (8 dic. 2026): capas de relieve sombreado del IGN para el mapa del Inicio."""
import re, urllib.request
UA = {"User-Agent": "BasatiNA/5 (+https://github.com/Son-Pe-Technology/basatina)"}
out = []
CAPS = ["https://www.ign.es/wms-inspire/mdt?SERVICE=WMS&REQUEST=GetCapabilities&VERSION=1.3.0",
        "https://servicios.idee.es/wms-inspire/mdt?SERVICE=WMS&REQUEST=GetCapabilities&VERSION=1.3.0",
        "https://www.ign.es/wms-inspire/ign-base?SERVICE=WMS&REQUEST=GetCapabilities&VERSION=1.3.0",
        "https://www.ign.es/wms-inspire/mapa-raster?SERVICE=WMS&REQUEST=GetCapabilities&VERSION=1.3.0"]
for u in CAPS:
    try:
        x = urllib.request.urlopen(urllib.request.Request(u, headers=UA), timeout=90).read().decode("utf-8", "replace")
        out.append("== " + u.split("?")[0])
        for m in re.finditer(r"<Layer[^>]*>\s*<Name>([^<]+)</Name>\s*<Title>([^<]*)</Title>", x):
            out.append(f"   {m.group(1)}  ·  {m.group(2)}")
        for m in re.finditer(r"<Style>\s*<Name>([^<]+)</Name>\s*<Title>([^<]*)</Title>", x):
            out.append(f"   estilo: {m.group(1)}  ·  {m.group(2)}")
    except Exception as e:
        out.append(f"== {u.split('?')[0]}: fallo {e}")
B = "41.88,-2.55,43.47,-0.70"
PRU = {"ign_mdt_sombra": "https://www.ign.es/wms-inspire/mdt?SERVICE=WMS&VERSION=1.3.0&REQUEST=GetMap&LAYERS=EL.GridCoverage&STYLES=&CRS=EPSG:4326&BBOX=" + B + "&WIDTH=600&HEIGHT=640&FORMAT=image/png",
       "idee_mdt": "https://servicios.idee.es/wms-inspire/mdt?SERVICE=WMS&VERSION=1.3.0&REQUEST=GetMap&LAYERS=EL.GridCoverage&STYLES=&CRS=EPSG:4326&BBOX=" + B + "&WIDTH=600&HEIGHT=640&FORMAT=image/png",
       "idee_relieve": "https://servicios.idee.es/wms-inspire/mdt?SERVICE=WMS&VERSION=1.3.0&REQUEST=GetMap&LAYERS=Relieve&STYLES=&CRS=EPSG:4326&BBOX=" + B + "&WIDTH=600&HEIGHT=640&FORMAT=image/png",
       "ign_base": "https://www.ign.es/wms-inspire/ign-base?SERVICE=WMS&VERSION=1.3.0&REQUEST=GetMap&LAYERS=IGNBaseTodo&STYLES=&CRS=EPSG:4326&BBOX=" + B + "&WIDTH=600&HEIGHT=640&FORMAT=image/png"}
for k, u in PRU.items():
    try:
        r = urllib.request.urlopen(urllib.request.Request(u, headers=UA), timeout=90); b = r.read()
        open(f"tools/prueba_{k}.png", "wb").write(b); out.append(f"{k}: {r.headers.get('Content-Type')} {len(b)} bytes")
    except Exception as e:
        out.append(f"{k}: fallo {e}")
open("tools/wms_info.txt", "w", encoding="utf-8").write("\n".join(out))
print("\n".join(out[:20]))
