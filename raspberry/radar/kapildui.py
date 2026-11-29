#!/usr/bin/env python3
"""
📡 Radar de Kapildui (Euskalmet) para BasatiNA, 29 nov. 2026. Lo lanza radar.py en cada vuelta (cada 10 min).

Lo que da Euskalmet (API «Radar → Precipitation Reports»), probado el 29 nov. 2026:
  /euskalmet/radar/reports/precipitationReport/<informe>/for/AAAA/MM/DD
  - informe «intensity»: intensidad de lluvia (mm/h) cada 10 minutos
  - informe «last_accumulated»: lluvia de la última hora, ajustada con los pluviómetros de Euskalmet
  - («long_range» venía sin imágenes ese día; no se usa)
  Cada respuesta es el DÍA ENTERO: 144 huecos de 10 minutos («range») con su imagen PNG en Base64
  («activityMapContent»), de 800 × 800 píxeles y fondo transparente (unos 250 m por píxel en 100 km de radio).

Para no descargar el día entero cada 10 minutos (hasta varios MB cada vez):
  - si en la última imagen de intensidad hay lluvia → se pide cada 10 minutos
  - si no llueve → cada hora (no se pierde nada: la respuesta trae el día completo, solo llega más tarde)
  - al pasar la medianoche se pide una vez más el día anterior, para coger los últimos huecos
  - solo se guardan los huecos nuevos

Firma: un pase JWT (RS256) con la clave privada de ~/.euskalmet (aud «met01.apikey», version «1.0.0»,
loginId = huella de la clave), que caduca en 10 minutos.

Dónde queda: /datos/radar/kapildui/<informe>/AAAA/MM/DD/<informe>_AAAAMMDD_HHMM.png
  (la hora es la de inicio del hueco, tal como la da Euskalmet; pendiente de confirmar si es UTC u hora española)
"""
import base64, datetime, json, os, re, time, urllib.request, urllib.error

CARPETA_CLAVES = os.path.expanduser("~/.euskalmet")
DESTINO = "/datos/radar/kapildui"
ESTADO = os.path.join(DESTINO, ".estado.json")
BASE = "https://api.euskadi.eus"
INFORMES = ["intensity", "last_accumulated"]
CADA_SI_LLUEVE = 10 * 60      # segundos
CADA_SI_NO = 60 * 60


def pase():
    import jwt   # paquete python3-jwt
    privada = open(os.path.join(CARPETA_CLAVES, "privateKey.pem")).read()
    huella = open(os.path.join(CARPETA_CLAVES, "fingerPrint.txt")).read().strip()
    ahora = int(time.time())
    return jwt.encode({"aud": "met01.apikey", "iss": "BasatiNA", "version": "1.0.0",
                       "iat": ahora, "exp": ahora + 600, "loginId": huella}, privada, algorithm="RS256")


def pide(ruta, token):
    req = urllib.request.Request(BASE + ruta, headers={"Authorization": "Bearer " + token,
                                                       "User-Agent": "BasatiNA-radar/1.0"})
    with urllib.request.urlopen(req, timeout=120) as r:
        return json.loads(r.read().decode("utf-8", "replace"))


def hay_lluvia(png):
    """¿Algún píxel no transparente? (fondo transparente = sin lluvia). Si no está Pillow, se supone que sí."""
    try:
        from PIL import Image
        import io
        img = Image.open(io.BytesIO(png)).convert("RGBA")
        return img.getchannel("A").getbbox() is not None   # getbbox: None si todo es transparente
    except ImportError:
        return True


def guarda_dia(informe, dia, token, apunta):
    """Pide un día de un informe y guarda los huecos que aún no tenemos. Devuelve (nuevos, png_más_reciente)."""
    datos = pide(f"/euskalmet/radar/reports/precipitationReport/{informe}/for/{dia:%Y/%m/%d}", token)
    huecos = (datos.get("activityAreaReportMapCollection") or {}).get("set") or []
    carpeta = os.path.join(DESTINO, informe, f"{dia:%Y/%m/%d}")
    nuevos, ultimo = 0, (None, None)
    for h in huecos:
        contenido = h.get("activityMapContent")
        m = re.search(r"\[(\d\d):(\d\d)", h.get("range", ""))   # «LocalTime:[08:50:00:000..09:00:00:000)»
        if not contenido or not m:
            continue
        hhmm = m.group(1) + m.group(2)
        if ultimo[0] is None or hhmm > ultimo[0]:
            ultimo = (hhmm, contenido)
        nombre = os.path.join(carpeta, f"{informe}_{dia:%Y%m%d}_{hhmm}.png")
        if os.path.exists(nombre):
            continue
        os.makedirs(carpeta, exist_ok=True)
        with open(nombre + ".tmp", "wb") as f:
            f.write(base64.b64decode(contenido.split(",")[-1] + "==="))
        os.replace(nombre + ".tmp", nombre)
        nuevos += 1
    png = base64.b64decode(ultimo[1].split(",")[-1] + "===") if ultimo[1] else None
    return nuevos, png, ultimo[0]


def vuelta(apunta):
    if not os.path.exists(os.path.join(CARPETA_CLAVES, "privateKey.pem")):
        return   # sin claves de Euskalmet no se hace nada (AEMET sigue funcionando)
    os.makedirs(DESTINO, exist_ok=True)
    try:
        estado = json.load(open(ESTADO))
    except (OSError, ValueError):
        estado = {}
    ahora = time.time()
    espera = CADA_SI_LLUEVE if estado.get("llueve", True) else CADA_SI_NO
    if ahora - estado.get("ultima", 0) < espera - 30:   # 30 s de margen por si el temporizador se adelanta
        return
    token = pase()
    hoy = datetime.datetime.now(datetime.timezone.utc).date()
    dias = [hoy]
    if estado.get("dia") and estado["dia"] != hoy.isoformat():
        dias.insert(0, datetime.date.fromisoformat(estado["dia"]))   # recién pasada la medianoche: rematar el día anterior
    llueve = estado.get("llueve", True)
    for informe in INFORMES:
        for dia in dias:
            try:
                nuevos, png, hora = guarda_dia(informe, dia, token, apunta)
                apunta(f"kapildui {informe} {dia}: {nuevos} nuevas (la más reciente, {hora})")
                if informe == "intensity" and dia == hoy and png:
                    llueve = hay_lluvia(png)
            except urllib.error.HTTPError as e:
                apunta(f"kapildui {informe} {dia}: Euskalmet contesta {e.code}")
            except Exception as e:
                apunta(f"kapildui {informe} {dia}: error {type(e).__name__}: {e}")
            time.sleep(2)
    json.dump({"ultima": ahora, "llueve": llueve, "dia": hoy.isoformat()}, open(ESTADO, "w"))
    apunta(f"kapildui: {'llueve → próxima en 10 min' if llueve else 'no llueve → próxima en 1 hora'}")
