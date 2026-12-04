import { SlashCommandBuilder, MessageFlags, type ChatInputCommandInteraction } from 'discord.js';
import type BotClient from '../../structures/Client';
import { getControlledQueue, skipTrack } from '../../utils/musicControls';

export default {
    data: new SlashCommandBuilder().setName('skip').setDescription('Salta la pista actual'),

    async execute(client: BotClient, interaction: ChatInputCommandInteraction<'cached'>) {
        const queue = await getControlledQueue(client, interaction);
        if (!queue) return;

        await interaction.deferReply({ flags: MessageFlags.Ephemeral });
        const playing = await skipTrack(queue);
        await interaction.editReply(playing ? 'Pista saltada.' : 'La cola se ha terminado.');
    }
};
