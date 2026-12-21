"""
🤝 Acciones de voluntariado de Navarra+Voluntaria para BasatiNA (21 dic. 2026, Sonia: «que se vean los eventos: las recogidas,
las quedadas para limpiar…, no solo con qué asociaciones ponerte en contacto»).

  python3 tools/voluntariado.py   ->  web/voluntariado-datos.js  y  tools/voluntariado_info.txt

Fuente: el buscador de acciones de Navarra+Voluntaria (Gobierno de Navarra), el mismo listado que pinta su web
(ajaxListadoAcciones.php, de 5 en 5). Se piden dos veces: todas, y solo las «puntuales» (jornadas de un día o pocos días).
Lo ejecuta GitHub Actions (.github/workflows/voluntariado.yml) cada día.
"""
import html, json, re, sys, time, datetime, urllib.request, urllib.parse
B = "https://navarramasvoluntaria.navarra.es/"
UA = {"User-Agent": "Mozilla/5.0 (BasatiNA; +https://github.com/Son-Pe-Technology/basatina)", "X-Requested-With": "XMLHttpRequest", "Referer": B + "es/acciones-de-voluntariado"}
MES = {m: i + 1 for i, m in enumerate("enero febrero marzo abril mayo junio julio agosto septiembre octubre noviembre diciembre".split())}
INFO = []

def post(pagina, tipo):
    d = dict(pagina=pagina, idLocalidad="", radio="", fecha_inicio="", fecha_final="", hora_inicio="", hora_final="", tipoaccion=tipo, cataccion="0", ods="0", palabraclave="",
             **{"semana_%d" % i: "false" for i in range(1, 8)})
    for i in range(3):
        try:
            b = urllib.request.urlopen(urllib.request.Request(B + "ajaxListadoAcciones.php", data=urllib.parse.urlencode(d).encode(), headers=UA), timeout=90).read()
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
        time.sleep(1)
    INFO.append("tipo %s: %d de %d" % (tipo, len(L), tot)); return L

def main():
    T = todas("-1"); P = {x["id"] for x in todas("1")}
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
    res = {"t": time.strftime("%Y-%m-%d"), "a": out}
    INFO.insert(0, "Generado %s · %d acciones (%d jornadas de un mes o menos)" % (res["t"], len(out), sum(1 for x in out if x.get("p"))))
    INFO.append("ámbitos: " + ", ".join(sorted(set(x.get("c", "") for x in out))))
    open("tools/voluntariado_info.txt", "w", encoding="utf-8").write("\n".join(INFO) + "\n"); print("\n".join(INFO))
    if not out: sys.exit(1)
    open("web/voluntariado-datos.js", "w", encoding="utf-8").write("// Acciones de voluntariado (Navarra+Voluntaria, Gobierno de Navarra). Generado por tools/voluntariado.py\nwindow.VOLUNT=" + json.dumps(res, ensure_ascii=False, separators=(",", ":")) + ";\n")

if __name__ == "__main__": main()
