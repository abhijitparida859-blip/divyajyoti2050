import React from 'react';
import { useI18n } from '../../localization/i18n';
import { VargaType } from '../../types/jataka';
import { VARGA_METADATA } from '../../core/jataka/shodashavarga_engine';
import { Layers } from 'lucide-react';

interface Props {
  selectedVarga: VargaType;
  onSelectVarga: (v: VargaType) => void;
}

export const ShodashavargaSelector: React.FC<Props> = ({ selectedVarga, onSelectVarga }) => {
  const { language } = useI18n();
  const pick = <T,>(obj: { en: T; hi: T; or: T }): T => obj[language] || obj.or;
  const vargas: VargaType[] = [
    'D1', 'D2', 'D3', 'D4', 'D7', 'D9', 'D10',
    'D12', 'D16', 'D20', 'D24', 'D27', 'D30', 'D40', 'D45', 'D60'
  ];

  return (
    <div className="bg-cosmic-950/85 border border-slate-800 rounded-2xl p-2.5 sm:p-3 mb-4">
      <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
        <span className="text-[11px] font-bold text-cosmic-gold uppercase tracking-wider flex items-center gap-1.5">
          <Layers className="w-3.5 h-3.5 text-amber-400" />
          <span>{pick({
            en: 'Shodashavarga — 16 Divisional Charts',
            hi: 'षोडशवर्ग — १६ विभागीय चक्र',
            or: 'ଷୋଡ଼ଶବର୍ଗ — ୧୬ ବିଭାଗୀୟ ଚକ୍ର'
          })}</span>
        </span>
        <span className="text-[10px] text-slate-400 font-mono">
          {pick({ en: 'BPHS Canonical Math', hi: 'बृहत्पाराशर गणित', or: 'ବୃହତ୍ ପାରାଶର ଗଣିତ' })}
        </span>
      </div>

      <div className="flex overflow-x-auto mobile-touch-scroll no-scrollbar gap-1.5 pb-0.5 sm:grid sm:grid-cols-8 sm:overflow-visible">
        {vargas.map(v => {
          const meta = VARGA_METADATA[v];
          const isSelected = selectedVarga === v;
          const shortName = meta.name[language].replace(/\s*\([^)]+\)\s*/g, '').trim();
          return (
            <button
              key={v}
              type="button"
              onClick={() => onSelectVarga(v)}
              className={`min-w-[82px] sm:min-w-0 shrink-0 px-2 py-1.5 rounded-xl text-center border transition-colors cursor-pointer touch-manipulation ${
                isSelected
                  ? 'bg-gradient-to-b from-amber-500/30 to-amber-600/20 border-amber-400 text-amber-300 font-black ring-1 ring-amber-400'
                  : 'bg-cosmic-900/60 border-slate-800/80 text-slate-300 hover:border-slate-700 hover:text-slate-100'
              }`}
              title={`${meta.name[language]} — ${meta.purpose[language]}`}
            >
              <div className="text-xs font-black tracking-tight">{v}</div>
              <div className="text-[10px] whitespace-nowrap opacity-90">{shortName}</div>
            </button>
          );
        })}
      </div>
    </div>
  );
};
