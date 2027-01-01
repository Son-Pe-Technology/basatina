"""🇳🇴 El tiempo de reserva, del Instituto Meteorológico de Noruega (1 ene. 2027, lo pidió Pedro: «¿y una tercera opción?»)

Open-Meteo es la fuente principal. Si no contesta, web/om-casa.js monta la pantalla con esto. Cada 3 horas se pide la previsión
de los 29 pueblos de la app y de los 272 municipios (MET Norway, Locationforecast 2.0; fuera de los países nórdicos sale del
modelo del centro europeo, ~9 km) y se deja en la rama «noruega»: indice.json y un archivo por punto (p/0.json…).

- Gratis y sin clave. Condiciones: User-Agent con contacto, menos de 20 consultas por segundo, citar (CC BY 4.0). No usar el nombre «Yr».
- Da horas sueltas unos 2-3 días y luego cada 6 horas: esas se reparten hora a hora (temperatura en línea recta, lluvia a partes iguales).
- No da rachas, probabilidad de lluvia ni cota: quedan vacías. Nunca se ponen a cero.
- La nieve (cm) se calcula de los litros cuando su dibujo es de nieve (1 litro ≈ 0,7 cm, como Open-Meteo) y la mitad si es aguanieve.
- Se conservan las horas ya pasadas (7 días), porque la app pide también ayer y la semana anterior.
Formato de p/N.json: {la, lo, gen, upd, t0: hora UTC de la primera (horas desde 1970), v: {t,ap,h,pr,n,w,d,r,c,s: [..]}} (null = no hay).
"""
import concurrent.futures as cf, datetime, gzip, json, os, re, sys, time, urllib.request
AQUI = os.path.dirname(os.path.abspath(__file__)); PUB = os.environ.get("NORUEGA_PUB", "pub"); ATRAS = 7 * 24
URL = "https://api.met.no/weatherapi/locationforecast/2.0/complete?lat=%.4f&lon=%.4f"
UA = {"User-Agent": "BasatiNA/1.0 https://basatina.es participa@basatina.es", "Accept-Encoding": "gzip"}
# dibujo de MET → código WMO que entiende la app
COD = {"clearsky": 0, "fair": 1, "partlycloudy": 2, "cloudy": 3, "fog": 45}


def codigo(s):
    if not s: return None
    s = s.split("_")[0]
    if s in COD: return COD[s]
    if "thunder" in s: return 95
    n = 0 if s.startswith("light") else 2 if s.startswith("heavy") else 1
    if "sleet" in s: return 71                                   # aguanieve: «nieve» débil, para no quedarse corto
    if "snow" in s: return (85 if n < 2 else 86) if "showers" in s else (71, 73, 75)[n]
    if "rain" in s: return (80 if "showers" in s else 61) + (n if "showers" in s else 2 * n)
    return None


def nieve(s, mm): return None if mm is None or not s else round(mm * .7, 2) if "snow" in s else round(mm * .35, 2) if "sleet" in s else 0


def horas(j):
    """La respuesta de MET, hora a hora: {hora UTC desde 1970: {campo: valor}}"""
    H = {}; S = [(int(datetime.datetime.fromisoformat(x["time"].replace("Z", "+00:00")).timestamp()) // 3600, x["data"]) for x in j["properties"]["timeseries"]]
    K = (("t", "air_temperature", 1), ("ap", "apparent_air_temperature", 1), ("h", "relative_humidity", 1), ("pr", "air_pressure_at_sea_level", 1), ("n", "cloud_area_fraction", 1), ("w", "wind_speed", 3.6))
    val = lambda d: {k: round(d["instant"]["details"][c] * m, 0 if k in "hn" else 1) for k, c, m in K if d["instant"]["details"].get(c) is not None}
    for i, (h, d) in enumerate(S):
        a = val(d); sig = S[i + 1] if i + 1 < len(S) else None; n = min(sig[0] - h, 6) if sig else 1
        b = val(sig[1]) if sig else {}
        for p in ("next_1_hours",) if n == 1 else ("next_6_hours", "next_1_hours"):
            q = d.get(p)
            if q: break
        s = (q or {}).get("summary", {}).get("symbol_code"); mm = (q or {}).get("details", {}).get("precipitation_amount"); largo = 6 if q and p == "next_6_hours" else 1
        for k in range(n):
            x = {c: round(v + (b[c] - v) * k / n, 0 if c in "hn" else 1) if c in b else v for c, v in a.items()}
            dv = d["instant"]["details"].get("wind_from_direction")
            if dv is not None: x["d"] = round(dv)
            # Open-Meteo da en cada hora la lluvia de la hora ANTERIOR: la de h a h+1 va en h+1
            H.setdefault(h + k, {}).update(x)
            if q and k < largo:
                H[h + k]["c"] = codigo(s)
                if mm is not None: H.setdefault(h + k + 1, {}).update({"r": round(mm / largo, 2), "s": nieve(s, mm / largo)})
    return {h: x for h, x in H.items() if "t" in x}


def puntos():
    L = [[t[1], t[2]] for t in json.load(open(os.path.join(AQUI, "..", "raspberry", "pueblos", "pueblos-base.json"), encoding="utf-8"))]
    s = open(os.path.join(AQUI, "..", "web", "tiempo-detalle.js"), encoding="utf-8").read()
    M = json.loads(re.search(r"const MUNI=(\[\[.*?\]\]);", s, re.S).group(1))
    for m in M:
        if all((m[1] - p[0]) ** 2 + ((m[2] - p[1]) * .73) ** 2 > .009 ** 2 for p in L): L.append([m[1], m[2]])
    return L


def uno(i, p):
    f = os.path.join(PUB, "p", "%d.json" % i); V = {}
    try:
        v = json.load(open(f))
        if [v["la"], v["lo"]] == p:
            n = len(v["v"]["t"]); V = {v["t0"] + k: {c: L[k] for c, L in v["v"].items() if L[k] is not None} for k in range(n)}
    except Exception: pass
    for intento in range(3):
        try:
            r = urllib.request.urlopen(urllib.request.Request(URL % tuple(p), headers=UA), timeout=30); b = r.read()
            j = json.loads(gzip.decompress(b) if r.headers.get("Content-Encoding") == "gzip" else b); break
        except Exception as e:
            if intento == 2 or getattr(e, "code", 0) in (403, 429): print("  ", i, p, e, flush=True); return False
            time.sleep(4)
    N = horas(j)
    if len(N) < 48: print("  ", i, p, "respuesta corta"); return False
    ini, ya = min(N), int(time.time()) // 3600
    T = {h: x for h, x in V.items() if ya - ATRAS <= h < ini}
    if ini in V: N[ini] = {**{c: V[ini][c] for c in ("r", "s") if c in V[ini]}, **N[ini]}   # la lluvia de la hora que acaba ahora
    T.update(N); a, z = min(T), max(T)
    J = {"la": p[0], "lo": p[1], "gen": int(time.time()), "upd": j["properties"]["meta"]["updated_at"], "t0": a,
         "v": {c: [int(v) if c in "hn" and v is not None else v for v in (T.get(h, {}).get(c) for h in range(a, z + 1))] for c in ("t", "ap", "h", "pr", "n", "w", "d", "r", "c", "s")}}
    json.dump(J, open(f, "w"), separators=(",", ":")); return True


def main():
    os.makedirs(os.path.join(PUB, "p"), exist_ok=True); P = puntos(); t = time.time()
    with cf.ThreadPoolExecutor(4) as x: R = list(x.map(lambda a: uno(*a), enumerate(P)))   # 4 a la vez: muy por debajo de su límite
    b = sum(R); print("%d de %d puntos en %d s" % (b, len(P), time.time() - t))
    if b < len(P) * .9: print("::error::Noruega: solo %d de %d puntos" % (b, len(P)))
    if not b: return 1
    json.dump({"gen": int(time.time()), "fuente": "MET Norway (CC BY 4.0)", "buenos": b, "p": P}, open(os.path.join(PUB, "indice.json"), "w"), separators=(",", ":"))
    open("cambio", "w").close(); return 0 if b >= len(P) * .9 else 1


if __name__ == "__main__": sys.exit(main())
