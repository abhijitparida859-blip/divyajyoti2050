import React, { Suspense, lazy } from 'react';
import type { MilanSynastry3D as MilanSynastry3DType } from './MilanSynastry3D';

// The 3D library and the ten planet pictures come only when this section is opened (as Kundali3DLazy.tsx does).
const Inner = lazy(() => import('./MilanSynastry3D').then((m) => ({ default: m.MilanSynastry3D })));

const Wait = () => (
  <div data-testid="milan-3d-loading" className="flex h-[620px] w-full items-center justify-center rounded-2xl bg-[#050913]">
    <div className="h-9 w-9 animate-spin rounded-full border-2 border-amber-400/30 border-t-amber-400" />
  </div>
);

export const MilanSynastry3DLazy: React.FC<React.ComponentProps<typeof MilanSynastry3DType>> = (props) => (
  <Suspense fallback={<Wait />}>
    <Inner {...props} />
  </Suspense>
);
