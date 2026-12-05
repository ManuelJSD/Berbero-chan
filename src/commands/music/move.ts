import { SlashCommandBuilder, type ChatInputCommandInteraction } from 'discord.js';
import type BotClient from '../../structures/Client';
import { getControlledQueue, privateMessage, trackTitle } from '../../utils/musicControls';
import { queuedTrackPosition, suggestQueuedTracks } from '../../utils/queueTracks';

export default {
    data: new SlashCommandBuilder()
        .setName('move')
        .setDescription('Mueve una pista pendiente a otra posición')
        .addStringOption(option => option.setName('pista')
            .setDescription('Busca y elige una pista pendiente por su título')
            .setRequired(true)
            .setAutocomplete(true))
        .addIntegerOption(option => option.setName('destino')
            .setDescription('Posición final en la cola. La siguiente pista es la 1')
            .setRequired(true)
            .setMinValue(1)),

    autocomplete: suggestQueuedTracks,

    async execute(client: BotClient, interaction: ChatInputCommandInteraction<'cached'>) {
        const queue = await getControlledQueue(client, interaction);
        if (!queue) return;

        const current = queuedTrackPosition(queue, interaction.options.getString('pista', true));
        if (current < 1) {
            return interaction.reply(privateMessage('Esa pista ya no está pendiente. Vuelve a elegirla.'));
        }

        const destination = interaction.options.getInteger('destino', true);
        if (destination < 1 || destination >= queue.songs.length) {
            return interaction.reply(privateMessage(`El destino debe estar entre 1 y ${queue.songs.length - 1}.`));
        }

        const [song] = queue.songs.splice(current, 1);
        queue.songs.splice(destination, 0, song);
        await interaction.reply(privateMessage(`**${trackTitle(song)}** está ahora en la posición ${destination}.`));
    }
};
