import fs from 'node:fs';
import path from 'node:path';
import React from 'react';
import { renderToString } from 'react-dom/server';
import { afterEach, describe, expect, it } from 'vitest';
import { I18nProvider } from '../localization/i18n';
import { ROYAL_MUSIC_TRACKS } from '../core/social/royalMusicStudio';
import {
  DEFAULT_BELL_SETTINGS,
  RINGTONE_CATEGORIES,
  RINGTONE_STORAGE_KEY,
  SACRED_RINGTONE_CATALOG,
  encodeAudioBufferToWavBlob,
  getBellRingtoneSettings,
  getRingtoneById,
  saveBellRingtoneSettings,
} from '../core/audio/sacredRingtoneEngine';
import { SacredBellRingtoneModal } from '../components/common/SacredBellRingtoneModal';

describe('Sacred Bell & Copyright-Free Ringtone Studio', () => {
  afterEach(() => {
    saveBellRingtoneSettings(DEFAULT_BELL_SETTINGS);
    if (typeof window !== 'undefined' && typeof window.localStorage !== 'undefined') {
      window.localStorage.removeItem(RINGTONE_STORAGE_KEY);
    }
  });

  it('provides 33 built-in copyright-free ringtones across temple, lo-fi, piano, and festive categories (excluding removed tracks)', () => {
    expect(SACRED_RINGTONE_CATALOG.length).toBe(4 + ROYAL_MUSIC_TRACKS.length - 1);
    expect(SACRED_RINGTONE_CATALOG.length).toBe(33);
    expect(SACRED_RINGTONE_CATALOG.some((t) => t.id === 'gayatri_mantra_mp3')).toBe(false);
    expect(SACRED_RINGTONE_CATALOG.some((t) => t.id === 'wed_canon_piano')).toBe(false);
    expect(RINGTONE_CATEGORIES.map((c) => c.id)).toEqual([
      'all',
      'temple_mantra',
      'lofi_phone',
      'piano_peace',
      'festive',
    ]);
  });

  it('backs every built-in audio track with a real non-empty bundled file in public/audio', () => {
    const publicDir = path.resolve(process.cwd(), 'public');
    const audioItems = SACRED_RINGTONE_CATALOG.filter((item) => item.audioPath);
    expect(audioItems.length).toBe(30);

    for (const item of audioItems) {
      const relPath = (item.audioPath || '').replace(/^\.\//, '');
      const absPath = path.join(publicDir, relPath);
      expect(fs.existsSync(absPath), `Missing audio asset: ${absPath}`).toBe(true);
      const stat = fs.statSync(absPath);
      expect(stat.size).toBeGreaterThan(50_000);
    }
  });

  it('maintains pure Odia/Hindi/English localization and explicit copyright-free labels', () => {
    const devanagariRegex = /[\u0900-\u0963\u0966-\u097F]/;
    const odiaRegex = /[\u0B00-\u0B7F]/;

    for (const item of SACRED_RINGTONE_CATALOG) {
      expect(item.name.or).not.toMatch(devanagariRegex);
      expect(item.name.or).not.toContain('ଶାହୀ');
      expect(item.moodTag.or).not.toMatch(devanagariRegex);
      expect(item.moodTag.or).not.toContain('ଶାହୀ');
      expect(item.copyrightBadge.or).not.toMatch(devanagariRegex);
      expect(item.copyrightBadge.or).not.toContain('ଶାହୀ');

      expect(item.name.hi).not.toMatch(odiaRegex);
      expect(item.moodTag.hi).not.toMatch(odiaRegex);
      expect(item.copyrightBadge.hi).not.toMatch(odiaRegex);

      expect(item.copyrightBadge.en.toLowerCase()).toMatch(/cc0|zero claim|zero copyright/);
    }
  });

  it('persists and clamps active ringtone settings cleanly', () => {
    expect(getBellRingtoneSettings()).toEqual(DEFAULT_BELL_SETTINGS);

    saveBellRingtoneSettings({
      activeToneId: 'rom_lofi_sweetheart',
      clipDurationSec: 15,
      startOffsetSec: 22,
      playQuickChimeOnOpen: false,
    });

    const loaded = getBellRingtoneSettings();
    expect(loaded.activeToneId).toBe('rom_lofi_sweetheart');
    expect(loaded.clipDurationSec).toBe(15);
    expect(loaded.startOffsetSec).toBe(22);
    expect(loaded.playQuickChimeOnOpen).toBe(false);
    expect(getRingtoneById(loaded.activeToneId).audioPath).toContain('rom_lofi_sweetheart.mp3');
  });

  it('encodes PCM WAV ringtone buffers with valid RIFF/WAVE header', async () => {
    const frames = 2205;
    const left = new Float32Array(frames);
    const right = new Float32Array(frames);
    for (let i = 0; i < frames; i++) {
      const sample = Math.sin((2 * Math.PI * 432 * i) / 44100) * 0.5;
      left[i] = sample;
      right[i] = sample;
    }
    const mockBuffer = {
      numberOfChannels: 2,
      sampleRate: 44100,
      length: frames,
      getChannelData: (ch: number) => (ch === 0 ? left : right),
    } as unknown as AudioBuffer;

    const wavBlob = encodeAudioBufferToWavBlob(mockBuffer);
    expect(wavBlob.type).toBe('audio/wav');
    expect(wavBlob.size).toBe(44 + frames * 4);

    const bytes = new Uint8Array(await wavBlob.arrayBuffer());
    const riff = String.fromCharCode(bytes[0], bytes[1], bytes[2], bytes[3]);
    const wave = String.fromCharCode(bytes[8], bytes[9], bytes[10], bytes[11]);
    expect(riff).toBe('RIFF');
    expect(wave).toBe('WAVE');
  });

  it('renders SacredBellRingtoneModal safely in SSR node environment without document errors', () => {
    const closedHtml = renderToString(
      <I18nProvider>
        <SacredBellRingtoneModal open={false} onClose={() => {}} />
      </I18nProvider>
    );
    expect(closedHtml).toBe('');

    const openHtml = renderToString(
      <I18nProvider>
        <SacredBellRingtoneModal open={true} onClose={() => {}} />
      </I18nProvider>
    );
    expect(typeof openHtml).toBe('string');

    const modalSource = fs.readFileSync(
      path.resolve(process.cwd(), 'src/components/common/SacredBellRingtoneModal.tsx'),
      'utf8'
    );
    expect(modalSource).not.toContain('ringtone-download-');
    expect(modalSource).not.toContain('ringtone-share-');
  });
});
