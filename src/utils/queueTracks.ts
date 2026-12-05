import { randomUUID } from 'node:crypto';
import type { AutocompleteInteraction } from 'discord.js';
import type { Queue, Song } from 'distube';
import type BotClient from '../structures/Client';

const trackIds = new WeakMap<Song, string>();

export async function suggestQueuedTracks(client: BotClient, interaction: AutocompleteInteraction<'cached'>) {
    const queue = client.distube.getQueue(interaction.guildId);
    if (!queue?.voiceChannel || interaction.member.voice.channelId !== queue.voiceChannel.id) {
        return interaction.respond([]);
    }

    const query = interaction.options.getFocused().trim().toLocaleLowerCase('es');
    const choices = queue.songs.slice(1)
        .filter(song => (song.name ?? '').toLocaleLowerCase('es').includes(query))
        .slice(0, 25)
        .map(song => {
            let id = trackIds.get(song);
            if (!id) {
                id = randomUUID();
                trackIds.set(song, id);
            }
            const suffix = ` · ${song.formattedDuration}`;
            const name = (song.name || 'Pista sin título').slice(0, 100 - suffix.length) + suffix;
            return { name, value: id };
        });
    await interaction.respond(choices);
}

export function queuedTrackPosition(queue: Queue, id: string) {
    return queue.songs.findIndex((song, index) => index > 0 && trackIds.get(song) === id);
}
