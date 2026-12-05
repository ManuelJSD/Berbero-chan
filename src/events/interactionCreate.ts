import { MessageFlags, type Interaction } from 'discord.js';
import type BotClient from '../structures/Client';
import { logError } from '../config';
import { handleMusicButton } from '../utils/musicControls';

export async function onInteraction(client: BotClient, interaction: Interaction) {
    if (interaction.isAutocomplete()) {
        if (!interaction.inCachedGuild()) {
            await interaction.respond([]);
            return;
        }
        try {
            const autocomplete = client.commands.get(interaction.commandName)?.autocomplete;
            if (autocomplete) await autocomplete(client, interaction);
            else await interaction.respond([]);
        } catch (error) {
            logError('Error al sugerir pistas.', error);
            if (!interaction.responded) await interaction.respond([]);
        }
        return;
    }

    if (!interaction.isChatInputCommand() && !interaction.isButton()) return;
    if (interaction.isButton() && !interaction.customId.startsWith('music_')) return;

    try {
        if (!interaction.inCachedGuild()) {
            await interaction.reply({ content: 'Usa este comando dentro de un servidor.', flags: MessageFlags.Ephemeral });
            return;
        }

        if (interaction.isButton()) {
            await handleMusicButton(client, interaction);
            return;
        }

        const command = client.commands.get(interaction.commandName);
        if (!command) {
            await interaction.reply({ content: 'Este comando ya no está disponible. Consulta /help.', flags: MessageFlags.Ephemeral });
            return;
        }
        await command.execute(client, interaction);
    } catch (error) {
        logError('Error al ejecutar una interacción.', error);
        const content = 'No pude completar esa acción. Inténtalo de nuevo.';
        const message = { content, flags: MessageFlags.Ephemeral as const };
        if (interaction.isChatInputCommand() && interaction.deferred && !interaction.replied) {
            await interaction.editReply({ content });
        } else if (interaction.replied || interaction.deferred) {
            await interaction.followUp(message);
        } else {
            await interaction.reply(message);
        }
    }
}
