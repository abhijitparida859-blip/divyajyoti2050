// How a wedding card, its PDF or its video is opened: one photo card with one ad (the next after ten
// minutes), everything else with a pass of the Marriage Match page.
import React, { useState } from 'react';
import { Crown, PlayCircle } from 'lucide-react';
import { entitlementService } from '../../core/commerce/entitlementService';
import { openMilanPasses, priceOf } from '../../core/commerce/bookShop';
import { useI18n } from '../../localization/i18n';
import { RewardedAdModal } from '../commerce/RewardedAdModal';
import { BottomSheet } from '../ui/BottomSheet';

export interface VivahLocked {
  what: 'photo' | 'pdf' | 'moving' | 'video' | 'all';
  /** Key of the one card an ad opens. */
  passKey: string;
  /** What the family wanted to do; done at once after the ad. */
  again: () => void;
}

export const VivahLockSheet: React.FC<{ language: 'or' | 'hi' | 'en'; locked: VivahLocked | null; onClose: () => void }> = ({ language, locked, onClose }) => {
  const { formatNumber } = useI18n();
  const [ad, setAd] = useState<VivahLocked | null>(null);
  const L = (or: string, hi: string, en: string) => (language === 'or' ? or : language === 'hi' ? hi : en);
  const clip = locked?.what === 'moving' || locked?.what === 'video';
  const price = priceOf(clip ? 'milan_pass_1m_101' : 'milan_pass_1m_51', (v) => formatNumber(v));
  const wait = entitlementService.weddingAdWaitMinutes();
  const row = 'flex min-h-[4rem] w-full items-center gap-3 rounded-2xl border border-dj-line bg-dj-surface-2 p-3 text-left cursor-pointer active:scale-[0.99] disabled:opacity-60';
  return (
    <>
      <BottomSheet
        open={!!locked && !ad}
        onClose={onClose}
        backKey="djVivahLock"
        zClass="z-[10060]"
        testId="vivah-lock"
        title={
          clip
            ? L('ଭିଡିଓ ଓ ଚଳନ୍ତା କାର୍ଡ', 'वीडियो और चलता कार्ड', 'Video and moving card')
            : locked?.what === 'pdf'
              ? L('୪ ପୃଷ୍ଠାର କାର୍ଡ PDF', '४ पन्नों का कार्ड PDF', 'The 4-page card PDF')
              : L('ଫଟୋ କାର୍ଡ', 'फ़ोटो कार्ड', 'Photo card')
        }
        closeLabel={L('ବନ୍ଦ କରନ୍ତୁ', 'बंद करें', 'Close')}
      >
        <div className="space-y-2.5">
          {locked?.what === 'photo' && (
            <button type="button" data-testid="vivah-lock-ad" disabled={wait > 0} onClick={() => setAd(locked)} className={row}>
              <PlayCircle className="h-7 w-7 shrink-0 text-dj-good" aria-hidden="true" />
              <span className="min-w-0">
                <span className="block text-base font-semibold">{L('୧ ବିଜ୍ଞାପନ = ଏହି ଗୋଟିଏ କାର୍ଡ', '१ विज्ञापन = यह एक कार्ड', '1 ad = this one card')}</span>
                <span className="block text-sm text-dj-muted">
                  {wait > 0
                    ? L(`ପରବର୍ତ୍ତୀ କାର୍ଡ ${formatNumber(wait)} ମିନିଟ୍ ପରେ`, `अगला कार्ड ${formatNumber(wait)} मिनट बाद`, `The next card in ${wait} min`)
                    : L('ତା’ପରେ ପରବର୍ତ୍ତୀ କାର୍ଡ ୧୦ ମିନିଟ୍ ପରେ', 'उसके बाद अगला कार्ड १० मिनट बाद', 'After that the next card in 10 minutes')}
                </span>
              </span>
            </button>
          )}
          <button
            type="button"
            data-testid="vivah-lock-pass"
            onClick={() => {
              onClose();
              openMilanPasses(language, clip);
            }}
            className={row}
          >
            <Crown className="h-7 w-7 shrink-0 text-dj-accent" aria-hidden="true" />
            <span className="min-w-0">
              <span className="block text-base font-semibold">{L(`ପାସ୍ ${price} ରୁ`, `पास ${price} से`, `A pass from ${price}`)}</span>
              <span className="block text-sm text-dj-muted">
                {clip
                  ? L('ଭିଡିଓ, ଚଳନ୍ତା କାର୍ଡ, ଯେତେ ଇଚ୍ଛା ଫଟୋ କାର୍ଡ ଓ PDF', 'वीडियो, चलता कार्ड, जितने चाहें फ़ोटो कार्ड और PDF', 'Videos, moving cards, as many photo cards and PDFs as you like')
                  : L('ଏହି ବିବାହର ଯେତେ ଇଚ୍ଛା ଫଟୋ କାର୍ଡ ଓ PDF', 'इस विवाह के जितने चाहें फ़ोटो कार्ड और PDF', 'As many photo cards and PDFs of this wedding as you like')}
              </span>
            </span>
          </button>
          <p className="text-sm leading-snug text-dj-muted">{L('କାର୍ଡ ତିଆରି କରିବା ଓ ଆପରେ ବଡ଼ କରି ଦେଖିବା ସବୁବେଳେ ମାଗଣା।', 'कार्ड बनाना और ऐप में बड़ा करके देखना हमेशा मुफ़्त है।', 'Making the card and seeing it large in the app is always free.')}</p>
        </div>
      </BottomSheet>
      <RewardedAdModal
        open={!!ad}
        passKey={ad?.passKey ?? ''}
        rewardTitle={L('ଏହି ଗୋଟିଏ ଫଟୋ କାର୍ଡ', 'यह एक फ़ोटो कार्ड', 'This one photo card')}
        rewardKind="one_card"
        onClose={() => {
          setAd(null);
          onClose();
        }}
        onUnlocked={() => {
          entitlementService.noteWeddingAd();
          const next = ad;
          setAd(null);
          onClose();
          next?.again();
        }}
      />
    </>
  );
};
