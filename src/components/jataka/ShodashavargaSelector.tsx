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
    <div className="bg-dj-surface/85 border border-dj-line rounded-2xl p-2.5 sm:p-3 mb-4">
      <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
        <span className="text-[0.6875rem] font-bold text-dj-accent uppercase tracking-wider flex items-center gap-1.5">
          <Layers className="w-3.5 h-3.5 text-dj-accent" />
          <span>{pick({
            en: 'Shodashavarga — 16 Divisional Charts',
            hi: 'षोडशवर्ग — १६ विभागीय चक्र',
            or: 'ଷୋଡ଼ଶବର୍ଗ — ୧୬ ବିଭାଗୀୟ ଚକ୍ର'
          })}</span>
        </span>
        <span className="text-[0.6875rem] text-dj-muted font-mono">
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
                  ? 'bg-gradient-to-b from-dj-accent/30 to-dj-accent/20 border-dj-accent text-dj-accent font-black ring-1 ring-dj-accent'
                  : 'bg-dj-surface-2/60 border-dj-line/80 text-dj-muted hover:border-dj-line hover:text-dj-text'
              }`}
              title={`${meta.name[language]} — ${meta.purpose[language]}`}
            >
              <div className="text-xs font-black tracking-tight">{v}</div>
              <div className="text-[0.6875rem] whitespace-nowrap opacity-90">{shortName}</div>
            </button>
          );
        })}
      </div>
    </div>
  );
};
