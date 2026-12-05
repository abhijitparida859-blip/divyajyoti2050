import React, { Suspense, lazy } from 'react';
import type { Kundali3DView as Kundali3DViewType } from './Kundali3DView';
import { useI18n } from '../../localization/i18n';

type Kundali3DProps = React.ComponentProps<typeof Kundali3DViewType>;

// Three.js (~600 KB) downloads ONLY when the user actually opens 3D — keeps the phone Kundali page light & fast.
const Kundali3DViewInner = lazy(() =>
  import('./Kundali3DView').then((m) => ({ default: m.Kundali3DView }))
);

const Kundali3DFallback: React.FC<{ compact?: boolean }> = ({ compact }) => {
  const { language } = useI18n();
  return (
    <div
      data-testid="kundali-3d-loading"
      className={`w-full ${compact ? 'h-[340px] sm:h-[395px]' : 'h-[420px] sm:h-[520px]'} rounded-3xl border border-amber-400/25 bg-[#050913] flex flex-col items-center justify-center gap-3`}
    >
      <div className="w-9 h-9 rounded-full border-2 border-amber-400/30 border-t-amber-400 animate-spin" />
      <span className="text-[11px] font-bold text-amber-200/90">
        {language === 'or' ? '୩D ବ୍ରହ୍ମାଣ୍ଡ ଲୋଡ୍ ହେଉଛି…' : language === 'hi' ? '३D ब्रह्माण्ड लोड हो रहा है…' : 'Loading 3D Cosmos…'}
      </span>
    </div>
  );
};

export const Kundali3DLazy: React.FC<Kundali3DProps> = (props) => (
  <Suspense fallback={<Kundali3DFallback compact={props.compact} />}>
    <Kundali3DViewInner {...props} />
  </Suspense>
);
