# Actualiza «Qué hacer → Deporte navarro» (deporte/partidos.json). Se ejecuta los domingos (22:00), lunes y miércoles (7:00).
#  · Pelota: cartelera de la Federación Navarra de Pelota (fnpelota.com). Solo el Campeonato
#    Navarro de Clubes (sénior) de División de Honor, 1ª y 2ª; fuera Juegos Deportivos (escolares).
#  · Baloncesto: ligas sénior de la Federación Navarra de Baloncesto (2ª División, 1ª y 2ª Autonómica).
#  · Baloncesto vasco-navarro: 1ª y 2ª División de la Federación Vasca, solo partidos con equipo navarro.
#  · Balonmano (lo lee el HP, raspberry/deporte): ligas sénior de la Federación Navarra de Balonmano (1ª Nacional fem., 2ª Nacional masc.).
#  · Balonmano de cantera: juvenil, cadete, infantil y alevín (misma web), toda la temporada.
#  · Metido a mano el 20 dic. 2026 (se mantiene): atletismo (ids «atl»), Osasuna en LaLiga («osa»)
#    y Anaitasuna en División de Honor Plata («ana»).
#  · Metido a mano el 21 dic. 2026 (se mantiene): fútbol y fútbol sala de la Federación Navarra de Fútbol
#    («fnf», con categoría y grupo), ciclismo («cic») e hípica («hip»).
#  · Metido a mano el 22 dic. 2026 desde los archivos de las federaciones (se mantiene): voleibol («vol»), natación,
#    natación artística y máster («nat»), triatlón («tri»), tenis («ten»), tiro («tir»), judo («jud»), pádel («pad») y
#    pelota de enero a marzo («pem»: cada fecha se quita en cuanto el robot trae la cartelera de ese día).
#  Campos opcionales: «ff» = último día (torneos de varios días) y «prov» = 1 si la fecha es provisional.
#  · Voleibol, ajedrez, judo y las agendas de otras federaciones se leen solos: tools/deporte_feds.py (22 dic. 2026).
#  · El resto (lo metido a mano) se mantiene. Se guardan los partidos de los últimos 7 días (resultados).
#  · Si una fuente falla, se conservan sus partidos de la vez anterior.
#  Campo «o» = orden de la liga dentro de su deporte (1 = la más alta).
import hashlib, html, json, re, urllib.request, urllib.parse, datetime, os, base64, sys

PATH = "deporte/partidos.json"
UA = {"User-Agent": "Mozilla/5.0 (BasatiNA)"}
HOY = datetime.date.today()
hoy, desde, hasta = HOY.isoformat(), (HOY - datetime.timedelta(days=7)).isoformat(), (HOY + datetime.timedelta(days=75)).isoformat()

def get(url, data=None, headers=None, timeout=40):
    req = urllib.request.Request(url, data=data, headers={**UA, **(headers or {})})
    return urllib.request.urlopen(req, timeout=timeout).read().decode("utf-8", "replace")

SIGLAS = {"CB", "CD", "BM", "SK", "UDC", "KKE", "IES", "CBP", "CDB", "ECA", "AD", "MKE", "SM", "SF", "SD", "UD", "CF", "FS",
          "A", "B", "C", "D", "E", "F", "H", "M", "II", "III", "BKT", "SKT", "CBASK", "UPNA", "SCD", "AT", "BBK", "JDN"}
MINUS = {"de", "del", "la", "las", "los", "y", "el", "en"}
def nombre(s):
    """«VALLE DE EGÜES A  *» → «Valle de Egües A»"""
    s = re.sub(r"\s+", " ", (s or "").replace("*", "")).strip()
    if not s or s != s.upper():
        return s
    out = []
    for i, w in enumerate(s.split(" ")):
        base = re.sub(r"[^\wÑÁÉÍÓÚÜ]", "", w)
        if base in SIGLAS or re.fullmatch(r"[A-Z]\.?([A-Z]\.)+", w):
            out.append(w)
        elif i and w.lower() in MINUS:
            out.append(w.lower())
        else:
            out.append("/".join("-".join(p[:1].upper() + p[1:].lower() for p in q.split("-")) for q in w.split("/")))
    return " ".join(out)

# ---------------- PELOTA ----------------
URL_PEL = "https://fnpelota.com/pub/cartelera.asp?idioma=ca"
def comp_pelota(txt):
    t = re.sub(r"\s+", " ", txt.upper()).strip()
    if "JDN" in t or "CADETE" in t or "JUVENIL" in t or "INFANTIL" in t or "ALEVIN" in t or "BENJAMIN" in t:
        return None  # escolares / base
    parte = re.split(r"\s*-\s*", t, maxsplit=1)
    s = parte[1] if len(parte) > 1 and "CNC" in parte[0] else t
    liga, o = "", 4
    if re.search(r"\bDH\b|DIVISION DE HONOR", s):
        liga, o = "División de Honor", 1
    else:
        m = re.search(r"\b(\d)ª", s)
        if m:
            n = int(m.group(1))
            if n > 2 and "ELIMINATORIA" not in s:
                return None  # de 3ª para abajo, fuera
            if "ELIMINATORIA" not in s:
                liga, o = "%dª" % n, n + 1
    fase = ""
    for k, v in (("SEMIFINAL", "semifinales"), ("FINAL", "final"), ("ELIMINATORIA", "eliminatorias")):
        if k in s:
            fase = v; break
    esp = re.sub(r"\bDH\b|DIVISION DE HONOR|\b\d+ª|\bLIGA\b|SEMIFINALES?|\bFINAL\b|ELIMINATORIA|PELOTA LENTA|GRUPO \d+", " ", s)
    esp = re.sub(r"\s+", " ", esp).strip(" -")
    esp = esp.replace("MASCULINA", "masc.").replace("FEMENINA", "fem.").replace("FEMENINO", "fem.")
    esp = esp[:1].upper() + esp[1:].lower() if esp else "Pelota"
    esp = esp.replace("Pcorta", "Pala corta").replace("Pgoma", "Paleta goma")
    for a, b in (("Paleta goma f36m copa - paleta goma masc. parejas", "Paleta goma masc. parejas (Copa)"), ("Paleta cuero copa - paleta cuero parejas", "Paleta cuero parejas (Copa)"),
                 ("f30m", "frontón 30 m"), ("trinkete", "trinquete")):
        esp = esp.replace(a, b)
    nom = esp + (" · " + liga if liga else "") + (" · " + fase if fase else "")
    return nom, o

def traer_pelota():
    h = open(os.environ["PELOTA_HTML"], encoding="utf-8", errors="replace").read() if os.environ.get("PELOTA_HTML") else get(URL_PEL, timeout=60)
    out = []
    for row in re.findall(r"<tr[^>]*>(.*?)</tr>", h, re.S):
        cells = [html.unescape(re.sub(r"&nbsp;", " ", re.sub(r"<[^>]+>", "", c))).replace("\xa0", " ").strip()
                 for c in re.findall(r"<td[^>]*>(.*?)</td>", row, re.S)]
        if len(cells) < 7 or not re.match(r"\d{2}/\d{2}/\d{4}", cells[0]):
            continue
        c = comp_pelota(cells[6])
        if not c:
            continue
        p1, p2, a = cells[0].split("/")
        # la cartelera usa mes/día/año; si no cuadra, día/mes/año (la fecha más cercana a hoy)
        cand = []
        for mm, dd in ((p1, p2), (p2, p1)):
            try: cand.append(datetime.date(int(a), int(mm), int(dd)))
            except ValueError: pass
        fe = min(cand, key=lambda x: abs((x - HOY).days))
        m, d = "%02d" % fe.month, "%02d" % fe.day
        hm = re.match(r"\d{2}:\d{2}", cells[1])   # sin hora la web pone «- !Horario provisional»
        ident = cells[1][:5].replace(":", "") + cells[2] if hm else hashlib.md5("|".join(cells[4:7]).encode()).hexdigest()[:8]
        out.append({"id": "pel" + cells[0].replace("/", "") + ident,
                    "dep": "pelota", "comp": c[0], "o": c[1],
                    "loc": cells[4], "vis": cells[5], "f": "%s-%s-%s" % (a, m, d),
                    "h": hm.group(0) if hm else "", "lugar": "" if cells[3] in ("", "-") else cells[3], "url": URL_PEL, "res": "",
                    **({"prov": 1} if "provisional" in cells[1] else {})})
    return out

# ---------------- BALONCESTO (Federación Navarra) ----------------
ESB = "https://esb.optimalwayconsulting.com/fnb/1/k1tEpEWUQKXh9qMvJVS2sWofAvrICVb1"
URL_FNB = "https://www.fnbaloncesto.com/resultados-y-clasificaciones/"
def esb(p):
    return json.loads(base64.b64decode(get(ESB + p, headers={"Accept": "application/json"}))).get("messageData") or []
CAT_BC = [  # (patrón del nombre de la categoría, nombre en la app, orden)
    (r"^segunda div masculina", "2ª División masculina (fase navarra)", 5),
    (r"^senior masculino 1", "1ª Autonómica masculina", 6),
    (r"^senior femenino 1", "1ª Autonómica femenina", 6),
    (r"^senior masculino 2", "2ª Autonómica masculina", 7),
    (r"^senior femenino 2", "2ª Autonómica femenina", 7),
    (r"^copa navarra masculina", "Copa Navarra masculina", 9),
    (r"^copa navarra femenina", "Copa Navarra femenina", 9),
]
def traer_baloncesto():
    clubs = esb("/Clubs/getActiveWeb")
    meses = sorted({(HOY + datetime.timedelta(days=d)).month for d in (-7, 0, 30, 60)})
    vistos, out = set(), []
    for cl in clubs:
        for mes in meses:
            try:
                lista = esb("/Match/getMatchClubMonth/%s/%d/T" % (cl["id"], mes))
            except Exception:
                continue
            for m in lista:
                cat = re.sub(r"\s+", " ", (m.get("nameCategorySigned") or "")).strip().lower()
                ok = next((c for c in CAT_BC if re.search(c[0], cat)), None)
                if not ok or m.get("idMatch") in vistos or m.get("friendly") == "1":
                    continue
                f, h = (m.get("matchDay") or " ").split(" ")[0], (m.get("matchDay") or "  ").split(" ")[1][:5]
                if not (desde <= f <= hasta):
                    continue
                vistos.add(m["idMatch"])
                res = ""
                if f < hoy and m.get("localScore") not in (None, "") and m.get("visitorScore") not in (None, ""):
                    res = "%s-%s" % (m["localScore"], m["visitorScore"])
                lugar = nombre(m.get("nameField") or "")
                if m.get("nameTown"):
                    lugar += (", " if lugar else "") + m["nameTown"].strip()
                out.append({"id": "fnb" + str(m["idMatch"]), "dep": "balonc", "comp": ok[1], "o": ok[2],
                            "loc": nombre(m.get("nameLocalTeam")), "vis": nombre(m.get("nameVisitorTeam")),
                            "f": f, "h": "" if h == "00:00" else h, "lugar": lugar, "url": URL_FNB, "res": res})
    return out

# ---------------- BALONCESTO vasco-navarro (Federación Vasca: 1ª y 2ª División) ----------------
# Solo los partidos en los que juega un equipo navarro (club que no está en la lista de clubes vascos).
ESF = "https://esb.optimalwayconsulting.com/esf/1/GxgkvuHIaZfnRat0UN9xafd8TyzGDHjN"
URL_ESF = "https://basketbasko.com/es/liga-primera-nacional/"
def esf(p):
    return json.loads(base64.b64decode(get(ESF + p, headers={"Accept": "application/json"}, timeout=90))).get("messageData") or []
def traer_baloncesto_pv():
    vascos = {c["id"] for c in esf("/Clubs/getActiveWeb")}
    out = []
    for cat in esf("/CategoryRegistered/getVisibleWeb"):
        n = re.sub(r"\s+", " ", cat.get("categoryRegisteredName") or "").lower()
        if str(cat.get("zone")) != "1" or "(p.v.)" not in n.replace("( ", "(").replace(" )", ")"):
            continue
        fem = "fem" in n
        if n.startswith("prim"):
            comp, o = "1ª División %s (vasco-navarra)" % ("femenina" if fem else "masculina"), 4
        elif n.startswith("segunda"):
            comp, o = "2ª División %s (vasco-navarra)" % ("femenina" if fem else "masculina"), 5
        else:
            continue
        for gr in esf("/Competition/getCompetitionGroupVisibleWeb/%s" % cat["idCategoryRegistred"]):
            if "copa" in (gr.get("nameGrupCompetition") or "").lower():
                continue
            R = esf("/FCBQWeb/getAllGamesByGrupWithMatchRecords/%s" % gr["idGroup"])
            for r in ((R or {}).get("rounds") or {}).values():
                for m in (r.get("matches") or {}).values():
                    if m.get("idLocalClub") in vascos and m.get("idVisitorClub") in vascos:
                        continue
                    f, h = (m.get("matchDay") or " ").split(" ")[0], ((m.get("matchDay") or "  ").split(" ") + [""])[1][:5]
                    if not (desde <= f <= hasta):
                        continue
                    res = ""
                    if f < hoy and m.get("localScore") not in (None, "") and m.get("visitorScore") not in (None, ""):
                        res = "%s-%s" % (m["localScore"], m["visitorScore"])
                    lugar = nombre(m.get("nameField") or "")
                    if m.get("nameTown"):
                        lugar += (", " if lugar else "") + nombre(m["nameTown"])
                    out.append({"id": "fbv" + str(m["idMatch"]), "dep": "balonc", "comp": comp, "o": o,
                                "loc": nombre(m.get("nameLocalTeam")), "vis": nombre(m.get("nameVisitorTeam")),
                                "f": f, "h": "" if h == "00:00" else h, "lugar": lugar, "url": URL_ESF, "res": res})
    return out

# ---------------- BALONMANO (sénior y cantera) ----------------
# 22 dic. 2026: su web no contesta a GitHub, así que la lee el HP cada mañana y aquí se coge ya hecho. El código está en
# raspberry/deporte/balonmano.py; si el HP no tiene datos de los últimos 3 días, se intenta leer directamente.
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "raspberry", "deporte"))
import balonmano
URL_HP = os.environ.get("BALONMANO_URL", "https://basatina-rutas.tail90d42d.ts.net/radar/balonmano.json")
_HP = {}
def del_hp(clave, directo):
    if not _HP:
        try: _HP.update(json.loads(get(URL_HP)))
        except Exception as e: print("balonmano: el HP no da datos (%s)" % str(e)[:80], file=sys.stderr); _HP["gen"] = 0
    if datetime.datetime.now().timestamp() - _HP.get("gen", 0) < 3 * 86400 and isinstance(_HP.get(clave), list):
        print("  (desde el HP)"); return _HP[clave]
    return directo()
def traer_balonmano(): return del_hp("senior", balonmano.traer_balonmano)
def traer_cantera(): return del_hp("cantera", balonmano.traer_cantera)

# ---------------- Mezclar ----------------
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import deporte_feds
deporte_feds.nombre = nombre
G = {"partidos": []}
if os.path.exists(PATH):
    try: G = json.load(open(PATH))
    except Exception: pass
viejos = G.get("partidos", [])
FUENTES = [("pelota", lambda x: str(x.get("id", "")).startswith("pel"), traer_pelota),
           ("baloncesto", lambda x: str(x.get("id", "")).startswith("fnb"), traer_baloncesto),
           ("baloncesto vasco-navarro", lambda x: str(x.get("id", "")).startswith("fbv"), traer_baloncesto_pv),
           ("balonmano", lambda x: str(x.get("id", "")).startswith("bm"), traer_balonmano),
           ("balonmano cantera", lambda x: str(x.get("id", "")).startswith("can"), traer_cantera)] + deporte_feds.FUENTES
P = [x for x in viejos if not any(es(x) for _, es, _ in FUENTES)]
for nom, es, traer in FUENTES:
    try:
        nuevos = traer()
        print("%s: %d partidos" % (nom, len(nuevos)))
    except Exception as e:
        nuevos = [x for x in viejos if es(x)]
        print("%s: ERROR (%s), se conservan %d" % (nom, e, len(nuevos)), file=sys.stderr)
    P += nuevos
dias_pel = {x["f"] for x in P if str(x.get("id", "")).startswith("pel")}
P = [x for x in P if not (str(x.get("id", "")).startswith("pem") and x.get("f") in dias_pel)]
# 10 dic. 2026: lo apuntado a mano de deporte adaptado, rural y pádel se guarda 60 días (hay pocos partidos)
desde60 = (HOY - datetime.timedelta(days=60)).isoformat()
P = [x for x in P if (x.get("ff") or x.get("f", "")) >= (desde60 if x.get("dep") in ("adaptado", "rural", "padel") else desde)]
# 21 dic. 2026 (Pedro): «fuera todo lo que queda debajo de infantil; seguimos a los primeros equipos, a los
# segundos y como mucho al tercero». Fuera las categorías de críos y los partidos en los que juega el cuarto
# equipo de un club o más («D», «E», «F»…). Se aplica a todo, también a lo metido a mano.
FUERA_CAT = ("Alevín", "Benjamín", "Fútbol base femenino")
# 22 dic. 2026 (Pedro): de cada deporte, las ligas por encima de las navarras y las primeras ligas navarras. En fútbol se
# van las «Segunda» de base (Juvenil, Cadete e Infantil); Primera Regional se queda porque juegan los equipos de los pueblos.
FUERA_LIGA = re.compile(r"^Segunda (Juvenil|Cadete|Infantil)", re.I)
def letra(n):
    m = re.search(r'\s["“]?([A-Z])["”]?$', (n or "").strip())
    return m.group(1) if m else ""
def vale(x):
    if x.get("cat") in FUERA_CAT: return False
    if x.get("dep") == "futbol" and FUERA_LIGA.search(x.get("comp") or ""): return False
    if x.get("vis") and x.get("dep") in ("futbol", "sala", "balonm", "balonc"):
        return all(letra(n) in ("", "A", "B", "C") for n in (x.get("loc"), x.get("vis")))
    return True
P = [x for x in P if vale(x)]
P.sort(key=lambda x: (x.get("f", ""), x.get("h") or "99", x.get("dep", "")))
json.dump({"partidos": P}, open(PATH, "w"), ensure_ascii=False, indent=1)
print("Total: %d partidos" % len(P))
try: deporte_feds.vigila()
except Exception as e: print("vigilante: ERROR", e, file=sys.stderr)
