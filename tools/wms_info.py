"""Prueba (8 dic. 2026): ¿las fotos aéreas antiguas de IDENA se pueden pedir en EPSG:3857 (el de los mapas de la app)?"""
import re, urllib.request
UA = {"User-Agent": "BasatiNA/5 (+https://github.com/Son-Pe-Technology/basatina)"}
out = []
x = urllib.request.urlopen(urllib.request.Request("https://idena.navarra.es/ogc/wms?SERVICE=WMS&REQUEST=GetCapabilities&VERSION=1.3.0", headers=UA), timeout=120).read().decode("utf-8", "replace")
crs = sorted(set(re.findall(r"<CRS>([^<]+)</CRS>", x)))
out.append("CRS: " + " ".join(crs[:40]))
# Zubiri, unos 1,5 km de lado, en EPSG:3857
x0, y0 = -169100, 5289700
for lay in ["ortofoto_2500_1929", "ortofoto_10000_1945", "ortofoto_10000_1957", "ortofoto_5000_1966", "ortofoto_5000_1982", "ortofoto_5000_2025"]:
    u = ("https://idena.navarra.es/ogc/wms?SERVICE=WMS&VERSION=1.3.0&REQUEST=GetMap&LAYERS=" + lay +
         f"&STYLES=&CRS=EPSG:3857&BBOX={x0},{y0},{x0+1500},{y0+1500}&WIDTH=512&HEIGHT=512&FORMAT=image/jpeg")
    try:
        r = urllib.request.urlopen(urllib.request.Request(u, headers=UA), timeout=60)
        b = r.read(); ct = r.headers.get("Content-Type")
        open(f"tools/prueba_{lay}.jpg", "wb").write(b)
        out.append(f"{lay}: {ct} {len(b)} bytes")
    except Exception as e:
        out.append(f"{lay}: fallo {e}")
open("tools/wms_info.txt", "w", encoding="utf-8").write("\n".join(out))
print("\n".join(out))
