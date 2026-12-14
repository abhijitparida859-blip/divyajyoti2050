import fs from 'node:fs';
import path from 'node:path';
import React from 'react';
import { renderToStaticMarkup, renderToString } from 'react-dom/server';
import { afterEach, describe, expect, it } from 'vitest';
import { I18nProvider } from '../localization/i18n';
import { ORIGINAL_TRACK_DEFS, buildOriginalScore, parseMelody } from '../core/audio/originalMusicScore';
import { renderOriginalTrack } from '../core/audio/originalMusicSynth';
import { RINGTONE_TUNE_DEFS } from '../core/audio/ringtoneTunes';
import {
  DEFAULT_BELL_SETTINGS,
  RINGTONE_MADE_BY,
  SACRED_RINGTONE_CATALOG,
  encodeAudioBufferToWavBlob,
  getBellRingtoneSettings,
  notificationSoundLengthMs,
  playQuickHeaderBellChime,
  saveBellRingtoneSettings,
  startRingtonePreview,
  stopRingtonePreview,
} from '../core/audio/sacredRingtoneEngine';
import { BellRingtoneStudioBody, SacredBellRingtoneModal } from '../components/common/SacredBellRingtoneModal';

const ODIA = /[଀-୿]/;
const DEVANAGARI = /[ऀ-ॣ०-ॿ]/;
const mod12 = (n: number) => ((n % 12) + 12) % 12;
/** Words that would promise something the app cannot back up. */
const CLAIMS = /cc0|copyright|public domain|zero claim|solfeggio|healing|\bhz\b|कॉपीराइट|हीलिंग|ପବ୍ଲିକ୍|କପିରାଇଟ୍|ହିଲିଂ|100%|୧୦୦%/i;

function storage(): Storage {
  const gs = globalThis as unknown as { localStorage?: Storage };
  if (!gs.localStorage) {
    const m = new Map<string, string>();
    gs.localStorage = {
      getItem: (k: string) => (m.has(k) ? (m.get(k) as string) : null),
      setItem: (k: string, v: string) => {
        m.set(k, String(v));
      },
      removeItem: (k: string) => {
        m.delete(k);
      },
      clear: () => m.clear(),
      key: (i: number) => Array.from(m.keys())[i] ?? null,
      get length() {
        return m.size;
      },
    };
  }
  return gs.localStorage;
}

function renderBody(lang: 'or' | 'hi' | 'en'): string {
  storage().setItem('divyajyoti_lang', lang);
  return renderToStaticMarkup(
    <I18nProvider>
      <BellRingtoneStudioBody />
    </I18nProvider>
  );
}
const text = (html: string) => html.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ');

describe('Notification sound (Settings) — short sounds the app makes itself', () => {
  afterEach(() => {
    saveBellRingtoneSettings(DEFAULT_BELL_SETTINGS);
  });

  it('offers only short notification sounds: bells struck by the app, no music, no files', () => {
    expect(SACRED_RINGTONE_CATALOG.map((t) => t.id)).toEqual([
      'temple_bell_432',
      'temple_bell_528',
      'aarti_twin_bell',
      'notify_ding',
      'notify_two_tone',
      'notify_three_tone',
    ]);
    const musicIds = new Set([...RINGTONE_TUNE_DEFS, ...ORIGINAL_TRACK_DEFS].map((d) => d.id));
    for (const t of SACRED_RINGTONE_CATALOG) {
      expect(musicIds.has(t.id), t.id).toBe(false);
      expect(t.strikes.length).toBeGreaterThan(0);
      expect(t.strikes.length).toBeLessThanOrEqual(3);
      // a notification, not a song: the last bell is struck within half a second
      expect((t.strikes.length - 1) * t.gapMs).toBeLessThanOrEqual(500);
      expect(notificationSoundLengthMs(t)).toBeLessThanOrEqual(4000);
      expect(JSON.stringify(t)).not.toMatch(/\.mp3|\.wav|https?:|\.\/audio\//i);
    }
  });

  it('every name and line is in its own script and makes no licence or healing claim', () => {
    const texts = [...SACRED_RINGTONE_CATALOG.flatMap((t) => [t.name, t.moodTag]), RINGTONE_MADE_BY];
    for (const t of texts) {
      expect(ODIA.test(t.or), t.or).toBe(true);
      expect(DEVANAGARI.test(t.hi), t.hi).toBe(true);
      expect(DEVANAGARI.test(t.or) || ODIA.test(t.hi) || ODIA.test(t.en) || DEVANAGARI.test(t.en)).toBe(false);
      for (const s of [t.or, t.hi, t.en]) expect(s).not.toMatch(CLAIMS);
    }
  });

  it('the ringtone tunes are four bars on their raga and repeat every 6–16 seconds', () => {
    for (const def of RINGTONE_TUNE_DEFS) {
      const bars = parseMelody(def.melody);
      expect(bars, def.id).toHaveLength(4);
      for (const bar of bars) {
        expect(bar.reduce((s, n) => s + n.beats, 0)).toBeCloseTo(def.beatsPerBar, 6);
        for (const n of bar) if (n.semi !== null) expect(def.scale, def.id).toContain(mod12(n.semi));
      }
      for (const s of def.tanpura || []) expect(def.scale).toContain(mod12(s));
      for (const chord of def.pad || []) for (const s of chord) expect(def.scale).toContain(mod12(s));
      for (const r of def.bass?.roots || []) expect(def.scale).toContain(mod12(r));
      for (const [, , s] of def.bells?.hits || []) expect(def.scale).toContain(mod12(s));
      const loop = buildOriginalScore(def).loopSec;
      expect(loop).toBeGreaterThan(6);
      expect(loop).toBeLessThan(16);
    }
  });

  it('the ringtone tunes render as clean, even, seamless audio', { timeout: 120_000 }, async () => {
    for (const def of RINGTONE_TUNE_DEFS) {
      const r = await renderOriginalTrack(def);
      const n = r.channels[0].length;
      expect(n).toBe(Math.round(r.loopSec * r.sampleRate));
      let peak = 0;
      let sum = 0;
      let bad = 0;
      for (const c of r.channels) {
        for (let i = 0; i < n; i++) {
          const v = c[i];
          if (!Number.isFinite(v)) bad++;
          peak = Math.max(peak, Math.abs(v));
          sum += v * v;
        }
      }
      expect(bad).toBe(0);
      expect(peak).toBeLessThan(0.99);
      const rmsDb = 10 * Math.log10(sum / (2 * n));
      expect(rmsDb, def.id).toBeGreaterThan(-16.5);
      expect(rmsDb, def.id).toBeLessThan(-13.5);
      const win = Math.round(r.sampleRate * 0.25);
      const c0 = r.channels[0];
      for (let w = 0; w + win <= n; w += win) {
        let e = 0;
        for (let i = w; i < w + win; i++) e += c0[i] * c0[i];
        expect(Math.sqrt(e / win), `${def.id} @${(w / r.sampleRate).toFixed(2)}s`).toBeGreaterThan(0.003);
      }
    }
  });

  it('keeps the choice, and moves anyone on music or an own file back to the temple bell', () => {
    expect(getBellRingtoneSettings()).toEqual(DEFAULT_BELL_SETTINGS);
    saveBellRingtoneSettings({ activeToneId: 'notify_two_tone', playQuickChimeOnOpen: false });
    expect(getBellRingtoneSettings()).toEqual({ activeToneId: 'notify_two_tone', playQuickChimeOnOpen: false });
    // Old saved choices: recordings, ringtone tunes, Originals and own files are gone
    for (const old of ['rom_lofi_sweetheart', 'om_sacred_wav', 'dj_ring_bansuri', ORIGINAL_TRACK_DEFS[0].id, 'custom_user_upload']) {
      expect(saveBellRingtoneSettings({ activeToneId: old }).activeToneId).toBe('temple_bell_432');
    }
    // No Web Audio in this test run: nothing throws
    expect(() => playQuickHeaderBellChime()).not.toThrow();
    expect(() => startRingtonePreview('notify_ding')).not.toThrow();
    stopRingtonePreview();
  });

  it('encodes PCM WAV buffers with a valid RIFF/WAVE header', async () => {
    const frames = 2205;
    const left = new Float32Array(frames).map((_, i) => Math.sin((2 * Math.PI * 440 * i) / 44100) * 0.5);
    const mockBuffer = {
      numberOfChannels: 2,
      sampleRate: 44100,
      length: frames,
      getChannelData: () => left,
    } as unknown as AudioBuffer;
    const wavBlob = encodeAudioBufferToWavBlob(mockBuffer);
    expect(wavBlob.type).toBe('audio/wav');
    expect(wavBlob.size).toBe(44 + frames * 4);
    const bytes = new Uint8Array(await wavBlob.arrayBuffer());
    expect(String.fromCharCode(...bytes.slice(0, 4))).toBe('RIFF');
    expect(String.fromCharCode(...bytes.slice(8, 12))).toBe('WAVE');
  });

  it.each([
    ['or', 'ଆପଣ ବାଛିଥିବା ଧ୍ୱନି', 'ମନ୍ଦିରର ପିତ୍ତଳ ଘଣ୍ଟି', 'ଦିବ୍ୟଜ୍ୟୋତି ମୌଳିକ', 'ଛୋଟ ସୂଚନା ଧ୍ୱନି'],
    ['hi', 'आपकी चुनी ध्वनि', 'मंदिर की पीतल घंटी', 'दिव्यज्योति ओरिजिनल', 'छोटी सूचना ध्वनियाँ'],
    ['en', 'Your chosen sound', 'Brass temple bell', 'DivyaJyoti Original', 'short notification sounds'],
  ] as const)('%s: themed sheet with the notification sounds only', (lang, chosen, bell, madeBy, note) => {
    const html = renderBody(lang);
    const t = text(html);
    for (const id of ['ringtone-active-card', 'ring-active-bell-btn', 'ringtone-chime-toggle', 'ringtone-list', 'ringtone-made-note']) {
      expect(html, id).toContain(`data-testid="${id}"`);
    }
    for (const gone of ['ringtone-clip-', 'ringtone-cat-', 'ringtone-custom-section', 'upload-custom-ringtone-btn']) {
      expect(html, gone).not.toContain(`data-testid="${gone}`);
    }
    expect((html.match(/data-testid="ringtone-card-/g) || []).length).toBe(SACRED_RINGTONE_CATALOG.length);
    expect((html.match(/data-testid="ringtone-play-/g) || []).length).toBe(SACRED_RINGTONE_CATALOG.length);
    for (const s of [chosen, bell, madeBy, note]) expect(t).toContain(s);
    expect(t).not.toMatch(CLAIMS);
    expect(t).not.toMatch(/NaN|undefined/);
    expect(html).toMatch(/data-testid="ringtone-set-temple_bell_432" aria-pressed="true"/);
    expect((html.match(/aria-pressed="true"/g) || []).length).toBe(1);
  });

  it('uses the app theme tokens, rem text sizes and 44px taps; closed sheet renders nothing', () => {
    const src = fs.readFileSync(path.resolve(process.cwd(), 'src/components/common/SacredBellRingtoneModal.tsx'), 'utf8');
    expect(src).not.toMatch(/text-\[\d+px\]/);
    expect(src).not.toMatch(/\b(slate|amber|indigo|emerald|rose|cosmic)-\d{2,3}\b/);
    expect(src).toContain('BottomSheet');
    // every button is at least 44px tall (min-h-[2.75rem] / min-h-[3rem]) or a 44px round button (w-11 h-11)
    const buttons = src.match(/<button\b[\s\S]*?className=\{?[`"][^`"]*/g) || [];
    expect(buttons.length).toBe((src.match(/<button\b/g) || []).length);
    expect(buttons.length).toBe(4);
    for (const b of buttons) expect(b, b).toMatch(/min-h-\[(2\.75|3)rem\]|w-11 h-11/);
    const closed = renderToString(
      <I18nProvider>
        <SacredBellRingtoneModal open={false} onClose={() => {}} />
      </I18nProvider>
    );
    expect(closed).toBe('');
  });
});
