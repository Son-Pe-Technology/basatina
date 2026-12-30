"""
Flora y fauna: nombres en castellano y euskera para las especies que solo tenían el científico (30 dic. 2026, Pedro).
Saca CANDIDATOS con su fuente -> tools/especies_comunes.json: {científico: {"es": [[nombre, fuente]...], "eu": [...]}}
  w  Wikipedia en castellano: el nombre en negrita de la primera frase, «El lastón (Brachypodium pinnatum) es…»
  a  Wikipedia, apartado «Nombres comunes» (en las plantas viene de Anthos, del Real Jardín Botánico)
  g  GBIF, nombres comunes de listas publicadas (en castellano solo de España o sin país)
  k  Wikipedia en euskera
No se publica nada desde aquí: se repasan a mano y los buenos pasan a tools/especies_nombres.json y web/flora-extra.js.
"""
import json, re, time, urllib.parse, urllib.request, concurrent.futures as cf, collections, html
UA = {"User-Agent": "BasatiNA/1.0 (https://basatina.es; participa@basatina.es)", "Accept": "application/json"}
def get(u, n=4):
    for i in range(n):
        try:
            with urllib.request.urlopen(urllib.request.Request(u, headers=UA), timeout=90) as r: return json.load(r)
        except Exception: time.sleep(6 * (i + 1))
    return None
t = open("web/especies.js", encoding="utf-8").read(); E = json.loads(t[t.index('{"t"'):t.rindex("}") + 1])["e"]
R = collections.defaultdict(lambda: {"es": [], "eu": []})
def mete(s, l, n, f):
    n = re.sub(r"\s+", " ", re.sub(r"\[[^\]]*\]|\u200b", "", html.unescape(n))).strip(" .,;:«»\"'()")
    if n and len(n) < 60 and [n, f] not in R[s][l]: R[s][l].append([n, f])
S = {o["s"]: o for o in E if o["k"]}
A = [s for s, o in S.items() if o["n"] == s]; B = [s for s, o in S.items() if not o.get("eu")]

def wiki(leng, L):
    for i in range(0, len(L), 20):
        g = L[i:i + 20]
        j = get("https://%s.wikipedia.org/w/api.php?" % leng + urllib.parse.urlencode({"action": "query", "format": "json", "formatversion": 2, "redirects": 1, "prop": "revisions", "rvprop": "content", "rvslots": "main", "titles": "|".join(g)}))
        q = (j or {}).get("query") or {}; de = {}
        for x in (q.get("normalized") or []) + (q.get("redirects") or []): de[x["to"]] = de.get(x["from"], x["from"])
        for p in q.get("pages", []):
            if p.get("missing") or not p.get("revisions"): continue
            s = de.get(p["title"], p["title"])
            if s not in S: continue
            yield s, p["title"], p["revisions"][0]["slots"]["main"]["content"]
        time.sleep(.4)
def plano(x):
    for _ in range(4): x = re.sub(r"\{\{[^{}]*\}\}", "", x)
    x = re.sub(r"<ref[^>]*/>|<ref.*?</ref>|<!--.*?-->", "", x, flags=re.S)
    return re.sub(r"\[\[(?:[^\]|]*\|)?([^\]]*)\]\]", r"\1", x)
for leng, L, f in (("es", A, "w"), ("eu", B, "k")):
    for s, tit, x in wiki(leng, L):
        if tit != s and len(tit.split()) and tit.split()[0] != s.split()[0] and not re.search(r"\(", tit): mete(s, leng, tit, f + "t")
        x = plano(x); p = next((l for l in x.split("\n") if "'''" in l), "")[:400]
        for n in re.findall(r"'''(.+?)'''", p): mete(s, leng, n.replace("''", ""), f)
        if leng == "es":
            m = re.search(r"==+\s*Nombres? (?:com[uú]n(?:es)?|vulgar(?:es)?|vern[aá]culos?)\s*==+\s*(.+?)(?:\n==|\Z)", x, re.S | re.I)
            if m: R[s].setdefault("apartado", m.group(1).strip()[:700])
print("wikipedia", len(R), flush=True)
def gb(s):
    return s, get("https://api.gbif.org/v1/species/%s/vernacularNames?limit=300" % S[s]["k"])
with cf.ThreadPoolExecutor(6) as ex:
    for s, j in ex.map(gb, sorted(set(A) | set(B))):
        for x in (j or {}).get("results", []):
            if x.get("language") == "spa" and s in set(A) and x.get("country") in (None, "", "ES"): mete(s, "es", x["vernacularName"], "g:" + str(x.get("source"))[:50])
            elif x.get("language") in ("eus", "baq") and not S[s].get("eu"): mete(s, "eu", x["vernacularName"], "g:" + str(x.get("source"))[:50])
R = {s: r for s, r in sorted(R.items()) if any(r.values())}
json.dump(R, open("tools/especies_comunes.json", "w", encoding="utf-8"), ensure_ascii=False, indent=0)
print(len(A), "sin castellano,", sum(1 for s in A if s in R and (R[s]["es"] or R[s].get("apartado"))), "con candidato ·", len(B), "sin euskera,", sum(1 for s in B if s in R and R[s]["eu"]), "con candidato")
