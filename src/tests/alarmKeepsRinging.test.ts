import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { vedicAlarmAudio } from '../core/todo/vedicAlarmAudio';
import { startNativeAlarmTone, stopNativeAlarmTone } from '../core/todo/nativeAlarms';

describe('an alarm in the open app', () => {
  beforeEach(() => {
    vi.useFakeTimers();
    vi.stubGlobal('window', globalThis);
  });
  afterEach(() => {
    vedicAlarmAudio.stop();
    vi.restoreAllMocks();
    vi.unstubAllGlobals();
    vi.useRealTimers();
  });

  it('keeps ringing until it is stopped (it used to end after two rounds)', async () => {
    const bell = vi.spyOn(vedicAlarmAudio as unknown as { playTempleBell: () => void }, 'playTempleBell').mockImplementation(() => {});
    await vedicAlarmAudio.startAlarmLoop('bell');
    await vi.advanceTimersByTimeAsync(120_000);
    const rounds = bell.mock.calls.length;
    expect(rounds).toBeGreaterThan(8);
    vedicAlarmAudio.stop();
    await vi.advanceTimersByTimeAsync(60_000);
    expect(bell.mock.calls.length).toBe(rounds);
  });

  it('rings the bell when the own song cannot be played', async () => {
    const bell = vi.spyOn(vedicAlarmAudio as unknown as { playTempleBell: () => void }, 'playTempleBell').mockImplementation(() => {});
    await vedicAlarmAudio.startAlarmLoop('custom', { customAudioUrl: 'blob:gone' });
    expect(bell).toHaveBeenCalled();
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
