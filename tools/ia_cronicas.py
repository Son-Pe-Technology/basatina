"""
📰 Crónicas de BasatiNA con NUESTROS datos (21 dic. 2026, lo pidió Pedro): borrascas y embalses de la semana.

  python3 tools/ia_cronicas.py  ->  priv/ia_borradores.json (repositorio PRIVADO), siempre A REVISIÓN a mano

De dónde salen los datos: el mini PC HP de casa (raspberry/rios/cronicas_datos.py) apunta cada hora los ríos, los
embalses y la lluvia del radar, y cuando pasa una borrasca (o los lunes, para los embalses) deja los números ya
calculados en «rutas_casa»/radar/cronicas_datos.json. Aquí NO se calcula nada:
  1. La IA escribe la noticia SOLO con esas cifras (se le prohíbe añadir nada).
  2. Se comprueba que CADA número del titular y del texto está en los datos. Si alguno no está, se le pide UNA vez que
     lo corrija; si aún así queda alguno, va a revisión marcado en rojo («❌ cifra que no está en los datos»).
  3. Va SIEMPRE a los borradores (Noticias → Borradores de la IA), nunca se publica sola. Cuando veáis que salen bien
     se puede cambiar (A_MANO = False).
Cada crónica tiene una «clave» (borrasca-2026-12-20, embalses-2026-S52…): no se escribe dos veces la misma.
"""
import json, os, re, sys, hashlib, datetime, urllib.request

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from ia import llamar, json_de, avisar, avisar_error, IAError

URL = os.environ.get("CRONICAS_URL", "https://basatina-rutas.tail90d42d.ts.net/radar/cronicas_datos.json")
ARCH = os.environ.get("IA_ARCH", "priv/ia_borradores.json")
A_MANO = True             # True = siempre a revisión. False = se publicaría sola si todas las cifras cuadran (aún no)

SIS = """Eres el redactor de BasatiNA, una app sin ánimo de lucro de Navarra. Escribes CRÓNICAS PROPIAS con datos que
ha recogido BasatiNA (ríos, embalses, lluvia del radar). Te paso los datos en JSON. Reglas, sin excepción:
- Usa SOLO los datos del JSON. No añadas cifras, causas, nombres de borrascas, daños, cortes de carreteras, comparaciones
  con otros años ni nada que no esté en los datos. Si algo no está, no lo cuentes.
- Copia las cifras tal cual (puedes poner la coma decimal: 1,4 m). No redondees, no sumes, no restes, no calcules
  porcentajes nuevos. Si quieres decir cuánto subió, usa el campo "subida".
- La lluvia del radar es una ESTIMACIÓN: dilo así («según el radar», «estimación»), nunca «se registraron».
  Si no hay datos de lluvia, no hables de lluvia.
- Un aviso amarillo NO es desbordamiento: no digas que el río se desbordó, salvo que lo digan los datos (nunca lo dicen).
- Tono informativo, cercano y tranquilo, sin alarmismo («brutal», «histórico», «récord» prohibidos). Castellano de España.
- Fechas: usa las del JSON («el sábado 20»). Nada de «ayer» u «hoy».
- Titular de menos de 90 caracteres. Texto de 3 a 6 párrafos cortos, separados con una línea en blanco.
- Termina con una línea de fuentes: «Datos: …» con las fuentes del JSON.
Responde SOLO con este JSON:
{"titulo":"…","texto":"…"}"""

TIPOS = {"borrasca": "Crónica de la crecida de los ríos tras la borrasca (lo que subió cada río, la lluvia del radar y lo que ganaron los embalses).",
         "embalses": "Cómo están los embalses de Navarra esta semana y cuánto han subido o bajado en 7 días."}


def baja(u):
    with urllib.request.urlopen(urllib.request.Request(u + "?t=" + datetime.datetime.utcnow().strftime("%Y%m%d%H"),
                                                       headers={"User-Agent": "BasatiNA-cronicas"}), timeout=40) as r:
        return json.load(r)


# ---------------------------------------------------------------- comprobar cifras
NUM = re.compile(r"(?<![\w])(\d{1,3}(?:\.\d{3})+|\d+)(?:[,.](\d+))?(?![\w])")


def numeros(t):
    """Todos los números de un texto como float (1.234,5 → 1234.5; 1,4 → 1.4)."""
    out = []
    for m in NUM.finditer(t or ""):
        ent = m.group(1).replace(".", "")
        try:
            out.append(float(ent + ("." + m.group(2) if m.group(2) else "")))
        except ValueError:
            pass
    return out


def permitidos(d):
    """Números que puede usar el texto: todos los del JSON (también los de las fechas: «20», «17:00»),
    en metros y en centímetros, con sus redondeos; y el 0 y el 1. (21 dic. 2026: antes se dejaban pasar todos del 0 al 12,
    pero así un «5 sin experiencia» inventado no se pillaba: ahora cualquier cuenta tiene que estar en los datos)."""
    P = {0.0, 1.0}
    for v in numeros(json.dumps(d, ensure_ascii=False)) + [float(x) for x in _valores(d)]:
        for x in (v, round(v), round(v, 1), round(v * 100), abs(v), round(abs(v), 1), round(abs(v))):
            P.add(round(float(x), 2))
    return P


def _valores(o):
    if isinstance(o, bool) or o is None:
        return
    if isinstance(o, (int, float)):
        yield o
    elif isinstance(o, dict):
        for v in o.values():
            yield from _valores(v)
    elif isinstance(o, list):
        for v in o:
            yield from _valores(v)


def raros(texto, d):
    P = permitidos(d)
    return sorted({("%g" % n).replace(".", ",") for n in numeros(texto) if round(n, 2) not in P})


# ---------------------------------------------------------------- una crónica
def escribe(d):
    datos = {k: v for k, v in d.items() if not k.startswith("_") and k not in ("clave", "cat")}
    msg = f"TIPO DE CRÓNICA: {TIPOS.get(d['tipo'], d['tipo'])}\n\nDATOS (JSON):\n" + json.dumps(datos, ensure_ascii=False, indent=1)
    R = json_de(llamar(SIS, msg, 1500))
    malos = raros(R.get("titulo", "") + "\n" + R.get("texto", ""), d)
    if malos:
        R2 = json_de(llamar(SIS, msg + "\n\nTU VERSIÓN ANTERIOR LLEVABA ESTAS CIFRAS QUE NO ESTÁN EN LOS DATOS: " + ", ".join(malos) +
                            ". Escríbela otra vez usando SOLO cifras que estén en el JSON, tal cual.", 1500))
        if R2.get("titulo") and R2.get("texto"):
            R = R2
        malos = raros(R.get("titulo", "") + "\n" + R.get("texto", ""), d)
    return R, malos


def c(x):
    return ("%g" % x).replace(".", ",") if isinstance(x, (int, float)) else str(x)


def resumen_datos(d):
    """Lista corta de los datos, para verlos al revisar (debajo del texto, en «Datos comparados»)."""
    L = []
    for r in d.get("rios") or []:
        for e in r["estaciones"][:3]:
            L.append(f"{e['sitio']}: de {c(e['antes'])} a {c(e['maximo'])} {e['unidad']} ({e['cuando_maximo']})"
                     + (f", aviso {e['aviso_maximo']}" if e.get("aviso_maximo") else ""))
    ll = d.get("lluvia_radar") or {}
    for p in (ll.get("pueblos") or [])[:3]:
        L.append(f"Lluvia (radar) {p['pueblo']}: {c(p['litros_m2'])} l/m²")
    for e in (d.get("embalses") or [])[:4]:
        L.append(f"{e['embalse']}: {c(e['ahora_hm3'])} hm³ ({'+' if (e.get('cambio_hm3') or 0) > 0 else ''}{c(e.get('cambio_hm3'))})")
    return [{"dato": x, "coinciden": True} for x in L[:12]]


def main():
    try:
        J = baja(URL)
    except Exception as e:
        print("No se pudieron bajar los datos de las crónicas (¿servidor de casa apagado?):", e); return
    items = J.get("items") or []
    try:
        B = json.load(open(ARCH, encoding="utf-8"))
    except Exception:
        B = {"items": []}
    B.setdefault("items", [])
    ya = {x.get("clave") for x in B["items"] if x.get("clave")}
    nuevas = 0
    ahora = datetime.datetime.utcnow()
    for d in items:
        if d.get("clave") in ya or d.get("tipo") not in TIPOS:
            continue
        try:
            R, malos = escribe(d)
        except IAError as e:
            avisar_error(e); break
        t, x = (R.get("titulo") or "").strip(), (R.get("texto") or "").strip()
        if not t or not x:
            print("  la IA no ha devuelto crónica para", d["clave"]); continue
        du = ["Crónica con datos propios de BasatiNA: revisa que se entiende bien antes de publicar."]
        if malos:
            du.append("❌ Cifras que NO están en los datos (corrígelas o quítalas): " + ", ".join(malos))
        fu = [{"f": f, "u": "https://basatina.es", "t": "Datos recogidos por BasatiNA"} for f in d.get("fuentes", [])]
        B["items"].insert(0, {"id": hashlib.sha1(d["clave"].encode()).hexdigest()[:12], "clave": d["clave"],
                              "creada": ahora.strftime("%Y-%m-%dT%H:%MZ"), "estado": "duda",
                              "titulo": t[:120], "texto": x[:4500], "pueblo": "Navarra", "cat": d.get("cat", "El tiempo"),
                              "fuentes": fu, "leidas": [], "datos": resumen_datos(d), "dudas": du, "copias": [],
                              "auto_v": 2, "auto_motivo": "crónica con datos propios: siempre revisada a mano" if A_MANO else ""})
        nuevas += 1
        print("  + crónica", d["clave"], "·", t, "· cifras raras:", malos or "ninguna")
    if not nuevas:
        print("Crónicas: nada nuevo"); return
    os.makedirs(os.path.dirname(ARCH) or ".", exist_ok=True)
    json.dump(B, open(ARCH, "w", encoding="utf-8"), ensure_ascii=False, indent=1)
    avisar("📰 IA: hay una crónica de BasatiNA para revisar",
           f"Hay {nuevas} crónica(s) nueva(s) escrita(s) con los datos de BasatiNA (ríos, embalses, lluvia). "
           "Revísalas en la app: Noticias → Borradores de la IA (modo Administrador).")


if __name__ == "__main__":
    main()
