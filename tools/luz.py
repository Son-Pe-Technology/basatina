"""💡 Precio de la luz por horas (29 dic. 2026, lo pidió Pedro)

Lo lanza .github/workflows/luz.yml y deja luz.json en la rama «luz»; la app (web/luz.js) solo baja ese archivo.
Fuente: Red Eléctrica (ESIOS), archivo público n.º 70, «PVPC»: la tarifa regulada de la península (2.0TD, columna PCB),
con peajes y cargos y SIN impuestos. El precio de mañana sale hacia las 20:15.
Se guardan ayer, hoy y (si ya está) mañana. Si Red Eléctrica falla, se conserva lo que había.
2 ene. 2027: si ESIOS no contesta, el mismo precio de la otra web de Red Eléctrica (REData, apidatos.ree.es).
"""
import datetime, json, os, time, urllib.request
from zoneinfo import ZoneInfo
PUB = os.environ.get('LUZ_PUB', 'pub')
VIEJO = os.environ.get('LUZ_VIEJO') or 'https://raw.githubusercontent.com/Son-Pe-Technology/basatina/luz/luz.json'
UA = {'User-Agent': 'BasatiNA/1.0 (https://basatina.es; participa@basatina.es)', 'Accept': 'application/json'}


# en el HP, LUZ_VIEJO es su propio archivo (file://…), así no depende de GitHub (raspberry/reserva)
def viejos(): return baja(VIEJO if VIEJO.startswith('file:') else VIEJO + '?t=%d' % time.time())['dias']


def baja(u): return json.loads(urllib.request.urlopen(urllib.request.Request(u, headers=UA), timeout=60).read().decode('utf-8'))


def lee(j, f):
    """[[hora, €/kWh]…] del día f, o None. Con el cambio de hora puede haber 23 o 25; si vinieran cuartos de hora, se hace la media."""
    H = {}
    for i, x in enumerate(j.get('PVPC') or []):
        if x.get('Dia') != f.strftime('%d/%m/%Y'): continue
        H.setdefault(int(x['Hora'][:2]), []).append(float(x['PCB'].replace('.', '').replace(',', '.')) / 1000)
    L = [[h, round(sum(v) / len(v), 5)] for h, v in sorted(H.items())]
    return L if len(L) >= 23 and all(-1 < p < 5 for _, p in L) else None



def redata(f):
    """Lo mismo que lee(), de la otra web de Red Eléctrica. Península."""
    s = f.isoformat()
    j = baja('https://apidatos.ree.es/es/datos/mercados/precios-mercados-tiempo-real?start_date=%sT00:00&end_date=%sT23:59&time_trunc=hour&geo_trunc=electric_system&geo_limit=peninsular&geo_ids=8741' % (s, s))
    H = {}
    for x in next((i['attributes']['values'] for i in j.get('included') or [] if i.get('type') == 'PVPC'), []):
        if x['datetime'][:10] == s: H.setdefault(int(x['datetime'][11:13]), []).append(float(x['value']) / 1000)
    L = [[h, round(sum(v) / len(v), 5)] for h, v in sorted(H.items())]
    return L if len(L) >= 23 and all(-1 < p < 5 for _, p in L) else None


def precio(f):
    try:
        p = lee(baja('https://api.esios.ree.es/archives/70/download_json?date=' + f.isoformat()), f)
        if p: return p
    except Exception as e: print(f, 'ESIOS:', type(e).__name__, e)
    try:
        p = redata(f)
        if p: print(f, 'sale de REData')
        return p
    except Exception as e: print(f, 'REData:', type(e).__name__, e)


def espera(hoy):
    """Solo en las pasadas programadas: si faltan menos de 5 horas para las 20:16, se espera, porque GitHub puede no lanzar otra a su hora."""
    ya = datetime.datetime.now(ZoneInfo('Europe/Madrid')); q = (ya.replace(hour=20, minute=16, second=0) - ya).total_seconds()
    if not os.environ.get('LUZ_ESPERA') or not 0 < q < 5 * 3600: return
    try:
        if (hoy + datetime.timedelta(days=1)).isoformat() in viejos(): return
    except Exception: pass
    print('Espero %d min a que salga el precio de mañana' % (q // 60), flush=True); time.sleep(q)


def main(n=0):
    if not n: espera(datetime.datetime.now(ZoneInfo('Europe/Madrid')).date())
    hoy = datetime.datetime.now(ZoneInfo('Europe/Madrid')).date()
    try: viejo = viejos()
    except Exception as e: viejo = {}; print('Sin archivo anterior:', type(e).__name__)
    out = {}
    for k in (-1, 0, 1):
        f = hoy + datetime.timedelta(days=k); s = f.isoformat()
        if s in viejo: out[s] = viejo[s]; continue
        p = precio(f)
        if p: out[s] = p
        else: print(s, 'todavía sin precios')
    if os.environ.get('LUZ_ESPERA') and datetime.datetime.now(ZoneInfo('Europe/Madrid')).hour in (20, 21) and (hoy + datetime.timedelta(days=1)).isoformat() not in out and n < 6:
        time.sleep(600); return main(n + 1)
    if out == viejo or not out: print('Nada nuevo que publicar'); return
    os.makedirs(PUB, exist_ok=True)
    json.dump({'hecho': datetime.datetime.now(ZoneInfo('Europe/Madrid')).isoformat(timespec='minutes'), 'dias': out},
              open(os.path.join(PUB, 'luz.json'), 'w'), separators=(',', ':'))
    open('cambio', 'w').close(); print({k: (len(v), min(p for _, p in v), max(p for _, p in v)) for k, v in out.items()})


if __name__ == '__main__': main()
