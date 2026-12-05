import { SlashCommandBuilder, type ChatInputCommandInteraction } from 'discord.js';
import type BotClient from '../../structures/Client';
import { getControlledQueue, privateMessage, trackTitle } from '../../utils/musicControls';
import { queuedTrackPosition, suggestQueuedTracks } from '../../utils/queueTracks';

export default {
    data: new SlashCommandBuilder()
        .setName('remove')
        .setDescription('Quita una pista pendiente de la cola')
        .addStringOption(option => option.setName('pista')
            .setDescription('Busca y elige una pista pendiente por su título')
            .setAutocomplete(true))
        .addIntegerOption(option => option.setName('posicion')
            .setDescription('También puedes indicar el número que muestra /queue')
            .setMinValue(1)),

    autocomplete: suggestQueuedTracks,

    async execute(client: BotClient, interaction: ChatInputCommandInteraction<'cached'>) {
        const queue = await getControlledQueue(client, interaction);
        if (!queue) return;

        const id = interaction.options.getString('pista');
        const number = interaction.options.getInteger('posicion');
        if ((id === null) === (number === null)) {
            return interaction.reply(privateMessage('Elige una pista del selector o escribe su posición.'));
        }

        const position = id === null ? number! : queuedTrackPosition(queue, id);
        if (position < 1 || position >= queue.songs.length) {
            return interaction.reply(privateMessage('Esa pista ya no está pendiente. Consulta /queue y vuelve a elegirla.'));
        }

        const [song] = queue.songs.splice(position, 1);
        await interaction.reply(privateMessage(`Quité de la cola **${trackTitle(song)}**.`));
    }
};
