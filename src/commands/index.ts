import type { ChatInputCommandInteraction, SlashCommandBuilder } from 'discord.js';
import type BotClient from '../structures/Client';
import help from './info/help';
import ping from './info/ping';
import clear from './mod/clear';
import play from './music/play';
import queue from './music/queue';
import remove from './music/remove';
import skip from './music/skip';
import stop from './music/stop';
import volume from './music/volume';

interface Command {
    data: Pick<SlashCommandBuilder, 'name' | 'toJSON'>;
    execute(client: BotClient, interaction: ChatInputCommandInteraction<'cached'>): Promise<unknown>;
}

export const commands: readonly Command[] = [help, ping, clear, play, queue, remove, skip, stop, volume];
