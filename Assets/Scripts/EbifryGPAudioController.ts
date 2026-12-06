import type { SfxName } from "./EbifryGPSceneContracts";

/**
 * EbifryGPAudioController — owns every AudioComponent in the Lens.
 * Lives on SceneObject "EbifryGP" next to EbifryGPMain. onAwake touches only itself:
 * builds child emitters, then starts the background music bed.
 */
@component
export class EbifryGPAudioController extends BaseScriptComponent {
    @input musicVolume: number = 0.25;
    @input finalLapMusicVolume: number = 0.35;
    @input sfxVolume: number = 0.8;
    @input fanfareVolume: number = 0.8;
    @input useSpatialAudio: boolean = false;
    @input sfxPoolSize: number = 4;

    private readonly bgMusic = requireAsset("../GeneratedSFX/BackgroundMusic.wav") as AudioTrackAsset;
    private readonly finalLapMusic = requireAsset("../GeneratedSFX/FinalLapMusic.wav") as AudioTrackAsset;
    private readonly fanfareTrack = requireAsset("../GeneratedSFX/VictoryFanfare.wav") as AudioTrackAsset;

    private readonly sfxTracks: { [K in SfxName]: AudioTrackAsset } = {
        CountdownBeep: requireAsset("../GeneratedSFX/CountdownBeep.wav") as AudioTrackAsset,
        GoHorn: requireAsset("../GeneratedSFX/GoHorn.wav") as AudioTrackAsset,
        ItemPickup: requireAsset("../GeneratedSFX/ItemPickup.wav") as AudioTrackAsset,
        BoostWhoosh: requireAsset("../GeneratedSFX/BoostWhoosh.wav") as AudioTrackAsset,
        BarrierShimmer: requireAsset("../GeneratedSFX/BarrierShimmer.wav") as AudioTrackAsset,
        LemonZap: requireAsset("../GeneratedSFX/LemonZap.wav") as AudioTrackAsset,
        TartarSplat: requireAsset("../GeneratedSFX/TartarSplat.wav") as AudioTrackAsset,
        GiantBoing: requireAsset("../GeneratedSFX/GiantBoing.wav") as AudioTrackAsset,
        FreezeCrackle: requireAsset("../GeneratedSFX/FreezeCrackle.wav") as AudioTrackAsset,
        OvertakeBlip: requireAsset("../GeneratedSFX/OvertakeBlip.wav") as AudioTrackAsset,
        LeadChangeChime: requireAsset("../GeneratedSFX/LeadChangeChime.wav") as AudioTrackAsset,
        FinalLapSting: requireAsset("../GeneratedSFX/FinalLapSting.wav") as AudioTrackAsset,
        FinishWhistle: requireAsset("../GeneratedSFX/FinishWhistle.wav") as AudioTrackAsset,
        UiClick: requireAsset("../GeneratedSFX/UiClick.wav") as AudioTrackAsset,
    };

    private static readonly SFX_THROTTLE_S = 0.06;

    private bed: AudioComponent;
    private finalLap: AudioComponent;
    private fanfare: AudioComponent;
    private sfxPool: AudioComponent[] = [];
    private sfxNext = 0;
    private lastPlayed: { [name: string]: number } = {};

    onAwake(): void {
        this.bed = this.makeEmitter("MusicBed", Audio.PlaybackMode.LowPower);
        this.finalLap = this.makeEmitter("FinalLapMusic", Audio.PlaybackMode.LowPower);
        this.fanfare = this.makeEmitter("Fanfare", Audio.PlaybackMode.LowPower);

        const n = Math.max(1, Math.floor(this.sfxPoolSize || 1));
        for (let i = 0; i < n; i++) {
            const c = this.makeEmitter("Sfx_" + i, Audio.PlaybackMode.LowLatency);
            if (this.useSpatialAudio) {
                try {
                    c.spatialAudio.enabled = true;
                } catch (e) {
                    print("[EbifryGPAudio] spatial audio unavailable: " + e);
                }
            }
            this.sfxPool.push(c);
        }

        // Start the background music bed (mandatory).
        try {
            this.bed.audioTrack = this.bgMusic;
            this.bed.volume = this.musicVolume;
            this.bed.play(-1);
        } catch (e) {
            print("[EbifryGPAudio] music bed failed to start: " + e);
        }
    }

    playSfx(name: SfxName, worldPos?: vec3): void {
        const track = this.sfxTracks[name];
        if (!track || this.sfxPool.length === 0) {
            return;
        }
        const now = getTime();
        const last = this.lastPlayed[name];
        if (last !== undefined && now - last < EbifryGPAudioController.SFX_THROTTLE_S) {
            return;
        }
        this.lastPlayed[name] = now;

        const c = this.sfxPool[this.sfxNext];
        this.sfxNext = (this.sfxNext + 1) % this.sfxPool.length;
        try {
            if (worldPos && this.useSpatialAudio) {
                c.getSceneObject().getTransform().setWorldPosition(worldPos);
            }
            if (c.isPlaying()) {
                c.stop(false);
            }
            c.audioTrack = track;
            c.volume = this.sfxVolume;
            c.play(1);
        } catch (e) {
            print("[EbifryGPAudio] playSfx(" + name + ") failed: " + e);
        }
    }

    playRaceMusic(): void {
        this.safeStop(this.finalLap);
        try {
            if (this.bed.isPlaying() && this.bed.audioTrack === this.bgMusic) {
                return;
            }
            this.bed.audioTrack = this.bgMusic;
            this.bed.volume = this.musicVolume;
            this.bed.play(-1);
        } catch (e) {
            print("[EbifryGPAudio] playRaceMusic failed: " + e);
        }
    }

    switchToFinalLap(): void {
        this.safeStop(this.bed);
        try {
            if (this.finalLap.isPlaying()) {
                return;
            }
            this.finalLap.audioTrack = this.finalLapMusic;
            this.finalLap.volume = this.finalLapMusicVolume;
            this.finalLap.play(-1);
        } catch (e) {
            print("[EbifryGPAudio] switchToFinalLap failed: " + e);
        }
    }

    stopMusic(): void {
        this.safeStop(this.bed);
        this.safeStop(this.finalLap);
    }

    playVictoryFanfare(): void {
        try {
            if (this.fanfare.isPlaying()) {
                this.fanfare.stop(false);
            }
            this.fanfare.audioTrack = this.fanfareTrack;
            this.fanfare.volume = this.fanfareVolume;
            this.fanfare.play(1);
        } catch (e) {
            print("[EbifryGPAudio] playVictoryFanfare failed: " + e);
        }
    }

    private makeEmitter(name: string, mode: Audio.PlaybackMode): AudioComponent {
        const so = global.scene.createSceneObject(name);
        so.setParent(this.getSceneObject());
        const c = so.createComponent("Component.AudioComponent") as AudioComponent;
        try {
            c.playbackMode = mode;
        } catch (e) {
            print("[EbifryGPAudio] playbackMode unsupported on " + name + ": " + e);
        }
        return c;
    }

    private safeStop(c: AudioComponent): void {
        try {
            if (c && c.isPlaying()) {
                c.stop(false);
            }
        } catch (e) {
            print("[EbifryGPAudio] stop failed: " + e);
        }
    }
}
