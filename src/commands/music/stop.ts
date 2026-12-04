import { SlashCommandBuilder, MessageFlags, type ChatInputCommandInteraction } from 'discord.js';
import type BotClient from '../../structures/Client';
import { getControlledQueue } from '../../utils/musicControls';

export default {
    data: new SlashCommandBuilder().setName('stop').setDescription('Detiene la música y vacía la cola'),

    async execute(client: BotClient, interaction: ChatInputCommandInteraction<'cached'>) {
        const queue = await getControlledQueue(client, interaction);
        if (!queue) return;

        await interaction.deferReply({ flags: MessageFlags.Ephemeral });
        await queue.stop();
        await interaction.editReply('Música detenida y cola vaciada.');
    }
};
