import { DisTubeError } from 'distube';

export function playbackError(error: unknown, query: string) {
    const host = URL.parse(query)?.hostname;
    const provider = host === 'open.spotify.com' ? 'Spotify'
        : host === 'soundcloud.com' || host?.endsWith('.soundcloud.com') ? 'SoundCloud' : 'YouTube';
    const code = error instanceof DisTubeError ? error.errorCode : undefined;
    switch (code) {
        case 'NO_RESULT':
        case 'NO_VALID_SONG':
        case 'CANNOT_RESOLVE_SONG':
        case 'SOUNDCLOUD_PLUGIN_NO_RESULT':
            return 'No encontré pistas reproducibles. Prueba con el título y el artista o con un enlace directo.';
        case 'NOT_SUPPORTED_URL':
            return `${provider} no reconoció ese enlace. Prueba con el enlace directo de una pista o lista.`;
        case 'EMPTY_PLAYLIST':
        case 'EMPTY_FILTERED_PLAYLIST':
            return 'La lista está vacía o sus pistas no se pueden reproducir en este canal.';
        case 'NON_NSFW':
            return 'La pista tiene restricción de edad. Prueba con otra versión.';
        case 'UNPLAYABLE_FORMATS':
            return `${provider} no ofreció un formato de audio reproducible para esa pista.`;
        case 'FFMPEG_NOT_INSTALLED':
            return 'El bot no puede abrir FFmpeg en el equipo donde se ejecuta.';
        case 'VOICE_FULL':
            return 'El canal de voz está lleno. Libera una plaza y vuelve a intentarlo.';
        case 'VOICE_MISSING_PERMS':
            return 'Necesito permisos para conectarme y hablar en ese canal de voz.';
        case 'VOICE_CONNECT_FAILED':
            return 'La conexión de voz con Discord tardó demasiado. Vuelve a intentarlo.';
        case 'SPOTIFY_API_ERROR':
        case 'SOUNDCLOUD_PLUGIN_RESOLVE_ERROR':
            return `No pude consultar esa pista en ${provider}. Comprueba que el enlace sea público o prueba con otro.`;
        default:
            return `No pude iniciar la reproducción desde ${provider}. Prueba con otro enlace o con el título y el artista.`;
    }
}
