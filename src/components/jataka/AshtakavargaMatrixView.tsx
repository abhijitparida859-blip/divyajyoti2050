import React, { useState } from 'react';
import { useI18n } from '../../localization/i18n';
import { FullAshtakavargaData, PlanetName } from '../../types/jataka';
import { ZODIAC_SIGNS } from '../../core/jataka/kundali_engine';
import { Layers } from 'lucide-react';
import { LockCard, useToolOpen } from '../commerce/ToolLock';

interface Props {
  ashtakavarga: FullAshtakavargaData;
  ascendantSignIndex?: number;
}

export const AshtakavargaMatrixView: React.FC<Props> = ({ ashtakavarga, ascendantSignIndex = 0 }) => {
  const { formatNumber, tGraha, tRashi, language } = useI18n();
  const [reduction, setActiveReduction] = useState<'none' | 'trikona' | 'ekadhipatya'>('none');
  /** Phones show one table at a time: the total, or one graha's own. */
  const [picked, setPicked] = useState<PlanetName | 'all'>('all');
  // Free: the total of the 12 houses. Each graha's own table and the reductions are behind the lock.
  const open = useToolOpen('kundali:ashtakavarga');
  const activeReduction = open ? reduction : 'none';
  const L = (orText: string, hiText: string, enText: string) =>
    language === 'or' ? orText : language === 'hi' ? hiText : enText;

  const planets: PlanetName[] = ['Surya', 'Chandra', 'Mangala', 'Budha', 'Guru', 'Shukra', 'Shani'];
  const activeRow = activeReduction === 'none'
    ? ashtakavarga.sarvashtakavarga
    : activeReduction === 'trikona'
    ? ashtakavarga.trikonaShodhana
    : ashtakavarga.ekadhipatyaShodhana;

  const tableOf = (p: PlanetName): number[] => {
    const bav = ashtakavarga.bav[p];
    return activeReduction === 'none' ? bav.bindus : activeReduction === 'trikona' ? bav.trikona : bav.ekadhipatya;
  };
  const sum = (row: number[]) => row.reduce((a, b) => a + b, 0);
  const shown = open ? picked : 'all';
  const phoneRow = shown === 'all' ? activeRow : tableOf(shown);

  // Map House 1..12 to its true zodiac sign index (0..11) from the native's Ascendant
  const houseColumns = Array.from({ length: 12 }, (_, hIdx) => {
    const signIdx = ((ascendantSignIndex + hIdx) % 12 + 12) % 12;
    return { houseNumber: hIdx + 1, signIdx, sign: ZODIAC_SIGNS[signIdx] };
  });

  const getActiveCellColor = (pts: number) => {
    if (activeReduction === 'none') {
      return pts >= 30 ? 'text-dj-good font-black' : pts <= 25 ? 'text-dj-bad' : 'text-dj-accent';
    }
    // What is left after a reduction has no good / bad mark of its own in the books
    return pts === 0 ? 'text-dj-muted' : 'text-dj-accent';
  };
  const grahaCellColor = (b: number) =>
    activeReduction !== 'none' ? (b === 0 ? 'text-dj-muted' : 'text-dj-accent') : b >= 5 ? 'text-dj-good' : b <= 2 ? 'text-dj-bad' : 'text-dj-muted';

  return (
    <div className="bg-dj-surface border border-dj-accent/30 rounded-3xl p-4 sm:p-6 shadow-2xl space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-dj-line pb-4">
        <div>
          <h3 className="text-base font-bold text-dj-text flex items-center gap-2 font-serif">
            <Layers className="w-5 h-5 text-dj-accent" />
            <span>
              {L(
                'ପରାଶରୀ ଅଷ୍ଟକବର୍ଗ ୮×୧୨ ମାଟ୍ରିକ୍ସ ଓ ଶୋଧନ',
                'पाराशरी अष्टकवर्ग ८×१२ मैट्रिक्स एवं शोधन',
                'Parashari Ashtakavarga 8×12 Matrix & Shodhana'
              )}
            </span>
          </h3>
          <p className="text-xs text-dj-muted mt-1">
            {L(
              '୧୨ ଭାବରେ ୩୩୭ ସର୍ବାଷ୍ଟକବର୍ଗ ବିନ୍ଦୁ • ତ୍ରିକୋଣ ଓ ଏକାଧିପତ୍ୟ ଶୋଧନ ସହିତ',
              '१२ भावों में ३३७ सर्वाष्टकवर्ग बिंदु • त्रिकोण एवं एकाधिपत्य शोधन सहित',
              '337 Sarvashtakavarga Bindus aligned to your 12 Houses with Trikona & Ekadhipatya Shodhana.'
            )}
          </p>
        </div>

        {/* Reduction Switcher */}
        {open && (
        <div className="flex flex-wrap items-center gap-1.5 bg-dj-surface p-1 rounded-xl border border-dj-line">
          <button
            type="button"
            onClick={() => setActiveReduction('none')}
            className={`min-h-[2.75rem] px-3 py-1.5 rounded-lg text-xs font-bold transition-colors cursor-pointer ${
              activeReduction === 'none' ? 'bg-dj-accent text-dj-on-accent shadow' : 'text-dj-muted hover:text-dj-text'
            }`}
          >
            {L('ମୂଳ SAV (୩୩୭)', 'मूल SAV (३३७)', 'Raw SAV (337)')}
          </button>
          <button
            type="button"
            onClick={() => setActiveReduction('trikona')}
            className={`min-h-[2.75rem] px-3 py-1.5 rounded-lg text-xs font-bold transition-colors cursor-pointer ${
              activeReduction === 'trikona' ? 'bg-dj-accent text-dj-on-accent shadow' : 'text-dj-muted hover:text-dj-text'
            }`}
          >
            {L('ତ୍ରିକୋଣ ଶୋଧନ', 'त्रिकोण शोधन', 'Trikona Shodhana')}
          </button>
          <button
            type="button"
            onClick={() => setActiveReduction('ekadhipatya')}
            className={`min-h-[2.75rem] px-3 py-1.5 rounded-lg text-xs font-bold transition-colors cursor-pointer ${
              activeReduction === 'ekadhipatya' ? 'bg-dj-accent text-dj-on-accent shadow' : 'text-dj-muted hover:text-dj-text'
            }`}
          >
            {L('ଏକାଧିପତ୍ୟ', 'एकाधिपत्य', 'Ekadhipatya')}
          </button>
        </div>
        )}
      </div>

      {/* Mobile Card Summary & 12-House Grid (zero 700px horizontal table overflow) */}
      <div className="md:hidden space-y-3">
        <div className="rounded-2xl border border-dj-accent/45 bg-dj-surface/90 p-3 flex items-center justify-between">
          <div>
            <div className="text-[0.6875rem] font-bold text-dj-accent">
              {activeReduction === 'none'
                ? shown !== 'all'
                  ? L('ଭିନ୍ନାଷ୍ଟକବର୍ଗ', 'भिन्नाष्टकवर्ग', 'BHINNASHTAKAVARGA')
                  : L('ସର୍ବାଷ୍ଟକବର୍ଗ (SAV)', 'सर्वाष्टकवर्ग (SAV)', 'SARVASHTAKAVARGA (SAV)')
                : activeReduction === 'trikona'
                ? L('ତ୍ରିକୋଣ ଶୋଧିତ ବଳ', 'त्रिकोण शोधित बल', 'TRIKONA SHODHITA')
                : L('ଏକାଧିପତ୍ୟ ଶୋଧିତ ବଳ', 'एकाधिपत्य शोधित बल', 'EKADHIPATYA SHODHITA')}
            </div>
            <div className="text-[0.6875rem] text-dj-muted">
              {shown !== 'all'
                ? L(`${tGraha(shown)}ଙ୍କ ୧୨ ଭାବର ବିନ୍ଦୁ`, `${tGraha(shown)} के १२ भावों के बिंदु`, `${tGraha(shown)}: bindus in the 12 houses`)
                : activeReduction === 'none'
                ? L('୭ ଗ୍ରହର ବିନ୍ଦୁର ଯୋଗ', '७ ग्रहों के बिंदुओं का योग', 'Sum of the bindus of the 7 grahas')
                : L('ଶୋଧନ ପରେ ୭ ଗ୍ରହର ଯୋଗ', 'शोधन के बाद ७ ग्रहों का योग', 'Sum of the 7 grahas after the reduction')}
            </div>
          </div>
          <div className="px-3 py-1.5 rounded-xl bg-dj-accent/20 border border-dj-accent/50 font-mono text-lg font-black text-dj-accent" data-testid="ashtaka-phone-total">
            {formatNumber(sum(phoneRow))}
          </div>
        </div>

        <div className="grid grid-cols-3 gap-2">
          {houseColumns.map((col) => {
            const pts = phoneRow[col.signIdx] ?? 0;
            return (
              <div
                key={col.houseNumber}
                data-testid={`ashtaka-house-${col.houseNumber}`}
                className="rounded-xl border border-dj-line bg-dj-surface/80 p-2 text-center"
              >
                <div className="text-[0.6875rem] font-mono font-bold text-dj-accent">
                  {L('ଭ', 'भा', 'H')}{formatNumber(col.houseNumber)} · {tRashi(col.sign).split(' ')[0]}
                </div>
                <div className={`text-lg font-mono font-black mt-0.5 ${shown === 'all' ? getActiveCellColor(pts) : grahaCellColor(pts)}`}>
                  {formatNumber(pts)}
                </div>
              </div>
            );
          })}
        </div>

        {open && (
        <div className="rounded-2xl border border-dj-line bg-dj-surface/75 p-3 space-y-2">
          <div className="text-[0.6875rem] font-bold text-dj-muted uppercase tracking-wider">
            {L('ଗ୍ରହ ଛୁଇଁ ତାର ୧୨ ଭାବ ଦେଖନ୍ତୁ', 'ग्रह छूकर उसके १२ भाव देखें', 'Tap a graha to see its 12 houses')}
          </div>
          <div className="grid grid-cols-2 gap-2">
            {(['all', ...planets] as const).map((p) => (
              <button
                key={p}
                type="button"
                data-testid={`ashtaka-pick-${p}`}
                aria-pressed={shown === p}
                onClick={() => setPicked(p)}
                className={`flex min-h-[2.75rem] cursor-pointer items-center justify-between gap-2 rounded-xl border px-2.5 py-2 text-left ${
                  shown === p ? 'border-dj-accent bg-dj-accent/20' : 'border-dj-line/80 bg-dj-surface-2/60'
                }`}
              >
                <span className="min-w-0 text-xs font-bold leading-tight text-dj-text">{p === 'all' ? L('ସବୁର ଯୋଗ', 'सबका योग', 'All together') : tGraha(p)}</span>
                <span className="shrink-0 rounded-md border border-dj-accent/30 bg-dj-accent/15 px-2 py-0.5 font-mono text-xs font-black text-dj-accent">
                  {formatNumber(sum(p === 'all' ? activeRow : tableOf(p)))}
                </span>
              </button>
            ))}
          </div>
        </div>
        )}
      </div>

      {/* Desktop 8x12 Matrix Table (House-aligned to Native Ascendant) */}
      <div className="hidden md:block overflow-x-auto mobile-touch-scroll">
        <table className="w-full text-center text-xs text-dj-text border-collapse">
          <thead>
            <tr className="border-b border-dj-line bg-dj-surface/80 text-dj-muted font-semibold">
              <th className="py-2.5 px-3 text-left">{L('ଗ୍ରହ', 'ग्रह', 'Graha')}</th>
              {houseColumns.map((col) => (
                <th key={col.houseNumber} className="py-2 px-1.5 text-dj-accent font-mono">
                  <div>{L('ଭ', 'भा', 'H')}{formatNumber(col.houseNumber)}</div>
                  <div className="text-[0.6875rem] font-sans text-dj-muted font-medium truncate max-w-[44px] mx-auto">
                    {tRashi(col.sign).split(' ')[0]}
                  </div>
                </th>
              ))}
              <th className="py-2.5 px-3 text-dj-accent font-mono">{L('ମୋଟ', 'कुल', 'Total')}</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-dj-line/60 font-mono">
            {open && planets.map(p => {
              const row = tableOf(p);
              return (
                <tr key={p} className="hover:bg-dj-text/5 transition-colors">
                  <td className="py-2.5 px-3 text-left font-bold text-dj-text font-sans">
                    {tGraha(p)}
                  </td>
                  {houseColumns.map((col) => {
                    const b = row[col.signIdx] ?? 0;
                    return (
                      <td key={col.houseNumber} className={`py-2.5 px-1.5 font-bold ${grahaCellColor(b)}`}>
                        {formatNumber(b)}
                      </td>
                    );
                  })}
                  <td className="py-2.5 px-3 font-black text-dj-accent bg-dj-accent/10">
                    {formatNumber(sum(row))}
                  </td>
                </tr>
              );
            })}

            {/* Sum / Active Row */}
            <tr className="bg-dj-surface font-black text-sm border-t-2 border-dj-accent/60">
              <td className="py-3 px-3 text-left text-dj-accent font-sans text-xs sm:text-sm">
                {activeReduction === 'none'
                  ? L('ସର୍ବାଷ୍ଟକବର୍ଗ (SAV)', 'सर्वाष्टकवर्ग (SAV)', 'SARVASHTAKAVARGA')
                  : activeReduction === 'trikona'
                  ? L('ତ୍ରିକୋଣ ଶୋଧିତ', 'त्रिकोण शोधित', 'TRIKONA SHODHITA')
                  : L('ଏକାଧିପତ୍ୟ ଶୋଧିତ', 'एकाधिपत्य शोधित', 'EKADHIPATYA SHODHITA')}
              </td>
              {houseColumns.map((col) => {
                const pts = activeRow[col.signIdx] ?? 0;
                return (
                  <td key={col.houseNumber} className={`py-3 px-1.5 ${getActiveCellColor(pts)}`}>
                    {formatNumber(pts)}
                  </td>
                );
              })}
              <td className="py-3 px-3 text-dj-accent bg-dj-accent/20 font-black text-base">
                {formatNumber(activeRow.reduce((a, b) => a + b, 0))}
              </td>
            </tr>
          </tbody>
        </table>
      </div>
      {!open && <LockCard id="kundali:ashtakavarga" />}
    </div>
  );
};
