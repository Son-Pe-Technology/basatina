"""
Flora y fauna de FUERA de Navarra para BasatiNA (27 dic. 2026, Pedro: «añade el máximo aunque no estén en Navarra»).

  python3 tools/especies_mundo.py  ->  docs/especies/mundo.json (la lista) y docs/especies/m/N.json (el detalle, N = clave de GBIF mod 1000)

  · Qué especies: las más observadas en España y en el mundo según iNaturalist (observaciones comprobadas).
  · Solo entran las que tienen foto con licencia y artículo en la Wikipedia en español. Las que ya están en Navarra no se repiten.
  · Fotos, textos, cantos y color: tools/especies_media.py, igual que las de Navarra.
No va dentro de la app (pesaría mucho): el móvil la pide a basatina.es al tocar «España» o «Mundo».
"""
import sys; sys.path.insert(0, "tools")
import json, os, re, time, urllib.parse
import especies as E, especies_media as em
INFO = E.INFO; get = E.get; PRUEBA = E.PRUEBA
CACHE_F = "tools/especies_mundo_cache.json"
# (grupo, tipo, taxón, cuántas de España, cuántas del mundo)
GR = [("Aves", "Fauna", "Aves", 420, 2500), ("Mamíferos", "Fauna", "Mammalia", 110, 1200),
      ("Reptiles", "Fauna", "Reptilia", 90, 900), ("Anfibios", "Fauna", "Amphibia", 40, 500),
      ("Peces", "Fauna", "Actinopterygii", 450, 1000), ("Tiburones y rayas", "Fauna", "Elasmobranchii", 40, 150),
      ("Mariposas y polillas", "Fauna", "Lepidoptera", 1000, 1000), ("Libélulas", "Fauna", "Odonata", 80, 250),
      ("Escarabajos", "Fauna", "Coleoptera", 500, 400), ("Saltamontes y grillos", "Fauna", "Orthoptera", 200, 150),
      ("Abejas, avispas y hormigas", "Fauna", "Hymenoptera", 250, 250), ("Chinches y cigarras", "Fauna", "Hemiptera", 250, 200),
      ("Moscas y mosquitos", "Fauna", "Diptera", 150, 150), ("Arañas y escorpiones", "Fauna", "Arachnida", 250, 300),
      ("Caracoles y babosas", "Fauna", "Gastropoda", 250, 250), ("Pulpos y calamares", "Fauna", "Cephalopoda", 20, 40),
      ("Almejas y mejillones", "Fauna", "Bivalvia", 80, 60), ("Cangrejos", "Fauna", "Malacostraca", 120, 200),
      ("Medusas y corales", "Fauna", "Cnidaria", 60, 150), ("Estrellas y erizos de mar", "Fauna", "Echinodermata", 40, 80),
      ("Plantas con flor", "Flora", "Magnoliopsida", 3000, 2500), ("Plantas con flor", "Flora", "Liliopsida", 900, 1000),
      ("Coníferas", "Flora", "Pinopsida", 60, 250), ("Helechos", "Flora", "Polypodiopsida", 80, 150), ("Musgos", "Flora", "Bryophyta", 80, 80),
      ("Setas", "Setas", "Agaricomycetes", 600, 400), ("Setas", "Setas", "Pezizomycetes", 50, 40), ("Líquenes", "Setas", "Lecanoromycetes", 100, 80)]
# especies que todo el mundo busca y que no salen entre las más observadas (se ven poco en libertad)
FAMOSAS = {"Mamíferos": ["Giraffa camelopardalis", "Gorilla gorilla", "Gorilla beringei", "Pan troglodytes", "Pan paniscus", "Ailuropoda melanoleuca", "Ailurus fulgens", "Acinonyx jubatus", "Bison bonasus", "Bison bison", "Bos grunniens", "Bos mutus", "Vicugna vicugna", "Vicugna pacos", "Osphranter rufus", "Monodon monoceros", "Okapia johnstoni", "Helarctos malayanus", "Melursus ursinus", "Heterocephalus glaber", "Mesocricetus auratus", "Cavia porcellus", "Chinchilla lanigera", "Equus africanus", "Equus przewalskii"],
  "Aves": ["Aptenodytes forsteri", "Apteryx mantelli", "Strigops habroptila", "Psittacus erithacus", "Harpia harpyja", "Balaeniceps rex"],
  "Reptiles": ["Ophiophagus hannah", "Aldabrachelys gigantea"],
  "Anfibios": ["Ambystoma mexicanum", "Phyllobates terribilis", "Dendrobates tinctorius", "Andrias japonicus"],
  "Peces": ["Paracanthurus hepatus", "Betta splendens", "Pygocentrus nattereri", "Electrophorus electricus", "Hippoglossus hippoglossus", "Latimeria chalumnae"],
  "Cangrejos": ["Maja squinado", "Macrocheira kaempferi", "Nephrops norvegicus"],
  "Pulpos y calamares": ["Nautilus pompilius"],
  "Mariposas y polillas": ["Attacus atlas", "Morpho peleides", "Bombyx mori"],
  "Escarabajos": ["Dynastes hercules", "Goliathus goliatus"],
  "Arañas y escorpiones": ["Theraphosa blondi", "Pandinus imperator"],
  "Plantas con flor": ["Victoria amazonica", "Rafflesia arnoldii", "Amorphophallus titanum", "Dionaea muscipula", "Strelitzia reginae", "Vanilla planifolia", "Camellia sinensis", "Citrus limon", "Oryza sativa", "Leontopodium nivale", "Welwitschia mirabilis", "Bougainvillea glabra", "Jacaranda mimosifolia"]}
ENES = {"Lynx pardinus", "Capra pyrenaica", "Genetta genetta", "Herpestes ichneumon", "Macaca sylvanus", "Monachus monachus", "Orcinus orca", "Physeter macrocephalus", "Delphinus delphis", "Tursiops truncatus", "Aquila adalberti", "Serinus canaria", "Chamaeleo chamaeleon", "Caretta caretta", "Dermochelys coriacea", "Mola mola", "Thunnus thynnus", "Hippocampus hippocampus", "Hippocampus guttulatus", "Salmo salar", "Sardina pilchardus", "Engraulis encrasicolus", "Merluccius merluccius", "Dicentrarchus labrax", "Sparus aurata", "Epinephelus marginatus", "Xiphias gladius", "Cetorhinus maximus", "Prionace glauca", "Scyliorhinus canicula", "Torpedo marmorata", "Isurus oxyrinchus", "Homarus gammarus", "Cancer pagurus", "Maja squinado", "Palinurus elephas", "Nephrops norvegicus", "Necora puber", "Sepia officinalis", "Loligo vulgaris", "Graellsia isabellae", "Acherontia atropos", "Buthus occitanus", "Pinus pinea", "Abies pinsapo", "Dracaena draco", "Phoenix canariensis", "Phoenix dactylifera", "Ceratonia siliqua", "Crocus sativus"}
IUCN = {"Q219127": "CR", "Q96377276": "EN", "Q11394": "EN", "Q278113": "VU", "Q719675": "NT", "Q239509": "EW", "Q237350": "EX"}

def recuento(tid, lugar, lim):
    L = []; pag = 1
    while len(L) < lim and pag <= 20:
        q = "observations/species_counts?verifiable=true&quality_grade=research&hrank=species&lrank=species&per_page=500&page=%d&taxon_id=%s%s" % (pag, tid, lugar)
        j = em.inat_get(q, get); R = (j or {}).get("results", [])
        L += [(r["count"], r["taxon"]) for r in R if (r.get("taxon") or {}).get("rank") == "species"]
        if len(R) < 500: break
        pag += 1
    return L[:lim]

def main():
    t0 = time.time()
    # las de Navarra, para no repetirlas
    nav = {" ".join(o["s"].split()[:2]).lower() for o in E.antiguas()}; navk = {str(o["k"]) for o in E.antiguas()}
    C0 = {}
    for g, tipo, tax, nes, nmu in GR:
        if PRUEBA: nes = nmu = PRUEBA
        j = em.inat_get("taxa?q=%s&per_page=10" % tax, get)
        tid = next((r["id"] for r in (j or {}).get("results", []) if r.get("name") == tax), None)
        if not tid: INFO.append("%s: no encontrado en iNaturalist" % tax); continue
        ae = recuento(tid, "&place_id=6774", 500 if PRUEBA else 10000); a = ae[:nes]; enes = {t["id"] for _, t in ae}; b = recuento(tid, "", nmu)
        for es, R in ((1, a), (0, b)):
            for c, t in R:
                n = t["name"]
                if n.lower() in nav or t["id"] in C0: continue
                C0[t["id"]] = {"s": n, "g": g, "tipo": tipo, "es": int(t["id"] in enes), "c": c, "ext": t.get("extinct")}
        INFO.append("%s (%s): España %d · mundo %d" % (g, tax, len(a), len(b)))
    TIPO = {g: t for g, t, *_ in GR}; ya = {o["s"] for o in C0.values()}
    for g, L in FAMOSAS.items():
        for n in (L[:1] if PRUEBA else L):
            if n in ya or n.lower() in nav: continue
            j = em.inat_get("taxa?rank=species&per_page=5&q=" + urllib.parse.quote(n), get)
            t = next((t for t in (j or {}).get("results", []) if t.get("name") == n), None)
            if t: C0[t["id"]] = {"s": n, "g": g, "tipo": TIPO[g], "es": int(n in ENES), "c": t.get("observations_count") or 1, "ext": None}
            else: INFO.append("Famosa sin encontrar en iNaturalist: " + n)
    INFO.append("Candidatas: %d · %d s" % (len(C0), time.time() - t0)); print("\n".join(INFO), flush=True)
    # Wikidata: clave de GBIF, amenaza, solo con artículo en la Wikipedia en español
    lista = {}; C = {}; cache = {}
    try: cache = json.load(open(CACHE_F))
    except Exception: pass
    rehidrata(cache)
    perdidas = []
    def pregunta(lote, nivel=0):
        """Wikidata a veces corta un lote entero: se parte en dos y se repite, para no perder especies sin enterarse."""
        q = ('SELECT ?n ?g ?iu WHERE{VALUES ?n{%s} ?i wdt:P3151 ?n; wdt:P846 ?g. ?art schema:about ?i; schema:isPartOf <https://es.wikipedia.org/>.'
             'OPTIONAL{?i wdt:P141 ?iu}}') % " ".join('"%s"' % i for i in lote)
        j = get("https://query.wikidata.org/sparql?format=json&query=" + urllib.parse.quote(q), tries=3, timeout=90)
        if j is not None: return ((j.get("results") or {}).get("bindings", []))
        if len(lote) <= 5 or nivel > 5: perdidas.extend(lote); return []
        time.sleep(15); m = len(lote) // 2
        return pregunta(lote[:m], nivel + 1) + pregunta(lote[m:], nivel + 1)
    for lote in em.trozos(C0, 100):
        j = {"results": {"bindings": pregunta(lote)}}
        for r in ((j or {}).get("results") or {}).get("bindings", []):
            i, k = int(r["n"]["value"]), r["g"]["value"]
            if not k.isdigit() or k in navk or k in lista or i not in C0: continue
            o = C0[i]; lista[k] = o; cc = cache.setdefault(k, {}); cc["s"] = o["s"]; cc.setdefault("fam", "")
            if r.get("iu"): cc["iu"] = IUCN.get(r["iu"]["value"].rsplit("/", 1)[1], "")
        time.sleep(1.5)
    # las que ya teníamos de otras veces y hoy no han salido, se quedan
    por = {o["s"]: o for o in C0.values()}; tengo = {o["s"] for o in lista.values()}
    for k, cc in cache.items():
        o = por.get(cc.get("s"))
        if o and k not in lista and k not in navk and cc["s"] not in tengo: lista[k] = o
    faltan = [n for L in FAMOSAS.values() for n in L if n not in {o["s"] for o in lista.values()}]
    INFO.append("Sin respuesta de Wikidata: %d · famosas que se quedan fuera: %s" % (len(perdidas), ", ".join(faltan) or "ninguna"))
    INFO.append("Con artículo en español: %d · %d s" % (len(lista), time.time() - t0)); print(INFO[-1], flush=True)
    for k in lista: C[k] = cache[k]
    det = em.completa(C, lista, cache, get, INFO, tope=3.5 * 3600)   # el resto, en la siguiente pasada
    out = []; T = {}
    for k, e in lista.items():
        d = det.get(k) or {}; cc = cache[k]
        if not d.get("ph") or sum(len(x[1]) for x in d.get("tx") or []) < 140: continue
        n = d.get("es") or cc["s"]
        n = em.nombre(n, cc["s"])
        o = {"k": int(k), "g": e["g"], "tp": e["tipo"], "s": cc["s"], "n": n[:1].upper() + n[1:], "c": e["c"], "ph": d["ph"][0]["t"], "w": 1}
        if e["es"]: o["es"] = 1
        if d.get("eu"): o["eu"] = d["eu"][:1].upper() + d["eu"][1:]
        if d.get("cl"): o["cl"] = d["cl"]
        if d.get("au"): o["au"] = 1
        if cc.get("iu"): o["iu"] = cc["iu"]
        out.append(o); T.setdefault(int(k) % 1000, {})[k] = {a: d[a] for a in ("ph", "tx", "u", "au") if d.get(a)}
    INFO.append("Fuera de Navarra: %d fichas (%d de España) · con sonido: %d · %d s" % (len(out), sum(1 for o in out if o.get("es")), sum(1 for o in out if o.get("au")), time.time() - t0))
    from collections import Counter
    for g, n in Counter(o["g"] for o in out).most_common(): INFO.append("  %s: %d" % (g, n))
    open("tools/especies_mundo_info.txt", "w").write("\n".join(INFO) + "\n"); print("\n".join(INFO))
    if len(out) < (20 if PRUEBA else 2000): print("Pocas fichas: no se guarda"); return
    os.makedirs("docs/especies/m", exist_ok=True)
    for i in range(1000):
        json.dump(T.get(i, {}), open("docs/especies/m/%d.json" % i, "w", encoding="utf-8"), ensure_ascii=False, separators=(",", ":"), sort_keys=True)
    out.sort(key=lambda o: (o["g"], -o["c"]))
    json.dump({"t": time.strftime("%Y-%m-%d"), "e": out}, open("docs/especies/mundo.json", "w", encoding="utf-8"), ensure_ascii=False, separators=(",", ":"))
    em.guarda_ligera({k: cache[k] for k in lista if cache[k].get("md")}, CACHE_F)

def rehidrata(cache): em.rehidrata(cache, "docs/especies/m/%d.json", 1000)

if __name__ == "__main__":
    main()
