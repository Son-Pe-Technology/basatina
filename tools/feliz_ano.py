"""
🍇 Felicitación de Año Nuevo 2027 a las 00:00 en punto (31 dic. 2026, lo pidió Pedro): primero en euskera y luego en castellano.
La lanza .github/workflows/feliz-ano.yml varias veces la tarde del 31, porque GitHub puede retrasar horas los robots programados:
el primero que sale se queda esperando hasta la medianoche de Madrid y la manda. Los demás hacen cola detrás y, como arrancan
pasada la medianoche, no mandan nada: así no se repite. Solo vale para esta Nochevieja (CUANDO).
Va al tema «avisos» (y a los iPhone apuntados, por la cola del servidor de casa).
"""
import datetime, os, sys, time
from zoneinfo import ZoneInfo
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from push import enviar

CUANDO = datetime.datetime(2027, 1, 1, 0, 0, 0, tzinfo=ZoneInfo("Europe/Madrid")).timestamp()
MAX_ESPERA = 5.6 * 3600   # GitHub corta los trabajos a las 6 horas
TITULO = "🍇 Urte berri on! ¡Feliz Año Nuevo!"
TEXTO = ("BasatiNA taldeak 2027 zoriontsua opa dizue. Eskerrik asko gurekin egoteagatik!\n"
         "El equipo de BasatiNA os desea un feliz 2027. ¡Gracias por estar con nosotros!")


def main():
    falta = CUANDO - time.time()
    if falta <= 0:
        print("Ya ha pasado la medianoche: no se manda nada."); return 0
    if falta > MAX_ESPERA:
        print("Falta demasiado (%.1f h): lo hará una vuelta posterior." % (falta / 3600)); return 0
    print("Esperando %.0f minutos hasta las 00:00…" % (falta / 60), flush=True)
    while True:
        falta = CUANDO - time.time()
        if falta <= 0:
            break
        time.sleep(min(falta, 60))
    for _ in range(3):
        if enviar("avisos", TITULO, TEXTO, "", horas=24):
            return 0
        time.sleep(10)
    return 1


if __name__ == "__main__":
    sys.exit(main())
