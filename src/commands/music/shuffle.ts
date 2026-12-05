import { MessageFlags, SlashCommandBuilder, type ChatInputCommandInteraction } from 'discord.js';
import type BotClient from '../../structures/Client';
import { getControlledQueue, privateMessage } from '../../utils/musicControls';

export default {
    data: new SlashCommandBuilder()
        .setName('shuffle')
        .setDescription('Mezcla las pistas pendientes'),

    async execute(client: BotClient, interaction: ChatInputCommandInteraction<'cached'>) {
        const queue = await getControlledQueue(client, interaction);
        if (!queue) return;
        if (queue.songs.length < 3) {
            return interaction.reply(privateMessage('Necesitas al menos dos pistas pendientes para mezclar la cola.'));
        }

        await interaction.deferReply({ flags: MessageFlags.Ephemeral });
        await queue.shuffle();
        await interaction.editReply('Mezclé las pistas pendientes.');
    }
};
