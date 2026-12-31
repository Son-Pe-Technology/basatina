"""
⚠️ Avisos de AEMET en Navarra, al móvil (31 dic. 2026, lo pidió Pedro: «no están entrando las notificaciones de las borrascas»)

Mira los avisos oficiales de AEMET para Navarra (Meteoalarm, lo mismo que enseña El tiempo) y manda un push al tema «avisos»
(Ajustes → «Avisos importantes de BasatiNA»; a los iPhone les llega por la cola del servidor de casa).

  · UNA vez por aviso (tipo + zona). Solo se repite si sube de color. Si AEMET cambia las horas o lo alarga, no se repite.
  · Si salen varios a la vez, van juntos en una sola notificación.
  · De 23:00 a 7:00 (Madrid) solo se mandan los rojos; los demás, a partir de las 7:00 si siguen en pie.
  · Se avisa cuando faltan 36 horas o menos para que empiece, y no si le queda menos de media hora.
  · Lo ya avisado se guarda en Firestore (admin/push_aemet) ANTES de mandar: si algo falla, mejor un aviso de menos que
    300 móviles sonando cada 10 minutos.

Lo lanza .github/workflows/avisos-aemet.yml, detrás de admin-avisos.yml (que el despertador del HP lanza cada 10 minutos).
Uso:  python3 tools/avisos_aemet.py              de verdad
      python3 tools/avisos_aemet.py --ver        enseña lo que mandaría, sin mandar ni apuntar nada
Con PUSH_PRUEBA=1 va al tema «avisos-prueba» y no apunta nada.
"""
import datetime, json, os, re, sys, urllib.error, urllib.request
from zoneinfo import ZoneInfo

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from push import enviar

MAD = ZoneInfo("Europe/Madrid")
FEED = "https://feeds.meteoalarm.org/feeds/meteoalarm-legacy-atom-spain"
DOC = "https://firestore.googleapis.com/v1/projects/basatina-9a8b5/databases/(default)/documents/admin/push_aemet"
NIVEL = {"Moderate": 1, "Severe": 2, "Extreme": 3}
COLOR = {1: ("🟡", "amarillo"), 2: ("🟠", "naranja"), 3: ("🔴", "rojo")}
TIPOS = [(r"snow|ice", "nieve"), (r"thunder", "tormentas"), (r"flood", "inundaciones"), (r"rain", "lluvia"), (r"wind", "viento"),
         (r"fog", "niebla"), (r"high.?temp|heat", "calor"), (r"low.?temp|cold", "frío"), (r"avalanch", "aludes"), (r"fire", "incendios")]
DIAS = ["lunes", "martes", "miércoles", "jueves", "viernes", "sábado", "domingo"]
H = 3600
SILENCIO = (23, 7)
ANTES = 36 * H        # con cuánta antelación se avisa
QUEDA = H // 2        # si le queda menos, ya no
EPISODIO = 12 * H     # el mismo tipo y zona con menos de 12 h de hueco es el mismo aviso


def lee_feed(t):
    """[{tipo, zona, niv, ini, fin}] de Navarra. Junta los tramos seguidos (AEMET parte los avisos por días)."""
    if "<feed" not in t:
        raise ValueError("Meteoalarm no ha devuelto la lista de avisos")
    def g(e, tag):
        m = re.search(r"<(?:cap:)?" + tag + r"[^>]*>([\s\S]*?)</(?:cap:)?" + tag + ">", e, re.I)
        return re.sub(r"<!\[CDATA\[|\]\]>", "", m.group(1)).strip() if m else ""
    L = []
    for e in re.findall(r"<entry[\s\S]*?</entry>", t, re.I):
        zona, niv = g(e, "areaDesc"), NIVEL.get(g(e, "severity"))
        if not niv or not re.search("navarr", zona, re.I) or g(e, "status") not in ("", "Actual") or g(e, "message_type") == "Cancel":
            continue
        try:
            ini = datetime.datetime.fromisoformat(g(e, "onset") or g(e, "effective")).timestamp()
            fin = datetime.datetime.fromisoformat(g(e, "expires")).timestamp()
        except ValueError:
            continue
        ev = (g(e, "event") or g(e, "title")).lower()
        tipo = next((n for r, n in TIPOS if re.search(r, ev)), None)
        if tipo is None:
            print("Tipo de aviso desconocido:", ev); tipo = "fenómeno adverso"
        L.append({"tipo": tipo, "zona": zona, "niv": niv, "ini": ini, "fin": fin})
    L.sort(key=lambda a: (a["tipo"], a["zona"], a["niv"], a["ini"]))
    out = []
    for a in L:
        u = out[-1] if out else None
        if u and all(u[k] == a[k] for k in ("tipo", "zona", "niv")) and a["ini"] <= u["fin"] + 3 * H:
            u["fin"] = max(u["fin"], a["fin"])
        else:
            out.append(a)
    return out


def decide(L, visto, ahora):
    """(avisos que hay que mandar, lo visto después de mandarlos, lo visto si no se manda nada)"""
    h = datetime.datetime.fromtimestamp(ahora, MAD).hour
    noche = h >= SILENCIO[0] or h < SILENCIO[1]
    base = {k: dict(v) for k, v in visto.items() if v["fin"] + EPISODIO > ahora}
    mandar = []
    for a in L:
        if a["fin"] - ahora < QUEDA or a["ini"] - ahora > ANTES:
            continue
        v = base.get(a["tipo"] + "|" + a["zona"])
        mismo = v and a["ini"] <= v["fin"] + EPISODIO
        if mismo and a["niv"] <= v["niv"]:
            v["fin"] = max(v["fin"], a["fin"])          # AEMET lo alarga: se apunta sin volver a avisar
        elif not noche or a["niv"] == 3:
            mandar.append(dict(a, sube=bool(mismo)))
    luego = {k: dict(v) for k, v in base.items()}
    for a in mandar:
        k = a["tipo"] + "|" + a["zona"]
        v = luego.get(k)
        luego[k] = {"niv": max(a["niv"], v["niv"]) if v and a["sube"] else a["niv"], "fin": max(a["fin"], v["fin"]) if v else a["fin"]}
    mandar.sort(key=lambda a: (-a["niv"], a["ini"], a["tipo"], a["zona"]))
    return mandar, luego, base


def cuando(a, ahora):
    f = lambda s: datetime.datetime.fromtimestamp(s, MAD)
    hoy = f(ahora).date()
    def dia(d):
        n = (d - hoy).days
        return "hoy" if n == 0 else "mañana" if n == 1 else "el " + DIAS[d.weekday()]
    fin = f(a["fin"] + 1 if int(a["fin"]) % 60 == 59 else a["fin"])      # AEMET pone 23:59:59
    d2, h2 = fin.date(), fin.strftime("%H:%M")
    if h2 == "00:00":                                                    # las 00:00 de mañana son las 24:00 de hoy
        d2, h2 = d2 - datetime.timedelta(days=1), "24:00"
    if a["ini"] <= ahora:
        return "ya en vigor, hasta las %s de %s" % (h2, dia(d2))  if (d2 - hoy).days < 2 else "ya en vigor, hasta %s a las %s" % (dia(d2), h2)
    ini = f(a["ini"])
    if ini.date() == d2:
        return "%s de %s a %s" % (dia(d2), ini.strftime("%H:%M"), h2)
    return "desde %s a las %s hasta %s a las %s" % (dia(ini.date()), ini.strftime("%H:%M"), dia(d2), h2)


def redacta(M, ahora):
    top = M[0]["niv"]
    tipos = list(dict.fromkeys(a["tipo"] for a in M if a["niv"] == top))
    lista = " y ".join([", ".join(tipos[:-1]), tipos[-1]] if len(tipos) > 1 else tipos)
    zonas = list(dict.fromkeys(a["zona"] for a in M))
    titulo = "%s Aviso %s de AEMET por %s · %s" % (COLOR[top][0], COLOR[top][1], lista, zonas[0] if len(zonas) == 1 else "Navarra")
    if len(M) == 1:
        c = cuando(M[0], ahora)
        lin = [c[0].upper() + c[1:] + "." + (" Ha subido de color." if M[0]["sube"] else "")]
    else:
        lin = ["%s %s, %s: %s" % (COLOR[a["niv"]][0], a["tipo"].capitalize(), a["zona"], cuando(a, ahora)) for a in M]
    pie = ("Peligro extremo: haz caso a Protección Civil y al 112." if top == 3 else "Toca para ver los detalles.")
    while len("\n".join(lin + [pie])) > 390 and len(lin) > 1:            # push.py corta a 400 letras
        lin = [x for x in lin if x != "…"][:-1] + ["…"]
    return titulo, "\n".join(lin + [pie])


# ---------------------------------------------------------------- lo ya avisado (Firestore)
def token():
    from google.oauth2 import service_account
    import google.auth.transport.requests
    c = service_account.Credentials.from_service_account_info(json.loads(os.environ["FIREBASE_SA"]), scopes=["https://www.googleapis.com/auth/datastore"])
    c.refresh(google.auth.transport.requests.Request())
    return c.token


def fs(tok, datos=None):
    r = urllib.request.Request(DOC, data=json.dumps(datos).encode() if datos else None, method="PATCH" if datos else "GET",
                               headers={"Authorization": "Bearer " + tok, "Content-Type": "application/json"})
    with urllib.request.urlopen(r, timeout=30) as f:
        return json.loads(f.read())


def lee_visto(tok):
    try:
        return json.loads(fs(tok)["fields"]["visto"]["stringValue"])
    except urllib.error.HTTPError as e:
        if e.code == 404:
            return {}                    # la primera vez
        raise                            # si no se puede leer, no se manda nada: podría repetirse


def guarda_visto(tok, v):
    fs(tok, {"fields": {"visto": {"stringValue": json.dumps(v, ensure_ascii=False, sort_keys=True)}}})


def main():
    ver, prueba = "--ver" in sys.argv, os.environ.get("PUSH_PRUEBA") == "1"
    if not ver and not os.environ.get("FIREBASE_SA"):
        print("Sin el secreto FIREBASE_SA: nada."); return 0
    ahora = datetime.datetime.now().timestamp()
    with urllib.request.urlopen(urllib.request.Request(FEED, headers={"User-Agent": "BasatiNA-avisos"}), timeout=60) as r:
        L = lee_feed(r.read().decode("utf-8", "replace"))
    print("Avisos de AEMET en Navarra:", len(L))
    tok = None if ver or prueba else token()
    visto = lee_visto(tok) if tok else {}
    M, luego, base = decide(L, visto, ahora)
    if not M:
        print("Nada nuevo que avisar.")
        if tok and base != visto:
            guarda_visto(tok, base)
        return 0
    t, x = redacta(M, ahora)
    print(t + "\n" + x)
    if ver:
        return 0
    horas = max(1, min(6, int((max(a["fin"] for a in M) - ahora) // H)))
    if tok:
        guarda_visto(tok, luego)         # antes de mandar, para que nunca se repita
    if not enviar("avisos", t, x, "tiempo", horas=horas):
        if tok:
            guarda_visto(tok, base)      # no ha salido: se reintenta en la próxima vuelta
        return 1
    return 0


if __name__ == "__main__":
    sys.exit(main())
