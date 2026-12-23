// Mala and Dhyan sounds: bells, bead, breath cues, drones and nature. The sounds themselves are made
// in soundKit.ts, played by soundPlayer.ts; here only: which one is on, how loud, and when it ends.
import {
  BEAD_VARIANTS,
  renderAmbient,
  renderBead,
  renderBells,
  renderBreathCue,
  renderDrone,
  renderMandirBell,
  renderOm,
  renderQuarterBell,
  renderTwoEar,
  type AmbientId,
  type BreathCue,
} from './soundKit';
import { playKit, playLoop, soundContext, warmKit, type Playing } from './soundPlayer';

/** Slider (0 to 1) to loudness: 0.3 is a quiet room, 1 is as loud as a tune. */
export function loopGain(volume: number): number {
  const v = Math.min(1, Math.max(0.02, volume));
  return v <= 0.3 ? v * 3 : 0.9 + (v - 0.3) * 1.15;
}

/** One background layer: at most one sound of it is on. */
class Layer {
  private now: Playing | null = null;
  private leaving: Playing | null = null;
  id: string | null = null;

  start(id: string, playing: Playing | null): boolean {
    this.leaving?.stop(0.4);
    this.leaving = null;
    this.stop();
    if (!playing) return false;
    this.now = playing;
    this.id = id;
    return true;
  }
  stop(sec = 0.6) {
    // A sound that is already fading away slowly ends with a quick stop.
    if (!this.now) this.leaving?.stop(sec);
    this.now?.stop(sec);
    this.leaving = this.now;
    this.now = null;
    this.id = null;
  }
  volume(v: number) {
    this.now?.setVolume(loopGain(v));
  }
}

class MeditationSynthesizer {
  private om = new Layer();
  private hum = new Layer();
  private tone = new Layer();
  private ambient = new Layer();
  private bead = 0;

  /** The temple bell: start and end of a sitting, a full mala. */
  public playTempleChime() {
    playKit('mandir', renderMandirBell);
  }
  /** The small bell at each quarter of the mala. */
  public playQuarterBell() {
    playKit('quarter', renderQuarterBell);
  }
  /** Three quick strokes to say "begin". */
  public playStart() {
    playKit('start', () => renderBells('ting', [1046.5, 1318.5], 160, 2.4, -21));
  }

  /** One bead of the mala; four of them take turns, as no two beads sound the same. */
  public playBeadClick() {
    const n = this.bead++ % BEAD_VARIANTS;
    playKit(`bead${n}`, () => renderBead(n));
    warmKit(`bead${(n + 1) % BEAD_VARIANTS}`, () => renderBead(n + 1));
  }

  /** What to do with the breath, told by ear. */
  public playPhaseCue(kind: BreathCue) {
    playKit(`cue-${kind}`, () => renderBreathCue(kind));
  }

  /** The Om drone; true when it is on after the call. */
  public toggleOmDrone(volume = 0.3): boolean {
    if (this.om.id) {
      this.om.stop(0.8);
      return false;
    }
    return this.om.start('om', playLoop('om', renderOm, loopGain(volume), 1.4));
  }
  public setOmVolume(volume: number) {
    this.om.volume(volume);
  }

  /** The soft hum under a japa: singing bowls, struck again and again. */
  public toggleBowlHum(volume = 0.25): boolean {
    if (this.hum.id) {
      this.hum.stop(0.8);
      return false;
    }
    return this.hum.start('hum', playLoop('ambient-bowl', () => renderAmbient('bowl'), loopGain(volume), 0.6));
  }

  /** A tone for sitting; the same id again switches it off. `beatHz`: a little different in each ear. */
  public playTone(id: string, carrierHz: number, beatHz?: number, volume = 0.3): boolean {
    if (this.tone.id === id) {
      this.stopTone();
      return false;
    }
    const make = beatHz && beatHz > 0 ? () => renderTwoEar(carrierHz, beatHz) : () => renderDrone(carrierHz);
    return this.tone.start(id, playLoop(`tone-${carrierHz}-${beatHz ?? 0}`, make, loopGain(volume)));
  }
  public setToneVolume(volume: number) {
    this.tone.volume(volume);
  }
  public stopTone() {
    this.tone.stop();
  }
  public isToneActive(id?: string): boolean {
    return this.tone.id !== null && (id === undefined || this.tone.id === id);
  }

  public playAmbient(id: AmbientId, volume = 0.25): boolean {
    if (this.ambient.id === id) {
      this.stopAmbient();
      return false;
    }
    return this.ambient.start(id, playLoop(`ambient-${id}`, () => renderAmbient(id), loopGain(volume), 1.4));
  }
  public setAmbientVolume(volume: number) {
    this.ambient.volume(volume);
  }
  public stopAmbient() {
    this.ambient.stop();
  }
  public isAmbientActive(id?: string): boolean {
    return this.ambient.id !== null && (id === undefined || this.ambient.id === id);
  }
  public getActiveAmbientId(): string | null {
    return this.ambient.id;
  }

  /** Everything becomes silent slowly (end of a sleep timer). */
  public fadeAllAndStop(fadeSeconds = 10) {
    const sec = Math.max(2, fadeSeconds);
    for (const l of [this.om, this.hum, this.tone, this.ambient]) l.stop(sec);
  }
  public stopAll() {
    for (const l of [this.om, this.hum, this.tone, this.ambient]) l.stop(0.6);
  }

  /** Called in a tap: the phone lets sound out only after one. */
  public wake() {
    soundContext();
  }
}

export const audioSynth = new MeditationSynthesizer();
