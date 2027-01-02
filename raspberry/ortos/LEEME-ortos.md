# Almacén de fotos aéreas de IDENA en el HP («Ayer y hoy») · 21 dic. 2026

Para que «Ayer y hoy» no dependa del servidor de IDENA: el HP guarda cada foto aérea que se pide y, cada noche,
va bajando poco a poco toda Navarra. La app pide primero a casa; si casa no contesta, a IDENA; si no, al IGN.

- `idena.conf`: el trozo de nginx (va en el server de 8091, el que Tailscale publica en /radar).
- `pon_idena.py`: lo añade a /srv/ign/default.conf (como pon_om.py).
- `sembrar_ortos.py`: la precarga (niveles 9 a 17, los 10 años: ~6,2 millones de fotos, ~80 GB, varias semanas).
- `sembrar-ortos.service` / `.timer`: la lanzan cada noche de 1:00 a 7:00; sigue por donde lo dejó (posicion.txt).

Dirección pública: «rutas_casa»/radar/idena/ogc/wms?... (cabecera X-Cache: HIT = salió del almacén).
