# ⏰ Reloj de reserva (Cloudflare Workers)

Cada 5 minutos mira si el HP ha lanzado los robots que tocaban. Si no, los lanza él. Con el HP bien no hace nada, salvo llamar
cada 15 minutos al vigilante, que avisa al móvil de Pedro y Sonia si el servidor de casa no contesta.

- Lista de robots: `config/despertador.json`, la misma que el HP. No hay que tocar nada aquí al añadir uno.
- Plan gratuito: un solo horario y unas 300 pasadas al día.
- Hace falta: una cuenta de Cloudflare y una llave de GitHub propia (solo repositorio basatina, solo «Actions: lectura y
  escritura»), guardada en Cloudflare como secreto `GITHUB_TOKEN`. Distinta de la del HP, para que no caduquen a la vez.
- Probar sin lanzar nada: `node reloj/prueba.mjs`.
