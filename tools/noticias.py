"""
📰 Titulares de Navarra para BasatiNA (sin política).

  python3 tools/noticias.py   ->  noticias/noticias.json  y  noticias/noticias_info.txt

Qué hace:
  1. Para cada medio de MEDIOS usa SOLO su propio canal RSS: primero las direcciones conocidas (FEEDS),
     luego las que anuncia su web (etiqueta <link rel="alternate">) y luego las habituales (/feed/, /rss…).
     Si un medio no tiene RSS, ese medio se salta.
     POR QUÉ (legalidad, 17 nov. 2026): el RSS es lo que el propio medio publica para que otros lo
     enlacen. Ya NO se usa Google Noticias: reutilizar su buscador dentro de otra app es más dudoso.
  2. Se queda con los titulares de las últimas 48 horas.
  3. Quita los de política (lista NO, la misma idea que el «Dato del día») y los repetidos.
  4. Guarda SOLO el titular, el enlace directo al medio, el nombre del medio y la hora.
     Nunca el texto, el resumen ni las fotos: la noticia se lee en la web del medio.
     Base legal: art. 129 bis LPI (RDL 24/2021): los enlaces y los extractos muy breves (un titular)
     no necesitan licencia del editor. Fotos y textos SÍ: no añadirlos nunca.
     Si un medio pide que no se le enlace, se quita de MEDIOS y listo.

Para añadir un medio: una línea más en MEDIOS (nombre, web, dominio, palabra que debe salir si el medio es nacional).
Para quitar temas: una palabra más en NO (sin tildes, en minúsculas).
Lo ejecuta GitHub Actions (.github/workflows/noticias.yml) cada 2 horas. Los datos van fuera de web/,
así que no cambian la versión de la pantalla: la app los lee de GitHub al abrir «Titulares».
"""
import os, json, re, html, time, datetime, email.utils, urllib.request, urllib.parse, unicodedata
import sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from reglas_noticias import prohibida   # 24 nov. 2026: suicidios, delitos sexuales, Iglesia, menores (salvo logros)

UA = {"User-Agent": "Mozilla/5.0 (BasatiNA/1.0; +https://basatina.es)"}
# (nombre, web donde buscar el RSS, dominio, palabra obligatoria para medios nacionales)
# Quitados el 17 nov. 2026 (comprobado desde GitHub Actions):
#   - Navarra Televisión: su web bloquea a los robots → se respeta, no se insiste.
#   - EITB y RTVE: no tienen RSS de Navarra al día (el de RTVE es de 2022, el de EITB de 2025).
#   Si algún día publican RSS que funcione, se vuelven a añadir aquí y en FEEDS.
# Diario de Noticias (noticiasdenavarra.com): probado el 19 nov. 2026 con las direcciones exactas
# de su página pública de RSS (https://www.noticiasdenavarra.com/rss.html) en JUNTAR, y se ha pedido permiso por
# correo, pero su servidor respondió 406 (WAF) a Actions, igual que el 17 nov. Se QUITA y no se insiste (ni se cambia
# el User-Agent). Si algún día contestan dando permiso o una dirección para robots, se vuelve a añadir (ver git log).
MEDIOS = [
    ("Diario de Navarra", "https://www.diariodenavarra.es/", "diariodenavarra.es", ""),
    ("Pamplona Actual", "https://pamplonaactual.com/", "pamplonaactual.com", ""),
    ("Navarra Capital", "https://navarracapital.es/", "navarracapital.es", ""),
    ("Europa Press", "https://www.europapress.es/navarra/", "europapress.es", "navarra"),
    ("Cadena SER", "https://cadenaser.com/navarra/", "cadenaser.com", "navarra"),
    ("COPE", "https://www.cope.es/emisoras/navarra/", "cope.es", "navarra"),
    # Añadidos el 21 nov. 2026 (petición de Pedro). Se prueban solos: su RSS anunciado en la web, /feed/, /rss/, /rss.xml.
    # Si alguno no tiene RSS o bloquea a los robots, sale «SIN RSS» en noticias_info.txt y se salta (no insistir).
    ("Onda Vasca", "https://www.ondavasca.com/navarra/", "ondavasca.com", "navarra"),
    ("Orain", "https://orain.eus/es/", "orain.eus", "navarra"),
    ("Ayuntamiento de Pamplona", "https://www.pamplona.es/actualidad/noticias", "pamplona.es", ""),
]
# canales RSS conocidos de cada medio (se prueban antes que los que anuncie su web)
FEEDS = {
    "Diario de Navarra": ["https://www.diariodenavarra.es/rss/contenidos.xml"],
    "Pamplona Actual": ["https://pamplonaactual.com/feed/"],
    "Navarra Capital": ["https://navarracapital.es/feed/"],
    "Europa Press": ["https://www.europapress.es/rss/rss.aspx?ch=293"],
    "COPE": ["https://www.cope.es/rss/emisoras/navarra.xml"],
    "Ayuntamiento de Pamplona": ["https://www.pamplona.es/rss.xml", "https://www.pamplona.es/actualidad/noticias/rss.xml"],
    "Cadena SER": ["https://cadenaser.com/arc/outboundfeeds/rss/category/navarra/?outputType=xml",
                   # 8 dic. 2026: el de la categoría no respondía y el general no trae nada de Navarra; se prueban también estos
                   "https://cadenaser.com/arc/outboundfeeds/rss/section/navarra/?outputType=xml",
                   "https://cadenaser.com/arc/outboundfeeds/rss/category/radio-pamplona/?outputType=xml",
                   "https://cadenaser.com/arc/outboundfeeds/rss/?outputType=xml"],
}
# medios que publican un canal RSS por sección: se juntan TODOS los de la lista (no solo el primero que responda)
# Diario de Noticias, secciones de su página de RSS: Navarra, Pamplona, Sociedad, Cultura y Deportes
# Diario de Noticias quitado 19 nov 2026: su servidor responde 406 (WAF) a GitHub Actions. No insistir ni cambiar el User-Agent.
JUNTAR = {}
# medios que no se usan nunca (dominios: «navarra.com» NO incluye noticiasdenavarra.com, que es otro medio)
FUERA = ("navarra.com", "okdiario.com", "elmundo.es")
# secciones que no se publican, por la ruta de la dirección (política, opinión, esquelas y la propaganda del propio medio)
# /podcast/ (20 nov. 2026): los programas de radio de COPE («Herrera en COPE en Navarra», «La Linterna»…) no son noticias
PATH_NO = ("/politica/", "/opinion/", "/esquelas/", "/obituarios/", "/comunicacion/", "/elecciones", "/podcast/")


# 9 dic. 2026 (Pedro: «hay noticias que no son de aquí, una del Barcelona»): las secciones generales de los medios
# (deportes, nacional, economía, programas…) traen también lo de fuera. De esas, solo pasa lo que nombra Navarra,
# Osasuna o un pueblo de Navarra (los nombres salen de web/pueblos.js). La pelota y las secciones de Navarra pasan siempre.
GENERAL = re.compile(r"/(deportes|actualidad|nacional|internacional|mundo|espana|economia|negocios|vivir|gente|programas|tecnologia|television|sociedad)(/|-)|-nacional/")
SIEMPRE = re.compile(r"/(osasuna|pelota|dn-running|navarra|pamplona[a-z-]*|tudela[a-z-]*|tafalla[a-z-]*|estella[a-z-]*|emisoras/navarra)/")
LOCAL_FIJO = ["navarr", "nafarro", "pamplon", "iruna", "osasuna", "sadar", "ardoi", "anaitasuna", "osés construccion", "oses construccion",
              "basket navarra", "xota", "sanfermin", "san fermin", "bardenas", "irati", "baztan", "roncal", "ribera navarra"]
# nombres de pueblo que también son palabras corrientes o apellidos muy comunes: no cuentan solos
PUEBLO_NO = {"cortes", "garde", "arce", "lana", "ochagavia", "urroz", "sada", "abaurrea", "oco", "mues", "gallues", "orbara", "lerga", "beire", "goni", "valle", "ribera"}
def _pueblos():
    try:
        t = open(os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "web", "pueblos.js"), encoding="utf-8").read()
        N = set()
        for n in re.findall(r'"n":"([^"]+)"', t):
            for x in n.split("/"):
                x = nrm(x.strip())
                if len(x) >= 5 and x not in PUEBLO_NO: N.add(x)
        return N
    except Exception as e:
        print("   (sin lista de pueblos:", e, ")")
        return set()
PUEBLOS_N = None
# solo se mira en los medios que mezclan lo de aquí y lo de fuera (el Ayuntamiento, Navarra Capital… son todo de aquí)
MIXTOS = {"Diario de Navarra": GENERAL, "COPE": GENERAL, "Cadena SER": GENERAL, "Pamplona Actual": re.compile(r"-nacional/")}
def es_local(t, u, medio="Diario de Navarra"):
    """¿Habla de Navarra? (para las secciones generales de los medios que mezclan)"""
    global PUEBLOS_N
    G = MIXTOS.get(medio)
    if not G or SIEMPRE.search(u.lower()): return True
    if not G.search(u.lower()): return True
    # el título y la ruta de la dirección, SIN el dominio («diariodenavarra.es» diría siempre «navarra»)
    x = " " + nrm(t) + " " + nrm(urllib.parse.unquote(urllib.parse.urlparse(u).path)).replace("-", " ").replace("/", " ") + " "
    if any(w in x for w in LOCAL_FIJO): return True
    if PUEBLOS_N is None: PUEBLOS_N = _pueblos()
    return any(re.search(r"\b" + re.escape(p) + r"\b", x) for p in PUEBLOS_N)


def fuera(u):
    """True si el enlace es de un medio de FUERA. Se compara el dominio completo, no un trozo del texto."""
    h = (urllib.parse.urlparse(u).hostname or "").lower()
    return any(h == d or h.endswith("." + d) for d in FUERA)
NO = ["elecci", "electoral", "partido politico", "partidos politicos", "parlament", "gobierno de espana", "consejer", "diputacion", "congreso", "senado",
      "ministr", "alcald", "concejal", "pleno", "votacion", "referendum", "presupuestos generales", "moncloa",
      "upn", "psn", "psoe", "pnv", "bildu", "geroa", "podemos", "vox", " pp ", "sumar", "contigo navarra",
      "sanchez", "feijoo", "chivite", "asiron", "esparza", "abascal", "puigdemont", "independentis", "nacionalis",
      " eta ", "terroris", "atentad", "guerra", "israel", "gaza", "ucrania", "putin", "trump", "franquis", "manifestacion", "huelga general"]
CAT = [("Deportes", r"osasuna|futbol|baloncesto|balonmano|ciclis|pelota|atletism|partido de|liga|copa|helvetia anaitasuna|tenis|carrera|maraton|sadar"),
       ("El tiempo", r"tiempo|lluvia|nieve|temporal|viento|aemet|calor|frio|inundac|crecida|riada|tormenta|granizo|helada|aviso amarillo|aviso naranja"),
       ("Sucesos", r"accidente|herid|fallec|muere|muerto|incendio|deten|robo|guardia civil|policia|rescat|atropell|choque"),
       ("Cultura", r"concierto|festival|teatro|exposic|museo|cine|libro|musica|baluarte|gayarre|fiesta|san fermin|sanfermin|carnaval|danza"),
       ("Economía", r"empresa|empleo|paro|trabajador|inversion|euros|millones|precio|vivienda|industria|comercio|turismo|agricult|ganader")]


def nrm(s):
    return "".join(c for c in unicodedata.normalize("NFD", (s or "").lower()) if unicodedata.category(c) != "Mn")


def get(url, t=25):
    r = urllib.request.urlopen(urllib.request.Request(url, headers=UA), timeout=t)
    return r.read().decode(r.headers.get_content_charset() or "utf-8", "replace")


def rss_de(home):
    """Busca los canales RSS que la propia web anuncia."""
    try:
        h = get(home)
    except Exception as e:
        print("   web no responde:", e)
        return []
    L = []
    for m in re.finditer(r"<link[^>]+>", h, re.I):
        tag = m.group(0)
        if re.search(r"rss\+xml|atom\+xml", tag, re.I):
            u = re.search(r'href=["\']([^"\']+)', tag)
            if u: L.append(urllib.parse.urljoin(home, html.unescape(u.group(1))))
    # el de la sección de Navarra primero
    return sorted(dict.fromkeys(L), key=lambda u: 0 if "navarra" in u.lower() else 1)


def items(xml):
    out = []
    for it in re.findall(r"<(?:item|entry)\b.*?</(?:item|entry)>", xml, re.S | re.I):
        def tag(n):
            m = re.search(r"<%s\b[^>]*>(.*?)</%s>" % (n, n), it, re.S | re.I)
            if not m: return ""
            v = m.group(1)
            for _ in range(2):   # a veces el CDATA viene escapado (&lt;![CDATA[…): se limpia dos veces
                v = html.unescape(re.sub(r"<!\[CDATA\[|\]\]>|<[^>]+>", "", v))
            return v.strip()
        t = tag("title")
        u = tag("link") or (re.search(r'<link[^>]+href=["\']([^"\']+)', it) or [None, ""])[1]
        d = tag("pubDate") or tag("published") or tag("updated") or tag("dc:date")
        try:
            f = email.utils.parsedate_to_datetime(d) if "," in d or re.search(r"[A-Za-z]{3} \d{4}", d) else datetime.datetime.fromisoformat(d.replace("Z", "+00:00"))
            if f.tzinfo is None: f = f.replace(tzinfo=datetime.timezone.utc)
        except Exception:
            f = None
        if t and u: out.append({"t": re.sub(r"\s+", " ", t), "u": u.strip(), "d": f})
    return out


ahora = datetime.datetime.now(datetime.timezone.utc)
todo, info, vistos = [], [], set()
# 🔎 Personas desaparecidas (21 nov. 2026): de los MISMOS canales RSS se apartan los titulares de desapariciones
# y localizaciones en Navarra de los últimos DESAP_DIAS días → noticias/desaparecidos.json (lo lee la pantalla
# «Personas desaparecidas»). No se aplica la lista NO (no son política) pero sí FUERA, PATH_NO y la palabra «navarra».
# Solo titular + enlace + medio + hora, como el resto (art. 129 bis LPI). Se juntan con los del archivo anterior.
DESAP_DIAS = 15
DESAP_RX = re.compile(r"desaparecid|desaparicion|se busca a |buscan a |busqueda de (un|una|el|la) (hombre|mujer|joven|menor|nino|nina|anciano|anciana|vecin)|alerta por la desaparicion|localiza(n|do|da) (a|al|en buen|sano|sana|con vida|sin vida|el cuerpo)|halla(n|do|da) (a|al|con vida|sin vida|el cuerpo)|encontrad[oa] (sano|sana|con vida|sin vida|en buen)")
# Titulares que llevan «desaparecido» pero no son una búsqueda de personas (6 dic. 2026: «un desaparecido
# comercio del centro de Pamplona» salió en «Se busca»). Y los que se oculten a mano en noticias/desaparecidos_ocultos.json.
DESAP_NO = re.compile(r"desaparecid[oa]s? (comercio|tienda|bar|restaurante|cafe|cine|teatro|hotel|local|negocio|edificio|empresa|fabrica|club|establecimiento|oficio|pueblo|barrio|tradicion|costumbre|equipo|periodico|marca)|(ya|hoy) desaparecid|desaparecid[oa]s? (hace|desde hace) (anos|decadas|siglos)")
# 22 dic. 2026: cosas perdidas («dos talonarios de Lotería… desaparecidos»). Si el titular nombra también a una persona
# o a un animal, NO se descarta: mejor que se cuele una (se anula desde el Panel) que perder una búsqueda de verdad.
DESAP_COSA = re.compile(r"talonario|loteria|boletos|decimos de|joyas|obras? de arte")
DESAP_SER = re.compile(r"buscan? a |\banos\b|person|hombre|mujer|joven|jovenes|menor|nin[oa]|ancian|vecin|montaner|senderista|pescador|perr[oa]|gat[oa]")
def no_desap(nt):
    return bool(DESAP_NO.search(nt) or (DESAP_COSA.search(nt) and not DESAP_SER.search(nt)))
try:
    DESAP_OCULTOS = set(json.load(open("noticias/desaparecidos_ocultos.json", encoding="utf-8")).get("urls", []))
except Exception:
    DESAP_OCULTOS = set()
DESAP_OK = re.compile(r"localiza|hallad|halla |hallan|encontrad|aparece|sano y salvo|sana y salva|en buen estado")
desap = []
for nombre, home, dom, palabra in MEDIOS:
    print("·", nombre, flush=True)
    L, origen = [], ""
    base = home.split("/", 3); base = base[0] + "//" + base[2] + "/"
    if nombre in JUNTAR:
        # un canal por sección: se leen todos y se juntan, sin repetir enlaces
        enlaces = set()
        for f in JUNTAR[nombre]:
            try:
                for x in items(get(f)):
                    if x["u"] not in enlaces:
                        enlaces.add(x["u"]); L.append(x)
                origen = "%d canales RSS propios (JUNTAR)" % len(JUNTAR[nombre])
            except Exception as e:
                print("   RSS falló:", f, e)
            time.sleep(1)
    else:
        probar = FEEDS.get(nombre, []) + rss_de(home)[:3] + [base + "feed/", base + "rss/", base + "rss.xml"]
        for f in dict.fromkeys(probar):
            try:
                L = items(get(f)); origen = f
                if L: break
            except Exception as e:
                print("   RSS falló:", f, e)
    if not L: origen = ""
    # si el canal ya es el de la sección de Navarra, no hace falta que el titular diga «Navarra»
    # 8 dic. 2026: el canal de Radio Pamplona (Cadena SER) también es todo de aquí
    pal = "" if ("navarra" in origen.lower() or "radio-pamplona" in origen.lower()) else palabra
    n0 = len(L)
    sel = []
    if L: print("   ejemplo:", L[0]["d"], L[0]["u"][:90], flush=True)   # para revisar en el registro de Actions
    for x in L:
        if not x["d"] or (ahora - x["d"]).total_seconds() > 48 * 3600: continue
        if fuera(x["u"]) or any(p in x["u"].lower() for p in PATH_NO): continue
        if not x["u"].startswith("http") or dom not in x["u"]: continue   # solo enlaces directos al propio medio
        nt = " " + nrm(x["t"]) + " "
        if pal and pal not in nt and pal not in nrm(x["u"]): continue
        if any(w in nt for w in NO): continue
        if prohibida(x["t"]): continue
        if not es_local(x["t"], x["u"], nombre): continue   # Barça, Villarreal, el SMI de España… (ver GENERAL)
        k = re.sub(r"\W+", "", nt)[:70]
        if k in vistos: continue
        vistos.add(k)
        cat = next((c for c, rx in CAT if re.search(rx, nt)), "Navarra")
        sel.append({"t": x["t"][:200], "u": x["u"], "f": nombre, "d": x["d"].astimezone(datetime.timezone.utc).strftime("%Y-%m-%dT%H:%MZ"), "c": cat})
        if len(sel) >= 50: break   # 8 dic. 2026 (Pedro: «el máximo de noticias del día»): antes 15 por medio
    for x in L:   # 🔎 desapariciones (ver DESAP_RX)
        if not x["d"] or (ahora - x["d"]).total_seconds() > DESAP_DIAS * 86400: continue
        if fuera(x["u"]) or any(p in x["u"].lower() for p in PATH_NO): continue
        if not x["u"].startswith("http") or dom not in x["u"]: continue
        nt = " " + nrm(x["t"]) + " "
        if pal and pal not in nt and pal not in nrm(x["u"]): continue
        if not DESAP_RX.search(nt) or no_desap(nt) or x["u"] in DESAP_OCULTOS: continue
        desap.append({"t": x["t"][:200], "u": x["u"], "f": nombre, "d": x["d"].astimezone(datetime.timezone.utc).strftime("%Y-%m-%dT%H:%MZ"),
                      "e": "ok" if DESAP_OK.search(nt) else "busca"})
    info.append("%-20s %3d leídos · %3d publicados · %s" % (nombre, n0, len(sel), origen or "SIN RSS (medio saltado)"))
    print("  ", info[-1], flush=True)
    todo += sel
    time.sleep(1)

todo.sort(key=lambda x: x["d"], reverse=True)
os.makedirs("noticias", exist_ok=True)
if len(todo) < 5 and os.path.exists("noticias/noticias.json"):
    print("Muy pocos titulares: se deja el archivo anterior")
else:
    json.dump({"t": ahora.strftime("%Y-%m-%dT%H:%MZ"), "items": todo[:300]}, open("noticias/noticias.json", "w", encoding="utf-8"), ensure_ascii=False, indent=0)
open("noticias/noticias_info.txt", "w", encoding="utf-8").write("Titulares %s\n%s\nTotal: %d\n" % (ahora.isoformat()[:16], "\n".join(info), len(todo)))
print("Total:", len(todo))

# 🔎 desaparecidos: se juntan con los anteriores (los RSS solo traen los últimos días) y se quitan los de más de DESAP_DIAS días
try:
    prev = json.load(open("noticias/desaparecidos.json", encoding="utf-8")).get("items", [])
except Exception:
    prev = []
lim = (ahora - datetime.timedelta(days=DESAP_DIAS)).strftime("%Y-%m-%dT%H:%MZ")
D, vis = [], set()
for x in sorted(desap + prev, key=lambda x: x["d"], reverse=True):
    k = x["u"]
    if x["d"] < lim or k in vis or fuera(k) or k in DESAP_OCULTOS or no_desap(" " + nrm(x["t"]) + " "): continue
    vis.add(k); D.append(x)
json.dump({"t": ahora.strftime("%Y-%m-%dT%H:%MZ"), "dias": DESAP_DIAS, "items": D[:60]}, open("noticias/desaparecidos.json", "w", encoding="utf-8"), ensure_ascii=False, indent=0)
print("Desaparecidos:", len(D), "(nuevos en esta pasada:", len(desap), ")")

# 📲 Aviso push de «Se busca» (21 nov. 2026): titulares nuevos de búsqueda de las últimas 6 h → tema «desaparecidos».
# Se apunta lo enviado en noticias/push_enviados.json para no repetir. Si dos medios cuentan la misma búsqueda
# (titulares muy parecidos en 24 h) solo sale un aviso. Sin el secreto FIREBASE_SA no se manda nada.
try:
    sys_path = os.path.dirname(os.path.abspath(__file__))
    import sys as _sys; _sys.path.insert(0, sys_path)
    from push import enviar
    PE = "noticias/push_enviados.json"
    try:
        env = json.load(open(PE, encoding="utf-8"))
    except Exception:
        env = []
    pal = lambda t: set(w for w in re.findall(r"[a-z0-9]{4,}", nrm(t)))
    hace24 = (ahora - datetime.timedelta(hours=24)).strftime("%Y-%m-%dT%H:%MZ")
    hace6 = (ahora - datetime.timedelta(hours=6)).strftime("%Y-%m-%dT%H:%MZ")
    recientes = [x for x in env if x.get("d", "") >= hace24]
    mandados = 0
    for x in sorted(D, key=lambda x: x["d"]):
        if x.get("e") != "busca" or x["d"] < hace6 or any(y["u"] == x["u"] for y in env):
            continue
        p = pal(x["t"])
        if any(len(p & pal(y["t"])) / max(1, len(p | pal(y["t"]))) > 0.45 for y in recientes):
            env.append({"u": x["u"], "t": x["t"], "d": x["d"], "dup": 1}); continue
        if mandados >= 2:
            break
        if enviar("desaparecidos", "🔎 Se busca en Navarra", x["t"] + " (" + x["f"] + ")", "desaparecidos"):
            mandados += 1
            env.append({"u": x["u"], "t": x["t"], "d": x["d"]}); recientes.append(env[-1])
    json.dump([x for x in env if x.get("d", "") >= (ahora - datetime.timedelta(days=20)).strftime("%Y-%m-%dT%H:%MZ")],
              open(PE, "w", encoding="utf-8"), ensure_ascii=False, indent=0)
    print("Avisos push de desaparecidos:", mandados)
except Exception as e:
    print("Aviso push de desaparecidos: no se pudo", e)
