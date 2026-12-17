import React from 'react';
import fs from 'node:fs';
import path from 'node:path';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { renderToStaticMarkup } from 'react-dom/server';
import { I18nProvider } from '../localization/i18n';
import {
  VIVAH_INVITE_KEY,
  addDays,
  applyStart,
  cleanInvite,
  dateWords,
  dearLine,
  emptyInvite,
  familyLines,
  guestLine,
  loadInvite,
  missingFor,
  ritualDate,
  ritualTime,
  saveInvite,
  venueMapUrl,
  MAX_GUESTS,
} from '../core/wedding/vivahInvite';
import { VIVAH_LOOKS, firstLookFor, looksFor, lookOf } from '../core/wedding/vivahLooks';
import { vivahMuhurtaOn } from '../core/wedding/vivahExport';
import { OPEN_VIVAH_STUDIO_EVENT, openVivahStudio, takeVivahStudioStart } from '../core/ui/vivahStudio';
import { VivahInviteStudio } from '../components/wedding/VivahInviteStudio';
import { SEVA_GROUPS } from '../components/layout/SevaMenu';
import { BACKUP_KEYS } from '../core/backup/backupData';

vi.mock('../components/ui/DetailScreen', () => ({
  DetailScreen: (p: { testId: string; children: React.ReactNode; footer?: React.ReactNode }) => (
    <div data-testid={p.testId}>
      {p.children}
      {p.footer}
    </div>
  ),
}));

function memoryStorage() {
  const m = new Map<string, string>();
  return {
    getItem: (k: string) => (m.has(k) ? (m.get(k) as string) : null),
    setItem: (k: string, v: string) => void m.set(k, String(v)),
    removeItem: (k: string) => void m.delete(k),
    clear: () => m.clear(),
    key: (i: number) => Array.from(m.keys())[i] ?? null,
    get length() {
      return m.size;
    },
  };
}

const read = (rel: string) => fs.readFileSync(path.resolve(__dirname, '..', rel), 'utf8').replace(/\r\n/g, '\n');

describe('Wedding invitation: the saved invitation', () => {
  beforeEach(() => vi.stubGlobal('localStorage', memoryStorage()));
  afterEach(() => vi.unstubAllGlobals());

  it('starts blank: no made-up couple, date, place or guest', () => {
    const inv = emptyInvite('hi');
    expect(inv.groom).toBe('');
    expect(inv.bride).toBe('');
    expect(inv.date).toBe('');
    expect(inv.venue).toBe('');
    expect(inv.guests).toEqual([]);
    expect(missingFor(inv, 2)).toEqual(['groom', 'bride', 'date', 'venue']);
    expect(missingFor(inv, 1)).toEqual(['groom', 'bride']);
  });

  it('cleans what it reads back: bad dates, bad times, unknown looks and too many guests', () => {
    const raw = {
      ...emptyInvite('en'),
      groom: 'Rahul',
      date: '2026-13-40',
      lagna: '25:99',
      look: 'not-a-look',
      guests: Array.from({ length: MAX_GUESTS + 50 }, (_, i) => `Guest ${i}`),
    };
    const inv = cleanInvite(raw, 'en');
    expect(inv.groom).toBe('Rahul');
    expect(inv.date).toBe('');
    expect(inv.lagna).toBe('');
    expect(VIVAH_LOOKS.map((l) => l.id)).toContain(inv.look);
    expect(inv.guests.length).toBe(MAX_GUESTS);
    expect(cleanInvite('garbage', 'or').groom).toBe('');
  });

  it('keeps the draft on the phone and reads it back', () => {
    const inv = { ...emptyInvite('hi'), groom: 'राहुल', bride: 'प्रिया', date: '2026-12-02', venue: 'शिव मंडप' };
    saveInvite(inv);
    expect(localStorage.getItem(VIVAH_INVITE_KEY)).toBeTruthy();
    const back = loadInvite('hi');
    expect(back.groom).toBe('राहुल');
    expect(back.date).toBe('2026-12-02');
    expect(missingFor(back, 2)).toEqual([]);
    expect(BACKUP_KEYS).toContain(VIVAH_INVITE_KEY);
  });

  it('a start from Milan or the Calendar fills the names or the day, never more', () => {
    const inv = { ...emptyInvite('en'), groom: 'A', bride: 'B', date: '2026-11-21', lagna: '19:30' };
    const named = applyStart(inv, { groom: 'Rahul', bride: 'Priya' });
    expect(named.groom).toBe('Rahul');
    expect(named.bride).toBe('Priya');
    const day = applyStart(emptyInvite('en'), { date: '2026-12-02' });
    expect(day.date).toBe('2026-12-02');
    expect(day.lagna).toBe('');
    expect(applyStart(inv, null)).toBe(inv);
    expect(applyStart(inv, { date: 'tomorrow' }).date).toBe('2026-11-21');
  });

  it('works out ceremony days from the wedding date and puts the Pheras at the Lagna', () => {
    const inv = { ...emptyInvite('en'), date: '2026-12-02', lagna: '21:15' };
    const haldi = inv.rituals.find((r) => r.id === 'haldi')!;
    const phere = inv.rituals.find((r) => r.id === 'phere')!;
    expect(ritualDate(inv, haldi) < inv.date).toBe(true);
    expect(ritualDate(inv, phere)).toBe('2026-12-02');
    expect(ritualTime(inv, phere)).toBe('21:15');
    expect(addDays('2026-12-31', 1)).toBe('2027-01-01');
  });

  it('names every guest, in each language', () => {
    expect(guestLine('Sharma family', 'en')).toContain('Sharma family');
    expect(dearLine('शर्मा परिवार', 'hi')).toContain('शर्मा परिवार');
    expect(dateWords('2026-12-02', 'en')!.weekday).toBe('Wednesday');
    expect(dateWords('2026-12-02', 'hi')!.long).toMatch(/२/);
    expect(familyLines('Dada ji\n\n  Nani ji \n')).toEqual(['Dada ji', 'Nani ji']);
  });

  it('builds the map link only from what the family typed', () => {
    const inv = { ...emptyInvite('en'), venue: 'Shiv Mandap', address: 'Sector 5, Bhubaneswar' };
    const url = venueMapUrl(inv);
    expect(url.startsWith('https://maps.google.com/?q=')).toBe(true);
    expect(decodeURIComponent(url)).toContain('Shiv Mandap');
  });
});

describe('Wedding invitation: looks', () => {
  it('has 6 looks in 3 drawn frames, and the state’s own look comes first', () => {
    expect(VIVAH_LOOKS.length).toBe(6);
    expect(new Set(VIVAH_LOOKS.map((l) => l.frame))).toEqual(new Set(['jharokha', 'floral', 'temple']));
    expect(firstLookFor('Odisha')).toBe('pattachitra');
    expect(firstLookFor('Tamil Nadu')).toBe('mandir');
    expect(looksFor('Delhi').length).toBe(6);
    expect(lookOf('pattachitra').tower).toBe('deula');
    expect(lookOf('mandir').tower).toBe('gopuram');
  });
});

describe('Wedding invitation: the day check', () => {
  it('finds a wedding window on a published New Delhi wedding day and none in Chaturmas', () => {
    // 2 Dec 2026 is on the published New Delhi list (samskaraMuhurta.test.ts); August is Chaturmas.
    const good = vivahMuhurtaOn('2026-12-02', 28.6139, 77.209);
    expect(good).not.toBeNull();
    expect(good!.from).toMatch(/^\d{2}:\d{2}$/);
    expect(vivahMuhurtaOn('2026-08-10', 28.6139, 77.209)).toBeNull();
  });
});

describe('Wedding invitation: where it opens', () => {
  beforeEach(() => vi.stubGlobal('localStorage', memoryStorage()));
  afterEach(() => vi.unstubAllGlobals());

  it('has a Services tile', () => {
    const tiles = SEVA_GROUPS.flatMap((g) => g.items);
    expect(tiles.some((t) => t.action === 'vivah' && t.icon === 'vivah')).toBe(true);
  });

  it('the open event carries the start once', () => {
    const fired: string[] = [];
    vi.stubGlobal('window', {
      dispatchEvent: (e: Event) => {
        fired.push(e.type);
        return true;
      },
    });
    vi.stubGlobal('CustomEvent', class extends Event {});
    openVivahStudio({ groom: 'Rahul' });
    expect(fired).toEqual([OPEN_VIVAH_STUDIO_EVENT]);
    expect(takeVivahStudioStart()?.groom).toBe('Rahul');
    expect(takeVivahStudioStart()).toBeNull();
  });

  it('Calendar wedding days, Milan and Greetings open the new maker; the old studio is gone', () => {
    expect(read('components/calendar/CalendarMuhurtaScreen.tsx')).toContain('muhurta-make-invite');
    const milan = read('components/milan/MilanMatchView.tsx');
    expect(milan).toContain('openVivahStudio');
    expect(milan).not.toContain('WeddingInviteStudioModal');
    expect(fs.existsSync(path.resolve(__dirname, '../components/milan/WeddingInviteStudioModal.tsx'))).toBe(false);
    expect(read('components/studio/StatusStudio.tsx')).toContain('poster-open-vivah-studio');
    expect(read('App.tsx')).toContain('OPEN_VIVAH_STUDIO_EVENT');
  });

  for (const lang of ['or', 'hi', 'en'] as const) {
    it(`draws the first step in ${lang} with nothing filled in for the user`, () => {
      localStorage.setItem('divyajyoti_lang', lang);
      const html = renderToStaticMarkup(
        <I18nProvider>
          <VivahInviteStudio onClose={() => undefined} />
        </I18nProvider>
      );
      expect(html).toContain('data-testid="vivah-studio"');
      expect(html).toContain('data-testid="vivah-step-who"');
      expect(html).toContain('data-testid="vivah-groom"');
      expect(html).toContain('data-testid="vivah-preview"');
      expect(html).toMatch(/data-testid="vivah-next"[^>]*disabled/);
      expect(html).not.toMatch(/₹|100%|certified|authentic/i);
    });
  }

  it('no screen text claims a price or a guarantee', () => {
    for (const rel of ['components/wedding/VivahInviteStudio.tsx', 'core/wedding/vivahInvite.ts', 'core/wedding/vivahArt.ts']) {
      const src = read(rel);
      expect(src, rel).not.toMatch(/₹|100%|certified|copyright-free/i);
    }
  });
});
