"""
🗣️ Noticias de BasatiNA también en euskera (21 dic. 2026, lo pidió Pedro).

  python3 tools/ia_euskera.py   ->  añade «eu»: {"titulo", "texto", "h"} a las noticias de noticias/ia_publicadas.json

Quien tiene la app en euskera (menú → idioma) ve esas noticias en euskera; si una no tiene traducción, sale en castellano.
De momento solo se traducen «El tiempo hoy» (id tiempo-…), «Empleo en Navarra» (id empleo-…) y las crónicas con datos propios (las que llevan «clave»).
Con EU_TODAS=1 se traducirían todas las noticias propias (cuando se haya visto que el euskera sale bien).

  · Se usa un modelo mejor que el de las noticias (IA_MODELO_EU, Sonnet), porque en euskera es donde más se notan los fallos.
  · Se comprueba que el texto en euskera lleva LAS MISMAS cifras que el castellano (ni una más). Si no, se repite una vez;
    si sigue sin cuadrar, esa noticia se queda solo en castellano.
  · «h» es una huella del texto en castellano: si alguien corrige la noticia, se vuelve a traducir sola.
"""
import hashlib, json, os, sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from ia import llamar, json_de, avisar_error, IAError, MODELO_EU
from ia_cronicas import numeros

PUB = "noticias/ia_publicadas.json"
TODAS = os.environ.get("EU_TODAS", "0") == "1"
MAX = int(os.environ.get("EU_MAX", "12"))      # traducciones por pasada, como mucho (controla el gasto)

SIS = """Euskaraz idazten duen kazetaria zara, Nafarroako BasatiNA aplikazioarentzat. Gaztelaniaz idatzitako albiste bat
euskarara ekarri behar duzu: euskara batu natural eta argian, Nafarroako irakurle batek egunkari batean irakurriko lukeen
moduan (ez hitzez hitzeko itzulpenik). Arauak:
- Edukia ez aldatu: ez gehitu ez kendu daturik. Zenbaki guztiak berdin-berdin utzi (1,4 → 1,4; 22 → 22; 14:00 → 14:00).
- Herri eta leku izenak: izen ofizial elebiduna badute, euskarazko zatia erabili (Pamplona / Iruña → Iruña;
  Estella-Lizarra → Lizarra; Alsasua / Altsasu → Altsasu; Navarra → Nafarroa). Izen ofiziala gaztelaniaz bakarrik
  badago (Tudela, Tafalla, Peralta…), bere horretan utzi edo forma ezagun eta finkatua erabili (Tutera, Erribera…).
  Ez asmatu izenik: zalantzarik baduzu, utzi jatorrizkoa.
- Erakundeen izenak: AEMET, Euskalmet, Ebroko Konfederazio Hidrografikoa, Nafarroako Gobernua.
- Tonu lasaia eta hurbila. Ez erabili emojirik.
- Titularra 90 karaktere baino gutxiagokoa. Paragrafoak lerro huts batez bereizita, jatorrizkoan bezala.
- Jatorrizkoan hitz bat edo esaldi bat **izartxo bikoitzen** artean badago (letra lodia), markatu berdin itzulpenean dagokion zatia.
  Ez erabili izartxorik bestela.
JSON hau bakarrik itzuli: {"titulo":"…","texto":"…"}"""


def huella(x):
    return hashlib.sha1((x.get("titulo", "") + "\n" + x.get("texto", "")).encode()).hexdigest()[:10]


def toca(x):
    return TODAS or str(x.get("id", "")).startswith(("tiempo-", "empleo-")) or bool(x.get("clave"))


def cifras(t):
    return {round(n, 2) for n in numeros(t)}


def traduce(x):
    msg = f"TITULARRA: {x['titulo']}\n\nTESTUA:\n{x['texto']}"
    es = cifras(x["titulo"] + " " + x["texto"])
    for intento in range(2):
        R = json_de(llamar(SIS, msg, 2500, modelo=MODELO_EU))
        t, tx = (R.get("titulo") or "").strip(), (R.get("texto") or "").strip()
        if not t or not tx:
            continue
        de_mas = cifras(t + " " + tx) - es
        if not de_mas:
            return {"titulo": t[:140], "texto": tx[:6000], "h": huella(x)}
        print("  cifras que no están en el castellano:", sorted(de_mas))
        msg += "\n\nAURREKO ITZULPENEAN JATORRIZKOAN EZ DAUDEN ZENBAKIAK ZEUDEN: " + ", ".join("%g" % n for n in sorted(de_mas)) + \
               ". Itzuli berriro, jatorrizkoaren zenbakiak bakarrik erabiliz."
    return None


def main():
    try:
        P = json.load(open(PUB, encoding="utf-8"))
    except Exception:
        print("No hay noticias publicadas"); return
    hechas = 0
    for x in P.get("items", []):
        if hechas >= MAX:
            break
        if not toca(x) or (x.get("eu") or {}).get("h") == huella(x):
            continue
        try:
            e = traduce(x)
        except IAError as err:
            avisar_error(err); break
        hechas += 1
        if e:
            x["eu"] = e
            print("  🗣️", x["titulo"], "→", e["titulo"])
        else:
            x.pop("eu", None)
            print("  ✋ se queda solo en castellano:", x["titulo"])
    if hechas:
        json.dump(P, open(PUB, "w", encoding="utf-8"), ensure_ascii=False, indent=1)
    print("Euskera: %d traducida(s)" % hechas)


if __name__ == "__main__":
    main()
