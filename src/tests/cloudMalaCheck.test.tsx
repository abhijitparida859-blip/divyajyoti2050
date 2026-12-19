// Cloud check of the Mala page (19 Dec 2026, CLOUD_KAAM.md task 1): the counting rules and the
// small fixes found while going through every feature.
import React from 'react';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { beforeEach, describe, expect, it } from 'vitest';
import { renderToStaticMarkup } from 'react-dom/server';
import {
  addJapaToVows,
  loadMantraJapaToday,
  malasEarned,
  recordMantraJapaToday,
  vowTakesJapa,
} from '../core/japa/japaCount';
import type { AnushthanaVow } from '../core/japa/anushthanaEngine';
import { computeJapaStreakDays } from '../core/japa/anushthanaEngine';
import { I18nProvider } from '../localization/i18n';
import { ViralJapaCardModal } from '../components/mala/ViralJapaCardModal';

const read = (p: string) => readFileSync(resolve(__dirname, '..', p), 'utf8').replace(/\r\n/g, '\n');

class MemoryStorage {
  private m = new Map<string, string>();
  getItem(k: string) {
    return this.m.has(k) ? (this.m.get(k) as string) : null;
  }
  setItem(k: string, v: string) {
    this.m.set(k, String(v));
  }
  removeItem(k: string) {
    this.m.delete(k);
  }
  clear() {
    this.m.clear();
  }
}

const vow = (over: Partial<AnushthanaVow>): AnushthanaVow => ({
  id: 'v1',
  title: 't',
  mantraId: 'graha-shani',
  mantraName: 'Shani',
  targetDays: 11,
  targetChants: 1188,
  completedChants: 0,
  startDateKey: '2026-12-19',
  daysLogged: [],
  kind: 'navagraha',
  ...over,
});

describe('Mala cloud check (CLOUD_KAAM task 1)', () => {
  beforeEach(() => {
    (globalThis as unknown as { localStorage: MemoryStorage }).localStorage = new MemoryStorage();
  });

  it('108 taps make exactly one mala; a 1008 round gives one mala every 108; small targets none', () => {
    const run = (target: number) => {
      let malas = 0;
      for (let bead = 1; bead <= target; bead++) malas += malasEarned(bead, target);
      return malas;
    };
    expect(run(108)).toBe(1);
    expect(run(1008)).toBe(9);
    for (const t of [11, 21, 27, 54]) expect(run(t)).toBe(0);
    // stopping a 1008 round at 500 keeps the 4 full malas already done
    let partial = 0;
    for (let bead = 1; bead <= 500; bead++) partial += malasEarned(bead, 1008);
    expect(partial).toBe(4);
  });

  it('a finished vow takes no more japa; a graha vow takes only its own mantra', () => {
    const done = vow({ completedChants: 1188, daysLogged: Array.from({ length: 11 }, (_, i) => `d${i}`) });
    expect(vowTakesJapa(done, 'graha-shani')).toBe(false);
    const running = vow({ completedChants: 10, daysLogged: ['2026-12-18'] });
    expect(vowTakesJapa(running, 'graha-shani')).toBe(true);
    expect(vowTakesJapa(running, 'suktam-gayatri')).toBe(false);
    expect(vowTakesJapa(vow({ kind: 'mandala', mantraId: 'x' }), 'suktam-gayatri')).toBe(true);

    const r = addJapaToVows([done, running], 'graha-shani', '2026-12-19');
    expect(r.changed).toBe(true);
    expect(r.vows[0]).toBe(done);
    expect(r.vows[1].completedChants).toBe(11);
    expect(r.vows[1].daysLogged).toEqual(['2026-12-18', '2026-12-19']);
    // the same day is logged once
    const again = addJapaToVows(r.vows, 'graha-shani', '2026-12-19');
    expect(again.vows[1].daysLogged).toEqual(['2026-12-18', '2026-12-19']);
    expect(addJapaToVows([done], 'graha-shani', '2026-12-19').changed).toBe(false);
  });

  it("today's count of each mantra is kept apart and starts again on a new day", () => {
    expect(loadMantraJapaToday('a', '2026-12-19')).toBe(0);
    recordMantraJapaToday('a', '2026-12-19');
    recordMantraJapaToday('a', '2026-12-19');
    recordMantraJapaToday('b', '2026-12-19');
    expect(loadMantraJapaToday('a', '2026-12-19')).toBe(2);
    expect(loadMantraJapaToday('b', '2026-12-19')).toBe(1);
    expect(loadMantraJapaToday('a', '2026-12-20')).toBe(0);
    recordMantraJapaToday('a', '2026-12-20');
    expect(loadMantraJapaToday('a', '2026-12-20')).toBe(1);
    expect(loadMantraJapaToday('b', '2026-12-19')).toBe(0);
  });

  it('a missed day ends the streak', () => {
    const ref = new Date(2026, 11, 19, 10, 0);
    expect(computeJapaStreakDays({ '2026-12-19': 5, '2026-12-18': 3, '2026-12-17': 1 }, ref)).toBe(3);
    expect(computeJapaStreakDays({ '2026-12-19': 5, '2026-12-17': 1 }, ref)).toBe(1);
    // nothing yet today: yesterday's run still counts
    expect(computeJapaStreakDays({ '2026-12-18': 3, '2026-12-17': 1 }, ref)).toBe(2);
    expect(computeJapaStreakDays({ '2026-12-17': 1 }, ref)).toBe(0);
  });

  it('a count right after midnight goes to the new day, also in the today total', () => {
    const src = read('components/mala/DigitalMala108.tsx');
    const adv = src.slice(src.indexOf('const advanceOneBead'), src.indexOf('// Keyboard Spacebar'));
    expect(adv).toContain('const dateK = formatLocalDateKey();');
    expect(adv.indexOf('const dateK')).toBeLessThan(adv.indexOf('const nextToday'));
    expect(adv).toContain('persistStats(nextLifetime, nextMalas, nextToday, dateK)');
    expect(adv).toContain('malasEarned(nextBead, target)');
    expect(adv).toContain('addJapaToVows(');
    expect(src).not.toContain('todayStorageKey');
    expect(src).toMatch(/computeJapaStreakDays\(dailyHistory\), \[dailyHistory, todayDateKey\]/);
  });

  it('certificate and card get the true count of the mantra, never the target', () => {
    const src = read('components/mala/DigitalMala108.tsx');
    expect(src).toContain('sessionTarget={mantraToday}');
    expect(src).not.toContain('Math.max(beadCount, japaTarget)');
    expect(src).toContain('verifiedChants={certModalVow ? certModalVow.completedChants : mantraToday}');
    const cert = read('components/mala/JapaCertificateModal.tsx');
    expect(cert).not.toMatch(/Certified|Verified|प्रमाणित|ପ୍ରମାଣିତ/);
    const card = read('components/mala/ViralJapaCardModal.tsx');
    expect(card).not.toMatch(/१०८ मंत्र जप संकल्प पूर्ण|Completed Today’s 108|Sacred Chants Completed/);
  });

  it('the card cannot be sent when nothing of the mantra was counted today', () => {
    const props = {
      open: true,
      onClose: () => {},
      mantraName: 'Gayatri',
      mantraTextOriginal: 'ॐ',
      devataName: 'Savitr',
      todayChants: 0,
      totalLifetimeChants: 0,
      streakDays: 0,
      cityLabel: 'Puri',
      tithiLabel: 't',
      nakshatraLabel: 'n',
      dateLabel: '2026-12-19',
    };
    // the modal portals to document.body, which a server render does not have: check the source
    const src = read('components/mala/ViralJapaCardModal.tsx');
    expect(src).toContain('const nothingYet = sessionTarget <= 0;');
    expect(src).toContain('disabled={busy || !dataUrl || nothingYet}');
    expect(src).toContain('disabled={!dataUrl || nothingYet}');
    expect(src).toContain('japa-card-nothing-yet');
    expect(renderToStaticMarkup(<I18nProvider><ViralJapaCardModal {...props} sessionTarget={0} /></I18nProvider>)).toBe('');
  });

  it('bead click and bell are remembered; tanpura and hum never start by themselves', () => {
    const src = read('components/mala/DigitalMala108.tsx');
    expect(src).toContain("const MALA_SOUND_KEY = 'divyajyoti_mala_sounds_v1';");
    expect(src).toMatch(/useState<boolean>\(\(\) => readStr\(MALA_SOUND_KEY\)\.includes\('click'\)\)/);
    expect(src).toContain('const [omDroneOn, setOmDroneOn] = useState<boolean>(false);');
    expect(src).toContain('const [bowl432On, setBowl432On] = useState<boolean>(false);');
  });

  it('small controls of the reader, sounds and eyes-closed screen are at least 44 px high', () => {
    const src = read('components/mala/DigitalMala108.tsx');
    const reader = src.slice(src.indexOf('const secReader'), src.indexOf('const secViniyoga'));
    const sound = src.slice(src.indexOf('const secSound'), src.indexOf('const secPacer'));
    for (const part of [reader, sound]) {
      const buttons = part.split('<button').slice(1).map(b => b.slice(0, b.indexOf('</button>')));
      expect(buttons.length).toBeGreaterThan(0);
      for (const b of buttons) expect(b).toMatch(/min-h-\[2\.75rem\]/);
    }
    expect(reader).toMatch(/<select[\s\S]*?min-h-\[2\.75rem\]/);
    const eyes = src.slice(src.indexOf('mala-eyes-closed-overlay'), src.indexOf('Personal Mic / Audio'));
    expect(eyes).toContain('inline-flex min-h-[2.75rem] items-center gap-1 px-3 py-1.5 rounded-full');
    expect(read('components/mala/ViralJapaCardModal.tsx')).not.toContain('min-h-[2.25rem]');
  });
});

describe('Mala cloud check: every mantra opens in three languages', () => {
  it('each mantra of the library has its name, deity and every verse meaning in or / hi / en', async () => {
    const { MANTRA_LIBRARY, getMantraById, MANTRA_CATEGORY_ORDER, getMantrasByCategory } = await import('../core/japa/mantra_library');
    const missing: string[] = [];
    for (const m of MANTRA_LIBRARY) {
      expect(getMantraById(m.id)?.id).toBe(m.id);
      for (const k of ['or', 'hi', 'en'] as const) {
        if (!m.name[k]?.trim()) missing.push(`${m.id} name.${k}`);
        if (!m.devata[k]?.trim()) missing.push(`${m.id} devata.${k}`);
      }
      for (const v of m.verses ?? []) {
        if (!v.meaningOr?.trim() || !v.meaningHi?.trim() || !v.meaningEn?.trim()) missing.push(`${m.id} verse ${v.verseNumber}`);
        if (!v.sanskrit?.trim()) missing.push(`${m.id} verse ${v.verseNumber} text`);
      }
    }
    expect(missing).toEqual([]);
    // every mantra sits in one of the category chips
    const inChips = MANTRA_CATEGORY_ORDER.flatMap(c => getMantrasByCategory(c).map(m => m.id));
    expect(new Set(inChips)).toEqual(new Set(MANTRA_LIBRARY.map(m => m.id)));
  });
});

describe('Mala: local review of the cloud check (20 Dec 2026)', () => {
  it('writes each count to the history once, outside the state updater', () => {
    const page = readFileSync(resolve(__dirname, '../components/mala/DigitalMala108.tsx'), 'utf8');
    expect(page).toContain('setDailyHistory(recordDailyJapaHistory(1, dateK));');
    expect(page).not.toMatch(/setDailyHistory\(\(\) =>/);
  });

  it('the card never says 108 chants or a mala are complete on its own', () => {
    const card = readFileSync(resolve(__dirname, '../components/mala/ViralJapaCardModal.tsx'), 'utf8');
    expect(card).not.toContain('१०८ जप सम्पूर्ण');
    expect(card).not.toContain('MALA COMPLETE');
  });
});

describe('Mala: edit your own mantra (added on the owner Abhi’s yes, 19 Dec 2026)', () => {
  it('an edit keeps the id, place and date and changes only the text', async () => {
    const { replaceCustomGuruMantra } = await import('../core/japa/anushthanaEngine');
    const a = { id: 'custom-guru-1', name: 'A', devata: 'x', sanskrit: 'om a', meaning: '', targetCount: 108, createdAt: 1 };
    const b = { id: 'custom-guru-2', name: 'B', devata: '', sanskrit: 'om b', meaning: '', targetCount: 108, createdAt: 2 };
    const next = replaceCustomGuruMantra([a, b], { ...b, name: 'B2', sanskrit: 'om b2', createdAt: 99 });
    expect(next.map(x => x.id)).toEqual(['custom-guru-1', 'custom-guru-2']);
    expect(next[1]).toMatchObject({ name: 'B2', sanskrit: 'om b2', createdAt: 2 });
    expect(next[0]).toBe(a);
    const unknown = [a];
    expect(replaceCustomGuruMantra(unknown, { ...b, id: 'nope' })).toBe(unknown);
  });

  it('each own mantra has an edit button, the form fills and saves without a new entry or ad', async () => {
    const { AnushthanaPanel } = await import('../components/mala/AnushthanaPanel');
    const html = renderToStaticMarkup(
      <I18nProvider>
        <AnushthanaPanel
          activeMantraId="custom-guru-1"
          activeMantraName="A"
          vows={[]}
          customMantras={[{ id: 'custom-guru-1', name: 'A', devata: '', sanskrit: 'om a', meaning: '', targetCount: 108, createdAt: 1 }]}
          streakDays={0}
          onStartVow={() => {}}
          onDeleteVow={() => {}}
          onSelectMantra={() => {}}
          onAddCustomMantra={() => {}}
          onDeleteCustomMantra={() => {}}
          onUpdateCustomMantra={() => {}}
          onOpenCertificate={() => {}}
          part="own"
        />
      </I18nProvider>,
    );
    expect(html).toContain('edit-custom-mantra-custom-guru-1');
    const src = read('components/mala/AnushthanaPanel.tsx');
    const save = src.slice(src.indexOf('const handleSaveCustomMantra'), src.indexOf('const createCustom'));
    expect(save).toContain('onUpdateCustomMantra({');
    expect(save).not.toContain('requireSadhanaPass');
    for (const w of ["'Save changes'", "'बदलाव सहेजें'", "'ବଦଳ ସଞ୍ଚୟ କରନ୍ତୁ'", "'Edit mantra'", "'मंत्र बदलें'", "'ମନ୍ତ୍ର ବଦଳାନ୍ତୁ'"]) expect(src).toContain(w);
    expect(read('components/mala/DigitalMala108.tsx')).toContain('replaceCustomGuruMantra(customMantras, rec)');
  });
});
