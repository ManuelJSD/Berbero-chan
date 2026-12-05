import { readFileSync } from 'node:fs';

interface MusicLimits {
    maxQueue: number;
    maxRequest: number;
}

const defaults: MusicLimits = { maxQueue: 100, maxRequest: 20 };

function configObject(value: unknown): Record<string, unknown> {
    if (!value || typeof value !== 'object' || Array.isArray(value)) {
        throw new Error('La configuración de límites debe ser un objeto JSON.');
    }
    return value as Record<string, unknown>;
}

function limitsFrom(value: unknown, fallback: MusicLimits): MusicLimits {
    const limits = configObject(value);
    function limit(name: keyof MusicLimits) {
        const value = limits[name];
        if (value === undefined) return fallback[name];
        if (typeof value !== 'number' || !Number.isInteger(value) || value < 1 || value > 1000) {
            throw new Error(`${name} debe ser un entero entre 1 y 1000.`);
        }
        return value;
    }
    return { maxQueue: limit('maxQueue'), maxRequest: limit('maxRequest') };
}

export function loadMusicLimits(file?: string): (guildId: string) => MusicLimits {
    if (!file) return () => defaults;
    const config = configObject(JSON.parse(readFileSync(file, 'utf8')));
    const fallback = config.defaults === undefined ? defaults : limitsFrom(config.defaults, defaults);
    const guilds = config.guilds === undefined ? {} : configObject(config.guilds);
    const overrides = new Map<string, MusicLimits>();
    for (const [guildId, limits] of Object.entries(guilds)) {
        if (!/^\d{17,20}$/.test(guildId)) throw new Error('Los límites por servidor requieren IDs de Discord.');
        overrides.set(guildId, limitsFrom(limits, fallback));
    }
    return guildId => overrides.get(guildId) ?? fallback;
}

export function queueLimitError(limits: MusicLimits, current: number, requested: number) {
    const maxRequest = Math.min(limits.maxRequest, limits.maxQueue);
    if (requested > maxRequest) return `Puedes añadir hasta ${maxRequest} pistas por petición en este servidor.`;
    const available = Math.max(0, limits.maxQueue - current);
    if (requested <= available) return;
    if (available === 0) return `La cola está llena (${limits.maxQueue} pistas).`;
    return `Solo caben ${available} pistas más en la cola. Prueba con una lista más corta.`;
}
