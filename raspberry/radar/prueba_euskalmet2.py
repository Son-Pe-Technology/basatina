#!/usr/bin/env python3
"""
🧪 Segunda prueba de Euskalmet (29 nov. 2026): ver cómo viene por dentro la respuesta del radar de Kapildui.

Pide los informes de precipitación de hoy (intensity, last_accumulated, long_range) y enseña su
«esqueleto»: qué campos trae, cuántos elementos, y los textos cortos (horas, nombres...). Los textos
muy largos (las imágenes en Base64) NO se enseñan: solo cuántos caracteres tienen y qué tipo de imagen son.
Además guarda la primera imagen de cada informe en /datos/radar/kapildui/prueba_<informe>.<ext> para verla.
"""
import base64, datetime, json, os, sys, time, urllib.request, urllib.error
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from prueba_euskalmet import pase, BASE

def tipo_imagen(b):
    if b[:8] == b"\x89PNG\r\n\x1a\n": return "png"
    if b[:3] == b"\xff\xd8\xff": return "jpg"
    if b[:6] in (b"GIF87a", b"GIF89a"): return "gif"
    return None

primera = {}
def esqueleto(x, nombre, sangria=0, informe=""):
    """Recorre la respuesta y la escribe resumida, con sangría según lo anidada que está."""
    p = "  " * sangria
    if isinstance(x, dict):
        print(f"{p}{nombre}: {{ {len(x)} campos }}")
        for k, v in list(x.items())[:25]:
            esqueleto(v, k, sangria + 1, informe)
    elif isinstance(x, list):
        print(f"{p}{nombre}: [ lista de {len(x)} ]")
        for i, v in enumerate(x[:2]):          # solo los dos primeros, para no llenar la pantalla
            esqueleto(v, f"[{i}]", sangria + 1, informe)
        if len(x) > 2:
            esqueleto(x[-1], f"[último={len(x)-1}]", sangria + 1, informe)
    elif isinstance(x, str) and len(x) > 200:
        ext = None
        try:
            datos = base64.b64decode(x.split(",")[-1][:4000] + "===")
            ext = tipo_imagen(datos)
        except Exception:
            pass
        print(f"{p}{nombre}: <texto largo de {len(x)} caracteres{', imagen ' + ext if ext else ''}>")
        if ext and informe not in primera:
            primera[informe] = (x, ext)
    else:
        print(f"{p}{nombre}: {x!r}")

if __name__ == "__main__":
    t = pase()
    hoy = datetime.datetime.now(datetime.timezone.utc)
    for informe in ["intensity", "last_accumulated", "long_range"]:
        ruta = f"/euskalmet/radar/reports/precipitationReport/{informe}/for/{hoy:%Y/%m/%d}"
        print("=" * 50 + f"\n{ruta}")
        req = urllib.request.Request(BASE + ruta, headers={"Authorization": "Bearer " + t, "User-Agent": "BasatiNA-prueba/1.0"})
        try:
            with urllib.request.urlopen(req, timeout=60) as r:
                print(f"200  tipo: {r.headers.get('Content-Type')}")
                esqueleto(json.loads(r.read().decode("utf-8", "replace")), "respuesta", 0, informe)
        except urllib.error.HTTPError as e:
            print(f"{e.code}")
        time.sleep(1)
    os.makedirs("/datos/radar/kapildui", exist_ok=True)
    for informe, (texto, ext) in primera.items():
        nombre = f"/datos/radar/kapildui/prueba_{informe}.{ext}"
        with open(nombre, "wb") as f:
            f.write(base64.b64decode(texto.split(",")[-1] + "==="))
        print(f"guardada {nombre}")
