import { MessageFlags, PermissionFlagsBits, SlashCommandBuilder, type ChatInputCommandInteraction } from 'discord.js';
import type BotClient from '../../structures/Client';
import { privateMessage } from '../../utils/musicControls';

export default {
    data: new SlashCommandBuilder()
        .setName('clear')
        .setDescription('Elimina mensajes recientes del canal')
        .setDefaultMemberPermissions(PermissionFlagsBits.ManageMessages)
        .addIntegerOption(option => option.setName('cantidad')
            .setDescription('Número de mensajes a eliminar (1–100)')
            .setMinValue(1)
            .setMaxValue(100)
            .setRequired(true)),

    async execute(_client: BotClient, interaction: ChatInputCommandInteraction<'cached'>) {
        if (!interaction.memberPermissions.has(PermissionFlagsBits.ManageMessages)) {
            return interaction.reply(privateMessage('Necesitas el permiso Gestionar mensajes.'));
        }

        const channel = interaction.channel;
        if (!channel || !('bulkDelete' in channel)) {
            return interaction.reply(privateMessage('Aquí no se pueden borrar mensajes con /clear.'));
        }
        if (!interaction.appPermissions.has([PermissionFlagsBits.ManageMessages, PermissionFlagsBits.ReadMessageHistory])) {
            return interaction.reply(privateMessage('Necesito los permisos Gestionar mensajes y Leer el historial de mensajes.'));
        }

        await interaction.deferReply({ flags: MessageFlags.Ephemeral });
        const count = interaction.options.getInteger('cantidad', true);
        const deleted = await channel.bulkDelete(count, true);
        await interaction.editReply(deleted.size
            ? `Mensajes eliminados: **${deleted.size}**.`
            : 'No encontré mensajes de menos de 14 días para eliminar.');
    }
};
