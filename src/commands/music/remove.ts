import { SlashCommandBuilder, type ChatInputCommandInteraction } from 'discord.js';
import type BotClient from '../../structures/Client';
import { getControlledQueue, privateMessage, trackTitle } from '../../utils/musicControls';

export default {
    data: new SlashCommandBuilder()
        .setName('remove')
        .setDescription('Quita una pista pendiente de la cola')
        .addIntegerOption(option => option.setName('posicion')
            .setDescription('Número de la pista pendiente que muestra /queue')
            .setMinValue(1)
            .setRequired(true)),

    async execute(client: BotClient, interaction: ChatInputCommandInteraction<'cached'>) {
        const queue = await getControlledQueue(client, interaction);
        if (!queue) return;

        const position = interaction.options.getInteger('posicion', true);
        if (position < 1 || position >= queue.songs.length) {
            return interaction.reply(privateMessage('Esa posición ya no está en la cola. Consulta /queue.'));
        }
        const [song] = queue.songs.splice(position, 1);
        await interaction.reply(privateMessage(`Quité de la cola **${trackTitle(song)}**.`));
    }
};
