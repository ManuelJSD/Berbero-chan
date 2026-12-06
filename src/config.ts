import { existsSync, readFileSync } from 'node:fs';
import { parseEnv } from 'node:util';
import { loadMusicLimits } from './musicLimits';
import { ActivityType, type ActivitiesOptions } from 'discord.js';

const activityTypes = {
    playing: ActivityType.Playing,
    streaming: ActivityType.Streaming,
    listening: ActivityType.Listening,
    watching: ActivityType.Watching,
    competing: ActivityType.Competing
} as const;

export function getToken(): string {
    const token = process.env.BOT_TOKEN?.trim();
    if (!token || token === 'tu_token_aqui') {
        throw new Error('Configura BOT_TOKEN en .env antes de iniciar el bot.');
    }
    return token;
}

function legacyColor(): string | undefined {
    const color = process.env.COLOR;
    if (process.env.npm_lifecycle_event && (color === '0' || color === '1')) {
        return existsSync('.env') ? parseEnv(readFileSync('.env', 'utf8')).COLOR : undefined;
    }
    return color;
}

export function loadConfig() {
    const value = process.env.BOT_COLOR?.trim() || legacyColor()?.trim() || '#8400ff';
    const color = /^#[\da-f]{6}$/i.test(value) ? parseInt(value.slice(1), 16) : 0x8400ff;
    if (!/^#[\da-f]{6}$/i.test(value)) {
        console.warn('BOT_COLOR debe tener el formato #RRGGBB. Se usará el morado por defecto.');
    }

    const name = process.env.STATUS?.trim() || 'Música';
    const statusType = process.env.STATUS_TYPE?.trim().toLowerCase() || 'listening';
    let type = activityTypes[statusType as keyof typeof activityTypes];
    if (!Object.hasOwn(activityTypes, statusType)) {
        console.warn('STATUS_TYPE no reconocido. Se usará Listening.');
        type = ActivityType.Listening;
    }

    const streamingUrl = process.env.STATUS_URL?.trim();
    const activity: ActivitiesOptions = { name, type };
    if (type === ActivityType.Streaming) {
        if (streamingUrl && /^https:\/\/(?:www\.)?(?:twitch\.tv|youtube\.com)\//i.test(streamingUrl)) {
            activity.url = streamingUrl;
        } else {
            console.warn('Streaming necesita STATUS_URL de Twitch o YouTube. Se usará Listening.');
            activity.type = ActivityType.Listening;
        }
    }

    return {
        color, activity, ffmpegPath: process.env.FFMPEG_PATH?.trim() || undefined,
        musicLimits: loadMusicLimits(process.env.MUSIC_LIMITS_FILE?.trim()),
        musicVolumeFile: process.env.MUSIC_VOLUME_FILE?.trim() || '.data/music-volumes.json'
    };
}

export function logError(context: string, error: unknown) {
    const details = error instanceof Error ? error.message : String(error);
    const token = process.env.BOT_TOKEN?.trim();
    const safeDetails = token ? details.replaceAll(token, '[TOKEN]') : details;
    console.error(`${context} ${safeDetails}`);
}
