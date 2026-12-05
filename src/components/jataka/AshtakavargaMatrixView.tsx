import React, { useState } from 'react';
import { useI18n } from '../../localization/i18n';
import { FullAshtakavargaData, PlanetName } from '../../types/jataka';
import { ZODIAC_SIGNS } from '../../core/jataka/kundali_engine';
import { Layers } from 'lucide-react';

interface Props {
  ashtakavarga: FullAshtakavargaData;
  ascendantSignIndex?: number;
}

export const AshtakavargaMatrixView: React.FC<Props> = ({ ashtakavarga, ascendantSignIndex = 0 }) => {
  const { formatNumber, tGraha, tRashi, language } = useI18n();
  const [activeReduction, setActiveReduction] = useState<'none' | 'trikona' | 'ekadhipatya'>('none');
  const L = (orText: string, hiText: string, enText: string) =>
    language === 'or' ? orText : language === 'hi' ? hiText : enText;

  const planets: PlanetName[] = ['Surya', 'Chandra', 'Mangala', 'Budha', 'Guru', 'Shukra', 'Shani'];
  const activeRow = activeReduction === 'none'
    ? ashtakavarga.sarvashtakavarga
    : activeReduction === 'trikona'
    ? ashtakavarga.trikonaShodhana
    : ashtakavarga.ekadhipatyaShodhana;

  // Map House 1..12 to its true zodiac sign index (0..11) from the native's Ascendant
  const houseColumns = Array.from({ length: 12 }, (_, hIdx) => {
    const signIdx = ((ascendantSignIndex + hIdx) % 12 + 12) % 12;
    return { houseNumber: hIdx + 1, signIdx, sign: ZODIAC_SIGNS[signIdx] };
  });

  const getActiveCellColor = (pts: number) => {
    if (activeReduction === 'none') {
      return pts >= 30 ? 'text-emerald-400 font-black' : pts <= 25 ? 'text-rose-400' : 'text-amber-300';
    }
    return pts >= 10 ? 'text-emerald-400 font-black' : pts === 0 ? 'text-rose-400' : 'text-amber-300';
  };

  return (
    <div className="bg-[#0b1224] border border-cosmic-gold/30 rounded-3xl p-4 sm:p-6 shadow-2xl space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-800 pb-4">
        <div>
          <h3 className="text-base font-bold text-slate-100 flex items-center gap-2 font-serif">
            <Layers className="w-5 h-5 text-cosmic-gold" />
            <span>
              {L(
                'ପରାଶରୀ ଅଷ୍ଟକବର୍ଗ ୮×୧୨ ମାଟ୍ରିକ୍ସ ଓ ଶୋଧନ',
                'पाराशरी अष्टकवर्ग ८×१२ मैट्रिक्स एवं शोधन',
                'Parashari Ashtakavarga 8×12 Matrix & Shodhana'
              )}
            </span>
          </h3>
          <p className="text-xs text-slate-400 mt-1">
            {L(
              '୧୨ ଭାବରେ ୩୩୭ ପ୍ରାମାଣିକ ସର୍ବାଷ୍ଟକବର୍ଗ ବିନ୍ଦୁ • ତ୍ରିକୋଣ ଓ ଏକାଧିପତ୍ୟ ଶୋଧନ ସହିତ',
              '१२ भावों में ३३७ प्रामाणिक सर्वाष्टकवर्ग बिंदु • त्रिकोण एवं एकाधिपत्य शोधन सहित',
              'Canonical 337 Sarvashtakavarga Bindus aligned to your 12 Houses with Trikona & Ekadhipatya Shodhana.'
            )}
          </p>
        </div>

        {/* Reduction Switcher */}
        <div className="flex flex-wrap items-center gap-1.5 bg-cosmic-950 p-1 rounded-xl border border-slate-800">
          <button
            type="button"
            onClick={() => setActiveReduction('none')}
            className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-colors cursor-pointer ${
              activeReduction === 'none' ? 'bg-amber-500 text-slate-950 shadow' : 'text-slate-300 hover:text-white'
            }`}
          >
            {L('ମୂଳ SAV (୩୩୭)', 'मूल SAV (३३७)', 'Raw SAV (337)')}
          </button>
          <button
            type="button"
            onClick={() => setActiveReduction('trikona')}
            className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-colors cursor-pointer ${
              activeReduction === 'trikona' ? 'bg-amber-500 text-slate-950 shadow' : 'text-slate-300 hover:text-white'
            }`}
          >
            {L('ତ୍ରିକୋଣ ଶୋଧନ', 'त्रिकोण शोधन', 'Trikona Shodhana')}
          </button>
          <button
            type="button"
            onClick={() => setActiveReduction('ekadhipatya')}
            className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-colors cursor-pointer ${
              activeReduction === 'ekadhipatya' ? 'bg-amber-500 text-slate-950 shadow' : 'text-slate-300 hover:text-white'
            }`}
          >
            {L('ଏକାଧିପତ୍ୟ', 'एकाधिपत्य', 'Ekadhipatya')}
          </button>
        </div>
      </div>

      {/* Mobile Card Summary & 12-House Grid (zero 700px horizontal table overflow) */}
      <div className="md:hidden space-y-3">
        <div className="rounded-2xl border border-amber-400/45 bg-cosmic-950/90 p-3 flex items-center justify-between">
          <div>
            <div className="text-[11px] font-bold text-amber-300">
              {activeReduction === 'none'
                ? L('ସର୍ବାଷ୍ଟକବର୍ଗ (SAV)', 'सर्वाष्टकवर्ग (SAV)', 'SARVASHTAKAVARGA (SAV)')
                : activeReduction === 'trikona'
                ? L('ତ୍ରିକୋଣ ଶୋଧିତ ବଳ', 'त्रिकोण शोधित बल', 'TRIKONA SHODHITA')
                : L('ଏକାଧିପତ୍ୟ ଶୋଧିତ ବଳ', 'एकाधिपत्य शोधित बल', 'EKADHIPATYA SHODHITA')}
            </div>
            <div className="text-[10px] text-slate-400">
              {L('୧୨ ଭାବର ସମନ୍ୱିତ ବିନ୍ଦୁ', '१२ भावों के समेकित बिंदु', 'Combined 12-house Bindu strength')}
            </div>
          </div>
          <div className="px-3 py-1.5 rounded-xl bg-amber-500/20 border border-amber-400/50 font-mono text-lg font-black text-amber-300">
            {formatNumber(activeRow.reduce((a, b) => a + b, 0))}
          </div>
        </div>

        <div className="grid grid-cols-3 gap-2">
          {houseColumns.map((col) => {
            const pts = activeRow[col.signIdx] ?? 0;
            return (
              <div
                key={col.houseNumber}
                className="rounded-xl border border-slate-800 bg-cosmic-950/80 p-2 text-center"
              >
                <div className="text-[10px] font-mono font-bold text-cosmic-gold">
                  {L('ଭ', 'भा', 'H')}{formatNumber(col.houseNumber)} · {tRashi(col.sign).split(' ')[0]}
                </div>
                <div className={`text-lg font-mono font-black mt-0.5 ${getActiveCellColor(pts)}`}>
                  {formatNumber(pts)}
                </div>
              </div>
            );
          })}
        </div>

        <div className="rounded-2xl border border-slate-800 bg-cosmic-950/75 p-3 space-y-2">
          <div className="text-[11px] font-bold text-slate-300 uppercase tracking-wider">
            {L('ଭିନ୍ନାଷ୍ଟକବର୍ଗ (ଗ୍ରହ ଅନୁସାରେ)', 'भिन्नाष्टकवर्ग (ग्रहवार)', 'Bhinnashtakavarga (By Graha)')}
          </div>
          <div className="grid grid-cols-2 gap-2">
            {planets.map((p) => {
              const bav = ashtakavarga.bav[p];
              return (
                <div key={p} className="rounded-xl border border-slate-800/80 bg-slate-900/60 px-2.5 py-2 flex items-center justify-between gap-2">
                  <span className="text-xs font-bold text-slate-100 truncate">{tGraha(p)}</span>
                  <span className="font-mono text-xs font-black text-amber-300 bg-amber-500/15 px-2 py-0.5 rounded-md border border-amber-500/30 shrink-0">
                    {formatNumber(bav.totalBindus)}
                  </span>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* Desktop 8x12 Matrix Table (House-aligned to Native Ascendant) */}
      <div className="hidden md:block overflow-x-auto mobile-touch-scroll">
        <table className="w-full text-center text-xs text-slate-200 border-collapse">
          <thead>
            <tr className="border-b border-slate-800 bg-cosmic-950/80 text-slate-400 font-semibold">
              <th className="py-2.5 px-3 text-left">{L('ଗ୍ରହ', 'ग्रह', 'Graha')}</th>
              {houseColumns.map((col) => (
                <th key={col.houseNumber} className="py-2 px-1.5 text-cosmic-gold font-mono">
                  <div>{L('ଭ', 'भा', 'H')}{formatNumber(col.houseNumber)}</div>
                  <div className="text-[9px] font-sans text-slate-400 font-medium truncate max-w-[44px] mx-auto">
                    {tRashi(col.sign).split(' ')[0]}
                  </div>
                </th>
              ))}
              <th className="py-2.5 px-3 text-amber-300 font-mono">{L('ମୋଟ', 'कुल', 'Total')}</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-800/60 font-mono">
            {planets.map(p => {
              const bav = ashtakavarga.bav[p];
              return (
                <tr key={p} className="hover:bg-white/5 transition-colors">
                  <td className="py-2.5 px-3 text-left font-bold text-slate-200 font-sans">
                    {tGraha(p)}
                  </td>
                  {houseColumns.map((col) => {
                    const b = bav.bindus[col.signIdx] ?? 0;
                    return (
                      <td key={col.houseNumber} className={`py-2.5 px-1.5 font-bold ${
                        b >= 5 ? 'text-emerald-400' : b <= 2 ? 'text-rose-400' : 'text-slate-300'
                      }`}>
                        {formatNumber(b)}
                      </td>
                    );
                  })}
                  <td className="py-2.5 px-3 font-black text-amber-300 bg-amber-500/10">
                    {formatNumber(bav.totalBindus)}
                  </td>
                </tr>
              );
            })}

            {/* Sum / Active Row */}
            <tr className="bg-cosmic-950 font-black text-sm border-t-2 border-amber-400/60">
              <td className="py-3 px-3 text-left text-amber-300 font-sans text-xs sm:text-sm">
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
              <td className="py-3 px-3 text-amber-300 bg-amber-500/20 font-black text-base">
                {formatNumber(activeRow.reduce((a, b) => a + b, 0))}
              </td>
            </tr>
          </tbody>
        </table>
      </div>
    </div>
  );
};
