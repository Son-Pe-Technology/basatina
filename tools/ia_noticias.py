"""
📰🤖 Noticias propias de BasatiNA escritas con IA (23 nov. 2026). Lo ejecuta .github/workflows/ia.yml.

  python3 tools/ia_noticias.py   ->  priv/ia_borradores.json  (repositorio PRIVADO Son-Pe-Technology/basatina-borradores)

Los borradores van al repositorio privado para que nadie los vea antes de revisarlos. Las que publicáis
desde la app pasan a noticias/ia_publicadas.json (público).

Qué hace:
  1. Coge los titulares de las últimas 24 h (noticias/noticias.json, que prepara tools/noticias.py).
  2. La IA agrupa los que cuentan LO MISMO en al menos 2 medios distintos.
  3. De cada grupo lee el texto SOLO de los medios de LEER (los que no prohíben la minería de textos,
     comprobado el 23 nov. 2026 con tools/ia_medios.py; Diario de Navarra, SER y COPE lo prohíben).
     De los demás medios usa solo el titular (eso siempre se puede).
  4. La IA escribe una noticia corta CON SUS PALABRAS y compara los datos entre medios.
  5. Se comprueba que no copia frases (8 palabras seguidas iguales que un medio = duda).
  6. Se guarda como «borrador» (o «duda» si algo no cuadra).
  7. PUBLICACIÓN SOLA (23 nov. 2026, lo pidió Pedro): la IA hace una pasada más a cada borrador pendiente:
     quita o deja en general los datos que no coinciden, reescribe frases copiadas y mira si ya está publicada.
     Solo la publica sola (noticias/ia_publicadas.json, con "auto": true) si después NO le queda ninguna duda,
     la cuentan 2 medios o más, no copia frases y no lleva datos de particulares.
     24 nov. 2026 (Pedro): más autónoma. Si copia frases o se le cuela un dato personal, se le pide que lo
     reescriba hasta 3 veces. Los sucesos normales salen solos pero ANÓNIMOS (sin nombres, edades, nacionalidad,
     calle ni matrículas: lo comprueba el código, no solo la IA). Los GRAVES (muertes, delitos sexuales, menores,
     armas, malos tratos, casos de violencia machista) van siempre a mano. Los borradores caducan a las 48 h,
     las repetidas se descartan solas y las categorías salen de una lista fija (CATS). Si no, se queda para revisar
     a mano en Administrador (y llega un aviso al correo). En la app hay un botón «Retirar» por si algo sale mal.
     Para apagarla: variable IA_AUTO=0 en el workflow.
Reglas que se le dan a la IA: sin política, sin nombres ni datos personales de particulares, solo hechos
que digan las fuentes, siempre «según…», nada inventado.
"""
import json, os, re, sys, html, hashlib, datetime, urllib.request, urllib.robotparser, urllib.parse, unicodedata
sys.path.insert(0, os.path.dirname(__file__))
from ia import llamar, json_de, avisar, avisar_error, IAError
from reglas_noticias import prohibida, PROTESTA   # temas que no se publican NUNCA (suicidios, delitos sexuales, Iglesia, menores salvo logros)

LEER = ["Navarra Capital", "Pamplona Actual", "Onda Vasca", "Orain", "Ayuntamiento de Pamplona"]
# Europa Press: su aviso legal no se pudo leer el 23 nov. 2026 → de momento solo su titular.
UA = "Mozilla/5.0 (BasatiNA/1.0; +https://basatina.es)"
ARCH = os.environ.get("IA_ARCH", "priv/ia_borradores.json")   # en el repositorio privado (el workflow lo baja a priv/)
VIEJO = "noticias/ia_borradores.json"                          # donde estaban antes (público): se pasan al privado y se borra
MAX_NUEVAS = int(os.environ.get("IA_MAX_NUEVAS", "10"))  # noticias nuevas por pasada (controla el gasto; 8 dic. 2026: 10, antes 6)
DIAS = 7                                                    # los borradores se guardan una semana
PUB = "noticias/ia_publicadas.json"                          # lo que ve todo el mundo
AUTO = os.environ.get("IA_AUTO", "1") == "1"                # publicar solas las seguras
MAX_AUTO = int(os.environ.get("IA_MAX_AUTO", "10"))         # pasadas de arreglo por vez (controla el gasto; 8 dic. 2026: 10, antes 6)
# 24 nov. 2026 (lo pidió Pedro): más autónoma. Los sucesos «normales» (accidentes, heridos, detenciones, robos,
# incendios, rescates…) se pueden publicar solos SI van anónimos: sin nombres de particulares, sin edades, sin
# nacionalidad u origen, sin calle exacta ni matrículas. Lo GRAVE va SIEMPRE a revisión a mano.
# GRAVES: muertes, suicidios, delitos sexuales, menores, armas y violencia machista/de género (cuando es un caso).
# 5 dic. 2026: «abus» saltaba con «procedimientos que eviten abusos» (Medalla de Oro de Innerarity). Ahora solo
# cuentan los abusos contra alguien (sexuales, a menores, «abusó de una…»), no el sustantivo en general.
GRAVES = re.compile(r"\b(fallec|muere|muri|muert|cadaver|suicid|homicid|asesin|violaci|violad|sexual|abuso[s]? (sexual|de menor)|abuso[s]? a menor|abuso[s]? infantil|abuso[s]? contra|abuso[s]? de un|abuso[s]? de una|abuso[s]? a un|abuso[s]? a una|abuso[s]? a su|abuso de su|abusaba|abuso o |pederast|"
                    r"apunal|acuchill|arma blanca|arma de fuego|dispar|tirote|herid[oa]s? de bala|secuestr|maltrat)", re.I)
# menores: solo cuenta si además es un suceso («la Virgen con el Niño» no es un suceso)
# (se mira con mayúsculas y tildes: «Niño» con mayúscula es el Niño Jesús de una talla, no un niño)
NINOS = re.compile(r"\b([Mm]enor(es)?|niñ[oa]s?|bebés?|[Aa]dolescentes?)\b")
VIOGEN = re.compile(r"\bviolencia (de genero|machista|vicaria)", re.I)
CASO = re.compile(r"\b(detenid|detenci|arrest|agred|juicio|juzgad|condena|orden de alejamiento)", re.I)
# Sucesos normales (se pueden publicar solos si pasan el control de datos personales)
SUCESOS = re.compile(r"\b(accident|atropell|herid|detenid|detenci|arrest|agresi|agred|robo|robad|hurto|asalt|incendi|"
                     r"desaparec|rescat|juicio|juzgad|condena|denunci|guardia civil|policia|ertzaintza|bomberos|sos navarra|"
                     r"choque|colision|vuelco|ahog|estafa|droga|okupa)", re.I)
# Datos personales que NO pueden salir en una noticia publicada sola
# edad de una PERSONA («un hombre de 45 años», «el conductor, de 30 años», «(45)»); «programa de 10 años» no cuenta
PERSONA = r"(hombre|mujer|joven|chic[oa]|vecin[oa]|conductor[a]?|motorista|ciclista|senderista|montaner[oa]|varon|ancian[oa]|persona|" \
          r"detenid[oa]|herid[oa]|victima|individuo|sujeto|pasajer[oa]|peaton|trabajador[a]?|operari[oa]|menor|nin[oa]|bebe|acusad[oa]|investigad[oa])"
# 7 dic. 2026 (Sonia y Pedro): los sucesos, nunca con morbo ni sensacionalismo. Si un suceso lleva alguna de estas
# palabras (texto sin tildes, en minúsculas), no se publica solo: va a revisión a mano.
MORBO = re.compile(r"\b(brutal|terribl|horribl|horror|escalofri|espeluzn|estremeced|dantesc|macabr|sangrient|ensangrent|"
                   r"salvaj|pesadilla|infierno|impactant|tragedi|tragic|desgarrad|truculent|carnicer|masacre|"
                   r"charco de sangre|baño de sangre|bano de sangre|en estado de shock|aterrad|panico)", re.I)

EDAD = re.compile(r"\b" + PERSONA + r"\b[^.]{0,25}?\bde\s+\d{1,3}\s+anos\b|\(\d{1,2}\)|\bde\s+\d{1,3}\s+anos\s+de\s+edad|"
                  r"treintaner|veinteaner|cuarenton|sexagenari|septuagenari|octogenari|nonagenari|quinceaner", re.I)
ORIGEN = re.compile(r"\b(de nacionalidad|de origen|marroqu|argelin|rumano|rumana|colombian|ecuatorian|senegal|nigerian|"
                    r"paquistan|chin[oa]s?\b|latinoamerican|magreb|subsahar|extranjer|gitan|etnia)", re.I)
CALLE = re.compile(r"\b(calle|c/|avenida|avda\.?|plaza|portal|n\.?º|numero)\s+[A-ZÁÉÍÓÚÑ0-9]", re.U)
MATRI = re.compile(r"\b\d{4}\s?[BCDFGHJKLMNPRSTVWXYZ]{3}\b")
# lista fija de categorías (antes salían «Deportes», «deporte», «Música clásica»…)
CATS = ["Navarra", "Pamplona", "Navarros por el mundo", "Deportes", "Cultura", "Economía", "Sociedad", "Medio ambiente", "Salud", "Educación", "Sucesos", "El tiempo"]
SIN_CAT = {"deporte": "Deportes", "futbol": "Deportes", "musica": "Cultura", "musica clasica": "Cultura", "patrimonio": "Cultura",
           "ocio": "Cultura", "fiestas": "Cultura", "laboral": "Economía", "empleo": "Economía", "empresa": "Economía",
           "administracion": "Navarra", "urbanismo": "Navarra", "politica": "Navarra", "vivienda": "Sociedad",
           "seguridad": "Sucesos", "emergencias": "Sucesos", "accidentes": "Sucesos", "justicia": "Sucesos", "trafico": "Sucesos",
           "navarros fuera": "Navarros por el mundo", "navarros en el mundo": "Navarros por el mundo", "diaspora": "Navarros por el mundo",
           "meteorologia": "El tiempo", "tiempo": "El tiempo", "naturaleza": "Medio ambiente", "sanidad": "Salud", "euskera": "Educación"}
CADUCA_H = 48            # un borrador pendiente más viejo que esto ya no interesa: se marca «caducada»
REESCRIBE = 3            # intentos de reescritura si copia frases


def nrm(s):
    return "".join(c for c in unicodedata.normalize("NFD", (s or "").lower()) if unicodedata.category(c) != "Mn")


def get(u, t=25):
    r = urllib.request.urlopen(urllib.request.Request(u, headers={"User-Agent": UA}), timeout=t)
    return r.read(1500000).decode(r.headers.get_content_charset() or "utf-8", "replace")


_rb = {}
def deja(u):
    """Respeta el robots.txt de cada web."""
    p = urllib.parse.urlparse(u); base = f"{p.scheme}://{p.netloc}"
    if base not in _rb:
        rp = urllib.robotparser.RobotFileParser(); rp.set_url(base + "/robots.txt")
        try: rp.read()
        except Exception: rp = None
        _rb[base] = rp
    return _rb[base] is None or _rb[base].can_fetch("BasatiNA", u)


_rss = {}
def texto_rss(u):
    """El texto que el propio medio publica en su canal RSS (content:encoded) para esa noticia.
    22 dic. 2026: Pamplona Actual responde 403 a GitHub al abrir cada artículo, pero su RSS (que sí deja leer a los
    robots) trae el texto completo. No se insiste en la página bloqueada: se usa lo que el medio da en su canal."""
    p = urllib.parse.urlparse(u); base = f"{p.scheme}://{p.netloc}/"
    if base not in _rss:
        xml = ""
        for f in [base + "feed/", base + "rss/", base + "rss.xml"]:
            try:
                xml = get(f)
                if "<item" in xml: break
            except Exception: xml = ""
        _rss[base] = {}
        for it in re.findall(r"(?is)<item\b.*?</item>", xml):
            l = re.search(r"(?is)<link>\s*(?:<!\[CDATA\[)?\s*(.*?)\s*(?:\]\]>)?\s*</link>", it)
            c = re.search(r"(?is)<content:encoded>\s*(?:<!\[CDATA\[)?(.*?)(?:\]\]>)?\s*</content:encoded>", it)
            if l and c: _rss[base][l.group(1).strip().rstrip("/")] = c.group(1)
    h = _rss[base].get(u.strip().rstrip("/"), "")
    if not h: return ""
    ps = [html.unescape(re.sub(r"<[^>]+>", " ", p)) for p in re.findall(r"(?is)<p\b[^>]*>(.*?)</p>", h)] or [html.unescape(re.sub(r"<[^>]+>", " ", h))]
    ps = [re.sub(r"\s+", " ", p).strip() for p in ps]
    return "\n".join(p for p in ps if len(p) > 50)[:6000]


def texto_de(u):
    """Texto de la noticia (los párrafos del artículo). Solo para que la IA lea los hechos; no se guarda."""
    if not deja(u): return ""
    try: h = get(u)
    except Exception as e:
        t = texto_rss(u)
        print("   no se pudo leer", u[:80], e, "· texto del RSS:", len(t)); return t
    h = re.sub(r"(?is)<(script|style|nav|footer|aside|form|figure)\b.*?</\1>", " ", h)
    m = re.search(r"(?is)<article\b.*?</article>", h)
    zona = m.group(0) if m else h
    ps = [html.unescape(re.sub(r"<[^>]+>", " ", p)) for p in re.findall(r"(?is)<p\b[^>]*>(.*?)</p>", zona)]
    ps = [re.sub(r"\s+", " ", p).strip() for p in ps]
    return "\n".join(p for p in ps if len(p) > 50)[:6000]


def tejas(t, n=8):
    w = re.findall(r"\w+", nrm(t))
    return {" ".join(w[i:i + n]) for i in range(max(0, len(w) - n + 1))}


VACIAS = set("de la el los las y en a al del un una unos unas por con para que se su sus es son lo le les o u e como mas este esta "
             "este ese esa han ha hay fue sera sobre entre desde hasta tras ante sin muy ya no si".split())


def propias(textos):
    """Palabras que en los medios van con mayúscula a mitad de frase (nombres propios, títulos, sitios)."""
    P = set()
    for t in textos:
        for m in re.finditer(r"(?<![.!?¿¡:]\s)(?<!^)\b([A-ZÁÉÍÓÚÑ][\wáéíóúñü]+)", t or ""):
            P.add(nrm(m.group(1)))
    return P


def copias(texto, fuentes):
    """Trozos de 8 palabras iguales que un medio, SIN contar los que son casi solo nombres propios, cifras o títulos
    (p. ej. «obras de Falla, Debussy y Stravinsky» no se puede decir de otra manera)."""
    pr = propias(fuentes)
    malos = set()
    for g in tejas(texto) & set().union(*(tejas(t) for t in fuentes)):
        w = g.split()
        contenido = [x for x in w if x not in VACIAS and x not in pr and not x.isdigit()]
        if len(contenido) >= 3: malos.add(g)
    return malos


def detalle_copias(texto, leidos):
    """8 dic. 2026 (Pedro): para el modo Administrador, qué trozos copia y de qué medio, con la frase entera del medio,
    para poder reescribirla. leidos = [(fuente {f,u,t}, texto del medio)]. Devuelve [{g, f, u, tm, fm}]:
    g = el trozo (8 palabras, en minúsculas y sin tildes, como lo compara copias), f/u/tm = medio, enlace y titular,
    fm = la frase del medio donde está."""
    malos = copias(texto, [t for _, t in leidos])
    out = []
    for g in sorted(malos):
        for x, t in leidos:
            if g in tejas(t):
                fr = next((ss for ss in re.split(r"(?<=[.!?…])\s+", t) if g in " ".join(re.findall(r"\w+", nrm(ss)))), "")
                out.append({"g": g, "f": x.get("f", ""), "u": x.get("u", ""), "tm": (x.get("t") or "")[:160], "fm": fr.strip()[:400]})
                break
    return out[:60]


def categoria(c):
    c0 = (c or "").strip()
    for k in CATS:
        if nrm(k) == nrm(c0): return k
    return SIN_CAT.get(nrm(c0), "Navarra")


def personales(t):
    """Qué datos personales lleva un texto publicado solo (lista vacía = limpio).
    La calle exacta y las matrículas solo importan en sucesos (un concierto en la plaza del Castillo está bien)."""
    n = nrm(t); f = []
    if EDAD.search(n): f.append("edades")
    if ORIGEN.search(n): f.append("nacionalidad u origen")
    if SUCESOS.search(n) or grave(t):
        if CALLE.search(t or ""): f.append("calle o portal exactos")
        if MATRI.search((t or "").upper()): f.append("matrículas")
    return f


# 15 dic. 2026 (Sonia): falsos «sucesos graves». «dispar» saltaba con el disparo de un futbolista (Osasuna 5-0
# Real Madrid), con «disparidad» y con «salarios dispares»; y «Menor» con Cizur Menor. Ahora:
#  · «disparidad», «dispar», «dispares» (adjetivo) no cuentan;
#  · en una crónica deportiva, el disparo (a puerta, al palo…) no cuenta, salvo que hable de armas o tiroteos;
#  · las frases hechas del deporte («balón muerto», «tiempo muerto», «murió en las manos del portero») no cuentan;
#  · «Menor» detrás de otro nombre propio es un lugar (Cizur Menor, Mar Menor), no un niño.
NO_GRAVE = re.compile(r"\b(disparidad(es)?|dispar(es)?)\b|\b(balon|pelota) muert[oa]\b|\btiempos? muertos?\b|"
                      r"\bmuri[oa]? en (las manos|los guantes|la orilla|el palo|el larguero|la red|la barrera)", re.I)
DEPORTE = re.compile(r"\b(gol(es)?|goleador|penalti|portero|porteria|larguero|a puerta|delantero|centrocampista|futbol|"
                     r"baloncesto|balonmano|laliga|liga)\b", re.I)
ARMAS = re.compile(r"\b(arma|armas|tiroteo|tirote|escopeta|pistola|rifle|fusil|bala|balazo|tiros?|caza|cazador|cazadores|batida)\b", re.I)
LUGAR_MENOR = re.compile(r"\b[A-ZÁÉÍÓÚÑ][a-záéíóúñ]+ Menor\b")


def grave(t):
    t = LUGAR_MENOR.sub(" ", t or "")
    n = NO_GRAVE.sub(" ", nrm(t))
    if DEPORTE.search(n) and not ARMAS.search(n): n = re.sub(r"\bdispar\w*", " ", n)
    # concentraciones y campañas contra la violencia (sin un caso concreto) no son un suceso grave
    if PROTESTA.search(n) and not CASO.search(n): return False
    return bool(GRAVES.search(n) or (VIOGEN.search(n) and CASO.search(n)) or (NINOS.search(t) and SUCESOS.search(n)))


def palabras(t):
    return {x for x in re.findall(r"\w+", nrm(t)) if len(x) > 3 and x not in VACIAS}


def parecida(it, publicadas):
    """¿Cuenta lo mismo que una ya publicada? (mismas fuentes o titular muy parecido)"""
    us = {f.get("u") for f in it.get("fuentes", [])}
    a, at = palabras(it.get("titulo", "")), palabras(it.get("titulo", "") + " " + it.get("texto", ""))
    for x in publicadas:
        if us & {f.get("u") for f in x.get("fuentes", [])}: return x
        b, bt = palabras(x.get("titulo", "")), palabras(x.get("titulo", "") + " " + x.get("texto", ""))
        if a and b and len(a & b) / len(a | b) >= 0.45: return x
        # mismo tema contado con otras palabras (probado el 24 nov. 2026: repetidas ≥ 0,25; distintas ≤ 0,09)
        if at and bt and len(at & bt) / len(at | bt) >= 0.2: return x
    return None


SIS_GRUPOS = """Eres el editor de BasatiNA, una app de Navarra. Te paso titulares numerados de varios medios.
Agrupa los que cuentan EXACTAMENTE el mismo hecho (mismo sitio, mismo día, mismos protagonistas: dos accidentes en
pueblos distintos son hechos distintos). Solo grupos con al menos 2 medios DISTINTOS (el mismo medio dos veces no cuenta),
SALVO los de «Navarros por el mundo», que pueden ser de un solo medio.
«Navarros por el mundo»: logros y noticias bonitas de gente de Navarra que vive o triunfa fuera de Navarra o en el
extranjero (deporte, ciencia, cocina, arte, empresa…). Son de las que más interesan: ponlas las primeras.
Descarta SIEMPRE: política (partidos, elecciones, parlamento, gobierno como debate político), opinión, columnas,
entrevistas, programas de radio, publicidad de empresas, esquelas, noticias que no sean de Navarra ni de gente de Navarra
(también conciertos, giras y actos que se celebran FUERA de Navarra, salvo que el protagonista sea de Navarra),
suicidios, agresiones o delitos sexuales (sí las concentraciones contra ellas), los curas, la Iglesia como institución y las religiones (las romerías, procesiones y fiestas SÍ), y menores
(salvo sus logros: deporte, estudios, premios).
Ordena por interés para la gente de Navarra. Máximo 10 grupos.
Responde SOLO con JSON: [{"ids":[n,n,...],"tema":"resumen de 6-10 palabras","cat":"una de: Navarra|Pamplona|Navarros por el mundo|Deportes|Cultura|Economía|Sociedad|Medio ambiente|Salud|Educación|Sucesos|El tiempo"}]"""

SIS_NOTICIA = """Eres periodista de BasatiNA, una app sin ánimo de lucro de Navarra. Escribe una noticia PROPIA, completa
y bien contada, con los hechos que cuentan varios medios. Reglas obligatorias:
- Escribe con tus palabras y con tu propio orden. Prohibido copiar frases o trozos de frases de los medios: no
  repitas más de 5 palabras seguidas de ningún texto. Junta lo que aporta cada medio en un relato propio.
- Solo hechos que digan las fuentes. Nada inventado ni supuesto. Si un dato solo lo da un medio, di «según X».
- Compara los datos entre medios (lugar, pueblo, cifras, edades, horas, fechas, resultados). Si NO coinciden,
  no elijas uno: apúntalo en "dudas".
- Datos personales: NUNCA nombres ni apellidos de particulares (víctimas, heridos, detenidos, vecinos), NUNCA edades
  («un hombre», «una mujer», «un joven» basta), NUNCA nacionalidad u origen, ni calle o portal exactos, ni matrículas.
  Personas públicas (deportistas, cargos, artistas) sí, con su nombre.
- Sucesos: solo lo esencial y sin detalles morbosos; «presunto» para quien no está juzgado; di quién lo informa
  («según la Policía Foral»). Nada de sensacionalismo ni en el titular ni en el texto: sin adjetivos llamativos
  («brutal», «terrible», «escalofriante», «tragedia»…), sin describir heridas, sangre ni el estado de las víctimas,
  sin detalles que no aporten nada. Que nadie pueda reconocer a los protagonistas: ni nombres, ni oficio o cargo
  que los identifique, ni parentescos, ni detalles de su vida o de su casa.
- Sin política ni opiniones. Tono neutro, claro, para todo el mundo.
- Salud de personas concretas (5 dic. 2026, lo pidió Pedro): NUNCA enfermedades, diagnósticos ni lesiones de personas
  con nombre, aunque sean famosas; basta con «por motivos de salud» o «por prescripción médica». Las lesiones
  deportivas que comunica el propio club sí se pueden contar.
- Solo hechos que pasan en Navarra o que afectan a Navarra, o logros de gente de Navarra fuera. Un concierto o un acto
  fuera de Navarra con protagonistas que no son de Navarra no es para BasatiNA: "apta": false.
- NUNCA: suicidios, agresiones o delitos sexuales (sí concentraciones contra ellas), los curas, la Iglesia como institución o las religiones (las romerías, procesiones y fiestas SÍ), ni
  menores salvo sus logros, ni NADA de toros: corridas, toreros, ferias taurinas, novilladas, rejones, vaquillas, capeas
  ni toros ensogados o de fuego (BasatiNA está totalmente en contra del maltrato animal; sí las protestas en contra). Si el tema es uno de esos, "apta": false.
- Extensión (5 dic. 2026, lo pidió Pedro: noticias más amplias y con más detalle): entre 4 y 7 párrafos cortos
  (unas 250 a 450 palabras), separados por una línea en blanco (en el JSON, "\n\n"). Orden: 1) entradilla con lo
  esencial (qué ha pasado, dónde y cuándo); 2) los detalles, cifras y datos concretos; 3) el contexto y los
  antecedentes; 4) qué pasará después (fechas, próximos pasos), si las fuentes lo dicen. Si las fuentes dan pocos
  datos, escribe menos párrafos: NUNCA rellenes, repitas ideas ni inventes para alargar.
- Titular de máximo 90 caracteres, informativo y sin clickbait.
Responde SOLO con JSON:
{"titulo":"…","texto":"…","pueblo":"…","cat":"Navarra|Pamplona|Navarros por el mundo|Deportes|Cultura|Economía|Sociedad|Medio ambiente|Salud|Educación|Sucesos|El tiempo","datos":[{"dato":"…","coinciden":true}],"dudas":["…"],"personales":false,"apta":true}
"apta": false si no hay hechos suficientes o el tema no encaja (política, opinión, publicidad)."""


SIS_ARREGLO = """Eres el editor jefe de BasatiNA, una app sin ánimo de lucro de Navarra. Te paso un BORRADOR de noticia
escrito por otra IA, sus dudas, los textos de los medios y los titulares que BasatiNA ya ha publicado en las últimas 48 h.
Tu trabajo: dejarla lista para publicar SIN revisión humana, o decir que no se puede. Nunca inventes nada.
- Dato que no coincide entre medios: quítalo o déjalo en general («varias personas», «esta semana», «cerca de»).
  Si ese dato es el centro de la noticia y sin él no se entiende, "publicable": false.
- Frases copiadas: ningún trozo de más de 5 palabras seguidas igual que un medio. Reescribe con tus palabras
  (los nombres propios y los títulos de obras o eventos sí se pueden repetir).
- Si cuenta el MISMO hecho que una de las ya publicadas, pon su id en "repetida".
- Sucesos (accidentes, heridos, detenciones, robos, incendios, rescates, juicios…): SÍ se pueden publicar, pero
  ANÓNIMOS: quita nombres y apellidos de particulares, edades, nacionalidad u origen, calle o portal exactos y
  matrículas, y cualquier detalle que permita reconocerlos (oficio, parentesco, vida privada). Solo lo esencial,
  sin morbo ni sensacionalismo (ni en el titular: nada de «brutal», «terrible», «tragedia», sangre o heridas
  descritas), «presunto» si no hay sentencia, y quién lo informa («según la Policía Foral»).
- "publicable": false si hay muertos, suicidio, delitos sexuales, menores, armas, un caso de violencia machista, o si
  trata de toros (corridas, toreros, ferias taurinas, vaquillas…; BasatiNA está en contra del maltrato animal);
  si es política u opinión; o si te queda cualquier duda.
- Estilo: neutro, titular de máximo 90 caracteres, «según X» si un dato solo lo da un medio. Conserva la extensión y
  los párrafos del borrador (separados por "\n\n"): no lo resumas, salvo para quitar datos dudosos.
Responde SOLO con JSON:
{"titulo":"…","texto":"…","quedan_dudas":["…"],"repetida":null,"publicable":true,"motivo":"si no es publicable, por qué, en pocas palabras"}"""


def bloqueo(it):
    """Motivos para NO publicar sola, antes de gastar IA."""
    if len({f.get("f") for f in it.get("fuentes", [])}) < 2 and categoria(it.get("cat")) != "Navarros por el mundo": return "menos de 2 medios"
    if grave(it.get("titulo", "") + " " + it.get("texto", "")): return "suceso grave (muertes, delitos sexuales, menores, armas o violencia machista): siempre a mano"
    return ""


def auto_publicar(B, ahora):
    """Arregla y publica solas las noticias seguras. Devuelve cuántas ha publicado."""
    if not AUTO: print("Publicación sola apagada (IA_AUTO=0)"); return 0
    ah = ahora.strftime("%Y-%m-%dT%H:%MZ")
    try: P = json.load(open(PUB, encoding="utf-8"))
    except Exception: P = {"items": []}
    P.setdefault("items", [])
    hace48 = (ahora - datetime.timedelta(hours=48)).strftime("%Y-%m-%dT%H:%MZ")
    recientes = [x for x in P["items"] if x.get("pub", "") >= hace48]
    hechas = intentos = 0
    caduca = (ahora - datetime.timedelta(hours=CADUCA_H)).strftime("%Y-%m-%dT%H:%MZ")
    for it in B["items"]:
        if it.get("estado") not in ("borrador", "duda"): continue
        it["cat"] = categoria(it.get("cat"))
        if it.get("creada", "") < caduca:
            it["estado"] = "caducada"; it["auto_motivo"] = f"más de {CADUCA_H} h sin publicar"; continue
        pr = prohibida(it.get("titulo", "") + " " + it.get("texto", ""))
        if pr:
            it["estado"] = "descartada"; it["auto_motivo"] = pr; print("  🚫", pr, "·", it["titulo"]); continue
        rep_ = parecida(it, recientes)
        if rep_:
            it["estado"] = "descartada"; it["auto_motivo"] = f"repetida ({rep_.get('id')})"; print("  ♻️ repetida ·", it["titulo"]); continue
    for it in B["items"]:
        if intentos >= MAX_AUTO: break
        # «auto_v»: versión de las reglas con que se miró. Con reglas nuevas se vuelve a intentar una vez.
        if it.get("estado") not in ("borrador", "duda") or it.get("auto_v") == 2: continue
        it["auto_intento"] = ah; it["auto_v"] = 2
        m = bloqueo(it)
        if m: it["auto_motivo"] = m; print("  ✋", m, "·", it["titulo"]); continue
        leidos = [(f, texto_de(f["u"])) for f in it.get("fuentes", []) if f.get("f") in LEER]
        leidos = [(f, t) for f, t in leidos if len(t) > 200]
        if not leidos: it["auto_motivo"] = "sin texto para comprobar"; continue
        intentos += 1
        fuentes_txt = "\n\n".join(f"### {f['f']} — {f.get('t','')}\n{t}" for f, t in leidos)
        otros = "\n".join(f"- {f['f']}: {f.get('t','')}" for f in it["fuentes"] if f.get("f") not in LEER)
        datos = "\n".join(f"- {'OK' if d.get('coinciden', True) else 'NO COINCIDE'}: {d.get('dato','')}" for d in it.get("datos", []))
        pub = "\n".join(f"- id={x.get('id')}: {x.get('titulo')}" for x in recientes) or "(ninguno)"
        msg = (f"BORRADOR\nTitular: {it['titulo']}\nTexto: {it['texto']}\nCategoría: {it.get('cat','')}\n"
               f"Dudas: {'; '.join(it.get('dudas', [])) or '(ninguna)'}\nDatos comparados:\n{datos or '(ninguno)'}\n\n"
               f"TEXTOS DE LOS MEDIOS:\n{fuentes_txt}\n\nOTROS MEDIOS (solo titular):\n{otros or '(ninguno)'}\n\n"
               f"YA PUBLICADAS (48 h):\n{pub}")
        try:
            R = json_de(llamar(SIS_ARREGLO, msg, 2200))
        except IAError as e:
            avisar_error(e)
            if str(e) in ("sin_saldo", "clave_mala"): break
            continue
        if not isinstance(R, dict): continue
        # reescribir solo hasta REESCRIBE veces si copia frases o se le cuela un dato personal
        textos = [tt for _, tt in leidos]
        for _ in range(REESCRIBE - 1):
            t0, x0 = (R.get("titulo") or ""), (R.get("texto") or "")
            cp, dp = copias(t0 + " " + x0, textos), personales(t0 + " " + x0)
            if not (cp or dp) or not R.get("publicable"): break
            extra = ""
            if cp: extra += "\n\nTU VERSIÓN COPIA ESTOS TROZOS LITERALES DE UN MEDIO. Reescríbela entera, con otras palabras y otro orden:\n- " + "\n- ".join(sorted(cp)[:10])
            if dp: extra += "\n\nTU VERSIÓN LLEVA DATOS PERSONALES QUE NO PUEDEN SALIR (" + ", ".join(dp) + "). Quítalos."
            try:
                R2 = json_de(llamar(SIS_ARREGLO, msg + "\n\nTU ÚLTIMA VERSIÓN:\nTitular: " + t0 + "\nTexto: " + x0 + extra, 2200))
                if isinstance(R2, dict) and R2.get("titulo") and R2.get("texto"): R = R2
            except IAError as e:
                avisar_error(e); break
        rep = R.get("repetida")
        if rep and any(str(x.get("id")) == str(rep) for x in recientes):
            it["estado"] = "descartada"; it["auto_motivo"] = f"repetida ({rep})"; print("  ♻️ repetida ·", it["titulo"]); continue
        t, x = (R.get("titulo") or "").strip()[:120], (R.get("texto") or "").strip()[:4500]
        quedan = [d for d in R.get("quedan_dudas", []) if d]
        motivo = ""
        if not R.get("publicable") or not t or not x: motivo = R.get("motivo") or "la IA no la ve publicable"
        elif quedan: motivo = "quedan dudas"
        elif copias(t + " " + x, textos): motivo = "sigue copiando frases"
        elif prohibida(t + " " + x):
            it["estado"] = "descartada"; it["auto_motivo"] = prohibida(t + " " + x); print("  🚫", it["auto_motivo"], "·", t); continue
        elif grave(t + " " + x): motivo = "suceso grave: siempre a mano"
        elif personales(t + " " + x): motivo = "lleva " + ", ".join(personales(t + " " + x))
        elif SUCESOS.search(nrm(t + " " + x)) and MORBO.search(nrm(t + " " + x)):
            motivo = "suceso con palabras sensacionalistas: a mano"
        if motivo:
            it["auto_motivo"] = motivo
            # 8 dic. 2026: qué frases copia el borrador que queda (para verlo marcado en el modo Administrador)
            try: it["copias"] = detalle_copias(it.get("titulo", "") + " " + it.get("texto", ""), leidos)
            except Exception: pass
            if quedan: it["dudas"] = list(dict.fromkeys(it.get("dudas", []) + quedan))[:10]
            print("  ✋", motivo, "·", it["titulo"]); continue
        if parecida({"titulo": t, "texto": x, "fuentes": it.get("fuentes", [])}, recientes):
            it["estado"] = "descartada"; it["auto_motivo"] = "repetida (en esta misma pasada)"; print("  ♻️ repetida ·", t); continue
        it.update({"titulo": t, "texto": x, "estado": "publicada", "pub": ah, "auto": True, "dudas": [], "copias": []})
        it.pop("auto_motivo", None)
        P["items"] = [y for y in P["items"] if y.get("id") != it["id"]]
        nueva = {"id": it["id"], "pub": ah, "titulo": t, "texto": x, "pueblo": it.get("pueblo", ""), "cat": categoria(it.get("cat")),
                 "fuentes": [{"f": f["f"], "u": f["u"]} for f in it["fuentes"]], "auto": True}
        P["items"].insert(0, nueva); recientes.append(nueva); hechas += 1
        print("  ✅ publicada sola ·", t)
    if hechas:
        P["items"] = P["items"][:120]; P["t"] = ah   # 8 dic. 2026: 120 (antes 40), unos 5 días
        json.dump(P, open(PUB, "w", encoding="utf-8"), ensure_ascii=False, indent=1)
    return hechas


def migrar():
    """Una sola vez: pasa los borradores del archivo público antiguo al privado y borra el público."""
    if not os.path.exists(VIEJO): return
    try: V = json.load(open(VIEJO, encoding="utf-8")).get("items", [])
    except Exception: V = []
    try: B = json.load(open(ARCH, encoding="utf-8"))
    except Exception: B = {"items": []}
    ids = {x.get("id") for x in B.get("items", [])}
    B["items"] = B.get("items", []) + [x for x in V if x.get("id") not in ids]
    os.makedirs(os.path.dirname(ARCH) or ".", exist_ok=True)
    json.dump(B, open(ARCH, "w", encoding="utf-8"), ensure_ascii=False, indent=1)
    os.remove(VIEJO)
    print(f"Migrados {len(V)} borradores al repositorio privado; borrado {VIEJO}")


def main():
    migrar()
    ahora = datetime.datetime.now(datetime.timezone.utc)
    try: N = json.load(open("noticias/noticias.json", encoding="utf-8"))
    except Exception: print("Sin noticias.json"); return
    try: B = json.load(open(ARCH, encoding="utf-8"))
    except Exception: B = {"items": []}
    lim = (ahora - datetime.timedelta(days=DIAS)).strftime("%Y-%m-%dT%H:%MZ")
    B["items"] = [x for x in B.get("items", []) if x.get("creada", "") >= lim]
    usadas = {f["u"] for x in B["items"] for f in x.get("fuentes", [])}
    hace24 = (ahora - datetime.timedelta(hours=24)).strftime("%Y-%m-%dT%H:%MZ")
    L = [x for x in N.get("items", []) if x.get("d", "") >= hace24 and x.get("u") not in usadas]
    if len(L) < 2:
        print("Pocos titulares nuevos"); L = []
    G = []
    lista = "\n".join(f"{i}. [{x['f']}] {x['t']}" for i, x in enumerate(L))
    try:
        if L: G = json_de(llamar(SIS_GRUPOS, lista, 1500))
    except IAError as e:
        avisar_error(e); return
    nuevas, dudas = 0, 0
    for g in G if isinstance(G, list) else []:
        if nuevas >= MAX_NUEVAS: break
        xs = [L[i] for i in g.get("ids", []) if isinstance(i, int) and 0 <= i < len(L)]
        medios = {x["f"] for x in xs}
        if len(medios) < 2 and categoria(g.get("cat")) != "Navarros por el mundo": continue
        if prohibida(" ".join(x["t"] for x in xs)): print("  🚫", prohibida(" ".join(x["t"] for x in xs)), "·", g.get("tema")); continue
        leidos = []
        for x in xs:
            if x["f"] in LEER:
                t = texto_de(x["u"])
                if len(t) > 200: leidos.append((x, t))
        if not leidos:
            print("  sin texto legible:", g.get("tema")); continue
        fuentes_txt = "\n\n".join(f"### {x['f']} — {x['t']}\n{t}" for x, t in leidos)
        otros = "\n".join(f"- {x['f']}: {x['t']}" for x in xs if x["f"] not in LEER)
        msg = f"Tema: {g.get('tema','')}\n\nTEXTOS DE LOS MEDIOS:\n{fuentes_txt}\n\nOTROS MEDIOS (solo titular):\n{otros or '(ninguno)'}"
        try:
            R = json_de(llamar(SIS_NOTICIA, msg, 2200))
        except IAError as e:
            avisar_error(e)
            if str(e) in ("sin_saldo", "clave_mala"): break
            continue
        if not R.get("apta", True) or not R.get("titulo") or not R.get("texto"): continue
        if prohibida(R["titulo"] + " " + R["texto"]): print("  🚫", prohibida(R["titulo"] + " " + R["texto"]), "·", R["titulo"]); continue
        du = [d for d in R.get("dudas", []) if d]
        # ¿copia frases? (8 palabras seguidas iguales que algún medio). Si copia, se le pide UNA vez que lo reescriba.
        textos = [t for _, t in leidos]
        iguales = copias(R["texto"], textos)
        if iguales:
            try:
                R2 = json_de(llamar(SIS_NOTICIA, msg + "\n\nTU VERSIÓN ANTERIOR COPIABA ESTOS TROZOS LITERALES DE LOS MEDIOS. "
                                    "Reescribe la noticia entera con otras palabras y otro orden, sin repetir ninguno:\n- " + "\n- ".join(sorted(iguales)[:12]), 2200))
                if R2.get("titulo") and R2.get("texto"): R = R2; du = [d for d in R.get("dudas", []) if d]
            except IAError as e:
                avisar_error(e)
            iguales = copias(R["texto"], textos)
        if iguales: du.append("Alguna frase se parece mucho a la de un medio: reescribir antes de publicar.")
        cps = detalle_copias(R["titulo"] + " " + R["texto"], leidos) if iguales else []
        if R.get("personales"): du.append("Puede llevar datos personales: revisar.")
        cat = categoria(R.get("cat") or g.get("cat"))
        if grave(R["titulo"] + " " + R["texto"]): du.append("Suceso grave: revisar siempre a mano.")
        k = hashlib.sha1("|".join(sorted(x["u"] for x in xs)).encode()).hexdigest()[:12]
        B["items"].insert(0, {"id": k, "creada": ahora.strftime("%Y-%m-%dT%H:%MZ"), "estado": "duda" if du else "borrador",
                              "titulo": R["titulo"][:120], "texto": R["texto"][:4500], "pueblo": R.get("pueblo", ""), "cat": cat,
                              "fuentes": [{"f": x["f"], "u": x["u"], "t": x["t"]} for x in xs], "leidas": [x["f"] for x, _ in leidos],
                              "datos": R.get("datos", [])[:12], "dudas": du, "copias": cps})
        nuevas += 1; dudas += bool(du)
        print("  +", "DUDA" if du else "ok", R["titulo"])
    solas = auto_publicar(B, ahora)
    B["t"] = ahora.strftime("%Y-%m-%dT%H:%MZ")
    os.makedirs(os.path.dirname(ARCH) or ".", exist_ok=True)
    json.dump(B, open(ARCH, "w", encoding="utf-8"), ensure_ascii=False, indent=1)
    pend = sum(1 for x in B["items"] if x["estado"] in ("borrador", "duda"))
    hoy_pend = sum(1 for x in B["items"] if x["estado"] in ("borrador", "duda") and x.get("creada") == B["t"])
    print(f"Nuevas: {nuevas} · con dudas: {dudas} · publicadas solas: {solas} · pendientes de revisar: {pend}")
    if hoy_pend:
        avisar("🤖 IA: hay noticias con dudas para revisar",
               f"Hay {hoy_pend} noticia(s) nueva(s) que la IA no ha publicado sola ({pend} pendientes en total). "
               f"Revísalas en la app: Noticias → Borradores de la IA (modo Administrador).")


if __name__ == "__main__":
    main()
