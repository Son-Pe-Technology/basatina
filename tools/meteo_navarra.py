"""🌡️ Medidas reales de las estaciones de Meteo Navarra (23 dic. 2026, lo pidió Pedro)

Lee el boletín diario de las estaciones automáticas (meteo.navarra.es, del Gobierno de Navarra y del Ministerio): lluvia,
rachas y temperaturas. Lo usa tools/ia_cronicas.py para el «balance del agua», en vez de la lluvia estimada por radar, que
se queda muy corta (borrasca Diane: 52 l/m² de media en Baztan y Bidasoa, y la estación de Lesaka midió 167).
Los datos son provisionales. Una petición por día, con pausa.

  python3 tools/meteo_navarra.py 2026-12-19 2026-12-22     enseña lo que saldría
"""
import datetime, html, json, re, sys, time, urllib.parse, urllib.request

URL = "https://meteo.navarra.es/estaciones/resumen_diario_auto_m.cfm?"
UA = {"User-Agent": "BasatiNA/1.0 (https://basatina.es; participa@basatina.es)"}
# estación del boletín → (nombre para la noticia, comarca). Si aparece una nueva, se salta hasta ponerla aquí.
B, U, S, P, C, R, T, M, A, V = ("Baztan y Bidasoa", "Ultzama, Esteribar y Auritz", "Sakana y Aralar", "Pirineo (Roncal y Salazar)",
    "Pamplona y Cuenca", "Prepirineo (Aoiz, Lumbier, Sangüesa)", "Tierra Estella", "Zona Media (Tafalla, Olite)",
    "Ribera Alta (Peralta, Lodosa)", "Ribera (Tudela, Bardenas)")
EST = {"Gorramendi GN": ("Gorramendi", B), "Lesaka (Astazelaieta) GN": ("Lesaka", B), "Goizueta GN": ("Goizueta", B),
 "Santesteban GN": ("Santesteban", B), "Etxalar (Orizkiko Lepoa) GN": ("Etxalar", B), "Bera (Larrategaña) GN": ("Bera", B),
 "Iñarbegi GN": ("Iñarbegi", B), "Eltzaburu GN": ("Eltzaburu", U), "Oskotz GN": ("Oskotz", U), "Irabia GN": ("Irabia", U),
 "Etxarri Aranatz GN": ("Etxarri Aranatz", S), "Aralar GN": ("Aralar", S), "Urbasa GN": ("Urbasa", S),
 "Trinidad de Iturgoien GN": ("Trinidad de Iturgoien", T), "Erremendia (Salazar) GN": ("Erremendia", P),
 "Abodi (Pikatua) GN": ("Abodi", P), "Isaba-Refugio Belagua GN": ("Belagua", P), "Pamplona GN": ("Pamplona", C),
 "Beortegui GN": ("Beortegui", C), "El Perdón GN": ("El Perdón", C), "Carrascal GN": ("Carrascal", M), "Yesa GN": ("Yesa", R),
 "Aoiz GN": ("Aoiz", R), "Arangoiti GN": ("Arangoiti", R), "Aibar MAPA": ("Aibar", R), "Guetadar GN": ("Guetadar", R),
 "Estella GN": ("Estella", T), "Villanueva de Yerri GN": ("Villanueva de Yerri", T), "Aguilar de Codés GN": ("Aguilar de Codés", T),
 "Los Arcos MAPA": ("Los Arcos", T), "Bargota MAPA": ("Bargota", T), "Sesma MAPA": ("Sesma", T), "Tafalla GN": ("Tafalla", M),
 "San Martín de Unx MAPA": ("San Martín de Unx", M), "Ujué GN": ("Ujué", M), "Artajona MAPA": ("Artajona", M), "Adiós MAPA": ("Adiós", M),
 "Miranda de Arga MAPA": ("Miranda de Arga", M), "Murillo el Fruto MAPA": ("Murillo el Fruto", M),
 "Carcastillo (La Oliva) GN": ("Carcastillo", A), "Falces MAPA": ("Falces", A), "San Adrián MAPA": ("San Adrián", A),
 "Sartaguda GN": ("Sartaguda", A), "Tudela (Valdetellas) MAPA": ("Tudela", V), "Bardenas (El Yugo) GN": ("Bardenas (El Yugo)", V),
 "Bardenas (El Plano) MAPA": ("Bardenas (El Plano)", V), "Bardenas (Loma Negra) GN": ("Bardenas (Loma Negra)", V),
 "Ablitas MAPA": ("Ablitas", V), "Cascante MAPA": ("Cascante", V), "Fitero MAPA": ("Fitero", V)}
MES = "enero febrero marzo abril mayo junio julio agosto septiembre octubre noviembre diciembre".split()
SEM = "lunes martes miércoles jueves viernes sábado domingo".split()
cuando = lambda d: "%s %d de %s" % (SEM[d.weekday()], d.day, MES[d.month - 1])


def dia(d):
    """{estación: {p, r, tx, tn}} de un día: lluvia (l/m²), racha (km/h; a 10 m o, si no hay, a 2 m), máxima y mínima (°C)."""
    q = urllib.parse.urlencode({"estacion_tipo": "AUTO", "dia": d.strftime("%d/%m/%Y")})
    b = urllib.request.urlopen(urllib.request.Request(URL + q, headers=UA), timeout=60).read()
    try: t = b.decode("utf-8")
    except UnicodeDecodeError: t = b.decode("latin1")
    out = {}
    for fila in re.findall(r"(?s)<tr[^>]*>(.*?)</tr>", t):
        c = [re.sub(r"\s+", " ", html.unescape(re.sub(r"<[^>]+>", " ", x))).strip() for x in re.findall(r"(?s)<t[dh][^>]*>(.*?)</t[dh]>", fila)]
        if len(c) != 22 or c[0] not in EST: continue
        def f(x):
            try: return float(x.replace(",", "."))
            except ValueError: return None
        r10 = f(c[18])
        out[c[0]] = {"tx": f(c[2]), "tn": f(c[3]), "p": f(c[7]), "r": r10 if r10 is not None else f(c[12])}
    return out


def medidas(d0, d1, trae=dia):
    """Resumen entre dos días (incluidos), o None si faltan demasiadas estaciones."""
    D, d = {}, d0
    while d <= d1:
        D[d] = trae(d); d += datetime.timedelta(days=1)
        if trae is dia and d <= d1: time.sleep(2)
    llu = {}
    for n in EST:                                      # solo las que tienen TODOS los días: si no, el total saldría corto
        v = [D[x].get(n, {}).get("p") for x in D]
        if None not in v: llu[n] = sum(v)
    if len(llu) < 20: return None
    Z = {}
    for n, v in llu.items(): Z.setdefault(EST[n][1], []).append((v, EST[n][0]))
    com = [{"comarca": z, "estaciones": [{"estacion": n, "litros_m2": round(v)} for v, n in sorted(L, reverse=True)[:3]]} for z, L in Z.items()]
    com.sort(key=lambda z: -z["estaciones"][0]["litros_m2"])
    rac = {}
    for x in D:
        for n, v in D[x].items():
            if v["r"] is not None and v["r"] > rac.get(n, (0,))[0]: rac[n] = (v["r"], x)
    rac = sorted(((v, x, EST[n][0]) for n, (v, x) in rac.items()), reverse=True)
    tx = max((v["tx"], x, EST[n][0]) for x in D for n, v in D[x].items() if v["tx"] is not None)
    tn = min((v["tn"], x, EST[n][0]) for x in D for n, v in D[x].items() if v["tn"] is not None)
    o = {"desde": cuando(d0), "hasta": cuando(d1), "lluvia_por_comarcas": com, "lluvia_pamplona_l_m2": round(llu["Pamplona GN"]) if "Pamplona GN" in llu else None,
         "rachas_maximas": [{"estacion": n, "km_h": round(v), "dia": cuando(x)} for v, x, n in rac[:3] if v >= 60],
         "temperatura_maxima": {"estacion": tx[2], "grados": tx[0], "dia": cuando(tx[1])},
         "temperatura_minima": {"estacion": tn[2], "grados": tn[0], "dia": cuando(tn[1])},
         "nota": "Medidas de estaciones automáticas, provisionales. En las cumbres la lluvia real suele ser mayor que la medida."}
    return {k: v for k, v in o.items() if v not in (None, [])}


if __name__ == "__main__":
    f = datetime.date.fromisoformat
    print(json.dumps(medidas(f(sys.argv[1]), f(sys.argv[2])), ensure_ascii=False, indent=1))
