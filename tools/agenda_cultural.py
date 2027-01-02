# Agenda cultural de Navarra para la app (agenda/cultura.json).
# 20 dic. 2026: este robot se llamaba tools/cultura.py; el 9 dic. «Cultura y arte» usó el mismo nombre y lo borró sin querer,
# y la agenda dejó de actualizarse (última vez: 7 dic.). Recuperado con nombre propio. Workflow: agenda-cultural.yml.
# Junta dos agendas públicas:
#   · Cultura Navarra (Gobierno de Navarra): https://www.culturanavarra.es/es/agenda  (día a día, toda Navarra)
#   · Ayuntamiento de Pamplona: https://www.pamplona.es/actualidad/eventos  (solo los del tema «Cultura»)
#   · Red de Teatros de Navarra: https://redteatrosnavarra.com/es/agenda (23 dic. 2026, la encontró Pedro): teatros y casas de
#     cultura de los pueblos, con sala, precio e idioma. Su robots.txt pide 10 segundos entre páginas y se respeta.
# Los eventos que se meten a mano desde la app (id sin prefijo «cn»/«pa»/«rt») se conservan siempre.
# Si una fuente falla, se quedan sus eventos anteriores.
import html, json, os, re, sys, time, datetime, urllib.request
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from reglas_noticias import prohibida   # 2 dic. 2026 (Pedro): nada de toros en la agenda, ni nada de lo que nunca se publica

PATH = "agenda/cultura.json"
UA = {"User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) Chrome/120 Safari/537.36 BasatiNA"}
HOY = datetime.date.today()
DIAS = int(os.environ.get("CULTURA_DIAS", "45"))   # cuántos días hacia delante
HASTA = HOY + datetime.timedelta(days=DIAS)

def get(url, enc="utf-8", timeout=40):
    for i in range(3):
        try:
            with urllib.request.urlopen(urllib.request.Request(url, headers=UA), timeout=timeout) as r:
                return r.read().decode(enc, "replace")
        except Exception as e:
            err = e; time.sleep(2 + i * 3)
    raise err

def txt(s):
    return re.sub(r"\s+", " ", html.unescape(re.sub(r"<[^>]+>", " ", s or ""))).strip()

def cat_de(s):
    s = (s or "").lower()
    for c, pat in (("coro", r"\bcoro|coral|abesbatza"), ("concierto", r"concierto|música|musica|kontzert|recital|orquesta|gaita|jota"),
                   ("danza", r"danza|ballet|dantza"), ("cine", r"\bcine|proyecci|película|documental|zine"),
                   ("teatro", r"teatro|títeres|titeres|monólogo|monologo|circo|narraci|cuentacuentos|clown|antzerki"),
                   ("expo", r"exposici|arte contempor|instalaci|pintura|escultura|erakusket|fotograf"),
                   ("taller", r"\btaller(es)?\b|\btailerr"),
                   ("charla", r"conferencia|charla|mesa redonda|presentaci|encuentro|club de lectura|coloquio|jornada|congreso|recital poético|poes")):
        if re.search(pat, s):
            return c
    return "otros"

NOCULT = r"mercadillo|semana de los bares|bares rojillos|escuela de formaci|\bcursos?\b|inscripci|feria de|campeonato|carrera|torneo"

def ymd(d, m, y):
    return "%04d-%02d-%02d" % (int(y), int(m), int(d))

# ---------------- Cultura Navarra ----------------
def traer_cn():
    ev = {}
    fallos = 0
    ok = 0
    d = HOY
    while d <= HASTA:
        try:
            h = get("https://www.culturanavarra.es/es/agenda/" + d.isoformat(), enc="cp1252")
            ok += 1
        except Exception as e:
            print("cn", d, e); d += datetime.timedelta(days=1); fallos += 1
            if fallos >= 3 and not ok: break   # si rechaza tres días seguidos, no se insiste con los otros 42
            continue
        for b in h.split('<div class="agenda_evento')[1:]:
            a = re.search(r'<h4><a href="([^"]+)">(.*?)</a>', b, re.S)
            if not a:
                continue
            url = "https://www.culturanavarra.es/" + a.group(1).lstrip("/")
            if url in ev:
                continue
            fe = re.findall(r"(\d\d)/(\d\d)/(\d{4})", txt((re.search(r'class="fecha">(.*?)</span>', b, re.S) or [None, ""])[1]))
            if not fe:
                continue
            f = ymd(*fe[0]); ff = ymd(*fe[-1]) if len(fe) > 1 else ""
            tipo = txt((re.search(r"<h3>(.*?)</h3>", b, re.S) or [None, ""])[1])
            loc = txt((re.search(r'class="localidad">(.*?)</div>', b, re.S) or [None, ""])[1])
            ent = txt((re.search(r'class="entradilla">(.*?)</div>', b, re.S) or [None, ""])[1])
            # «ARTAJONA» / «MENDAVIA Vestíbulo Ayuntamiento» / «Biblioteca de Navarra. Sala…» (en Pamplona)
            w = loc.split(" "); k = 0
            while k < len(w) and (w[k] == "/" or (len(w[k]) > 1 and w[k] == w[k].upper() and re.search(r"[A-ZÁÉÍÓÚÑ]", w[k]))):
                k += 1
            pueblo = " ".join(w[:k]).title().replace(" / ", "/") if k else ""
            lugar = " ".join(w[k:]).strip(" .")
            if not pueblo and " - " in loc:
                pueblo, lugar = [x.strip(" .") for x in loc.split(" - ", 1)]
            if not pueblo and re.search(r"Biblioteca de Navarra|Archivo Real|Museo de Navarra|Filmoteca|Baluarte|Gayarre|Ciudadela|Planetario", loc):
                pueblo = "Pamplona"
            ev[url] = {"id": "cn" + re.sub(r"[^a-z0-9]", "", a.group(1).split("/")[-1])[:40] + f.replace("-", ""),
                       "t": txt(a.group(2)).strip("“”\"« »"), "cat": cat_de(tipo + " " + ent), "f": f, "ff": ff if ff != f else "", "h": "",
                       "lugar": lugar, "pueblo": pueblo, "url": url, "desc": (ent if ent.lower() != tipo.lower() else "")[:160], "src": "Cultura Navarra"}
        d += datetime.timedelta(days=1)
        time.sleep(0.4)
    # 20 dic. 2026: si la web no ha contestado ningún día (desde el 7 dic. devuelve 403 a los servidores de GitHub),
    # es un fallo de la fuente: así se conservan sus eventos anteriores en vez de borrarlos
    if not ev and ok == 0:
        raise RuntimeError("Cultura Navarra no ha contestado ningún día")
    # hora y entradilla de los de un solo día (en la ficha)
    for e in ev.values():
        if e["ff"]:
            continue
        try:
            h = get(e["url"], enc="cp1252")
            m = re.search(r"\d{4}\s*-\s*(\d{1,2}:\d\d)\s*h", txt(h))
            if m and m.group(1).zfill(5) != "00:00":
                e["h"] = m.group(1).zfill(5)
        except Exception as x:
            print("cn ficha", e["url"], x)
        time.sleep(0.3)
    return list(ev.values())

# ---------------- Ayuntamiento de Pamplona ----------------
def traer_pa():
    out, vistos = [], set()
    for p in range(0, 40):
        h = get("https://www.pamplona.es/actualidad/eventos?page=%d" % p)
        arts = h.split('<div class="views-row"><article')[1:]
        if not arts:
            break
        pasado = 0
        for a in arts:
            t = re.search(r'<h3><a href="([^"]+)"[^>]*>(.*?)</a>', a, re.S)
            if not t:
                continue
            temas = re.findall(r">([^<>]+)</a>", (re.search(r"field--name-field-theme.*?</section>", a, re.S) or [""])[0])
            if "Cultura" not in temas:
                continue
            if re.search(NOCULT, txt(t.group(2)), re.I):
                continue
            ds = re.findall(r'<time datetime="(\d{4}-\d\d-\d\d)', a)
            if not ds:
                continue
            f, ff = ds[0], (ds[-1] if len(ds) > 1 and ds[-1] != ds[0] else "")
            if f > HASTA.isoformat():
                pasado += 1; continue
            if (ff or f) < HOY.isoformat():
                continue
            url = "https://www.pamplona.es" + t.group(1)
            if url in vistos:
                continue
            vistos.add(url)
            ent = txt((re.search(r"field-event-info.*?<a [^>]*>([^<]+)</a>", a, re.S) or [None, ""])[1])
            parts = [x.strip() for x in txt(t.group(2)).split(" - ")]
            tipo = parts[0]
            if len(parts) >= 3:
                tit = " - ".join(parts[1:-1])
            elif len(parts) == 2:
                tit = parts[1]
            else:
                tit = parts[0]
            out.append({"id": "pa" + re.sub(r"[^a-z0-9]", "", t.group(1).split("/")[-1])[:40] + f.replace("-", ""), "t": tit, "cat": cat_de(txt(t.group(2))),
                        "f": f, "ff": ff, "h": "", "lugar": ent or (parts[-1] if len(parts) >= 3 else ""), "pueblo": "Pamplona", "url": url,
                        "desc": tipo if tipo != tit else "", "src": "Ayuntamiento de Pamplona"})
        if pasado == len(arts):
            break
        time.sleep(0.4)
    for e in out:
        if e["ff"]:
            continue
        try:
            m = re.search(r"\d{4}\s*-\s*(\d{1,2}:\d\d)\s*h", txt(get(e["url"]))[:3000])
            if m and m.group(1).zfill(5) != "00:00":
                e["h"] = m.group(1).zfill(5)
        except Exception as x:
            print("pa ficha", e["url"], x)
        time.sleep(0.3)
    return out

# ---------------- Red de Teatros de Navarra ----------------
RT = "https://redteatrosnavarra.com"
RT_CAT = {"teatro": "teatro", "danza": "danza", "musica": "concierto", "música": "concierto", "lirico": "concierto", "lírico": "concierto", "cine": "cine"}
RT_PUEBLO = {"Altsasu": "Alsasua", "Barañain": "Barañáin", "Berriain": "Beriáin"}
SINOPSIS = {}   # solo para que la IA clasifique; el texto es de cada compañía y no se copia en la app (va el enlace)
def rt_titulo(t):
    t = t.strip(" .")
    return t[:1] + t[1:].lower() if t == t.upper() and len(t) > 3 else t
def traer_rt():
    antes = {e["id"]: e for e in json.load(open(PATH)).get("eventos", []) if str(e.get("id", "")).startswith("rt")} if os.path.exists(PATH) else {}
    ev = {}
    for p in range(0, 15):
        if p: time.sleep(10)
        h = get(RT + "/es/agenda" + ("?page=%d" % p if p else ""))
        B = re.split(r'<li class="views-fluid-grid-inline', h)[1:]
        if not B:
            if p == 0: raise RuntimeError("la agenda de la Red de Teatros sale vacía")
            break
        dias = []
        for b in B:
            a = re.search(r'views-field-title">.*?<a href="([^"]+)"[^>]*>(.*?)</a>', b, re.S)
            n = re.search(r"-(\d+)$|/node/(\d+)$", a.group(1)) if a else None
            if not n: continue
            tipo = txt((re.search(r'vocabulary-iconos">\s*<h2>(.*?)</h2>', b, re.S) or [None, ""])[1])
            pu = txt((re.search(r'localidad-navarra">\s*<div class="field-content">(.*?)</div>', b, re.S) or [None, ""])[1])
            pu = re.sub(r"\s*\(.*?\)", "", pu).split(" / ")[0].strip(); pu = RT_PUEBLO.get(pu, pu)
            idi = txt((re.search(r'idioma-evento">\s*<div class="field-content">(.*?)</div>', b, re.S) or [None, ""])[1]).replace("Función:", "").strip()
            for f, hh in re.findall(r'content="(\d{4}-\d\d-\d\d)T(\d\d:\d\d)', b):
                dias.append(f)
                if not HOY.isoformat() <= f <= HASTA.isoformat(): continue
                i = "rt" + (n[1] or n[2]) + "-" + f.replace("-", "")
                ev[i] = {"id": i, "t": rt_titulo(txt(a.group(2))), "cat": RT_CAT.get(tipo.lower()) or cat_de(tipo), "f": f, "ff": "", "h": "" if hh == "00:00" else hh,
                         "lugar": "", "pueblo": pu, "url": RT + a.group(1), "desc": "Función en " + idi.lower() if idi else "", "src": "Red de Teatros de Navarra"}
        if dias and min(dias) > HASTA.isoformat(): break
    # la ficha (sala, precio, si se cancela) se lee una vez; la de los próximos 3 días se repasa a diario por si se cancela
    cerca = (HOY + datetime.timedelta(days=3)).isoformat(); leidas = 0
    for i, e in sorted(ev.items(), key=lambda z: (z[1]["f"], z[1]["h"])):
        v = antes.get(i)
        if v and v.get("lugar"):
            for k in ("lugar", "precio", "desc"):
                if v.get(k): e[k] = v[k]
            if e["f"] > cerca: continue
        if leidas >= 60: continue   # unos 10 minutos; lo que falte, mañana
        leidas += 1; time.sleep(10)
        try:
            h = get(e["url"])
        except Exception as x:
            print("rt ficha", e["url"], x); continue
        c = lambda n: txt((re.search(r'field-name-field-%s .*?<div class="field-item even">(.*?)</div>' % n, h, re.S) or [None, ""])[1])
        if c("espectaculo-cancelado-bool") or c("espectaculo-aplazado"):
            print("rt cancelado o aplazado:", e["t"], e["f"]); e["fuera"] = 1; continue
        e["lugar"] = c("recinto-escenico")
        P = [float(x.replace(".", "").replace(",", ".")) for x in re.findall(r"[\d.,]+(?=€)", c("precio-anticipada") + " " + c("precio-taquilla"))]
        idi = e["desc"].split(" · ")[0]
        pr = ""
        if P:
            q = lambda x: ("%.2f" % x).rstrip("0").rstrip(".").replace(".", ",")
            pr = "Gratis" if max(P) == 0 else "%s €" % q(max(P)) if min(P) == max(P) or min(P) == 0 else "%s € (en taquilla, %s €)" % (q(min(P)), q(max(P)))
        if pr: e["precio"] = pr
        e["desc"] = " · ".join(x for x in (idi, pr) if x)
        SINOPSIS[i] = txt((re.search(r'field-name-field-sinopsis .*?<div class="field-item even">(.*?)</div>', h, re.S) or [None, ""])[1])[:220]
    print("rt:", len(ev), "funciones ·", leidas, "fichas leídas")
    return [e for e in ev.values() if not e.get("fuera")]

# ---------------- juntar ----------------
old = json.load(open(PATH)) if os.path.exists(PATH) else {"eventos": []}
E = old.get("eventos", [])
manual = [e for e in E if not str(e.get("id", "")).startswith(("cn", "pa", "rt"))]
nuevos = {}
for pre, fn in (("cn", traer_cn), ("pa", traer_pa), ("rt", traer_rt)):
    try:
        L = fn(); print(pre, len(L), "eventos")
    except Exception as x:
        print("ERROR", pre, x); L = [e for e in E if str(e.get("id", "")).startswith(pre)]
    nuevos[pre] = L
norm = lambda s: re.sub(r"[^a-z0-9]", "", html.unescape(s or "").lower().translate(str.maketrans("áéíóúüñ", "aeiouun")))
# si un evento de Pamplona ya sale en Cultura Navarra (mismo día y título), se queda el de Cultura Navarra
cnk = [(e["f"], norm(e["t"])) for e in nuevos["cn"] + [x for x in nuevos["rt"] if x["pueblo"].startswith("Pamplona")]]
pa = [e for e in nuevos["pa"] if not any(f == e["f"] and len(t) > 8 and (t in norm(e["t"]) or norm(e["t"]) in t) for f, t in cnk)]
# 27 dic. 2026: Baluarte, Teatro Gayarre y Navarra Arena se meten a mano con toda su programación. Cuando el Ayuntamiento publica después el mismo
# evento con otro título, no se repite: mismo día, mismo recinto y alguna palabra del título (de 4 letras o más) en común
SITIOS = ("baluarte", "navarraarena", "teatrogayarre")
palabras = lambda s: {norm(w) for w in re.findall(r"\w{4,}", s or "")} - {"concierto", "pamplona", "navarra", "espectaculo", "infantil", "temporada", "orquesta",
    "teatro", "musical", "danza", "gayarre", "pamplonesa", "para", "gran", "como", "desde", "sobre", "entre", "este", "esta"}
def ya_a_mano(e):
    return any(m.get("f") == e["f"] and any(x in norm(m.get("lugar")) and x in norm(e["lugar"]) for x in SITIOS)
               and palabras(m.get("t")) & palabras(e["t"]) for m in manual)
pa = [e for e in pa if not ya_a_mano(e)]
# 27 dic. 2026: lo sacado de las webs y programas de los ayuntamientos (ids «web») tampoco se repite cuando lo publica la Red de Teatros:
# mismo pueblo, mismo día y alguna palabra del título en común
def ya_en_web(e):
    return any(str(m.get("id", "")).startswith("web") and m.get("f") == e["f"] and norm(m.get("pueblo")) == norm(e.get("pueblo"))
               and (norm(m.get("t")) == norm(e["t"]) or palabras(m.get("t")) & palabras(e["t"])) for m in manual)
nuevos["rt"] = [e for e in nuevos["rt"] if not ya_en_web(e)]
ayer = (HOY - datetime.timedelta(days=1)).isoformat()
todo = [e for e in manual + nuevos["cn"] + pa + nuevos["rt"] if (e.get("ff") or e.get("f", "")) >= ayer]
vis, uni = set(), []
for e in todo:
    k = (e.get("f"), norm(e.get("t")), str(e.get("id", ""))[:2] == "rt" and e["id"])   # la misma obra puede ir a dos pueblos o tener dos pases
    if k not in vis:
        vis.add(k); uni.append(e)
todo = uni
# fuera los toros (corridas, ferias taurinas, vaquillas…) y lo demás que BasatiNA no publica nunca
# 20 dic. 2026 (Sonia y Pedro): se mira de qué va el evento (título y descripción), NO el sitio: un concierto de Navidad
# en una iglesia o una parroquia sí se publica. (Antes se miraba también el lugar y se quitaban esos conciertos.)
# 27 dic. 2026: los «Niños Cantores de Viena» son el nombre de un coro, no una noticia de menores
de_que_va = lambda e: re.sub(r"(?i)\bniños cantores\b", "coro", " ".join(str(e.get(k) or "") for k in ("t", "desc")))
fuera = [e for e in todo if prohibida(de_que_va(e))]
for e in fuera: print("  🚫", prohibida(de_que_va(e)), "·", e.get("t"))
todo = [e for e in todo if e not in fuera]
# 3 dic. 2026 (Pedro): lo que los administradores han movido desde la app (agenda/ajustes.json) manda
try:
    AJ = json.load(open("agenda/ajustes.json")).get("ev", {})
except Exception:
    AJ = {}

# 🤖 3 dic. 2026 (Pedro): la IA (la misma de las noticias, tools/ia.py) pone cada evento en su sitio: el tipo
# (concierto, teatro…) y si es para los peques. Cada evento se mira UNA sola vez y se guarda en agenda/ia_cats.json,
# así que solo gasta con los eventos nuevos (céntimos al mes). Lo que los administradores mueven a mano (AJ) manda
# sobre la IA. Los eventos metidos a mano desde la app no se tocan.
IA_PATH = "agenda/ia_cats.json"   # 3 dic. 2026: vaciado y rehecho con las instrucciones estrictas
CATS = ("concierto", "teatro", "charla", "expo", "coro", "cine", "danza", "taller", "otros")
SIS_IA = """Clasificas eventos de la agenda cultural de Navarra para la app BasatiNA. Para cada evento decides:
- "cat": el tipo, uno de estos: concierto (música en directo, recitales, orquestas, bandas, jotas), teatro (teatro,
  musicales, monólogos, circo, magia, títeres), charla (conferencias, presentaciones de libros, mesas redondas, clubes
  de lectura, visitas guiadas), expo (exposiciones), coro (coros y corales), cine (proyecciones, ciclos de cine,
  documentales), danza (danza, ballet, dantzas), taller (talleres) u otros (todo lo demás: ferias, fiestas, actividades).
- "pq": si sale en la pestaña «Para los peques» de la app. SÉ MUY ESTRICTO: la gran mayoría de eventos son 0.
  2 = dirigido a niños y niñas pequeños (hasta unos 12 años) o a familias con peques, y el texto lo deja claro:
      cuentacuentos, pintacaras, hinchables, títeres o teatro infantil, talleres infantiles, ludotecas, cine infantil,
      «para niños», «infantil», «familiar», edades como «de 3 a 8 años».
  1 = para todo el público, pero es de lo que se suele ir a ver con peques: belenes, cabalgata, Olentzero, Reyes,
      gigantes y cabezudos, comparsas, pasacalles y fiestas de calle navideñas.
  0 = todo lo demás (conciertos, teatro, exposiciones, charlas, danza, cine… normales), lo de jóvenes o
      adolescentes (Casa de la Juventud, Tarjeta Joven, Tarjeta Túnel…), las visitas escolares cerradas a colegios,
      y cualquier evento en el que dudes. Que un evento no tenga nada de adultos NO lo hace infantil.
Te paso una línea JSON por evento. Contesta SOLO con un objeto JSON {"<id>": {"cat": "...", "pq": 0|1|2}, ...}
con TODOS los ids que te paso, sin texto alrededor."""
try:
    IAC = json.load(open(IA_PATH, encoding="utf-8"))
except Exception:
    IAC = {}
falta = [e for e in todo if str(e.get("id", "")).startswith(("cn", "pa", "rt")) and e["id"] not in IAC and e["id"] not in AJ]
if falta and os.environ.get("ANTHROPIC_API_KEY"):
    from ia import llamar, json_de, IAError, avisar_error
    for i in range(0, len(falta), 40):
        lote = falta[i:i + 40]; ids = {e["id"] for e in lote}
        texto = "\n".join(json.dumps({"id": e["id"], "t": (e.get("t") or "")[:160], "desc": (SINOPSIS.get(e["id"]) or e.get("desc") or "")[:220],
                                      "lugar": (e.get("lugar") or "")[:80]}, ensure_ascii=False) for e in lote)
        try:
            r = json_de(llamar(SIS_IA, texto, max_tokens=40 * len(lote) + 300))
        except IAError as x:
            avisar_error(x); break
        for k, v in (r.items() if isinstance(r, dict) else []):
            if k in ids and isinstance(v, dict) and v.get("cat") in CATS and v.get("pq") in (0, 1, 2):
                IAC[k] = {"cat": v["cat"], "pq": v["pq"]}
    print("IA: clasificados", sum(1 for e in falta if e["id"] in IAC), "de", len(falta), "eventos nuevos")
vivos = {e.get("id") for e in todo}
IAC = {k: v for k, v in IAC.items() if k in vivos}   # se olvida de los eventos que ya han pasado
json.dump(IAC, open(IA_PATH, "w", encoding="utf-8"), ensure_ascii=False, indent=0)
for e in todo:
    a = IAC.get(e.get("id"))
    if a:
        e["cat"], e["pq"] = a["cat"], a["pq"]
for e in todo:
    a = AJ.get(e.get("id"))
    if a:
        if a.get("cat"): e["cat"] = a["cat"]
        if "pq" in a: e["pq"] = a["pq"]
todo.sort(key=lambda e: (e["f"], e.get("h") or "99", e["t"]))
os.makedirs("agenda", exist_ok=True)
json.dump({"eventos": todo, "act": time.strftime("%Y-%m-%d %H:%M")}, open(PATH, "w"), ensure_ascii=False, indent=1)
print(len(todo), "eventos en total ·", len(manual), "a mano ·", len(nuevos["cn"]), "Cultura Navarra ·", len(pa), "Pamplona ·", len(nuevos["rt"]), "Red de Teatros")
