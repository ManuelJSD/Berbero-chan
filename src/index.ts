import { getToken, loadConfig, logError } from './config';
import BotClient from './structures/Client';

async function main() {
    const token = getToken();
    const client = new BotClient(loadConfig());
    let shuttingDown = false;
    const shutdown = async () => {
        if (shuttingDown) return;
        shuttingDown = true;
        for (const voice of client.distube.voices.collection.values()) voice.leave();
        await client.destroy();
    };
    const stop = () => {
        void shutdown().catch(error => {
            logError('Error al cerrar el bot.', error);
            process.exitCode = 1;
        });
    };
    process.once('SIGINT', stop);
    process.once('SIGTERM', stop);

    try {
        await client.login(token);
    } catch (error) {
        await shutdown();
        throw error;
    }
}

main().catch(error => {
    logError('No se pudo iniciar Berbero-chan.', error);
    process.exitCode = 1;
});
