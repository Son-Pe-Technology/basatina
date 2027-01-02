# Fotos y cantos de Flora y fauna en el HP · 27 dic. 2026

El HP guarda una copia de todas las fotos y los cantos (unos 15 GB) y de las fichas. La app pide primero a casa y, si casa
no contesta, a la web de siempre.

- `arriba.conf` y `flora.conf`: el almacén de nginx (server de 8091, público en «rutas_casa»/radar/ff/…). Solo admite seis webs.
- `pon_flora.py`: los añade a /srv/ign/default.conf (`--quita` lo deja como estaba).
- `sembrar_flora.py`: la descarga. Va por `sembrar-flora.timer` cada noche a las 2:30. Copia de las fichas en `~/flora/datos`.
- `instalar.sh`: lo hace todo. Instalar o poner al día, en el HP:

```
curl -fsSL -o instalar.sh https://raw.githubusercontent.com/Son-Pe-Technology/basatina/main/raspberry/flora/instalar.sh
sudo bash instalar.sh
```

Ver por dónde va: `journalctl -u sembrar-flora -n 5 --no-pager`
