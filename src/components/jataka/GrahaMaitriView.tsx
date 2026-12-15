import React, { useMemo, useState } from 'react';
import { Users } from 'lucide-react';
import { useI18n } from '../../localization/i18n';
import type { BirthChartData, PlanetName } from '../../types/jataka';
import {
  buildMaitriTable,
  MAITRI_PLANETS,
  type NaturalRelation,
  type PanchadhaRelation,
  type TemporaryRelation,
} from '../../core/jataka/grahaMaitri';

type Mode = 'panchadha' | 'natural' | 'temporary';
type Tri = { or: string; hi: string; en: string };

const LEVEL: Record<PanchadhaRelation | NaturalRelation | TemporaryRelation, { label: Tri; cls: string }> = {
  adhiMitra: { label: { or: 'ଅଧିମିତ୍ର', hi: 'अधिमित्र', en: 'Best friend' }, cls: 'border-dj-good bg-dj-good/20 text-dj-good' },
  mitra: { label: { or: 'ମିତ୍ର', hi: 'मित्र', en: 'Friend' }, cls: 'border-dj-good/50 bg-dj-good/10 text-dj-good' },
  friend: { label: { or: 'ମିତ୍ର', hi: 'मित्र', en: 'Friend' }, cls: 'border-dj-good/50 bg-dj-good/10 text-dj-good' },
  sama: { label: { or: 'ସମ', hi: 'सम', en: 'Neutral' }, cls: 'border-dj-line bg-dj-surface-2 text-dj-muted' },
  neutral: { label: { or: 'ସମ', hi: 'सम', en: 'Neutral' }, cls: 'border-dj-line bg-dj-surface-2 text-dj-muted' },
  shatru: { label: { or: 'ଶତ୍ରୁ', hi: 'शत्रु', en: 'Enemy' }, cls: 'border-dj-bad/50 bg-dj-bad/10 text-dj-bad' },
  enemy: { label: { or: 'ଶତ୍ରୁ', hi: 'शत्रु', en: 'Enemy' }, cls: 'border-dj-bad/50 bg-dj-bad/10 text-dj-bad' },
  adhiShatru: { label: { or: 'ଅଧିଶତ୍ରୁ', hi: 'अधिशत्रु', en: 'Bitter enemy' }, cls: 'border-dj-bad bg-dj-bad/20 text-dj-bad' },
};

const ORDER: Record<Mode, (PanchadhaRelation | NaturalRelation | TemporaryRelation)[]> = {
  panchadha: ['adhiMitra', 'mitra', 'sama', 'shatru', 'adhiShatru'],
  natural: ['friend', 'neutral', 'enemy'],
  temporary: ['friend', 'enemy'],
};

/** Graha Maitri: which planet is a friend of which, in this chart (BPHS ch. 3). */
export const GrahaMaitriView: React.FC<{ chartData: BirthChartData }> = ({ chartData }) => {
  const { language, tGraha, tRashi } = useI18n();
  const L = (tri: Tri) => tri[language] || tri.en;
  const t3 = (or: string, hi: string, en: string) => (language === 'or' ? or : language === 'hi' ? hi : en);
  const [mode, setMode] = useState<Mode>('panchadha');
  const rows = useMemo(() => {
    const signOf = {} as Record<PlanetName, number>;
    for (const p of MAITRI_PLANETS) signOf[p] = chartData.planets[p].signIndex;
    return buildMaitriTable(signOf);
  }, [chartData]);

  const modes: { id: Mode; label: string }[] = [
    { id: 'panchadha', label: t3('ପଞ୍ଚଧା (ମୋଟ)', 'पंचधा (कुल)', 'Five-fold (total)') },
    { id: 'natural', label: t3('ନୈସର୍ଗିକ', 'नैसर्गिक', 'Natural') },
    { id: 'temporary', label: t3('ତାତ୍କାଳିକ', 'तात्कालिक', 'In this chart') },
  ];

  return (
    <div data-testid="graha-maitri" className="space-y-3">
      <div className="rounded-2xl border border-dj-line bg-dj-surface p-3">
        <h3 data-card-title="" className="mb-1 flex items-center gap-2 text-base font-bold text-dj-text">
          <Users className="h-4 w-4 text-dj-info" aria-hidden="true" />
          {t3('ଗ୍ରହ ମୈତ୍ରୀ', 'ग्रह मैत्री', 'Planet friendship')}
        </h3>
        <p className="text-sm leading-relaxed text-dj-muted">
          {t3(
            'ନୈସର୍ଗିକ ମୈତ୍ରୀ ସ୍ଥିର। ତାତ୍କାଳିକ ମୈତ୍ରୀ ଏହି କୁଣ୍ଡଳୀରେ ଗ୍ରହମାନଙ୍କ ସ୍ଥାନରୁ ଆସେ (୨, ୩, ୪, ୧୦, ୧୧, ୧୨ ରାଶିରେ ମିତ୍ର)। ଦୁଇଟି ମିଶି ପଞ୍ଚଧା ମୈତ୍ରୀ ହୁଏ।',
            'नैसर्गिक मैत्री स्थिर है। तात्कालिक मैत्री इस कुण्डली में ग्रहों की जगह से बनती है (२, ३, ४, १०, ११, १२ राशि में मित्र)। दोनों मिलकर पंचधा मैत्री बनती है।',
            'Natural friendship is fixed. Temporary friendship comes from where the planets stand in this chart (friends in the 2nd, 3rd, 4th, 10th, 11th and 12th signs). Together they give the five-fold friendship.'
          )}
        </p>
        <div role="tablist" className="mt-2.5 grid grid-cols-3 gap-1 rounded-xl border border-dj-line bg-dj-surface-2 p-1">
          {modes.map(m => (
            <button
              key={m.id}
              type="button"
              role="tab"
              aria-selected={mode === m.id}
              data-testid={`graha-maitri-mode-${m.id}`}
              onClick={() => setMode(m.id)}
              className={`min-h-[2.75rem] rounded-lg px-1 text-[0.8125rem] font-semibold leading-tight cursor-pointer ${
                mode === m.id ? 'bg-dj-accent text-dj-on-accent shadow' : 'text-dj-muted'
              }`}
            >
              {m.label}
            </button>
          ))}
        </div>
      </div>

      {rows.map(row => {
        const byLevel = ORDER[mode].map(level => ({
          level,
          planets: row.cells
            .filter(c => (mode === 'panchadha' ? c.panchadha : mode === 'natural' ? c.natural : c.temporary) === level)
            .map(c => c.other),
        }));
        return (
          <div key={row.planet} data-testid={`graha-maitri-row-${row.planet}`} className="rounded-2xl border border-dj-line bg-dj-surface p-3">
            <div className="mb-2 flex items-baseline justify-between gap-2">
              <span className="text-[0.9375rem] font-bold text-dj-text">{tGraha(row.planet)}</span>
              <span className="text-xs text-dj-muted">{tRashi(chartData.planets[row.planet].sign)}</span>
            </div>
            <div className="space-y-1.5">
              {byLevel
                .filter(b => b.planets.length > 0)
                .map(b => (
                  <div key={b.level} className="flex flex-wrap items-center gap-1.5">
                    <span className={`min-w-[4.75rem] rounded-lg border px-2 py-1 text-center text-xs font-bold ${LEVEL[b.level].cls}`}>
                      {L(LEVEL[b.level].label)}
                    </span>
                    <span className="text-sm leading-snug text-dj-text">{b.planets.map(p => tGraha(p)).join(', ')}</span>
                  </div>
                ))}
            </div>
          </div>
        );
      })}
    </div>
  );
};

export default GrahaMaitriView;
