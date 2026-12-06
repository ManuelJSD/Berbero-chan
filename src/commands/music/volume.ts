import { SlashCommandBuilder, type ChatInputCommandInteraction } from 'discord.js';
import type BotClient from '../../structures/Client';
import { getControlledQueue, privateMessage, refreshMusicPanel, setMusicVolume } from '../../utils/musicControls';

export default {
    data: new SlashCommandBuilder()
        .setName('volume')
        .setDescription('Ajusta el volumen de la música')
        .addIntegerOption(option => option.setName('nivel')
            .setDescription('Nivel de volumen (1–100)')
            .setMinValue(1)
            .setMaxValue(100)
            .setRequired(true)),

    async execute(client: BotClient, interaction: ChatInputCommandInteraction<'cached'>) {
        const queue = await getControlledQueue(client, interaction);
        if (!queue) return;

        const volume = interaction.options.getInteger('nivel', true);
        setMusicVolume(client, queue, volume);
        await interaction.reply(privateMessage(`Volumen ajustado al ${volume} %.`));
        await refreshMusicPanel(queue, client.config.color);
    }
};
