import { Client, Events, GatewayIntentBits } from 'discord.js';
import { DisTube } from 'distube';
import { SpotifyPlugin } from '@distube/spotify';
import { SoundCloudPlugin } from '@distube/soundcloud';
import { YouTubePlugin } from '@distube/youtube';
import { loadConfig, logError } from '../config';
import { commands } from '../commands';
import { GuildVolumes } from '../guildVolumes';
import { registerMusicEvents } from '../events/distubeEvents';
import { onInteraction } from '../events/interactionCreate';
import { onReady } from '../events/ready';

export default class BotClient extends Client {
    readonly config: ReturnType<typeof loadConfig>;
    readonly commands = new Map(commands.map(command => [command.data.name, command]));
    readonly distube: DisTube;
    readonly pendingPlay = new Set<string>();
    readonly guildVolumes: GuildVolumes;

    constructor(config: ReturnType<typeof loadConfig>) {
        super({
            intents: [GatewayIntentBits.Guilds, GatewayIntentBits.GuildVoiceStates],
            presence: { activities: [config.activity] },
            allowedMentions: { parse: [] }
        });

        this.config = config;
        this.guildVolumes = new GuildVolumes(config.musicVolumeFile);
        this.distube = new DisTube(this, {
            emitNewSongOnly: true,
            emitAddSongWhenCreatingQueue: false,
            emitAddListWhenCreatingQueue: false,
            joinNewVoiceChannel: false,
            savePreviousSongs: false,
            ffmpeg: {
                path: config.ffmpegPath ?? bundledFFmpeg() ?? 'ffmpeg',
                // DisTube fills in ss for seeks. Reserve its position before -i.
                args: { input: { ss: null } }
            },
            plugins: [new SpotifyPlugin(), new YouTubePlugin(), new SoundCloudPlugin()]
        });

        registerMusicEvents(this);
        this.once(Events.ClientReady, onReady);
        this.on(Events.InteractionCreate, interaction => {
            void onInteraction(this, interaction).catch(error => logError('Error al responder a una interacción.', error));
        });
        this.on(Events.Error, error => logError('Error del cliente de Discord.', error));
    }
}

function bundledFFmpeg(): string | null {
    try {
        return require('ffmpeg-static') as string | null;
    } catch (error) {
        if ((error as NodeJS.ErrnoException).code !== 'MODULE_NOT_FOUND') throw error;
        return null;
    }
}
