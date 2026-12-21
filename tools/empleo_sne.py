"""
💼 Ofertas del Servicio Navarro de Empleo – Nafar Lansare (SNE-NL) en BasatiNA (21 dic. 2026, lo pidió Pedro).

  python3 tools/empleo_sne.py            lee todas las ofertas abiertas y deja pub/ofertas.json (rama «empleo»)
  python3 tools/empleo_sne.py --prueba   lo mismo, pero solo 2 páginas y 3 fichas, y lo enseña en pantalla

Las ofertas están en una web pública del Gobierno de Navarra (no hace falta usuario para verlas):
  https://administracionelectronica.navarra.es/EmpleoIntermediacion/listadodeofertas
La lista va de 10 en 10 (botón «Siguiente», que es un formulario de ASP.NET: se reenvía el formulario de la página).
De cada oferta nueva se lee su ficha (puesto, pueblo, plazas, plazo, experiencia, estudios, carnet, contrato,
jornada, horario y sueldo). Las fichas ya leídas se guardan, así cada vez solo se piden las nuevas.
Los datos se enseñan TAL CUAL en la pantalla Empleo de la app (sin IA): para apuntarse, el botón lleva a la oferta oficial.
Son datos públicos de la Administración: se citan siempre («Fuente: Servicio Navarro de Empleo – Nafar Lansare»).
"""
import html, http.cookiejar, json, os, re, sys, time, unicodedata, urllib.parse, urllib.request
from datetime import datetime
from zoneinfo import ZoneInfo

BASE = "https://administracionelectronica.navarra.es/EmpleoIntermediacion/"
LISTA = BASE + "listadodeofertas"
ANTES = "https://raw.githubusercontent.com/Son-Pe-Technology/basatina/empleo/ofertas.json"
PUEBLOS = "https://raw.githubusercontent.com/Son-Pe-Technology/basatina/main/web/pueblos.js"
PUB = os.environ.get("EMPLEO_PUB", "pub")
PRUEBA = "--prueba" in sys.argv
MAX_PAG = 40
PAUSA = 1.0              # segundos entre peticiones: sin prisa, es una web pública
MAD = ZoneInfo("Europe/Madrid")
UA = {"User-Agent": "Mozilla/5.0 (BasatiNA; app sin animo de lucro de Navarra; +https://basatina.es)"}
# las 10 comarcas de la app (las mismas que el tiempo: web/tiempo-mapa.js)
ZONAS = [("Pirineo", 42.86, -1.00), ("Baztan y Bidasoa", 43.17, -1.62), ("Sakana y Aralar", 42.92, -2.05),
         ("Ultzama, Esteribar y Auritz", 43.00, -1.50), ("Pamplona y Cuenca", 42.81, -1.64), ("Prepirineo", 42.67, -1.25),
         ("Tierra Estella", 42.64, -2.08), ("Zona Media", 42.49, -1.68), ("Ribera Alta", 42.30, -1.85), ("Ribera", 42.08, -1.58)]
# etiquetas de la ficha, en el orden en que salen (lo que hay entre una y la siguiente es su valor)
ETIQ = [("func", "Funciones y tareas"), ("cat", "Categoría profesional"), ("exp", "Experiencia profesional"), ("est", "Estudios"),
        ("form", "Formación complementaria"), ("idi", "Idiomas"), ("carnet", "Permiso/s de conducir"), ("veh", "Vehículo propio"),
        ("otros", "Otros requisitos"), ("obs", "Observaciones"), ("contrato", "Tipo de Contrato/Prácticas no laborales"),
        ("dur", "Duración"), ("jornada", "Jornada laboral"), ("horario", "Horario"), ("salario", "Salario"), ("empresa", "Empresa")]

cj = http.cookiejar.CookieJar()
web = urllib.request.build_opener(urllib.request.HTTPCookieProcessor(cj))


def pide(url, datos=None):
    for n in range(3):
        try:
            req = urllib.request.Request(url, data=urllib.parse.urlencode(datos).encode() if datos else None, headers=UA)
            with web.open(req, timeout=60) as r:
                return r.read().decode("utf-8", "replace")
        except Exception as e:
            if n == 2:
                raise
            print("  reintento:", e); time.sleep(10 * (n + 1))


def texto(h):
    """HTML → texto plano en una línea (los iconos «home», «groups», «date_range» quedan como palabras)."""
    h = re.sub(r"(?is)<(script|style)[^>]*>.*?</\1>", " ", h)
    h = re.sub(r"(?i)<br\s*/?>|</p>|</div>|</li>|</h\d>", " ¶ ", h)
    return re.sub(r"\s+", " ", html.unescape(re.sub(r"<[^>]+>", " ", h))).strip()


def formulario(h):
    """Los campos del formulario de ASP.NET (__VIEWSTATE, __EVENTVALIDATION…) para pedir la página siguiente."""
    d = {}
    for m in re.finditer(r"<input\b[^>]*>", h, re.I):
        tag = m.group(0)
        nom = re.search(r'name="([^"]*)"', tag)
        if not nom:
            continue
        tipo = (re.search(r'type="([^"]*)"', tag, re.I) or [None, "text"])[1].lower()
        if tipo in ("submit", "button", "image", "file") or (tipo in ("checkbox", "radio") and "checked" not in tag.lower()):
            continue
        val = re.search(r'value="([^"]*)"', tag)
        d[nom.group(1)] = html.unescape(val.group(1)) if val else ("on" if tipo in ("checkbox", "radio") else "")
    return d


RX_OFERTA = re.compile(r"(\d{2}/\d{4}/\d{6})\s*(.+?)\s+home\s+(.+?)\s+groups\s+(\d+)\s+date_range\s+(\d\d/\d\d/\d{4})\s*-\s*(\d\d/\d\d/\d{4})")


def ofertas_de(h):
    """[{num, id, t, pueblo, plazas, desde, hasta}] de una página de la lista."""
    trozos = re.split(r"(?=\d{2}/\d{4}/\d{6})", h)
    ids = {}
    for tr in trozos:
        m = re.match(r"(\d{2}/\d{4}/\d{6})", tr)
        e = re.search(r'href="[^"]*empleo/(\d+)"', tr)
        if m and e and m.group(1) not in ids:
            ids[m.group(1)] = int(e.group(1))
    out = []
    for m in RX_OFERTA.finditer(texto(h).replace("¶", " ")):
        num = m.group(1)
        if num not in ids:
            continue
        t = re.sub(r"\s*Añadir a favoritos\s*", " ", m.group(2)).strip()
        out.append({"num": num, "id": ids[num], "t": t, "pueblo": m.group(3).strip(), "plazas": int(m.group(4)),
                    "desde": m.group(5), "hasta": m.group(6)})
    return out


def siguiente(h):
    m = re.search(r"__doPostBack\(&#39;([^&]+?)&#39;,&#39;&#39;\)[^>]*>\s*Siguiente|__doPostBack\('([^']+?)',''\)[^>]*>\s*Siguiente", h)
    return (m.group(1) or m.group(2)) if m else None


def lista():
    h = pide(LISTA)
    todas, vistas = [], set()
    for pag in range(MAX_PAG):
        nuevas = [o for o in ofertas_de(h) if o["num"] not in vistas]
        if not nuevas:
            break
        for o in nuevas:
            vistas.add(o["num"]); todas.append(o)
        print("  página %d: %d ofertas" % (pag + 1, len(nuevas)))
        sig = siguiente(h)
        if not sig or (PRUEBA and pag >= 1):
            break
        d = formulario(h)
        d["__EVENTTARGET"], d["__EVENTARGUMENT"] = sig, ""
        time.sleep(PAUSA)
        h = pide(LISTA, d)
    return todas


def ficha(o):
    t = texto(pide(BASE + "empleo/%d" % o["id"])).replace("¶", " ")
    t = re.sub(r"\s+", " ", t)
    # cada apartado se busca DETRÁS del anterior (en el orden de la ficha): así la palabra «Salario» escrita dentro de
    # otro apartado no se confunde con el apartado «Salario» (pasaba en la oferta de Ablitas)
    pos, desde = [], 0
    for k, e in ETIQ:
        i = t.find(e + " ", desde)
        if i >= 0:
            pos.append((i, k, e)); desde = i + len(e)
    d = {}
    for n, (i, k, e) in enumerate(pos):
        fin = pos[n + 1][0] if n + 1 < len(pos) else len(t)
        v = t[i + len(e):fin]
        v = re.split(r"\s(?:Ver todo|INSCRIBIRME|home|Contacto soporte)\b", v)[0]
        v = v.strip(" .-·")
        if v:
            d[k] = v[:400]
    return d


def nrm(s):
    s = unicodedata.normalize("NFD", s or "").encode("ascii", "ignore").decode().lower()
    return re.sub(r"[^a-z0-9]+", " ", s).strip()


def mapa_pueblos():
    try:
        s = urllib.request.urlopen(urllib.request.Request(PUEBLOS, headers=UA), timeout=60).read().decode("utf-8")
        P = json.loads(s[s.index("{"):s.rindex("}") + 1])["pueblos"]
    except Exception as e:
        print("Sin pueblos (%s): las ofertas irán sin comarca" % e); return {}
    m = {}
    for p in P:
        for parte in re.split(r"[/-]", p["n"]) + [p["n"]]:
            if nrm(parte):
                m.setdefault(nrm(parte), p["pt"])
    return m


def comarca(pueblo, M):
    for parte in [pueblo] + re.split(r"[/(),-]", pueblo or ""):
        pt = M.get(nrm(parte))
        if pt:
            return min(ZONAS, key=lambda z: (pt[0] - z[1]) ** 2 + ((pt[1] - z[2]) * .74) ** 2)[0]
    return ""


def main():
    try:
        ant = json.loads(urllib.request.urlopen(urllib.request.Request(ANTES + "?t=%d" % time.time(), headers=UA), timeout=30).read())
        guardadas = {o["num"]: o for o in ant.get("ofertas", [])}
    except Exception:
        ant, guardadas = {}, {}
    print("Leyendo la lista de ofertas del SNE…")
    L = lista()
    if len(L) < (5 if PRUEBA else 20):
        print("Solo %d ofertas: algo ha cambiado en la web del SNE. No se publica nada." % len(L)); return 1
    M = mapa_pueblos()
    nuevas = 0
    hoy = datetime.utcnow().strftime("%Y-%m-%dT%H:%MZ")      # cuándo la vio el robot por primera vez (para «nuevas»)
    for o in L:
        o["z"] = comarca(o["pueblo"], M)
        o["url"] = BASE + "empleo/%d" % o["id"]
        g = guardadas.get(o["num"])
        if g and g.get("f"):
            o["f"], o["vista"] = g["f"], g.get("vista", hoy)
        else:
            if PRUEBA and nuevas >= 3:
                continue
            try:
                time.sleep(PAUSA)
                o["f"] = ficha(o)
            except Exception as e:
                print("  ficha %s sin leer: %s" % (o["num"], e)); o["f"] = {}
            o["vista"] = hoy
            nuevas += 1
    J = {"gen": int(time.time()), "total": len(L), "fuente": "Servicio Navarro de Empleo – Nafar Lansare (Gobierno de Navarra)",
         "web": LISTA, "ofertas": L}
    if PRUEBA:
        print(json.dumps(L[:4], ensure_ascii=False, indent=1))
        print("Total: %d ofertas · fichas nuevas leídas: %d · sin comarca: %s" % (
            len(L), nuevas, sorted({o["pueblo"] for o in L if not o["z"]})))
        return 0
    os.makedirs(PUB, exist_ok=True)
    json.dump(J, open(os.path.join(PUB, "ofertas.json"), "w", encoding="utf-8"), ensure_ascii=False, separators=(",", ":"))
    print("Publicado: %d ofertas abiertas (%d fichas nuevas)" % (len(L), nuevas))
    open("cambio", "w").write("ok")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
