"""Federaciones que se leen solas (22 dic. 2026). Los enlaces salen de la hoja «federaciones cartelera» de Pedro.
Lo usa tools/deporte.py. Cada fuente va por separado: si una falla, se conservan sus citas anteriores.
  · Voleibol (fenavoley.com): Euskal Liga (solo partidos con equipo navarro), Liga Navarra sénior y Juegos Deportivos juvenil,
    cadete e infantil (sin equipos D, E, F…), con resultados. Las ligas de la temporada se buscan en su menú. Ids «vol».
  · Ajedrez (fnajedrez.com): su calendario iCal. Fuera la pre-tecnificación, el circuito escolar y los mundiales. Ids «aje».
  · Judo (fnjudo.com/agenda): fuera cursos y exámenes. Ids «jud».
  · Otras federaciones con la misma página de «agenda»: la mayoría la tienen hoy sin citas próximas; si publican
    una competición, entra sola. Ids «ag-<federación>-».
  · Vigilante de calendarios en PDF o imagen (tenis, triatlón, natación, tiro…): esos no se pueden leer sin riesgo de
    equivocarse. Si cambian, se apunta en deporte/calendarios_pdf.json y tools/admin_pendientes.py avisa a los administradores."""
import datetime, hashlib, html, json, os, re, sys, urllib.parse, urllib.request

UA = {"User-Agent": "Mozilla/5.0 (BasatiNA)"}
HOY = datetime.date.today()
hoy, desde = HOY.isoformat(), (HOY - datetime.timedelta(days=7)).isoformat()
MES = {m: i + 1 for i, m in enumerate("enero febrero marzo abril mayo junio julio agosto septiembre octubre noviembre diciembre".split())}
nombre = lambda s: s   # deporte.py pone aquí la suya

def get(u, n=60):
    return urllib.request.urlopen(urllib.request.Request(u, headers=UA), timeout=n).read().decode("utf-8", "replace")
def limpio(s):
    return re.sub(r"\s+", " ", html.unescape(re.sub(r"<[^>]+>", " ", s or ""))).strip()
def ident(pre, *c):
    return pre + hashlib.md5("|".join(c).encode()).hexdigest()[:10]

# ---------------- VOLEIBOL ----------------
VOL = "https://www.fenavoley.com"
NAVARROS = re.compile(r"villoslada|ibararte|navarvoley|universidad de navarra|escolapios|ciudadela|noain|noáin|ega boleibol|jesuitinas|azagresa", re.I)
LIGAS_VOL = [  # (trozo de la dirección, nombre, orden, género, categoría, solo partidos con equipo navarro)
    ("euskal-liga-1-masculina", "Euskal Liga 1ª División masculina", 4, "m", "", True),
    ("euskal-liga-2-femenina-a", "Euskal Liga 2ª División femenina · Grupo A", 5, "f", "", True),
    ("euskal-liga-2-femenina-b", "Euskal Liga 2ª División femenina · Grupo B", 5, "f", "", True),
    ("liga-navarra-senior", "Liga Navarra sénior", 6, "x", "", False),
    ("jdn-juvenil-mixto", "JDN Juvenil mixto", 8, "x", "Juvenil", False),
    ("jdn-juvenil", "JDN Juvenil", 7, "x", "Juvenil", False),
    ("jdn-cadete", "JDN Cadete", 9, "x", "Cadete", False),
    ("jdn-infantil", "JDN Infantil", 10, "x", "Infantil", False)]
def eq_vol(n):
    n = limpio(n).replace("N.VILLOSLADA", "NAVARRO VILLOSLADA").replace("C.D.Ibararte", "C.D. Ibararte").replace("Club Deportivo Universidad de Navarra", "Universidad de Navarra")
    n = re.sub(r"^UNAV( (JUV|CAD|INF)\w*\.?)?$", "UNIVERSIDAD DE NAVARRA", n)
    fin = ""
    for p, f in ((r" CAD-JUV MIX(TO)?$", " (mixto)"), (r" CAD-JUV MASC\.?$", " (masc.)"), (r" MIXTO$", " (mixto)"), (r" CAD( MASC)?\.?$", " cadete"), (r" JUV MASC\.?$", " juvenil"), (r" MASC\.?$", " (masc.)"), (r" FEM\.?$", " (fem.)")):
        if re.search(p, n):
            n, fin = re.sub(p, "", n), f; break
    return nombre(n).replace("Noain", "Noáin").replace("Natacion", "Natación").replace("Ika Gasteiz Bk", "IKA Gasteiz BK").replace("Cv ", "C.V. ").replace("Zke ", "ZKE ").replace("Udapa ", "UDAPA ") + fin
def lug_vol(s):
    s = limpio(s).replace(", Tolosa, Tolosa", ", Tolosa").replace("Escolapios Pamplona, Pamplona", "Escolapios, Pamplona")
    if s and s == s.upper():
        s = nombre(s.replace("IES NAV. ", "IES NAVARRO ").replace("M. INDURAIN", "MIGUEL INDURAIN").replace("/LIZARRA", "-LIZARRA"))
        for a, b in (("Pol. ", "Polideportivo "), ("Unav,", "Universidad de Navarra,"), ("Natacion", "Natación"), ("Noain", "Noáin")):
            s = s.replace(a, b)
    return s
def traer_voley():
    menu = get(VOL + "/")
    enl = {}
    for m in re.finditer(r"/contenido/\d+/([a-z0-9-]+)-(\d\d)-(\d\d)(?=[\"'?#])", menu + get(VOL + "/contenido/298/liga-navarra-26-27")):
        if int(m[2]) + 1 == int(m[3]):
            enl.setdefault(m[1], {})[int(m[2])] = VOL + m[0]
    out, ids, leidas = [], set(), 0
    for clave, comp, o, gen, cat, solo in LIGAS_VOL:
        if clave not in enl:
            print("  voleibol: no aparece", clave); continue
        ini = max(enl[clave]); url = enl[clave][ini]; h = get(url); leidas += 1
        for b in re.split(r'<div class="gas-partido">', h)[1:]:
            q = re.search(r'gas-cuando">(.*?)</div>', b, re.S)
            m = re.search(r"(\d\d)/(\d\d)(?:\s*·\s*(\d\d:\d\d))?", limpio(q[1]) if q else "")
            e = re.findall(r'<span class="gas-eq[^"]*">(.*?)</span>', b, re.S)
            if not m or len(e) != 2:
                continue   # sin fecha todavía
            f = datetime.date(2000 + ini + (int(m[2]) < 8), int(m[2]), int(m[1])).isoformat()
            l, v = eq_vol(e[0]), eq_vol(e[1])
            if f < desde or not l or not v or "descans" in (l + v).lower():
                continue
            if solo and not (NAVARROS.search(l) or NAVARROS.search(v)):
                continue
            if cat and any(re.search(r" [D-Z]( \(.*\)| cadete| juvenil| infantil)?$", n) for n in (l, v)):
                continue
            s = re.search(r'gas-sets">\s*(\d+)\s*-\s*(\d+)', b)
            lug = [limpio(x) for x in re.findall(r'<div class="gas-det">(.*?)</div>', b, re.S)]
            lug = [t for t in lug if not re.match(r"\d+-\d+\b", t)]   # a veces ahí van los tanteos de los sets
            i = ident("vol", comp, l, v, f)   # la misma pareja puede jugar varias veces; el primer bloque se repite
            if i in ids: continue
            ids.add(i)
            x = {"id": i, "dep": "voley", "comp": comp, "o": o, "gen": gen, "loc": l, "vis": v, "f": f, "h": m[3] or "", "lugar": lug_vol(lug[0]) if lug else "",
                 "url": url, "res": "%s-%s" % (s[1], s[2]) if s else ""}
            if cat: x.update(cat=cat, gr="")
            out.append(x)
    if leidas < 4 or not out:
        raise ValueError("solo se han podido leer %d ligas" % leidas)
    return out

# ---------------- AJEDREZ ----------------
def traer_ajedrez():
    h = get("https://fnajedrez.com/?mec-ical-feed=1").replace("\r\n ", "").replace("\r", "")
    if "BEGIN:VEVENT" not in h: raise ValueError("el calendario no trae citas")
    G = {}
    for e in h.split("BEGIN:VEVENT")[1:]:
        c = lambda k: (re.search(r"^%s[^:\n]*:(.*)$" % k, e, re.M) or ["", ""])[1].replace("\\,", ",").strip()
        t, cat, d = html.unescape(c("SUMMARY")), c("CATEGORIES"), c("DTSTART")[:8]
        if not re.fullmatch(r"\d{8}", d) or re.search(r"tecnificaci|circuito escolar", cat, re.I) or re.search(r"mundial", t, re.I):
            continue
        base = re.sub(r"\s*[–-]\s*(Ronda|Día)\s*\d+\s*$", "", t)
        n = re.search(r"(Ronda|Día)\s*(\d+)\s*$", t)
        G.setdefault(base, []).append((datetime.date(int(d[:4]), int(d[4:6]), int(d[6:])), n and n[1] == "Ronda" and int(n[2]), c("URL")))
    out = []
    for base, L in G.items():
        L.sort(key=lambda z: z[0]); tr = []
        for z in L:   # días seguidos = una sola cita
            if tr and (z[0] - tr[-1][-1][0]).days <= 1: tr[-1].append(z)
            else: tr.append([z])
        for r in tr:
            a, b = r[0][0].isoformat(), r[-1][0].isoformat()
            if b < desde: continue
            rn = [z[1] for z in r if z[1]]
            loc = base + (" (ronda %d)" % rn[0] if len(rn) == 1 else " (rondas %d a %d)" % (min(rn), max(rn)) if rn else "")
            loc = re.sub(r"\bCto\.", "Campeonato", loc).replace(" – ", " · ")
            comp, o = (("Juegos Deportivos de Navarra", 6) if "Juegos Dep" in base else ("Campeonatos navarros", 4) if "Navarro" in base else ("Torneos", 5))
            x = {"id": ident("aje", base, a), "dep": "ajedrez", "comp": comp, "o": o, "gen": "x", "loc": loc, "vis": "", "f": a, "h": "", "lugar": "", "url": r[0][2] or "https://fnajedrez.com/agenda/", "res": ""}
            if b > a: x["ff"] = b
            out.append(x)
    return out

# ---------------- AGENDAS (misma web en muchas federaciones; dos diseños) ----------------
NO = re.compile(r"\b(curso|cursillo|examen|aula|charla|asamblea|formaci[oó]n|jornadas? t[eé]cnicas?|gala|reuni[oó]n|plazas|inscripci|homologaci|d[ií]a internacional|arbitraje|seminario)", re.I)
SI = re.compile(r"campeonato|\bcto\b|torneo|trofeo|\bcopa\b|supercopa|\bliga\b|\bjdn\b|juegos deportivos|\bopen\b|regata|memorial|marat[oó]n|travesía|partido|gran premio|concentraci[oó]n|\bstage\b|\bfase\b", re.I)
def agenda(web):
    h = get(web + "/agenda/")
    a, b = re.search(r'id="[^"]*grdEventosProximos"', h), re.search(r'id="[^"]*grdEventosPasados"', h)
    if not re.search(r"pasados", h, re.I): raise ValueError("no parece la agenda")
    if not a: return []   # sin citas próximas
    p, L = h[a.start():b.start() if b and b.start() > a.start() else len(h)], []
    for m in re.finditer(r'<a class="mt-event" href="([^"]+)">.*?<h3>(.*?)</h3>.*?datetime="(\d{4}-\d\d-\d\d)"(.*?)</a>', p, re.S):
        L.append((urllib.parse.urljoin(web, html.unescape(m[1])), limpio(m[2]), m[3], limpio(m[4])))
    for m in re.finditer(r"class=[\"']calendar[\"']>\s*(\d\d)\s*<em[^>]*>\s*(\d\d)\s*</em>.*?<h2[^>]*>\s*<a[^>]*href=\"([^\"]+)\"[^>]*>(.*?)</a>(.*?)</tr>", p, re.S):
        d = datetime.date(HOY.year, int(m[2]), int(m[1]))   # este diseño no pone el año: es la próxima vez que cae ese día
        if (HOY - d).days > 2: d = d.replace(year=d.year + 1)
        L.append((urllib.parse.urljoin(web + "/agenda/", html.unescape(m[3])), limpio(m[4]), d.isoformat(), limpio(m[5])))
    return L
def cita(pre, dep, web, url, tit, f, txt, comp, o, url_ok=True):
    m = re.search(r"d[ií]as? (\d{1,2})(?:,? \d{1,2})*(?: al?| y| e) (\d{1,2}) de (%s)" % "|".join(MES), txt, re.I)
    ff = ""
    if m and int(m[1]) == int(f[8:]) and MES[m[3].lower()] == int(f[5:7]) and int(m[2]) > int(m[1]):
        ff = f[:8] + "%02d" % int(m[2])
    h = re.search(r"(?:horario de|de|a partir de las|a las) (\d{1,2})[:.](\d\d)", txt, re.I)
    t = re.sub(r"[\s_.,]*\d{1,2}(?:\s*(?:y|-|al)\s*\d{1,2})?[-/]\d{1,2}[-/]\d{2,4}\s*$", "", tit).replace("_", " · ").strip(" .-_")
    t = nombre(t).replace("Pamlona", "Pamplona")
    lug = "Estadio Larrabide, Pamplona" if re.search("larrabide", txt, re.I) else ""
    if lug: t = re.sub(r"[\s.,]*Pamplona$", "", t)
    x = {"id": pre + re.sub(r"\D", "", url.split("/agenda/")[-1].split("/")[0]), "dep": dep, "comp": comp, "o": o, "gen": "x", "loc": t[:140], "vis": "", "f": f,
         "h": "%02d:%s" % (int(h[1]), h[2]) if h else "", "lugar": lug, "url": url, "res": ""}
    if ff: x["ff"] = ff
    return x
def traer_judo():
    w, out = "https://www.fnjudo.com", []
    for url, tit, f, txt in agenda(w):
        if NO.search(tit): continue
        if not re.search(r"horario de \d", txt):
            try:
                d = get(url); i = d.find("</h1>"); txt += " " + limpio(d[i:i + 6000])
            except Exception: pass
        ent = re.search(r"entrenamiento|stage", tit, re.I)
        comp, o = ("Entrenamientos abiertos", 6) if ent else ("Campeonatos navarros", 4) if "navarr" in tit.lower() and "supercopa" not in tit.lower() else ("Competiciones nacionales", 3)
        out.append(cita("jud", "judo", w, url, tit, f, txt, comp, o))
    return out
AGENDAS = {  # clave: (nombre, web, deporte en la app)
    "subacuaticas": ("Actividades subacuáticas", "https://www.fndas.com", "otros"), "badminton": ("Bádminton", "https://www.badmintonnavarra.com", "otros"),
    "invierno": ("Deportes de invierno", "https://www.fndi.es", "otros"), "espeleo": ("Espeleología", "https://www.fnespeleo.com", "otros"),
    "gimnasia": ("Gimnasia", "https://www.fednavgimnasia.es", "otros"), "halterofilia": ("Halterofilia", "https://www.halterofilianavarra.com", "otros"),
    "lucha": ("Lucha", "https://www.fnlucha.com", "otros"), "patinaje": ("Patinaje", "https://www.fnp.org", "otros"),
    "piraguismo": ("Piragüismo", "https://www.fenapi.es", "otros"), "remo": ("Remo", "https://www.fnavremo.com", "otros"),
    "rugby": ("Rugby", "https://www.fnrugby.com", "rugby"), "salvamento": ("Salvamento y socorrismo", "https://www.fnss.es", "otros"),
    "tenismesa": ("Tenis de mesa", "https://www.fntenisdemesa.com", "otros"), "karate": ("Kárate", "https://www.fnkarate.com", "otros"),
    "esgrima": ("Esgrima", "https://www.fnesgrima.com", "otros"), "pesca": ("Pesca", "https://www.fnpesca.com", "otros"), "vela": ("Vela", "https://www.federacionnavarradevela.com", "otros")}
def traer_agenda(k):
    nom, w, dep = AGENDAS[k]
    return [cita("ag-%s-" % k, dep, w, u, t, f, x, nom, 6) for u, t, f, x in agenda(w) if SI.search(t) and not NO.search(t)]

FUENTES = [("voleibol", lambda x: str(x.get("id", "")).startswith("vol"), traer_voley),
           ("ajedrez", lambda x: str(x.get("id", "")).startswith("aje"), traer_ajedrez),
           ("judo", lambda x: str(x.get("id", "")).startswith("jud"), traer_judo)]
for _k in AGENDAS:
    FUENTES.append(("agenda de " + _k, lambda x, p="ag-%s-" % _k: str(x.get("id", "")).startswith(p), lambda k=_k: traer_agenda(k)))

# ---------------- VIGILANTE DE CALENDARIOS EN PDF O IMAGEN ----------------
VIG = "deporte/calendarios_pdf.json"
VIGILA = {"Tenis": "https://fnt.es/calendario/", "Triatlón": "https://www.navarratriatlon.com/", "Natación": "https://www.fnn-nif.com/contenido/58/calendario--egutegia",
          "Natación artística": "https://www.fnn-nif.com/contenido/84/calendario--egutegia", "Natación máster": "https://www.fnn-nif.com/contenido/93/calendario--egutegia",
          "Tiro olímpico": "https://www.fnavarratirolimpico.com/calendarios/", "Automovilismo": "https://www.fenauto.com/calendario-ctos-navarros-automovilismo/",
          "Tiro con arco": "https://arconavarra.com/", "Pesca": "https://www.fnpesca.com/", "Vela": "https://www.federacionnavarradevela.com/"}
def vigila():
    try: V = json.load(open(VIG, encoding="utf-8"))
    except Exception: V = {}
    vis, nue = V.get("vistos", {}), [n for n in V.get("nuevos", []) if n.get("t", "") >= desde]
    for nom, pag in VIGILA.items():
        try:
            h = get(pag)
        except Exception as e:
            print("  vigilante: %s no responde (%s)" % (nom, str(e)[:60]), file=sys.stderr); continue
        L = {}
        for u in re.findall(r"""(?:href|src|data-[a-z-]+)=["']([^"']+?\.(?:pdf|jpe?g|png|xlsx?))["']""", h, re.I):
            u = urllib.parse.urljoin(pag, urllib.parse.unquote(html.unescape(u)))
            u = re.sub(r"^.*/mini\.ashx\?(?:.*&)?src=", "", u)   # miniatura de la misma imagen (natación): no es un calendario nuevo
            if re.search(r"calendario|egutegia", u.rsplit("/", 1)[-1], re.I) and not re.search(r"-\d+x\d+\.\w+$", u): L[u] = ""
        for u in L:   # tamaño y fecha: así se nota si cambian el archivo sin cambiarle el nombre
            try:
                r = urllib.request.urlopen(urllib.request.Request(urllib.parse.quote(u, safe=":/?=&%+"), headers=UA, method="HEAD"), timeout=40)
                L[u] = "%s %s" % (r.headers.get("Content-Length", ""), r.headers.get("Last-Modified", ""))
            except Exception: L[u] = vis.get(nom, {}).get(u, "")
        if not L: print("  vigilante: %s sin calendarios enlazados" % nom); continue
        if nom in vis:   # la primera vez solo se apunta lo que hay
            for u, s in L.items():
                if vis[nom].get(u) != s: nue.append({"id": ident("", nom, u, s), "nom": nom, "url": u, "t": hoy})
        vis[nom] = L
        print("  vigilante: %s, %d calendarios" % (nom, len(L)))
    json.dump({"nuevos": nue, "vistos": vis}, open(VIG, "w", encoding="utf-8"), ensure_ascii=False, indent=1)
    print("Calendarios nuevos o cambiados: %d" % len(nue))
