import { PermissionFlagsBits, SlashCommandBuilder, type ChatInputCommandInteraction } from 'discord.js';
import type BotClient from '../../structures/Client';
import { getControlledQueue, postMusicPanel, privateMessage } from '../../utils/musicControls';

export default {
    data: new SlashCommandBuilder()
        .setName('nowplaying')
        .setDescription('Muestra la pista actual, su progreso y los controles'),

    async execute(client: BotClient, interaction: ChatInputCommandInteraction<'cached'>) {
        const queue = await getControlledQueue(client, interaction);
        if (!queue) return;
        if (!interaction.appPermissions.has(PermissionFlagsBits.EmbedLinks)) {
            return interaction.reply(privateMessage('Necesito permiso para insertar enlaces en este canal.'));
        }

        await postMusicPanel(queue, queue.songs[0], client.config.color, async panel => {
            const response = await interaction.reply({ ...panel, withResponse: true });
            return response.resource?.message ?? undefined;
        });
    }
};
