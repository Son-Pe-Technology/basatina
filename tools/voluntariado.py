"""
🤝 Acciones de voluntariado de Navarra+Voluntaria para BasatiNA (21 dic. 2026, Sonia: «que se vean los eventos: las recogidas,
las quedadas para limpiar…, no solo con qué asociaciones ponerte en contacto»).

  python3 tools/voluntariado.py   ->  web/voluntariado-datos.js  y  tools/voluntariado_info.txt

Fuente: el buscador de acciones de Navarra+Voluntaria (Gobierno de Navarra), el mismo listado que pinta su web
(ajaxListadoAcciones.php, de 5 en 5). Se piden dos veces: todas, y solo las «puntuales» (jornadas de un día o pocos días).
Si la web no contesta a GitHub, se usa la copia que baja el HP de casa (raspberry/navarra/datos_navarra.py, 31 dic. 2026).
Lo ejecuta GitHub Actions (.github/workflows/voluntariado.yml) cada día.
"""
import html, json, os, re, sys, time, datetime, urllib.request, urllib.parse
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import casa
B = "https://navarramasvoluntaria.navarra.es/"
UA = {"User-Agent": "Mozilla/5.0 (BasatiNA; +https://github.com/Son-Pe-Technology/basatina)", "X-Requested-With": "XMLHttpRequest", "Referer": B + "es/acciones-de-voluntariado"}
MES = {m: i + 1 for i, m in enumerate("enero febrero marzo abril mayo junio julio agosto septiembre octubre noviembre diciembre".split())}
INFO = []
COPIA = None   # páginas bajadas por el servidor de casa, si hacen falta: {"-1": [...], "1": [...]}

def post(pagina, tipo):
    if COPIA is not None: P = COPIA.get(tipo, []); return P[pagina - 1] if pagina <= len(P) else ""
    d = dict(pagina=pagina, idLocalidad="", radio="", fecha_inicio="", fecha_final="", hora_inicio="", hora_final="", tipoaccion=tipo, cataccion="0", ods="0", palabraclave="",
             **{"semana_%d" % i: "false" for i in range(1, 8)})
    for i in range(2):
        try:
            b = urllib.request.urlopen(urllib.request.Request(B + "ajaxListadoAcciones.php", data=urllib.parse.urlencode(d).encode(), headers=UA), timeout=60).read()
            return b.decode("iso-8859-1")   # la página mezcla UTF-8 (textos) y Latin-1 (algunos atributos): se arregla trozo a trozo en arregla()
        except Exception as e: print("reintento", i + 1, e, flush=True); time.sleep(8 * (i + 1))
    return ""

def fecha(s):
    m = re.search(r"(\d{1,2}) de (\w+) de (\d{4})", s)
    if not m or m.group(2).lower() not in MES: return ""
    return "%s-%02d-%02d" % (m.group(3), MES[m.group(2).lower()], int(m.group(1)))

def arregla(s):
    try: return s.encode("iso-8859-1").decode("utf-8")
    except (UnicodeEncodeError, UnicodeDecodeError): return s

def limpia(s): return arregla(re.sub(r"\s+", " ", html.unescape(re.sub(r"<[^>]+>", " ", s or ""))).strip(" ."))

def lee(t):
    out = []
    for bl in re.split(r'<div class="accion" data-id="', t)[1:]:
        id_ = re.match(r"(\d+)", bl).group(1)
        h3 = re.search(r'<h3[^>]*>(.*?)</h3>', bl, re.S); cat = re.search(r'class="icono"[^>]*title="([^"]*)"', bl)
        col = re.search(r'class="icono" style="background-color:(#[0-9A-Fa-f]{6})', bl)
        p = re.search(r"<p><b>(.*?)</b><br>(.*?)</p>", bl, re.S); ent = re.search(r'<img [^>]*alt="([^"]*)"', bl)
        fechas = limpia(p.group(1)) if p else ""; partes = re.split(r"\bal\b", fechas, 1)
        de = fecha(partes[0]); a = fecha(partes[1]) if len(partes) > 1 else de
        lug = limpia(p.group(2)) if p else ""
        out.append({"id": int(id_), "t": limpia(h3.group(1)) if h3 else "", "c": arregla(html.unescape(cat.group(1))) if cat else "", "col": col.group(1) if col else "",
                    "de": de, "a": a, "f": fechas, "l": re.sub(r"\s*\(Navarra\)$", "", lug), "e": limpia(ent.group(1)) if ent else ""})
    tot = re.search(r"Total acciones:\s*(\d+)", t)
    return out, int(tot.group(1)) if tot else 0

def todas(tipo):
    L, tot, p = [], 0, 1
    while p <= 60:
        a, n = lee(post(p, tipo)); tot = max(tot, n)
        if not a: break
        L += a; p += 1
        if len(L) >= tot: break
        if COPIA is None: time.sleep(1)
    INFO.append("tipo %s: %d de %d" % (tipo, len(L), tot)); return L, tot

MARGEN = 10   # días que aguantamos con lo guardado; si pasan más sin poder leer la web, el fallo ya es serio y GitHub nos manda el correo
def sin_datos(motivo):
    """La web no responde o viene a medias: no se toca lo guardado. Solo es un fallo si lo guardado tiene más de MARGEN días (25 dic. 2026, Sonia)."""
    try:
        t = open("web/voluntariado-datos.js", encoding="utf-8").read()
        de = json.loads(t[t.index("{"):t.rindex("}") + 1])["t"]
        dias = (datetime.date.today() - datetime.date.fromisoformat(de)).days
    except Exception as e: print("::error::%s y no se puede leer web/voluntariado-datos.js: %s" % (motivo, e)); sys.exit(1)
    grave = dias > MARGEN
    print("::%s::%s. Seguimos con lo guardado, que es del %s (hace %d días)" % ("error" if grave else "warning", motivo, de, dias))
    sys.exit(1 if grave else 0)

def main():
    global COPIA
    dia = datetime.date.today().isoformat(); T, tot = todas("-1")
    if not T or len(T) < tot:   # la web no contesta a GitHub: la copia de casa, con la fecha en que se bajó
        try:
            u = B + "ajaxListadoAcciones.php"; COPIA = json.loads(casa._casa(u)); dia = datetime.date.fromtimestamp(casa._I[u]).isoformat()
            INFO.clear(); T, tot = todas("-1"); INFO.append("por el servidor de casa, copia del " + dia); print(INFO[-1], flush=True)
        except Exception as e: print("tampoco por casa:", e, flush=True)
    if not T: sin_datos("Navarra+Voluntaria no responde")
    if len(T) < tot: sin_datos("Navarra+Voluntaria se ha cortado a medias (%d de %d)" % (len(T), tot))
    P = {x["id"] for x in todas("1")[0]}
    hoy = datetime.date.today().isoformat(); vistos = set(); out = []
    for x in T:
        if x["id"] in vistos or not x["t"]: continue
        vistos.add(x["id"])
        if x["a"] and x["a"] < hoy: continue
        # «jornada»: dura un mes o menos (en su web casi todas son «regulares» de todo el curso, y las «puntuales» a veces duran un año)
        try: corta = (datetime.date.fromisoformat(x["a"]) - datetime.date.fromisoformat(x["de"])).days <= 31
        except Exception: corta = False
        x["p"] = 1 if corta else 0; x["pu"] = 1 if x["id"] in P else 0
        x = {k: v for k, v in x.items() if v not in ("", None, 0)}; out.append(x)
    out.sort(key=lambda x: (-x.get("p", 0), max(x.get("de", hoy), hoy), x["t"]))
    res = {"t": dia, "a": out}
    INFO.insert(0, "Generado %s · %d acciones (%d jornadas de un mes o menos)" % (res["t"], len(out), sum(1 for x in out if x.get("p"))))
    INFO.append("ámbitos: " + ", ".join(sorted(set(x.get("c", "") for x in out))))
    if not out: sin_datos("Navarra+Voluntaria ha venido sin acciones abiertas")
    open("tools/voluntariado_info.txt", "w", encoding="utf-8").write("\n".join(INFO) + "\n"); print("\n".join(INFO))
    open("web/voluntariado-datos.js", "w", encoding="utf-8").write("// Acciones de voluntariado (Navarra+Voluntaria, Gobierno de Navarra). Generado por tools/voluntariado.py\nwindow.VOLUNT=" + json.dumps(res, ensure_ascii=False, separators=(",", ":")) + ";\n")

if __name__ == "__main__": main()
