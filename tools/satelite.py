#!/usr/bin/env python3
"""
🛰️ Navarra desde el Sentinel-2 (Copernicus Data Space Ecosystem) — robot `satelite.yml`, una vez al día.

Qué hace:
  1. Pregunta al catálogo de Copernicus si hay alguna pasada nueva del Sentinel-2 sobre Navarra desde la última vez
     (si no la hay, no gasta nada y no publica).
  2. Pide 2 imágenes de Navarra entera (~130 m por punto): «color real» y «verdor» (índice NDVI), con lo más limpio
     de nubes de los últimos 20 días (mosaico «leastCC»).
  3. Para cada embalse de EMB: una foto a 10 m y una máscara de agua (agua / tierra / nube) para calcular los km² de
     agua que se ven. Se guarda el histórico (los últimos 120 datos) para ver si sube o baja.
  4. Lo deja todo en la carpeta pub/ (satelite.json + las imágenes) y el workflow lo publica en la rama «satelite».

Claves (secretos de GitHub): CDSE_CLIENT_ID y CDSE_CLIENT_SECRET (cliente OAuth del panel de Sentinel Hub de
Copernicus Data Space). Sin ellas, el robot no hace nada y lo dice.

Coste: unas 60 «unidades de proceso» por pasada nueva (la cuenta gratuita da 10.000 al mes). Solo se pide si hay
pasada nueva, así que al mes son ~600–1.000.

Licencia: «Contiene datos modificados de Copernicus Sentinel [año], procesados por BasatiNA».
"""
import datetime as dt
import io
import json
import os
import sys
import time

import requests
from PIL import Image

TOKEN_URL = "https://identity.dataspace.copernicus.eu/auth/realms/CDSE/protocol/openid-connect/token"
PROCESS_URL = "https://sh.dataspace.copernicus.eu/api/v1/process"
CATALOG_URL = "https://sh.dataspace.copernicus.eu/api/v1/catalog/1.0.0/search"

# Navarra (igual que NB en web/index.html): sur, oeste, norte, este
NB = {"s": 41.88, "w": -2.55, "n": 43.47, "e": -0.70}
ANCHO_NAVARRA = 1200          # puntos de ancho de la imagen de Navarra (~130 m por punto)
DIAS_MOSAICO = 20             # días hacia atrás para buscar lo más limpio de nubes
DIAS_EMBALSE = 15
ESPERAS = [30, 90, 240]       # segundos entre intentos si Copernicus falla al entrar o al pedir el catálogo

# 8 dic. 2026: Eugi y Alloz recolocados con las coordenadas de sus presas (inventario del MITECO).
# Mairaga quitado (Pedro): es muy pequeño y entre montes, y en invierno las sombras falseaban el dato.
# Embalses: id, nombre, recuadro (sur, oeste, norte, este). Si un recuadro no cuadra, se cambia aquí.
EMB = [
    ["itoiz", "Itoiz", [42.78, -1.42, 42.90, -1.28]],
    ["yesa", "Yesa", [42.58, -1.21, 42.67, -0.98]],
    ["eugi", "Eugi", [42.96, -1.545, 43.00, -1.49]],
    ["alloz", "Alloz", [42.692, -1.986, 42.752, -1.916]],
]

OUT = "pub"
PREV = "prev"   # rama «satelite» de la vez anterior (la baja el workflow)

EV_COLOR = """//VERSION=3
function setup(){return{input:["B02","B03","B04"],output:{bands:3}};}
function f(x){return Math.pow(Math.min(1,Math.max(0,x*2.6)),0.85);}
function evaluatePixel(s){return [f(s.B04),f(s.B03),f(s.B02)];}
"""

# verdor: NDVI con colores; agua en azul y nubes en gris claro (SCL = clasificación de la escena del Sentinel-2)
EV_VERDOR = """//VERSION=3
function setup(){return{input:["B04","B08","SCL"],output:{bands:3}};}
function evaluatePixel(s){
  if(s.SCL==3||s.SCL==8||s.SCL==9||s.SCL==10)return [0.86,0.86,0.86];
  if(s.SCL==6)return [0.25,0.45,0.80];
  if(s.SCL==11)return [0.95,0.97,1.0];
  var n=(s.B08-s.B04)/(s.B08+s.B04+1e-6);
  return colorBlend(n,[0.0,0.15,0.3,0.45,0.6,0.75],
    [[0.80,0.74,0.62],[0.88,0.82,0.52],[0.72,0.84,0.42],[0.42,0.70,0.28],[0.20,0.52,0.16],[0.06,0.34,0.08]]);
}
"""

# máscara de agua: 1 = agua, 0 = tierra, 2 = nube, sombra o sin dato
EV_AGUA = """//VERSION=3
function setup(){return{input:["B03","B08","SCL","dataMask"],output:{bands:1,sampleType:"UINT8"}};}
function evaluatePixel(s){
  if(!s.dataMask)return [2];
  if(s.SCL==3||s.SCL==8||s.SCL==9||s.SCL==10)return [2];
  var w=(s.B03-s.B08)/(s.B03+s.B08+1e-6);
  return [(s.SCL==6||w>0.1)?1:0];
}
"""


def log(*a):
    print(*a, flush=True)


def token():
    cid, sec = os.environ.get("CDSE_CLIENT_ID", "").strip(), os.environ.get("CDSE_CLIENT_SECRET", "").strip()
    if not cid or not sec:
        return None
    r = requests.post(TOKEN_URL, data={"grant_type": "client_credentials", "client_id": cid, "client_secret": sec}, timeout=60)
    r.raise_for_status()
    return r.json()["access_token"]


def catalogo(tk, b, desde, hasta, nubes=80):
    """Pasadas del Sentinel-2 L2A sobre el recuadro b (s,w,n,e) con menos de `nubes` % de nubes."""
    q = {"bbox": [b["w"], b["s"], b["e"], b["n"]], "datetime": desde + "T00:00:00Z/" + hasta + "T23:59:59Z",
         "collections": ["sentinel-2-l2a"], "limit": 100, "filter": "eo:cloud_cover < %d" % nubes, "filter-lang": "cql2-text",
         "fields": {"include": ["properties.datetime", "properties.eo:cloud_cover"], "exclude": ["assets", "links", "geometry", "bbox"]}}
    r = requests.post(CATALOG_URL, json=q, headers={"Authorization": "Bearer " + tk}, timeout=90)
    if r.status_code != 200:
        log("catálogo:", r.status_code, r.text[:300])
        r.raise_for_status()
    out = []
    for f in r.json().get("features", []):
        p = f.get("properties", {})
        out.append((p.get("datetime", "")[:19], round(p.get("eo:cloud_cover", 0))))
    return sorted(set(out))


def entrar_y_catalogo(b, desde, hasta):
    """Entra en Copernicus y pide las pasadas, con reintentos: a veces falla un rato y luego va bien
    (29 dic. 2026: dio 403 «Invalid or expired account» con la cuenta en regla). Pide una llave nueva cada vez.
    Devuelve (llave, pasadas), o (None, []) si faltan los secretos."""
    for i, espera in enumerate(ESPERAS + [None], 1):
        try:
            tk = token()
            return (tk, catalogo(tk, b, desde, hasta)) if tk else (None, [])
        except requests.RequestException as ex:
            if espera is None:
                raise
            log("intento %d fallido (%s): se prueba otra vez en %d s" % (i, ex, espera))
            time.sleep(espera)


def alto_para(b, ancho):
    import math
    k = math.cos(math.radians((b["s"] + b["n"]) / 2))
    return max(1, round(ancho * (b["n"] - b["s"]) / ((b["e"] - b["w"]) * k)))


def proceso(tk, b, ev, ancho, alto, desde, hasta, fmt, nubes=70):
    body = {
        "input": {"bounds": {"bbox": [b["w"], b["s"], b["e"], b["n"]], "properties": {"crs": "http://www.opengis.net/def/crs/EPSG/0/4326"}},
                  "data": [{"type": "sentinel-2-l2a", "dataFilter": {"timeRange": {"from": desde + "T00:00:00Z", "to": hasta + "T23:59:59Z"},
                                                                     "maxCloudCoverage": nubes, "mosaickingOrder": "leastCC"}}]},
        "output": {"width": ancho, "height": alto, "responses": [{"identifier": "default", "format": fmt}]},
        "evalscript": ev,
    }
    for intento in range(3):
        r = requests.post(PROCESS_URL, json=body, headers={"Authorization": "Bearer " + tk}, timeout=180)
        if r.status_code == 200:
            log("  PU gastadas:", r.headers.get("x-processingunits-spent", "?"))
            return r.content
        log("  proceso:", r.status_code, r.text[:300])
        if r.status_code in (403, 429, 500, 502, 503, 504):
            time.sleep(20 * (intento + 1))
            continue
        r.raise_for_status()
    raise RuntimeError("Copernicus no responde")


def guarda_jpg(datos, nombre, calidad=82):
    im = Image.open(io.BytesIO(datos)).convert("RGB")
    im.save(os.path.join(OUT, nombre), "JPEG", quality=calidad, optimize=True, progressive=True)
    return im.size


def main():
    os.makedirs(OUT, exist_ok=True)
    prev = {}
    try:
        with open(os.path.join(PREV, "satelite.json"), encoding="utf-8") as f:
            prev = json.load(f)
    except Exception:
        pass

    hoy = dt.date.today()
    desde = (hoy - dt.timedelta(days=DIAS_MOSAICO)).isoformat()
    hasta = hoy.isoformat()
    tk, pasadas = entrar_y_catalogo(NB, desde, hasta)
    if not tk:
        log("Faltan los secretos CDSE_CLIENT_ID y CDSE_CLIENT_SECRET: no se hace nada.")
        return
    log("pasadas con menos del 80 % de nubes:", len(pasadas), pasadas[-6:])
    ultima = pasadas[-1][0] if pasadas else ""
    forzar = os.environ.get("FORZAR") == "1"
    if not forzar and prev.get("ultima") == ultima and os.path.exists(os.path.join(PREV, "s2-color.jpg")):
        log("Sin pasadas nuevas desde", ultima, "— no se publica nada.")
        return

    W = ANCHO_NAVARRA
    H = alto_para(NB, W)
    log("Navarra, color real", W, "x", H)
    guarda_jpg(proceso(tk, NB, EV_COLOR, W, H, desde, hasta, {"type": "image/jpeg", "quality": 90}), "s2-color.jpg")
    log("Navarra, verdor")
    guarda_jpg(proceso(tk, NB, EV_VERDOR, W, H, desde, hasta, {"type": "image/jpeg", "quality": 90}), "s2-verdor.jpg")

    # embalses
    import math
    hist = {k: v for k, v in prev.get("emb_hist", {}).items() if k in {e[0] for e in EMB}}
    emb_out = []
    d_emb = (hoy - dt.timedelta(days=DIAS_EMBALSE)).isoformat()
    for eid, nombre, (s, w, n, e) in EMB:
        b = {"s": s, "w": w, "n": n, "e": e}
        k = math.cos(math.radians((s + n) / 2))
        ancho_m = (e - w) * 111320 * k
        ancho = min(1400, max(200, round(ancho_m / 10)))
        alto = alto_para(b, ancho)
        log("Embalse", nombre, ancho, "x", alto)
        try:
            guarda_jpg(proceso(tk, b, EV_COLOR, ancho, alto, d_emb, hasta, {"type": "image/jpeg", "quality": 90}, nubes=60), "emb-%s.jpg" % eid)
            mask = Image.open(io.BytesIO(proceso(tk, b, EV_AGUA, ancho, alto, d_emb, hasta, {"type": "image/png"}, nubes=60)))
            px = list(mask.getdata())
            if px and isinstance(px[0], tuple):
                px = [p[0] for p in px]
            tot = len(px) or 1
            agua, nube = px.count(1), px.count(2)
            m2 = (ancho_m / ancho) * ((n - s) * 111320 / alto)
            km2 = round(agua * m2 / 1e6, 2)
            fiable = nube / tot < 0.08
            log("  agua %.2f km² · nubes %.1f %%" % (km2, 100 * nube / tot))
            h = [x for x in hist.get(eid, []) if x.get("f") != hasta]
            if fiable:
                h.append({"f": hasta, "km2": km2})
            hist[eid] = h[-120:]
            emb_out.append({"id": eid, "n": nombre, "b": [s, w, n, e], "km2": km2 if fiable else None,
                            "nubes": round(100 * nube / tot), "img": "emb-%s.jpg" % eid})
        except Exception as ex:
            log("  fallo con", nombre, ex)
            # se conserva lo anterior si lo había
            old = next((x for x in prev.get("emb", []) if x.get("id") == eid), None)
            if old and os.path.exists(os.path.join(PREV, old.get("img", ""))):
                import shutil
                shutil.copy(os.path.join(PREV, old["img"]), os.path.join(OUT, old["img"]))
                emb_out.append(old)

    limpias = [p for p in pasadas if p[1] < 40]
    salida = {
        "t": dt.datetime.utcnow().strftime("%Y-%m-%dT%H:%M:%SZ"),
        "ultima": ultima,
        "desde": desde, "hasta": hasta,
        "pasadas": [p[0][:10] for p in limpias][-12:],
        "nav": {"b": [NB["s"], NB["w"], NB["n"], NB["e"]], "color": "s2-color.jpg", "verdor": "s2-verdor.jpg", "w": W, "h": H},
        "emb": emb_out,
        "emb_hist": hist,
        "lic": "Contiene datos modificados de Copernicus Sentinel %d, procesados por BasatiNA" % hoy.year,
    }
    with open(os.path.join(OUT, "satelite.json"), "w", encoding="utf-8") as f:
        json.dump(salida, f, ensure_ascii=False, separators=(",", ":"))
    with open("cambio", "w") as f:
        f.write("pasada del " + (ultima[:10] or hasta))
    log("Listo.")


if __name__ == "__main__":
    try:
        main()
    except Exception as ex:
        log("ERROR:", ex)
        sys.exit(1)
