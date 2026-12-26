# 📱 Los demás avisos para los iPhone (26 dic. 2026)

`avisos_iphone.py` corre en el mini PC HP cada 5 minutos (`avisos-iphone.timer`) y manda a los iPhone (y navegadores)
los avisos de crecidas, viento, helada, calor, niebla, desaparecidos y avisos de BasatiNA. La lluvia va aparte
(`raspberry/radar/lluvia_llega.py`), y este programa usa sus funciones: tiene que estar en `/home/basatina/radar`.

## Instalar (una sola vez)
1. **Reglas de Firestore** (antes que nada): Firebase → Firestore → Reglas → pegar `firestore.rules` → Publicar.
2. En el HP:
```
sudo -u basatina mkdir -p /home/basatina/avisos
sudo -u basatina curl -fsSL -o /home/basatina/avisos/avisos_iphone.py https://raw.githubusercontent.com/Son-Pe-Technology/basatina/main/raspberry/avisos/avisos_iphone.py
sudo -u basatina curl -fsSL -o /home/basatina/rios/rios_avisos.py https://raw.githubusercontent.com/Son-Pe-Technology/basatina/main/raspberry/rios/rios_avisos.py
sudo curl -fsSL -o /etc/systemd/system/avisos-iphone.service https://raw.githubusercontent.com/Son-Pe-Technology/basatina/main/raspberry/avisos/avisos-iphone.service
sudo curl -fsSL -o /etc/systemd/system/avisos-iphone.timer https://raw.githubusercontent.com/Son-Pe-Technology/basatina/main/raspberry/avisos/avisos-iphone.timer
sudo -u basatina python3 /home/basatina/avisos/avisos_iphone.py
sudo systemctl daemon-reload
sudo systemctl enable --now avisos-iphone.timer
```
La primera pasada no manda nada: dice «primera pasada: listo».

## Probar
En Ajustes → «📱 Más avisos en este móvil», al marcar un aviso sale el código del móvil (8 letras y números):
```
sudo -u basatina python3 /home/basatina/avisos/avisos_iphone.py --prueba CODIGO
```

## Dónde mirar
- Registro: `/datos/radar/registro.log` (líneas «avisos_iphone:»).
- Estado y copia de los móviles apuntados: `/home/basatina/avisos/` (solo los lee el usuario basatina).
- ¿En marcha?: `systemctl list-timers avisos-iphone.timer`
- Para apagarlo: `sudo systemctl disable --now avisos-iphone.timer` (en una hora la tarjeta deja de salir en Ajustes).
