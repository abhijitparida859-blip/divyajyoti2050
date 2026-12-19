import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import { SEVA_GROUPS } from '../components/layout/SevaMenu';
import { CALENDAR_TARGET_EVENT, requestCalendarScreen, takeCalendarScreen } from '../core/ui/calendarTarget';

const read = (p: string) => readFileSync(resolve(__dirname, '..', p), 'utf8').replace(/\r\n/g, '\n');

describe('Services: Puja guide tile (audit point 3)', () => {
  it('sits in the Sadhana group and opens the Calendar Puja guide', () => {
    const sadhana = SEVA_GROUPS.find((g) => g.id === 'sadhana');
    const tile = sadhana?.items.find((i) => i.icon === 'puja');
    expect(tile?.tab).toBe('calendar');
    expect(tile?.calendarScreen).toBe('puja');
    expect(tile?.label.hi).toBe('पूजा गाइड');
    expect(read('components/layout/BottomNav.tsx')).toContain('if (item.calendarScreen) requestCalendarScreen(item.calendarScreen);');
  });

  it('every tile still has its own id (the tile id is its icon)', () => {
    const ids = SEVA_GROUPS.flatMap((g) => g.items.map((i) => i.icon));
    expect(new Set(ids).size).toBe(ids.length);
  });

  it('a request is taken once, and the Calendar listens while it is already open', () => {
    requestCalendarScreen('puja');
    expect(takeCalendarScreen()).toBe('puja');
    expect(takeCalendarScreen()).toBeNull();
    const cal = read('components/calendar/OdiaCalendarView.tsx');
    expect(cal).toContain('window.addEventListener(CALENDAR_TARGET_EVENT, open);');
    expect(CALENDAR_TARGET_EVENT).toBe('divyajyoti:calendar-target');
  });
});
