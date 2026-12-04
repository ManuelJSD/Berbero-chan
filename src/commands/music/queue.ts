import { SlashCommandBuilder, EmbedBuilder, type ChatInputCommandInteraction } from 'discord.js';
import type BotClient from '../../structures/Client';
import { privateMessage, trackTitle } from '../../utils/musicControls';

export default {
    data: new SlashCommandBuilder()
        .setName('queue')
        .setDescription('Muestra la pista actual y la cola de reproducción'),

    async execute(client: BotClient, interaction: ChatInputCommandInteraction<'cached'>) {
        const queue = client.distube.getQueue(interaction.guildId);
        if (!queue?.songs.length) return interaction.reply(privateMessage('La cola está vacía.'));

        const lines = queue.songs.slice(0, 10).map((song, index) => {
            const position = index === 0 ? '**Pista actual**' : `**${index}.**`;
            return `${position} ${trackTitle(song)} · ${song.formattedDuration}`;
        });
        if (queue.songs.length > 10) lines.push(`\nY ${queue.songs.length - 10} pistas más.`);

        const embed = new EmbedBuilder()
            .setColor(client.config.color)
            .setTitle('Cola de reproducción')
            .setDescription(lines.join('\n'))
            .setFooter({ text: `Duración total · ${queue.formattedDuration}` });
        await interaction.reply({ embeds: [embed] });
    }
};
