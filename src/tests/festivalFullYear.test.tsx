import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import { requestCalendarScreen, takeCalendarScreen } from '../core/ui/calendarTarget';

const read = (p: string) => readFileSync(resolve(__dirname, '..', p), 'utf8').replace(/\r\n/g, '\n');

describe('Panchang festivals: whole-year button (audit point 4)', () => {
  it('opens the Calendar on its year list of festivals', () => {
    const src = read('components/home/FestivalVratList.tsx');
    expect(src).toContain('data-testid="festivals-full-year"');
    expect(src).toMatch(/requestCalendarScreen\('year'\);\s*\n\s*onNavigate\('calendar'\);/);
    expect(src).toContain("'पूरे साल के पर्व'");
    requestCalendarScreen('year');
    expect(takeCalendarScreen()).toBe('year');
  });
  it('the Calendar shows the year screen it is asked for', () => {
    const cal = read('components/calendar/OdiaCalendarView.tsx');
    expect(cal).toContain("const s = peekCalendarScreen() ?? screenFromUrl();");
    expect(cal).toContain("{screen === 'year' && <CalendarYearScreen");
  });
});
