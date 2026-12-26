import { describe, it, expect } from 'vitest';
import fs from 'fs';
import path from 'path';
import { calculateOdiaCalendarDay } from '../core/panjika/odia_calendar_engine';
import { buildPosterContent, defaultBlessingOf, topLineOf } from '../core/social/posterContent';
import type { StatusCardInput } from '../core/social/statusCardRenderer';

// Shubh Sandesh audit, 26 Dec 2026 (report docs/cloud/audit-shubh-sandesh.md)

const src = (p: string) => fs.readFileSync(path.resolve(__dirname, '..', p), 'utf8').replace(/\r\n/g, '\n');
const day = calculateOdiaCalendarDay(new Date(2026, 2, 23), 28.6139, 77.209, 'drik_all_india', 'Delhi');
const card = (x: Partial<StatusCardInput>) =>
  buildPosterContent({ occasion: 'festival', posterTheme: 'palace_jharokha', dayInfo: day, cityLabel: 'Delhi', stateLabel: 'Delhi', language: 'en', ...x } as StatusCardInput);

describe('Shubh Sandesh audit', () => {
  it('1. A solemn day has no joyful line, blessing or "warm wishes"', () => {
    for (const lang of ['or', 'hi', 'en'] as const) {
      const quiet = topLineOf('festival', 'Shaheed Diwas (Martyrs Day)', lang);
      expect(quiet).not.toBe(topLineOf('festival', 'Diwali', lang));
      expect(quiet).not.toMatch(/Ganesh|गणेश|ଗଣେଶ/);
      expect(defaultBlessingOf('festival', 'Shaheed Diwas (Martyrs Day)', lang)).not.toBe(defaultBlessingOf('festival', 'Diwali', lang));
    }
    const c = card({ festivalNameEn: 'Shaheed Diwas (Martyrs Day)', customGreetingTitle: 'Shaheed Diwas', customSenderName: 'Sharma family' });
    expect(c.sender.kicker).toBe('With respect');
    expect(JSON.stringify(c)).not.toMatch(/Warm wishes|Happy/);
  });

  it('2. Christmas, Gurpurab and the national days do not open with "Shri Ganeshaya Namah"', () => {
    for (const f of ['Christmas', 'Guru Nanak Jayanti', 'Republic Day', 'Independence Day']) {
      expect(topLineOf('festival', f, 'hi'), f).not.toMatch(/गणेश/);
    }
  });

  it('3. Time and place of an invitation reach the photo and the four story videos', () => {
    const c = card({ occasion: 'griha_pravesh', eventTimeStr: '10:30 AM', eventVenue: 'Lingaraj Nagar, Bhubaneswar' });
    expect(c.eventLine).toContain('10:30 AM');
    expect(c.eventLine).toContain('Lingaraj Nagar');
    const plus = src('core/social/posterLayoutsPlus.ts');
    expect(plus.slice(plus.indexOf('function drawFamily'), plus.indexOf('function drawShop'))).toContain('metaLine(c)');
    // once in the words, then in each of the four videos
    expect((src('core/social/videoScenes.ts').match(/w\.event/g) || []).length).toBeGreaterThanOrEqual(8);
  });

  it('4. A new occasion takes nothing of the people of the last card', () => {
    const s = src('components/studio/StatusStudio.tsx');
    const forget = s.slice(s.indexOf('const forgetPeople'), s.indexOf('const handleSelectOccasion'));
    for (const f of ['setRecipientName', 'setRecipientPhotoDataUrl', 'setPartnerOneName', 'setPartnerTwoName', 'setEventHashtag', 'setEventTimeStr', 'setEventVenue', 'setEventDateStr']) {
      expect(forget, f).toContain(`${f}(`);
    }
    expect((s.match(/forgetPeople\(\)/g) || []).length).toBe(3);
  });

  it('5. Nothing fails in silence: sending, saving, the video and a photo that does not open', () => {
    const s = src('components/studio/StatusStudio.tsx');
    expect(s).not.toMatch(/'unsupported'\) return;/);
    expect((s.match(/setStatusFeedback\(notMadeMsg\(\)\)/g) || []).length).toBeGreaterThanOrEqual(6);
    expect(s).not.toContain('ignore invalid file');
    expect(s).not.toContain('rawUrl.slice(');
  });

  it('6. A ready card or a design does not overwrite the size the user chose', () => {
    const s = src('components/studio/StatusStudio.tsx');
    expect(s).not.toMatch(/setPosterShape\('(post|status)'\)/);
  });
});
