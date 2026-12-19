// Cloud check of the Meditation page (19 Dec 2026, CLOUD_KAAM.md task 2): the fixes found while
// going through every feature.
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import { timerEndsAt, timerSecondsLeft } from '../core/meditation/dhyanaTimer';
import { computeKundaliDhyanaMatch } from '../core/meditation/dhyanaCatalogPro';
import { BREATH_PROGRAMS } from '../core/meditation/sadhanaCatalog';
import { MORE_BREATH, PHASE_ACTION_HINT, PHASE_LABEL } from '../core/meditation/sadhanaCatalog2';
import { ALL_30_ODISHA_DISTRICTS } from '../core/geo/mobileLocationService';
import { buildOwnBreathProgram, clampOwnBreath, OWN_BREATH_LIMITS } from '../components/meditation/CalmStudio';

const read = (p: string) => readFileSync(resolve(__dirname, '..', p), 'utf8').replace(/\r\n/g, '\n');
const LANGS = ['or', 'hi', 'en'] as const;

describe('Meditation cloud check (CLOUD_KAAM task 2)', () => {
  it('the timer ends at the right second even when no tick ran while the screen was off', () => {
    const t0 = 1_000_000;
    const end = timerEndsAt(10 * 60, t0);
    expect(timerSecondsLeft(end, t0)).toBe(600);
    expect(timerSecondsLeft(end, t0 + 1)).toBe(600);
    expect(timerSecondsLeft(end, t0 + 1000)).toBe(599);
    // the screen was off for 9 min 59.5 s: one look at the clock says half a second is left
    expect(timerSecondsLeft(end, t0 + 599_500)).toBe(1);
    expect(timerSecondsLeft(end, t0 + 600_000)).toBe(0);
    expect(timerSecondsLeft(end, t0 + 900_000)).toBe(0);
    expect(timerEndsAt(-5, t0)).toBe(t0);
    const page = read('components/meditation/CalmStudio.tsx');
    expect(page).toContain('timerEndsAt(tLeftRef.current, Date.now())');
    expect(page).toContain("document.addEventListener('visibilitychange', tick)");
    expect(page).not.toContain('setTLeft(l => Math.max(0, l - 1))');
  });

  it('the bell and the minutes come once at the end of a timer', () => {
    const page = read('components/meditation/CalmStudio.tsx');
    const end = page.slice(page.indexOf('const loggedTimer = useRef(0);'), page.indexOf('const pickTimer'));
    expect(end).toContain('if (loggedTimer.current !== total)');
    expect(end.match(/logSession\(/g)?.length).toBe(1);
  });

  it('picking a goal stops a running timer, so only minutes really sat are logged', () => {
    const page = read('components/meditation/CalmStudio.tsx');
    const goal = page.slice(page.indexOf('const applyQuickGoal'), page.indexOf("if (script.id === 'graha_shanti') {", page.indexOf('const applyQuickGoal')));
    expect(goal).toContain('setTRun(false);');
    expect(goal).toContain('loggedTimer.current = 0;');
  });

  it("today's and total minutes on the page follow the history card (under a minute counts as 1)", () => {
    const page = read('components/meditation/CalmStudio.tsx');
    expect(page).toContain('const todayMin = dhyanaMinutes(stats.days[dayKey(new Date())] || 0);');
    expect(page).toMatch(/const totalMin = dhyanaMinutes\(/);
    expect(page).toContain('min: dhyanaMinutes(stats.days[dayKey(d)] || 0)');
    expect(page).not.toMatch(/Math\.round\(\(stats\.days\[dayKey/);
    expect(page).toMatch(/\}, \[stats, nowTick\]\);/);
  });

  it('the share card shows the real minutes of today, no sound that was not played, and waits for practice', () => {
    const page = read('components/meditation/CalmStudio.tsx');
    expect(page).toContain('sessionMinutes={todayMin}');
    expect(page).not.toContain('sessionMinutes={Math.max(1, timerMin)}');
    expect(page).not.toMatch(/soundLabel=\{playingName \|\| L\('ଓଁ ନାଦ'/);
    const card = read('components/meditation/ViralDhyanaCardModal.tsx');
    expect(card).toContain('const nothingYet = sessionMinutes <= 0;');
    expect(card).toContain('disabled={busy || !dataUrl || nothingYet}');
    expect(card).toContain('disabled={!dataUrl || nothingYet}');
    expect(card).toContain('dhyana-card-nothing-yet');
    // the WhatsApp line has no English word inside Odia or Hindi
    expect(card).not.toMatch(/\$\{formatNumber\(sessionMinutes\)\} min •/);
  });

  it('graha meditation never draws a chart for a birth place that is not known', () => {
    const base = { id: 'k', nativeName: 'Asha', dob: '1990-01-15', tob: '06:30', gender: 'female' as const, locId: 'x', locName: 'Puri', tz: 5.5, createdAt: '2026-12-01', updatedAt: '2026-12-01' };
    const known = computeKundaliDhyanaMatch({ ...base, lat: 19.81, lon: 85.83 }, ALL_30_ODISHA_DISTRICTS[0], 'Chandra');
    expect(known.source).toBe('vault_chart');
    const noPlace = computeKundaliDhyanaMatch({ ...base, lat: Number.NaN, lon: Number.NaN }, ALL_30_ODISHA_DISTRICTS[0], 'Guru');
    expect(noPlace.source).toBe('live_panchanga');
    expect(noPlace.primaryGraha).toBe('Guru');
    const noBirth = computeKundaliDhyanaMatch(undefined, ALL_30_ODISHA_DISTRICTS[0], 'Shani');
    expect(noBirth.source).toBe('live_panchanga');
    const page = read('components/meditation/CalmStudio.tsx');
    expect(page).toContain("Fill your birth details on the Kundali page and this is picked from your own chart.");
  });

  it('every practice has its steps, benefits and caution in all three languages', () => {
    for (const p of [...BREATH_PROGRAMS, ...MORE_BREATH]) {
      for (const k of LANGS) {
        expect(p.name[k], `${p.id} name ${k}`).toBeTruthy();
        expect(p.source[k], `${p.id} source ${k}`).toBeTruthy();
      }
      if (p.steps) expect(new Set(LANGS.map(k => p.steps![k].length)).size, `${p.id} steps`).toBe(1);
      if (p.benefits) expect(new Set(LANGS.map(k => p.benefits![k].length)).size, `${p.id} benefits`).toBe(1);
    }
    for (const kind of Object.keys(PHASE_LABEL) as (keyof typeof PHASE_LABEL)[]) {
      for (const k of LANGS) {
        expect(PHASE_LABEL[kind][k]).toBeTruthy();
        expect(PHASE_ACTION_HINT[kind][k]).toBeTruthy();
      }
    }
    // Kapalabhati warns about hernia in every language, not only in English
    const kb = [...BREATH_PROGRAMS, ...MORE_BREATH].find(p => p.id === 'kapalabhati')!;
    expect(kb.caution!.en).toMatch(/hernia/);
    expect(kb.caution!.hi).toContain('हर्निया');
    expect(kb.caution!.or).toContain('ହାର୍ନିଆ');
  });

  it('own breath pattern: limits hold and it runs with exactly the chosen seconds', () => {
    const o = clampOwnBreath({ inhale: 99, hold: -3, exhale: 7, holdEmpty: 5, rounds: 0 });
    expect(o).toEqual({ inhale: OWN_BREATH_LIMITS.inhale[1], hold: 0, exhale: 7, holdEmpty: 5, rounds: 1 });
    const p = buildOwnBreathProgram(o);
    expect(p.phases).toEqual([
      { kind: 'inhale', seconds: 12 },
      { kind: 'exhale', seconds: 7 },
      { kind: 'holdEmpty', seconds: 5 },
    ]);
    expect(p.rounds).toBe(1);
    expect(p.restSec).toBe(0);
  });

  it('the 3D orb draws no frames while a tool screen covers it on a phone', () => {
    const orb = read('components/meditation/BreathOrb3D.tsx');
    expect(orb).toContain('if (!group || pausedRef.current) return;');
    expect(read('components/meditation/CalmStudio.tsx')).toContain('paused={isPhone && phoneTool !== null}');
  });
});
