# Berbero-chan

<p align="center">
  <img src="assets/berbero-chan.png" alt="Berbero-chan, mascota de neón con gafas de sol" width="320">
</p>

Bot de Discord en TypeScript para reproducir música en canales de voz, consultar avatares y moderar mensajes. Usa discord.js 14 y DisTube 5, con soporte de DAVE para las conexiones de voz.

## Arranque

1. Instala Node.js 24 LTS (24.15 o posterior). También se admite Node.js 22.22.2 o posterior dentro de la rama 22.
2. En la carpeta del proyecto, ejecuta `npm ci`.
3. Copia `.envexample` a `.env` si aún no tienes uno. Configura `BOT_TOKEN` con el token de tu aplicación en el [Discord Developer Portal](https://discord.com/developers/applications).
4. En la sección **Installation** del portal, añade la aplicación al servidor con los ámbitos `bot` y `applications.commands`. Para música, el bot necesita **Ver canal**, **Enviar mensajes**, **Insertar enlaces**, **Conectar** y **Hablar**. Para hilos, necesita también **Enviar mensajes en hilos**. Para `/clear`, necesita **Gestionar mensajes** y **Leer el historial de mensajes** en el canal. El bot usa los intents `Guilds` y `GuildVoiceStates`, que no son privilegiados.
5. Compila y arranca el bot.

   ```sh
   npm run build
   npm start
   ```

Para personalizar la presencia y los mensajes, ajusta `STATUS`, `STATUS_TYPE` y `BOT_COLOR` en `.env`.

Durante el desarrollo, `npm run dev` ejecuta TypeScript directamente y reinicia el proceso cuando cambias el código. `npm run check` comprueba los tipos.

### Publicar los comandos

Si ya tienes comandos publicados, el bot puede atender los que coincidan con esta versión en cuanto arranque. Para publicar la lista completa, compila con `npm run build` y elige el ámbito.

- Para un servidor de pruebas, activa el [modo desarrollador de Discord](https://support.discord.com/hc/es/articles/206346498), copia el ID del servidor, ponlo en `DISCORD_GUILD_ID` en `.env` y ejecuta `npm run commands:deploy`.
- Para todos los servidores donde esté instalada la aplicación, ejecuta `npm run commands:deploy -- --global`.

La publicación sustituye la lista de comandos de la aplicación en el ámbito elegido. Cuando cambies un nombre, una descripción o las opciones de un comando, vuelve a compilar y publicar. El proceso de arranque solo conecta el bot.

### Audio y alojamiento

`npm ci` intenta instalar FFmpeg para el sistema de forma opcional. Si falta, instala [FFmpeg](https://ffmpeg.org/download.html) en el sistema y añádelo a `PATH`, o configura `FFMPEG_PATH` con la ruta al ejecutable. En una Raspberry Pi 3B se recomienda Raspberry Pi OS de 64 bits con FFmpeg del sistema. El rendimiento en esa placa depende de la fuente y el número de reproducciones simultáneas.

`/play` admite títulos y enlaces de YouTube, Spotify y SoundCloud. Para Spotify, el bot lee los metadatos y busca una pista equivalente reproducible. Una pista concreta puede no estar disponible según el proveedor, la región o el estado del servicio. Las listas de Spotify con más de 100 pistas pueden importarse parcialmente.

## Comandos

| Comando | Qué hace |
| --- | --- |
| `/play query` | Reproduce una pista o la añade a la cola. |
| `/queue` | Muestra la pista actual y las siguientes. |
| `/remove pista` | Elige por título qué pista pendiente quitar. También acepta `posicion`. |
| `/move pista destino` | Mueve la pista pendiente elegida a una posición de la cola. |
| `/shuffle` | Mezcla las pistas pendientes y conserva la pista actual. |
| `/nowplaying` | Publica el panel de la pista actual con su progreso y controles. |
| `/seek tiempo` | Salta a un punto de la pista. Admite minutos enteros, `M:SS` y `H:MM:SS`. |
| `/skip` | Salta la pista actual. |
| `/stop` | Vacía la cola y desconecta al bot. |
| `/volume nivel` | Ajusta el volumen del 1 al 100. |
| `/clear cantidad` | Elimina hasta 100 mensajes recientes. Discord limita el borrado en bloque a mensajes de menos de 14 días. |
| `/avatar usuario` | Muestra el avatar elegido y añade el botón **Abrir imagen**. Sin usuario, muestra el tuyo. |
| `/ping` | Comprueba que el bot responde y muestra la latencia. |
| `/help` | Abre la ayuda de comandos. |

El panel de reproducción permite pausar, reanudar, saltar, detener y cambiar el volumen desde el mismo canal de voz. Cuando termina la cola, el bot se desconecta. Si el canal de voz se queda sin oyentes durante 30 segundos, el bot también se desconecta.

El volumen se guarda por servidor al usar /volume o los botones −10 % y +10 %. Se recupera en la siguiente cola, incluso después de reiniciar el bot. El archivo local es .data/music-volumes.json. Si despliegas en directorios separados, define MUSIC_VOLUME_FILE en .env con una ruta absoluta compartida.

### Límites de música por servidor

Por defecto, cada servidor admite 100 pistas en total, incluida la que suena, y 20 pistas por petición de `/play`. Si una lista excede el límite, se rechaza la petición completa.

Para personalizarlos, guarda un archivo local `music-limits.local.json` y pon `MUSIC_LIMITS_FILE=music-limits.local.json` en `.env`.

```json
{
  "defaults": { "maxQueue": 100, "maxRequest": 20 },
  "guilds": {}
}
```

En `guilds`, usa el ID de un servidor como clave y asigna `maxQueue`, `maxRequest` o ambos. Cada valor debe ser un entero entre 1 y 1000. Reinicia el bot después de editar el archivo. Si lo ejecutas con PM2 en un directorio con versiones, configura una ruta absoluta a un archivo compartido entre versiones.

Los errores de reproducción registran la fase, el proveedor y el código, sin incluir títulos ni enlaces de las peticiones.
