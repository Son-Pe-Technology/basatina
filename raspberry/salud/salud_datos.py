"""🩺 Ficha de salud de un equipo del servidor de casa (3 dic. 2026, lo pidió Pedro)

La lanza el Dell (basatina-micro) cada 5 minutos: en sí mismo y en el HP (basatina-rutas) por SSH
(`ssh basatina@basatina-rutas python3 - < salud_datos.py`). Solo usa Python de serie: no hay que instalar nada.
Saca un JSON con: discos (% usado), memoria (% usada), temperaturas (°C), carga, servicios fallidos y,
en el HP, los programas de Docker, si contestan dentro del HP las rutas/mapa/buscador/ign/radar y
cuándo pasó el radar por última vez. No lleva direcciones ni claves: la ficha se publica en /salud.
"""
import glob, json, os, shutil, subprocess, time, urllib.error, urllib.request


def sh(c):
    try:
        return subprocess.run(c, shell=True, capture_output=True, text=True, timeout=20).stdout.strip()
    except Exception:
        return ''


r = {'equipo': os.uname().nodename, 't': int(time.time())}
r['discos'] = {}
for m in ('/', '/datos'):
    if m == '/' or os.path.ismount(m):
        u = shutil.disk_usage(m)
        r['discos'][m] = round(u.used * 100 / u.total)
mi = {}
for l in open('/proc/meminfo'):
    p = l.split()
    mi[p[0].rstrip(':')] = int(p[1])
r['memoria'] = round(100 - mi['MemAvailable'] * 100 / mi['MemTotal'])
temp = {}
for h in glob.glob('/sys/class/hwmon/hwmon*'):
    try:
        n = open(h + '/name').read().strip()
    except Exception:
        continue
    if n in ('coretemp', 'nvme'):
        v = []
        for f in glob.glob(h + '/temp*_input'):
            try:
                v.append(int(open(f).read()) / 1000)
            except Exception:
                pass
        if v:
            temp[n] = max(temp.get(n, 0), round(max(v)))
r['temperatura'] = temp
r['carga'] = round(os.getloadavg()[1], 2)
r['fallidos'] = [l.split()[0] for l in sh('systemctl --failed --plain --no-legend').splitlines() if l.strip()]

if shutil.which('docker'):
    r['docker'] = sh("docker ps --format '{{.Names}}'").split()
if os.environ.get('BASATINA_HP'):   # lo pone salud-servidores.sh al lanzarlo en el HP (su nombre de equipo es «servidor»)
    web = {}
    for k, u in [('rutas', 'http://127.0.0.1:8002/status'), ('mapa', 'http://127.0.0.1:8081/'),
                 ('buscar', 'http://127.0.0.1:2322/api?q=Pamplona&limit=1'), ('ign', 'http://127.0.0.1:8090/'),
                 ('radar', 'http://127.0.0.1:8091/')]:
        try:
            with urllib.request.urlopen(u, timeout=15) as f:
                web[k] = f.status
        except urllib.error.HTTPError as e:
            web[k] = e.code
        except Exception:
            web[k] = 0
    r['web'] = web
    rs = sh('systemctl show radar.service -p Result -p ExecMainExitTimestamp')
    d = dict(l.split('=', 1) for l in rs.splitlines() if '=' in l)
    r['radar_resultado'] = d.get('Result', '')
    fin = d.get('ExecMainExitTimestamp', '')
    r['radar_t'] = int(sh(f'date -d "{fin}" +%s') or 0) if fin else 0
print(json.dumps(r, ensure_ascii=False))
