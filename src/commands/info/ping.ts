import { ChatInputCommandInteraction, SlashCommandBuilder } from 'discord.js';
import BotClient from '../../structures/Client';

export default {
    data: new SlashCommandBuilder()
        .setName('ping')
        .setDescription('🏓 Muestra la latencia del bot'),

    async execute(client: BotClient, interaction: ChatInputCommandInteraction) {
        await interaction.reply({ content: `🏓 **Pong!** Latencia: \`${client.ws.ping}ms\`` });
    }
};
