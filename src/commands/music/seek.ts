import { setTimeout as delay } from 'node:timers/promises';
import { AudioPlayerStatus } from '@discordjs/voice';
import { MessageFlags, SlashCommandBuilder, type ChatInputCommandInteraction } from 'discord.js';
import { formatDuration, type Queue } from 'distube';
import type BotClient from '../../structures/Client';
import { getControlledQueue, privateMessage, refreshMusicPanel } from '../../utils/musicControls';

const pendingSeeks = new WeakSet<Queue>();

export function parseSeekTime(input: string): number | undefined {
    const value = input.trim();
    if (value.length > 20) return;
    if (/^\d+$/.test(value)) {
        const seconds = Number(value) * 60;
        return Number.isSafeInteger(seconds) ? seconds : undefined;
    }
    if (!/^\d+(?::[0-5]\d){1,2}$/.test(value)) return;

    const seconds = value.split(':').reduce((total, part) => total * 60 + Number(part), 0);
    return Number.isSafeInteger(seconds) ? seconds : undefined;
}

async function waitForSeekAudio(queue: Queue, isCurrent: () => boolean) {
    const deadline = Date.now() + 10_000;
    while (isCurrent()) {
        if (queue.paused) return 'paused';
        if (queue.voice.audioPlayer.state.status === AudioPlayerStatus.Playing && queue.voice.playbackDuration >= 0.25) {
            return 'playing';
        }
        if (Date.now() >= deadline) return 'timeout';
        await delay(100);
    }
    return 'changed';
}

export default {
    data: new SlashCommandBuilder()
        .setName('seek')
        .setDescription('Salta a un punto de la pista actual')
        .addStringOption(option => option.setName('tiempo')
            .setDescription('Minutos enteros, M:SS o H:MM:SS. Ejemplos: 5, 2:30 o 1:15:00')
            .setMinLength(1)
            .setMaxLength(20)
            .setRequired(true)),

    async execute(client: BotClient, interaction: ChatInputCommandInteraction<'cached'>) {
        const seconds = parseSeekTime(interaction.options.getString('tiempo', true));
        if (seconds === undefined) {
            return interaction.reply(privateMessage('Indica minutos enteros o un tiempo como 2:30 o 1:15:00. Los segundos deben estar entre 00 y 59.'));
        }

        const queue = await getControlledQueue(client, interaction);
        if (!queue) return;

        const song = queue.songs[0];
        const source = song.stream?.playFromSource === false ? song.stream.song : song;
        const duration = Math.min(song.duration, source?.duration ?? song.duration);
        if (song.isLive || source?.isLive || !Number.isFinite(duration) || duration <= 0) {
            return interaction.reply(privateMessage('Esta pista no permite saltar a un minuto concreto.'));
        }
        if (seconds >= duration) {
            return interaction.reply(privateMessage(`La posición debe estar antes de **${formatDuration(duration)}**.`));
        }
        if (pendingSeeks.has(queue)) {
            return interaction.reply(privateMessage('Ya hay un salto en curso en esta cola.'));
        }

        const isCurrent = () => client.distube.getQueue(interaction.guildId) === queue && queue.songs[0] === song;
        pendingSeeks.add(queue);
        try {
            await interaction.deferReply({ flags: MessageFlags.Ephemeral });
            if (!isCurrent()) {
                await interaction.editReply('La pista cambió. Vuelve a indicar la posición para la pista actual.');
                return;
            }
            if (interaction.member.voice.channelId !== queue.voiceChannel?.id) {
                await interaction.editReply('Debes estar en mi canal de voz.');
                return;
            }

            const previousPosition = Math.max(0, Math.min(Math.floor(queue.currentTime), Math.ceil(duration) - 1));
            const previousStream = queue.voice.stream;
            await queue.seek(seconds);
            const stream = queue.voice.stream;
            if (!isCurrent() || !stream || stream === previousStream || stream.seekTime !== seconds) {
                await interaction.editReply('No pude cambiar la posición de la pista.');
                return;
            }

            const playback = await waitForSeekAudio(queue, () => isCurrent() && queue.voice.stream === stream);
            if (playback === 'changed') {
                await interaction.editReply('La pista dejó de estar activa durante el salto.');
                return;
            }
            if (playback === 'timeout') {
                await queue.seek(previousPosition);
                const restoredStream = queue.voice.stream;
                const restored = restoredStream && restoredStream !== stream && restoredStream.seekTime === previousPosition
                    ? await waitForSeekAudio(queue, () => isCurrent() && queue.voice.stream === restoredStream)
                    : 'changed';
                await interaction.editReply(restored === 'playing' || restored === 'paused'
                    ? 'El proveedor tardó demasiado en entregar audio. Volví a la posición anterior.'
                    : 'El proveedor tardó demasiado y no pude recuperar la posición anterior.');
                await refreshMusicPanel(queue, client.config.color);
                return;
            }

            const position = formatDuration(seconds);
            await interaction.editReply(playback === 'paused'
                ? `Posición preparada en **${position}**. La pista sigue en pausa.`
                : `Posición cambiada a **${position}**.`);
            await refreshMusicPanel(queue, client.config.color);
        } finally {
            pendingSeeks.delete(queue);
        }
    }
};
