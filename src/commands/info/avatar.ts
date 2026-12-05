import {
    ActionRowBuilder, ButtonBuilder, ButtonStyle, EmbedBuilder, PermissionFlagsBits,
    SlashCommandBuilder, type ChatInputCommandInteraction
} from 'discord.js';
import type BotClient from '../../structures/Client';

export default {
    data: new SlashCommandBuilder()
        .setName('avatar')
        .setDescription('Muestra el avatar de un usuario')
        .addUserOption(option => option.setName('usuario')
            .setDescription('Usuario cuyo avatar quieres abrir. Por defecto, tú.')),

    async execute(client: BotClient, interaction: ChatInputCommandInteraction<'cached'>) {
        const selected = interaction.options.getUser('usuario');
        const user = selected ?? interaction.user;
        const member = selected ? interaction.options.getMember('usuario') : interaction.member;
        const url = (member ?? user).displayAvatarURL({ size: 1024 });
        const row = new ActionRowBuilder<ButtonBuilder>().addComponents(
            new ButtonBuilder().setStyle(ButtonStyle.Link).setLabel('Abrir imagen').setURL(url)
        );

        if (!interaction.appPermissions.has(PermissionFlagsBits.EmbedLinks)) {
            return interaction.reply({ content: 'Puedes abrir el avatar desde el botón.', components: [row] });
        }

        const name = member?.displayName ?? user.displayName;
        const embed = new EmbedBuilder()
            .setTitle(`Avatar de ${name}`)
            .setColor(client.config.color)
            .setImage(url);
        await interaction.reply({ embeds: [embed], components: [row] });
    }
};
