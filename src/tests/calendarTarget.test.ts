import { describe, expect, it } from 'vitest';
import { requestCalendarScreen, takeCalendarScreen } from '../core/ui/calendarTarget';

describe('Calendar screen request (Planner → Calendar muhurta)', () => {
  it('hands the asked screen over once, then forgets it', () => {
    expect(takeCalendarScreen()).toBeNull();
    requestCalendarScreen('muhurta');
    expect(takeCalendarScreen()).toBe('muhurta');
    expect(takeCalendarScreen()).toBeNull();
  });
});
