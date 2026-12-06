import type { AudioPlayer } from '@discordjs/voice';

// Discord schedules one Opus packet every 20 ms. Give a slow source two seconds to resume.
const BUFFER_GAP_FRAMES = 100;

export function allowShortAudioStalls(player: AudioPlayer): boolean {
    // DisTube 5 creates the player internally, so its public options are unavailable here.
    const behaviors: unknown = Reflect.get(player, 'behaviors');
    if (!behaviors || typeof behaviors !== 'object' || !('maxMissedFrames' in behaviors)
        || typeof behaviors.maxMissedFrames !== 'number') return false;

    return Reflect.set(behaviors, 'maxMissedFrames', Math.max(BUFFER_GAP_FRAMES, behaviors.maxMissedFrames));
}
