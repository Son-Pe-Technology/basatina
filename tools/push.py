"""
📲 Avisos push de BasatiNA (21 nov. 2026) — Firebase Cloud Messaging (API HTTP v1), por TEMAS.

  Mandar un aviso a mano (lo usa .github/workflows/push.yml):
      python3 tools/push.py --tema avisos --titulo "…" --texto "…" [--tab agenda] [--prueba]
  Desde otro robot (tools/noticias.py): from push import enviar; enviar('desaparecidos', titulo, texto, 'desaparecidos')

Por qué temas: el móvil se apunta a «desaparecidos» o «avisos» desde Ajustes, y Firebase entrega el aviso.
NO guardamos tokens ni ningún identificador de los móviles.

Necesita el secreto de GitHub FIREBASE_SA (la clave de la cuenta de servicio de Firebase, la misma que usa
tools/cuentas_limpieza.py). Sin el secreto no hace nada (y no falla).
Los temas deben ser iguales que PushService.TEMAS (Java) y PU_T (web/push.js).
Con --prueba (o PUSH_PRUEBA=1) se manda al tema «<tema>-prueba»: así se puede probar sin molestar a nadie.
"""
import json, os, sys, time, urllib.request

PROYECTO = "basatina-9a8b5"
TEMAS = ("desaparecidos", "avisos", "admin")   # admin: solo Pedro y Sonia (tools/admin_pendientes.py)


def _token(sa):
    from google.oauth2 import service_account
    import google.auth.transport.requests
    c = service_account.Credentials.from_service_account_info(sa, scopes=["https://www.googleapis.com/auth/firebase.messaging"])
    c.refresh(google.auth.transport.requests.Request())
    return c.token


def _cola_iphone(sa, tema, titulo, texto, tab):
    """26 dic. 2026: los iPhone no entienden de temas de Firebase. Se deja el aviso en Firestore («cola_push») y el
    servidor de casa (raspberry/avisos/avisos_iphone.py) se lo manda a los apuntados. Si falla, no pasa nada con Android."""
    try:
        from google.oauth2 import service_account
        import google.auth.transport.requests
        c = service_account.Credentials.from_service_account_info(sa, scopes=["https://www.googleapis.com/auth/datastore"])
        c.refresh(google.auth.transport.requests.Request())
        S = lambda v: {"stringValue": v}
        f = {"tema": S(tema), "titulo": S(titulo), "texto": S(texto), "tab": S(tab or ""), "t": {"integerValue": str(int(time.time() * 1000))}}
        r = urllib.request.Request("https://firestore.googleapis.com/v1/projects/%s/databases/(default)/documents/cola_push" % PROYECTO,
                                   data=json.dumps({"fields": f}).encode(), method="POST",
                                   headers={"Authorization": "Bearer " + c.token, "Content-Type": "application/json"})
        urllib.request.urlopen(r, timeout=30).read()
        print("Aviso dejado también para los iPhone.")
    except Exception as e:
        print("No se pudo dejar el aviso para los iPhone:", e)


def enviar(tema, titulo, texto, tab="", prueba=None, horas=6):
    """Manda un aviso a todos los móviles apuntados a `tema`. Devuelve True si Firebase lo aceptó."""
    if tema not in TEMAS:
        print("Tema desconocido:", tema); return False
    sa = os.environ.get("FIREBASE_SA")
    if not sa:
        print("Sin el secreto FIREBASE_SA: no se manda el aviso push."); return False
    if prueba is None:
        prueba = os.environ.get("PUSH_PRUEBA") == "1"
    destino = tema + ("-prueba" if prueba else "")
    titulo, texto = (titulo or "BasatiNA")[:110], (texto or "")[:400]
    msg = {"message": {
        "topic": destino,
        # solo datos: el móvil (PushService) pinta el aviso con su canal y abre la pantalla `tab`
        "data": {"tema": tema, "titulo": titulo, "texto": texto, "tab": tab or ""},
        "android": {"priority": "high", "ttl": "%ds" % (horas * 3600)},   # si el móvil está apagado o sin cobertura, se entrega durante estas horas (6)
    }}
    try:
        tok = _token(json.loads(sa))
        r = urllib.request.Request("https://fcm.googleapis.com/v1/projects/%s/messages:send" % PROYECTO,
                                   data=json.dumps(msg).encode(), method="POST",
                                   headers={"Authorization": "Bearer " + tok, "Content-Type": "application/json"})
        with urllib.request.urlopen(r, timeout=30) as f:
            print("Aviso enviado a «%s»: %s" % (destino, json.loads(f.read()).get("name", "")))
        if not prueba and tema != "admin":
            _cola_iphone(json.loads(sa), tema, titulo, texto, tab)
        return True
    except Exception as e:
        cuerpo = getattr(e, "read", lambda: b"")()
        print("No se pudo mandar el aviso:", e, cuerpo[:300])
        return False


if __name__ == "__main__":
    import argparse
    a = argparse.ArgumentParser()
    a.add_argument("--tema", default="avisos", choices=TEMAS)
    a.add_argument("--titulo", required=True)
    a.add_argument("--texto", default="")
    a.add_argument("--tab", default="")
    a.add_argument("--prueba", action="store_true")
    o = a.parse_args()
    ok = enviar(o.tema, o.titulo, o.texto, o.tab, prueba=o.prueba or None)
    sys.exit(0 if ok else 1)
