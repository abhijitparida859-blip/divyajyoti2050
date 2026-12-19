// Kundali Milan fixes on the owner's word (19 Dec 2026): readable text, no made-up health / children /
// lifespan scores, and "birth time not known". See docs/cloud/milan.md.
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { calculateAdvancedMilan } from '../core/milan/milan_engine';
import { calculateBirthChart, parseDateTimeWithTimezone } from '../core/jataka/kundali_engine';

const read = (f: string) => readFileSync(`src/components/milan/${f}`, 'utf8');
const groom = calculateBirthChart('A', parseDateTimeWithTimezone('1996-03-12', '07:45', 5.5), 20.2961, 85.8245, 'Bhubaneswar', 'male');
const bride = calculateBirthChart('B', parseDateTimeWithTimezone('1998-09-21', '14:20', 5.5), 19.8135, 85.8312, 'Puri', 'female');

describe('Kundali Milan fixes', () => {
  it('has no screen text smaller than 11 px', () => {
    for (const f of ['MilanMatchView.tsx', 'MilanPhoneHome.tsx', 'MilanPickers.tsx', 'MilanSynastry3D.tsx']) {
      const small = (read(f).match(/text-\[(\d+(?:\.\d+)?)px\]/g) || []).filter((m) => parseFloat(m.slice(6)) < 11);
      expect(small, f).toEqual([]);
      const smallRem = (read(f).match(/text-\[(0\.\d+)rem\]/g) || []).filter((m) => parseFloat(m.slice(6)) < 0.6875);
      expect(smallRem, f).toEqual([]);
    }
    // The screen charts (after the print-only block) draw their labels at 11 or more
    const charts = read('MilanChartsView.tsx').split('\n').slice(245).join('\n');
    const sizes = [...charts.matchAll(/fontSize="(\d+(?:\.\d+)?)"/g)].map((m) => Number(m[1]));
    for (const n of sizes) expect(n).toBeGreaterThanOrEqual(11);
  });

  it('shows no made-up health, children or lifespan score', () => {
    const r = calculateAdvancedMilan(groom, bride);
    const keys = r.lifeDomains.map((d) => d.key);
    expect(keys).not.toContain('health');
    expect(keys).not.toContain('progeny');
    const pillars = (r.dampatyaForecast?.pillars || []).map((p) => p.key);
    expect(pillars).not.toContain('progeny');
    expect(pillars).not.toContain('longevity');
    const engine = readFileSync('src/core/milan/milan_engine.ts', 'utf8');
    expect(engine).not.toMatch(/caution for longevity|दीर्घायु हेतु|ଦୀର୍ଘାୟୁ ସାବଧାନତା|Progeny \$\{/);
    // The life-area hub itself was removed in the shastra check (no classical source).
    expect(read('MilanPhoneHome.tsx')).not.toContain("id: 'jeevan'");
  });

  it('with the birth time not known, keeps the gun and says Manglik is not sure', () => {
    const known = calculateAdvancedMilan(groom, bride);
    const unknown = calculateAdvancedMilan(groom, bride, { brideTimeUnknown: true });
    expect(unknown.totalScore).toBe(known.totalScore);
    expect(unknown.kootas.map((k) => k.points)).toEqual(known.kootas.map((k) => k.points));
    const m = unknown.doshaChecks.find((d) => d.key === 'mangal')!;
    expect(m.unsure).toBe(true);
    expect(m.active).toBe(false);
    expect(m.cancelled).toBe(false);
    expect(m.remedy).toBeUndefined();
    expect(m.note.hi).toContain('पक्का नहीं');
    expect(m.note.or).toMatch(/[଀-୿]/);
    expect(unknown.birthTimeUnknown).toEqual({ groom: false, bride: true });
    expect(unknown.brideSummary?.manglikUnsure).toBe(true);
    expect(unknown.groomSummary?.manglikUnsure).toBeUndefined();
    expect(known.birthTimeUnknown).toBeUndefined();
    expect(known.doshaChecks.find((d) => d.key === 'mangal')!.unsure).toBeUndefined();
  });

  it('has a "birth time not known" switch that uses noon and warns when the Moon changes Nakshatra', () => {
    const view = read('MilanMatchView.tsx');
    expect(view).toContain("export const UNKNOWN_BIRTH_TIME = '12:00';");
    expect(view).toContain('data-testid={`milan-time-unknown-${p.who}`}');
    expect(view).toContain("'जन्म का समय पता नहीं'");
    expect(view).toContain('data-testid="milan-time-unknown-banner"');
    expect(view).toContain('data-testid="milan-moon-shift"');
    expect(view).toMatch(/nakAt\('00:00'\) !== nakAt\('23:59'\)/);
    expect(read('MilanPrintSheet.tsx')).toContain("'पक्का नहीं'");
  });

  it('shastra check: shows only items with a classical basis', () => {
    const r = calculateAdvancedMilan(groom, bride);
    // Made-up scores are gone from the result
    expect(r.lifeDomains).toEqual([]);
    expect(r.dampatyaForecast).toBeUndefined();
    expect(r.loveMarriageAnalysis).toBeUndefined();
    expect(r.navamshaCompatibility).toBeUndefined();
    expect(r.kalatraAnalysis).toBeUndefined();
    expect(r.dashaSync).toBeUndefined();
    expect(r.muhurta.dashaSandhiWarnings).toEqual([]);
    expect(r.compatibilityIndex).toBe(r.percentage);
    // Remedies with a made-up source are gone; the rest say they come from tradition
    const ids = (r.shastricUpayaPlan?.items || []).map((u) => u.id);
    for (const gone of ['gana_shanti', 'maitri_shanti', 'kalatra_blessing']) expect(ids).not.toContain(gone);
    for (const u of r.shastricUpayaPlan?.items || []) expect(u.shastraRef.en).toMatch(/Traditional remedy/);
    // Gotra is never guessed from the birth star
    expect(r.gotra.gotraGroom).toBe('Not given');
    const engine = readFileSync('src/core/milan/milan_engine.ts', 'utf8');
    expect(engine).not.toContain('NAK_RISHI_NAMES');
  });

  it('share card has no made-up numbers or "authentic" claim', () => {
    const card = read('ViralMilanCardModal.tsx');
    expect(card).not.toMatch(/\?\? 70|\?\? 72|\?\? 75|AUTHENTIC|Soulmate Sync/);
    expect(card).toContain('const heroPct = result.percentage;');
  });
});
