import { ChannelType, PermissionFlagsBits, SlashCommandBuilder, MessageFlags, type ChatInputCommandInteraction } from 'discord.js';
import { Playlist, isTextChannelInstance } from 'distube';
import type BotClient from '../../structures/Client';
import { queueLimitError } from '../../musicLimits';
import { privateMessage } from '../../utils/musicControls';
import { logPlaybackError, playbackError } from './playbackError';

const providers = /^(?:(?:www\.|m\.|music\.)?youtube\.com|youtu\.be|open\.spotify\.com|(?:www\.|m\.|on\.)?soundcloud\.com)$/i;

export function parseMusicQuery(input: string): string | undefined {
    const query = input.trim().replace(/^<(https?:\/\/[^<>]+)>$/i, '$1');
    const url = URL.parse(query);
    if (!url) {
        return query && !/^[a-z][a-z\d+.-]*:\/\/|^\/\//i.test(query) ? query : undefined;
    }
    if (!['http:', 'https:'].includes(url.protocol) || url.username || url.password || url.port
        || !providers.test(url.hostname)) return;
    return url.href;
}

export default {
    data: new SlashCommandBuilder()
        .setName('play')
        .setDescription('Reproduce música de YouTube, Spotify o SoundCloud')
        .addStringOption(option => option.setName('query')
            .setDescription('Título o enlace')
            .setRequired(true)
            .setMaxLength(400)),

    async execute(client: BotClient, interaction: ChatInputCommandInteraction<'cached'>) {
        const query = parseMusicQuery(interaction.options.getString('query', true));
        if (!query) {
            return interaction.reply(privateMessage('Escribe un título o pega un enlace de YouTube, Spotify o SoundCloud.'));
        }

        const voiceChannel = interaction.member.voice.channel;
        if (voiceChannel?.type !== ChannelType.GuildVoice) {
            return interaction.reply(privateMessage('Únete a un canal de voz para reproducir música.'));
        }

        const botChannel = client.distube.getQueue(interaction.guildId)?.voiceChannel
            ?? interaction.guild.members.me?.voice.channel;
        if (botChannel && botChannel.id !== voiceChannel.id) {
            return interaction.reply(privateMessage(`Ya estoy en el canal <#${botChannel.id}>.`));
        }

        if (voiceChannel.full && !voiceChannel.joinable) {
            return interaction.reply(privateMessage('El canal de voz está lleno. Libera una plaza y vuelve a intentarlo.'));
        }
        if (!voiceChannel.joinable || !voiceChannel.speakable) {
            return interaction.reply(privateMessage('Necesito permisos para conectarme y hablar en tu canal de voz.'));
        }
        const textChannel = interaction.channel;
        const sendPermission = textChannel?.isThread() ? PermissionFlagsBits.SendMessagesInThreads : PermissionFlagsBits.SendMessages;
        if (!isTextChannelInstance(textChannel) || !interaction.appPermissions.has([sendPermission, PermissionFlagsBits.EmbedLinks])) {
            return interaction.reply(privateMessage('Usa un canal de texto donde pueda enviar mensajes e insertar enlaces.'));
        }

        const guildId = interaction.guildId;
        if (client.pendingPlay.has(guildId)) {
            return interaction.reply(privateMessage('Estoy procesando otra petición de música. Vuelve a intentarlo en unos segundos.'));
        }

        client.pendingPlay.add(guildId);
        try {
            await interaction.deferReply({ flags: MessageFlags.Ephemeral });
            if (interaction.member.voice.channelId !== voiceChannel.id) {
                await interaction.editReply('Vuelve a solicitar la pista desde tu canal de voz actual.');
                return;
            }

            const limits = client.config.musicLimits(guildId);
            const currentLength = () => client.distube.getQueue(guildId)?.songs.length ?? 0;
            const full = queueLimitError(limits, currentLength(), 1);
            if (full) {
                await interaction.editReply(full);
                return;
            }

            try {
                const resolved = await client.distube.handler.resolve(query, { member: interaction.member });
                if (interaction.member.voice.channelId !== voiceChannel.id) {
                    await interaction.editReply('Vuelve a solicitar la pista desde tu canal de voz actual.');
                    return;
                }
                const botChannel = client.distube.getQueue(guildId)?.voiceChannel
                    ?? interaction.guild.members.me?.voice.channel;
                if (botChannel && botChannel.id !== voiceChannel.id) {
                    await interaction.editReply('El bot está en otro canal de voz.');
                    return;
                }

                const requested = resolved instanceof Playlist ? resolved.songs.length : 1;
                const limit = queueLimitError(limits, currentLength(), requested);
                if (limit) {
                    await interaction.editReply(limit);
                    return;
                }
                await client.distube.play(voiceChannel, resolved, { member: interaction.member, textChannel });
            } catch (error) {
                logPlaybackError(error, 'request', query);
                await interaction.editReply(playbackError(error, query));
                return;
            }
            await interaction.editReply('Petición aceptada. Consulta /queue para ver la cola.');
        } finally {
            client.pendingPlay.delete(guildId);
        }
    }
};
