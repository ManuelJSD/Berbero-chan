import {
    ActionRowBuilder, ButtonBuilder, ButtonStyle, EmbedBuilder, MessageFlags, escapeMarkdown,
    type ButtonInteraction, type ChatInputCommandInteraction, type Message
} from 'discord.js';
import type { Queue, Song } from 'distube';
import type BotClient from '../structures/Client';

const panels = new WeakMap<Queue, { message?: Message }>();

export const privateMessage = (content: string) => ({ content, flags: MessageFlags.Ephemeral as const });

export function trackTitle(song: Song) {
    return escapeMarkdown((song.name || 'Pista sin título').slice(0, 160));
}

function panelContent(queue: Queue, song: Song, color: number) {
    const embed = new EmbedBuilder()
        .setColor(color)
        .setTitle('Reproduciendo ahora')
        .setDescription(`**${trackTitle(song)}**`)
        .addFields(
            { name: 'Tiempo', value: song.isLive ? `${queue.formattedCurrentTime} · En directo` : `${queue.formattedCurrentTime} / ${song.formattedDuration}`, inline: true },
            { name: 'Volumen', value: `${queue.volume}%`, inline: true },
            { name: 'Estado', value: queue.paused ? 'En pausa' : 'Sonando', inline: true }
        );
    if (song.url && /^https?:\/\//i.test(song.url)) embed.setURL(song.url);
    if (song.thumbnail && /^https?:\/\//i.test(song.thumbnail)) embed.setThumbnail(song.thumbnail);
    if (song.user) embed.setFooter({ text: `Pedido por ${song.user.tag}` });

    const row = new ActionRowBuilder<ButtonBuilder>().addComponents(
        new ButtonBuilder().setCustomId('music_voldown').setLabel('−10 %').setStyle(ButtonStyle.Secondary),
        new ButtonBuilder().setCustomId('music_playpause').setLabel(queue.paused ? 'Reanudar' : 'Pausar').setStyle(ButtonStyle.Primary),
        new ButtonBuilder().setCustomId('music_stop').setLabel('Detener').setStyle(ButtonStyle.Danger),
        new ButtonBuilder().setCustomId('music_skip').setLabel('Saltar').setStyle(ButtonStyle.Secondary),
        new ButtonBuilder().setCustomId('music_volup').setLabel('+10 %').setStyle(ButtonStyle.Secondary)
    );
    return { embeds: [embed], components: [row] };
}

export async function clearMusicPanel(queue: Queue) {
    const panel = panels.get(queue);
    panels.delete(queue);
    await panel?.message?.edit({ components: [] }).catch(() => undefined);
}

export async function postMusicPanel(
    queue: Queue,
    song: Song,
    color: number,
    send = (payload: ReturnType<typeof panelContent>) => Promise.resolve(queue.textChannel?.send(payload))
) {
    const previous = panels.get(queue)?.message;
    const panel = { message: previous };
    panels.set(queue, panel);

    const message = await send(panelContent(queue, song, color));
    if (!message) return;
    if (panels.get(queue) !== panel || queue.songs[0] !== song) {
        await message.edit({ components: [] }).catch(() => undefined);
        return;
    }

    panel.message = message;
    await previous?.edit({ components: [] }).catch(() => undefined);
}

export async function refreshMusicPanel(queue: Queue, color: number) {
    const song = queue.songs[0];
    const message = panels.get(queue)?.message;
    if (song && message) await message.edit(panelContent(queue, song, color)).catch(() => undefined);
}

export async function getControlledQueue(client: BotClient, interaction: ChatInputCommandInteraction<'cached'> | ButtonInteraction<'cached'>) {
    const queue = client.distube.getQueue(interaction.guildId);
    if (!queue?.songs.length) {
        await interaction.reply(privateMessage('No hay música reproduciéndose.'));
        return;
    }
    const channelId = queue.voiceChannel?.id;
    if (!channelId || interaction.member.voice.channelId !== channelId) {
        await interaction.reply(privateMessage('Debes estar en mi canal de voz.'));
        return;
    }
    return queue;
}

export function setMusicVolume(client: BotClient, queue: Queue, volume: number) {
    client.guildVolumes.set(queue.id, volume);
    queue.setVolume(volume);
}

export async function skipTrack(queue: Queue): Promise<boolean> {
    if (queue.songs.length <= 1 && !queue.autoplay) {
        await queue.stop();
        return false;
    }
    await queue.skip();
    return true;
}

export async function handleMusicButton(client: BotClient, interaction: ButtonInteraction<'cached'>) {
    const queue = await getControlledQueue(client, interaction);
    if (!queue) return;

    if (panels.get(queue)?.message?.id !== interaction.message.id) {
        await interaction.reply(privateMessage('Usa los botones del panel de la pista actual.'));
        return;
    }

    await interaction.deferUpdate();
    if (panels.get(queue)?.message?.id !== interaction.message.id) return;
    switch (interaction.customId) {
        case 'music_playpause':
            if (queue.paused) queue.resume();
            else queue.pause();
            break;
        case 'music_stop':
            await queue.stop();
            return;
        case 'music_skip':
            await skipTrack(queue);
            return;
        case 'music_voldown':
            setMusicVolume(client, queue, Math.max(1, queue.volume - 10));
            break;
        case 'music_volup':
            setMusicVolume(client, queue, Math.min(100, queue.volume + 10));
            break;
    }
    await refreshMusicPanel(queue, client.config.color);
}
