// "One ad = this one PDF" in one place: every sheet of the app that costs an ad uses this.
import React, { useState } from 'react';
import { adDocKey, entitlementService, type AdPdfKind, type PdfAccess } from '../../core/commerce/entitlementService';
import { useCommerce } from '../../core/commerce/useCommerce';
import { RewardedAdModal } from './RewardedAdModal';

export function useAdPdf(kind: AdPdfKind, doc: string, title: string): {
  access: PdfAccess;
  /** Runs at once when this sheet is open, otherwise after the ad. */
  guard: (run: () => void) => void;
  adWindow: React.ReactNode;
  /** The ad window is open. */
  asking: boolean;
} {
  useCommerce();
  const [pending, setPending] = useState<{ run: () => void } | null>(null);
  const access = entitlementService.getAdPdfAccess(kind, doc);
  return {
    access,
    asking: pending !== null,
    guard: (run) => (entitlementService.getAdPdfAccess(kind, doc).allowed ? run() : setPending({ run })),
    adWindow: (
      <RewardedAdModal
        open={pending !== null}
        passKey={adDocKey(kind, doc)}
        rewardKind="one_pdf"
        rewardTitle={title}
        onClose={() => setPending(null)}
        onUnlocked={() => {
          const next = pending;
          setPending(null);
          next?.run();
        }}
      />
    ),
  };
}
