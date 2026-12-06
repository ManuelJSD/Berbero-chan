import { SlashCommandBuilder, EmbedBuilder, MessageFlags, type ChatInputCommandInteraction } from 'discord.js';
import type BotClient from '../../structures/Client';

export default {
    data: new SlashCommandBuilder().setName('help').setDescription('Muestra los comandos de Berbero-chan'),

    async execute(client: BotClient, interaction: ChatInputCommandInteraction<'cached'>) {
        const embed = new EmbedBuilder()
            .setTitle('Comandos de Berbero-chan')
            .setColor(client.config.color)
            .addFields(
                { name: 'Música', value: '`/play query` Reproduce un título o enlace.\n`/queue` Muestra la cola.\n`/remove pista` Quita una pista pendiente.\n`/move pista destino` Cambia su posición.\n`/shuffle` Mezcla las pistas pendientes.\n`/nowplaying` Abre los controles de la pista actual.\n`/seek tiempo` Salta a un punto de la pista, por ejemplo 2:30.\n`/skip` Salta una pista.\n`/stop` Detiene la música.\n`/volume nivel` Ajusta el volumen del 1 al 100.' },
                { name: 'Moderación', value: '`/clear cantidad` Elimina mensajes recientes.' },
                { name: 'Información', value: '`/ping` Muestra la latencia de Discord.\n`/avatar usuario` Muestra el avatar de un usuario o el tuyo.\n`/help` Abre esta guía.' }
            );
        await interaction.reply({ embeds: [embed], flags: MessageFlags.Ephemeral });
    }
};
