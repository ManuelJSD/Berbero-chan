import { randomUUID } from 'node:crypto';
import { mkdirSync, readFileSync, renameSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';

function isVolume(value: unknown): value is number {
    return typeof value === 'number' && Number.isInteger(value) && value >= 1 && value <= 100;
}

const guildIdPattern = /^\d{17,20}$/;

export class GuildVolumes {
    private readonly file: string;
    private readonly values: Map<string, number>;

    constructor(file: string) {
        this.file = resolve(file);
        this.values = this.load();
    }

    private load(): Map<string, number> {
        let contents: string;
        try {
            contents = readFileSync(this.file, 'utf8');
        } catch (error) {
            if ((error as NodeJS.ErrnoException).code === 'ENOENT') return new Map();
            throw error;
        }

        const stored: unknown = JSON.parse(contents);
        if (!stored || typeof stored !== 'object' || Array.isArray(stored)) {
            throw new Error('El archivo de volúmenes debe contener un objeto JSON.');
        }
        const entries = new Map<string, number>();
        for (const [guildId, value] of Object.entries(stored)) {
            if (!guildIdPattern.test(guildId) || !isVolume(value)) {
                throw new Error('El archivo de volúmenes contiene un servidor o volumen inválido.');
            }
            entries.set(guildId, value);
        }
        return entries;
    }

    get(guildId: string): number | undefined {
        return this.values.get(guildId);
    }

    set(guildId: string, value: number): void {
        if (!guildIdPattern.test(guildId) || !isVolume(value)) {
            throw new Error('El volumen debe ser un entero entre 1 y 100 para un servidor válido.');
        }
        if (this.values.get(guildId) === value) return;

        const entries = new Map(this.values).set(guildId, value);
        const temporary = this.file + '.' + randomUUID() + '.tmp';
        mkdirSync(dirname(this.file), { recursive: true, mode: 0o700 });
        try {
            writeFileSync(temporary, JSON.stringify(Object.fromEntries(entries), null, 2) + '\n', {
                flag: 'wx', mode: 0o600, flush: true
            });
            renameSync(temporary, this.file);
        } finally {
            rmSync(temporary, { force: true });
        }
        this.values.set(guildId, value);
    }
}
