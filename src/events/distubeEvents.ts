import { Events } from 'discord.js';
import { Events as MusicEvents, type Queue } from 'distube';
import type BotClient from '../structures/Client';
import { logError } from '../config';
import { logPlaybackError } from '../commands/music/playbackError';
import { clearMusicPanel, postMusicPanel, trackTitle } from '../utils/musicControls';
import { allowShortAudioStalls } from '../utils/voiceBuffer';

export function registerMusicEvents(client: BotClient) {
    const emptyTimers = new Map<string, NodeJS.Timeout>();

    function cancelEmptyTimer(guildId: string) {
        clearTimeout(emptyTimers.get(guildId));
        emptyTimers.delete(guildId);
    }

    function checkVoiceChannel(queue: Queue) {
        const channel = queue.voiceChannel;
        if (!channel || channel.members.some(member => !member.user.bot)) {
            cancelEmptyTimer(queue.id);
            return;
        }

        if (emptyTimers.has(queue.id)) return;
        const timer = setTimeout(() => {
            emptyTimers.delete(queue.id);
            const currentChannel = queue.voiceChannel;
            if (client.distube.getQueue(queue.id) !== queue || !currentChannel
                || currentChannel.members.some(member => !member.user.bot)) return;

            void queue.stop().catch(error => logError('Error al salir del canal vacío.', error));
        }, 30_000);
        emptyTimers.set(queue.id, timer.unref());
    }

    client.on(Events.VoiceStateUpdate, (before, after) => {
        if (before.channelId === after.channelId) return;
        const queue = client.distube.getQueue(after.guild.id);
        if (queue) checkVoiceChannel(queue);
    });

    client.distube
        .on(MusicEvents.INIT_QUEUE, queue => {
            const volume = client.guildVolumes.get(queue.id);
            if (volume !== undefined) queue.setVolume(volume);
            if (!allowShortAudioStalls(queue.voice.audioPlayer)) {
                console.warn('El reproductor de voz no permite ampliar el margen del audio.');
            }
            checkVoiceChannel(queue);
        })
        .on(MusicEvents.PLAY_SONG, (queue, song) => {
            void postMusicPanel(queue, song, client.config.color)
                .catch(error => logError('No pude enviar el panel de reproducción.', error));
        })
        .on(MusicEvents.DELETE_QUEUE, queue => {
            cancelEmptyTimer(queue.id);
            queueMicrotask(() => {
                if (!queue.voice.isDisconnected && !client.distube.getQueue(queue.id)) queue.voice.leave();
            });
            void clearMusicPanel(queue);
        })
        .on(MusicEvents.ERROR, (error, queue, song) => {
            logPlaybackError(error, 'stream', undefined, song);
            const track = song ? ` **${trackTitle(song)}**` : '';
            void queue.textChannel?.send(`No pude reproducir${track}. Si hay más pistas, se intentará la siguiente.`)
                .catch(sendError => logError('No pude avisar del error de reproducción.', sendError));
        });
}
