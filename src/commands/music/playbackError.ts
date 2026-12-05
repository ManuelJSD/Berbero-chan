import { DisTubeError, type Song } from 'distube';

function providerForQuery(query: string) {
    const host = URL.parse(query)?.hostname;
    if (host === 'open.spotify.com') return 'Spotify';
    if (host === 'soundcloud.com' || host?.endsWith('.soundcloud.com')) return 'SoundCloud';
    return 'YouTube';
}

function errorCode(error: unknown) {
    return error instanceof DisTubeError ? error.errorCode : undefined;
}

export function logPlaybackError(error: unknown, phase: 'request' | 'stream', query?: string, song?: Song) {
    const code = errorCode(error);
    const safeCode = code && /^[A-Z0-9_]{1,60}$/.test(code) ? code : 'UNKNOWN';
    const source = song?.stream.playFromSource === false ? song.stream.song?.source : song?.source;
    let provider = query ? providerForQuery(query) : 'desconocido';
    if (source === 'youtube' || safeCode.startsWith('YOUTUBE_')) provider = 'YouTube';
    if (source === 'spotify' || safeCode.startsWith('SPOTIFY_')) provider = 'Spotify';
    if (source === 'soundcloud' || safeCode.startsWith('SOUNDCLOUD_')) provider = 'SoundCloud';
    if (safeCode.startsWith('VOICE_') || safeCode === 'ENCRYPTION_LIBRARIES_MISSING') provider = 'voz de Discord';
    if (safeCode.startsWith('FFMPEG_')) provider = 'FFmpeg';
    console.error(JSON.stringify({ event: 'playback_error', phase, provider, code: safeCode }));
}

export function playbackError(error: unknown, query: string) {
    const provider = providerForQuery(query);
    const code = errorCode(error);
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
