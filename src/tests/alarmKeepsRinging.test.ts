import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { readFileSync } from 'node:fs';
import { vedicAlarmAudio } from '../core/todo/vedicAlarmAudio';
import { startNativeAlarmTone, stopNativeAlarmTone } from '../core/todo/nativeAlarms';

/** A phone that plays: notes down every sound that is started and stopped. */
const sounds: { seconds: number; loop: boolean; ended: boolean }[] = [];
class FakeAudio {
  currentTime = 0;
  state = 'running';
  destination = {};
  private param = () => ({ value: 1, setValueAtTime() {}, linearRampToValueAtTime() {}, cancelScheduledValues() {} });
  private node = () => ({ connect: (n: unknown) => n, disconnect() {} });
  createGain = () => ({ ...this.node(), gain: this.param() });
  createDynamicsCompressor = () => ({ ...this.node(), threshold: this.param(), knee: this.param(), ratio: this.param(), attack: this.param(), release: this.param() });
  createBuffer = (_c: number, length: number, rate: number) => ({ duration: length / rate, getChannelData: () => new Float32Array(length) });
  createBufferSource = () => {
    const s = { seconds: 0, loop: false, ended: false };
    return {
      ...this.node(),
      buffer: null as { duration: number } | null,
      loop: false,
      onended: null,
      start() {
        s.seconds = this.buffer!.duration;
        s.loop = this.loop;
        sounds.push(s);
      },
      stop: () => void (s.ended = true),
    };
  };
}
const ringing = () => sounds.filter((s) => s.loop && !s.ended);

describe('an alarm in the open app', () => {
  beforeEach(() => {
    vi.useFakeTimers();
    vi.stubGlobal('window', globalThis);
    vi.stubGlobal('AudioContext', FakeAudio);
    sounds.length = 0;
  });
  afterEach(() => {
    vedicAlarmAudio.stop();
    vi.restoreAllMocks();
    vi.unstubAllGlobals();
    vi.useRealTimers();
  });

  it('keeps ringing until it is stopped (it used to end after two rounds)', async () => {
    const started = vedicAlarmAudio.startAlarmLoop('raga_bhupali');
    // The bell rings at once, while the tune is still being made.
    expect(ringing()).toHaveLength(1);
    await vi.runAllTimersAsync();
    expect((await started).ok).toBe(true);
    await vi.advanceTimersByTimeAsync(600_000);
    expect(ringing()).toHaveLength(1);
    expect(ringing()[0].seconds).toBeGreaterThan(5);
    vedicAlarmAudio.stop();
    expect(ringing()).toHaveLength(0);
  });

  it('is silent when it is stopped before its tune is ready', async () => {
    const started = vedicAlarmAudio.startAlarmLoop('flute');
    vedicAlarmAudio.stop();
    await vi.runAllTimersAsync();
    await started;
    expect(ringing()).toHaveLength(0);
  });

  it('rings a bell when the own song cannot be played', async () => {
    const started = vedicAlarmAudio.startAlarmLoop('custom', { customAudioUrl: 'blob:gone' });
    await vi.runAllTimersAsync();
    expect((await started).ok).toBe(true);
    expect(ringing()).toHaveLength(1);
  });

  it('lies over every other window, the place picker included', () => {
    const z = (f: string, re: RegExp) => Number(readFileSync(f, 'utf8').match(re)?.[1]);
    const alarm = z('src/components/todo/SmartVedicTodo.tsx', /todo-ringing-alarm" className=\{`fixed inset-0 z-\[(\d+)\]/);
    expect(alarm).toBeGreaterThan(z('src/components/calendar/AllIndiaLocationPickerModal.tsx', /fixed inset-0 z-\[(\d+)\]/));
    expect(alarm).toBeGreaterThan(z('src/components/commerce/AccountVaultModal.tsx', /z-\[(\d+)\]/));
  });

  it('asks the phone for its alarm sound only where the app offers it', () => {
    expect(startNativeAlarmTone()).toBe(false);
    const stopTone = vi.fn();
    vi.stubGlobal('AndroidAlarmBridge', { setAlarms: () => true, startTone: () => true, stopTone });
    expect(startNativeAlarmTone()).toBe(true);
    stopNativeAlarmTone();
    expect(stopTone).toHaveBeenCalled();
  });
});
