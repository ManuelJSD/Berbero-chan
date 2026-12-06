import type { AutocompleteInteraction, ChatInputCommandInteraction, SlashCommandBuilder } from 'discord.js';
import type BotClient from '../structures/Client';
import avatar from './info/avatar';
import help from './info/help';
import ping from './info/ping';
import clear from './mod/clear';
import move from './music/move';
import nowplaying from './music/nowplaying';
import play from './music/play';
import queue from './music/queue';
import remove from './music/remove';
import seek from './music/seek';
import shuffle from './music/shuffle';
import skip from './music/skip';
import stop from './music/stop';
import volume from './music/volume';

interface Command {
    data: Pick<SlashCommandBuilder, 'name' | 'toJSON'>;
    autocomplete?(client: BotClient, interaction: AutocompleteInteraction<'cached'>): Promise<unknown>;
    execute(client: BotClient, interaction: ChatInputCommandInteraction<'cached'>): Promise<unknown>;
}

export const commands: readonly Command[] = [avatar, help, ping, clear, play, nowplaying, queue, remove, move, shuffle, seek, skip, stop, volume];
