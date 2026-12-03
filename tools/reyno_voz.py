"""
🎧 Historia de un Reyno narrada (3 dic. 2026, petición de Pedro: «una voz lo más real que se pueda»).

Genera UNA vez el audio de cada tomo con una voz de Google Cloud Text-to-Speech (Chirp 3 HD) y lo deja en
docs/audio/reyno-<n>.mp3 (se sirve en https://basatina.es/audio/…). La lista va en docs/audio/reyno.json:
  {"voz": "...", "tomos": {"0": {"h": huella del texto, "mp3": "reyno-0.mp3", "seg": duración, "pk": [inicio de cada apartado en segundos]}}}
Solo vuelve a generar un tomo si su texto ha cambiado (huella «h») o si se cambia la voz (VOZ).

Lo lanza .github/workflows/reyno-voz.yml al cambiar web/reyno-datos.js o a mano.
Necesita el secreto de GitHub GCP_TTS_SA: la clave (JSON) de una cuenta de servicio del proyecto de Google Cloud
«basatina-voz» con la API Cloud Text-to-Speech activada. Sin el secreto, no hace nada.

Qué se lee: el título del tomo, los apartados y los recuadros. No se leen la Cronología ni las Fuentes.
Coste: Chirp 3 HD tiene 1 millón de caracteres gratis al mes; un tomo son unos 13.000.
"""
import hashlib, html, json, os, re, subprocess, sys, tempfile, time, urllib.request

VOZ = os.environ.get("REYNO_VOZ", "es-ES-Chirp3-HD-Charon")   # voz masculina grave, de narrador
RAIZ = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
DST = os.path.join(RAIZ, "docs", "audio")
LISTA = os.path.join(DST, "reyno.json")
PAUSA_PARRAFO, PAUSA_APARTADO = 0.7, 1.6   # segundos de silencio

def tomos():
    js = os.path.join(RAIZ, "web", "reyno-datos.js")
    out = subprocess.check_output(["node", "-e",
        "global.window={};eval(require('fs').readFileSync(process.argv[1],'utf8'));console.log(JSON.stringify(window.REYNO.tomos))", js])
    return json.loads(out)

def limpio(t):
    t = re.sub(r"<br\s*/?>", " ", t)
    t = html.unescape(re.sub(r"<[^>]+>", "", t))
    return re.sub(r"\s+", " ", t).strip()

def sin_num(t):  # igual que sinNum de web/reyno.js
    return re.sub(r"^\s*(?:[IVXLC]{1,6}|\d{1,2})\s*[.)\-–—:]\s+", "", t)

def guion(t):
    """Lista de apartados; cada apartado = lista de trozos de texto que se leen seguidos."""
    aps = [[f"Historia de un Reyno. Tomo {t['n']}.", limpio(t["t"]) + "."]]
    for s in t.get("secs") or []:
        tit = limpio(sin_num(s["t"]))
        aps.append([tit + "."] + [limpio(p) for p in s.get("p") or [] if limpio(p)])
    return aps

def huella(t):
    return hashlib.sha1((VOZ + json.dumps(guion(t), ensure_ascii=False)).encode()).hexdigest()[:12]

def token():
    from google.oauth2 import service_account
    import google.auth.transport.requests
    c = service_account.Credentials.from_service_account_info(json.loads(os.environ["GCP_TTS_SA"]),
        scopes=["https://www.googleapis.com/auth/cloud-platform"])
    c.refresh(google.auth.transport.requests.Request())
    return c.token

def habla(tok, texto, mp3):
    """Un trozo de texto → un mp3. Los párrafos largos se parten por frases (límite de la API: 5000 bytes)."""
    trozos, act = [], ""
    for fr in re.split(r"(?<=[.!?…])\s+", texto):
        if len((act + " " + fr).encode()) > 3500 and act:
            trozos.append(act); act = fr
        else:
            act = (act + " " + fr).strip()
    if act: trozos.append(act)
    partes = []
    for i, tr in enumerate(trozos):
        body = json.dumps({"input": {"text": tr}, "voice": {"languageCode": "es-ES", "name": VOZ},
                           "audioConfig": {"audioEncoding": "MP3", "sampleRateHertz": 24000}}).encode()
        for intento in range(4):
            try:
                r = urllib.request.Request("https://texttospeech.googleapis.com/v1/text:synthesize", body,
                    {"Authorization": "Bearer " + tok, "Content-Type": "application/json; charset=utf-8"})
                data = json.load(urllib.request.urlopen(r, timeout=120))["audioContent"]
                break
            except Exception as e:
                print("  reintento por", e); time.sleep(5 * (intento + 1))
        else:
            raise SystemExit("La API de voz no responde")
        import base64
        p = mp3 + f".{i}.mp3"; open(p, "wb").write(base64.b64decode(data)); partes.append(p)
    if len(partes) == 1:
        os.replace(partes[0], mp3)
    else:
        junta(partes, mp3)

def silencio(seg, dst):
    subprocess.run(["ffmpeg", "-loglevel", "error", "-y", "-f", "lavfi", "-i", "anullsrc=r=24000:cl=mono",
                    "-t", str(seg), "-q:a", "9", "-acodec", "libmp3lame", dst], check=True)

def junta(lista, dst):
    with tempfile.NamedTemporaryFile("w", suffix=".txt", delete=False) as f:
        for p in lista: f.write(f"file '{p}'\n")
    subprocess.run(["ffmpeg", "-loglevel", "error", "-y", "-f", "concat", "-safe", "0", "-i", f.name,
                    "-ac", "1", "-ar", "24000", "-b:a", "64k", dst], check=True)

def dura(p):
    return float(subprocess.check_output(["ffprobe", "-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", p]))

def main():
    if not os.environ.get("GCP_TTS_SA"):
        print("Sin el secreto GCP_TTS_SA: no se genera ningún audio."); return
    os.makedirs(DST, exist_ok=True)
    L = json.load(open(LISTA)) if os.path.exists(LISTA) else {"tomos": {}}
    L["voz"] = VOZ
    tok, hechos = None, 0
    for t in tomos():
        if not t.get("secs"): continue
        n, h = t["n"], huella(t)
        if L["tomos"].get(n, {}).get("h") == h and os.path.exists(os.path.join(DST, L["tomos"][n]["mp3"])):
            print("Tomo", n, "ya tiene audio"); continue
        tok = tok or token()
        print("Generando el Tomo", n, "…")
        with tempfile.TemporaryDirectory() as tmp:
            s1, s2 = os.path.join(tmp, "s1.mp3"), os.path.join(tmp, "s2.mp3")
            silencio(PAUSA_PARRAFO, s1); silencio(PAUSA_APARTADO, s2)
            lista, pk, t0 = [], [], 0.0
            for a, ap in enumerate(guion(t)):
                pk.append(round(t0, 1))
                for k, trozo in enumerate(ap):
                    p = os.path.join(tmp, f"a{a}_{k}.mp3"); habla(tok, trozo, p)
                    lista.append(p); t0 += dura(p)
                    sil = s2 if k == len(ap) - 1 else s1
                    lista.append(sil); t0 += dura(sil)
            nombre = f"reyno-{n}.mp3"; destino = os.path.join(DST, nombre)
            junta(lista, destino)
        L["tomos"][n] = {"h": h, "mp3": nombre, "seg": round(dura(destino)), "pk": pk[1:]}
        hechos += 1
        print("  listo:", nombre, L["tomos"][n]["seg"], "s")
    json.dump(L, open(LISTA, "w"), ensure_ascii=False, indent=1)
    print("Tomos generados ahora:", hechos)

if __name__ == "__main__":
    main()
