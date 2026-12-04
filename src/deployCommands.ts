import { ApplicationIntegrationType, InteractionContextType, REST, Routes } from 'discord.js';
import { commands } from './commands';
import { getToken, logError } from './config';

async function deployCommands() {
    const args = process.argv.slice(2);
    const global = args.length === 1 && args[0] === '--global';
    const guildId = process.env.DISCORD_GUILD_ID?.trim();

    if (!global && (args.length || !guildId || !/^\d{17,20}$/.test(guildId))) {
        throw new Error('Configura DISCORD_GUILD_ID para el servidor de pruebas o ejecuta npm run commands:deploy -- --global.');
    }

    const rest = new REST({ version: '10' }).setToken(getToken());
    const application = await rest.get(Routes.oauth2CurrentApplication()) as { id: string };
    const route = global
        ? Routes.applicationCommands(application.id)
        : Routes.applicationGuildCommands(application.id, guildId!);
    const body = commands.map(({ data }) => global
        ? { ...data.toJSON(), contexts: [InteractionContextType.Guild], integration_types: [ApplicationIntegrationType.GuildInstall] }
        : data.toJSON());

    await rest.put(route, { body });
    console.log(`${body.length} comandos publicados ${global ? 'globalmente' : `en el servidor ${guildId}`}.`);
}

deployCommands().catch(error => {
    logError('Error al publicar los comandos.', error);
    process.exitCode = 1;
});
