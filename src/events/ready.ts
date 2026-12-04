import type { Client } from 'discord.js';

export function onReady(client: Client<true>) {
    console.log(`Berbero-chan conectado como ${client.user.tag} en ${client.guilds.cache.size} servidor(es).`);
}
