"""Diagnóstico temporal (22 dic. 2026): por qué la IA no lee el texto de las noticias. Se borra al terminar."""
import json, sys, urllib.request, urllib.robotparser, urllib.parse, re
sys.path.insert(0, "tools"); import ia_noticias as I
N = json.load(open("noticias/noticias.json"))["items"]; O = []
vistos = set()
for x in N:
    if x["f"] not in I.LEER or x["f"] in vistos and sum(1 for o in O if o.startswith(x["f"])) >= 3: continue
    vistos.add(x["f"]); u = x["u"]
    p = urllib.parse.urlparse(u); rb = f"{p.scheme}://{p.netloc}/robots.txt"
    try: rbt = urllib.request.urlopen(urllib.request.Request(rb, headers={"User-Agent": I.UA}), timeout=20).read().decode("utf-8", "replace")
    except Exception as e: rbt = "ERR %s" % e
    deja = I.deja(u)
    try:
        r = urllib.request.urlopen(urllib.request.Request(u, headers={"User-Agent": I.UA}), timeout=25); h = r.read().decode("utf-8", "replace"); est = "%s %d" % (r.status, len(h))
    except Exception as e: h = ""; est = "ERR %s" % e
    t = I.texto_de(u)
    O.append("%s | deja=%s | %s | texto=%d | %s\n   robots: %s\n   html: %s" % (x["f"], deja, est, len(t), u, re.sub(r"\s+", " ", rbt)[:600], re.sub(r"\s+", " ", h[:300])))
open("tools/diag_ia_info.txt", "w").write("\n".join(O)); print("\n".join(O))
# 2
