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
  CUSTOM_TONE_ID,
  DEFAULT_BELL_SETTINGS,
  RINGTONE_CATEGORIES,
  RINGTONE_MADE_BY,
  SACRED_RINGTONE_CATALOG,
  encodeAudioBufferToWavBlob,
  getBellRingtoneSettings,
  getRingtoneById,
  playQuickHeaderBellChime,
  ringtoneLoopSeconds,
  saveBellRingtoneSettings,
  startRingtonePreview,
  type BellRingtoneSettings,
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

describe('Bell and ringtones (Settings) — only sounds the app makes itself', () => {
  afterEach(() => {
    saveBellRingtoneSettings(DEFAULT_BELL_SETTINGS);
  });

  it('offers 3 bells, 6 short ringtone tunes and the 6 DivyaJyoti Originals — no bundled recordings', () => {
    expect(SACRED_RINGTONE_CATALOG).toHaveLength(15);
    expect(new Set(SACRED_RINGTONE_CATALOG.map((t) => t.id)).size).toBe(15);
    expect(SACRED_RINGTONE_CATALOG.filter((t) => t.category === 'bell').map((t) => t.id)).toEqual([
      'temple_bell_432',
      'temple_bell_528',
      'aarti_twin_bell',
    ]);
    const tunes = SACRED_RINGTONE_CATALOG.filter((t) => t.category === 'tune');
    expect(tunes.map((t) => t.id)).toEqual([...RINGTONE_TUNE_DEFS, ...ORIGINAL_TRACK_DEFS].map((d) => d.id));
    for (const t of SACRED_RINGTONE_CATALOG) {
      // a bell the synthesiser strikes, or a sargam score it plays — never a file path or URL
      expect(t.sourceType === 'synth_bell' ? Boolean(t.synthFreqHz) : Boolean(t.tune)).toBe(true);
      expect(JSON.stringify(t)).not.toMatch(/\.mp3|\.wav|https?:|\.\/audio\//i);
    }
    expect(RINGTONE_CATEGORIES.map((c) => c.id)).toEqual(['all', 'bell', 'tune']);
  });

  it('every name and line is in its own script and makes no licence or healing claim', () => {
    const texts = [
      ...SACRED_RINGTONE_CATALOG.flatMap((t) => [t.name, t.moodTag]),
      ...RINGTONE_CATEGORIES.map((c) => c.label),
      RINGTONE_MADE_BY,
    ];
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
      expect(ringtoneLoopSeconds(getRingtoneById(def.id))).toBe(Math.round(loop));
    }
    expect(ringtoneLoopSeconds(getRingtoneById('temple_bell_432'))).toBeNull();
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

  it('keeps the choice, and moves anyone on a removed recording back to the temple bell', () => {
    expect(getBellRingtoneSettings()).toEqual(DEFAULT_BELL_SETTINGS);
    saveBellRingtoneSettings({ activeToneId: 'dj_ring_bansuri', clipDurationSec: 15, startOffsetSec: 22, playQuickChimeOnOpen: false });
    const s = getBellRingtoneSettings();
    expect(s).toMatchObject({ activeToneId: 'dj_ring_bansuri', clipDurationSec: 15, startOffsetSec: 22, playQuickChimeOnOpen: false });

    // Old saved choices: recorded MP3s, the Om WAV and "full length" are gone
    for (const old of ['rom_lofi_sweetheart', 'om_sacred_wav', 'pce_infinite_peace']) {
      expect(saveBellRingtoneSettings({ activeToneId: old }).activeToneId).toBe('temple_bell_432');
    }
    expect(saveBellRingtoneSettings({ clipDurationSec: 0 as unknown as BellRingtoneSettings['clipDurationSec'] }).clipDurationSec).toBe(30);
    expect(saveBellRingtoneSettings({ startOffsetSec: 500 }).startOffsetSec).toBe(60);
    // Own file: only while its name is known
    expect(saveBellRingtoneSettings({ activeToneId: CUSTOM_TONE_ID, customTrackName: undefined }).activeToneId).toBe('temple_bell_432');
    expect(saveBellRingtoneSettings({ activeToneId: CUSTOM_TONE_ID, customTrackName: 'my.mp3' }).activeToneId).toBe(CUSTOM_TONE_ID);
    // Playing an own file needs the file
    expect(startRingtonePreview(CUSTOM_TONE_ID, {})).toBe(false);
    // The quick chime never throws (no Web Audio in this test run)
    expect(() => playQuickHeaderBellChime()).not.toThrow();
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
    ['or', 'ଆପଣ ବାଛିଥିବା ଧ୍ୱନି', 'ମନ୍ଦିରର ପିତ୍ତଳ ଘଣ୍ଟି', 'ଦିବ୍ୟଜ୍ୟୋତି ମୌଳିକ', 'ସବୁ (୧୫)', '୩୦ ସେକେଣ୍ଡ', 'ଅନ୍ୟ କାହାର ରେକର୍ଡିଂ ନାହିଁ'],
    ['hi', 'आपकी चुनी ध्वनि', 'मंदिर की पीतल घंटी', 'दिव्यज्योति ओरिजिनल', 'सभी (१५)', '३० सेकंड', 'किसी और की रिकॉर्डिंग नहीं'],
    ['en', 'Your chosen sound', 'Brass temple bell', 'DivyaJyoti Original', 'All (15)', '30 sec', 'anyone else’s recording'],
  ] as const)('%s: themed sheet with every sound, honest note and no old claims', (lang, chosen, bell, madeBy, all, clip, note) => {
    const html = renderBody(lang);
    const t = text(html);
    for (const id of [
      'ringtone-active-card',
      'ring-active-bell-btn',
      'ringtone-chime-toggle',
      'ringtone-clip-15',
      'ringtone-clip-30',
      'ringtone-clip-60',
      'ringtone-cat-all',
      'ringtone-cat-bell',
      'ringtone-cat-tune',
      'ringtone-list',
      'ringtone-custom-section',
      'upload-custom-ringtone-btn',
      'ringtone-made-note',
    ]) {
      expect(html, id).toContain(`data-testid="${id}"`);
    }
    expect((html.match(/data-testid="ringtone-card-/g) || []).length).toBe(15);
    expect((html.match(/data-testid="ringtone-play-/g) || []).length).toBe(15);
    for (const s of [chosen, bell, madeBy, all, clip, note]) expect(t).toContain(s);
    expect(t).not.toMatch(CLAIMS);
    expect(t).not.toMatch(/NaN|undefined/);
    // the default bell is the one marked as chosen
    expect(html).toMatch(/data-testid="ringtone-set-temple_bell_432" aria-pressed="true"/);
    expect((html.match(/aria-pressed="true"/g) || []).length).toBe(3); // chosen bell, "All" chip, 30-second length
  });

  it('uses the app theme tokens, rem text sizes and 44px taps; closed sheet renders nothing', () => {
    const src = fs.readFileSync(path.resolve(process.cwd(), 'src/components/common/SacredBellRingtoneModal.tsx'), 'utf8');
    expect(src).not.toMatch(/text-\[\d+px\]/);
    expect(src).not.toMatch(/\b(slate|amber|indigo|emerald|rose|cosmic)-\d{2,3}\b/);
    expect(src).toContain('BottomSheet');
    // every button is at least 44px tall (min-h-[2.75rem] / min-h-[3rem]) or a 44px round button (w-11 h-11)
    const buttons = src.match(/<button\b[\s\S]*?className=\{?[`"][^`"]*/g) || [];
    expect(buttons.length).toBe((src.match(/<button\b/g) || []).length);
    expect(buttons.length).toBeGreaterThan(8);
    for (const b of buttons) expect(b, b).toMatch(/min-h-\[(2\.75|3)rem\]|w-11 h-11/);
    const closed = renderToString(
      <I18nProvider>
        <SacredBellRingtoneModal open={false} onClose={() => {}} />
      </I18nProvider>
    );
    expect(closed).toBe('');
  });
});
