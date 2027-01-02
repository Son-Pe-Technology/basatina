#!/bin/bash
# 2 ene. 2027: la imagen «Sin datos» de Kapildui contaba como «0 mm». Pone el programa corregido en el HP y quita del historial
# los días en los que el radar no dio ni una imagen buena (se guardan aparte, no se borran). Se puede lanzar las veces que haga falta.
set -u
R=https://raw.githubusercontent.com/Son-Pe-Technology/basatina/main/raspberry/radar; D=/home/basatina/radar; T=$(mktemp -d)
mal(){ echo; echo "❌ $1"; echo "Las demás tareas del servidor siguen como estaban. Cópiale este mensaje a Claude."; exit 1; }
[ "$(id -u)" = 0 ] || mal "Falta «sudo» delante de la orden."
[ "$(hostname)" = basatina-micro ] && mal "Estás en el Dell. Escribe «exit» para volver al HP."
[ -f $D/lluvia_caida.py ] || mal "No encuentro $D/lluvia_caida.py"
echo "1 de 3 · Cambiando el programa de la lluvia…"
for f in lluvia_caida.py calibra_radar.py; do
  curl -fsSL -o "$T/$f" "$R/$f" && grep -q sin_datos "$T/$f" || mal "No se ha podido bajar $f. Espera 5 minutos y repite la orden."
  python3 -I -c 'import ast,sys;ast.parse(open(sys.argv[1],encoding="utf-8").read())' "$T/$f" || mal "$f ha llegado mal."
  [ -f $D/$f ] && { cp -p $D/$f $D/$f.antes; install -o basatina -m 644 "$T/$f" $D/$f; }
done
echo "2 de 3 · Haciendo otra vez las cuentas…"
sudo -u basatina -H python3 $D/lluvia_caida.py || mal "El programa ha dado un fallo."
echo "3 de 3 · Repasando los últimos días del radar…"
cat > "$T/repasa.py" <<'P'
import datetime, glob, json, os, sys
sys.path.insert(0, sys.argv[1]); sys.dont_write_bytecode = True
import lluvia_caida as L
H = "/datos/radar/historial"; hoy = datetime.datetime.now(datetime.timezone.utc).date()
for k in range(20, -1, -1):
    d = hoy - datetime.timedelta(days=k); F = L.imagenes("intensity", d); b = sum(1 for f in F if L.buena(f)); A = L.imagenes("last_accumulated", d); q = sum(1 for f in A if L.buena(f)); t = ""
    if F and not b and not q:
        for h in glob.glob(H + "/*/%s.json" % d):
            try: p = json.load(open(h)).get("p")
            except Exception: continue
            if isinstance(p, dict) and p and not any(p.values()): os.replace(h, h + ".sindatos"); t = " · quitado del historial el «0» de ese día"
    print("   %s: intensidad %d de %d buenas, acumulada %d de %d%s%s" % (d.strftime("%d/%m"), b, len(F), q, len(A), " · última " + os.path.basename(F[-1])[-8:-4] if F else "", t))
P
chmod 755 "$T"; chmod 644 "$T/repasa.py"; sudo -u basatina -H python3 "$T/repasa.py" $D || mal "No se ha podido hacer el repaso."
rm -rf "$T"; echo; echo "✅ Listo."
